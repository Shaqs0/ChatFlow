using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;
using Newtonsoft.Json;
using StackExchange.Redis;

namespace ChatFlow.Service.Other;

/// <summary>
/// Прогревает Redis-кеш на старте приложения: загружает N самых свежих пользователей
/// и кладёт в кеш записи Persons (по id и по телефону) и краткие данные профиля.
/// Запись через Redis batch (StackExchange.Redis pipeline) — все команды летят пачкой,
/// без лишних RTT.
/// </summary>
public class CacheWarmupService : IHostedService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConnectionMultiplexer _redis;
    private readonly IConfiguration _configuration;
    private readonly ILogger<CacheWarmupService> _logger;

    public CacheWarmupService(
        IServiceScopeFactory scopeFactory,
        IConnectionMultiplexer redis,
        IConfiguration configuration,
        ILogger<CacheWarmupService> logger)
    {
        _scopeFactory = scopeFactory;
        _redis = redis;
        _configuration = configuration;
        _logger = logger;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        // Запускаем прогрев в отдельной таске, чтобы не блокировать старт приложения.
        // Если Redis или БД недоступны — пишем предупреждение и продолжаем работать.
        _ = Task.Run(() => WarmupAsync(cancellationToken), cancellationToken);
        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    private async Task WarmupAsync(CancellationToken cancellationToken)
    {
        var batchSize = _configuration.GetValue<int?>("Redis:WarmupTopUsers") ?? 500;

        try
        {
            _logger.LogInformation("Cache warmup starting (top {Count} recent users)", batchSize);

            // Фаза 1: одним scope'ом тянем список последних пользователей.
            List<Models.DB.Persons> users;
            using (var rootScope = _scopeFactory.CreateScope())
            {
                var authRepo = rootScope.ServiceProvider.GetRequiredService<IAuthRepository>();
                users = await authRepo.GetRecentUsersAsync(batchSize);
            }

            if (users.Count == 0)
            {
                _logger.LogInformation("Cache warmup: no users to warm up");
                return;
            }

            // Фаза 2: Persons по id и по телефону пайплайним через Redis batch.
            //         Это чисто Redis-операция, DbContext не задействован.
            var db = _redis.GetDatabase();
            var batch = db.CreateBatch();

            var settings = RedisCacheService.SerializerSettings;
            var existsTrueJson = JsonConvert.SerializeObject((bool?)true, settings);

            var setTasks = new List<Task>(users.Count * 3);
            foreach (var u in users)
            {
                var json = JsonConvert.SerializeObject(u, settings);
                setTasks.Add(batch.StringSetAsync(CacheKeys.UserById(u.PersonId), json, CacheTtl.User));
                setTasks.Add(batch.StringSetAsync(CacheKeys.UserByPhone(u.NumberPhone), json, CacheTtl.User));
                setTasks.Add(batch.StringSetAsync(CacheKeys.UserExists(u.PersonId), existsTrueJson, CacheTtl.UserExists));
            }
            batch.Execute();
            await Task.WhenAll(setTasks);

            _logger.LogInformation("Cache warmup: pre-loaded {Count} Persons via batch", users.Count);

            // Фаза 3: краткие профили — параллельно, но КАЖДАЯ задача со СВОИМ DI-scope
            //         (= свой ApplicationContext). Иначе один Scoped DbContext получает
            //         параллельные операции и кидает InvalidOperationException
            //         "A second operation was started on this context instance...".
            var parallel = Math.Clamp(
                _configuration.GetValue<int?>("Redis:WarmupParallelism") ?? 2,
                1,
                4);
            var semaphore = new SemaphoreSlim(parallel, parallel);

            var profileTasks = users.Select(async u =>
            {
                await semaphore.WaitAsync(cancellationToken);
                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var profileRepo = scope.ServiceProvider.GetRequiredService<IProfileRepository>();
                    await profileRepo.GetSummaryPersonDataAsync(u.PersonId);
                }
                catch (Exception ex)
                {
                    _logger.LogDebug(ex, "Cache warmup: skipping profile {PersonId}", u.PersonId);
                }
                finally
                {
                    semaphore.Release();
                }
            });
            await Task.WhenAll(profileTasks);

            _logger.LogInformation("Cache warmup completed: {Count} users primed", users.Count);
        }
        catch (Exception ex)
        {
            // Прогрев — best-effort. Падение не должно ронять приложение.
            _logger.LogWarning(ex, "Cache warmup failed. Continuing without warm cache.");
        }
    }
}
