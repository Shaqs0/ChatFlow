using ChatFlow.Enums;
using ChatFlow.Models.Mongo;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using MongoDB.Driver;

namespace ChatFlow.Tests.Repositories;

[Collection("MongoIntegration")]
public class UserReportRepositoryTests
{
    private readonly UserReportRepository _repository;
    private readonly IMongoCollection<UserReportDocument> _collection;

    public UserReportRepositoryTests(MongoRepositoryFixture mongo)
    {
        _repository = new UserReportRepository(mongo.Client);
        _collection = mongo.Client.GetDatabase("SupportData").GetCollection<UserReportDocument>("user_reports");
    }

    [Fact]
    public async Task CreateAsync_PersistsReport_AndReturnsId()
    {
        var report = new UserReportDocument
        {
            FromPersonId = TestFixtures.PersonId,
            TargetPersonId = TestFixtures.OtherPersonId,
            Reason = "spam",
            Text = "test report"
        };

        var reportId = await _repository.CreateAsync(report);

        Assert.Equal(report.ReportId, reportId);
        var stored = await _collection.Find(x => x.ReportId == reportId).FirstOrDefaultAsync();
        Assert.NotNull(stored);
        Assert.Equal(UserReportStatus.Open, stored!.Status);
    }

    [Fact]
    public async Task CreateAsync_StoresOptionalChatAndMessageIds()
    {
        var report = new UserReportDocument
        {
            FromPersonId = TestFixtures.PersonId,
            TargetPersonId = TestFixtures.OtherPersonId,
            ChatId = TestFixtures.ChatId,
            MessageId = TestFixtures.MessageId,
            Reason = "abuse"
        };

        await _repository.CreateAsync(report);

        var stored = await _collection.Find(x => x.ReportId == report.ReportId).FirstOrDefaultAsync();
        Assert.Equal(TestFixtures.ChatId, stored!.ChatId);
        Assert.Equal(TestFixtures.MessageId, stored.MessageId);
    }

    [Fact]
    public async Task CreateAsync_GeneratesUniqueReportIds()
    {
        var report1 = CreateReport();
        var report2 = CreateReport();

        await _repository.CreateAsync(report1);
        await _repository.CreateAsync(report2);

        Assert.NotEqual(report1.ReportId, report2.ReportId);
    }

    private static UserReportDocument CreateReport() => new()
    {
        FromPersonId = TestFixtures.PersonId,
        TargetPersonId = TestFixtures.OtherPersonId,
        Reason = "spam"
    };
}
