using System.Text.Json.Serialization;
using ChatFlow.Models.Response;

namespace ChatFlow.Models.Response.SearchObject;

public class User
{
    /// <summary>
    /// Идентификатор пользователя
    /// </summary>
    public required string PersonId { get; set; }
    
    /// <summary>
    /// Имя пользователя
    /// </summary>
    public required string Name { get; set; }
    
    /// <summary>
    /// Фамилия пользователя
    /// </summary>
    public required string Surname { get; set; }
    
    /// <summary>
    /// Тег пользователя
    /// </summary>
    public string? Tag { get; set; }

    /// <summary>
    /// Статус присутствия пользователя.
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public UserPresenceResponse? Presence { get; set; }
}