using ChatFlow.Models.Mongo;

namespace ChatFlow.Repository.Interfaces;

public interface IUserReportRepository
{
    Task<string> CreateAsync(UserReportDocument report, CancellationToken cancellationToken = default);
}
