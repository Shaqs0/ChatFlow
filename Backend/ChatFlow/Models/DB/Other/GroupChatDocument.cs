using ChatFlow.Enums;
using MongoDB.Bson.Serialization.Attributes;

namespace ChatFlow.Models.DB.Other;

[BsonDiscriminator("GroupChat")]
public class GroupChatDocument: ChatDocument
{
    /// <summary>
    /// История чата для новых пользователей
    /// </summary>
    public bool ICanReadIsOldMessage { get; set; } = false;
    
    /// <summary>
    /// Тип группы - приватный, публичный
    /// </summary>
    public GroupTypeChat TypeGroup {get; set;}
    
    /// <summary>
    /// Id фотографий чата
    /// </summary>
    [BsonIgnoreIfNull]
    public List<string>? PhotoIds { get; set; }
    
    /// <summary>
    /// Идентификатор основного изображения
    /// </summary>
    [BsonIgnoreIfNull]
    public string? MainPhotoId { get; set; }
    
    /// <summary>
    /// Инвайт код для вступления в группу
    /// </summary>
    public string? InviteCode { get; set; }
    
    /// <summary>
    /// Дата и время истечения инвайт кода
    /// </summary>
    public DateTime? ExpiresInviteCode { get; set; }
    
    /// <summary>
    /// Максимальное кол-во пользователей, которые могут вступить по ссылке
    /// </summary>
    public int? MaxPersonInInvite { get; set; }
    
    /// <summary>
    /// Текущее кол-во пользователей которые вступили по ссылке
    /// </summary>
    public int? CurrentPersonInInvite { get; set; }
}