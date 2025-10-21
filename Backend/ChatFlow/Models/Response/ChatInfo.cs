using System.Text.Json.Serialization;

namespace ChatFlow.Models.Response;

public class ChatInfo
{
    public string? ChatId { get; set; }
    public string? Title { get; set; }
    public string? ImageUrl { get; set; }
    
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? PersonId { get; set; }
}