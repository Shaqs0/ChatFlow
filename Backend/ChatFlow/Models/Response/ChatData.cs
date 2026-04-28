using System.Text.Json.Serialization;
using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;

namespace ChatFlow.Models.Response;

public class ChatData
{
    /// <summary>
    /// Идентификатор чата
    /// </summary>
    public required string ChatId { get; set; }
    
    /// <summary>
    /// Заголовок чата
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Title { get; set; }
    
    /// <summary>
    /// Тип чата
    /// </summary>
    public required ChatType Type { get; set; }
    
    /// <summary>
    /// Описание чата
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Description { get; set; }
    
    /// <summary>
    /// Список пользователей
    /// </summary>
    public required List<ChatUser> PersonIds { get; set; }

    /// <summary>
    /// Список id фотографий
    /// </summary>
    public required List<string> ImageIds { get; set; }
    
    /// <summary>
    /// Id главной фотографии
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? MainPhotoId { get; set; }
    
    /// <summary>
    /// Ссылка приглашение
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? InviteUrl { get; set; }
    
    /// <summary>
    /// Дата и время истечения инвайт кода
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateTime? ExpiresUrl { get; set; }
    
    /// <summary>
    /// Максимальное кол-во пользователей, которые могут вступить по ссылке
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? MaxPersonUrl { get; set; }
    
    /// <summary>
    /// Текущее кол-во пользователей которые вступили по ссылке
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? CurrentPersonUrl { get; set; }
}