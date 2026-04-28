using ChatFlow.Models.DB;
using ChatFlow.Repository.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace ChatFlow.Repository;

public class UserPresenceRepository(ApplicationContext context) : IUserPresenceRepository
{
    public Task<UserPresence?> GetPresenceAsync(string personId)
    {
        return context.UserPresences
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.PersonId == personId);
    }

    public async Task<Dictionary<string, UserPresence>> GetManyPresenceAsync(IEnumerable<string> personIds)
    {
        var ids = personIds
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Distinct()
            .ToList();

        if (ids.Count == 0)
            return new Dictionary<string, UserPresence>();

        return await context.UserPresences
            .AsNoTracking()
            .Where(p => ids.Contains(p.PersonId))
            .ToDictionaryAsync(p => p.PersonId);
    }

    public Task<UserPresence> MarkOnlineAsync(string personId)
    {
        return UpsertPresenceAsync(personId, isOnline: true, lastSeenAt: null);
    }

    public Task<UserPresence> MarkOfflineAsync(string personId, DateTime lastSeenAt)
    {
        return UpsertPresenceAsync(personId, isOnline: false, lastSeenAt);
    }

    private async Task<UserPresence> UpsertPresenceAsync(string personId, bool isOnline, DateTime? lastSeenAt)
    {
        var now = DateTime.UtcNow;
        var presence = await context.UserPresences.FirstOrDefaultAsync(p => p.PersonId == personId);

        if (presence is null)
        {
            presence = new UserPresence
            {
                PersonId = personId,
                IsOnline = isOnline,
                LastSeenAt = lastSeenAt,
                UpdatedAt = now
            };

            await context.UserPresences.AddAsync(presence);
        }
        else
        {
            presence.IsOnline = isOnline;
            presence.LastSeenAt = lastSeenAt ?? presence.LastSeenAt;
            presence.UpdatedAt = now;
        }

        await context.SaveChangesAsync();
        return presence;
    }
}
