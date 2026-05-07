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

public partial class ChatService: IChatService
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
            if (chat!.HiddenForUsers.Contains(dataToken.PersonId))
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
        
        ChatDocument data = (await _chatRepository.GetChat(chatId))!;
        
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