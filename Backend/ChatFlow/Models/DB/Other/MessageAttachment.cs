using System.Text.Json.Serialization;
using ChatFlow.Enums;
using MongoDB.Bson.Serialization.Attributes;

namespace ChatFlow.Models.DB.Other;

public class MessageAttachment
{
    public required string AttachmentId { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.Always)]
    public string StorageKey { get; set; } = string.Empty;

    public required string OriginalFileName { get; set; }

    public required string ContentType { get; set; }

    [BsonRepresentation(MongoDB.Bson.BsonType.String)]
    public MediaKind MediaKind { get; set; }

    public long SizeBytes { get; set; }

    public long EncryptedSizeBytes { get; set; }

    [BsonRepresentation(MongoDB.Bson.BsonType.String)]
    public MediaEncryptionType Encryption { get; set; }

    public int ChunkSizeBytes { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? NoncePrefix { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Width { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Height { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public long? DurationMs { get; set; }
}
