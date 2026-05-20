using ChatFlow.Service.Interfaces;

namespace ChatFlow.Tests.Helpers;

/// <summary>
/// In-memory Redis-заглушка для проверки инвалидации ключей в repository-тестах.
/// </summary>
internal sealed class FakeRedisCacheService : IRedisCacheService
{
    private readonly Dictionary<string, string> _store = new(StringComparer.Ordinal);

    public IReadOnlyList<string> RemovedPatterns { get; private set; } = [];
    public IReadOnlyList<string> RemovedKeys { get; private set; } = [];

    private readonly List<string> _removedPatterns = [];
    private readonly List<string> _removedKeys = [];

    public Task<T?> GetAsync<T>(string key)
    {
        if (!_store.TryGetValue(key, out var json))
            return Task.FromResult(default(T?));

        return Task.FromResult(System.Text.Json.JsonSerializer.Deserialize<T>(json));
    }

    public Task SetAsync<T>(string key, T value, TimeSpan ttl)
    {
        _store[key] = System.Text.Json.JsonSerializer.Serialize(value);
        return Task.CompletedTask;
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

    public Task RemoveAsync(string key)
    {
        _removedKeys.Add(key);
        _store.Remove(key);
        return Task.CompletedTask;
    }

    public Task RemoveAsync(IEnumerable<string> keys)
    {
        foreach (var key in keys)
            RemoveAsync(key);
        return Task.CompletedTask;
    }

    public Task RemoveByPatternAsync(string pattern)
    {
        _removedPatterns.Add(pattern);
        var prefix = pattern.EndsWith('*') ? pattern[..^1] : pattern;
        foreach (var key in _store.Keys.Where(k => k.StartsWith(prefix, StringComparison.Ordinal)).ToList())
            _store.Remove(key);
        return Task.CompletedTask;
    }

    public Task<bool> ExistsAsync(string key) => Task.FromResult(_store.ContainsKey(key));

    public void Seed<T>(string key, T value) => _store[key] = System.Text.Json.JsonSerializer.Serialize(value);

    public void SnapshotRemovals()
    {
        RemovedPatterns = _removedPatterns.ToList();
        RemovedKeys = _removedKeys.ToList();
    }
}
