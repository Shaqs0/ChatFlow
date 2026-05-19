using ChatFlow.Models.DB;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace ChatFlow.Tests.Repositories;

public class ProfileRepositoryTests : IDisposable
{
    private readonly ChatFlow.ApplicationContext _context;
    private readonly ProfileRepository _repository;

    public ProfileRepositoryTests()
    {
        _context = InMemoryDbContextFactory.Create();
        _repository = new ProfileRepository(
            _context,
            new PassThroughRedisCacheService(),
            TestFixtures.CreateLoggerMock<ProfileRepository>().Object);
    }

    [Fact]
    public async Task CreatePersonAsync_PersistsProfileData()
    {
        var personId = Guid.NewGuid().ToString();
        var data = new DataPersons
        {
            PersonId = personId,
            Name = "Anna",
            Surname = "Petrova",
            Tag = "anna_p"
        };

        await _repository.CreatePersonAsync(data);
        await _context.SaveChangesAsync();

        var stored = await _context.DataPersons.AsNoTracking().SingleAsync(p => p.PersonId == personId);
        Assert.Equal("Anna", stored.Name);
    }

    [Fact]
    public async Task GetSummaryPersonDataAsync_ReturnsSummary_WhenExists()
    {
        var personId = Guid.NewGuid().ToString();
        _context.DataPersons.Add(new DataPersons
        {
            PersonId = personId,
            Name = "Pavel",
            Surname = "Sidorov",
            Tag = "pavel_s"
        });
        await _context.SaveChangesAsync();

        var summary = await _repository.GetSummaryPersonDataAsync(personId);

        Assert.NotNull(summary);
        Assert.Equal("Pavel", summary!.Name);
    }

    [Fact]
    public async Task GetSummaryPersonDataAsync_ReturnsNull_WhenMissing()
    {
        var summary = await _repository.GetSummaryPersonDataAsync(Guid.NewGuid().ToString());

        Assert.Null(summary);
    }

    public void Dispose() => _context.Dispose();
}
