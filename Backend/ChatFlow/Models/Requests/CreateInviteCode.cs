namespace ChatFlow.Models.Requests;

public class CreateInviteCode
{
    /// <summary>
    /// Дата и время истечения инвайт кода
    /// </summary>
    public DateTime? ExpiresUrl { get; set; }
    
    /// <summary>
    /// Максимальное кол-во пользователей, которые могут вступить по ссылке
    /// </summary>
    public int? MaxPersonUrl { get; set; }
}