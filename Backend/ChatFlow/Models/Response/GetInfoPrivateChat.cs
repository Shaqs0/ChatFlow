using System.Text.Json.Serialization;

namespace ChatFlow.Models.Response;

public class GetInfoPrivateChat
{
    /// <summary>
    /// Заголовок чата
    /// </summary>
    public required string Title { get; set; }
    
    /// <summary>
    /// Описание чата
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Description { get; set; }
    
    /// <summary>
    /// Id фотографии чата
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? ImageId { get; set; }
    
    /// <summary>
    /// Кол-во пользователей в чате
    /// </summary>
    public int PersonCount { get; set; }
}