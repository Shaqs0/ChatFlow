namespace ChatFlow.Models.Response;

public class PinnedMessageData
{
    /// <summary>
    /// Идентификатор сообщения
    /// </summary>
    public required string MessageId { get; set; }
    
    /// <summary>
    /// Текс сообщения
    /// </summary>
    public required string Text { get; set; }
}