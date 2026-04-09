using MongoDB.Bson.Serialization.Attributes;

namespace ChatFlow.Models.DB.Other;

[BsonDiscriminator("PrivateChat")]
public class PrivateChatDocument: ChatDocument
{
    /// <summary>
    /// Id фотографии чата
    /// </summary>
    [BsonIgnoreIfNull]
    public string? PhotoId { get; set; }
}