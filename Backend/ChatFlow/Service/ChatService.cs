using System.Security.Cryptography;
using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Monitoring;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using SixLabors.ImageSharp;
using Image = SixLabors.ImageSharp.Image;

namespace ChatFlow.Service;

public class ChatService: IChatService
{
    private readonly IJwtTokenService _jwtTokenService;
    private readonly ILogger<ChatService> _logger;
    private readonly IChatRepository _chatRepository;
    private readonly IProfileRepository _profileRepository;
    private readonly IWebSocketConnectionManager _manager;
    private readonly IMessageRepository _messageRepository;
    private readonly IMessageService _messageService;
    private readonly ISearchRepository _searchRepository;
    private readonly IS3Service _s3Service;
    private readonly IOtherPersonDataRepository _otherPersonDataRepository;
    private readonly IRedisCacheService _cache;
    private readonly IUserPresenceService _presenceService;
    private readonly IChatServiceMessageService _serviceMessageService;
    
    private const long MaxFileSize = 4_194_304; // 4 МБ
    private const int MinImageSize = 500;

    public ChatService(
        ILogger<ChatService> logger, 
        IChatRepository chatRepository, 
        IJwtTokenService jwtTokenService, 
        IProfileRepository profileRepository, 
        IWebSocketConnectionManager manager, 
        IMessageRepository messageRepository,  
        IMessageService messageService,
        ISearchRepository searchRepository,
        IS3Service s3Service,
        IOtherPersonDataRepository otherPersonDataRepository,
        IRedisCacheService cache,
        IUserPresenceService presenceService,
        IChatServiceMessageService serviceMessageService)
    {
        _logger = logger;
        _chatRepository = chatRepository;
        _profileRepository = profileRepository;
        _jwtTokenService = jwtTokenService;
        _manager = manager;
        _messageRepository = messageRepository;
        _messageService = messageService;
        _searchRepository = searchRepository;
        _s3Service = s3Service;
        _otherPersonDataRepository = otherPersonDataRepository;
        _cache = cache;
        _presenceService = presenceService;
        _serviceMessageService = serviceMessageService;
    }
    
    public async Task<BaseResponse<string, CreateChat>> CreatePrivateChat(string accessToken, string otherPersonId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat> 
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null};

        if (!await _chatRepository.PersonExistAsync(otherPersonId))
            return new BaseResponse<string, CreateChat> 
                { Message = "Невозможно создать чат", Type = ResponseType.PersonNotFound, Successfully = false, Status = 404, Errors = "Not Found", Data = null };

        var permission = await _otherPersonDataRepository.CanSendDirectMessage(dataToken.PersonId, otherPersonId);
        if (!permission.CanWrite)
            return CreatePrivacyDeniedResponse<CreateChat>(permission);
        
        string? chatId = await _chatRepository.GetPrivateChatIdAsync(dataToken.PersonId, otherPersonId);

        if (chatId is not null)
        {
            ChatDocument? chat = await _chatRepository.GetChat(chatId);
            // Защита от рассинхронизации Redis-кеша PrivateChatPair и Mongo-документа:
            // если чат уже фактически удалён, идём по ветке создания нового, не падая на null.
            if (chat is not null)
            {
                if (chat.HiddenForUsers.Contains(dataToken.PersonId))
                {
                    chat.HiddenForUsers.Remove(dataToken.PersonId);
                    await _chatRepository.UpdateChatDataAsync(chatId, chat);
                }

                return new BaseResponse<string, CreateChat>
                {
                    Message = "Личный чат", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                    Data = new CreateChat { ChatId = chatId }
                };
            }
        }

        ChatDocument chatData = await _chatRepository.CreatePrivateChatAsync(dataToken.PersonId, otherPersonId);
        _ = SendMessageToCreateChatAsync(chatData.Persons, chatData.ChatId);
        MetricsRegistry.ChatCreationCounter.WithLabels("private").Inc();
        
        return new BaseResponse<string, CreateChat>
        {
            Message = "Создан чат", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = new CreateChat { ChatId = chatData.ChatId }
        };
    }

    public async Task<BaseResponse<string, CreateChat>> CreateSecretPrivateChat(string accessToken, string otherPersonId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat> 
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null};

        if (!await _chatRepository.PersonExistAsync(otherPersonId))
            return new BaseResponse<string, CreateChat> 
                { Message = "Невозможно создать чат", Type = ResponseType.PersonNotFound, Successfully = false, Status = 404, Errors = "Not Found", Data = null };

        string? chatId = await _chatRepository.GetPrivateChatIdAsync(dataToken.PersonId, otherPersonId);

        if (chatId is null)
            return new BaseResponse<string, CreateChat>
            {
                Message = "Сначала нужно создать личный чат", Type = ResponseType.ChatNotFound, Successfully = true, Status = 403, Errors = "Forbidden",
                Data = null
            };

        // Защита от рассинхронизации Redis-кеша и Mongo: если документ уже удалён,
        // считаем что обычного чата нет — клиенту нужно сначала создать его заново.
        ChatDocument? data = await _chatRepository.GetChat(chatId);
        if (data is null)
            return new BaseResponse<string, CreateChat>
            {
                Message = "Сначала нужно создать личный чат", Type = ResponseType.ChatNotFound, Successfully = true, Status = 403, Errors = "Forbidden",
                Data = null
            };

        if (data.HiddenForUsers.Contains(dataToken.PersonId))
            return new BaseResponse<string, CreateChat>
            {
                Message = "Сначала нужно создать личный чат", Type = ResponseType.ChatNotFound, Successfully = true, Status = 403, Errors = "Forbidden",
                Data = null
            };
        
        if (data.Type == ChatType.SecretPrivate)
            return new BaseResponse<string, CreateChat>
            {
                Message = "Секретный чат", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                Data = new CreateChat { ChatId = chatId }
            };
        
        data.Type = ChatType.SecretPrivate;
        
        string oldChatId = data.ChatId;
        string newChatId = Guid.NewGuid().ToString();
        
        data.ChatId = newChatId;
        data.CreatedAt = DateTime.UtcNow;
        
        await _messageRepository.DeleteAllMessageAsync(oldChatId);
        await _chatRepository.UpdateChatDataAsync(oldChatId, data);

        await _manager.SendMessageMigrationChat(oldChatId, newChatId, data);
        await _serviceMessageService.SendAsync(
            data,
            ServiceMessageKind.PrivateChatConvertedToSecret,
            "Личный чат стал секретным",
            actorPersonId: dataToken.PersonId,
            oldValue: oldChatId,
            newValue: newChatId);
        MetricsRegistry.ChatCreationCounter.WithLabels("secret").Inc();
        
        return new BaseResponse<string, CreateChat>
        {
            Message = "Секретный чат", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = new CreateChat { ChatId = newChatId}
        };
    }

    public async Task<BaseResponse<string, CreateChat>> GetOrCreateFavoritesChat(string accessToken)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat>
            {
                Message = "Не удалось проверить корректность jwt токена",
                Type = ResponseType.JwtTokenVerificationFailed,
                Errors = "Forbidden",
                Status = 403,
                Successfully = false,
                Data = null
            };

        var chatId = await _chatRepository.GetFavoritesChatIdAsync(dataToken.PersonId);
        if (string.IsNullOrWhiteSpace(chatId))
            chatId = (await _chatRepository.CreateFavoritesChatAsync(dataToken.PersonId)).ChatId;

        return new BaseResponse<string, CreateChat>
        {
            Message = "Избранное",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = new CreateChat { ChatId = chatId }
        };
    }

    public async Task<BaseResponse<string, CreateChat>> CreateGroupChat(string accessToken, string title, List<string> personIds, GroupTypeChat groupTypeChat)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat> 
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null};

        if (personIds.Count > 200)
            return new BaseResponse<string, CreateChat>
                { Message = "Невозможно добавить в чат больше 200 человек", Type = ResponseType.MistakeLotOfPeople, Errors = "Bad Request", Status = 400, Successfully = false, Data = null};

        var existingPersonsTask = _chatRepository.GetExistingPersonsAsync(personIds);
        var deniedInviteTask = _otherPersonDataRepository.GetFirstGroupInviteDeniedTargetAsync(dataToken.PersonId, personIds);
        await Task.WhenAll(existingPersonsTask, deniedInviteTask);

        var existingPersons = await existingPersonsTask;
        var missingPersons = personIds.Except(existingPersons).ToList();

        if (missingPersons.Any())
            return new BaseResponse<string, CreateChat>
                { Message = "Некоторые пользователи не найдены", Type = ResponseType.MissingPersons, Errors = "NotFound", Status = 404, Successfully = false, Data = null};

        var deniedTarget = await deniedInviteTask;
        if (deniedTarget is not null)
            return CreateErrorResponse<string, CreateChat>("Пользователь запретил добавлять себя в группы", ResponseType.PrivacyDenied, 403, "Forbidden");

        var chatType = groupTypeChat == GroupTypeChat.Pub
            ? ChatType.Group
            : ChatType.SecretGroup;
        var resultChat = await _chatRepository.CreateGroupChatAsync(title, dataToken.PersonId, personIds, chatType, groupTypeChat);

        var recipientIds = resultChat.Persons.Select(p => p.PersonId).Distinct().ToList();

        var indexPublicGroupTask = groupTypeChat == GroupTypeChat.Pub
            ? _searchRepository.CreateGroupAsync(resultChat)
            : Task.CompletedTask;

        var notifyWsTask = _manager.SendMessageCreateGroupChat(resultChat.ChatId, recipientIds);

        await Task.WhenAll(indexPublicGroupTask, notifyWsTask);

        await _serviceMessageService.SendAsync(
            resultChat,
            ServiceMessageKind.GroupCreated,
            groupTypeChat == GroupTypeChat.Pub ? "Группа создана" : "Секретная группа создана",
            actorPersonId: dataToken.PersonId,
            newValue: title);
        
        return new BaseResponse<string, CreateChat>
        {
            Message = "Групповой чат", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = new CreateChat { ChatId = resultChat.ChatId}
        };
    }

    public async Task<BaseResponse<string, Chats>> GetChats(string accessToken)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, Chats> 
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null};
        
        var chats = await _chatRepository.GetChats(dataToken.PersonId);

        if (chats is null)
            return new BaseResponse<string, Chats>
            {
                Message = "Список чатов",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Errors = null,
                Data = new Chats { Count = 0 }
            };

        Chats chatsResult = await GetPersonChats(dataToken.PersonId, chats);
        
        return new BaseResponse<string, Chats>
        {
            Message = "Список чатов",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = chatsResult
        };
    }
    
    public async Task<BaseResponse<string, ChatInfo>> GetChatInfo(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, ChatInfo> 
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null};

        var chat = await _chatRepository.GetChat(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return new BaseResponse<string, ChatInfo>
            {
                Message = "Данный чат не найден",
                Type = ResponseType.ChatNotFound,
                Successfully = true,
                Status = 404,
                Errors = null,
                Data = null
            };
        
        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return new BaseResponse<string, ChatInfo>
            {
                Message = "Вы не состоите в этом чате",
                Type = ResponseType.UserNotInChat, 
                Errors = "Forbidden", 
                Status = 403,
                Successfully = false, 
                Data = null
            };

        ChatInfo info;
        if (chat.Type == ChatType.Favorites)
        {
            info = new ChatInfo
            {
                ChatId = chat.ChatId,
                Title = chat.Title ?? "Избранное",
                ImageUrl = null,
                Type = chat.Type
            };
        }
        else if (chat.Type == ChatType.Private || chat.Type == ChatType.SecretPrivate)
        {
            var personId = chat.Persons.FirstOrDefault(p => p.PersonId != dataToken.PersonId);
            
            if (personId is null)
                return new BaseResponse<string, ChatInfo>
                {
                    Message = "Пользователь не найден",
                    Type = ResponseType.PersonNotFound,
                    Errors = "Not Found",
                    Status = 404,
                    Successfully = false,
                    Data = null
                };
            
            var personData = await _profileRepository.GetSummaryPersonDataAsync(personId.PersonId);
            var presence = await _presenceService.GetPresenceAsync(personId.PersonId);
            
            info = new ChatInfo
            {
                ChatId = chat.ChatId,
                Title = $"{personData!.Surname} {personData.Name}",
                Type = chat.Type,
                ImageUrl = personData.Image?.Url,
                PersonId = personId.PersonId,
                Presence = presence,
                AutoDeleteAfterRead = CreateAutoDeleteResponse(((PrivateChatDocument)chat).AutoDeleteAfterRead)
            };
        }
        else
        {
            if (chat is PrivateChatDocument privateChat)
            {
                // TODO: исправить идентификатор на ссылку 
                info = new ChatInfo
                {
                    ChatId = chat.ChatId,
                    Title = chat.Title,
                    ImageUrl = privateChat.PhotoId,
                    Type = chat.Type,
                };
            }
            else
            {
                GroupChatDocument groupChat = (GroupChatDocument)chat;
                info = new ChatInfo
                {
                    ChatId = chat.ChatId,
                    Title = groupChat.Title,
                    ImageUrl = groupChat.MainPhotoId,
                    Type = chat.Type
                };
            }
        }

        return new BaseResponse<string, ChatInfo>
        {
            Message = "Данные чата",
            Type = ResponseType.Ok,
            Errors = null,
            Status = 200,
            Successfully = true,
            Data = info
        };
    }

    public async Task<BaseResponse<string, AutoDeleteSettingsResponse>> UpdateAutoDeleteSettings(
        string accessToken,
        string chatId,
        UpdateAutoDeleteSettingsRequest request)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, AutoDeleteSettingsResponse>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        var chat = await _messageRepository.GetChatAsync(chatId);
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, AutoDeleteSettingsResponse>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Type is not (ChatType.Private or ChatType.SecretPrivate) || chat is not PrivateChatDocument privateChat)
            return CreateErrorResponse<string, AutoDeleteSettingsResponse>("Автоудаление доступно только в личных чатах", ResponseType.InvalidMessageFields, 400, "Bad Request");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, AutoDeleteSettingsResponse>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        var oldMode = privateChat.AutoDeleteAfterRead;
        var updatedChat = await _chatRepository.SetPrivateChatAutoDeleteMode(chatId, request.Mode);
        if (updatedChat is null)
            return CreateErrorResponse<string, AutoDeleteSettingsResponse>("Настройка автоудаления не изменена", ResponseType.MessageNotModified, 400, "Bad Request");

        await _serviceMessageService.SendAsync(
            updatedChat,
            ServiceMessageKind.AutoDeleteSettingsChanged,
            request.Mode == MessageAutoDeleteMode.Off
                ? "Автоудаление сообщений после прочтения выключено"
                : $"Автоудаление сообщений после прочтения: {request.Mode.ToDisplayText()}",
            actorPersonId: dataToken.PersonId,
            oldValue: oldMode.ToString(),
            newValue: request.Mode.ToString());

        return new BaseResponse<string, AutoDeleteSettingsResponse>
        {
            Message = "Настройка автоудаления обновлена",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = CreateAutoDeleteResponse(request.Mode)
        };
    }

    public async Task<BaseResponse<string, string>> DeleteAllMessages(string accessToken, string chatId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        bool success;
        if (isAll || chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            success = await _messageRepository.DeleteAllMessageAsync(chatId);
            if (success) _ = _manager.SendMessageDeleteHistoryChat(chatId, chat.Persons);
        }
        else
        {
            chat.ClearedMessagesForUsers[dataToken.PersonId] = DateTime.UtcNow;
            await _chatRepository.UpdateChatDataAsync(chatId, chat);
            success = true;
        }

        if (!success)
            return CreateErrorResponse<string, string>("История чата не удалена", ResponseType.MessageNotModified, 400, "Bad Request");
        
        return new BaseResponse<string, string>
        {
            Message = "История чата успешно удалена",
            Type = ResponseType.Ok, Status = 200, Successfully = true, Errors = null, Data = "Чат очищен"
        };
    }
    
    public async Task<BaseResponse<string, string>> DeleteChat(string accessToken, string chatId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (isAll || chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            await _chatRepository.DeleteChatAsync(chatId);
            _ = _messageRepository.DeleteAllMessageAsync(chatId);
            _ = _manager.SendMessageDeleteChat(chatId, chat.Persons);
        }
        else
        {
            chat.HiddenForUsers.Add(dataToken.PersonId);
            chat.ClearedMessagesForUsers[dataToken.PersonId] = DateTime.UtcNow;
            await _chatRepository.UpdateChatDataAsync(chatId, chat);
        }

        return new BaseResponse<string, string>
        {
            Message = "Чат успешно удален",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = chatId
        };
    }

    public async Task<BaseResponse<string, string>> PinnedMessage(string accessToken, string chatId, string messageId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, string>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        if (isAll)
        {
            foreach (var person in chat.Persons)
            {
                if (!chat.PinnedMessages.ContainsKey(person.PersonId))
                    chat.PinnedMessages[person.PersonId] = new List<PinnedMessageInfo>();

                var pinnedList = chat.PinnedMessages[person.PersonId];

                if (pinnedList.All(p => p.MessageId != messageId))
                {
                    pinnedList.Add(new PinnedMessageInfo
                    {
                        MessageId = messageId,
                        PinnedBy = dataToken.PersonId
                    });
                }
            }
        }
        else
        {
            if (!chat.PinnedMessages.ContainsKey(dataToken.PersonId))
                chat.PinnedMessages[dataToken.PersonId] = new List<PinnedMessageInfo>();

            var pinnedList = chat.PinnedMessages[dataToken.PersonId];

            if (pinnedList.All(p => p.MessageId != messageId))
            {
                pinnedList.Add(new PinnedMessageInfo
                {
                    MessageId = messageId,
                    PinnedBy = dataToken.PersonId
                });
            }
        }
        
        await _chatRepository.UpdateChatDataAsync(chatId, chat);
        
        return new BaseResponse<string, string>
        {
            Message = "Сообщение успешно закреплено",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = messageId
        };
    }

    public async Task<BaseResponse<string, string>> UnPinnedMessage(string accessToken, string chatId, string messageId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, string>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        if (isAll)
        {
            foreach (var personId in chat.PinnedMessages.Keys.ToList())
            {
                var pinnedList = chat.PinnedMessages[personId];
                pinnedList.RemoveAll(p => p.MessageId == messageId);

                if (pinnedList.Count == 0)
                    chat.PinnedMessages.Remove(personId);
            }
        }
        else
        {
            if (chat.PinnedMessages.TryGetValue(dataToken.PersonId, out var pinnedList))
            {
                pinnedList.RemoveAll(p => p.MessageId == messageId);
                
                if (pinnedList.Count == 0)
                    chat.PinnedMessages.Remove(dataToken.PersonId);
            }
        }
        
        await _chatRepository.UpdateChatDataAsync(chatId, chat);
        
        return new BaseResponse<string, string>
        {
            Message = "Сообщение успешно откреплено",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = messageId
        };
    }

    public async Task<BaseResponse<string, PinnedMessage>> GetPinnedMessage(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, PinnedMessage>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, PinnedMessage>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, PinnedMessage>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (chat.PinnedMessages.TryGetValue(dataToken.PersonId, out var pinnedList) && pinnedList.Count > 0)
        {
            var messageIds = pinnedList.Select(p => p.MessageId).ToList();
            
            var messages = await _messageRepository.GetMessagesByIdsAsync(chatId, messageIds, dataToken.PersonId);
            
            var resultMessages = new List<PinnedMessageData>();
            
            if (chat.Type == ChatType.Private || chat.Type == ChatType.Group)
            {
                var encryptMessages = _messageService.DecryptAndVerifyMany(messages);
                foreach (var messageData in encryptMessages)
                {
                    resultMessages.Add(new PinnedMessageData
                    {
                        MessageId = messageData.MessageId,
                        Text = messageData.Text
                    });
                }
            }
            else
            {
                foreach (var messageData in messages)
                {
                    resultMessages.Add(new PinnedMessageData
                    {
                        MessageId = messageData.MessageId,
                        Text = messageData.Text
                    });
                }
            }
            
            PinnedMessage message = new PinnedMessage
            {
                CountPinnedMessage = pinnedList.Count,
                Messages = resultMessages
            };
            
            return new BaseResponse<string, PinnedMessage>
            {
                Message = "Закрепленные сообщения",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Data = message
            };
        }
        
        return new BaseResponse<string, PinnedMessage>
        {
            Message = "Закрепленные сообщения",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = new PinnedMessage
            {
                CountPinnedMessage = 0,
                Messages = new List<PinnedMessageData>()
            }
        };
    }
    
    public async Task<BaseResponse<string, string>> AddPersonToGroup(string accessToken, string chatId, string personId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        bool result = await _profileRepository.UserExistsAsync(personId);
        
        if (!result)
            return CreateErrorResponse<string, string>("Добавляемый пользователь не найден", ResponseType.PersonNotFound, 404, "Not Found");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 404, "Not Found");

        if (me.Role != Roles.Owner && me.Role != Roles.Admin)
            return CreateErrorResponse<string, string>("У вас нет прав на добавление новых пользователей", ResponseType.AccessDenied, 403, "Forbidden");

        if (chat.Persons.Any(p => p.PersonId == personId))
        {
            return new BaseResponse<string, string>
            {
                Message = "Пользователь уже в группе",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Errors = null,
                Data = personId
            };
        }

        if (chat.Persons.Count >= 200)
            return CreateErrorResponse<string, string>("В данной группе больше нет места", ResponseType.GroupIsCrowded, 403, "Forbidden");

        if (!await _otherPersonDataRepository.CanAddToGroup(dataToken.PersonId, personId))
            return CreateErrorResponse<string, string>("Пользователь запретил добавлять себя в группы", ResponseType.PrivacyDenied, 403, "Forbidden");

        var (updatedChat, added) = await _chatRepository.AddPersonToGroupChat(chatId, personId);
        if (added)
        {
            await _manager.SendMessageNewPersonInChat(chatId, personId, updatedChat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat,
                ServiceMessageKind.UserAdded,
                "Пользователь добавлен в чат",
                actorPersonId: dataToken.PersonId,
                targetPersonId: personId);
        }

        return new BaseResponse<string, string>
        {
            Message = added ? "Пользователь успешно добавлен" : "Пользователь уже в группе",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = personId
        };
    }

    public async Task<BaseResponse<string, string>> JoinPersonToGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        GroupChatDocument group = (GroupChatDocument)chat;
        
        if (group.TypeGroup != GroupTypeChat.Pub)
            return CreateErrorResponse<string, string>("Группа не является публичной", ResponseType.AccessDenied, 403, "Forbidden");

        if (chat.Persons.Any(p => p.PersonId == dataToken.PersonId))
        {
            return new BaseResponse<string, string>
            {
                Message = "Вы уже в группе",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Errors = null,
                Data = dataToken.PersonId
            };
        }

        if (chat.Persons.Count >= 200)
            return CreateErrorResponse<string, string>("В данной группе больше нет места", ResponseType.GroupIsCrowded, 403, "Forbidden");


        var (updatedChat, added) = await _chatRepository.AddPersonToGroupChat(chatId, dataToken.PersonId);
        if (added)
        {
            await _manager.SendMessageNewPersonInChat(chatId, dataToken.PersonId, updatedChat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat,
                ServiceMessageKind.UserJoined,
                "Пользователь присоединился к чату",
                actorPersonId: dataToken.PersonId,
                targetPersonId: dataToken.PersonId);
        }

        return new BaseResponse<string, string>
        {
            Message = added ? "Пользователь успешно добавлен" : "Вы уже в группе",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = dataToken.PersonId
        };
    }

    public async Task<BaseResponse<string, string>> LeaveGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);

        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        if (me.Role == Roles.Owner)
            return CreateErrorResponse<string, string>("Нужно передать роль Owner чтобы покинуть группу", ResponseType.AccessDenied, 403, "Forbidden");
        
        var recipients = chat.Persons.Select(p => p.PersonId).ToList();
        await _serviceMessageService.SendAsync(
            chat,
            ServiceMessageKind.UserLeft,
            "Пользователь покинул чат",
            actorPersonId: dataToken.PersonId,
            targetPersonId: dataToken.PersonId,
            websocketPersonIds: recipients);
        await _chatRepository.RemovePersonFromGroupChat(chatId, dataToken.PersonId);
        await _manager.SendMessageRemovePersonInChat(chatId, dataToken.PersonId, chat.Persons.Select(p => p.PersonId).ToList());

        return new BaseResponse<string, string>
        {
            Message = "Пользователь успешно удален из группы", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = dataToken.PersonId
        };
    }

    public async Task<BaseResponse<string, string>> KickPerson(string accessToken, string chatId, string personId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        _logger.LogInformation("{id} || {role}", me.PersonId, me.Role);

        if (me.Role != Roles.Owner && me.Role != Roles.Admin)
            return CreateErrorResponse<string, string>("У вас нет прав на удаление пользователей", ResponseType.AccessDenied, 403, "Forbidden");
        
        var recipients = chat.Persons.Select(p => p.PersonId).ToList();
        await _serviceMessageService.SendAsync(
            chat,
            ServiceMessageKind.UserRemoved,
            "Пользователь удален из чата",
            actorPersonId: dataToken.PersonId,
            targetPersonId: personId,
            websocketPersonIds: recipients);
        await _chatRepository.RemovePersonFromGroupChat(chatId, personId);
        await _manager.SendMessageRemovePersonInChat(chatId, personId, chat.Persons.Select(p => p.PersonId).ToList());

        return new BaseResponse<string, string>
        {
            Message = "Пользователь успешно удален из группы", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = dataToken.PersonId
        };
    }

    public async Task<BaseResponse<string, string>> DeleteGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role != Roles.Owner)
            return CreateErrorResponse<string, string>("Только создатель может удалить группу", ResponseType.AccessDenied, 403, "Forbidden");

        await _chatRepository.DeleteGroupChat(chatId);
        await _manager.SendMessageDeleteGroup(chatId, chat.Persons.Select(p => p.PersonId).ToList());
        
        return new BaseResponse<string, string>
        {
            Message = "Группа успешно удалена", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = chatId
        };
    }

    public async Task<BaseResponse<string, string>> EditGroup(string accessToken, string chatId, EditGroupChatInfo data)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me is not null && me.Role == Roles.User)
            return CreateErrorResponse<string, string>("У вас нет прав редактировать эту группу", ResponseType.AccessDenied, 403, "Forbidden");

        GroupChatDocument group = (GroupChatDocument)chat;

        if (group.TypeGroup == GroupTypeChat.Pub && data.TypeGroup == GroupTypeChat.Pri)
            return CreateErrorResponse<string, string>("Публичную группу нельзя перевести в приватную", ResponseType.ErrorCreatePrivateChat, 403, "Forbidden");

        if (chat.Type == ChatType.SecretGroup && data.TypeGroup == GroupTypeChat.Pub)
            return CreateErrorResponse<string, string>("Секретную группу нельзя перевести в публичную без пересоздания чата", ResponseType.ErrorCreatePrivateChat, 403, "Forbidden");
        
        if (group.TypeGroup == GroupTypeChat.Pri && data.TypeGroup == GroupTypeChat.Pub)
            await _searchRepository.CreateGroupAsync(group);
        
        var updatedChat = await _chatRepository.EditGroupChat(chatId, data);
        await _manager.SendMessageUpdateGroup(chatId, chat.Persons.Select(p => p.PersonId).ToList());
        await _serviceMessageService.SendAsync(
            updatedChat ?? chat,
            ServiceMessageKind.GroupUpdated,
            "Настройки чата изменены",
            actorPersonId: dataToken.PersonId,
            metadata: new Dictionary<string, string>
            {
                ["title"] = data.Title,
                ["typeGroup"] = data.TypeGroup.ToString(),
                ["canReadOldMessages"] = data.ICanReadIsOldMessage.ToString()
            });
        
        return new BaseResponse<string, string>
        {
            Message = "Группа успешно отредактирована", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = chatId
        };
    }

    public async Task<BaseResponse<string, ChatData>> GetGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, ChatData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, ChatData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        GroupChatDocument group = (GroupChatDocument)chat;
        
        if (me is null && group.TypeGroup == GroupTypeChat.Pri)
            return CreateErrorResponse<string, ChatData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        if (me is not null && me.Role == Roles.User)
        {
            ChatData data = new ChatData
            {
                ChatId = group.ChatId,
                Title = group.Title ?? string.Empty,
                Type = group.Type,
                Description = group.Description,
                PersonIds = group.Persons,
                ImageIds = group.PhotoIds ?? new List<string>(),
                MainPhotoId = group.MainPhotoId
            };
            
            return new BaseResponse<string, ChatData>
            {
                Message = "Данные группы", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                Data = data
            };
        }
        else
        {
            ChatData data = new ChatData
            {
                ChatId = group.ChatId,
                Title = group.Title ?? string.Empty,
                Type = group.Type,
                Description = group.Description,
                PersonIds = group.Persons,
                ImageIds = group.PhotoIds ?? new List<string>(),
                MainPhotoId = group.MainPhotoId
            };
            
            if (group.InviteCode is not null)
            {
                data.InviteUrl = "https://chatflowonline.ru/invites/" + group.InviteCode;
                data.ExpiresUrl = group.ExpiresInviteCode;
                data.MaxPersonUrl = group.MaxPersonInInvite;
                data.CurrentPersonUrl = group.CurrentPersonInInvite;
            }
                
            
            return new BaseResponse<string, ChatData>
            {
                Message = "Данные группы", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                Data = data
            };
        }
    }

    public async Task<BaseResponse<string, List<GroupPublicKeyResponse>>> GetGroupPublicKeys(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Type is not (ChatType.Group or ChatType.SecretGroup))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Данный чат не является групповым", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        var result = await GetGroupPublicKeysAsync(chat);
        return new BaseResponse<string, List<GroupPublicKeyResponse>>
        {
            Message = "Публичные ключи участников группы",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = result
        };
    }

    public async Task<BaseResponse<string, InviteData>> GetInvite(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, InviteData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, InviteData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, InviteData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role == Roles.User)
            return CreateErrorResponse<string, InviteData>("У вас недостаточно прав!", ResponseType.PermissionDenied, 403, "Forbidden");

        GroupChatDocument group = (GroupChatDocument)chat;

        if (group.InviteCode is null)
            return CreateErrorResponse<string, InviteData>("Ссылка приглашения не найдена", ResponseType.InviteNotFound, 404, "NotFound");
        
        InviteData data = new InviteData
        {
            InviteUrl = "https://chatflowonline.ru/invites/" + group.InviteCode,
            ExpiresUrl = group.ExpiresInviteCode,
            MaxPersonUrl = group.MaxPersonInInvite,
            CurrentPersonUrl = group.CurrentPersonInInvite
        };
        
        return new BaseResponse<string, InviteData>
        {
            Message = "Данные ссылки-приглашения", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = data
        };
    }

    public async Task<BaseResponse<string, InviteData>> CreateInvite(string accessToken, string chatId, CreateInviteCode inviteSettings)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, InviteData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, InviteData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, InviteData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role == Roles.User)
            return CreateErrorResponse<string, InviteData>("У вас недостаточно прав!", ResponseType.PermissionDenied, 403, "Forbidden");

        var inviteCode = GenerateInviteCode();
        
        var chat1 = await _chatRepository.SetInviteCode(chatId, inviteCode, inviteSettings);
        
        if (chat1 is null)
            return CreateErrorResponse<string, InviteData>("Не удалось обновить ссылку", ResponseType.PermissionDenied, 418, "I`m a teapot");

        await _serviceMessageService.SendAsync(
            chat1,
            ServiceMessageKind.InviteUpdated,
            "Ссылка-приглашение обновлена",
            actorPersonId: dataToken.PersonId,
            entityId: inviteCode);
        
        GroupChatDocument group = (GroupChatDocument)chat1;
        
        InviteData data = new InviteData
        {
            InviteUrl = "https://chatflowonline.ru/invites/" + group.InviteCode,
            ExpiresUrl = group.ExpiresInviteCode,
            MaxPersonUrl = group.MaxPersonInInvite,
            CurrentPersonUrl = group.CurrentPersonInInvite
        };
        
        return new BaseResponse<string, InviteData>
        {
            Message = "Данные ссылки-приглашения", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = data
        };
    }

    public async Task<BaseResponse<string, string>> JoinByInvite(string accessToken, string inviteCode)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        string? chatId = await _chatRepository.GetChatIdFromInviteCode(inviteCode);
        
        if (chatId is null)
            return CreateErrorResponse<string, string>("Данный ссылка-приглашения не найдена", ResponseType.ChatNotFound, 404, "NotFound");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");
        
        GroupChatDocument group = (GroupChatDocument)chat;
        
        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is not null)
            return new BaseResponse<string, string>
            {
                Message = "Успешно", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                Data = inviteCode
            };

        DateTime? expires = group.ExpiresInviteCode;
        
        if (expires.HasValue && expires.Value < DateTime.UtcNow)
            return CreateErrorResponse<string, string>("Срок ссылки-приглашения истек", ResponseType.AccessDenied, 403, "Forbidden");
        
        if (expires.HasValue && group.CurrentPersonInInvite >= group.MaxPersonInInvite)
            return CreateErrorResponse<string, string>("Квота ссылки-приглашения закончена!", ResponseType.AccessDenied, 403, "Forbidden");

        if (group.Persons.Count >= 200)
            return CreateErrorResponse<string, string>("Допущено максимальное кол-во пользователей в группе!", ResponseType.AccessDenied, 403, "Forbidden");
        
        var (joinedChat, added) = await _chatRepository.AddPersonToGroupChat(chatId, dataToken.PersonId);
        if (added)
        {
            await _manager.SendMessageNewPersonInChat(chatId, dataToken.PersonId, joinedChat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                joinedChat,
                ServiceMessageKind.UserJoined,
                "Пользователь присоединился по ссылке-приглашению",
                actorPersonId: dataToken.PersonId,
                targetPersonId: dataToken.PersonId,
                entityId: inviteCode);
        }
        
        return new BaseResponse<string, string>
        {
            Message = "Вы успешно присоединились в группу", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = inviteCode
        };
    }

    public async Task<BaseResponse<string, string>> ChangeRole(string accessToken, string chatId, string toPersonId, Roles newRole)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        var other = chat.Persons.FirstOrDefault(p => p.PersonId == toPersonId);

        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (other is null)
            return CreateErrorResponse<string, string>("Назначаемый пользователь не состоит в чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (!CanChangeRole(me.Role, other.Role, newRole))
            return CreateErrorResponse<string, string>("Отказано. Недостаточно прав!", ResponseType.AccessDenied, 403, "Forbidden");

        if (newRole == Roles.Owner)
        {
            await _chatRepository.ChangeUserRole(chatId, dataToken.PersonId, Roles.Admin);
            var updatedChat = await _chatRepository.ChangeUserRole(chatId, toPersonId, newRole);
            
            await _manager.SendMessageTransferRole(chatId, dataToken.PersonId, toPersonId, chat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat ?? chat,
                ServiceMessageKind.OwnerTransferred,
                "Владелец чата изменен",
                actorPersonId: dataToken.PersonId,
                targetPersonId: toPersonId,
                oldValue: me.Role.ToString(),
                newValue: newRole.ToString());
            
            return new BaseResponse<string, string>
            {
                Message = "Вы успешно передали роль", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                Data = "OK"
            };
        }
        
        var changedChat = await _chatRepository.ChangeUserRole(chatId, toPersonId, newRole);
        await _manager.SendMessageChangeRole(chatId, dataToken.PersonId, toPersonId, newRole,
            chat.Persons.Select(p => p.PersonId).ToList());
        await _serviceMessageService.SendAsync(
            changedChat ?? chat,
            ServiceMessageKind.RoleChanged,
            "Роль пользователя изменена",
            actorPersonId: dataToken.PersonId,
            targetPersonId: toPersonId,
            oldValue: other.Role.ToString(),
            newValue: newRole.ToString());
        return new BaseResponse<string, string>
        {
            Message = "Роль успешно изменена", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = "OK"
        };
    }

    public async Task<BaseResponse<string, GetInfoPrivateChat>> GetInfoInvite(string accessToken, string inviteCode)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, GetInfoPrivateChat>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        string? chatId = await _chatRepository.GetChatIdFromInviteCode(inviteCode);
        
        if (chatId is null)
            return CreateErrorResponse<string, GetInfoPrivateChat>("Данная ссылка-приглашения не найдена", ResponseType.ChatNotFound, 404, "NotFound");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, GetInfoPrivateChat>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");
        
        GroupChatDocument group = (GroupChatDocument)chat;

        DateTime? expires = group.ExpiresInviteCode;
        
        if (expires.HasValue && expires.Value < DateTime.UtcNow)
            return CreateErrorResponse<string, GetInfoPrivateChat>("Срок ссылки-приглашения истек", ResponseType.AccessDenied, 403, "Forbidden");

        return new BaseResponse<string, GetInfoPrivateChat>
        {
            Message = "Данные чата", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = new GetInfoPrivateChat
            {
                Title = group.Title ?? string.Empty,
                Description = group.Description,
                ImageId = group.MainPhotoId,
                PersonCount = group.Persons.Count
            }
        };
    }

    public async Task<BaseResponse<string, string>> UploadGroupPhoto(string accessToken, string chatId, IFormFile file, double top, double left)
    {
        if (file.Length == 0)
            return CreateErrorResponse<string, string>("Файл не выбран или пуст", ResponseType.InvalidFile, 400, "FileMissing");

        
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role == Roles.User)
            return CreateErrorResponse<string, string>("У вас недостаточно прав!", ResponseType.PermissionDenied, 403, "Forbidden");

        if (file.Length > MaxFileSize)
            return CreateErrorResponse<string, string>("Файл слишком большой", ResponseType.FileTooLarge, 413, "FileTooLarge");

        try
        {
            Image? image = await ImageService.CropImageAsync(file, MinImageSize, MinImageSize, (int)(left), (int)(top));

            if (image == null)
                return CreateErrorResponse<string, string>($"Изображение должно быть не менее {MinImageSize}x{MinImageSize}px", ResponseType.InvalidFile, 400, "ImageTooSmall");

            await using var ms = new MemoryStream();
            await image.SaveAsJpegAsync(ms);
            ms.Position = 0;

            var processedFile = new FormFile(ms, 0, ms.Length, file.Name, file.FileName)
            {
                Headers = file.Headers,
                ContentType = file.ContentType
            };

            var fileKey = await _s3Service.UploadFileAsync(processedFile);
            var updatedChat = await _chatRepository.AddPhotoToGroupChat(chatId, fileKey);
            await _manager.SendMessageAddNewPhoto(chatId, fileKey, chat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat ?? chat,
                ServiceMessageKind.GroupPhotoAdded,
                "Фото чата обновлено",
                actorPersonId: dataToken.PersonId,
                entityId: fileKey);

            return new BaseResponse<string, string>
            {
                Message = "Файл успешно загружен",
                Successfully = true,
                Status = 200,
                Type = ResponseType.Ok,
                Data = fileKey
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при загрузке изображения");
            return CreateErrorResponse<string, string>("Ошибка при обработке изображения", ResponseType.ErrorUploadFile, 502, "Bad Gateway");
        }
    }

    public async Task<BaseResponse<string, string>> SetMainPhoto(string accessToken, string chatId, string photoId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role == Roles.User)
            return CreateErrorResponse<string, string>("У вас недостаточно прав!", ResponseType.PermissionDenied, 403, "Forbidden");

        bool fileExists = await _chatRepository.IsPhotoInGroup(chatId, photoId);
        
        if (!fileExists)
            return CreateErrorResponse<string, string>("Данная фотография не найдена", ResponseType.ImageNotFound, 404, "Not Found");

        var updatedChat = await _chatRepository.SetMainPhoto(chatId, photoId);
        await _manager.SendMessageIsNewMainPhoto(chatId, photoId, chat.Persons.Select(p => p.PersonId).ToList());
        await _serviceMessageService.SendAsync(
            updatedChat ?? chat,
            ServiceMessageKind.GroupMainPhotoChanged,
            "Главное фото чата изменено",
            actorPersonId: dataToken.PersonId,
            entityId: photoId);
        
        return new BaseResponse<string, string>
        {
            Message = "Изображение установлено как основное",
            Successfully = true,
            Status = 200,
            Type = ResponseType.Ok,
            Data = photoId
        };
    }

    public async Task<BaseResponse<string, List<string>>> GetAllPhotos(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, List<string>>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, List<string>>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");
        
        List<string> images = await _chatRepository.GetAllPhotos(chatId);
        
        if (images.Count == 0)
            return CreateErrorResponse<string, List<string>>("Изображения не найдены", ResponseType.ImageNotFound, 404, "Not Found");

        
        return new BaseResponse<string, List<string>>
        {
            Message = "Все изображения группы",
            Successfully = true,
            Status = 200,
            Type = ResponseType.Ok,
            Data = images
        };
    }

    public async Task<BaseResponse<string, byte[]>> GetMainPhoto(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, byte[]>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, byte[]>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var mainPhotoId = await _chatRepository.GetMainPhotoId(chatId);

        if (mainPhotoId == string.Empty)
            return CreateErrorResponse<string, byte[]>("Главное изображение не найдено", ResponseType.ImageNotFound, 404, "Not Found");
        
        try
        {
            var file = await _s3Service.GetFileAsync(mainPhotoId);
            return new BaseResponse<string, byte[]>
            {
                Message = "Изображение",
                Successfully = true,
                Status = 200,
                Type = ResponseType.Ok,
                Data = file
            };
            
        }
        catch (FileNotFoundException)
        {
            return CreateErrorResponse<string, byte[]>("Данное изображение не найдено", ResponseType.ImageNotFound, 404, "Not Found");
        }
    }

    public async Task<BaseResponse<string, byte[]>> GetPhotoById(string accessToken, string chatId, string photoId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, byte[]>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, byte[]>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        try
        {
            var file = await _s3Service.GetFileAsync(photoId);
            return new BaseResponse<string, byte[]>
            {
                Message = "Изображение",
                Successfully = true,
                Status = 200,
                Type = ResponseType.Ok,
                Data = file
            };
            
        }
        catch (FileNotFoundException)
        {
            return CreateErrorResponse<string, byte[]>("Данное изображение не найдено", ResponseType.ImageNotFound, 404, "Not Found");
        }
    }

    public async Task<BaseResponse<string, string>> DeleteGroupPhoto(string accessToken, string chatId, string photoId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role == Roles.User)
            return CreateErrorResponse<string, string>("У вас недостаточно прав!", ResponseType.PermissionDenied, 403, "Forbidden");

        GroupPhotosResponse photoData = await _chatRepository.GetGroupPhotos(chatId);
        
        if (photoData.PhotoIds.All(x => x != photoId))
            return CreateErrorResponse<string, string>("Данное изображение не найдено", ResponseType.ImageNotFound, 404, "Not Found");

        try
        {
            await _s3Service.DeleteFileAsync(photoId);
            var updatedChat = await _chatRepository.RemovePhotoFromGroup(chatId, photoId);
            await _manager.SendMessageDeletePhoto(chatId, photoId, chat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat ?? chat,
                ServiceMessageKind.GroupPhotoDeleted,
                "Фото чата удалено",
                actorPersonId: dataToken.PersonId,
                entityId: photoId);
            
            return new BaseResponse<string, string>
            {
                Message = "Фото было успешно удалено",
                Successfully = true,
                Status = 200,
                Type = ResponseType.Ok,
                Data = photoId
            }; 
        }
        catch (FileLoadException)
        {
            return CreateErrorResponse<string, string>("Не удалось удалить изображение", ResponseType.ImageNotFound, 502, "Bad Gateway");
        }
    }
    
    private bool CanChangeRole(Roles me, Roles target, Roles newRole)
    {
        // ❌ User ничего не может
        if (me == Roles.User)
            return false;

        // 🔸 ADMIN логика
        if (me == Roles.Admin)
        {
            // нельзя трогать Owner
            if (target == Roles.Owner)
                return false;

            // нельзя назначить Owner
            if (newRole == Roles.Owner)
                return false;

            return true;
        }

        // 🔸 OWNER логика
        if (me == Roles.Owner)
        {
            // owner может всё (включая передачу роли)
            return true;
        }

        return false;
    }

    public static string GenerateInviteCode(int length = 10)
    {
        const string chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        var codeChars = new char[length];

        using (var rng = RandomNumberGenerator.Create())
        {
            byte[] buffer = new byte[sizeof(uint)];

            for (int i = 0; i < length; i++)
            {
                rng.GetBytes(buffer);
                uint num = BitConverter.ToUInt32(buffer, 0);
                codeChars[i] = chars[(int)(num % (uint)chars.Length)];
            }
        }

        return new string(codeChars);
    }

    private async Task<List<GroupPublicKeyResponse>> GetGroupPublicKeysAsync(ChatDocument chat)
    {
        var cacheKey = CacheKeys.ChatPublicKeys(chat.ChatId);
        var cached = await _cache.GetAsync<List<GroupPublicKeyResponse>>(cacheKey);
        if (cached is not null)
            return cached;

        var result = new List<GroupPublicKeyResponse>();
        foreach (var person in chat.Persons)
        {
            var keys = await _otherPersonDataRepository.GetActivePublicKeys(person.PersonId);
            result.Add(new GroupPublicKeyResponse
            {
                PersonId = person.PersonId,
                Keys = keys
            });
        }

        await _cache.SetAsync(cacheKey, result, CacheTtl.ChatPublicKeys);
        return result;
    }
    
    private BaseResponse<TErrors, TData> CreateErrorResponse<TErrors, TData>(string message, ResponseType type, int status, TErrors errors)
    {
        return new BaseResponse<TErrors, TData>
        {
            Message = message,
            Type = type,
            Status = status,
            Successfully = false,
            Data = default,
            Errors = errors
        };
    }
    
    private T MapTo<T>(ChatDocument chat) where T : BaseChat, new()
    {
        GroupChatDocument doc = (GroupChatDocument)chat;
        
        return new T
        {
            ChatId = chat.ChatId,
            Title = chat.Title,
            ImageUrl = doc.MainPhotoId
        };
    }

    private static AutoDeleteSettingsResponse CreateAutoDeleteResponse(MessageAutoDeleteMode mode)
    {
        var delay = mode.ToTimeSpan();
        return new AutoDeleteSettingsResponse
        {
            Mode = mode,
            Seconds = delay is null ? null : (int)delay.Value.TotalSeconds
        };
    }
    
    private async Task SendMessageToCreateChatAsync(List<ChatUser> users, string chatId)
    {
        foreach (var user in users)
            await _manager.SendMessageCreateChat(chatId, user.PersonId);
    }

    private BaseResponse<string, TData> CreatePrivacyDeniedResponse<TData>(ChatPermissionStatusResponse permission)
    {
        return permission.Reason switch
        {
            "UserBlocked" => CreateErrorResponse<string, TData>("Вы заблокировали этого пользователя", ResponseType.UserBlocked, 403, "Forbidden"),
            "BlockedByUser" => CreateErrorResponse<string, TData>("Пользователь заблокировал вас", ResponseType.BlockedByUser, 403, "Forbidden"),
            _ => CreateErrorResponse<string, TData>("Пользователь запретил входящие личные сообщения", ResponseType.PrivacyDenied, 403, "Forbidden")
        };
    }
    
    private async Task<Chats> GetPersonChats(string personId, List<ChatDocument> chats)
    {
        Chats chatsResult = new Chats { Count = chats.Count };
        
        List<PrivateChat> privateChatsResult = new ();
        List<FavoritesChat> favoritesChatsResult = new ();
        List<SecretChat> secretChatsResult = new ();
        List<GroupChat> groupChatsResult = new ();

        var targetPersonIds = chats
            .Where(chat => chat.Type is ChatType.Private or ChatType.SecretPrivate)
            .Select(chat => chat.Persons.FirstOrDefault(p => p.PersonId != personId)?.PersonId)
            .Where(id => id is not null)
            .Select(id => id!)
            .Distinct()
            .ToList();
        var presences = await _presenceService.GetManyPresenceAsync(targetPersonIds);

        foreach (var chat in chats)
        {
            switch (chat.Type)
            {
                case ChatType.Private:
                    var target = chat.Persons.FirstOrDefault(p => p.PersonId != personId);
                    if (target != null)
                    {
                        privateChatsResult.Add(new PrivateChat
                        {
                            ChatId = chat.ChatId,
                            TargetPersonId = target.PersonId,
                            Presence = presences.GetValueOrDefault(target.PersonId),
                            AutoDeleteAfterRead = CreateAutoDeleteResponse(((PrivateChatDocument)chat).AutoDeleteAfterRead)
                        });
                    }
                    break;
                case ChatType.Favorites:
                    favoritesChatsResult.Add(new FavoritesChat
                    {
                        ChatId = chat.ChatId,
                        Title = chat.Title ?? "Избранное",
                        ImageUrl = null
                    });
                    break;
                case ChatType.SecretPrivate:
                    var target1 = chat.Persons.FirstOrDefault(p => p.PersonId != personId);
                    if (target1 != null)
                    {
                        secretChatsResult.Add(new SecretChat
                        {
                            ChatId = chat.ChatId,
                            TargetPersonId = target1.PersonId,
                            Presence = presences.GetValueOrDefault(target1.PersonId),
                            AutoDeleteAfterRead = CreateAutoDeleteResponse(((PrivateChatDocument)chat).AutoDeleteAfterRead)
                        });
                    }
                    break;
                case ChatType.Group:
                case ChatType.SecretGroup:
                    groupChatsResult.Add(MapTo<GroupChat>(chat));
                    break;
            }
        }
        
        if (privateChatsResult.Count is not 0) chatsResult.PrivateChats = privateChatsResult;
        if (favoritesChatsResult.Count is not 0) chatsResult.FavoritesChats = favoritesChatsResult;
        if (secretChatsResult.Count is not 0) chatsResult.SecretChats = secretChatsResult;
        if (groupChatsResult.Count is not 0) chatsResult.GroupChats = groupChatsResult;
        
        return chatsResult;
    }
}