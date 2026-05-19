using System.ComponentModel.DataAnnotations;
using ChatFlow.Validation;

namespace ChatFlow.Models.Requests;

public class UpdatePassword
{
    /// <summary>
    /// Старый пароль
    /// </summary>
    [StringLength(50, MinimumLength = 10, ErrorMessage = "Поле 'OldPassword' должен быть в пределах от 10 до 50 символов")]
    public required string OldPassword { get; set; }
    
    /// <summary>
    /// Новый пароль (от 10 символов: буквы, цифры и спецсимволы)
    /// </summary>
    [PasswordComplexity]
    public required string NewPassword { get; set; }
}