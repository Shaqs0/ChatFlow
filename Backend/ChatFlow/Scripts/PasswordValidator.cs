namespace ChatFlow.Scripts;

/// <summary>
/// Правила сложности пароля для регистрации и смены пароля.
/// </summary>
public static class PasswordValidator
{
    public const int MinLength = 10;
    public const int MaxLength = 50;

    private const string ComplexityMessage =
        "Пароль должен быть от 10 до 50 символов и содержать буквы, цифры и специальные символы (например !@#$%).";

    public static bool IsValid(string? password) => TryValidate(password, out _);

    public static bool TryValidate(string? password, out string errorMessage)
    {
        errorMessage = ComplexityMessage;

        if (string.IsNullOrEmpty(password))
            return false;

        if (password.Length < MinLength || password.Length > MaxLength)
            return false;

        if (!password.Any(char.IsLetter))
            return false;

        if (!password.Any(char.IsDigit))
            return false;

        if (!password.Any(IsSpecialCharacter))
            return false;

        errorMessage = string.Empty;
        return true;
    }

    private static bool IsSpecialCharacter(char c) =>
        !char.IsLetterOrDigit(c) && !char.IsWhiteSpace(c);
}
