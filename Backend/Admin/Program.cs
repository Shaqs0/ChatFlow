using System.Text;
using System.Threading.RateLimiting;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;
using Admin.Configuration;
using Admin.Endpoints;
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
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "ChatFlow Admin API",
        Version = "v1",
        Description = """
            REST API панели администратора ChatFlow.

            **Аутентификация:** `POST /admin/v1/auth/login` → JWT → заголовок `Authorization: Bearer {token}`.

            **Роли:** SuperAdmin (полный доступ), Admin, Support — см. enum AdminRole.

            **Общие коды ответов:**
            - `401` — нет или невалидный JWT.
            - `403` — аккаунт администратора отключён (`AdminActiveEndpointFilter`) или недостаточно прав (SuperAdmin).
            - `404` — сущность не найдена.
            - `409` — конфликт (например email уже занят).
            - `429` — rate limit (только login).
            """
    });
    var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    if (File.Exists(xmlPath))
        c.IncludeXmlComments(xmlPath);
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

builder.Services.AddCors(options =>
{
    options.AddPolicy("AdminPortal", policy =>
    {
        var originsCsv = builder.Configuration["Cors:AllowedOrigins"];
        if (string.IsNullOrWhiteSpace(originsCsv))
        {
            policy
                .SetIsOriginAllowed(_ => true)
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
        else
        {
            var origins = originsCsv
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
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

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173",
                "http://localhost:4173",
                "https://chatflowonline.ru"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

var app = builder.Build();

app.UseForwardedHeaders();
app.UseCors("AllowFrontend");

app.UseCors("AdminPortal");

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

app.MapAdminApi();

app.MapGet("/", () => Results.Redirect("/swagger"));

app.Run();
