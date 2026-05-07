using ChatFlow.Enums;
using ChatFlow.Models.Mongo;
using MongoDB.Driver;

namespace Admin.Services;

public class AdminSupportReadService(IMongoClient client)
{
    private readonly IMongoCollection<SupportTicketDocument> _tickets =
        client.GetDatabase("SupportData").GetCollection<SupportTicketDocument>("support_tickets");

    private readonly IMongoCollection<UserReportDocument> _reports =
        client.GetDatabase("SupportData").GetCollection<UserReportDocument>("user_reports");

    public async Task<(IReadOnlyList<SupportTicketDocument> Items, long Total)> ListTicketsAsync(
        int limit,
        int offset,
        SupportTicketStatus? status,
        CancellationToken cancellationToken = default)
    {
        limit = Math.Clamp(limit, 1, 200);
        offset = Math.Max(0, offset);

        var filter = Builders<SupportTicketDocument>.Filter.Empty;
        if (status.HasValue)
            filter &= Builders<SupportTicketDocument>.Filter.Eq(t => t.Status, status.Value);

        var total = await _tickets.CountDocumentsAsync(filter, cancellationToken: cancellationToken);
        var items = await _tickets.Find(filter)
            .SortByDescending(t => t.CreatedAt)
            .Skip(offset)
            .Limit(limit)
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    public async Task<bool> PatchTicketStatusAsync(
        string ticketId,
        SupportTicketStatus status,
        int? assignedAdminId,
        CancellationToken cancellationToken = default)
    {
        if (!MongoDB.Bson.ObjectId.TryParse(ticketId, out _))
            return false;

        var update = Builders<SupportTicketDocument>.Update
            .Set(t => t.Status, status)
            .Set(t => t.LastReplyAt, DateTime.UtcNow);

        if (assignedAdminId.HasValue)
            update = update.Set(t => t.AssignedAdminId, assignedAdminId);

        var res = await _tickets.UpdateOneAsync(
            Builders<SupportTicketDocument>.Filter.Eq(t => t.TicketId, ticketId),
            update,
            cancellationToken: cancellationToken);

        return res.MatchedCount > 0;
    }

    public async Task<(IReadOnlyList<UserReportDocument> Items, long Total)> ListReportsAsync(
        int limit,
        int offset,
        UserReportStatus? status,
        CancellationToken cancellationToken = default)
    {
        limit = Math.Clamp(limit, 1, 200);
        offset = Math.Max(0, offset);

        var filter = Builders<UserReportDocument>.Filter.Empty;
        if (status.HasValue)
            filter &= Builders<UserReportDocument>.Filter.Eq(r => r.Status, status.Value);

        var total = await _reports.CountDocumentsAsync(filter, cancellationToken: cancellationToken);
        var items = await _reports.Find(filter)
            .SortByDescending(r => r.CreatedAt)
            .Skip(offset)
            .Limit(limit)
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    public async Task<bool> PatchReportStatusAsync(
        string reportId,
        UserReportStatus status,
        string? resolution,
        CancellationToken cancellationToken = default)
    {
        if (!MongoDB.Bson.ObjectId.TryParse(reportId, out _))
            return false;

        var update = Builders<UserReportDocument>.Update
            .Set(r => r.Status, status);

        if (resolution is not null)
            update = update.Set(r => r.Resolution, resolution);

        var res = await _reports.UpdateOneAsync(
            Builders<UserReportDocument>.Filter.Eq(r => r.ReportId, reportId),
            update,
            cancellationToken: cancellationToken);

        return res.MatchedCount > 0;
    }
}
