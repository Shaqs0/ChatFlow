using System.ComponentModel.DataAnnotations;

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
    public List<string>? PersonIds {get; set; }
}