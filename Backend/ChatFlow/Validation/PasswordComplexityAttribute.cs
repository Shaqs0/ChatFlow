using System.ComponentModel.DataAnnotations;
using ChatFlow.Scripts;

namespace ChatFlow.Validation;

/// <summary>
/// Проверяет длину (10–50), наличие букв, цифр и специальных символов.
/// </summary>
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class PasswordComplexityAttribute : ValidationAttribute
{
    public PasswordComplexityAttribute()
        : base("Пароль должен быть от 10 до 50 символов и содержать буквы, цифры и специальные символы (например !@#$%).")
    {
    }

    protected override ValidationResult? IsValid(object? value, ValidationContext validationContext)
    {
        if (value is null)
            return ValidationResult.Success;

        if (value is not string password)
            return new ValidationResult(ErrorMessage);

        return PasswordValidator.TryValidate(password, out var error)
            ? ValidationResult.Success
            : new ValidationResult(error);
    }
}
