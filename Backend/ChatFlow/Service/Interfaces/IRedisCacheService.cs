namespace ChatFlow.Service.Interfaces;

/// <summary>
/// Унифицированный слой кеша поверх Redis (StackExchange.Redis).
/// Все методы безопасны при сбоях Redis — ошибки логируются, исключения не пробрасываются.
/// Используется в Repository-слое для cache-aside паттерна.
/// </summary>
public interface IRedisCacheService
{
    /// <summary>
    /// Получает значение по ключу и десериализует его в T.
    /// </summary>
    /// <typeparam name="T">Тип значения</typeparam>
    /// <param name="key">Ключ Redis</param>
    /// <returns>Значение или default(T), если ключ отсутствует / повреждён / Redis недоступен</returns>
    Task<T?> GetAsync<T>(string key);

    /// <summary>
    /// Сохраняет значение по ключу с TTL. TTL обязателен — защищает от утечек памяти.
    /// </summary>
    /// <typeparam name="T">Тип значения</typeparam>
    /// <param name="key">Ключ Redis</param>
    /// <param name="value">Значение для сохранения</param>
    /// <param name="ttl">Время жизни ключа</param>
    Task SetAsync<T>(string key, T value, TimeSpan ttl);

    /// <summary>
    /// Cache-aside: читает значение из кеша; если miss — вызывает factory(), кеширует и возвращает результат.
    /// Null/default результат factory не кешируется (никакого "negative cache").
    /// </summary>
    /// <typeparam name="T">Тип значения</typeparam>
    /// <param name="key">Ключ Redis</param>
    /// <param name="factory">Поставщик данных при cache miss</param>
    /// <param name="ttl">Время жизни ключа</param>
    Task<T?> GetOrSetAsync<T>(string key, Func<Task<T?>> factory, TimeSpan ttl);

    /// <summary>
    /// Удаляет ключ из кеша. Ошибки только логируются.
    /// </summary>
    Task RemoveAsync(string key);

    /// <summary>
    /// Удаляет несколько ключей из кеша одной командой (через batch).
    /// </summary>
    Task RemoveAsync(IEnumerable<string> keys);

    /// <summary>
    /// Удаляет все ключи, соответствующие паттерну (через SCAN, неблокирующий).
    /// Шаблон в формате glob: chatflow:profile:images:*
    /// </summary>
    Task RemoveByPatternAsync(string pattern);

    /// <summary>
    /// Проверяет существование ключа в кеше.
    /// </summary>
    Task<bool> ExistsAsync(string key);
}
