using ChatFlow.Models.DB.Other;
using ChatFlow.Repository.Interfaces;
using MongoDB.Driver;

namespace ChatFlow.Repository;

public class PendingMediaRepository : IPendingMediaRepository
{
    private readonly IMongoCollection<PendingMediaUpload> _collection;

    public PendingMediaRepository(IMongoClient client)
    {
        var database = client.GetDatabase("Messages");
        _collection = database.GetCollection<PendingMediaUpload>("pending_media_uploads");
    }

    public Task CreateAsync(PendingMediaUpload upload, CancellationToken cancellationToken)
    {
        return _collection.InsertOneAsync(upload, cancellationToken: cancellationToken);
    }

    public Task MarkAttachedAsync(IEnumerable<string> storageKeys, string messageId, CancellationToken cancellationToken)
    {
        var keys = storageKeys.ToList();
        if (keys.Count == 0)
            return Task.CompletedTask;

        var filter = Builders<PendingMediaUpload>.Filter.In(x => x.StorageKey, keys);
        var update = Builders<PendingMediaUpload>.Update
            .Set(x => x.Attached, true)
            .Set(x => x.MessageId, messageId);

        return _collection.UpdateManyAsync(filter, update, cancellationToken: cancellationToken);
    }

    public Task<List<PendingMediaUpload>> GetExpiredAsync(DateTime olderThan, CancellationToken cancellationToken)
    {
        var filter = Builders<PendingMediaUpload>.Filter.And(
            Builders<PendingMediaUpload>.Filter.Eq(x => x.Attached, false),
            Builders<PendingMediaUpload>.Filter.Lt(x => x.CreatedAt, olderThan));

        return _collection.Find(filter).ToListAsync(cancellationToken);
    }

    public Task DeleteAsync(IEnumerable<string> storageKeys, CancellationToken cancellationToken)
    {
        var keys = storageKeys.ToList();
        if (keys.Count == 0)
            return Task.CompletedTask;

        var filter = Builders<PendingMediaUpload>.Filter.In(x => x.StorageKey, keys);
        return _collection.DeleteManyAsync(filter, cancellationToken);
    }
}
