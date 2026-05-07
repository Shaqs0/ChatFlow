using ChatFlow;
using ChatFlow.Enums;
using ChatFlow.Models.DB;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Admin.Services;

public static class SuperAdminBootstrapper
{
    /// <summary>
    /// Создаёт супер-админа из ENV/конфига, если в БД ещё нет роли SuperAdmin.
    /// Пароль — только готовый ASP.NET Identity hash (<see cref="ADMIN_SUPER_PASSWORD_HASH"/>).
    /// </summary>
    public static async Task RunAsync(WebApplication app, CancellationToken cancellationToken = default)
    {
        using var scope = app.Services.CreateScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("SuperAdminBootstrapper");
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationContext>();

        var exists = await db.AdminUsers.AsNoTracking().AnyAsync(a => a.Role == AdminRole.SuperAdmin, cancellationToken);
        if (exists)
            return;

        var email = config["ADMIN_SUPER_EMAIL"] ?? Environment.GetEnvironmentVariable("ADMIN_SUPER_EMAIL");
        var hash = config["ADMIN_SUPER_PASSWORD_HASH"] ?? Environment.GetEnvironmentVariable("ADMIN_SUPER_PASSWORD_HASH");

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(hash))
        {
            logger.LogWarning(
                "Супер-админ не создан: задайте ADMIN_SUPER_EMAIL и ADMIN_SUPER_PASSWORD_HASH (готовый Identity-хеш).");
            return;
        }

        email = email.Trim().ToLowerInvariant();

        await db.AdminUsers.AddAsync(new AdminUser
        {
            Email = email,
            PasswordHash = hash,
            Role = AdminRole.SuperAdmin,
            CreatedAt = DateTime.UtcNow,
            IsDisabled = false
        }, cancellationToken);

        await db.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Создан начальный супер-админ {Email} из конфигурации/ENV.", email);
    }
}
