using System.ComponentModel.DataAnnotations;
using ChatFlow.Validation;

namespace ChatFlow.Models.Requests;

public class RegistrationUser
{
    /// <summary>
    /// Имя пользователя
    /// </summary>
    [StringLength(35, MinimumLength = 2, ErrorMessage = "Поле 'Name' должен быть в пределах от 2 до 35 символов")]
    [RegularExpression(@"^[^@]*$", ErrorMessage = "Поле 'Name' не должно содержать символ '@'")]
    public required string Name { get; set; }
    
    /// <summary>
    /// Фамилия пользователя
    /// </summary>
    [StringLength(35, MinimumLength = 2, ErrorMessage = "Поле 'Surname' должен быть в пределах от 2 до 35 символов")]
    [RegularExpression(@"^[^@]*$", ErrorMessage = "Поле 'Surname' не должно содержать символ '@'")]
    public required string Surname { get; set; }
    
    /// <summary>
    /// Логин
    /// </summary>
    public required string Login { get; set; }
    
    /// <summary>
    /// Пароль (от 10 символов: буквы, цифры и спецсимволы)
    /// </summary>
    [PasswordComplexity]
    public required string Password { get; set; }
}