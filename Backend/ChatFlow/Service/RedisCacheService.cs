using ChatFlow.Service.Interfaces;
using Newtonsoft.Json;
using StackExchange.Redis;

namespace ChatFlow.Service;

/// <summary>
/// Реализация cache-aside поверх StackExchange.Redis с пайплайнингом для bulk-операций
/// и SCAN для удаления по шаблону. Singleton — внутри использует мультиплексор
/// IConnectionMultiplexer (тоже singleton).
///
/// Сериализация: Newtonsoft.Json.
///   * НЕ honors System.Text.Json.JsonIgnoreAttribute → MessageData.Keys/IV/HMAC/Views и т.п.
///     корректно сохраняются в кеш (нужно для расшифровки и подсчёта просмотров).
///   * TypeNameHandling.Auto → корректно работает с полиморфным ChatDocument
///     (PrivateChatDocument / GroupChatDocument).
///   * NullValueHandling.Ignore → меньше байт в Redis для опциональных полей.
/// </summary>
public class RedisCacheService : IRedisCacheService
{
    private readonly IConnectionMultiplexer _connection;
    private readonly ILogger<RedisCacheService> _logger;

    /// <summary>
    /// Глобальные настройки сериализации для кеша. Используются также в
    /// CacheWarmupService, чтобы writer и reader были совместимы.
    /// </summary>
    public static readonly JsonSerializerSettings SerializerSettings = new()
    {
        TypeNameHandling = TypeNameHandling.Auto,
        NullValueHandling = NullValueHandling.Ignore,
        ReferenceLoopHandling = ReferenceLoopHandling.Ignore,
        DateTimeZoneHandling = DateTimeZoneHandling.Utc
    };

    public RedisCacheService(IConnectionMultiplexer connection, ILogger<RedisCacheService> logger)
    {
        _connection = connection;
        _logger = logger;
    }

    private IDatabase Db => _connection.GetDatabase();

    public async Task<T?> GetAsync<T>(string key)
    {
        try
        {
            var raw = await Db.StringGetAsync(key);
            if (!raw.HasValue)
                return default;

            return JsonConvert.DeserializeObject<T>(raw.ToString(), SerializerSettings);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Redis GET failed for key {Key}", key);
            return default;
        }
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan ttl)
    {
        try
        {
            var json = JsonConvert.SerializeObject(value, SerializerSettings);
            await Db.StringSetAsync(key, json, ttl);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Redis SET failed for key {Key}", key);
        }
    }

    public async Task<T?> GetOrSetAsync<T>(string key, Func<Task<T?>> factory, TimeSpan ttl)
    {
        var cached = await GetAsync<T>(key);
        if (cached is not null)
            return cached;

        var fresh = await factory();
        if (fresh is not null)
            await SetAsync(key, fresh, ttl);

        return fresh;
    }

    public async Task RemoveAsync(string key)
    {
        try
        {
            await Db.KeyDeleteAsync(key);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Redis DEL failed for key {Key}", key);
        }
    }

    public async Task RemoveAsync(IEnumerable<string> keys)
    {
        var keyArray = keys?.Where(k => !string.IsNullOrEmpty(k))
                            .Select(k => (RedisKey)k)
                            .ToArray() ?? Array.Empty<RedisKey>();

        if (keyArray.Length == 0)
            return;

        try
        {
            // Пайплайнинг: одна команда DEL на множество ключей.
            await Db.KeyDeleteAsync(keyArray);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Redis bulk DEL failed for {Count} keys", keyArray.Length);
        }
    }

    public async Task RemoveByPatternAsync(string pattern)
    {
        try
        {
            var endpoints = _connection.GetEndPoints();
            foreach (var endpoint in endpoints)
            {
                var server = _connection.GetServer(endpoint);
                if (server.IsReplica)
                    continue;

                // SCAN — неблокирующий обход кейспейса (в отличие от KEYS).
                var keys = server.KeysAsync(Db.Database, pattern, pageSize: 250);

                var batch = new List<RedisKey>(256);
                await foreach (var key in keys)
                {
                    batch.Add(key);
                    if (batch.Count >= 256)
                    {
                        await Db.KeyDeleteAsync(batch.ToArray());
                        batch.Clear();
                    }
                }

                if (batch.Count > 0)
                    await Db.KeyDeleteAsync(batch.ToArray());
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Redis SCAN/DEL failed for pattern {Pattern}", pattern);
        }
    }

    public async Task<bool> ExistsAsync(string key)
    {
        try
        {
            return await Db.KeyExistsAsync(key);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Redis EXISTS failed for key {Key}", key);
            return false;
        }
    }
}
