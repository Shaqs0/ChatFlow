using MongoDB.Bson.Serialization.Attributes;
using ChatFlow.Enums;

namespace ChatFlow.Models.DB.Other;

[BsonDiscriminator("PrivateChat")]
public class PrivateChatDocument: ChatDocument
{
    /// <summary>
    /// Id фотографии чата
    /// </summary>
    [BsonIgnoreIfNull]
    public string? PhotoId { get; set; }

    [BsonRepresentation(MongoDB.Bson.BsonType.String)]
    public MessageAutoDeleteMode AutoDeleteAfterRead { get; set; } = MessageAutoDeleteMode.Off;
}