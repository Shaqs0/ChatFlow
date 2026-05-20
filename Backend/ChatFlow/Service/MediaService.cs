using System.Security.Cryptography;
using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Monitoring;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using Newtonsoft.Json;

namespace ChatFlow.Service;

public class MediaService : IMediaService
{
    private const int MaxFilesPerMessage = 10;
    private const long MaxFileSizeBytes = 500L * 1024 * 1024;
    private const long MaxTotalSizeBytes = 2L * 1024 * 1024 * 1024;

    private static readonly Dictionary<string, MediaKind> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = MediaKind.Image,
        ["image/png"] = MediaKind.Image,
        ["image/webp"] = MediaKind.Image,
        ["image/gif"] = MediaKind.Gif,
        ["video/mp4"] = MediaKind.Video,
        ["video/webm"] = MediaKind.Video,
        ["audio/mpeg"] = MediaKind.Audio,
        ["audio/mp4"] = MediaKind.Audio,
        ["audio/ogg"] = MediaKind.Audio,
        ["application/pdf"] = MediaKind.Document,
        ["application/zip"] = MediaKind.Document,
        ["application/octet-stream"] = MediaKind.Other
    };

    private static readonly byte[] PngSignature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    private readonly ILogger<MediaService> _logger;
    private readonly IMessageRepository _messageRepository;
    private readonly IChatRepository _chatRepository;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IWebSocketConnectionManager _manager;
    private readonly IOtherPersonDataRepository _otherPersonDataRepository;
    private readonly IS3Service _s3Service;
    private readonly IPendingMediaRepository _pendingMediaRepository;
    private readonly IRedisCacheService _cache;
    private readonly byte[] _aesKey;
    private readonly byte[] _hmacKey;

    public MediaService(
        IConfiguration configuration,
        ILogger<MediaService> logger,
        IMessageRepository messageRepository,
        IChatRepository chatRepository,
        IJwtTokenService jwtTokenService,
        IWebSocketConnectionManager manager,
        IOtherPersonDataRepository otherPersonDataRepository,
        IS3Service s3Service,
        IPendingMediaRepository pendingMediaRepository,
        IRedisCacheService cache)
    {
        _logger = logger;
        _messageRepository = messageRepository;
        _chatRepository = chatRepository;
        _jwtTokenService = jwtTokenService;
        _manager = manager;
        _otherPersonDataRepository = otherPersonDataRepository;
        _s3Service = s3Service;
        _pendingMediaRepository = pendingMediaRepository;
        _cache = cache;
        _aesKey = Convert.FromBase64String(configuration["MessageEncryption:Key"]!);
        _hmacKey = Convert.FromBase64String(configuration["MessageEncryption:Hmac"]!);
    }

    public async Task<BaseResponse<string, SendMessage>> SendMediaMessageAsync(
        string accessToken,
        string chatId,
        MediaMessageRequest request,
        CancellationToken cancellationToken)
    {
        var auth = await AuthorizeForSendAsync(accessToken, chatId);
        if (!auth.Response.Successfully)
            return auth.Response;

        var chat = auth.Chat!;
        var personId = auth.PersonId!;
        var files = request.Files.Where(file => file.Length > 0).ToList();

        var signature = string.IsNullOrWhiteSpace(request.Signature) ? null : request.Signature;
        var keysRaw = string.IsNullOrWhiteSpace(request.Keys) ? null : request.Keys;

        if (chat.Type is ChatType.Private or ChatType.Favorites or ChatType.Group
            && (keysRaw is not null || signature is not null))
        {
            return CreateErrorResponse<string, SendMessage>(
                "Поля 'signature' и 'keys' используются только для секретных чатов. Для обычного чата оставьте их пустыми.",
                ResponseType.InvalidMessageFields,
                400,
                "Bad Request");
        }

        Dictionary<string, string>? keys = null;
        if (keysRaw is not null)
        {
            try
            {
                keys = ParseKeys(keysRaw);
            }
            catch (JsonException)
            {
                return CreateErrorResponse<string, SendMessage>(
                    "Поле keys должно быть JSON object формата {\"deviceId\":\"encryptedKey\"}",
                    ResponseType.InvalidMessageFields,
                    400,
                    "Bad Request");
            }

            if (keys is null)
                return CreateErrorResponse<string, SendMessage>(
                    "Поле keys должно быть JSON object формата {\"deviceId\":\"encryptedKey\"}",
                    ResponseType.InvalidMessageFields,
                    400,
                    "Bad Request");
        }

        var validation = await ValidateMediaRequestAsync(chat, request.Text, signature, keys, files, cancellationToken);
        if (validation is not null)
            return validation;

        var message = new MessageData
        {
            MessageId = Guid.NewGuid().ToString(),
            ChatId = chatId,
            Text = request.Text,
            Created = DateTime.UtcNow,
            MessageType = MessageStatus.Send,
            SenderId = personId,
            Signature = signature,
            Keys = keys,
            Attachments = new List<MessageAttachment>(),
            Views = new List<ReadMessage>
            {
                new()
                {
                    PersonId = personId,
                    TimeStamp = DateTime.UtcNow
                }
            }
        };

        var uploadedStorageKeys = new List<string>();
        try
        {
            foreach (var file in files)
            {
                var attachmentId = Guid.NewGuid().ToString();
                var storageKey = BuildStorageKey(chatId, message.MessageId, attachmentId);
                var mediaKind = ResolveMediaKind(file.ContentType, file.FileName);
                var encryption = IsSecretChat(chat.Type)
                    ? MediaEncryptionType.ClientEncrypted
                    : MediaEncryptionType.ServerAesGcmChunked;

                await using var input = file.OpenReadStream();
                var attachment = await _s3Service.UploadMediaAsync(input, new MediaUploadOptions
                {
                    AttachmentId = attachmentId,
                    StorageKey = storageKey,
                    ChatId = chatId,
                    MessageId = message.MessageId,
                    ContentType = ResolveEffectiveContentType(file.ContentType, file.FileName),
                    OriginalFileName = SanitizeFileName(file.FileName),
                    MediaKind = mediaKind,
                    Encryption = encryption,
                    SizeBytes = file.Length
                }, cancellationToken);

                uploadedStorageKeys.Add(storageKey);
                message.Attachments.Add(attachment);
                await _pendingMediaRepository.CreateAsync(new PendingMediaUpload
                {
                    StorageKey = storageKey,
                    PersonId = personId,
                    ChatId = chatId,
                    MessageId = message.MessageId
                }, cancellationToken);
            }

            var messageToSave = (MessageData)message.Clone();
            if (chat.Type is ChatType.Private or ChatType.Favorites or ChatType.Group)
            {
                var encrypted = EncryptAndSign(messageToSave.Text);
                messageToSave.Text = encrypted.EncryptedText;
                messageToSave.IV = encrypted.IV;
                messageToSave.HMAC = encrypted.Hmac;
            }

            await _messageRepository.SaveMessageAsync(messageToSave, cancellationToken);
            await _pendingMediaRepository.MarkAttachedAsync(uploadedStorageKeys, message.MessageId, cancellationToken);

            if (chat.Type is (ChatType.Private or ChatType.Favorites or ChatType.SecretPrivate or ChatType.SecretGroup) && chat.HiddenForUsers.Count != 0)
            {
                chat.HiddenForUsers.Clear();
                _ = _chatRepository.UpdateChatDataAsync(chat.ChatId, chat);
            }

            _ = _manager.SendMessageToUserAsync(message, chat.Persons);
            MetricsRegistry.MessagesSentCounter.Inc();

            return new BaseResponse<string, SendMessage>
            {
                Message = "Сообщение с медиафайлами успешно отправлено",
                Type = ResponseType.Ok,
                Status = 200,
                Successfully = true,
                Data = new SendMessage { Message = message }
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при отправке media message в чат {ChatId}", chatId);
            foreach (var key in uploadedStorageKeys)
                await TryDeleteMediaAsync(key);
            await _pendingMediaRepository.DeleteAsync(uploadedStorageKeys, CancellationToken.None);
            return CreateErrorResponse<string, SendMessage>("Ошибка при загрузке медиафайлов", ResponseType.ErrorUploadFile, 400, "Bad Request");
        }
    }

    public async Task<BaseResponse<string, MessageAttachment>> ReplaceAttachmentAsync(
        string accessToken,
        string chatId,
        string messageId,
        string attachmentId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        var auth = await AuthorizeChatMemberAsync(accessToken, chatId);
        if (!auth.Response.Successfully)
            return CreateErrorResponse<string, MessageAttachment>(auth.Response.Message, auth.Response.Type, auth.Response.Status, auth.Response.Errors!);

        var message = await _messageRepository.GetRawMessageByIdAsync(chatId, messageId);
        if (message is null)
            return CreateErrorResponse<string, MessageAttachment>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");

        if (message.SenderId != auth.PersonId)
            return CreateErrorResponse<string, MessageAttachment>("Можно изменять только свои media attachments", ResponseType.AccessDenied, 403, "Forbidden");

        if (file.Length == 0)
            return CreateErrorResponse<string, MessageAttachment>("Файл пустой", ResponseType.InvalidFile, 400, "Bad Request");

        var validation = await ValidateFilesAsync([file], cancellationToken);
        if (validation is not null)
            return CreateErrorResponse<string, MessageAttachment>(validation.Message, validation.Type, validation.Status, validation.Errors!);

        var storageKey = BuildStorageKey(chatId, messageId, attachmentId);
        var encryption = IsSecretChat(auth.Chat!.Type)
            ? MediaEncryptionType.ClientEncrypted
            : MediaEncryptionType.ServerAesGcmChunked;

        try
        {
            await using var input = file.OpenReadStream();
            var newAttachment = await _s3Service.UploadMediaAsync(input, new MediaUploadOptions
            {
                AttachmentId = attachmentId,
                StorageKey = storageKey,
                ChatId = chatId,
                MessageId = messageId,
                ContentType = ResolveEffectiveContentType(file.ContentType, file.FileName),
                OriginalFileName = SanitizeFileName(file.FileName),
                MediaKind = ResolveMediaKind(file.ContentType, file.FileName),
                Encryption = encryption,
                SizeBytes = file.Length
            }, cancellationToken);

            var oldAttachment = await _messageRepository.ReplaceAttachmentAsync(chatId, messageId, attachmentId, newAttachment);
            if (oldAttachment is null)
            {
                await TryDeleteMediaAsync(newAttachment.StorageKey);
                return CreateErrorResponse<string, MessageAttachment>("Медиа-вложение не найдено", ResponseType.AttachmentNotFound, 404, "Not Found");
            }

            if (oldAttachment.StorageKey != newAttachment.StorageKey)
                await TryDeleteMediaAsync(oldAttachment.StorageKey);

            var updatedMessage = await _messageRepository.GetRawMessageByIdAsync(chatId, messageId);
            if (updatedMessage is not null)
                _ = _manager.SendMessageToUserAsync(updatedMessage, auth.Chat.Persons);

            return new BaseResponse<string, MessageAttachment>
            {
                Message = "Медиа-вложение успешно заменено",
                Type = ResponseType.Ok,
                Status = 200,
                Successfully = true,
                Data = newAttachment
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при замене attachment {AttachmentId}", attachmentId);
            return CreateErrorResponse<string, MessageAttachment>("Ошибка при загрузке медиафайла", ResponseType.ErrorUploadFile, 400, "Bad Request");
        }
    }

    public async Task<BaseResponse<string, MediaDownloadResult>> OpenAttachmentAsync(
        string accessToken,
        string chatId,
        string messageId,
        string attachmentId,
        CancellationToken cancellationToken)
    {
        var auth = await AuthorizeChatMemberAsync(accessToken, chatId);
        if (!auth.Response.Successfully)
            return CreateErrorResponse<string, MediaDownloadResult>(auth.Response.Message, auth.Response.Type, auth.Response.Status, auth.Response.Errors!);

        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, auth.PersonId!);
        if (message is null)
            return CreateErrorResponse<string, MediaDownloadResult>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");

        if (IsSecretChat(auth.Chat!.Type) && !MessageDeviceKeys.HasKey(message.Keys, auth.DeviceId!))
            return CreateErrorResponse<string, MediaDownloadResult>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");

        var attachment = message.Attachments?.FirstOrDefault(x => x.AttachmentId == attachmentId);
        if (attachment is null)
            return CreateErrorResponse<string, MediaDownloadResult>("Медиа-вложение не найдено", ResponseType.AttachmentNotFound, 404, "Not Found");

        var stream = await _s3Service.OpenMediaStreamAsync(attachment, cancellationToken);
        return new BaseResponse<string, MediaDownloadResult>
        {
            Message = "Медиа-вложение",
            Type = ResponseType.Ok,
            Status = 200,
            Successfully = true,
            Data = new MediaDownloadResult
            {
                Stream = stream,
                ContentType = attachment.ContentType,
                FileName = attachment.OriginalFileName,
                SizeBytes = attachment.SizeBytes
            }
        };
    }

    private async Task<(BaseResponse<string, SendMessage> Response, ChatDocument? Chat, string? PersonId, string? DeviceId)> AuthorizeForSendAsync(
        string accessToken,
        string chatId)
    {
        var auth = await AuthorizeChatMemberAsync(accessToken, chatId);
        if (!auth.Response.Successfully)
            return (CreateErrorResponse<string, SendMessage>(auth.Response.Message, auth.Response.Type, auth.Response.Status, auth.Response.Errors!), null, null, null);

        if (auth.Chat!.Type is ChatType.Private or ChatType.SecretPrivate)
        {
            var otherPerson = auth.Chat.Persons.FirstOrDefault(p => p.PersonId != auth.PersonId);
            if (otherPerson is null)
                return (CreateErrorResponse<string, SendMessage>("Пользователь не найден", ResponseType.PersonNotFound, 404, "Not Found"), null, null, null);

            var permission = await _otherPersonDataRepository.CanSendDirectMessage(auth.PersonId!, otherPerson.PersonId);
            if (!permission.CanWrite)
                return (CreatePrivacyDeniedResponse<SendMessage>(permission), null, null, null);
        }

        if (auth.Chat.Type is not (ChatType.Private or ChatType.Favorites or ChatType.SecretPrivate or ChatType.Group or ChatType.SecretGroup))
        {
            var personRole = auth.Chat.Persons.FirstOrDefault(p => p.PersonId == auth.PersonId);
            if (personRole is null || personRole.Role == Roles.User)
                return (CreateErrorResponse<string, SendMessage>("Вам запрещено отправлять сообщения в этот чат", ResponseType.AccessDenied, 403, "Forbidden"), null, null, null);
        }

        return (new BaseResponse<string, SendMessage> { Successfully = true, Status = 200, Type = ResponseType.Ok, Message = "Ok" }, auth.Chat, auth.PersonId, auth.DeviceId);
    }

    private async Task<(BaseResponse<string, object> Response, ChatDocument? Chat, string? PersonId, string? DeviceId)> AuthorizeChatMemberAsync(
        string accessToken,
        string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return (CreateErrorResponse<string, object>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden"), null, null, null);

        var chat = await _messageRepository.GetChatAsync(chatId);
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return (CreateErrorResponse<string, object>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found"), null, null, null);

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return (CreateErrorResponse<string, object>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden"), null, null, null);

        return (new BaseResponse<string, object> { Successfully = true, Status = 200, Type = ResponseType.Ok, Message = "Ok" }, chat, dataToken.PersonId, dataToken.DeviceId);
    }

    private async Task<BaseResponse<string, SendMessage>?> ValidateMediaRequestAsync(
        ChatDocument chat,
        string text,
        string? signature,
        Dictionary<string, string>? keys,
        List<IFormFile> files,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(text) && files.Count == 0)
            return CreateErrorResponse<string, SendMessage>("Сообщение должно содержать текст или хотя бы один файл", ResponseType.MissingRequiredFields, 400, "Bad Request");

        var fileValidation = await ValidateFilesAsync(files, cancellationToken);
        if (fileValidation is not null)
            return CreateErrorResponse<string, SendMessage>(fileValidation.Message, fileValidation.Type, fileValidation.Status, fileValidation.Errors!);

        if (chat.Type is ChatType.Private or ChatType.Group)
        {
            if (keys is not null || signature is not null)
                return CreateErrorResponse<string, SendMessage>("Использование полей 'Signature' и 'Keys' запрещено для данного типа чата.", ResponseType.InvalidMessageFields, 400, "Bad Request");
        }
        else if (chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            if (keys is null || signature is null)
                return CreateErrorResponse<string, SendMessage>("У сообщения отсутствуют обязательные поля 'Signature' или 'Keys'", ResponseType.MissingRequiredFields, 400, "Bad Request");

            if (chat.Type == ChatType.SecretGroup)
            {
                var missingDeviceId = await GetMissingDeviceKeyAsync(chat, keys);
                if (missingDeviceId is not null)
                    return CreateErrorResponse<string, SendMessage>($"У сообщения отсутствует ключ для устройства {missingDeviceId}", ResponseType.MissingRequiredFields, 400, "Bad Request");
            }
        }

        return null;
    }

    private static Dictionary<string, string>? ParseKeys(string? keysJson)
    {
        if (string.IsNullOrWhiteSpace(keysJson))
            return null;

        return JsonConvert.DeserializeObject<Dictionary<string, string>>(keysJson);
    }

    private async Task<BaseResponse<string, object>?> ValidateFilesAsync(List<IFormFile> files, CancellationToken cancellationToken)
    {
        if (files.Count > MaxFilesPerMessage)
            return CreateErrorResponse<string, object>("К одному сообщению можно прикрепить не больше 10 файлов", ResponseType.TooManyFiles, 400, "Bad Request");

        var total = 0L;
        foreach (var file in files)
        {
            if (file.Length > MaxFileSizeBytes)
                return CreateErrorResponse<string, object>("Файл превышает лимит 500 MB", ResponseType.FileTooLarge, 413, "Payload Too Large");

            total += file.Length;
            if (total > MaxTotalSizeBytes)
                return CreateErrorResponse<string, object>("Суммарный размер файлов превышает лимит 2 GB", ResponseType.FileTooLarge, 413, "Payload Too Large");

            if (!AllowedContentTypes.ContainsKey(ResolveEffectiveContentType(file.ContentType, file.FileName)))
                return CreateErrorResponse<string, object>("Неподдерживаемый тип файла", ResponseType.UnsupportedMediaType, 415, "Unsupported Media Type");

            if (!await HasValidMagicBytesAsync(file, cancellationToken))
                return CreateErrorResponse<string, object>("Содержимое файла не соответствует заявленному типу", ResponseType.InvalidFile, 415, "Unsupported Media Type");
        }

        return null;
    }

    private async Task<bool> HasValidMagicBytesAsync(IFormFile file, CancellationToken cancellationToken)
    {
        var effectiveType = ResolveEffectiveContentType(file.ContentType, file.FileName);
        await using var stream = file.OpenReadStream();
        var buffer = new byte[16];
        var read = await stream.ReadAsync(buffer.AsMemory(0, buffer.Length), cancellationToken);
        var span = buffer.AsSpan(0, read);

        if (MatchesDeclaredMagic(effectiveType, span))
            return true;

        if (effectiveType is "video/webm" or "audio/mpeg" or "audio/mp4" or "audio/ogg" or "application/zip")
            return true;

        var detected = DetectContentTypeFromMagic(span);
        if (detected is not null && AllowedContentTypes.ContainsKey(detected))
            return detected == effectiveType || effectiveType == "application/octet-stream";

        return effectiveType == "application/octet-stream";
    }

    private static bool MatchesDeclaredMagic(string contentType, ReadOnlySpan<byte> buffer)
    {
        return contentType switch
        {
            "image/jpeg" => buffer.Length >= 3 && buffer[0] == 0xFF && buffer[1] == 0xD8 && buffer[2] == 0xFF,
            "image/png" => buffer.Length >= 8 && buffer[..8].SequenceEqual(PngSignature),
            "image/gif" => buffer.Length >= 6 && (System.Text.Encoding.ASCII.GetString(buffer[..6]) is "GIF87a" or "GIF89a"),
            "image/webp" => buffer.Length >= 12
                && buffer[0] == (byte)'R' && buffer[1] == (byte)'I' && buffer[2] == (byte)'F' && buffer[3] == (byte)'F'
                && buffer[8] == (byte)'W' && buffer[9] == (byte)'E' && buffer[10] == (byte)'B' && buffer[11] == (byte)'P',
            "application/pdf" => buffer.Length >= 4 && System.Text.Encoding.ASCII.GetString(buffer[..4]) == "%PDF",
            "video/mp4" => buffer.Length >= 12
                && buffer[4] == (byte)'f' && buffer[5] == (byte)'t' && buffer[6] == (byte)'y' && buffer[7] == (byte)'p',
            _ => false
        };
    }

    private static string? DetectContentTypeFromMagic(ReadOnlySpan<byte> buffer)
    {
        if (buffer.Length >= 3 && buffer[0] == 0xFF && buffer[1] == 0xD8 && buffer[2] == 0xFF)
            return "image/jpeg";
        if (buffer.Length >= 8 && buffer[..8].SequenceEqual(PngSignature))
            return "image/png";
        if (buffer.Length >= 6)
        {
            var gif = System.Text.Encoding.ASCII.GetString(buffer[..6]);
            if (gif is "GIF87a" or "GIF89a")
                return "image/gif";
        }
        if (buffer.Length >= 12
            && buffer[0] == (byte)'R' && buffer[1] == (byte)'I' && buffer[2] == (byte)'F' && buffer[3] == (byte)'F'
            && buffer[8] == (byte)'W' && buffer[9] == (byte)'E' && buffer[10] == (byte)'B' && buffer[11] == (byte)'P')
            return "image/webp";
        if (buffer.Length >= 4 && buffer[0] == (byte)'%' && buffer[1] == (byte)'P' && buffer[2] == (byte)'D' && buffer[3] == (byte)'F')
            return "application/pdf";
        if (buffer.Length >= 4 && buffer[0] == 0x50 && buffer[1] == 0x4B)
            return "application/zip";
        if (buffer.Length >= 12
            && buffer[4] == (byte)'f' && buffer[5] == (byte)'t' && buffer[6] == (byte)'y' && buffer[7] == (byte)'p')
            return "video/mp4";

        return null;
    }

    private MediaKind ResolveMediaKind(string contentType, string fileName)
    {
        var normalized = ResolveEffectiveContentType(contentType, fileName);
        if (AllowedContentTypes.TryGetValue(normalized, out var kind))
            return kind;

        return MediaKind.Other;
    }

    private static string ResolveEffectiveContentType(string? contentType, string fileName)
    {
        var normalized = NormalizeContentType(contentType);
        if (AllowedContentTypes.ContainsKey(normalized))
            return normalized;

        normalized = normalized switch
        {
            "image/x-png" or "image/x-citrix-png" => "image/png",
            "image/jpg" or "image/pjpeg" or "image/x-citrix-jpeg" => "image/jpeg",
            "image/x-webp" => "image/webp",
            "audio/x-mpeg" or "audio/mp3" => "audio/mpeg",
            "video/x-matroska" => "video/webm",
            _ => normalized
        };
        if (AllowedContentTypes.ContainsKey(normalized))
            return normalized;

        return Path.GetExtension(fileName).ToLowerInvariant() switch
        {
            ".jpg" or ".jpeg" => "image/jpeg",
            ".png" => "image/png",
            ".webp" => "image/webp",
            ".gif" => "image/gif",
            ".mp4" => "video/mp4",
            ".webm" => "video/webm",
            ".mp3" => "audio/mpeg",
            ".ogg" => "audio/ogg",
            ".m4a" => "audio/mp4",
            ".pdf" => "application/pdf",
            ".zip" => "application/zip",
            _ => NormalizeContentType(contentType)
        };
    }

    private static string NormalizeContentType(string? contentType)
    {
        return string.IsNullOrWhiteSpace(contentType)
            ? "application/octet-stream"
            : contentType.Split(';')[0].Trim().ToLowerInvariant();
    }

    private static string SanitizeFileName(string fileName)
    {
        var name = Path.GetFileName(fileName);
        foreach (var invalid in Path.GetInvalidFileNameChars())
            name = name.Replace(invalid, '_');

        return string.IsNullOrWhiteSpace(name) ? "file" : name;
    }

    private static string BuildStorageKey(string chatId, string messageId, string attachmentId)
    {
        return $"media/{chatId}/{messageId}/{attachmentId}";
    }

    private static bool IsSecretChat(ChatType chatType)
    {
        return chatType is ChatType.SecretPrivate or ChatType.SecretGroup;
    }

    private (string EncryptedText, string IV, string Hmac) EncryptAndSign(string plainText)
    {
        var iv = RandomNumberGenerator.GetBytes(16);
        IMessageEncryptionService encryption = new MessageEncryptionService(_aesKey, iv);
        var encryptedText = encryption.Encrypt(plainText);
        IHmacService hmacService = new HmacService(_hmacKey);
        var hmac = hmacService.ComputeHmac(encryptedText);
        return (encryptedText, Convert.ToBase64String(iv), hmac);
    }

    private async Task<string?> GetMissingDeviceKeyAsync(ChatDocument chat, Dictionary<string, string> keys)
    {
        var cacheKey = CacheKeys.ChatPublicKeys(chat.ChatId);
        var cached = await _cache.GetAsync<List<GroupPublicKeyResponse>>(cacheKey);
        if (cached is null)
        {
            cached = new List<GroupPublicKeyResponse>();
            foreach (var person in chat.Persons)
            {
                cached.Add(new GroupPublicKeyResponse
                {
                    PersonId = person.PersonId,
                    Keys = await _otherPersonDataRepository.GetActivePublicKeys(person.PersonId)
                });
            }
            await _cache.SetAsync(cacheKey, cached, CacheTtl.ChatPublicKeys);
        }

        foreach (var device in cached.SelectMany(person => person.Keys))
        {
            if (!MessageDeviceKeys.HasKey(keys, device.DeviceId))
                return device.DeviceId;
        }

        return null;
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

    private static BaseResponse<TError, TData> CreateErrorResponse<TError, TData>(
        string message,
        ResponseType type,
        int status,
        TError errors)
    {
        return new BaseResponse<TError, TData>
        {
            Message = message,
            Type = type,
            Status = status,
            Successfully = false,
            Data = default,
            Errors = errors
        };
    }

    private async Task TryDeleteMediaAsync(string storageKey)
    {
        try
        {
            await _s3Service.DeleteMediaAsync(storageKey);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Не удалось удалить media object {StorageKey}", storageKey);
        }
    }
}