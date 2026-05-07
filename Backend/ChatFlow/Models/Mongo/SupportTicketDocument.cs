using ChatFlow.Enums;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ChatFlow.Models.Mongo;

public class SupportTicketDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string TicketId { get; set; } = ObjectId.GenerateNewId().ToString();

    public required string FromPersonId { get; set; }

    [BsonRepresentation(BsonType.String)]
    public SupportTicketKind Kind { get; set; }

    public required string Subject { get; set; }

    public required string Text { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonRepresentation(BsonType.String)]
    public SupportTicketStatus Status { get; set; } = SupportTicketStatus.Open;

    public int? AssignedAdminId { get; set; }

    public DateTime? LastReplyAt { get; set; }
}
