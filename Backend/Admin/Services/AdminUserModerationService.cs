using System.Security.Cryptography;
using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Repository.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Admin.Services;

public class AdminUserModerationService(
    IAuthRepository auth,
    AdminAuditWriter audit,
    ILogger<AdminUserModerationService> logger)
{
    private readonly PasswordHasher<Persons> _personHasher = new();

    public async Task<bool> BanAsync(int adminId, string personId, string? ip, CancellationToken cancellationToken = default)
    {
        var person = await auth.GetUserByIdAsync(personId);
        if (person is null)
            return false;

        var sessionIds = await auth.GetSessionsAsync(personId, false)
            .Select(s => s.SessionId)
            .ToListAsync(cancellationToken);

        await auth.AddSessionsToBanAsync(sessionIds, personId);
        await auth.RevokeAllSessionsAsync(personId);
        var ok = await auth.SetAccountStateAsync(personId, AccountState.Blocked);
        if (ok)
            await auth.ClearUserCacheAsync(personId);

        await audit.LogAsync(adminId, "user.ban", "person", personId, null, ip, cancellationToken);
        logger.LogInformation("Admin {AdminId} banned person {PersonId}", adminId, personId);
        return ok;
    }

    public async Task<bool> UnbanAsync(int adminId, string personId, string? ip, CancellationToken cancellationToken = default)
    {
        var ok = await auth.SetAccountStateAsync(personId, AccountState.Active);
        if (ok)
            await auth.ClearUserCacheAsync(personId);

        await audit.LogAsync(adminId, "user.unban", "person", personId, null, ip, cancellationToken);
        logger.LogInformation("Admin {AdminId} unbanned person {PersonId}", adminId, personId);
        return ok;
    }

    /// <summary>
    /// Сброс пароля: хеш + инкремент PasswordVersion (репозиторий), отзыв всех сессий и бан-лист сессий.
    /// </summary>
    public async Task<string?> ResetPasswordAsync(
        int adminId,
        string personId,
        string? newPasswordPlain,
        string? ip,
        CancellationToken cancellationToken = default)
    {
        var person = await auth.GetUserByIdAsync(personId);
        if (person is null)
            return null;

        var password = string.IsNullOrWhiteSpace(newPasswordPlain)
            ? GenerateTemporaryPassword()
            : newPasswordPlain!;

        var hash = _personHasher.HashPassword(person, password);
        var updated = await auth.UpdatePasswordAsync(personId, hash);
        if (!updated)
            return null;

        var sessionIds = await auth.GetSessionsAsync(personId, false)
            .Select(s => s.SessionId)
            .ToListAsync(cancellationToken);
        await auth.AddSessionsToBanAsync(sessionIds, personId);
        await auth.RevokeAllSessionsAsync(personId);
        await auth.ClearUserCacheAsync(personId);

        await audit.LogAsync(adminId, "user.reset_password", "person", personId, "sessions_revoked", ip, cancellationToken);
        logger.LogInformation("Admin {AdminId} reset password for {PersonId}", adminId, personId);
        return password;
    }

    private static string GenerateTemporaryPassword()
    {
        Span<byte> bytes = stackalloc byte[16];
        RandomNumberGenerator.Fill(bytes);
        return Convert.ToHexString(bytes);
    }
}
