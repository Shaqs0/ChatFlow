using ChatFlow.Models.DB;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace ChatFlow.Tests.Repositories;

public class UserPresenceRepositoryTests : IDisposable
{
    private readonly ChatFlow.ApplicationContext _context;
    private readonly UserPresenceRepository _repository;

    public UserPresenceRepositoryTests()
    {
        _context = InMemoryDbContextFactory.Create();
        _repository = new UserPresenceRepository(_context);
    }

    [Fact]
    public async Task MarkOnlineAsync_CreatesPresence_WhenMissing()
    {
        var personId = Guid.NewGuid().ToString();

        var presence = await _repository.MarkOnlineAsync(personId);

        Assert.True(presence.IsOnline);
        Assert.Equal(personId, presence.PersonId);
    }

    [Fact]
    public async Task MarkOfflineAsync_SetsOfflineAndLastSeen()
    {
        var personId = Guid.NewGuid().ToString();
        var lastSeen = DateTime.UtcNow.AddMinutes(-5);

        await _repository.MarkOnlineAsync(personId);
        var presence = await _repository.MarkOfflineAsync(personId, lastSeen);

        Assert.False(presence.IsOnline);
        Assert.Equal(lastSeen, presence.LastSeenAt);
    }

    [Fact]
    public async Task GetPresenceAsync_ReturnsStoredPresence()
    {
        var personId = Guid.NewGuid().ToString();
        await _repository.MarkOnlineAsync(personId);

        var loaded = await _repository.GetPresenceAsync(personId);

        Assert.NotNull(loaded);
        Assert.True(loaded!.IsOnline);
    }

    [Fact]
    public async Task GetManyPresenceAsync_ReturnsDictionary_ForExistingUsers()
    {
        var id1 = Guid.NewGuid().ToString();
        var id2 = Guid.NewGuid().ToString();
        await _repository.MarkOnlineAsync(id1);
        await _repository.MarkOfflineAsync(id2, DateTime.UtcNow);

        var result = await _repository.GetManyPresenceAsync([id1, id2, Guid.NewGuid().ToString()]);

        Assert.Equal(2, result.Count);
        Assert.True(result[id1].IsOnline);
        Assert.False(result[id2].IsOnline);
    }

    [Fact]
    public async Task GetManyPresenceAsync_ReturnsEmpty_WhenNoIds()
    {
        var result = await _repository.GetManyPresenceAsync([]);

        Assert.Empty(result);
    }

    [Fact]
    public async Task GetPresenceAsync_ReturnsNull_WhenMissing()
    {
        var loaded = await _repository.GetPresenceAsync(Guid.NewGuid().ToString());

        Assert.Null(loaded);
    }

    public void Dispose() => _context.Dispose();
}
