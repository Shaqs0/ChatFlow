using ChatFlow.Models.Mongo;

namespace ChatFlow.Repository.Interfaces;

public interface ISupportTicketRepository
{
    Task<string> CreateAsync(SupportTicketDocument ticket, CancellationToken cancellationToken = default);
}
