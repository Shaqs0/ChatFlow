namespace ChatFlow.Enums;

/// <summary>
/// Политика доступа для privacy-настроек пользователя.
/// </summary>
public enum PrivacyPolicy
{
    /// <summary>
    /// Доступ открыт всем пользователям, кроме пользователей из deny-list.
    /// </summary>
    Everyone,

    /// <summary>
    /// Доступ открыт только пользователям из allow-list.
    /// </summary>
    AllowList,

    /// <summary>
    /// Доступ открыт всем пользователям, кроме пользователей из deny-list.
    /// </summary>
    DenyList,

    /// <summary>
    /// Доступ закрыт всем пользователям. Владелец своих фото всегда имеет доступ.
    /// </summary>
    Nobody
}
