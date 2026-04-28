using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;

namespace ChatFlow.Service.Other;

public class AutoDeleteMessagesHostedService : BackgroundService
{
    private static readonly TimeSpan CleanupInterval = TimeSpan.FromSeconds(5);
    private const int BatchSize = 100;

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<AutoDeleteMessagesHostedService> _logger;

    public AutoDeleteMessagesHostedService(
        IServiceScopeFactory scopeFactory,
        ILogger<AutoDeleteMessagesHostedService> logger)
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
                await DeleteExpiredMessagesAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ошибка фонового автоудаления сообщений");
            }

            await Task.Delay(CleanupInterval, stoppingToken);
        }
    }

    private async Task DeleteExpiredMessagesAsync(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var messageRepository = scope.ServiceProvider.GetRequiredService<IMessageRepository>();
        var connectionManager = scope.ServiceProvider.GetRequiredService<IWebSocketConnectionManager>();
        var s3Service = scope.ServiceProvider.GetRequiredService<IS3Service>();

        var expired = await messageRepository.GetExpiredAutoDeleteMessagesAsync(DateTime.UtcNow, BatchSize);
        foreach (var message in expired)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var chat = await messageRepository.GetChatAsync(message.ChatId);
            var deleted = await messageRepository.DeleteMessageAndReturnAsync(message.ChatId, message.MessageId);
            if (chat is null || deleted is null)
                continue;

            foreach (var attachment in deleted.Attachments ?? [])
                await DeleteMediaBestEffortAsync(s3Service, attachment.StorageKey);

            await connectionManager.SendMessageDeleteMessageAsync(deleted, chat.Persons);
        }
    }

    private async Task DeleteMediaBestEffortAsync(IS3Service s3Service, string storageKey)
    {
        try
        {
            await s3Service.DeleteMediaAsync(storageKey);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Не удалось удалить media object {StorageKey} при автоудалении сообщения", storageKey);
        }
    }
}
