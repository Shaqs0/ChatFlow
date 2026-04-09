namespace ChatFlow.Models.Requests;

public class InviteData
{
    /// <summary>
    /// Ссылка приглашение
    /// </summary>
    public string? InviteUrl { get; set; }
    
    /// <summary>
    /// Дата и время истечения инвайт кода
    /// </summary>
    public DateTime? ExpiresUrl { get; set; }
    
    /// <summary>
    /// Максимальное кол-во пользователей, которые могут вступить по ссылке
    /// </summary>
    public int? MaxPersonUrl { get; set; }
    
    /// <summary>
    /// Текущее кол-во пользователей которые вступили по ссылке
    /// </summary>
    public int? CurrentPersonUrl { get; set; }
}