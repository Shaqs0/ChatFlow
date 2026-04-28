using ChatFlow.Models.DB;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using Microsoft.EntityFrameworkCore;
using StackExchange.Redis;

namespace ChatFlow.Repository;

public class AuthRepository: IAuthRepository
{
    private readonly ApplicationContext _context;
    private readonly IDatabase _database;
    private readonly ILogger<AuthRepository> _logger;
    
    private const int MaxAttempts = 5;
    private static readonly TimeSpan AttemptPeriod = TimeSpan.FromMinutes(1);

    public AuthRepository(ApplicationContext context, IConnectionMultiplexer connection, ILogger<AuthRepository> logger)
    {
        _context = context;
        _database = connection.GetDatabase();
        _logger = logger;
    }
    
    public async Task<Persons?> GetUserByPhoneNumberAsync(string phoneNumber)
    {
        return await _context.Persons.FirstOrDefaultAsync(p => p.NumberPhone == phoneNumber);
    }
    
    public async Task<Persons?> GetUserByIdAsync(string personId)
    {
        return await _context.Persons.FirstOrDefaultAsync(p => p.PersonId == personId);
    }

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
    
    public async Task AddJwtTokenToBanAsync(string personId, string token)
    {
        var tag = $"ban:{personId}";
        await _database.SetAddAsync(tag, token);
        await _database.KeyExpireAsync(tag, TimeSpan.FromDays(JwtTokenService.RefreshTokenLifetimeDay));
    }

    public async Task AddSessionToBanAsync(string sessionId, string personId)
    {
        await _context.Sessions.Where(t => t.PersonId == personId && t.SessionId == sessionId).ExecuteUpdateAsync(s => s
            .SetProperty(
                r => r.IsRevoked,
                r => true)
            .SetProperty(
                r => r.RevokedAt,
                r => DateTime.UtcNow));
        
        var tag= "sessions";
        await _database.SetAddAsync(tag, sessionId);
        await _database.KeyExpireAsync(tag, TimeSpan.FromDays(JwtTokenService.RefreshTokenLifetimeDay));
    }
    
    public async Task AddSessionsToBanAsync(IEnumerable<string> sessionIds, string personId)
    {
        var tag = "sessions";
        
        var sessionsList = sessionIds.Where(id => !string.IsNullOrWhiteSpace(id)).ToList();
        if (sessionsList.Count == 0)
            return;
        
        await _context.Sessions.Where(t => t.PersonId == personId && sessionsList.Contains(t.SessionId)).ExecuteUpdateAsync(s => s
            .SetProperty(
                r => r.IsRevoked,
                r => true)
            .SetProperty(
                r => r.RevokedAt,
                r => DateTime.UtcNow));

        RedisValue[] redisValues = sessionsList.Select(id => (RedisValue)id).ToArray();
        
        await _database.SetAddAsync(tag, redisValues);
        await _database.KeyExpireAsync(tag, TimeSpan.FromDays(JwtTokenService.RefreshTokenLifetimeDay));
    }
    
    public async Task<bool> IsBannedTokenAsync(string personId, string token, string sessionId)
    {
        var tag = $"ban:{personId}";
        var tagSession = "sessions";
        bool isBanned = await _database.SetContainsAsync(tag, token);
        bool isBannedSession = await _database.SetContainsAsync(tagSession, sessionId);
        return isBanned || isBannedSession;
    }

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }

    public async Task<int> GetNumberSessionsAsync(string personId)
    {
        var sessions = await _context.Sessions.Where(p => p.PersonId == personId && p.IsRevoked == false).ToListAsync();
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
            .ExecuteUpdateAsync(s => s.SetProperty(
                r => r.IsRevoked,
                r => true)
                .SetProperty(
                r => r.RevokedAt,
                r => DateTime.UtcNow));
    }

    public async Task<List<Sessions>> GetAllSessionsAsync(string personId)
    {
        return await _context.Sessions
            .Where(p => p.PersonId == personId)
            .ToListAsync();
    }

    public async Task DeleteUserAsync(string personId)
    {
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
            await _database.KeyDeleteAsync($"ban:{personId}");
            await _database.KeyDeleteAsync($"user:exists:{personId}");
            await _database.KeyDeleteAsync($"public_keys:{personId}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при очистке Redis-кеша для пользователя ({personId})", personId);
        }
    }
}