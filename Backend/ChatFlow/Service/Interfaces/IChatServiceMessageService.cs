using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;

namespace ChatFlow.Service.Interfaces;

public interface IChatServiceMessageService
{
    Task<MessageData> SendAsync(
        ChatDocument chat,
        ServiceMessageKind kind,
        string text,
        string? actorPersonId = null,
        string? targetPersonId = null,
        string? secondaryTargetPersonId = null,
        string? entityId = null,
        string? oldValue = null,
        string? newValue = null,
        Dictionary<string, string>? metadata = null,
        IEnumerable<string>? websocketPersonIds = null,
        CancellationToken cancellationToken = default);
}
