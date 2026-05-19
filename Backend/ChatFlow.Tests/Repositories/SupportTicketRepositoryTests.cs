using ChatFlow.Enums;
using ChatFlow.Models.Mongo;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using MongoDB.Driver;

namespace ChatFlow.Tests.Repositories;

[Collection("MongoIntegration")]
public class SupportTicketRepositoryTests
{
    private readonly SupportTicketRepository _repository;
    private readonly IMongoCollection<SupportTicketDocument> _collection;

    public SupportTicketRepositoryTests(MongoRepositoryFixture mongo)
    {
        _repository = new SupportTicketRepository(mongo.Client);
        _collection = mongo.Client.GetDatabase("SupportData").GetCollection<SupportTicketDocument>("support_tickets");
    }

    [Fact]
    public async Task CreateAsync_PersistsTicket_AndReturnsId()
    {
        var ticket = CreateTicket();

        var ticketId = await _repository.CreateAsync(ticket);

        Assert.Equal(ticket.TicketId, ticketId);
        var stored = await _collection.Find(x => x.TicketId == ticketId).FirstOrDefaultAsync();
        Assert.NotNull(stored);
        Assert.Equal(SupportTicketStatus.Open, stored!.Status);
    }

    [Fact]
    public async Task CreateAsync_StoresSubjectAndText()
    {
        var ticket = CreateTicket();
        ticket.Subject = "Login issue";
        ticket.Text = "Cannot sign in";

        await _repository.CreateAsync(ticket);

        var stored = await _collection.Find(x => x.TicketId == ticket.TicketId).FirstOrDefaultAsync();
        Assert.Equal("Login issue", stored!.Subject);
        Assert.Equal("Cannot sign in", stored.Text);
    }

    [Fact]
    public async Task CreateAsync_GeneratesUniqueTicketIds()
    {
        var ticket1 = CreateTicket();
        var ticket2 = CreateTicket();

        await _repository.CreateAsync(ticket1);
        await _repository.CreateAsync(ticket2);

        Assert.NotEqual(ticket1.TicketId, ticket2.TicketId);
    }

    private static SupportTicketDocument CreateTicket() => new()
    {
        FromPersonId = TestFixtures.PersonId,
        Kind = SupportTicketKind.Help,
        Subject = "Bug",
        Text = "Something broke"
    };
}
