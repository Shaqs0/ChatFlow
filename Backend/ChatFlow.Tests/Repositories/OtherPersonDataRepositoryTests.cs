using ChatFlow.Models.DB;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using MongoDB.Driver;

namespace ChatFlow.Tests.Repositories;

[Collection("MongoIntegration")]
public class OtherPersonDataRepositoryTests
{
    private readonly IMongoCollection<OtherPersonData> _collection;
    private readonly OtherPersonDataRepository _repository;

    public OtherPersonDataRepositoryTests(MongoRepositoryFixture mongo)
    {
        var (multiplexer, _) = TestFixtures.CreateRedisMultiplexer();
        _repository = new OtherPersonDataRepository(
            mongo.Client,
            TestFixtures.CreateLoggerMock<OtherPersonDataRepository>().Object,
            multiplexer.Object,
            new PassThroughRedisCacheService());
        _collection = mongo.Client.GetDatabase("PersonData").GetCollection<OtherPersonData>("Data");
    }

    [Fact]
    public async Task InitializePersonData_CreatesDocument_WhenMissing()
    {
        var personId = Guid.NewGuid().ToString();

        await _repository.InitializePersonData(personId);

        var stored = await _collection.Find(x => x.PersonId == personId).FirstOrDefaultAsync();
        Assert.NotNull(stored);
        Assert.Empty(stored!.BlockedUsers);
    }

    [Fact]
    public async Task InitializePersonData_IsIdempotent_WhenAlreadyExists()
    {
        var personId = Guid.NewGuid().ToString();
        await _repository.InitializePersonData(personId);
        await _repository.InitializePersonData(personId);

        var count = await _collection.CountDocumentsAsync(x => x.PersonId == personId);
        Assert.Equal(1, count);
    }

    [Fact]
    public async Task AddPublicKey_StoresKeyForDevice()
    {
        var personId = Guid.NewGuid().ToString();
        var deviceId = Guid.NewGuid().ToString();
        var publicKey = TestFixtures.CreateRsaPublicKeyBase64();

        await _repository.AddPublicKey(personId, publicKey, deviceId);

        var stored = await _collection.Find(x => x.PersonId == personId).FirstOrDefaultAsync();
        Assert.NotNull(stored);
        Assert.True(stored!.PublicKeys.ContainsKey(deviceId));
        Assert.Equal(publicKey, stored.PublicKeys[deviceId].PublicKey);
    }
}
