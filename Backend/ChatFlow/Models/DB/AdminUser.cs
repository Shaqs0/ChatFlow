using System.ComponentModel.DataAnnotations;
using ChatFlow.Enums;

namespace ChatFlow.Models.DB;

public class AdminUser
{
    public int Id { get; set; }

    [StringLength(255)]
    public required string Email { get; set; }

    /// <summary>
    /// ASP.NET Identity PasswordHasher-compatible hash.
    /// </summary>
    [StringLength(1000)]
    public required string PasswordHash { get; set; }

    public AdminRole Role { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? LastLoginAt { get; set; }

    public bool IsDisabled { get; set; }
}
