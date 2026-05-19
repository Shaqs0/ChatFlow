using ChatFlow.Service.Interfaces;

namespace ChatFlow.Tests.Helpers;

/// <summary>
/// Прокси-кеш для unit-тестов: всегда вызывает factory (без Redis).
/// </summary>
internal sealed class PassThroughRedisCacheService : IRedisCacheService
{
    public Task<T?> GetAsync<T>(string key) => Task.FromResult(default(T?));

    public Task SetAsync<T>(string key, T value, TimeSpan ttl) => Task.CompletedTask;

    public async Task<T?> GetOrSetAsync<T>(string key, Func<Task<T?>> factory, TimeSpan ttl) =>
        await factory();

    public Task RemoveAsync(string key) => Task.CompletedTask;

    public Task RemoveAsync(IEnumerable<string> keys) => Task.CompletedTask;

    public Task RemoveByPatternAsync(string pattern) => Task.CompletedTask;

    public Task<bool> ExistsAsync(string key) => Task.FromResult(false);
}
