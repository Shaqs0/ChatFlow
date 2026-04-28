using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;

namespace ChatFlow.Service;

public class UserPresenceService(
    IUserPresenceRepository presenceRepository,
    IChatRepository chatRepository,
    IWebSocketConnectionManager connectionManager,
    ILogger<UserPresenceService> logger) : IUserPresenceService
{
    public async Task<UserPresenceResponse> GetPresenceAsync(string personId)
    {
        var presence = await presenceRepository.GetPresenceAsync(personId);
        return MapPresence(personId, presence, connectionManager.HasActiveConnections(personId));
    }

    public async Task<Dictionary<string, UserPresenceResponse>> GetManyPresenceAsync(IEnumerable<string> personIds)
    {
        var ids = personIds
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Distinct()
            .ToList();

        var presences = await presenceRepository.GetManyPresenceAsync(ids);

        return ids.ToDictionary(
            id => id,
            id => MapPresence(id, presences.GetValueOrDefault(id), connectionManager.HasActiveConnections(id)));
    }

    public async Task MarkOnlineAndBroadcastAsync(string personId)
    {
        var presence = await presenceRepository.MarkOnlineAsync(personId);
        await BroadcastStatusAsync(MapPresence(personId, presence, isOnline: true));
    }

    public async Task MarkOfflineAndBroadcastAsync(string personId)
    {
        var presence = await presenceRepository.MarkOfflineAsync(personId, DateTime.UtcNow);
        await BroadcastStatusAsync(MapPresence(personId, presence, isOnline: false));
    }

    public async Task BroadcastTypingAsync(string personId, string chatId, bool isTyping)
    {
        var chat = await chatRepository.GetChat(chatId);
        if (chat is null || chat.Persons.All(p => p.PersonId != personId))
        {
            logger.LogDebug("Typing event skipped. Person {personId} is not in chat {chatId}", personId, chatId);
            return;
        }

        var recipients = chat.Persons
            .Select(p => p.PersonId)
            .Where(id => id != personId)
            .Distinct()
            .ToList();

        await connectionManager.SendUserTyping(new TypingStatusResponse
        {
            ChatId = chatId,
            PersonId = personId,
            IsTyping = isTyping
        }, recipients);
    }

    private async Task BroadcastStatusAsync(UserPresenceResponse presence)
    {
        var recipients = await GetSharedChatRecipientsAsync(presence.PersonId);
        await connectionManager.SendUserStatusUpdated(presence, recipients);
    }

    private async Task<List<string>> GetSharedChatRecipientsAsync(string personId)
    {
        var chats = await chatRepository.GetAllChatsByPersonAsync(personId);
        return chats
            .SelectMany(chat => chat.Persons.Select(p => p.PersonId))
            .Where(id => id != personId)
            .Distinct()
            .ToList();
    }

    private static UserPresenceResponse MapPresence(string personId, UserPresence? presence, bool isOnline)
    {
        var lastSeenAt = presence?.LastSeenAt;

        return new UserPresenceResponse
        {
            PersonId = personId,
            IsOnline = isOnline,
            LastSeenAt = lastSeenAt,
            Status = ResolveStatus(isOnline, lastSeenAt)
        };
    }

    private static UserPresenceStatus ResolveStatus(bool isOnline, DateTime? lastSeenAt)
    {
        if (isOnline)
            return UserPresenceStatus.Online;

        if (lastSeenAt is null)
            return UserPresenceStatus.ThisYear;

        var age = DateTime.UtcNow - lastSeenAt.Value;

        if (age <= TimeSpan.FromDays(1))
            return UserPresenceStatus.Recently;

        if (age <= TimeSpan.FromDays(7))
            return UserPresenceStatus.ThisWeek;

        if (age <= TimeSpan.FromDays(30))
            return UserPresenceStatus.ThisMonth;

        return UserPresenceStatus.ThisYear;
    }
}
