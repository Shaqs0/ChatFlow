using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using MongoDB.Driver;
using StackExchange.Redis;

namespace ChatFlow.Repository;

public class OtherPersonDataRepository: IOtherPersonDataRepository
{
    private readonly ILogger<OtherPersonDataRepository> _logger;
    private readonly IMongoCollection<OtherPersonData> _userCollections;
    private readonly IDatabase _redis;
    private readonly IRedisCacheService _cache;

    public OtherPersonDataRepository(
        IMongoClient client,
        ILogger<OtherPersonDataRepository> logger,
        IConnectionMultiplexer connectionMultiplexer,
        IRedisCacheService cache)
    {
        _logger = logger;
        _cache = cache;
        
        var emojiDatabase = client.GetDatabase("PersonData");
        _userCollections = emojiDatabase.GetCollection<OtherPersonData>("Data");

        _redis = connectionMultiplexer.GetDatabase();
    }

    public async Task InitializePersonData(string personId)
    {
        try
        {
            var existingPerson = await _userCollections.Find(x => x.PersonId == personId).FirstOrDefaultAsync();

            if (existingPerson != null)
            {
                _logger.LogInformation($"Person data for ID '{personId}' already exists. Skipping initialization.");
                return;
            }
            
            OtherPersonData personData = new OtherPersonData
            {
                PersonId = personId,
                PublicKeys = new(),
                PrivacySettings = new(),
                BlockedUsers = new()
            };

            await _userCollections.InsertOneAsync(personData);
            _logger.LogInformation($"New person data for ID '{personId}' initialized.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, $"Error while initializing person data for ID '{personId}'.");
            throw;
        }
    }

    public async Task AddPublicKey(string personId, string publicKey, string deviceId)
    {
        var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, personId);

        var update = Builders<OtherPersonData>.Update
            .Set($"PublicKeys.{deviceId}", new DeviceKeyData
            {
                PublicKey = publicKey,
                Status = true
            })
            .SetOnInsert(e => e.PersonId, personId);

        await _userCollections.UpdateOneAsync(
            filter,
            update,
            new UpdateOptions { IsUpsert = true }
        );
        
        await _redis.KeyDeleteAsync($"public_keys:{personId}");
        await _cache.RemoveAsync(CacheKeys.PublicKeys(personId));
        await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:chat:publicKeys:*");
    }
    
    public async Task UpdatePublicKeyStatus(string personId, string deviceId, bool newStatus)
    {
        var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, personId);

        var update = Builders<OtherPersonData>.Update
            .Set($"PublicKeys.{deviceId}.Status", newStatus);

        var result = await _userCollections.UpdateOneAsync(filter, update);

        if (result.ModifiedCount == 0)
        {
            _logger.LogWarning($"No public key found for person '{personId}' and device '{deviceId}'.");
        }

        await _redis.KeyDeleteAsync($"public_keys:{personId}");
        await _cache.RemoveAsync(CacheKeys.PublicKeys(personId));
        await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:chat:publicKeys:*");
    }
    
    public async Task<List<PublicKeyResponse>> GetActivePublicKeys(string personId)
    {
        var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, personId);
        var personData = await _userCollections.Find(filter).FirstOrDefaultAsync();

        if (personData == null)
        {
            _logger.LogWarning($"No public keys found for person ID '{personId}'.");
            return new List<PublicKeyResponse>();
        }

        var activeKeys = NormalizePersonData(personData).PublicKeys
            .Where(kvp => kvp.Value.Status)
            .Select(kvp => new PublicKeyResponse
            {
                DeviceId = kvp.Key,
                PublicKey = kvp.Value.PublicKey
            })
            .ToList();

        return activeKeys;
    }

    public async Task<PrivacySettingsResponse> GetPrivacySettings(string personId)
    {
        var personData = await GetPersonDataForPrivacyAsync(personId);
        return MapPrivacyResponse(personData);
    }

    public async Task<PrivacySettingsResponse> UpdatePrivacySettings(string personId, UpdatePrivacySettingsRequest request)
    {
        var settings = new PrivacySettings
        {
            DirectMessagesPolicy = request.DirectMessagesPolicy,
            GroupInvitesPolicy = request.GroupInvitesPolicy,
            ProfilePhotosPolicy = request.ProfilePhotosPolicy,
            DirectMessagesAllowList = NormalizeList(request.DirectMessagesAllowList),
            DirectMessagesDenyList = NormalizeList(request.DirectMessagesDenyList),
            GroupInvitesAllowList = NormalizeList(request.GroupInvitesAllowList),
            GroupInvitesDenyList = NormalizeList(request.GroupInvitesDenyList),
            ProfilePhotosAllowList = NormalizeList(request.ProfilePhotosAllowList),
            ProfilePhotosDenyList = NormalizeList(request.ProfilePhotosDenyList)
        };

        var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, personId);
        var update = Builders<OtherPersonData>.Update
            .Set(e => e.PrivacySettings, settings)
            .SetOnInsert(e => e.PersonId, personId)
            .SetOnInsert(e => e.PublicKeys, new Dictionary<string, DeviceKeyData>())
            .SetOnInsert(e => e.BlockedUsers, new HashSet<string>());

        await _userCollections.UpdateOneAsync(filter, update, new UpdateOptions { IsUpsert = true });
        await InvalidatePrivacyCachesAsync(personId);

        return await GetPrivacySettings(personId);
    }

    public async Task<ChatPermissionStatusResponse> CanSendDirectMessage(string fromPersonId, string toPersonId)
    {
        if (fromPersonId == toPersonId)
        {
            return new ChatPermissionStatusResponse
            {
                CanWrite = true,
                DirectMessagesAllowed = true
            };
        }

        var fromData = await GetPersonDataForPrivacyAsync(fromPersonId);
        var targetData = await GetPersonDataForPrivacyAsync(toPersonId);

        var isBlockedByMe = fromData.BlockedUsers.Contains(toPersonId);
        var hasBlockedMe = targetData.BlockedUsers.Contains(fromPersonId);
        var directMessagesAllowed = EvaluatePolicy(
            targetData.PrivacySettings.DirectMessagesPolicy,
            fromPersonId,
            targetData.PrivacySettings.DirectMessagesAllowList,
            targetData.PrivacySettings.DirectMessagesDenyList);

        string? reason = null;
        if (isBlockedByMe)
            reason = "UserBlocked";
        else if (hasBlockedMe)
            reason = "BlockedByUser";
        else if (!directMessagesAllowed)
            reason = "PrivacyDenied";

        return new ChatPermissionStatusResponse
        {
            CanWrite = !isBlockedByMe && !hasBlockedMe && directMessagesAllowed,
            IsBlockedByMe = isBlockedByMe,
            HasBlockedMe = hasBlockedMe,
            DirectMessagesAllowed = directMessagesAllowed,
            Reason = reason
        };
    }

    public async Task<bool> CanAddToGroup(string actorPersonId, string targetPersonId)
    {
        if (actorPersonId == targetPersonId)
            return true;

        var targetData = await GetPersonDataForPrivacyAsync(targetPersonId);
        return EvaluatePolicy(
            targetData.PrivacySettings.GroupInvitesPolicy,
            actorPersonId,
            targetData.PrivacySettings.GroupInvitesAllowList,
            targetData.PrivacySettings.GroupInvitesDenyList);
    }

    public async Task<string?> GetFirstGroupInviteDeniedTargetAsync(string actorPersonId, IReadOnlyCollection<string> targetPersonIds)
    {
        var distinct = targetPersonIds
            .Where(id => !string.IsNullOrWhiteSpace(id) && id != actorPersonId)
            .Distinct()
            .ToList();

        if (distinct.Count == 0)
            return null;

        var filter = Builders<OtherPersonData>.Filter.In(x => x.PersonId, distinct);
        var existing = await _userCollections.Find(filter).ToListAsync();

        var byId = new Dictionary<string, OtherPersonData>(StringComparer.Ordinal);
        foreach (var doc in existing)
            byId[doc.PersonId] = NormalizePersonData(doc);

        foreach (var id in distinct)
        {
            if (!byId.TryGetValue(id, out var data))
            {
                data = new OtherPersonData
                {
                    PersonId = id,
                    PublicKeys = new Dictionary<string, DeviceKeyData>(),
                    PrivacySettings = new PrivacySettings(),
                    BlockedUsers = new HashSet<string>()
                };
                NormalizePersonData(data);
            }

            if (!EvaluatePolicy(
                    data.PrivacySettings.GroupInvitesPolicy,
                    actorPersonId,
                    data.PrivacySettings.GroupInvitesAllowList,
                    data.PrivacySettings.GroupInvitesDenyList))
                return id;
        }

        return null;
    }

    public async Task<bool> CanViewProfilePhotos(string viewerPersonId, string ownerPersonId)
    {
        if (viewerPersonId == ownerPersonId)
            return true;

        var ownerData = await GetPersonDataForPrivacyAsync(ownerPersonId);
        return EvaluatePolicy(
            ownerData.PrivacySettings.ProfilePhotosPolicy,
            viewerPersonId,
            ownerData.PrivacySettings.ProfilePhotosAllowList,
            ownerData.PrivacySettings.ProfilePhotosDenyList);
    }

    public async Task BlockUser(string ownerPersonId, string targetPersonId)
    {
        var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, ownerPersonId);
        var update = Builders<OtherPersonData>.Update
            .AddToSet(e => e.BlockedUsers, targetPersonId)
            .SetOnInsert(e => e.PersonId, ownerPersonId)
            .SetOnInsert(e => e.PublicKeys, new Dictionary<string, DeviceKeyData>())
            .SetOnInsert(e => e.PrivacySettings, new PrivacySettings());

        await _userCollections.UpdateOneAsync(filter, update, new UpdateOptions { IsUpsert = true });
        await InvalidatePrivacyCachesAsync(ownerPersonId);
    }

    public async Task UnblockUser(string ownerPersonId, string targetPersonId)
    {
        var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, ownerPersonId);
        var update = Builders<OtherPersonData>.Update.Pull(e => e.BlockedUsers, targetPersonId);

        await _userCollections.UpdateOneAsync(filter, update);
        await InvalidatePrivacyCachesAsync(ownerPersonId);
    }

    public Task<ChatPermissionStatusResponse> GetBlockStatus(string myPersonId, string otherPersonId)
    {
        return CanSendDirectMessage(myPersonId, otherPersonId);
    }

    public async Task DeletePersonDataAsync(string personId)
    {
        try
        {
            var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, personId);
            await _userCollections.DeleteManyAsync(filter);

            await _redis.KeyDeleteAsync($"public_keys:{personId}");
            await _cache.RemoveAsync(CacheKeys.PublicKeys(personId));
            await _cache.RemoveAsync(CacheKeys.Privacy(personId));
            await _cache.RemoveByPatternAsync($"{CacheKeys.Prefix}:chat:publicKeys:*");

            _logger.LogInformation("PersonData для пользователя ({personId}) успешно удалены", personId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при удалении PersonData пользователя ({personId})", personId);
            throw;
        }
    }

    private async Task<OtherPersonData> GetPersonDataForPrivacyAsync(string personId)
    {
        var personData = await _cache.GetOrSetAsync(
            CacheKeys.Privacy(personId),
            async () =>
            {
                var filter = Builders<OtherPersonData>.Filter.Eq(e => e.PersonId, personId);
                var data = await _userCollections.Find(filter).FirstOrDefaultAsync();

                if (data != null)
                    return NormalizePersonData(data);

                var newData = new OtherPersonData
                {
                    PersonId = personId,
                    PublicKeys = new(),
                    PrivacySettings = new(),
                    BlockedUsers = new()
                };

                await _userCollections.InsertOneAsync(newData);
                return newData;
            },
            CacheTtl.Privacy);

        return NormalizePersonData(personData!);
    }

    private static OtherPersonData NormalizePersonData(OtherPersonData personData)
    {
        personData.PublicKeys ??= new Dictionary<string, DeviceKeyData>();
        personData.PrivacySettings ??= new PrivacySettings();
        personData.BlockedUsers ??= new HashSet<string>();
        NormalizeSettings(personData.PrivacySettings);
        return personData;
    }

    private static void NormalizeSettings(PrivacySettings settings)
    {
        settings.DirectMessagesAllowList ??= new HashSet<string>();
        settings.DirectMessagesDenyList ??= new HashSet<string>();
        settings.GroupInvitesAllowList ??= new HashSet<string>();
        settings.GroupInvitesDenyList ??= new HashSet<string>();
        settings.ProfilePhotosAllowList ??= new HashSet<string>();
        settings.ProfilePhotosDenyList ??= new HashSet<string>();
    }

    private static HashSet<string> NormalizeList(IEnumerable<string>? values)
    {
        return values?
            .Where(value => !string.IsNullOrWhiteSpace(value))
            .Select(value => value.Trim())
            .ToHashSet(StringComparer.Ordinal)
            ?? new HashSet<string>();
    }

    private static bool EvaluatePolicy(
        PrivacyPolicy policy,
        string actorPersonId,
        HashSet<string> allowList,
        HashSet<string> denyList)
    {
        return policy switch
        {
            PrivacyPolicy.Everyone => !denyList.Contains(actorPersonId),
            PrivacyPolicy.AllowList => allowList.Contains(actorPersonId),
            PrivacyPolicy.DenyList => !denyList.Contains(actorPersonId),
            PrivacyPolicy.Nobody => false,
            _ => true
        };
    }

    private static PrivacySettingsResponse MapPrivacyResponse(OtherPersonData personData)
    {
        var settings = personData.PrivacySettings;
        return new PrivacySettingsResponse
        {
            DirectMessagesPolicy = settings.DirectMessagesPolicy,
            GroupInvitesPolicy = settings.GroupInvitesPolicy,
            ProfilePhotosPolicy = settings.ProfilePhotosPolicy,
            DirectMessagesAllowList = new HashSet<string>(settings.DirectMessagesAllowList),
            DirectMessagesDenyList = new HashSet<string>(settings.DirectMessagesDenyList),
            GroupInvitesAllowList = new HashSet<string>(settings.GroupInvitesAllowList),
            GroupInvitesDenyList = new HashSet<string>(settings.GroupInvitesDenyList),
            ProfilePhotosAllowList = new HashSet<string>(settings.ProfilePhotosAllowList),
            ProfilePhotosDenyList = new HashSet<string>(settings.ProfilePhotosDenyList),
            BlockedUsers = new HashSet<string>(personData.BlockedUsers)
        };
    }

    private async Task InvalidatePrivacyCachesAsync(string personId)
    {
        await _cache.RemoveAsync(CacheKeys.Privacy(personId));
        await _cache.RemoveAsync(CacheKeys.ProfileSummary(personId));
        await _cache.RemoveAsync(CacheKeys.ProfileFull(personId));
        await _cache.RemoveAsync(CacheKeys.ProfileImages(personId));
        await _cache.RemoveAsync(CacheKeys.ProfilePrimaryImage(personId));
    }
}