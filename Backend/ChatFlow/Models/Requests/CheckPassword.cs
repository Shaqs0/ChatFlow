using System.ComponentModel.DataAnnotations;

namespace ChatFlow.Models.Requests;

public class CheckPassword
{
    /// <summary>
    /// Старый пароль
    /// </summary>
    [StringLength(50, MinimumLength = 10, ErrorMessage = "Поле 'Password' должен быть в пределах от 10 до 50 символов")]
    public required string Password { get; set; }
}