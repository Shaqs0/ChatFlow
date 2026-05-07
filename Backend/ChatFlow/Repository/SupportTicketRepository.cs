using ChatFlow.Models.Mongo;
using ChatFlow.Repository.Interfaces;
using MongoDB.Driver;

namespace ChatFlow.Repository;

public class SupportTicketRepository : ISupportTicketRepository
{
    private readonly IMongoCollection<SupportTicketDocument> _collection;

    public SupportTicketRepository(IMongoClient client)
    {
        var db = client.GetDatabase("SupportData");
        _collection = db.GetCollection<SupportTicketDocument>("support_tickets");
    }

    public async Task<string> CreateAsync(SupportTicketDocument ticket, CancellationToken cancellationToken = default)
    {
        await _collection.InsertOneAsync(ticket, cancellationToken: cancellationToken);
        return ticket.TicketId;
    }
}
