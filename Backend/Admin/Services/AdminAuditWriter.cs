using ChatFlow;
using ChatFlow.Models.DB;
using Microsoft.EntityFrameworkCore;

namespace Admin.Services;

public class AdminAuditWriter(ApplicationContext db)
{
    public async Task LogAsync(
        int adminUserId,
        string action,
        string? targetType,
        string? targetId,
        string? details,
        string? ipAddress,
        CancellationToken cancellationToken = default)
    {
        db.AdminAuditLogs.Add(new AdminAuditLog
        {
            AdminUserId = adminUserId,
            Action = action,
            TargetType = targetType,
            TargetId = targetId,
            Details = details,
            IpAddress = ipAddress,
            CreatedAt = DateTime.UtcNow
        });
        await db.SaveChangesAsync(cancellationToken);
    }
}
