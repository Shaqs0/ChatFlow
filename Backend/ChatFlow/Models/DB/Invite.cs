namespace ChatFlow.Models.DB;

public class Invite
{
    /// <summary>
    /// Id записи
    /// </summary>
    public int Id { get; set; }
    
    /// <summary>
    /// Код приглашения
    /// </summary>
    public required string InviteCode { get; set; }
    
    /// <summary>
    /// Id группы
    /// </summary>
    public required string ChatId { get; set; }
    
    /// <summary>
    /// Дата и время истечения приглашения
    /// </summary>
    public DateTime? ExpiresInvite { get; set; }
}