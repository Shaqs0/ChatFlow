using System.Security.Claims;
using Admin.Contracts;
using Admin.Middleware;
using Admin.Services;
using ChatFlow.Enums;
using ChatFlow.Models.Mongo;

namespace Admin.Endpoints;

public static class AdminEndpoints
{
    public static void MapAdminApi(this WebApplication app)
    {
        var login = app.MapGroup("/admin/v1/auth")
            .WithTags("Auth");

        login.MapPost("/login", LoginHandler)
            .WithName("AdminLogin")
            .WithSummary("Вход администратора")
            .WithDescription(
                """
                Выдаёт JWT для всех защищённых методов `/admin/v1/*`.

                **Как использовать на фронте:**
                1. `POST` с JSON `{ "email", "password" }`.
                2. Сохранить `accessToken` из ответа.
                3. Для остальных запросов: заголовок `Authorization: Bearer {accessToken}`.

                Лимит: 20 запросов в минуту с одного IP.
                """)
            .Accepts<LoginRequest>("application/json")
            .Produces<AccessTokenResponse>(StatusCodes.Status200OK)
            .Produces<ApiErrorResponse>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status429TooManyRequests)
            .AllowAnonymous()
            .RequireRateLimiting("admin_login");

        var api = app.MapGroup("/admin/v1")
            .WithTags("Admin API")
            .RequireAuthorization()
            .AddEndpointFilter<AdminActiveEndpointFilter>();

        api.MapGet("/auth/me", MeHandler)
            .WithName("AdminGetMe")
            .WithSummary("Текущий администратор")
            .WithDescription("Возвращает профиль администратора по JWT из заголовка Authorization.")
            .Produces<AdminProfileResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);

        api.MapPost("/auth/admins", CreateAdminHandler)
            .WithName("AdminCreateAdmin")
            .WithSummary("Создать администратора")
            .WithDescription(
                """
                Доступно только роли **SuperAdmin**.

                Ошибки тела `error`:
                - `email_and_password_required` — пустой email или пароль.
                - `email_taken` — email уже занят (409).
                """)
            .Accepts<CreateAdminRequest>("application/json")
            .Produces<CreatedAdminResponse>(StatusCodes.Status200OK)
            .Produces<ApiErrorResponse>(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces<ApiErrorResponse>(StatusCodes.Status409Conflict)
            .RequireAuthorization("SuperAdmin");

        api.MapGet("/users", ListUsersHandler)
            .WithName("AdminListUsers")
            .WithSummary("Список пользователей мессенджера")
            .WithDescription(
                """
                Пагинированный список пользователей (таблица Persons).

                **query** — поиск по телефону, personId, имени, фамилии, тегу (подстрока, без учёта регистра).
                **limit** — 1…200, по умолчанию 50.
                **offset** — смещение, по умолчанию 0.
                """)
            .Produces<PagedResponse<AdminUserListItemResponse>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden);

        api.MapGet("/users/{personId}", GetUserHandler)
            .WithName("AdminGetUser")
            .WithSummary("Карточка пользователя")
            .WithDescription("Детальная информация по `personId` (идентификатор пользователя в ChatFlow).")
            .Produces<AdminUserDetailResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);

        api.MapPost("/users/{personId}/ban", BanUserHandler)
            .WithName("AdminBanUser")
            .WithSummary("Заблокировать пользователя")
            .WithDescription("Меняет состояние аккаунта на заблокированный. Пишет запись в аудит.")
            .Produces<OkResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);

        api.MapPost("/users/{personId}/unban", UnbanUserHandler)
            .WithName("AdminUnbanUser")
            .WithSummary("Разблокировать пользователя")
            .WithDescription("Снимает блокировку с аккаунта. Пишет запись в аудит.")
            .Produces<OkResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);

        api.MapPost("/users/{personId}/reset-password", ResetPasswordHandler)
            .WithName("AdminResetUserPassword")
            .WithSummary("Сбросить пароль пользователя")
            .WithDescription(
                """
                Если `newPassword` не передан или пустой — сервер генерирует временный пароль.
                В ответе поле `temporaryPassword` нужно показать оператору/передать пользователю.
                """)
            .Accepts<ResetPasswordRequest>("application/json")
            .Produces<ResetPasswordResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);

        api.MapGet("/chats", ListChatsHandler)
            .WithName("AdminListChats")
            .WithSummary("Список чатов")
            .WithDescription(
                """
                Чаты из MongoDB с фильтрами.

                **type** — один из: User, Private, Favorites, SecretPrivate, Group, SecretGroup (регистр не важен).
                **from** / **to** — фильтр по дате создания (UTC).
                **participantPersonId** — только чаты, где есть этот участник.
                """)
            .Produces<PagedResponse<AdminChatListItemResponse>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden);

        api.MapGet("/support/tickets", ListTicketsHandler)
            .WithName("AdminListSupportTickets")
            .WithSummary("Тикеты поддержки")
            .WithDescription(
                """
                Список обращений в поддержку (MongoDB `SupportData.support_tickets`).

                **status** — Open, InProgress, Closed.
                """)
            .Produces<PagedResponse<SupportTicketDocument>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden);

        api.MapPatch("/support/tickets/{ticketId}/status", PatchTicketHandler)
            .WithName("AdminPatchSupportTicket")
            .WithSummary("Изменить статус тикета")
            .WithDescription(
                """
                **ticketId** — MongoDB ObjectId строкой.
                **assignedAdminId** — опционально, id администратора из AdminUsers.
                """)
            .Accepts<PatchTicketRequest>("application/json")
            .Produces<OkResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);

        api.MapGet("/reports", ListReportsHandler)
            .WithName("AdminListUserReports")
            .WithSummary("Жалобы на пользователей")
            .WithDescription(
                """
                Список жалоб (MongoDB `SupportData.user_reports`).

                **status** — Open, InProgress, Closed.
                """)
            .Produces<PagedResponse<UserReportDocument>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden);

        api.MapPatch("/reports/{reportId}/status", PatchReportHandler)
            .WithName("AdminPatchUserReport")
            .WithSummary("Изменить статус жалобы")
            .WithDescription(
                """
                **reportId** — MongoDB ObjectId строкой.
                **resolution** — текст решения (опционально), сохраняется в документе жалобы.
                """)
            .Accepts<PatchReportRequest>("application/json")
            .Produces<OkResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound);
    }

    private static async Task<IResult> LoginHandler(
        LoginRequest body,
        AdminAuthService auth,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(body.Email) || string.IsNullOrWhiteSpace(body.Password))
            return Results.BadRequest(new ApiErrorResponse("email_and_password_required"));
        var (ok, token, _) = await auth.LoginAsync(body.Email, body.Password, ct);
        if (!ok)
            return Results.Unauthorized();
        return Results.Ok(new AccessTokenResponse(token!, "Bearer"));
    }

    private static async Task<IResult> MeHandler(
        ClaimsPrincipal user,
        AdminAuthService auth,
        CancellationToken ct)
    {
        var id = AdminAuthService.GetAdminIdFromClaims(user);
        var admin = await auth.GetByIdAsync(id, ct);
        return admin is null
            ? Results.NotFound()
            : Results.Ok(new AdminProfileResponse(
                admin.Id,
                admin.Email,
                admin.Role.ToString(),
                admin.CreatedAt,
                admin.LastLoginAt,
                admin.IsDisabled));
    }

    private static async Task<IResult> CreateAdminHandler(
        ClaimsPrincipal user,
        CreateAdminRequest body,
        AdminAuthService auth,
        AdminAuditWriter audit,
        HttpContext http,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(body.Email) || string.IsNullOrWhiteSpace(body.Password))
            return Results.BadRequest(new ApiErrorResponse("email_and_password_required"));

        var actorId = AdminAuthService.GetAdminIdFromClaims(user);
        var (ok, admin, err) = await auth.CreateAdminAsync(actorId, body.Email, body.Password, body.Role, ct);
        if (!ok)
            return err == "forbidden"
                ? Results.Forbid()
                : Results.Conflict(new ApiErrorResponse(err!));

        await audit.LogAsync(actorId, "admin.create", "admin", admin!.Id.ToString(), admin.Email,
            http.Connection.RemoteIpAddress?.ToString(), ct);
        return Results.Ok(new CreatedAdminResponse(admin.Id, admin.Email, admin.Role.ToString()));
    }

    private static async Task<IResult> ListUsersHandler(
        AdminUserDirectoryService svc,
        int limit = 50,
        int offset = 0,
        string? query = null,
        CancellationToken ct = default)
    {
        var (items, total) = await svc.ListUsersAsync(limit, offset, query, ct);
        var mapped = items.Select(i => new AdminUserListItemResponse(
            i.PersonId, i.NumberPhone, i.Name, i.Surname, i.Tag,
            i.AccountState, i.IsOnline, i.LastSeenAt)).ToList();
        return Results.Ok(new PagedResponse<AdminUserListItemResponse>(total, limit, offset, mapped));
    }

    private static async Task<IResult> GetUserHandler(
        string personId,
        AdminUserDirectoryService svc,
        CancellationToken ct)
    {
        var u = await svc.GetUserDetailAsync(personId, ct);
        if (u is null)
            return Results.NotFound();

        return Results.Ok(new AdminUserDetailResponse(
            u.PersonId,
            u.NumberPhone,
            u.Email,
            u.AccountState,
            u.RegistrationTime,
            u.RegistrationIp,
            u.Name,
            u.Surname,
            u.Tag,
            u.Description,
            u.IsOnline,
            u.LastSeenAt,
            u.Images.Select(img => new AdminImageResponse(img.ImageId, img.IsPrimary, img.Created)).ToList(),
            u.Privacy));
    }

    private static async Task<IResult> BanUserHandler(
        ClaimsPrincipal user,
        string personId,
        AdminUserModerationService mod,
        HttpContext http,
        CancellationToken ct)
    {
        var id = AdminAuthService.GetAdminIdFromClaims(user);
        var ok = await mod.BanAsync(id, personId, http.Connection.RemoteIpAddress?.ToString(), ct);
        return ok ? Results.Ok(new OkResponse(true)) : Results.NotFound();
    }

    private static async Task<IResult> UnbanUserHandler(
        ClaimsPrincipal user,
        string personId,
        AdminUserModerationService mod,
        HttpContext http,
        CancellationToken ct)
    {
        var id = AdminAuthService.GetAdminIdFromClaims(user);
        var ok = await mod.UnbanAsync(id, personId, http.Connection.RemoteIpAddress?.ToString(), ct);
        return ok ? Results.Ok(new OkResponse(true)) : Results.NotFound();
    }

    private static async Task<IResult> ResetPasswordHandler(
        ClaimsPrincipal user,
        string personId,
        ResetPasswordRequest body,
        AdminUserModerationService mod,
        HttpContext http,
        CancellationToken ct)
    {
        var id = AdminAuthService.GetAdminIdFromClaims(user);
        var pwd = await mod.ResetPasswordAsync(id, personId, body.NewPassword,
            http.Connection.RemoteIpAddress?.ToString(), ct);
        return pwd is null
            ? Results.NotFound()
            : Results.Ok(new ResetPasswordResponse(pwd));
    }

    private static async Task<IResult> ListChatsHandler(
        AdminChatReadService chats,
        int limit = 50,
        int offset = 0,
        string? type = null,
        DateTime? from = null,
        DateTime? to = null,
        string? participantPersonId = null,
        CancellationToken ct = default)
    {
        ChatType? chatType = null;
        if (!string.IsNullOrWhiteSpace(type) && Enum.TryParse<ChatType>(type, true, out var parsed))
            chatType = parsed;

        var (items, total) = await chats.ListChatsAsync(limit, offset, chatType, from, to, participantPersonId, ct);
        var mapped = items.Select(c => new AdminChatListItemResponse(
            c.ChatId,
            c.Type.ToString(),
            c.CreatedAt,
            c.Title,
            c.Persons.Select(p => p.PersonId).ToList())).ToList();
        return Results.Ok(new PagedResponse<AdminChatListItemResponse>(total, limit, offset, mapped));
    }

    private static async Task<IResult> ListTicketsHandler(
        AdminSupportReadService svc,
        int limit = 50,
        int offset = 0,
        string? status = null,
        CancellationToken ct = default)
    {
        SupportTicketStatus? st = null;
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<SupportTicketStatus>(status, true, out var ps))
            st = ps;
        var (items, total) = await svc.ListTicketsAsync(limit, offset, st, ct);
        return Results.Ok(new PagedResponse<SupportTicketDocument>(total, limit, offset, items.ToList()));
    }

    private static async Task<IResult> PatchTicketHandler(
        string ticketId,
        PatchTicketRequest body,
        AdminSupportReadService svc,
        ClaimsPrincipal user,
        AdminAuditWriter audit,
        HttpContext http,
        CancellationToken ct)
    {
        var ok = await svc.PatchTicketStatusAsync(ticketId, body.Status, body.AssignedAdminId, ct);
        if (!ok)
            return Results.NotFound();
        var aid = AdminAuthService.GetAdminIdFromClaims(user);
        await audit.LogAsync(aid, "support.ticket.status", "ticket", ticketId, body.Status.ToString(),
            http.Connection.RemoteIpAddress?.ToString(), ct);
        return Results.Ok(new OkResponse(true));
    }

    private static async Task<IResult> ListReportsHandler(
        AdminSupportReadService svc,
        int limit = 50,
        int offset = 0,
        string? status = null,
        CancellationToken ct = default)
    {
        UserReportStatus? st = null;
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<UserReportStatus>(status, true, out var rs))
            st = rs;
        var (items, total) = await svc.ListReportsAsync(limit, offset, st, ct);
        return Results.Ok(new PagedResponse<UserReportDocument>(total, limit, offset, items.ToList()));
    }

    private static async Task<IResult> PatchReportHandler(
        string reportId,
        PatchReportRequest body,
        AdminSupportReadService svc,
        ClaimsPrincipal user,
        AdminAuditWriter audit,
        HttpContext http,
        CancellationToken ct)
    {
        var ok = await svc.PatchReportStatusAsync(reportId, body.Status, body.Resolution, ct);
        if (!ok)
            return Results.NotFound();
        var aid = AdminAuthService.GetAdminIdFromClaims(user);
        await audit.LogAsync(aid, "report.status", "report", reportId, body.Status.ToString(),
            http.Connection.RemoteIpAddress?.ToString(), ct);
        return Results.Ok(new OkResponse(true));
    }
}
