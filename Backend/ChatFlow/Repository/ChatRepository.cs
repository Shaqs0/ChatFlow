using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using Microsoft.EntityFrameworkCore;
using MongoDB.Driver;
using StackExchange.Redis;

namespace ChatFlow.Repository;

public class ChatRepository : IChatRepository
{
    private readonly ILogger<ChatRepository> _logger;
    private readonly ApplicationContext _context;
    private readonly IDatabase _database;
    private readonly IMongoCollection<ChatDocument> _chatCollections;
    private readonly IRedisCacheService _cache;

    public ChatRepository(
        ILogger<ChatRepository> logger,
        ApplicationContext context,
        IConnectionMultiplexer connectionMultiplexer,
        IMongoClient client,
        IRedisCacheService cache)
    {
        _logger = logger;
        _context = context;
        _database = connectionMultiplexer.GetDatabase();
        _cache = cache;

        var database = client.GetDatabase("ChatData");
        _chatCollections = database.GetCollection<ChatDocument>("chats");
    }

    // ------------------------------ READS ------------------------------

    public async Task<bool> PersonExistAsync(string personId)
    {
        // Используем единый ключ user:exists из ProfileRepository.UserExistsAsync,
        // чтобы не плодить разные сущности в Redis.
        var key = CacheKeys.UserExists(personId);
        var cached = await _cache.GetAsync<bool?>(key);
        if (cached.HasValue)
            return cached.Value;

        var exists = await _context.Persons.AnyAsync(u => u.PersonId == personId);

        // Кешируем только положительный результат — иначе блокируем регистрацию.
        if (exists)
            await _cache.SetAsync<bool?>(key, true, CacheTtl.UserExists);

        return exists;
    }

    public async Task<string?> GetPrivateChatIdAsync(string personId, string otherPersonId)
    {
        var key = CacheKeys.PrivateChatPair(personId, otherPersonId);
        return await _cache.GetOrSetAsync(
            key,
            async () =>
            {
                var typeFilter = Builders<ChatDocument>.Filter.Or(
                    Builders<ChatDocument>.Filter.Eq(c => c.Type, ChatType.Private),
                    Builders<ChatDocument>.Filter.Eq(c => c.Type, ChatType.SecretPrivate)
                );

                var filter = Builders<ChatDocument>.Filter.And(
                    typeFilter,
                    Builders<ChatDocument>.Filter.Size(c => c.Persons, 2),
                    Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == personId),
                    Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == otherPersonId)
                );

                var chat = await _chatCollections.Find(filter).FirstOrDefaultAsync();
                return chat?.ChatId;
            },
            CacheTtl.PrivateChatLookup);
    }

    public async Task<string?> GetFavoritesChatIdAsync(string personId)
    {
        var key = CacheKeys.FavoritesChat(personId);
        return await _cache.GetOrSetAsync(
            key,
            async () =>
            {
                var filter = Builders<ChatDocument>.Filter.And(
                    Builders<ChatDocument>.Filter.Eq(c => c.Type, ChatType.Favorites),
                    Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == personId)
                );

                var chat = await _chatCollections.Find(filter).FirstOrDefaultAsync();
                return chat?.ChatId;
            },
            CacheTtl.FavoritesChatLookup);
    }

    public async Task<List<string>> GetExistingPersonsAsync(List<string> personIds)
    {
        // Не кешируем списочные запросы по произвольному набору id —
        // ключ был бы плохо сжимаемым и кеш быстро бы засорялся.
        var existingUserIds = await _context.Persons
            .Where(u => personIds.Contains(u.PersonId))
            .Select(u => u.PersonId)
            .ToListAsync();
        return existingUserIds;
    }

    public async Task<string?> GetChatIdFromInviteCode(string inviteCode)
    {
        var key = CacheKeys.ChatByInvite(inviteCode);
        return await _cache.GetOrSetAsync(
            key,
            async () =>
            {
                var result = await _context.Invites
                    .AsNoTracking()
                    .FirstOrDefaultAsync(i => i.InviteCode == inviteCode);
                return result?.ChatId;
            },
            CacheTtl.InviteLookup);
    }

    public async Task<bool> IsPhotoInGroup(string chatId, string photoId)
    {
        var photos = await GetAllPhotos(chatId);
        return photos.Contains(photoId);
    }

    public async Task<List<string>> GetAllPhotos(string chatId)
    {
        return (await _cache.GetOrSetAsync(
            CacheKeys.ChatAllPhotos(chatId),
            async () =>
            {
                var result = await _chatCollections
                    .Find(x => x.ChatId == chatId)
                    .Project(Builders<ChatDocument>.Projection.Expression(
                        x => ((GroupChatDocument)x).PhotoIds
                    ))
                    .FirstOrDefaultAsync();

                return result ?? new List<string>();
            },
            CacheTtl.ChatPhotos)) ?? new List<string>();
    }

    public async Task<string> GetMainPhotoId(string chatId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.ChatMainPhoto(chatId),
            async () =>
            {
                var result = await _chatCollections
                    .Find(x => x.ChatId == chatId)
                    .Project(Builders<ChatDocument>.Projection.Expression(
                        x => ((GroupChatDocument)x).MainPhotoId
                    ))
                    .FirstOrDefaultAsync();

                return result ?? string.Empty;
            },
            CacheTtl.ChatPhotos) ?? string.Empty;
    }

    public async Task<GroupPhotosResponse> GetGroupPhotos(string chatId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.ChatPhotos(chatId),
            async () =>
            {
                var result = await _chatCollections
                    .Find(x => x.ChatId == chatId)
                    .Project(Builders<ChatDocument>.Projection.Expression(x => new GroupPhotosResponse
                    {
                        MainPhotoId = ((GroupChatDocument)x).MainPhotoId ?? string.Empty,
                        PhotoIds = ((GroupChatDocument)x).PhotoIds ?? new List<string>()
                    }))
                    .FirstOrDefaultAsync();

                return result ?? new GroupPhotosResponse();
            },
            CacheTtl.ChatPhotos) ?? new GroupPhotosResponse();
    }

    public async Task<List<ChatDocument>?> GetChats(string personId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.ChatListForUser(personId),
            async () =>
            {
                var filter = Builders<ChatDocument>.Filter.And(
                    Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == personId),
                    Builders<ChatDocument>.Filter.Not(
                        Builders<ChatDocument>.Filter.AnyEq(c => c.HiddenForUsers, personId)
                    )
                );

                return await _chatCollections.Find(filter).ToListAsync();
            },
            CacheTtl.ChatList);
    }

    public async Task<ChatDocument?> GetChat(string chatId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.Chat(chatId),
            async () =>
            {
                var filter = Builders<ChatDocument>.Filter.Eq(c => c.ChatId, chatId);
                return await _chatCollections.Find(filter).FirstOrDefaultAsync();
            },
            CacheTtl.Chat);
    }

    public async Task<List<ChatDocument>> GetAllChatsByPersonAsync(string personId)
    {
        // Не кешируем — используется только при удалении аккаунта; редкий запрос.
        var filter = Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == personId);
        return await _chatCollections.Find(filter).ToListAsync();
    }

    // ------------------------------ WRITES ------------------------------

    public async Task<ChatDocument> CreatePrivateChatAsync(string personId, string otherPersonId)
    {
        var chat = new PrivateChatDocument
        {
            ChatId = Guid.NewGuid().ToString(),
            Type = ChatType.Private,
            CreatedAt = DateTime.UtcNow,
            Persons = new List<ChatUser>
            {
                new() { PersonId = personId, Role = Roles.Owner },
                new() { PersonId = otherPersonId, Role = Roles.User }
            },
            HiddenForUsers = new List<string> { otherPersonId }
        };

        await _chatCollections.InsertOneAsync(chat);

        // Свежесозданный чат: чистим pair-lookup и список чатов отправителя.
        // (для otherPersonId список оставляем — он скрыт пока не напишут)
        await _cache.RemoveAsync(new[]
        {
            CacheKeys.PrivateChatPair(personId, otherPersonId),
            CacheKeys.ChatListForUser(personId)
        });

        return chat;
    }

    public async Task<ChatDocument> CreateFavoritesChatAsync(string personId)
    {
        var chat = new PrivateChatDocument
        {
            ChatId = Guid.NewGuid().ToString(),
            Type = ChatType.Favorites,
            CreatedAt = DateTime.UtcNow,
            Title = "Избранное",
            Persons = new List<ChatUser>
            {
                new() { PersonId = personId, Role = Roles.Owner }
            }
        };

        await _chatCollections.InsertOneAsync(chat);

        await _cache.RemoveAsync(new[]
        {
            CacheKeys.FavoritesChat(personId),
            CacheKeys.ChatListForUser(personId)
        });

        return chat;
    }

    public async Task<ChatDocument> CreateGroupChatAsync(
        string title,
        string ownerPersonId,
        List<string> personIds,
        ChatType chatType,
        GroupTypeChat groupTypeChat)
    {
        var chat = new GroupChatDocument
        {
            ChatId = Guid.NewGuid().ToString(),
            Type = chatType,
            CreatedAt = DateTime.UtcNow,
            Title = title,
            TypeGroup = groupTypeChat,
            Persons = new List<ChatUser>
            {
                new() { PersonId = ownerPersonId, Role = Roles.Owner, Permissions = new Permissions() }
            }
        };

        var invited = personIds
            .Distinct()
            .Where(id => id != ownerPersonId)
            .Select(id => new ChatUser
            {
                PersonId = id,
                Role = Roles.User,
                Permissions = new Permissions()
            })
            .ToList();

        chat.Persons.AddRange(invited);

        await _chatCollections.InsertOneAsync(chat);

        // Список чатов для всех приглашённых пользователей мог измениться.
        var keys = new List<string> { CacheKeys.ChatListForUser(ownerPersonId) };
        keys.AddRange(invited.Select(u => CacheKeys.ChatListForUser(u.PersonId)));
        await _cache.RemoveAsync(keys);

        return chat;
    }

    public async Task<(ChatDocument Chat, bool Added)> AddPersonToGroupChat(string chatId, string personId)
    {
        var newUser = new ChatUser
        {
            PersonId = personId,
            Role = Roles.User,
            Permissions = new Permissions(),
            JoinedAt = DateTime.UtcNow
        };

        var notAlreadyMember = Builders<ChatDocument>.Filter.Not(
            Builders<ChatDocument>.Filter.ElemMatch(x => x.Persons, p => p.PersonId == personId));

        var filter = Builders<ChatDocument>.Filter.And(
            Builders<ChatDocument>.Filter.Eq(x => x.ChatId, chatId),
            notAlreadyMember);

        var update = Builders<ChatDocument>.Update.Push(x => x.Persons, newUser);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            filter,
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        if (result is not null)
        {
            await InvalidateChatAndListsAsync(result, additionalPersonIds: new[] { personId });
            return (result, true);
        }

        var existing = await _chatCollections.Find(x => x.ChatId == chatId).FirstOrDefaultAsync();
        if (existing is null)
            throw new InvalidOperationException($"Групповой чат {chatId} не найден.");

        if (existing.Persons.Exists(p => p.PersonId == personId))
            return (existing, false);

        throw new InvalidOperationException($"Не удалось добавить пользователя {personId} в чат {chatId}.");
    }

    public async Task<ChatDocument?> RemovePersonFromGroupChat(string chatId, string personId)
    {
        // До удаления получаем чат, чтобы знать список оставшихся участников.
        var before = await _chatCollections.Find(x => x.ChatId == chatId).FirstOrDefaultAsync();

        var update = Builders<ChatDocument>.Update
            .PullFilter(x => x.Persons, p => p.PersonId == personId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        var personIdsToInvalidate = (before?.Persons.Select(p => p.PersonId) ?? Enumerable.Empty<string>())
            .Append(personId)
            .Distinct();

        await InvalidateChatAndListsAsync(result ?? before, personIdsToInvalidate);

        return result;
    }

    public async Task<bool> DeleteGroupChat(string chatId)
    {
        var before = await _chatCollections.Find(x => x.ChatId == chatId).FirstOrDefaultAsync();

        var result = await _chatCollections.DeleteOneAsync(x => x.ChatId == chatId);

        if (before is not null)
            await InvalidateChatAndListsAsync(before);

        return result.DeletedCount > 0;
    }

    public async Task<ChatDocument?> EditGroupChat(string chatId, EditGroupChatInfo data)
    {
        var update = Builders<ChatDocument>.Update
            .Set(x => x.Title, data.Title)
            .Set(x => x.Description, data.Description)
            .Set("ICanReadIsOldMessage", data.ICanReadIsOldMessage)
            .Set("TypeGroup", data.TypeGroup);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        await InvalidateChatAndListsAsync(result);
        return result;
    }

    public async Task<ChatDocument?> SetPrivateChatAutoDeleteMode(string chatId, MessageAutoDeleteMode mode)
    {
        var update = Builders<ChatDocument>.Update.Set("AutoDeleteAfterRead", mode);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId && (x.Type == ChatType.Private || x.Type == ChatType.SecretPrivate),
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        await InvalidateChatAndListsAsync(result);
        return result;
    }

    public async Task<ChatDocument?> SetInviteCode(string chatId, string inviteCode, CreateInviteCode data)
    {
        // Запоминаем старый invite code, чтобы выкинуть его из кеша.
        var oldInviteCode = (await _cache.GetAsync<ChatDocument>(CacheKeys.Chat(chatId)) as GroupChatDocument)?.InviteCode
                            ?? (await _chatCollections
                                .Find(x => x.ChatId == chatId)
                                .Project(Builders<ChatDocument>.Projection.Expression(
                                    x => ((GroupChatDocument)x).InviteCode))
                                .FirstOrDefaultAsync());

        var update = Builders<ChatDocument>.Update
            .Set("InviteCode", inviteCode)
            .Set("ExpiresInviteCode", data.ExpiresUrl)
            .Set("MaxPersonInInvite", data.MaxPersonUrl)
            .Set("CurrentPersonInInvite", 0);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        var inviteRow = await _context.Invites.FirstOrDefaultAsync(i => i.ChatId == chatId);
        if (inviteRow is not null)
        {
            inviteRow.InviteCode = inviteCode;
            inviteRow.ExpiresInvite = data.ExpiresUrl;
        }
        else
        {
            await _context.Invites.AddAsync(new Invite
            {
                ChatId = chatId,
                InviteCode = inviteCode,
                ExpiresInvite = data.ExpiresUrl
            });
        }
        await _context.SaveChangesAsync();

        var keys = new List<string>
        {
            CacheKeys.Chat(chatId),
            CacheKeys.ChatByInvite(inviteCode)
        };
        if (!string.IsNullOrEmpty(oldInviteCode))
            keys.Add(CacheKeys.ChatByInvite(oldInviteCode));
        await _cache.RemoveAsync(keys);

        return result;
    }

    public async Task<ChatDocument?> AddPhotoToGroupChat(string chatId, string photoId)
    {
        var update = Builders<ChatDocument>.Update
            .Push("PhotoIds", photoId)
            .Set("MainPhotoId", photoId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        await InvalidatePhotoCachesAsync(chatId);
        return result;
    }

    public async Task<ChatDocument?> ChangeUserRole(string chatId, string personId, Roles newRole)
    {
        var update = Builders<ChatDocument>.Update.Set("Persons.$.Role", newRole);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId && x.Persons.Any(p => p.PersonId == personId),
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        await InvalidateChatAndListsAsync(result);
        return result;
    }

    public async Task<ChatDocument?> SetMainPhoto(string chatId, string photoId)
    {
        var update = Builders<ChatDocument>.Update.Set("MainPhotoId", photoId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        await InvalidatePhotoCachesAsync(chatId);
        return result;
    }

    public async Task<ChatDocument?> RemovePhotoFromGroup(string chatId, string photoId)
    {
        var chat = await _chatCollections
            .Find(x => x.ChatId == chatId)
            .FirstOrDefaultAsync();

        if (chat == null)
            return null;

        var groupChat = (GroupChatDocument)chat;

        var updatedPhotoIds = groupChat.PhotoIds?
            .Where(x => x != photoId)
            .ToList() ?? new List<string>();

        string? newMainPhotoId = groupChat.MainPhotoId == photoId
            ? updatedPhotoIds.FirstOrDefault()
            : groupChat.MainPhotoId;

        var update = Builders<ChatDocument>.Update
            .Set("PhotoIds", updatedPhotoIds)
            .Set("MainPhotoId", newMainPhotoId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument> { ReturnDocument = ReturnDocument.After });

        await InvalidatePhotoCachesAsync(chatId);
        return result;
    }

    public async Task<bool> UpdateChatDataAsync(string chatId, ChatDocument chatDocument)
    {
        try
        {
            var filter = Builders<ChatDocument>.Filter.Eq(c => c.ChatId, chatId);
            var result = await _chatCollections.ReplaceOneAsync(filter, chatDocument);

            if (result.ModifiedCount > 0)
                await InvalidateChatAndListsAsync(chatDocument);

            return result.ModifiedCount > 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при обновлении чата {ChatId}", chatId);
            return false;
        }
    }

    public async Task<bool> DeleteChatAsync(string chatId)
    {
        try
        {
            var before = await _chatCollections.Find(x => x.ChatId == chatId).FirstOrDefaultAsync();

            var filter = Builders<ChatDocument>.Filter.Eq(c => c.ChatId, chatId);
            var result = await _chatCollections.DeleteOneAsync(filter);

            if (before is not null)
                await InvalidateChatAndListsAsync(before);

            // Также сбрасываем все кеш-ключи сообщений этого чата.
            await _cache.RemoveByPatternAsync(CacheKeys.MessagePatternForChat(chatId));
            await _cache.RemoveByPatternAsync(CacheKeys.MessageMetaPatternForChat(chatId));

            return result.DeletedCount > 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при удалении чата {ChatId}", chatId);
            return false;
        }
    }

    public async Task DeleteInvitesForChatAsync(string chatId)
    {
        // Прочитаем invite-коды до удаления — чтобы их выкинуть из кеша по invite→chatId.
        var inviteCodes = await _context.Invites
            .Where(i => i.ChatId == chatId)
            .Select(i => i.InviteCode)
            .ToListAsync();

        await _context.Invites
            .Where(i => i.ChatId == chatId)
            .ExecuteDeleteAsync();

        if (inviteCodes.Count > 0)
            await _cache.RemoveAsync(inviteCodes
                .Where(c => !string.IsNullOrEmpty(c))
                .Select(CacheKeys.ChatByInvite));
    }

    // ------------------------------ helpers ------------------------------

    /// <summary>
    /// Сбрасывает кеш самого чата и кеш списков чатов всех его участников.
    /// </summary>
    private Task InvalidateChatAndListsAsync(ChatDocument? chat, IEnumerable<string>? additionalPersonIds = null)
    {
        if (chat is null && additionalPersonIds is null)
            return Task.CompletedTask;

        var keys = new List<string>();
        if (chat is not null)
        {
            keys.Add(CacheKeys.Chat(chat.ChatId));
            keys.Add(CacheKeys.ChatPublicKeys(chat.ChatId));

            // Для приватных/секретных чатов на 2 участника сбрасываем lookup-кеш по паре
            // person↔person — иначе после смены ChatId (конвертация в SecretPrivate)
            // или удаления чата cache отдаёт устаревший chatId.
            if (chat.Type is ChatType.Private or ChatType.SecretPrivate
                && chat.Persons.Count == 2)
            {
                keys.Add(CacheKeys.PrivateChatPair(chat.Persons[0].PersonId, chat.Persons[1].PersonId));
            }
        }

        var personIds = (chat?.Persons.Select(p => p.PersonId) ?? Enumerable.Empty<string>());
        if (additionalPersonIds is not null)
            personIds = personIds.Concat(additionalPersonIds);

        keys.AddRange(personIds.Distinct().Select(CacheKeys.ChatListForUser));

        return _cache.RemoveAsync(keys);
    }

    /// <summary>
    /// Сбрасывает все кеш-ключи, связанные с фотографиями чата и сам документ чата.
    /// </summary>
    private Task InvalidatePhotoCachesAsync(string chatId) => _cache.RemoveAsync(new[]
    {
        CacheKeys.Chat(chatId),
        CacheKeys.ChatPhotos(chatId),
        CacheKeys.ChatMainPhoto(chatId),
        CacheKeys.ChatAllPhotos(chatId)
    });
}