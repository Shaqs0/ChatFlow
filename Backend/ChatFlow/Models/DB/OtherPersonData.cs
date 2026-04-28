using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using ChatFlow.Enums;

namespace ChatFlow.Models.DB;

public class OtherPersonData
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = ObjectId.GenerateNewId().ToString();
    
    public required string PersonId { get; set; }
    public required Dictionary<string, DeviceKeyData> PublicKeys { get; set; }
    public PrivacySettings PrivacySettings { get; set; } = new();
    public HashSet<string> BlockedUsers { get; set; } = new();
}

public class DeviceKeyData
{
    /// <summary>
    /// Публичный ключ
    /// </summary>
    public required string PublicKey { get; set; }

    /// <summary>
    /// Статус ключа (false в случае блокировки сессии)
    /// </summary>
    public bool Status { get; set; } = true;
}

public class PrivacySettings
{
    public PrivacyPolicy DirectMessagesPolicy { get; set; } = PrivacyPolicy.Everyone;
    public PrivacyPolicy GroupInvitesPolicy { get; set; } = PrivacyPolicy.Everyone;
    public PrivacyPolicy ProfilePhotosPolicy { get; set; } = PrivacyPolicy.Everyone;

    public HashSet<string> DirectMessagesAllowList { get; set; } = new();
    public HashSet<string> DirectMessagesDenyList { get; set; } = new();
    public HashSet<string> GroupInvitesAllowList { get; set; } = new();
    public HashSet<string> GroupInvitesDenyList { get; set; } = new();
    public HashSet<string> ProfilePhotosAllowList { get; set; } = new();
    public HashSet<string> ProfilePhotosDenyList { get; set; } = new();
}