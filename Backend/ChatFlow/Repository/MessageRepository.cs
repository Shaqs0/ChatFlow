using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using MongoDB.Driver;

namespace ChatFlow.Repository;

public class MessageRepository : IMessageRepository
{
    private readonly ILogger<MessageRepository> _logger;
    private readonly IMongoCollection<ChatDocument> _chatCollections;
    private readonly IMongoCollection<MessageData> _messageCollections;
    private readonly IRedisCacheService _cache;

    public MessageRepository(IMongoClient client, ILogger<MessageRepository> logger, IRedisCacheService cache)
    {
        _logger = logger;
        _cache = cache;

        var chatDatabase = client.GetDatabase("ChatData");
        var messageDatabase = client.GetDatabase("Messages");

        _chatCollections = chatDatabase.GetCollection<ChatDocument>("chats");
        _messageCollections = messageDatabase.GetCollection<MessageData>("messages");
    }

    // ------------------------------ READS ------------------------------

    public async Task<ChatDocument?> GetChatAsync(string chatId)
    {
        // Используем единый ключ кеша чата (тот же что и в ChatRepository.GetChat).
        return await _cache.GetOrSetAsync(
            CacheKeys.Chat(chatId),
            async () =>
            {
                var filter = Builders<ChatDocument>.Filter.Eq(chat => chat.ChatId, chatId);
                return await _chatCollections.Find(filter).FirstOrDefaultAsync();
            },
            CacheTtl.Chat);
    }

    public async Task<(List<MessageData> Messages, long TotalCount)> GetMessagesByChatIdAsync(
        string chatId, int limit, int offset, string personId)
    {
        // Пагинированные списки сообщений не кешируем — слишком высокая cardinality
        // (limit×offset × clearedAt × personId), пользы мало, кеш быстро бы засорялся.
        try
        {
            var chat = await GetChatAsync(chatId);
            chat!.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt);

            var filter = Builders<MessageData>.Filter.And(
                Builders<MessageData>.Filter.Eq(x => x.ChatId, chatId)
            );

            if (clearedAt != default)
                filter &= Builders<MessageData>.Filter.Gt(x => x.Created, clearedAt);

            var totalCount = await _messageCollections.CountDocumentsAsync(filter);

            var messages = await _messageCollections
                .Find(filter)
                .SortByDescending(x => x.Created)
                .Skip(offset)
                .Limit(limit)
                .ToListAsync();

            return (messages, totalCount);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при получении сообщений для чата {ChatId}", chatId);
            return (new List<MessageData>(), 0);
        }
    }

    public async Task<(List<MessageData> Messages, long TotalCount)> GetMessagesByChatIdAsync(
        string chatId, int limit, int offset, string deviceId, string personId)
    {
        try
        {
            var chat = await GetChatAsync(chatId);
            chat!.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt);

            var deviceMessageFilter = BuildDeviceKeysFilter(deviceId);

            var filter = Builders<MessageData>.Filter.And(
                Builders<MessageData>.Filter.Eq(x => x.ChatId, chatId),
                deviceMessageFilter
            );

            if (clearedAt != default)
                filter &= Builders<MessageData>.Filter.Gt(x => x.Created, clearedAt);

            var totalCount = await _messageCollections.CountDocumentsAsync(filter);

            var messages = await _messageCollections
                .Find(filter)
                .SortByDescending(x => x.Created)
                .Skip(offset)
                .Limit(limit)
                .ToListAsync();

            return (messages, totalCount);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при получении сообщений для чата {ChatId} и устройства {DeviceId}", chatId, deviceId);
            return (new List<MessageData>(), 0);
        }
    }

    public async Task<MessageData?> GetLastMessageAsync(string chatId, string personId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.LastMessage(chatId, personId),
            async () =>
            {
                try
                {
                    var chat = await GetChatAsync(chatId);
                    chat!.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt);

                    var filter = Builders<MessageData>.Filter.Eq(x => x.ChatId, chatId);

                    if (clearedAt != default)
                        filter &= Builders<MessageData>.Filter.Gt(x => x.Created, clearedAt);

                    return await _messageCollections
                        .Find(filter)
                        .SortByDescending(x => x.Created)
                        .Limit(1)
                        .FirstOrDefaultAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Ошибка при получении последнего сообщения для чата {ChatId}", chatId);
                    return null;
                }
            },
            CacheTtl.LastMessage);
    }

    public async Task<MessageData?> GetLastMessageAsync(string chatId, string deviceId, string personId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.LastMessageForDevice(chatId, deviceId, personId),
            async () =>
            {
                try
                {
                    var chat = await GetChatAsync(chatId);
                    chat!.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt);

                    var deviceMessageFilter = BuildDeviceKeysFilter(deviceId);

                    var filter = Builders<MessageData>.Filter.And(
                        Builders<MessageData>.Filter.Eq(x => x.ChatId, chatId),
                        deviceMessageFilter
                    );

                    if (clearedAt != default)
                        filter &= Builders<MessageData>.Filter.Gt(x => x.Created, clearedAt);

                    return await _messageCollections
                        .Find(filter)
                        .SortByDescending(x => x.Created)
                        .Limit(1)
                        .FirstOrDefaultAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Ошибка при получении последнего сообщения для чата {ChatId} и устройства {DeviceId}", chatId, deviceId);
                    return null;
                }
            },
            CacheTtl.LastMessage);
    }

    public async Task<MessageData?> GetMessageByIdAsync(string chatId, string messageId, string personId)
    {
        // Сообщение само по себе кешируется по {chatId, messageId} — независимо от personId.
        // Однако с учётом ClearedMessagesForUsers нужно проверить clearedAt после чтения.
        var cached = await _cache.GetAsync<MessageData>(CacheKeys.Message(chatId, messageId));
        if (cached is not null)
        {
            var chat = await GetChatAsync(chatId);
            if (chat is not null
                && chat.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt)
                && clearedAt != default
                && cached.Created <= clearedAt)
            {
                return null;
            }
            return cached;
        }

        try
        {
            var chatFromDb = await GetChatAsync(chatId);
            chatFromDb!.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt);

            var filter = Builders<MessageData>.Filter.And(
                Builders<MessageData>.Filter.Eq(x => x.ChatId, chatId),
                Builders<MessageData>.Filter.Eq(x => x.MessageId, messageId)
            );

            var raw = await _messageCollections.Find(filter).FirstOrDefaultAsync();

            if (raw is not null)
                await _cache.SetAsync(CacheKeys.Message(chatId, messageId), raw, CacheTtl.Message);

            // После того как закешировали "сырое" сообщение, применяем фильтр clearedAt
            // именно для возврата клиенту.
            if (raw is not null && clearedAt != default && raw.Created <= clearedAt)
                return null;

            return raw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при получении сообщения {MessageId} в чате {ChatId}", messageId, chatId);
            return null;
        }
    }

    public async Task<MessageData?> GetRawMessageByIdAsync(string chatId, string messageId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.Message(chatId, messageId),
            async () =>
            {
                var filter = Builders<MessageData>.Filter.And(
                    Builders<MessageData>.Filter.Eq(x => x.ChatId, chatId),
                    Builders<MessageData>.Filter.Eq(x => x.MessageId, messageId)
                );

                return await _messageCollections.Find(filter).FirstOrDefaultAsync();
            },
            CacheTtl.Message);
    }

    public async Task<MessageAttachment?> GetAttachmentAsync(string chatId, string messageId, string attachmentId)
    {
        var message = await GetRawMessageByIdAsync(chatId, messageId);
        return message?.Attachments?.FirstOrDefault(attachment => attachment.AttachmentId == attachmentId);
    }

    public async Task<List<MessageData>> GetMessagesByIdsAsync(string chatId, List<string> messageIds, string personId)
    {
        var result = new List<MessageData>();
        var missing = new List<string>();

        // Пробуем взять каждое сообщение из кеша; что не нашли — добираем одной выборкой из Mongo.
        foreach (var id in messageIds)
        {
            var cached = await _cache.GetAsync<MessageData>(CacheKeys.Message(chatId, id));
            if (cached is not null)
                result.Add(cached);
            else
                missing.Add(id);
        }

        if (missing.Count == 0)
        {
            return await ApplyClearedAtFilterAsync(result, chatId, personId);
        }

        try
        {
            var filter = Builders<MessageData>.Filter.And(
                Builders<MessageData>.Filter.Eq(x => x.ChatId, chatId),
                Builders<MessageData>.Filter.In(x => x.MessageId, missing)
            );

            var fetched = await _messageCollections.Find(filter).ToListAsync();

            foreach (var msg in fetched)
                await _cache.SetAsync(CacheKeys.Message(chatId, msg.MessageId), msg, CacheTtl.Message);

            result.AddRange(fetched);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при получении сообщений по списку Id для чата {ChatId}", chatId);
        }

        return await ApplyClearedAtFilterAsync(result, chatId, personId);
    }

    public async Task SaveMessageAsync(MessageData message, CancellationToken token)
    {
        await _messageCollections.InsertOneAsync(message, null, token);

        // Сообщение появилось — устаревает кеш "последнего сообщения" и unread-счётчиков
        // для всех участников чата. SCAN-инвалидация по шаблону.
        await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:msg:last:{message.ChatId}:*");
        await InvalidateUnreadCachesForChatAsync(message.ChatId);
    }

    public async Task<bool> TryAddReadReceiptAsync(string chatId, string messageId, ReadMessage readReceipt)
    {
        try
        {
            var filter = Builders<MessageData>.Filter.And(
                Builders<MessageData>.Filter.Eq(m => m.ChatId, chatId),
                Builders<MessageData>.Filter.Eq(m => m.MessageId, messageId),
                Builders<MessageData>.Filter.Ne(m => m.SenderId, readReceipt.PersonId),
                Builders<MessageData>.Filter.Not(
                    Builders<MessageData>.Filter.ElemMatch(
                        m => m.Views,
                        v => v.PersonId == readReceipt.PersonId)));

            var update = Builders<MessageData>.Update
                .Push(m => m.Views, readReceipt)
                .CurrentDate(m => m.Updated);

            var result = await _messageCollections.UpdateOneAsync(filter, update);
            if (result.ModifiedCount > 0)
                await InvalidateReadReceiptCachesAsync(chatId, messageId);

            return result.ModifiedCount > 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при добавлении прочтения сообщения {MessageId}", messageId);
            return false;
        }
    }

    public async Task<int> GetCountMessageView(string chatId, string messageId)
    {
        var key = CacheKeys.MessageViews(chatId, messageId);
        var cached = await _cache.GetAsync<int?>(key);
        if (cached.HasValue)
            return cached.Value;

        var filter = Builders<MessageData>.Filter.And(
            Builders<MessageData>.Filter.Eq(m => m.ChatId, chatId),
            Builders<MessageData>.Filter.Eq(m => m.MessageId, messageId)
        );

        var message = await _messageCollections.Find(filter).FirstOrDefaultAsync();
        var count = message?.Views?.Count ?? 0;

        await _cache.SetAsync<int?>(key, count, CacheTtl.MessageViews);
        return count;
    }

    public async Task<int> GetUnReadMessageViewAsync(string chatId, string personId)
    {
        var key = CacheKeys.UnreadCount(chatId, personId);
        var cached = await _cache.GetAsync<int?>(key);
        if (cached.HasValue)
            return cached.Value;

        var chat = await GetChatAsync(chatId);

        var filter = Builders<MessageData>.Filter.And(
            Builders<MessageData>.Filter.Eq(m => m.ChatId, chatId),
            Builders<MessageData>.Filter.Ne(m => m.SenderId, personId),
            Builders<MessageData>.Filter.Not(
                Builders<MessageData>.Filter.ElemMatch(
                    m => m.Views,
                    v => v.PersonId == personId
                )
            )
        );

        if (chat is not null
            && chat.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt)
            && clearedAt != default)
            filter &= Builders<MessageData>.Filter.Gt(m => m.Created, clearedAt);

        var count = (int)await _messageCollections.CountDocumentsAsync(filter);
        await _cache.SetAsync<int?>(key, count, CacheTtl.UnreadCount);
        return count;
    }

    // ------------------------------ WRITES ------------------------------

    public async Task<bool> UpdateMessageAsync(MessageData updatedMessage)
    {
        try
        {
            updatedMessage.Updated = DateTime.UtcNow;
            var result = await _messageCollections.ReplaceOneAsync(
                m => m.ChatId == updatedMessage.ChatId && m.MessageId == updatedMessage.MessageId,
                updatedMessage
            );

            if (result.ModifiedCount > 0)
            {
                await _cache.SetAsync(
                    CacheKeys.Message(updatedMessage.ChatId, updatedMessage.MessageId),
                    updatedMessage,
                    CacheTtl.Message);

                await _cache.RemoveByPatternAsync(
                    $"{CacheKeys.Prefix}:msg:last:{updatedMessage.ChatId}:*");

                await InvalidateReadReceiptCachesAsync(updatedMessage.ChatId, updatedMessage.MessageId);
            }

            return result.ModifiedCount > 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при обновлении сообщения {MessageId}", updatedMessage.MessageId);
            return false;
        }
    }

    public async Task<bool> SetMessageAutoDeleteAtAsync(string chatId, string messageId, DateTime autoDeleteAt)
    {
        var filter = Builders<MessageData>.Filter.And(
            Builders<MessageData>.Filter.Eq(m => m.ChatId, chatId),
            Builders<MessageData>.Filter.Eq(m => m.MessageId, messageId),
            Builders<MessageData>.Filter.Ne(m => m.MessageType, MessageStatus.Service));

        var update = Builders<MessageData>.Update.Set(m => m.AutoDeleteAt, autoDeleteAt);
        var result = await _messageCollections.UpdateOneAsync(filter, update);

        if (result.ModifiedCount > 0)
            await _cache.RemoveAsync(CacheKeys.Message(chatId, messageId));

        return result.ModifiedCount > 0;
    }

    public Task<List<MessageData>> GetExpiredAutoDeleteMessagesAsync(DateTime now, int limit)
    {
        var filter = Builders<MessageData>.Filter.And(
            Builders<MessageData>.Filter.Ne(m => m.MessageType, MessageStatus.Service),
            Builders<MessageData>.Filter.Ne(m => m.AutoDeleteAt, null),
            Builders<MessageData>.Filter.Lte(m => m.AutoDeleteAt, now));

        return _messageCollections
            .Find(filter)
            .SortBy(m => m.AutoDeleteAt)
            .Limit(limit)
            .ToListAsync();
    }

    public async Task<MessageAttachment?> ReplaceAttachmentAsync(
        string chatId,
        string messageId,
        string attachmentId,
        MessageAttachment newAttachment)
    {
        try
        {
            var message = await GetRawMessageByIdAsync(chatId, messageId);
            var oldAttachment = message?.Attachments?.FirstOrDefault(attachment => attachment.AttachmentId == attachmentId);
            if (message is null || oldAttachment is null || message.Attachments is null)
                return null;

            var index = message.Attachments.FindIndex(attachment => attachment.AttachmentId == attachmentId);
            if (index < 0)
                return null;

            newAttachment.AttachmentId = attachmentId;
            message.Attachments[index] = newAttachment;
            message.Updated = DateTime.UtcNow;

            var result = await _messageCollections.ReplaceOneAsync(
                m => m.ChatId == chatId && m.MessageId == messageId,
                message);

            if (result.ModifiedCount <= 0)
                return null;

            await _cache.SetAsync(CacheKeys.Message(chatId, messageId), message, CacheTtl.Message);
            await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:msg:last:{chatId}:*");

            return oldAttachment;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при замене attachment {AttachmentId} сообщения {MessageId}", attachmentId, messageId);
            return null;
        }
    }

    public async Task<bool> DeleteMessageAsync(string chatId, string messageId)
    {
        var deleted = await DeleteMessageAndReturnAsync(chatId, messageId);
        return deleted is not null;
    }

    public async Task<MessageData?> DeleteMessageAndReturnAsync(string chatId, string messageId)
    {
        try
        {
            var filter = Builders<MessageData>.Filter.And(
                Builders<MessageData>.Filter.Eq(m => m.ChatId, chatId),
                Builders<MessageData>.Filter.Eq(m => m.MessageId, messageId)
            );

            var deleted = await _messageCollections.FindOneAndDeleteAsync(filter);

            if (deleted is not null)
            {
                await _cache.RemoveAsync(new[]
                {
                    CacheKeys.Message(chatId, messageId),
                    CacheKeys.MessageViews(chatId, messageId)
                });

                await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:msg:last:{chatId}:*");
                await InvalidateUnreadCachesForChatAsync(chatId);
            }

            return deleted;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при удалении сообщения {MessageId} в чате {ChatId}", messageId, chatId);
            return null;
        }
    }

    public async Task<bool> DeleteAllMessageAsync(string chatId)
    {
        try
        {
            var filter = Builders<MessageData>.Filter.Eq(m => m.ChatId, chatId);

            var result = await _messageCollections.DeleteManyAsync(filter);

            // Все ключи сообщений и метаданных этого чата — выкидываем через SCAN.
            await _cache.RemoveByPatternAsync(CacheKeys.MessagePatternForChat(chatId));
            await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:msg:last:{chatId}:*");
            await InvalidateUnreadCachesForChatAsync(chatId);
            await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:msg:views:{chatId}:*");

            return result.DeletedCount > 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при удалении всех сообщений в чате {ChatId}", chatId);
            return false;
        }
    }

    /// <summary>
    /// Применяет фильтр ClearedMessagesForUsers к закешированным сообщениям перед
    /// возвратом клиенту (clearedAt — это per-user отсечение видимой истории).
    /// </summary>
    private async Task<List<MessageData>> ApplyClearedAtFilterAsync(
        List<MessageData> messages, string chatId, string personId)
    {
        if (messages.Count == 0)
            return messages;

        var chat = await GetChatAsync(chatId);
        if (chat is null
            || !chat.ClearedMessagesForUsers.TryGetValue(personId, out var clearedAt)
            || clearedAt == default)
            return messages;

        return messages.Where(m => m.Created > clearedAt).ToList();
    }

    private Task InvalidateUnreadCachesForChatAsync(string chatId) =>
        _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:msg:unread:{chatId}:*");

    private async Task InvalidateReadReceiptCachesAsync(string chatId, string messageId)
    {
        await _cache.RemoveAsync(new[]
        {
            CacheKeys.Message(chatId, messageId),
            CacheKeys.MessageViews(chatId, messageId)
        });
        await InvalidateUnreadCachesForChatAsync(chatId);
        await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:msg:last:{chatId}:*");
    }

    private static FilterDefinition<MessageData> BuildDeviceKeysFilter(string deviceId)
    {
        var keyFilters = MessageDeviceKeys.GetMongoKeyFieldCandidates(deviceId)
            .Select(id => Builders<MessageData>.Filter.Exists($"Keys.{id}"))
            .Cast<FilterDefinition<MessageData>>()
            .ToList();

        keyFilters.Add(Builders<MessageData>.Filter.Eq(x => x.MessageType, MessageStatus.Service));
        return Builders<MessageData>.Filter.Or(keyFilters);
    }
}