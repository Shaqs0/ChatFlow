using ChatFlow.Models.Response;

namespace ChatFlow.Service.Interfaces;

public interface IUserPresenceService
{
    Task<UserPresenceResponse> GetPresenceAsync(string personId);

    Task<Dictionary<string, UserPresenceResponse>> GetManyPresenceAsync(IEnumerable<string> personIds);

    Task MarkOnlineAndBroadcastAsync(string personId);

    Task MarkOfflineAndBroadcastAsync(string personId);

    Task BroadcastTypingAsync(string personId, string chatId, bool isTyping);
}
