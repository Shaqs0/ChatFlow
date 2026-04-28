namespace ChatFlow.Models.Requests;

public class MediaMessageRequest
{
    public string Text { get; set; } = string.Empty;

    public string? Signature { get; set; }

    /// <summary>
    /// JSON object deviceId -> encrypted key for secret chats.
    /// </summary>
    public string? Keys { get; set; }

    public List<IFormFile> Files { get; set; } = new();
}
