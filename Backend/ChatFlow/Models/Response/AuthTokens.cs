using System.Text.Json.Serialization;

namespace ChatFlow.Models.Response;

public class AuthTokens
{
    /// <summary>
    /// Идентификатор пользователя
    /// </summary>
    public required string PersonId { get; set; }
    
    /// <summary>
    /// Идентификатор устройства
    /// </summary>
    public required string DeviceId { get; set; }
    
    /// <summary>
    /// Access токен
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.Always)]
    public string AccessToken { get; set; } = string.Empty;
    
    /// <summary>
    /// Refresh токен
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.Always)]
    public string RefreshToken { get; set; } = string.Empty;
    
    /// <summary>
    /// До которого времени токен валиден
    /// </summary>
    [JsonPropertyName("access-expires-at")]
    public required DateTime AccessTokenExpiration { get; set; }
}