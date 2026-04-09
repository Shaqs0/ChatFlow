using ChatFlow.Enums;

namespace ChatFlow.Models.Requests;

public class EditGroupChatInfo
{
    /// <summary>
    /// Заголовок чата
    /// </summary>
    public required string Title { get; set; }
    
    /// <summary>
    /// Описание чата
    /// </summary>
    public string? Description { get; set; }
    
    /// <summary>
    /// История чата для новых пользователей
    /// </summary>
    public bool ICanReadIsOldMessage { get; set; } = false;

    /// <summary>
    /// Тип группы - приватный, публичный
    /// </summary>
    public GroupTypeChat TypeGroup { get; set; } = GroupTypeChat.Pri;
}