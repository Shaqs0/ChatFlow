using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using Microsoft.EntityFrameworkCore;
using StackExchange.Redis;

namespace ChatFlow.Repository;

public class AuthRepository : IAuthRepository
{
    private readonly ApplicationContext _context;
    private readonly IDatabase _database;
    private readonly IRedisCacheService _cache;
    private readonly ILogger<AuthRepository> _logger;

    public AuthRepository(
        ApplicationContext context,
        IConnectionMultiplexer connection,
        IRedisCacheService cache,
        ILogger<AuthRepository> logger)
    {
        _context = context;
        _database = connection.GetDatabase();
        _cache = cache;
        _logger = logger;
    }

    // ------------------------------ READS (cache-aside) ------------------------------

    public async Task<Persons?> GetUserByPhoneNumberAsync(string phoneNumber)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.UserByPhone(phoneNumber),
            async () => await _context.Persons
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.NumberPhone == phoneNumber),
            CacheTtl.User);
    }

    public async Task<Persons?> GetUserByIdAsync(string personId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.UserById(personId),
            async () => await _context.Persons
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.PersonId == personId),
            CacheTtl.User);
    }

    public async Task<List<Persons>> GetRecentUsersAsync(int take)
    {
        return await _context.Persons
            .AsNoTracking()
            .OrderByDescending(p => p.RegistrationTime)
            .Take(take)
            .ToListAsync();
    }

    // ------------------------------ INSERTS ------------------------------

    public async Task<bool> AddUserDataAsync(DataPersons person)
    {
        await _context.DataPersons.AddAsync(person);
        return true;
    }

    public async Task<bool> AddUserAsync(Persons person)
    {
        await _context.Persons.AddAsync(person);
        return true;
    }

    // ------------------------------ JWT / SESSION BAN-LIST (Redis) ------------------------------

    public async Task AddJwtTokenToBanAsync(string personId, string token)
    {
        var tag = $"ban:{personId}";
        try
        {
            await _database.SetAddAsync(tag, token);
            await _database.KeyExpireAsync(tag, TimeSpan.FromDays(JwtTokenService.RefreshTokenLifetimeDay));
        }
        catch (RedisException ex)
        {
            _logger.LogWarning(ex, "Redis unavailable while adding JWT token to ban list for {PersonId}", personId);
        }
    }

    public async Task AddSessionToBanAsync(string sessionId, string personId)
    {
        await _context.Sessions
            .Where(t => t.PersonId == personId && t.SessionId == sessionId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(r => r.IsRevoked, r => true)
                .SetProperty(r => r.RevokedAt, r => DateTime.UtcNow));

        var tag = "sessions";
        try
        {
            await _database.SetAddAsync(tag, sessionId);
            await _database.KeyExpireAsync(tag, TimeSpan.FromDays(JwtTokenService.RefreshTokenLifetimeDay));
        }
        catch (RedisException ex)
        {
            _logger.LogWarning(ex, "Redis unavailable while adding session to ban list for {PersonId}", personId);
        }
    }

    public async Task AddSessionsToBanAsync(IEnumerable<string> sessionIds, string personId)
    {
        var tag = "sessions";

        var sessionsList = sessionIds.Where(id => !string.IsNullOrWhiteSpace(id)).ToList();
        if (sessionsList.Count == 0)
            return;

        await _context.Sessions
            .Where(t => t.PersonId == personId && sessionsList.Contains(t.SessionId))
            .ExecuteUpdateAsync(s => s
                .SetProperty(r => r.IsRevoked, r => true)
                .SetProperty(r => r.RevokedAt, r => DateTime.UtcNow));

        RedisValue[] redisValues = sessionsList.Select(id => (RedisValue)id).ToArray();

        try
        {
            await _database.SetAddAsync(tag, redisValues);
            await _database.KeyExpireAsync(tag, TimeSpan.FromDays(JwtTokenService.RefreshTokenLifetimeDay));
        }
        catch (RedisException ex)
        {
            _logger.LogWarning(ex, "Redis unavailable while adding sessions to ban list for {PersonId}", personId);
        }
    }

    public async Task<bool> IsBannedTokenAsync(string personId, string token, string sessionId)
    {
        var tag = $"ban:{personId}";
        var tagSession = "sessions";
        try
        {
            var isBannedTask = _database.SetContainsAsync(tag, token);
            var isBannedSessionTask = _database.SetContainsAsync(tagSession, sessionId);

            await Task.WhenAll(isBannedTask, isBannedSessionTask);
            return isBannedTask.Result || isBannedSessionTask.Result;
        }
        catch (RedisException ex)
        {
            _logger.LogWarning(ex, "Redis unavailable while checking ban list for {PersonId}. Falling back to MySQL session state.", personId);

            return await _context.Sessions
                .AsNoTracking()
                .AnyAsync(s => s.PersonId == personId
                               && s.SessionId == sessionId
                               && s.IsRevoked);
        }
    }

    // ------------------------------ Sessions ------------------------------

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }

    public async Task<int> GetNumberSessionsAsync(string personId)
    {
        var sessions = await _context.Sessions
            .Where(p => p.PersonId == personId && p.IsRevoked == false)
            .ToListAsync();
        return sessions.Count;
    }

    public async Task<bool> AddSessionAsync(Sessions session)
    {
        await _context.Sessions.AddAsync(session);
        return true;
    }

    public async Task<Sessions?> GetSessionByIdAsync(string personId, string sessionId)
    {
        return await _context.Sessions.FirstOrDefaultAsync(p => p.PersonId == personId && p.SessionId == sessionId);
    }

    public IQueryable<Sessions> GetSessionsAsync(string personId, bool state = false)
    {
        return _context.Sessions.Where(p => p.PersonId == personId && p.IsRevoked == state);
    }

    public async Task RevokeAllSessionsAsync(string personId)
    {
        await _context.Sessions
            .Where(p => p.PersonId == personId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(r => r.IsRevoked, r => true)
                .SetProperty(r => r.RevokedAt, r => DateTime.UtcNow));
    }

    public async Task<List<Sessions>> GetAllSessionsAsync(string personId)
    {
        return await _context.Sessions
            .Where(p => p.PersonId == personId)
            .ToListAsync();
    }

    // ------------------------------ UPDATES (ExecuteUpdate + invalidation) ------------------------------

    public async Task<bool> UpdatePhoneNumberAsync(string personId, string newPhoneNumber)
    {
        // Узнаём старый телефон, чтобы инвалидировать соответствующий ключ кеша.
        var current = await _cache.GetAsync<Persons>(CacheKeys.UserById(personId))
                      ?? await _context.Persons
                          .AsNoTracking()
                          .FirstOrDefaultAsync(p => p.PersonId == personId);

        int affected = await _context.Persons
            .Where(p => p.PersonId == personId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.NumberPhone, newPhoneNumber));

        if (affected == 0)
            return false;

        var keysToInvalidate = new List<string>
        {
            CacheKeys.UserById(personId),
            CacheKeys.UserByPhone(newPhoneNumber)
        };
        if (current is not null && current.NumberPhone != newPhoneNumber)
            keysToInvalidate.Add(CacheKeys.UserByPhone(current.NumberPhone));

        await _cache.RemoveAsync(keysToInvalidate);
        return true;
    }

    public async Task<bool> UpdatePasswordAsync(string personId, string newPasswordHash)
    {
        // Узнаём телефон до обновления, чтобы инвалидировать кеш по телефону.
        var current = await _cache.GetAsync<Persons>(CacheKeys.UserById(personId))
                      ?? await _context.Persons
                          .AsNoTracking()
                          .FirstOrDefaultAsync(p => p.PersonId == personId);

        int affected = await _context.Persons
            .Where(p => p.PersonId == personId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(p => p.PasswordHash, newPasswordHash)
                .SetProperty(p => p.PasswordVersion, p => p.PasswordVersion + 1));

        if (affected == 0)
            return false;

        var keysToInvalidate = new List<string> { CacheKeys.UserById(personId) };
        if (current is not null)
            keysToInvalidate.Add(CacheKeys.UserByPhone(current.NumberPhone));

        await _cache.RemoveAsync(keysToInvalidate);
        return true;
    }

    public async Task<bool> SetAccountStateAsync(string personId, AccountState state)
    {
        var current = await _cache.GetAsync<Persons>(CacheKeys.UserById(personId))
                      ?? await _context.Persons
                          .AsNoTracking()
                          .FirstOrDefaultAsync(p => p.PersonId == personId);

        int affected = await _context.Persons
            .Where(p => p.PersonId == personId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.AccountState, state));

        if (affected == 0)
            return false;

        var keysToInvalidate = new List<string> { CacheKeys.UserById(personId) };
        if (current is not null)
            keysToInvalidate.Add(CacheKeys.UserByPhone(current.NumberPhone));

        await _cache.RemoveAsync(keysToInvalidate);
        return true;
    }

    // ------------------------------ DELETE / CLEAR ------------------------------

    public async Task DeleteUserAsync(string personId)
    {
        // Берём номер телефона ДО удаления для последующей инвалидации.
        var phoneNumber = (await _cache.GetAsync<Persons>(CacheKeys.UserById(personId)))?.NumberPhone
                          ?? await _context.Persons
                              .AsNoTracking()
                              .Where(p => p.PersonId == personId)
                              .Select(p => p.NumberPhone)
                              .FirstOrDefaultAsync();

        await using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            await _context.Sessions
                .Where(s => s.PersonId == personId)
                .ExecuteDeleteAsync();

            await _context.Persons
                .Where(p => p.PersonId == personId)
                .ExecuteDeleteAsync();

            await transaction.CommitAsync();

            // Инвалидируем кеш только после успешного коммита.
            await _cache.RemoveAsync(CacheKeys.AllUserKeys(personId, phoneNumber));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при удалении пользователя ({personId}) из MySQL. Транзакция откатывается.", personId);
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task ClearUserCacheAsync(string personId)
    {
        try
        {
            // Старые ban-листы (Redis Set'ы) — оставляем как было.
            await _database.KeyDeleteAsync($"ban:{personId}");

            // Новые ключи кеша (cache-aside): удаляем оптом.
            //
            // Здесь нужен номер телефона, иначе ключ user:byPhone:{phone} не сбросится.
            // Достаём из кеша (если ещё там) ИЛИ из БД (на случай, если запись удалена,
            // — тогда возвращается null и инвалидация по телефону пропустится).
            string? phoneNumber = null;
            var cached = await _cache.GetAsync<Persons>(CacheKeys.UserById(personId));
            if (cached is not null)
            {
                phoneNumber = cached.NumberPhone;
            }
            else
            {
                phoneNumber = await _context.Persons
                    .AsNoTracking()
                    .Where(p => p.PersonId == personId)
                    .Select(p => p.NumberPhone)
                    .FirstOrDefaultAsync();
            }

            await _cache.RemoveAsync(CacheKeys.AllUserKeys(personId, phoneNumber));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при очистке Redis-кеша для пользователя ({personId})", personId);
        }
    }
}