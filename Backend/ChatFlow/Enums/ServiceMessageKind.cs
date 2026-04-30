namespace ChatFlow.Enums;

public enum ServiceMessageKind
{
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