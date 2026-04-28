using System.Text.Json.Serialization;
using ChatFlow.Enums;

namespace ChatFlow.Models.Response;

public class ChatInfo
{
    /// <summary>
    /// Идентификатор чата
    /// </summary>
    public string? ChatId { get; set; }
    
    /// <summary>
    /// Заголовок чата
    /// </summary>
    public string? Title { get; set; }
    
    /// <summary>
    /// Ссылка на изображение чата
    /// </summary>
    public string? ImageUrl { get; set; }
    
    /// <summary>
    /// Тип чата
    /// </summary>
    public required ChatType Type {  get; set; }
    
    /// <summary>
    /// Идентификатор второго пользователя в личном чате
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? PersonId { get; set; }

    /// <summary>
    /// Статус присутствия собеседника. Заполняется только для личных чатов.
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public UserPresenceResponse? Presence { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public AutoDeleteSettingsResponse? AutoDeleteAfterRead { get; set; }
}