using System.ComponentModel.DataAnnotations;

namespace ChatFlow.Models.DB;

public class UserPresence
{
    public int Id { get; set; }

    [StringLength(36)]
    public required string PersonId { get; set; }

    public bool IsOnline { get; set; }

    public DateTime? LastSeenAt { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Persons? Person { get; set; }
}
