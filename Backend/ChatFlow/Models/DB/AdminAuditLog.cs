using System.ComponentModel.DataAnnotations;

namespace ChatFlow.Models.DB;

public class AdminAuditLog
{
    public long Id { get; set; }

    public int AdminUserId { get; set; }

    public AdminUser? AdminUser { get; set; }

    [StringLength(128)]
    public required string Action { get; set; }

    [StringLength(64)]
    public string? TargetType { get; set; }

    [StringLength(256)]
    public string? TargetId { get; set; }

    [StringLength(2000)]
    public string? Details { get; set; }

    [StringLength(45)]
    public string? IpAddress { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
