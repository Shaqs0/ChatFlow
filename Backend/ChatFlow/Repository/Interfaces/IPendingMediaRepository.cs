using ChatFlow.Models.DB.Other;

namespace ChatFlow.Repository.Interfaces;

public interface IPendingMediaRepository
{
    Task CreateAsync(PendingMediaUpload upload, CancellationToken cancellationToken);

    Task MarkAttachedAsync(IEnumerable<string> storageKeys, string messageId, CancellationToken cancellationToken);

    Task<List<PendingMediaUpload>> GetExpiredAsync(DateTime olderThan, CancellationToken cancellationToken);

    Task DeleteAsync(IEnumerable<string> storageKeys, CancellationToken cancellationToken);
}
