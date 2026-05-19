using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using Microsoft.EntityFrameworkCore;
using Moq;
using StackExchange.Redis;

namespace ChatFlow.Tests.Repositories;

public class AuthRepositoryTests : IDisposable
{
    private readonly ChatFlow.ApplicationContext _context;
    private readonly AuthRepository _repository;
    private readonly Mock<IDatabase> _redisDatabase = new();

    public AuthRepositoryTests()
    {
        _context = InMemoryDbContextFactory.Create();
        var multiplexer = new Mock<StackExchange.Redis.IConnectionMultiplexer>();
        multiplexer.Setup(m => m.GetDatabase(It.IsAny<int>(), It.IsAny<object>())).Returns(_redisDatabase.Object);

        _repository = new AuthRepository(
            _context,
            multiplexer.Object,
            new PassThroughRedisCacheService(),
            TestFixtures.CreateLoggerMock<AuthRepository>().Object);
    }

    [Fact]
    public async Task GetUserByPhoneNumberAsync_ReturnsUser_WhenExists()
    {
        var person = TestFixtures.CreatePerson(phone: "+79160001122");
        _context.Persons.Add(person);
        await _context.SaveChangesAsync();

        var result = await _repository.GetUserByPhoneNumberAsync(person.NumberPhone);

        Assert.NotNull(result);
        Assert.Equal(person.PersonId, result!.PersonId);
    }

    [Fact]
    public async Task GetUserByPhoneNumberAsync_ReturnsNull_WhenMissing()
    {
        var result = await _repository.GetUserByPhoneNumberAsync("+79160009999");

        Assert.Null(result);
    }

    [Fact]
    public async Task AddUserAsync_PersistsUser_AfterSaveChanges()
    {
        var person = TestFixtures.CreatePerson(phone: "+79160003344", personId: Guid.NewGuid().ToString());

        await _repository.AddUserAsync(person);
        await _repository.SaveChangesAsync();

        var stored = await _context.Persons.AsNoTracking().FirstOrDefaultAsync(p => p.PersonId == person.PersonId);
        Assert.NotNull(stored);
    }

    [Fact]
    public async Task GetNumberSessionsAsync_CountsOnlyActiveSessions()
    {
        var personId = Guid.NewGuid().ToString();
        _context.Sessions.AddRange(
            CreateSession(personId, revoked: false),
            CreateSession(personId, revoked: true),
            CreateSession(personId, revoked: false));
        await _context.SaveChangesAsync();

        var count = await _repository.GetNumberSessionsAsync(personId);

        Assert.Equal(2, count);
    }

    [Fact]
    public async Task GetSessionByIdAsync_ReturnsSession_WhenExists()
    {
        var personId = Guid.NewGuid().ToString();
        var session = CreateSession(personId, revoked: false);
        _context.Sessions.Add(session);
        await _context.SaveChangesAsync();

        var result = await _repository.GetSessionByIdAsync(personId, session.SessionId);

        Assert.NotNull(result);
        Assert.Equal(session.DeviceId, result!.DeviceId);
    }

    [Fact]
    public async Task GetUserByIdAsync_ReturnsUser_WhenExists()
    {
        var person = TestFixtures.CreatePerson(phone: "+79160005566", personId: Guid.NewGuid().ToString());
        _context.Persons.Add(person);
        await _context.SaveChangesAsync();

        var result = await _repository.GetUserByIdAsync(person.PersonId);

        Assert.NotNull(result);
        Assert.Equal(person.NumberPhone, result!.NumberPhone);
    }

    [Fact]
    public async Task AddSessionAsync_PersistsSession_AfterSaveChanges()
    {
        var personId = Guid.NewGuid().ToString();
        var session = CreateSession(personId, revoked: false);

        await _repository.AddSessionAsync(session);
        await _repository.SaveChangesAsync();

        var stored = await _context.Sessions.AsNoTracking()
            .FirstOrDefaultAsync(s => s.SessionId == session.SessionId);
        Assert.NotNull(stored);
    }

    public void Dispose() => _context.Dispose();

    private static Sessions CreateSession(string personId, bool revoked)
    {
        return new Sessions
        {
            PersonId = personId,
            SessionId = Guid.NewGuid().ToString(),
            IpAddress = "127.0.0.1",
            DeviceId = Guid.NewGuid().ToString(),
            CreatedAt = DateTime.UtcNow,
            LastUsedAt = DateTime.UtcNow,
            IsRevoked = revoked
        };
    }
}
