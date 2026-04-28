using ChatFlow.Enums;

namespace ChatFlow.Models.Response;

/// <summary>
/// Текущие privacy-настройки пользователя.
/// </summary>
public class PrivacySettingsResponse
{
    /// <summary>
    /// Кто может создавать личный чат и отправлять сообщения текущему пользователю.
    /// </summary>
    public PrivacyPolicy DirectMessagesPolicy { get; set; } = PrivacyPolicy.Everyone;

    /// <summary>
    /// Кто может добавлять текущего пользователя в групповые чаты.
    /// </summary>
    public PrivacyPolicy GroupInvitesPolicy { get; set; } = PrivacyPolicy.Everyone;

    /// <summary>
    /// Кто может видеть профильные фото текущего пользователя.
    /// </summary>
    public PrivacyPolicy ProfilePhotosPolicy { get; set; } = PrivacyPolicy.Everyone;

    /// <summary>
    /// Пользователи, которым разрешены личные сообщения при <c>DirectMessagesPolicy = AllowList</c>.
    /// </summary>
    public HashSet<string> DirectMessagesAllowList { get; set; } = new();

    /// <summary>
    /// Пользователи, которым запрещены личные сообщения при <c>DirectMessagesPolicy = Everyone</c> или <c>DenyList</c>.
    /// </summary>
    public HashSet<string> DirectMessagesDenyList { get; set; } = new();

    /// <summary>
    /// Пользователи, которым разрешено добавлять текущего пользователя в группы при <c>GroupInvitesPolicy = AllowList</c>.
    /// </summary>
    public HashSet<string> GroupInvitesAllowList { get; set; } = new();

    /// <summary>
    /// Пользователи, которым запрещено добавлять текущего пользователя в группы при <c>GroupInvitesPolicy = Everyone</c> или <c>DenyList</c>.
    /// </summary>
    public HashSet<string> GroupInvitesDenyList { get; set; } = new();

    /// <summary>
    /// Пользователи, которым разрешено видеть профильные фото при <c>ProfilePhotosPolicy = AllowList</c>.
    /// </summary>
    public HashSet<string> ProfilePhotosAllowList { get; set; } = new();

    /// <summary>
    /// Пользователи, которым запрещено видеть профильные фото при <c>ProfilePhotosPolicy = Everyone</c> или <c>DenyList</c>.
    /// </summary>
    public HashSet<string> ProfilePhotosDenyList { get; set; } = new();

    /// <summary>
    /// Пользователи, которых текущий пользователь заблокировал для личного общения.
    /// </summary>
    public HashSet<string> BlockedUsers { get; set; } = new();
}
