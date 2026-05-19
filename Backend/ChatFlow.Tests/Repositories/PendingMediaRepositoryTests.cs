using ChatFlow.Models.DB.Other;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using MongoDB.Driver;

namespace ChatFlow.Tests.Repositories;

[Collection("MongoIntegration")]
public class PendingMediaRepositoryTests
{
    private readonly PendingMediaRepository _repository;
    private readonly IMongoCollection<PendingMediaUpload> _collection;

    public PendingMediaRepositoryTests(MongoRepositoryFixture mongo)
    {
        _repository = new PendingMediaRepository(mongo.Client);
        _collection = mongo.Client.GetDatabase("Messages").GetCollection<PendingMediaUpload>("pending_media_uploads");
    }

    [Fact]
    public async Task CreateAsync_PersistsUpload()
    {
        var upload = CreateUpload("key-1");

        await _repository.CreateAsync(upload, CancellationToken.None);

        var stored = await _collection.Find(x => x.StorageKey == upload.StorageKey).FirstOrDefaultAsync();
        Assert.NotNull(stored);
        Assert.False(stored!.Attached);
    }

    [Fact]
    public async Task MarkAttachedAsync_SetsAttachedAndMessageId()
    {
        var upload = CreateUpload("key-2");
        await _repository.CreateAsync(upload, CancellationToken.None);
        var messageId = Guid.NewGuid().ToString();

        await _repository.MarkAttachedAsync([upload.StorageKey], messageId, CancellationToken.None);

        var stored = await _collection.Find(x => x.StorageKey == upload.StorageKey).FirstOrDefaultAsync();
        Assert.NotNull(stored);
        Assert.True(stored!.Attached);
        Assert.Equal(messageId, stored.MessageId);
    }

    [Fact]
    public async Task GetExpiredAsync_ReturnsOnlyUnattachedOlderThanThreshold()
    {
        var old = CreateUpload("key-old");
        old.CreatedAt = DateTime.UtcNow.AddHours(-2);
        var recent = CreateUpload("key-recent");
        recent.CreatedAt = DateTime.UtcNow;
        await _repository.CreateAsync(old, CancellationToken.None);
        await _repository.CreateAsync(recent, CancellationToken.None);

        var expired = await _repository.GetExpiredAsync(DateTime.UtcNow.AddHours(-1), CancellationToken.None);

        Assert.Single(expired);
        Assert.Equal(old.StorageKey, expired[0].StorageKey);
    }

    [Fact]
    public async Task DeleteAsync_RemovesUploadsByStorageKeys()
    {
        var upload = CreateUpload("key-delete");
        await _repository.CreateAsync(upload, CancellationToken.None);

        await _repository.DeleteAsync([upload.StorageKey], CancellationToken.None);

        var count = await _collection.CountDocumentsAsync(x => x.StorageKey == upload.StorageKey);
        Assert.Equal(0, count);
    }

    [Fact]
    public async Task MarkAttachedAsync_DoesNothing_WhenKeysEmpty()
    {
        await _repository.MarkAttachedAsync([], Guid.NewGuid().ToString(), CancellationToken.None);
    }

    private static PendingMediaUpload CreateUpload(string storageKey) => new()
    {
        StorageKey = storageKey,
        PersonId = TestFixtures.PersonId,
        ChatId = TestFixtures.ChatId
    };
}
