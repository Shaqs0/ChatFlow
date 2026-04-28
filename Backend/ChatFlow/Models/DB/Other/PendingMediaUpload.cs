using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ChatFlow.Models.DB.Other;

public class PendingMediaUpload
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = ObjectId.GenerateNewId().ToString();

    public required string StorageKey { get; set; }

    public required string PersonId { get; set; }

    public required string ChatId { get; set; }

    public string? MessageId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public bool Attached { get; set; }
}
