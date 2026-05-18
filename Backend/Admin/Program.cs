using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;
using Admin.Configuration;
using Admin.Middleware;
using Admin.Services;
using ChatFlow;
using ChatFlow.Configuration;
using ChatFlow.Middleware;
using ChatFlow.Enums;
using ChatFlow.Repository;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Service;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using MongoDB.Driver;
using StackExchange.Redis;
using ServerVersion = Microsoft.EntityFrameworkCore.ServerVersion;

var builder = WebApplication.CreateBuilder(args);

if (!builder.Environment.IsDevelopment())
    await builder.Configuration.AddVaultSecrets();
else
{
    builder.Configuration
        .AddJsonFile("appsettings.json", optional: true, reloadOnChange: true)
        .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.json", optional: true, reloadOnChange: true)
        .AddEnvironmentVariables();
    Console.WriteLine("Использование локальных конфигураций");
}

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
});

builder.Services.Configure<AdminJwtOptions>(builder.Configuration.GetSection(AdminJwtOptions.SectionName));
var adminJwt = builder.Configuration.GetSection(AdminJwtOptions.SectionName).Get<AdminJwtOptions>()
               ?? new AdminJwtOptions();
if (string.IsNullOrWhiteSpace(adminJwt.SigningKey) || adminJwt.SigningKey.Length < 32)
    throw new InvalidOperationException("AdminJwt:SigningKey must be at least 32 characters.");

var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(adminJwt.SigningKey));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = adminJwt.Issuer,
            ValidAudience = adminJwt.Audience,
            IssuerSigningKey = signingKey,
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("SuperAdmin", p => p.RequireRole(nameof(AdminRole.SuperAdmin)));
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "ChatFlow Admin API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Admin JWT: Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("admin_login", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

// Shared infrastructure with ChatFlow
var mongoConnection = builder.Configuration["MongoDb"]
                      ?? throw new InvalidOperationException("MongoDb connection string is missing.");
builder.Services.AddSingleton<IMongoClient>(new MongoClient(mongoConnection));

var redisDefault = builder.Configuration["RedisDefault"]
                   ?? throw new InvalidOperationException("Default Redis connection is missing.");
var redisOptions = ConfigurationOptions.Parse(redisDefault);
redisOptions.AbortOnConnectFail = false;
builder.Services.AddSingleton<IConnectionMultiplexer>(ConnectionMultiplexer.Connect(redisOptions));

builder.Services.AddSingleton<IRedisCacheService, RedisCacheService>();

var mysql = builder.Configuration["MySql"]
            ?? throw new InvalidOperationException("MySql connection string is missing.");
builder.Services.AddDbContext<ApplicationContext>(options => options.UseMySql(
    mysql,
    ServerVersion.AutoDetect(mysql),
    mySqlOptions => mySqlOptions.EnableRetryOnFailure(
        maxRetryCount: 5,
        maxRetryDelay: TimeSpan.FromSeconds(10),
        errorNumbersToAdd: null)));

builder.Services.AddScoped<IAuthRepository, AuthRepository>();
builder.Services.AddScoped<IOtherPersonDataRepository, OtherPersonDataRepository>();
builder.Services.AddSingleton<AdminJwtTokenIssuer>();
builder.Services.AddScoped<AdminAuthService>();
builder.Services.AddScoped<AdminAuditWriter>();
builder.Services.AddScoped<AdminUserDirectoryService>();
builder.Services.AddScoped<AdminUserModerationService>();
builder.Services.AddScoped<AdminSupportReadService>();
builder.Services.AddScoped<AdminChatReadService>();

var app = builder.Build();

app.UseForwardedHeaders();

await SuperAdminBootstrapper.RunAsync(app);

app.UseSwaggerBasicAuth(
    username: builder.Configuration["Swagger:UserName"]!,
    password: builder.Configuration["Swagger:Password"]!
);
app.UseSwagger();
app.UseSwaggerUI(o =>
{
    o.SwaggerEndpoint("/swagger/v1/swagger.json", "Admin v1");
    o.RoutePrefix = "swagger";
});

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

var login = app.MapGroup("/admin/v1/auth");
login.MapPost("/login", async (LoginRequest body, AdminAuthService auth, CancellationToken ct) =>
    {
        if (string.IsNullOrWhiteSpace(body.Email) || string.IsNullOrWhiteSpace(body.Password))
            return Results.BadRequest(new { error = "email_and_password_required" });
        var (ok, token, err) = await auth.LoginAsync(body.Email, body.Password, ct);
        if (!ok)
            return Results.Unauthorized();
        return Results.Ok(new { access_token = token, token_type = "Bearer" });
    })
    .AllowAnonymous()
    .RequireRateLimiting("admin_login");

var api = app.MapGroup("/admin/v1")
    .RequireAuthorization()
    .AddEndpointFilter<AdminActiveEndpointFilter>();

api.MapGet("/auth/me", async (ClaimsPrincipal user, AdminAuthService auth, CancellationToken ct) =>
{
    var id = AdminAuthService.GetAdminIdFromClaims(user);
    var admin = await auth.GetByIdAsync(id, ct);
    return admin is null ? Results.NotFound() : Results.Ok(new
    {
        admin.Id,
        admin.Email,
        role = admin.Role.ToString(),
        admin.CreatedAt,
        admin.LastLoginAt,
        admin.IsDisabled
    });
});

api.MapPost("/auth/admins", async (
        ClaimsPrincipal user,
        CreateAdminRequest body,
        AdminAuthService auth,
        AdminAuditWriter audit,
        HttpContext http,
        CancellationToken ct) =>
    {
        if (string.IsNullOrWhiteSpace(body.Email) || string.IsNullOrWhiteSpace(body.Password))
            return Results.BadRequest(new { error = "email_and_password_required" });

        var actorId = AdminAuthService.GetAdminIdFromClaims(user);
        var (ok, admin, err) = await auth.CreateAdminAsync(actorId, body.Email, body.Password, body.Role, ct);
        if (!ok)
            return err == "forbidden" ? Results.Forbid() : Results.Conflict(new { error = err });

        await audit.LogAsync(actorId, "admin.create", "admin", admin!.Id.ToString(), admin.Email,
            http.Connection.RemoteIpAddress?.ToString(), ct);
        return Results.Ok(new { admin.Id, admin.Email, role = admin.Role.ToString() });
    })
    .RequireAuthorization("SuperAdmin");

api.MapGet("/users", async (
    HttpContext _,
    AdminUserDirectoryService svc,
    int limit = 50,
    int offset = 0,
    string? query = null,
    CancellationToken ct = default) =>
{
    var (items, total) = await svc.ListUsersAsync(limit, offset, query, ct);
    return Results.Ok(new { total, limit, offset, items });
});

api.MapGet("/users/{personId}", async (
    string personId,
    AdminUserDirectoryService svc,
    CancellationToken ct) =>
{
    var u = await svc.GetUserDetailAsync(personId, ct);
    return u is null ? Results.NotFound() : Results.Ok(u);
});

api.MapPost("/users/{personId}/ban", async (
    ClaimsPrincipal user,
    string personId,
    AdminUserModerationService mod,
    HttpContext http,
    CancellationToken ct) =>
{
    var id = AdminAuthService.GetAdminIdFromClaims(user);
    var ok = await mod.BanAsync(id, personId, http.Connection.RemoteIpAddress?.ToString(), ct);
    return ok ? Results.Ok(new { ok = true }) : Results.NotFound();
});

api.MapPost("/users/{personId}/unban", async (
    ClaimsPrincipal user,
    string personId,
    AdminUserModerationService mod,
    HttpContext http,
    CancellationToken ct) =>
{
    var id = AdminAuthService.GetAdminIdFromClaims(user);
    var ok = await mod.UnbanAsync(id, personId, http.Connection.RemoteIpAddress?.ToString(), ct);
    return ok ? Results.Ok(new { ok = true }) : Results.NotFound();
});

api.MapPost("/users/{personId}/reset-password", async (
    ClaimsPrincipal user,
    string personId,
    ResetPasswordRequest body,
    AdminUserModerationService mod,
    HttpContext http,
    CancellationToken ct) =>
{
    var id = AdminAuthService.GetAdminIdFromClaims(user);
    var pwd = await mod.ResetPasswordAsync(id, personId, body.NewPassword,
        http.Connection.RemoteIpAddress?.ToString(), ct);
    return pwd is null ? Results.NotFound() : Results.Ok(new { temporaryPassword = pwd });
});

api.MapGet("/chats", async (
    AdminChatReadService chats,
    int limit = 50,
    int offset = 0,
    string? type = null,
    DateTime? from = null,
    DateTime? to = null,
    string? participantPersonId = null,
    CancellationToken ct = default) =>
{
    ChatType? chatType = null;
    if (!string.IsNullOrWhiteSpace(type) && Enum.TryParse<ChatType>(type, true, out var parsed))
        chatType = parsed;

    var (items, total) = await chats.ListChatsAsync(limit, offset, chatType, from, to, participantPersonId, ct);
    return Results.Ok(new
    {
        total,
        limit,
        offset,
        items = items.Select(c => new
        {
            c.ChatId,
            type = c.Type.ToString(),
            c.CreatedAt,
            c.Title,
            participants = c.Persons.Select(p => p.PersonId).ToList()
        })
    });
});

api.MapGet("/support/tickets", async (
    AdminSupportReadService svc,
    int limit = 50,
    int offset = 0,
    string? status = null,
    CancellationToken ct = default) =>
{
    SupportTicketStatus? st = null;
    if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<SupportTicketStatus>(status, true, out var ps))
        st = ps;
    var (items, total) = await svc.ListTicketsAsync(limit, offset, st, ct);
    return Results.Ok(new { total, limit, offset, items });
});

api.MapPatch("/support/tickets/{ticketId}/status", async (
    string ticketId,
    PatchTicketRequest body,
    AdminSupportReadService svc,
    ClaimsPrincipal user,
    AdminAuditWriter audit,
    HttpContext http,
    CancellationToken ct) =>
{
    var ok = await svc.PatchTicketStatusAsync(ticketId, body.Status, body.AssignedAdminId, ct);
    if (!ok)
        return Results.NotFound();
    var aid = AdminAuthService.GetAdminIdFromClaims(user);
    await audit.LogAsync(aid, "support.ticket.status", "ticket", ticketId, body.Status.ToString(),
        http.Connection.RemoteIpAddress?.ToString(), ct);
    return Results.Ok(new { ok = true });
});

api.MapGet("/reports", async (
    AdminSupportReadService svc,
    int limit = 50,
    int offset = 0,
    string? status = null,
    CancellationToken ct = default) =>
{
    UserReportStatus? st = null;
    if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<UserReportStatus>(status, true, out var rs))
        st = rs;
    var (items, total) = await svc.ListReportsAsync(limit, offset, st, ct);
    return Results.Ok(new { total, limit, offset, items });
});

api.MapPatch("/reports/{reportId}/status", async (
    string reportId,
    PatchReportRequest body,
    AdminSupportReadService svc,
    ClaimsPrincipal user,
    AdminAuditWriter audit,
    HttpContext ctHttp,
    CancellationToken ct) =>
{
    var ok = await svc.PatchReportStatusAsync(reportId, body.Status, body.Resolution, ct);
    if (!ok)
        return Results.NotFound();
    var aid = AdminAuthService.GetAdminIdFromClaims(user);
    await audit.LogAsync(aid, "report.status", "report", reportId, body.Status.ToString(),
        ctHttp.Connection.RemoteIpAddress?.ToString(), ct);
    return Results.Ok(new { ok = true });
});

app.MapGet("/", () => Results.Redirect("/swagger"));

app.Run();

internal record LoginRequest(string Email, string Password);

internal record CreateAdminRequest(string Email, string Password, AdminRole Role);

internal record ResetPasswordRequest(string? NewPassword);

internal record PatchTicketRequest(SupportTicketStatus Status, int? AssignedAdminId);

internal record PatchReportRequest(UserReportStatus Status, string? Resolution);
