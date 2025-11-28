using StackExchange.Redis;

namespace ChatFlow.Service.Other;

public class LoginAttemptService
{
    private readonly IDatabase _database;
    private static readonly TimeSpan DefaultExpiry = TimeSpan.FromDays(2);

    public LoginAttemptService(IConnectionMultiplexer redis)
    {
        _database = redis.GetDatabase();
    }
    
    
    public async Task<(bool IsBlocked, DateTime? NextAllowed)> CheckBlockStatusAsync(string ip)
    {
        var data = await GetAttemptDataAsync(ip);
        if (data?.NextAllowed != null && DateTime.UtcNow < data.NextAllowed)
            return (true, data.NextAllowed);

        return (false, null);
    }

    public async Task RegisterFailedAttemptAsync(string ip)
    {
        var data = await GetAttemptDataAsync(ip) ?? new AttemptData();

        data.Attempts++;
        data.NextAllowed = DateTime.UtcNow.Add(GetDelayForAttempt(data.Attempts));

        await SaveAttemptDataAsync(ip, data);
    }

    public async Task ResetAttemptsAsync(string ip)
    {
        string key = $"login_attempts:{ip}";
        await _database.KeyDeleteAsync(key);
    }
    
    public async Task<DateTime?> GetNextAllowedTimeAsync(string ip)
    {
        var data = await GetAttemptDataAsync(ip);
        if (data == null || data.NextAllowed == null)
            return null;

        return data.NextAllowed > DateTime.UtcNow ? data.NextAllowed : null;
    }

    private async Task<AttemptData?> GetAttemptDataAsync(string ip)
    {
        string key = $"login_attempts:{ip}";
        var json = await _database.StringGetAsync(key);
        if (json.IsNullOrEmpty) return null;
        return System.Text.Json.JsonSerializer.Deserialize<AttemptData>(json!);
    }

    private async Task SaveAttemptDataAsync(string ip, AttemptData data)
    {
        string key = $"login_attempts:{ip}";
        var json = System.Text.Json.JsonSerializer.Serialize(data);
        await _database.StringSetAsync(key, json, DefaultExpiry);
    }

    private static TimeSpan GetDelayForAttempt(int attempt)
    {
        if (attempt <= 3) return TimeSpan.Zero;
        if (attempt == 4) return TimeSpan.FromMinutes(5);
        if (attempt == 5) return TimeSpan.FromMinutes(30);
        if (attempt == 6) return TimeSpan.FromHours(5);
        return TimeSpan.FromDays(1);
    }

    private class AttemptData
    {
        public int Attempts { get; set; }
        public DateTime? NextAllowed { get; set; }
    }
}