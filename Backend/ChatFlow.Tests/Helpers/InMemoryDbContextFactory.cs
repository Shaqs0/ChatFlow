using ChatFlow;
using Microsoft.EntityFrameworkCore;

namespace ChatFlow.Tests.Helpers;

public static class InMemoryDbContextFactory
{
    public static ApplicationContext Create(string? databaseName = null)
    {
        var options = new DbContextOptionsBuilder<ApplicationContext>()
            .UseInMemoryDatabase(databaseName ?? Guid.NewGuid().ToString())
            .Options;

        var context = new ApplicationContext(options);
        context.Database.EnsureCreated();
        return context;
    }
}
