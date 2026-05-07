using ChatFlow.Enums;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace ChatFlow.Models.Mongo;

public class UserReportDocument
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string ReportId { get; set; } = ObjectId.GenerateNewId().ToString();

    public required string FromPersonId { get; set; }

    public required string TargetPersonId { get; set; }

    public string? ChatId { get; set; }

    public string? MessageId { get; set; }

    public required string Reason { get; set; }

    public string? Text { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonRepresentation(BsonType.String)]
    public UserReportStatus Status { get; set; } = UserReportStatus.Open;

    public string? Resolution { get; set; }
}
