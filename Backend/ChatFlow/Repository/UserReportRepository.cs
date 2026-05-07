using ChatFlow.Models.Mongo;
using ChatFlow.Repository.Interfaces;
using MongoDB.Driver;

namespace ChatFlow.Repository;

public class UserReportRepository : IUserReportRepository
{
    private readonly IMongoCollection<UserReportDocument> _collection;

    public UserReportRepository(IMongoClient client)
    {
        var db = client.GetDatabase("SupportData");
        _collection = db.GetCollection<UserReportDocument>("user_reports");
    }

    public async Task<string> CreateAsync(UserReportDocument report, CancellationToken cancellationToken = default)
    {
        await _collection.InsertOneAsync(report, cancellationToken: cancellationToken);
        return report.ReportId;
    }
}
