using System.Text.Json.Serialization;
using ChatFlow.Enums;

namespace ChatFlow.Models.Response;

/// <summary>
/// Статус присутствия пользователя для REST и события user-status-updated.
/// </summary>
public class UserPresenceResponse
{
    /// <summary>
    /// Идентификатор пользователя.
    /// </summary>
    public required string PersonId { get; set; }

    /// <summary>
    /// Человекочитаемый статус для UI.
    /// </summary>
    public UserPresenceStatus Status { get; set; }

    /// <summary>
    /// True, если у пользователя есть активное WebSocket-соединение.
    /// </summary>
    public bool IsOnline { get; set; }

    /// <summary>
    /// Время последнего выхода из сети. Для online-пользователя может быть null.
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateTime? LastSeenAt { get; set; }

}
