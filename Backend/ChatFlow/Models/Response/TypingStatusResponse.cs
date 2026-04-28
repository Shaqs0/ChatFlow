namespace ChatFlow.Models.Response;

/// <summary>
/// Transient WebSocket-событие печати сообщения.
/// </summary>
public class TypingStatusResponse
{
    /// <summary>
    /// Идентификатор чата, в котором пользователь печатает.
    /// </summary>
    public required string ChatId { get; set; }

    /// <summary>
    /// Идентификатор пользователя, который печатает.
    /// </summary>
    public required string PersonId { get; set; }

    /// <summary>
    /// True - пользователь печатает, false - пользователь остановился.
    /// </summary>
    public bool IsTyping { get; set; }
}
