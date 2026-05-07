using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using MongoDB.Driver;

namespace Admin.Services;

public class AdminChatReadService(IMongoClient client)
{
    private readonly IMongoCollection<ChatDocument> _chats =
        client.GetDatabase("ChatData").GetCollection<ChatDocument>("chats");

    public async Task<(IReadOnlyList<ChatDocument> Items, long Total)> ListChatsAsync(
        int limit,
        int offset,
        ChatType? type,
        DateTime? from,
        DateTime? to,
        string? participantPersonId,
        CancellationToken cancellationToken = default)
    {
        limit = Math.Clamp(limit, 1, 200);
        offset = Math.Max(0, offset);

        var filter = Builders<ChatDocument>.Filter.Empty;
        if (type.HasValue)
            filter &= Builders<ChatDocument>.Filter.Eq(c => c.Type, type.Value);
        if (from.HasValue)
            filter &= Builders<ChatDocument>.Filter.Gte(c => c.CreatedAt, from.Value);
        if (to.HasValue)
            filter &= Builders<ChatDocument>.Filter.Lte(c => c.CreatedAt, to.Value);
        if (!string.IsNullOrWhiteSpace(participantPersonId))
        {
            var pid = participantPersonId.Trim();
            filter &= Builders<ChatDocument>.Filter.ElemMatch(
                c => c.Persons,
                u => u.PersonId == pid);
        }

        var total = await _chats.CountDocumentsAsync(filter, cancellationToken: cancellationToken);
        var items = await _chats.Find(filter)
            .SortByDescending(c => c.CreatedAt)
            .Skip(offset)
            .Limit(limit)
            .ToListAsync(cancellationToken);

        return (items, total);
    }
}
