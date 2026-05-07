using System.ComponentModel.DataAnnotations;
using ChatFlow.Enums;

namespace ChatFlow.Models.Requests;

public class CreateSupportTicketRequest
{
    [Required]
    public SupportTicketKind Kind { get; set; }

    [Required]
    [StringLength(200)]
    public required string Subject { get; set; }

    [Required]
    [StringLength(8000)]
    public required string Text { get; set; }
}
