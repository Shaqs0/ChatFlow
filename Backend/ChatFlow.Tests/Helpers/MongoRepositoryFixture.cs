using Mongo2Go;
using MongoDB.Driver;

namespace ChatFlow.Tests.Helpers;

public sealed class MongoRepositoryFixture : IDisposable
{
    private readonly MongoDbRunner _runner;

    public MongoRepositoryFixture()
    {
        _runner = MongoDbRunner.Start();
        var settings = MongoClientSettings.FromConnectionString(_runner.ConnectionString);
        settings.WriteConcern = WriteConcern.Acknowledged;
        settings.ReadConcern = ReadConcern.Local;
        Client = new MongoClient(settings);
    }

    public IMongoClient Client { get; }

    public void Dispose() => _runner.Dispose();
}
