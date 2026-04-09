using System.ComponentModel.DataAnnotations;
using ChatFlow.Enums;

namespace ChatFlow.Models.Requests;

public class CreateGroupChatRequest
{
    /// <summary>
    /// Название чата
    /// </summary>
    [Required]
    public required string Title { get; set; }
    
    /// <summary>
    /// Id пользователей добавляемые в группу
    /// </summary>
    public List<string>? PersonIds { get; set; }
    
    /// <summary>
    /// Тип чата - приватный, публичный
    /// </summary>
    public GroupTypeChat ChatType { get; set; }
}