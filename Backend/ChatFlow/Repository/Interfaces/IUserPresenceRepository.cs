using ChatFlow.Models.DB;

namespace ChatFlow.Repository.Interfaces;

public interface IUserPresenceRepository
{
    Task<UserPresence?> GetPresenceAsync(string personId);

    Task<Dictionary<string, UserPresence>> GetManyPresenceAsync(IEnumerable<string> personIds);

    Task<UserPresence> MarkOnlineAsync(string personId);

    Task<UserPresence> MarkOfflineAsync(string personId, DateTime lastSeenAt);
}
