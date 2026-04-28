using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;

namespace ChatFlow.Service.Other;

public class MediaCleanupHostedService : BackgroundService
{
    private static readonly TimeSpan CleanupInterval = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan PendingTtl = TimeSpan.FromHours(1);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<MediaCleanupHostedService> _logger;

    public MediaCleanupHostedService(IServiceScopeFactory scopeFactory, ILogger<MediaCleanupHostedService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CleanupExpiredPendingMediaAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ошибка фоновой очистки pending media uploads");
            }

            await Task.Delay(CleanupInterval, stoppingToken);
        }
    }

    private async Task CleanupExpiredPendingMediaAsync(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var pendingRepository = scope.ServiceProvider.GetRequiredService<IPendingMediaRepository>();
        var s3Service = scope.ServiceProvider.GetRequiredService<IS3Service>();

        var expired = await pendingRepository.GetExpiredAsync(DateTime.UtcNow.Subtract(PendingTtl), cancellationToken);
        if (expired.Count == 0)
            return;

        var deletedKeys = new List<string>();
        foreach (var upload in expired)
        {
            try
            {
                await s3Service.DeleteMediaAsync(upload.StorageKey);
                deletedKeys.Add(upload.StorageKey);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Не удалось удалить pending media object {StorageKey}", upload.StorageKey);
            }
        }

        await pendingRepository.DeleteAsync(deletedKeys, cancellationToken);
    }
}
