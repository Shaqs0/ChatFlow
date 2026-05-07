using System.ComponentModel.DataAnnotations;

namespace ChatFlow.Models.Requests;

public class CreateUserReportRequest
{
    [Required]
    [StringLength(36)]
    public required string TargetPersonId { get; set; }

    [StringLength(64)]
    public string? ChatId { get; set; }

    [StringLength(64)]
    public string? MessageId { get; set; }

    [Required]
    [StringLength(200)]
    public required string Reason { get; set; }

    [StringLength(4000)]
    public string? Text { get; set; }
}
