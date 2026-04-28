namespace ChatFlow.Enums;

public enum ServiceMessageKind
{
    ChatCreated,
    GroupCreated,
    UserAdded,
    UserJoined,
    UserLeft,
    UserRemoved,
    GroupUpdated,
    InviteUpdated,
    GroupPhotoAdded,
    GroupMainPhotoChanged,
    GroupPhotoDeleted,
    RoleChanged,
    OwnerTransferred,
    PrivateChatConvertedToSecret,
    AutoDeleteSettingsChanged
}
