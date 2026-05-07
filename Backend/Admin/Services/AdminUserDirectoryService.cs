using ChatFlow;
using ChatFlow.Models.DB;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Admin.Services;

public class AdminUserDirectoryService(
    ApplicationContext db,
    IOtherPersonDataRepository otherPersonData)
{
    public async Task<(IReadOnlyList<AdminUserListItem> Items, int Total)> ListUsersAsync(
        int limit,
        int offset,
        string? query,
        CancellationToken cancellationToken = default)
    {
        limit = Math.Clamp(limit, 1, 200);
        offset = Math.Max(0, offset);

        var q = db.Persons.AsNoTracking()
            .Include(p => p.DataPersons)!.ThenInclude(d => d!.Images)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query))
        {
            var pattern = $"%{query.Trim()}%";
            q = q.Where(p =>
                EF.Functions.Like(p.NumberPhone, pattern)
                || (p.DataPersons != null && EF.Functions.Like(p.DataPersons.Name, pattern))
                || (p.DataPersons != null && EF.Functions.Like(p.DataPersons.Surname, pattern))
                || (p.DataPersons != null && p.DataPersons.Tag != null && EF.Functions.Like(p.DataPersons.Tag, pattern))
                || EF.Functions.Like(p.PersonId, pattern));
        }

        var total = await q.CountAsync(cancellationToken);
        var page = await q
            .OrderByDescending(p => p.RegistrationTime)
            .Skip(offset)
            .Take(limit)
            .ToListAsync(cancellationToken);

        var ids = page.Select(p => p.PersonId).ToList();
        var presences = await db.UserPresences.AsNoTracking()
            .Where(u => ids.Contains(u.PersonId))
            .ToDictionaryAsync(u => u.PersonId, cancellationToken);

        var items = page.Select(p =>
        {
            presences.TryGetValue(p.PersonId, out var pr);
            return new AdminUserListItem(
                p.PersonId,
                p.NumberPhone,
                p.DataPersons?.Name,
                p.DataPersons?.Surname,
                p.DataPersons?.Tag,
                p.AccountState.ToString(),
                pr?.IsOnline,
                pr?.LastSeenAt);
        }).ToList();

        return (items, total);
    }

    public async Task<AdminUserDetailDto?> GetUserDetailAsync(string personId, CancellationToken cancellationToken = default)
    {
        var p = await db.Persons.AsNoTracking()
            .Include(x => x.DataPersons)!.ThenInclude(d => d!.Images)
            .FirstOrDefaultAsync(x => x.PersonId == personId, cancellationToken);
        if (p is null)
            return null;

        var pr = await db.UserPresences.AsNoTracking()
            .FirstOrDefaultAsync(x => x.PersonId == personId, cancellationToken);

        var images = p.DataPersons?.Images?
            .OrderByDescending(i => i.IsPrimary)
            .Select(i => new AdminImageDto(i.ImageId, i.IsPrimary, i.Created))
            .ToList() ?? new List<AdminImageDto>();

        var privacy = await otherPersonData.GetPrivacySettings(personId);

        return new AdminUserDetailDto(
            p.PersonId,
            p.NumberPhone,
            p.Email,
            p.AccountState.ToString(),
            p.RegistrationTime,
            p.RegistrationIp,
            p.DataPersons?.Name,
            p.DataPersons?.Surname,
            p.DataPersons?.Tag,
            p.DataPersons?.Description,
            pr?.IsOnline,
            pr?.LastSeenAt,
            images,
            privacy);
    }
}

public record AdminUserListItem(
    string PersonId,
    string NumberPhone,
    string? Name,
    string? Surname,
    string? Tag,
    string AccountState,
    bool? IsOnline,
    DateTime? LastSeenAt);

public record AdminImageDto(string ImageId, bool IsPrimary, DateTime Created);

public record AdminUserDetailDto(
    string PersonId,
    string NumberPhone,
    string? Email,
    string AccountState,
    DateTime RegistrationTime,
    string RegistrationIp,
    string? Name,
    string? Surname,
    string? Tag,
    string? Description,
    bool? IsOnline,
    DateTime? LastSeenAt,
    IReadOnlyList<AdminImageDto> Images,
    PrivacySettingsResponse Privacy);
