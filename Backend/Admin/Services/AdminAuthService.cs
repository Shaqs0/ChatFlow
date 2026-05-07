using System.Security.Claims;
using ChatFlow;
using ChatFlow.Enums;
using ChatFlow.Models.DB;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Admin.Services;

public class AdminAuthService(
    ApplicationContext db,
    AdminJwtTokenIssuer tokens,
    ILogger<AdminAuthService> logger)
{
    private readonly PasswordHasher<AdminUser> _hasher = new();

    public async Task<(bool ok, string? token, string? error)> LoginAsync(
        string email,
        string password,
        CancellationToken cancellationToken = default)
    {
        email = email.Trim().ToLowerInvariant();
        var admin = await db.AdminUsers.FirstOrDefaultAsync(a => a.Email == email, cancellationToken);
        if (admin is null || admin.IsDisabled)
            return (false, null, "invalid_credentials");

        var vr = _hasher.VerifyHashedPassword(admin, admin.PasswordHash, password);
        if (vr != PasswordVerificationResult.Success && vr != PasswordVerificationResult.SuccessRehashNeeded)
            return (false, null, "invalid_credentials");

        if (vr == PasswordVerificationResult.SuccessRehashNeeded)
        {
            admin.PasswordHash = _hasher.HashPassword(admin, password);
            logger.LogInformation("Rehashed password for admin {Email}", admin.Email);
        }

        admin.LastLoginAt = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        var jwt = tokens.CreateAccessToken(admin);
        return (true, jwt, null);
    }

    public async Task<(bool ok, AdminUser? admin, string? error)> CreateAdminAsync(
        int actorAdminId,
        string email,
        string password,
        AdminRole role,
        CancellationToken cancellationToken = default)
    {
        var actor = await db.AdminUsers.AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == actorAdminId, cancellationToken);
        if (actor is null || actor.Role != AdminRole.SuperAdmin)
            return (false, null, "forbidden");

        email = email.Trim().ToLowerInvariant();
        if (await db.AdminUsers.AnyAsync(a => a.Email == email, cancellationToken))
            return (false, null, "email_taken");

        var entity = new AdminUser
        {
            Email = email,
            PasswordHash = "",
            Role = role,
            CreatedAt = DateTime.UtcNow,
            IsDisabled = false
        };
        entity.PasswordHash = _hasher.HashPassword(entity, password);
        db.AdminUsers.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return (true, entity, null);
    }

    public async Task<AdminUser?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await db.AdminUsers.AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id, cancellationToken);
    }

    public static int GetAdminIdFromClaims(ClaimsPrincipal user)
    {
        var s = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(s) || !int.TryParse(s, out var id))
            throw new InvalidOperationException("Invalid admin context.");
        return id;
    }
}
