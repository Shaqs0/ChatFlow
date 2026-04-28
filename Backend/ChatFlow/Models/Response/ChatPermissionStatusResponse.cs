namespace ChatFlow.Models.Response;

/// <summary>
/// Статус возможности написать пользователю в личные сообщения.
/// </summary>
public class ChatPermissionStatusResponse
{
    /// <summary>
    /// Итоговое разрешение писать пользователю с учетом block-list и DirectMessagesPolicy.
    /// </summary>
    public bool CanWrite { get; set; }

    /// <summary>
    /// True, если текущий пользователь заблокировал target-пользователя.
    /// </summary>
    public bool IsBlockedByMe { get; set; }

    /// <summary>
    /// True, если target-пользователь заблокировал текущего пользователя.
    /// </summary>
    public bool HasBlockedMe { get; set; }

    /// <summary>
    /// True, если DirectMessagesPolicy target-пользователя разрешает входящие сообщения от текущего пользователя.
    /// </summary>
    public bool DirectMessagesAllowed { get; set; }

    /// <summary>
    /// Причина запрета, если <c>CanWrite = false</c>: <c>UserBlocked</c>, <c>BlockedByUser</c> или <c>PrivacyDenied</c>.
    /// </summary>
    public string? Reason { get; set; }
}
