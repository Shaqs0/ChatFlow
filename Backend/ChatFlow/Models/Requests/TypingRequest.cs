namespace ChatFlow.Models.Requests;

/// <summary>
/// Входящее WebSocket-событие typing.
/// </summary>
public class TypingRequest
{
    /// <summary>
    /// Идентификатор чата, в котором пользователь печатает.
    /// </summary>
    public required string ChatId { get; set; }

    /// <summary>
    /// True - пользователь начал/продолжает печатать, false - остановился.
    /// </summary>
    public bool IsTyping { get; set; } = true;
}
