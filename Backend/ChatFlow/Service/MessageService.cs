using System.Security.Cryptography;
using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Monitoring;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;

namespace ChatFlow.Service;

public class MessageService: IMessageService
{
    private readonly ILogger<MessageService> _logger;
    private readonly IMessageRepository _messageRepository;
    private readonly IChatRepository _chatRepository;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IWebSocketConnectionManager _manager;
    private readonly IProfileRepository _profileRepository;
    private readonly IOtherPersonDataRepository _otherPersonDataRepository;
    private readonly IS3Service _s3Service;
    private readonly IRedisCacheService _cache;
    
    private readonly byte[] _aesKey;   // 32 байта
    private readonly byte[] _hmacKey;  // 32 байта

    public MessageService(
        IConfiguration configuration,
        ILogger<MessageService> logger,
        IMessageRepository messageRepository,
        IChatRepository chatRepository,
        IJwtTokenService jwtTokenService,
        IWebSocketConnectionManager manager,
        IProfileRepository profileRepository,
        IOtherPersonDataRepository otherPersonDataRepository,
        IS3Service s3Service,
        IRedisCacheService cache)
    {
        _logger = logger;
        _messageRepository = messageRepository;
        _chatRepository = chatRepository;
        _jwtTokenService = jwtTokenService;
        _manager = manager;
        _profileRepository = profileRepository;
        _otherPersonDataRepository = otherPersonDataRepository;
        _s3Service = s3Service;
        _cache = cache;
        
        _aesKey = Convert.FromBase64String(configuration["MessageEncryption:Key"]!);
        _hmacKey = Convert.FromBase64String(configuration["MessageEncryption:Hmac"]!);
    }
    
    public async Task<BaseResponse<string, SendMessage>> SendMessageAsync(string accessToken, string chatId, Message message, CancellationToken cancellationToken)
        => await ProcessMessageAsync(accessToken, chatId, message, cancellationToken);

    public async Task<BaseResponse<string, SendMessage>> SendReplyMessageAsync(string accessToken, string chatId, string replyMessageId, Message message,
        CancellationToken cancellationToken) => await ProcessMessageAsync(accessToken, chatId, message, cancellationToken, replyMessageId: replyMessageId);

    public async Task<BaseResponse<string, SendMessage>> SendForwardMessageAsync(string accessToken, string chatId,
        string messageId, ForwardMessageRequest request,
        CancellationToken cancellationToken) => await ProcessForwardMessageAsync(accessToken, chatId, cancellationToken, request.ToChatId, messageId, request.Message);
    public async Task<BaseResponse<string, MessagesPagination>> GetMessagesChatAsync(string accessToken, string chatId, int limit, int offset)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, MessagesPagination>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, MessagesPagination>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, MessagesPagination>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        List<MessageData> messages;
        long totalCount;
        
        switch (chat.Type)
        {
            case ChatType.Private:
            case ChatType.Favorites:
            case ChatType.Group:
                (messages, totalCount) = await _messageRepository.GetMessagesByChatIdAsync(chatId, limit, offset, dataToken.PersonId);
                if (messages.Count == 0)
                    return CreateErrorResponse<string, MessagesPagination>("Сообщения не найдены!", ResponseType.MessageNotFound, 404, "Not Found");
                messages = DecryptAndVerifyMany(messages);
                break;
            
            case ChatType.SecretPrivate:
            case ChatType.SecretGroup:
                (messages, totalCount) = await _messageRepository.GetMessagesByChatIdAsync(chatId, limit, offset, dataToken.DeviceId, dataToken.PersonId);
                if (messages.Count == 0)
                    return CreateErrorResponse<string, MessagesPagination>("Сообщения не найдены!", ResponseType.MessageNotFound, 404, "Not Found");
                break;
            
            default:
                return CreateErrorResponse<string, MessagesPagination>("Неизвестный тип чата", ResponseType.UnknownChatType, 400, "Bad Request");
        }

        var nextOffset = offset + messages.Count;
        return CreateSuccessResponse(messages, totalCount, limit, offset, nextOffset);
    }
    
    public async Task<BaseResponse<string, MessageData>> GetLastMessageAsync(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, MessageData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        MessageData? message = null;
        if (chat.Type is ChatType.Private or ChatType.Favorites or ChatType.Group)
        {
            message = await _messageRepository.GetLastMessageAsync(chatId, dataToken.PersonId);

            if (message is null)
                return CreateErrorResponse<string, MessageData>("Сообщения не найдены!", ResponseType.MessageNotFound, 404, "Not Found");
            message = DecryptAndVerify(message);
        }
        if (chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            message = await _messageRepository.GetLastMessageAsync(chatId, dataToken.DeviceId, dataToken.PersonId);

            if (message is null)
                return CreateErrorResponse<string, MessageData>("Сообщения не найдены!", ResponseType.MessageNotFound, 404, "Not Found");
        }
        
        return new BaseResponse<string, MessageData>
        {
            Message = "Последнее сообщение чата",
            Type = ResponseType.Ok, Status = 200, Successfully = true,
            Errors = null, Data = message
        };
    }

    public async Task<BaseResponse<string, MessageData>> GetMessageDataAsync(string accessToken, string chatId, string messageId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, MessageData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, MessageData>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");

        if (message.MessageType != MessageStatus.Service
            && chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup
            && !MessageDeviceKeys.HasKey(message.Keys, dataToken.DeviceId))
            return CreateErrorResponse<string, MessageData>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        if (chat.Type is ChatType.Private or ChatType.Favorites or ChatType.Group)
            message = DecryptAndVerify(message);
        
        return new BaseResponse<string, MessageData>
        {
            Message = "Данные сообщения",
            Type = ResponseType.Ok, Status = 200, Successfully = true, Errors = null, Data = message
        };
    }

    public async Task<BaseResponse<string, MessageData>> DeleteMessageAsync(string accessToken, string chatId, string messageId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, MessageData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, MessageData>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");

        if (message.MessageType == MessageStatus.Service)
            return CreateErrorResponse<string, MessageData>("Системное сообщение нельзя удалить", ResponseType.MessageNotModified, 403, "Forbidden");
        
        var deletedMessage = await _messageRepository.DeleteMessageAndReturnAsync(chatId, messageId);
        bool success = deletedMessage is not null;
        
        if (!success)
            return CreateErrorResponse<string, MessageData>("Сообщение не удалено", ResponseType.MessageNotModified, 400, "Bad Request");

        foreach (var attachment in deletedMessage!.Attachments ?? [])
            _ = DeleteMediaBestEffortAsync(attachment.StorageKey);

        _ = _manager.SendMessageDeleteMessageAsync(message, chat.Persons);
        return new BaseResponse<string, MessageData>
        {
            Message = "Сообщение успешно удалено",
            Type = ResponseType.Ok, Status = 200, Successfully = true, Errors = null, Data = null
        };
    }
    
    public async Task<BaseResponse<string, MessageData>> UpdateMessageAsync(string accessToken, string chatId, string messageId, UpdateMessage messageData)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, MessageData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, MessageData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, MessageData>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");

        if (message.MessageType == MessageStatus.Service)
            return CreateErrorResponse<string, MessageData>("Системное сообщение нельзя изменить", ResponseType.MessageNotModified, 403, "Forbidden");
        
        if (message.ForwardedFrom is not null)
            return CreateErrorResponse<string, MessageData>("Пересланное сообщение нельзя изменить", ResponseType.DeniedForwardMessageUpdated, 403, "Forbidden");
        
        if (chat.Type is ChatType.Private or ChatType.Favorites or ChatType.Group)
        {
            MessageData? updateMessage = DecryptAndVerify(message);
            
            if(updateMessage is null)
                return CreateErrorResponse<string, MessageData>("Сообщение не изменено", ResponseType.MessageNotModified, 400, "Bad Request");
            
            updateMessage.Text = messageData.Text;
            updateMessage.MessageType = MessageStatus.Updated;
            updateMessage.Updated = DateTime.UtcNow;
        
            (string EncryptedText, string IV, string Hmac) dataEncrypt = EncryptAndSign(updateMessage.Text);
        
            var messageCopy = (MessageData)updateMessage.Clone();
            messageCopy.Text = dataEncrypt.EncryptedText;
            messageCopy.IV = dataEncrypt.IV;
            messageCopy.HMAC = dataEncrypt.Hmac;
        
            var success = await _messageRepository.UpdateMessageAsync(messageCopy);
        
            if (!success)
                return CreateErrorResponse<string, MessageData>("Сообщение не изменено", ResponseType.MessageNotModified, 400, "Bad Request");
            
            _ = _manager.SendMessageToUserAsync(updateMessage, chat.Persons);
            return new BaseResponse<string, MessageData>
            {
                Message = "Сообщение успешно изменено",
                Type = ResponseType.Ok, Status = 200, Successfully = true, Errors = null, Data = updateMessage
            };
        }

        if (chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            if (messageData.Keys is null || messageData.Signature is null)
                return CreateErrorResponse<string, MessageData>("У сообщения отсутствуют обязательные поля", ResponseType.MissingRequiredFields, 400, "Bad Request");

            if (chat.Type == ChatType.SecretGroup)
            {
                var missingDeviceId = await GetMissingDeviceKeyAsync(chat, messageData.Keys);
                if (missingDeviceId is not null)
                    return CreateErrorResponse<string, MessageData>($"У сообщения отсутствует ключ для устройства {missingDeviceId}", ResponseType.MissingRequiredFields, 400, "Bad Request");
            }
            
            message.Keys = messageData.Keys;
            message.Signature = messageData.Signature;
            
            var success = await _messageRepository.UpdateMessageAsync(message);
        
            if (!success)
                return CreateErrorResponse<string, MessageData>("Сообщение не изменено", ResponseType.MessageNotModified, 400, "Bad Request");
            
            _ = _manager.SendMessageToUserAsync(message, chat.Persons);
            return new BaseResponse<string, MessageData>
            {
                Message = "Сообщение успешно изменено",
                Type = ResponseType.Ok, Status = 200, Successfully = true, Errors = null, Data = message
            };
        }
        
        return CreateErrorResponse<string, MessageData>("Неизвестный тип чата", ResponseType.UnknownChatType, 400, "Bad Request");
    }

    public async Task<BaseResponse<string, string>> ReadTheMessage(string accessToken, string chatId, string messageId)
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
        
        if (message.SenderId == dataToken.PersonId)
            return CreateErrorResponse<string, string>("Вы не можете это сделать для своего сообщения", ResponseType.MessageView, 403, "Forbidden");
        
        if (message.Views.All(v => v.PersonId != dataToken.PersonId))
        {
            ReadMessage readMessage = new ReadMessage
            {
                PersonId = dataToken.PersonId,
                TimeStamp = DateTime.UtcNow
            };

            var added = await _messageRepository.TryAddReadReceiptAsync(chatId, messageId, readMessage);
            if (added)
            {
                await _manager.SendMessageViewMessage(chatId, messageId, chat.Persons.FirstOrDefault(p => p.PersonId == message.SenderId)!);
                await ScheduleAutoDeleteAfterReadIfNeededAsync(message, chat, readMessage.TimeStamp);
            }
        }
        
        return new BaseResponse<string, string>
        {
            Message = "Успешно",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = "Отмечено как прочтенное"
        };
    }

    public async Task<BaseResponse<string, List<PersonReadMessage>>> GetTheReadMessage(string accessToken, string chatId, string messageId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, List<PersonReadMessage>>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, List<PersonReadMessage>>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, List<PersonReadMessage>>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, List<PersonReadMessage>>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        if (message.SenderId != dataToken.PersonId)
            return CreateErrorResponse<string, List<PersonReadMessage>>("Вы не можете это сделать для чужого сообщения", ResponseType.MessageView, 403, "Forbidden");

        List<PersonReadMessage> readMessages = new List<PersonReadMessage>();
        foreach (var personRead in message.Views)
        {
            if (personRead.PersonId == message.SenderId)
                continue;

            var result = await _profileRepository.GetSummaryPersonDataAsync(personRead.PersonId);
            
            if (result is null)
                continue;
            
            PersonReadMessage read = new PersonReadMessage
            {
                Name = result.Name,
                Surname = result.Surname,
                ProfileImageUrl = result.Image?.Url,
                TimeStamp = personRead.TimeStamp,
            };
            readMessages.Add(read);
        }
        
        return new BaseResponse<string, List<PersonReadMessage>>
        {
            Message = "Просмотры сообщения",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = readMessages
        };
    }

    public async Task<BaseResponse<string, CountReadMessage>> GetTheCountReadMessage(string accessToken, string chatId, string messageId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, CountReadMessage>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, CountReadMessage>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, CountReadMessage>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, CountReadMessage>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        return new BaseResponse<string, CountReadMessage>
        {
            Message = "Просмотры сообщения",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = new CountReadMessage{ Count = message.Views.Count(v => v.PersonId != message.SenderId) }
        };
    }

    public async Task<BaseResponse<string, UnReadMessageResult>> GetUnReadMessageAsync(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, UnReadMessageResult>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        var chat = await _messageRepository.GetChatAsync(chatId);
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, UnReadMessageResult>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, UnReadMessageResult>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        var result = await _messageRepository.GetUnReadMessageViewAsync(chatId, dataToken.PersonId);
        _logger.LogError(result.ToString());
        
        return new BaseResponse<string, UnReadMessageResult>
        {
            Message = "Кол-во непрочитанных сообщений",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = new UnReadMessageResult{ Count = result}
        };
    }

    private async Task<BaseResponse<string, SendMessage>> ProcessMessageAsync(string accessToken, string chatId, Message message, 
        CancellationToken cancellationToken, string? replyMessageId = null)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, SendMessage>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        var chat = await _messageRepository.GetChatAsync(chatId);
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, SendMessage>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, SendMessage>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (chat.Type is ChatType.Private or ChatType.SecretPrivate)
        {
            var otherPerson = chat.Persons.FirstOrDefault(p => p.PersonId != dataToken.PersonId);
            if (otherPerson is null)
                return CreateErrorResponse<string, SendMessage>("Пользователь не найден", ResponseType.PersonNotFound, 404, "Not Found");

            var permission = await _otherPersonDataRepository.CanSendDirectMessage(dataToken.PersonId, otherPerson.PersonId);
            if (!permission.CanWrite)
                return CreatePrivacyDeniedResponse<SendMessage>(permission);
        }

        if (chat.Type is not (ChatType.Private or ChatType.Favorites or ChatType.SecretPrivate or ChatType.Group or ChatType.SecretGroup))
        {
            var personRole = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
            if (personRole is null || personRole.Role == Roles.User)
                return CreateErrorResponse<string, SendMessage>("Вам запрещено отправлять сообщения в этот чат", ResponseType.AccessDenied, 403, "Forbidden");
        }

        MessageData? searchMessage;
        if (replyMessageId is not null)
        {
            searchMessage = await _messageRepository.GetMessageByIdAsync(chat.ChatId, replyMessageId, dataToken.PersonId);
            if (searchMessage is null)
                return CreateErrorResponse<string, SendMessage>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        }
        var messageData = CreateMessageAsync(message, chatId, dataToken.PersonId);

        if (replyMessageId is not null)
            messageData.ReplyMessageId = replyMessageId;

        if (chat.Type is ChatType.Private or ChatType.Favorites or ChatType.Group)
        {
            if (message.Keys is not null || message.Signature is not null)
                return CreateErrorResponse<string, SendMessage>("Использование полей 'Signature' и 'Keys' запрещено для данного типа чата.", ResponseType.InvalidMessageFields, 400, "Bad Request");

            var copyMessage = (MessageData)messageData.Clone();
            SaveMessageAsync(copyMessage);
            await _messageRepository.SaveMessageAsync(copyMessage, cancellationToken);
        }
        else if (chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            if (message.Keys is null || message.Signature is null)
                return CreateErrorResponse<string, SendMessage>("У сообщения отсутствуют обязательные поля 'Signature' или 'Keys'", ResponseType.MissingRequiredFields, 400, "Bad Request");

            if (chat.Type == ChatType.SecretGroup)
            {
                var missingDeviceId = await GetMissingDeviceKeyAsync(chat, message.Keys);
                if (missingDeviceId is not null)
                    return CreateErrorResponse<string, SendMessage>($"У сообщения отсутствует ключ для устройства {missingDeviceId}", ResponseType.MissingRequiredFields, 400, "Bad Request");
            }

            await _messageRepository.SaveMessageAsync(messageData, cancellationToken);
        }

        if (chat.Type is (ChatType.Private or ChatType.Favorites or ChatType.SecretPrivate or ChatType.SecretGroup) && chat.HiddenForUsers.Count != 0)
        {
            chat.HiddenForUsers.Clear();
            _ = _chatRepository.UpdateChatDataAsync(chat.ChatId, chat);
        }
        
        ReadMessage readMessage = new ReadMessage
        {
            PersonId = dataToken.PersonId,
            TimeStamp = DateTime.UtcNow
        };
        messageData.Views.Add(readMessage);

        _ = _manager.SendMessageToUserAsync(messageData, chat.Persons);
        MetricsRegistry.MessagesSentCounter.Inc();

        return new BaseResponse<string, SendMessage>
        {
            Message = "Сообщение успешно отправлено",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = new SendMessage { Message = messageData }
        };
    }
    
    /// <summary>
    /// Копирует вложения в пересылаемое сообщение. <see cref="MessageAttachment.StorageKey"/> остаётся прежним (тот же объект в S3).
    /// </summary>
    private static List<MessageAttachment>? CloneForwardedAttachments(IReadOnlyList<MessageAttachment>? source)
    {
        if (source is null || source.Count == 0)
            return null;
        return source.Select(static a => new MessageAttachment
        {
            AttachmentId = a.AttachmentId,
            StorageKey = a.StorageKey,
            OriginalFileName = a.OriginalFileName,
            ContentType = a.ContentType,
            MediaKind = a.MediaKind,
            SizeBytes = a.SizeBytes,
            EncryptedSizeBytes = a.EncryptedSizeBytes,
            Encryption = a.Encryption,
            ChunkSizeBytes = a.ChunkSizeBytes,
            NoncePrefix = a.NoncePrefix,
            CreatedAt = a.CreatedAt,
            Width = a.Width,
            Height = a.Height,
            DurationMs = a.DurationMs,
        }).ToList();
    }

    private async Task<BaseResponse<string, SendMessage>> ProcessForwardMessageAsync(string accessToken, string chatId, 
        CancellationToken cancellationToken, string forwardToChatId, string forwardFromMessageId, Message? message = null)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, SendMessage>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        var chat = await _messageRepository.GetChatAsync(chatId);
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, SendMessage>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, SendMessage>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
            return CreateErrorResponse<string, SendMessage>("Запрещено пересылать сообщения из секретного чата", ResponseType.DeniedForwardFromSecretChat, 403, "Forbidden");

        var targetChat = await _messageRepository.GetChatAsync(forwardToChatId);
        if (targetChat is null || targetChat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, SendMessage>("Чат назначения не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (targetChat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, SendMessage>("Вы не состоите в чате назначения", ResponseType.UserNotInChat, 403, "Forbidden");

        if (targetChat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
            return CreateErrorResponse<string, SendMessage>("Запрещено пересылать сообщения в секретный чат", ResponseType.DeniedForwardFromSecretChat, 403, "Forbidden");

        if (targetChat.Type == ChatType.Private)
        {
            var otherPerson = targetChat.Persons.FirstOrDefault(p => p.PersonId != dataToken.PersonId);
            if (otherPerson is null)
                return CreateErrorResponse<string, SendMessage>("Пользователь не найден", ResponseType.PersonNotFound, 404, "Not Found");

            var permission = await _otherPersonDataRepository.CanSendDirectMessage(dataToken.PersonId, otherPerson.PersonId);
            if (!permission.CanWrite)
                return CreatePrivacyDeniedResponse<SendMessage>(permission);
        }
        
        /** Согласовано с ProcessMessageAsync: в обычные Private / Favorites / Group и т.д. участники с ролью User могут писать и пересылать. */
        if (targetChat.Type is not (ChatType.Private or ChatType.Favorites or ChatType.SecretPrivate or ChatType.Group or ChatType.SecretGroup))
        {
            var personRole = targetChat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
            if (personRole is null || personRole.Role == Roles.User)
                return CreateErrorResponse<string, SendMessage>("Вам запрещено отправлять сообщения в этот чат", ResponseType.AccessDenied, 403, "Forbidden");
        }
        
        var searchMessage = await _messageRepository.GetMessageByIdAsync(chat.ChatId, forwardFromMessageId, dataToken.PersonId);
        if (searchMessage is null)
            return CreateErrorResponse<string, SendMessage>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        searchMessage = DecryptAndVerify(searchMessage);
        if (searchMessage is null)
            return CreateErrorResponse<string, SendMessage>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        ForwardInfo forwardInfo = new ForwardInfo
        {
            OriginalChatId = chatId,
            OriginalMessageId = forwardFromMessageId,
            OriginalSenderId = searchMessage.SenderId
        };
        MessageData mainForwardMessage = new MessageData
        {
            MessageId = Guid.NewGuid().ToString(),
            ChatId = forwardToChatId,
            Text = searchMessage.Text,
            ForwardedFrom = forwardInfo,
            Created = DateTime.UtcNow,
            MessageType = MessageStatus.Send,
            SenderId = dataToken.PersonId
        };
        mainForwardMessage.Attachments = CloneForwardedAttachments(searchMessage.Attachments);
        mainForwardMessage.Views.Add(new ReadMessage
        {
            PersonId = dataToken.PersonId,
            TimeStamp = mainForwardMessage.Created
        });
        
        var copyMessage = (MessageData)mainForwardMessage.Clone();
        SaveMessageAsync(copyMessage);
        await _messageRepository.SaveMessageAsync(copyMessage, cancellationToken);
        
        _ = _manager.SendMessageToUserAsync(mainForwardMessage, targetChat.Persons);
        MetricsRegistry.MessagesSentCounter.Inc();

        MessageData? addMessage = null;
        if (message is not null)
        {
            if (message.Keys is not null || message.Signature is not null)
                return CreateErrorResponse<string, SendMessage>("Использование полей 'Signature' и 'Keys' запрещено для данного типа чата.", ResponseType.InvalidMessageFields, 400, "Bad Request");

            
            addMessage = CreateMessageAsync(message, forwardToChatId, dataToken.PersonId);
            addMessage.ReplyMessageId = mainForwardMessage.MessageId;
            
            var copyMessage1 = (MessageData)addMessage.Clone();
            SaveMessageAsync(copyMessage1);
            await _messageRepository.SaveMessageAsync(copyMessage1, cancellationToken);
            _ = _manager.SendMessageToUserAsync(addMessage, targetChat.Persons);
            MetricsRegistry.MessagesSentCounter.Inc();
        }
        
        return new BaseResponse<string, SendMessage>
        {
            Message = "Сообщение успешно переслано",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = addMessage is not null ? new SendMessage { Message = addMessage } : new SendMessage { Message = mainForwardMessage}
        };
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

    private BaseResponse<string, TData> CreatePrivacyDeniedResponse<TData>(ChatPermissionStatusResponse permission)
    {
        return permission.Reason switch
        {
            "UserBlocked" => CreateErrorResponse<string, TData>("Вы заблокировали этого пользователя", ResponseType.UserBlocked, 403, "Forbidden"),
            "BlockedByUser" => CreateErrorResponse<string, TData>("Пользователь заблокировал вас", ResponseType.BlockedByUser, 403, "Forbidden"),
            _ => CreateErrorResponse<string, TData>("Пользователь запретил входящие личные сообщения", ResponseType.PrivacyDenied, 403, "Forbidden")
        };
    }
    
    private BaseResponse<string, MessagesPagination> CreateSuccessResponse(
        List<MessageData> messages, long totalCount, int limit, int offset, int nextOffset)
    {
        return new BaseResponse<string, MessagesPagination>
        {
            Message = "Сообщения",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = new MessagesPagination
            {
                Pagination = new PaginationResult
                {
                    TotalCount = totalCount,
                    Limit = limit,
                    Offset = offset,
                    NextOffset = nextOffset >= totalCount ? 0 : nextOffset,
                    ReturnedCount = messages.Count
                },
                Messages = messages
            }
        };
    }
    
    private (string EncryptedText, string IV, string Hmac) EncryptAndSign(string plainText)
    {
        // Генерация IV
        var iv = RandomNumberGenerator.GetBytes(16);

        // Шифрование
        IMessageEncryptionService encryption = new MessageEncryptionService(_aesKey, iv);
        var encryptedText = encryption.Encrypt(plainText);
        var ivBase64 = Convert.ToBase64String(iv);
        
        // Вычисляем HMAC от зашифрованного текста
        IHmacService hmacService = new HmacService(_hmacKey);
        var hmac = hmacService.ComputeHmac(encryptedText);

        return (encryptedText, ivBase64, hmac);
    }
    
    public MessageData? DecryptAndVerify(MessageData messageData)
    {
        if (messageData.MessageType == MessageStatus.Service)
            return messageData;

        IHmacService hmacService = new HmacService(_hmacKey);
        var result = hmacService.VerifyHmac(messageData.Text, messageData.HMAC!);

        if (!result)
        {
            _logger.LogWarning("Подпись hmac не совпадает для сообщения: {messageId}", messageData.Id);
            return null;
        }
        
        var iv = Convert.FromBase64String(messageData.IV!);
        IMessageEncryptionService encryption = new MessageEncryptionService(_aesKey, iv);
        var decryptedText = encryption.Decrypt(messageData.Text);
        messageData.Text = decryptedText;
        return messageData;
    }
    
    public List<MessageData> DecryptAndVerifyMany(List<MessageData> messages)
    {
        return messages
            .Select(DecryptAndVerify)
            .Where(m => m != null)
            .ToList()!;
    }

    private async Task<string?> GetMissingDeviceKeyAsync(ChatDocument chat, Dictionary<string, string> keys)
    {
        var groupKeys = await GetGroupPublicKeysAsync(chat);
        foreach (var device in groupKeys.SelectMany(p => p.Keys))
        {
            if (!MessageDeviceKeys.HasKey(keys, device.DeviceId))
                return device.DeviceId;
        }

        return null;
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

    /// <summary>
    /// Создает объект сообщения
    /// </summary>
    /// <param name="message">Данные сообщения</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="ownerPersonId">Автор сообщения</param>
    /// <returns></returns>
    private MessageData CreateMessageAsync(Message message, string chatId, string ownerPersonId)
    {
        MessageData messageData = new MessageData
        {
            MessageId = Guid.NewGuid().ToString(),
            ChatId = chatId,
            Text = message.Text,
            Created = DateTime.UtcNow,
            MessageType = MessageStatus.Send,
            SenderId = ownerPersonId,
            Signature = message.Signature,
            Keys = message.Keys
        };

        // Автор всегда "прочитал" своё исходящее сообщение.
        // Это важно для unread-счётчиков, иначе пользователь будет видеть собственные сообщения как непрочитанные.
        messageData.Views.Add(new ReadMessage
        {
            PersonId = ownerPersonId,
            TimeStamp = messageData.Created
        });
        
        return messageData;
    }

    /// <summary>
    /// Шифрует сообщение 
    /// </summary>
    /// <param name="messageData"></param>
    private void SaveMessageAsync(MessageData messageData)
    {
        (string EncryptedText, string IV, string Hmac) dataEncrypt = EncryptAndSign(messageData.Text);
        messageData.Text = dataEncrypt.EncryptedText;
        messageData.IV = dataEncrypt.IV;
        messageData.HMAC = dataEncrypt.Hmac;
    }

    private async Task DeleteMediaBestEffortAsync(string storageKey)
    {
        try
        {
            await _s3Service.DeleteMediaAsync(storageKey);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Не удалось удалить media object {StorageKey} после удаления сообщения", storageKey);
        }
    }

    private async Task ScheduleAutoDeleteAfterReadIfNeededAsync(MessageData message, ChatDocument chat, DateTime readAt)
    {
        if (chat.Type is not (ChatType.Private or ChatType.SecretPrivate)
            || chat is not PrivateChatDocument privateChat
            || message.MessageType == MessageStatus.Service
            || message.SenderId == ChatServiceMessageService.SystemSenderId)
            return;

        var delay = privateChat.AutoDeleteAfterRead.ToTimeSpan();
        if (delay is null)
            return;

        var autoDeleteAt = readAt.Add(delay.Value);
        var scheduled = await _messageRepository.SetMessageAutoDeleteAtAsync(message.ChatId, message.MessageId, autoDeleteAt);
        if (!scheduled)
            return;

        _ = DeleteMessageAfterDelayAsync(message.ChatId, message.MessageId, delay.Value);
    }

    private async Task DeleteMessageAfterDelayAsync(string chatId, string messageId, TimeSpan delay)
    {
        try
        {
            await Task.Delay(delay);
            var chat = await _messageRepository.GetChatAsync(chatId);
            if (chat is null)
                return;

            var deleted = await _messageRepository.DeleteMessageAndReturnAsync(chatId, messageId);
            if (deleted is null)
                return;

            foreach (var attachment in deleted.Attachments ?? [])
                _ = DeleteMediaBestEffortAsync(attachment.StorageKey);

            await _manager.SendMessageDeleteMessageAsync(deleted, chat.Persons);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Ошибка автоудаления сообщения {MessageId} в чате {ChatId}", messageId, chatId);
        }
    }
}