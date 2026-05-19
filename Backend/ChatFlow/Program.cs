using System.Net;
using System.Reflection;
using System.Text.Json.Serialization;
using ChatFlow;
using ChatFlow.Configuration;
using ChatFlow.Models.DB;
using ChatFlow.Repository;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using MongoDB.Driver;
using Nest;
using Prometheus;
using Serilog;
using Serilog.Events;
using Serilog.Sinks.Elasticsearch;
using StackExchange.Redis;
using ServerVersion = Microsoft.EntityFrameworkCore.ServerVersion;
using ChatFlow.Middleware;

var builder = WebApplication.CreateBuilder(args);

var env = builder.Environment.EnvironmentName;

if (!builder.Environment.IsDevelopment())
    await builder.Configuration.AddVaultSecrets();
else
{
    builder.Configuration
        .AddJsonFile("appsettings.json", optional: true, reloadOnChange: true)
        .AddJsonFile($"appsettings.{env}.json", optional: true, reloadOnChange: true)
        .AddEnvironmentVariables();
    Console.WriteLine("Использование локальных конфигураций");
}

// Настройка логирования
var uri = builder.Configuration["ElasticSearch:Uri"];
if (uri is null)
    throw new NullReferenceException("ElasticSearch uri is null");

var sinkOptions = new ElasticsearchSinkOptions(new Uri(uri))
{
    AutoRegisterTemplate = false,
    IndexFormat = "logs-{0:yyyy.MM.dd}",
    FailureCallback = e => Console.WriteLine($"Не удалось отправить лог в Elasticsearch: {e.Exception?.Message}"),
    MinimumLogEventLevel = LogEventLevel.Information,
    CustomFormatter = new JsonFormatter(),
    EmitEventFailure = EmitEventFailureHandling.WriteToSelfLog
};

// Настройка логирования
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Debug()
    .Enrich.FromLogContext()
    .WriteTo.Elasticsearch(sinkOptions)
    .WriteTo.Console
    (
        outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] [RequestId: {RequestId}] {Message:lj}{NewLine}{Exception}",
        restrictedToMinimumLevel: LogEventLevel.Debug)
    .CreateLogger();

builder.Host.UseSerilog();

// Добавление сервисов
builder.Services.Configure<AuthOptions>(
    builder.Configuration.GetSection("Auth"));

builder.Services.AddScoped<IAccountService, AccountService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IChatService, ChatService>();
builder.Services.AddScoped<IImageService, ImageService>();
builder.Services.AddScoped<IMessageService, MessageService>();
builder.Services.AddScoped<IMediaService, MediaService>();
builder.Services.AddScoped<IChatServiceMessageService, ChatServiceMessageService>();
builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<IS3Service, S3Service>();
builder.Services.AddScoped<ISessionService, SessionService>();
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<WebSocketService>();
builder.Services.AddScoped<ISearchService, SearchService>();
builder.Services.AddScoped<IOtherPersonDataRepository, OtherPersonDataRepository>();
builder.Services.AddScoped<IUserPresenceService, UserPresenceService>();

builder.Services.AddScoped<LoginAttemptService>();
builder.Services.AddScoped<IAuthRepository, AuthRepository>();
builder.Services.AddScoped<ISupportTicketRepository, SupportTicketRepository>();
builder.Services.AddScoped<IUserReportRepository, UserReportRepository>();
builder.Services.AddScoped<ISearchRepository, SearchRepository>();
builder.Services.AddScoped<IChatRepository, ChatRepository>();
builder.Services.AddScoped<IMessageRepository, MessageRepository>();
builder.Services.AddScoped<IPendingMediaRepository, PendingMediaRepository>();
builder.Services.AddScoped<IProfileRepository, ProfileRepository>();
builder.Services.AddScoped<IUserPresenceRepository, UserPresenceRepository>();
builder.Services.AddSingleton<IWebSocketConnectionManager, WebSocketConnectionManager>();

builder.Services.AddScoped<ITokenValidator, TokenValidator>();

builder.Services.AddSingleton<S3Service>();
builder.Services.AddSingleton<IEncryptionService, EncryptionService>();
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();

// Слой кеша Redis (cache-aside поверх IConnectionMultiplexer)
builder.Services.AddSingleton<IRedisCacheService, RedisCacheService>();

// Прогрев кеша на старте приложения (best-effort, не блокирует запуск)
builder.Services.AddHostedService<CacheWarmupService>();
builder.Services.AddHostedService<MediaCleanupHostedService>();
builder.Services.AddHostedService<AutoDeleteMessagesHostedService>();

builder.Services.AddHttpContextAccessor();

// ElasticSearch
var settings = new ConnectionSettings(new Uri(uri))
    .DefaultIndex("chats")
    .DefaultMappingFor<IndexPerson>(m => m
        .PropertyName(p => p.ChatId, "chatId")
        .PropertyName(p => p.Type, "type")
        .PropertyName(p => p.Title, "title")
        .PropertyName(p => p.Name, "name")
        .PropertyName(p => p.Surname, "surname")
        .PropertyName(p => p.Tag, "tag")
    )
    .DisableDirectStreaming()
    .PrettyJson()
    .OnRequestCompleted(details =>
    {
        Console.WriteLine(details.DebugInformation);
    })
    .DefaultFieldNameInferrer(p => p);

var elasticClient = new ElasticClient(settings);
builder.Services.AddSingleton<IElasticClient>(elasticClient);

// Swagger
builder.Services.AddApiVersioning(options =>
{
    options.DefaultApiVersion = new ApiVersion(1, 0);
    options.AssumeDefaultVersionWhenUnspecified = true;
    options.ReportApiVersions = true;
});

builder.Services.AddVersionedApiExplorer(options =>
{
    options.GroupNameFormat = "'v'VVV";
    options.SubstituteApiVersionInUrl = true;
});

// Добавляем контроллеры
builder.Services.AddAuthorization();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options => 
    {
        var authOptions = builder.Configuration
            .GetSection("Auth")
            .Get<AuthOptions>()!;
        
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = authOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = authOptions.Audience,
            ValidateLifetime = true,
            IssuerSigningKey = authOptions.GetSymmetricSecurityKey(),
            ValidateIssuerSigningKey = true
        };
        
        // Получение токена из cookie вместо заголовка
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                // ПЕРВОЕ - проверяем заголовок Authorization (для Swagger)
                var authHeader = context.Request.Headers["Authorization"].ToString();
                if (!string.IsNullOrEmpty(authHeader) && authHeader.StartsWith("Bearer "))
                {
                    context.Token = authHeader.Substring("Bearer ".Length);
                    return Task.CompletedTask;
                }
                
                // ВТОРОЕ - проверяем cookie (для браузера)
                if (context.Request.Cookies.TryGetValue("access_token", out var token))
                {
                    context.Token = token;
                }
                
                return Task.CompletedTask;
            },
            
            OnAuthenticationFailed = context =>
            {
                if (context.Exception.GetType() == typeof(SecurityTokenExpiredException))
                    context.Response.Headers.Append("Token-Expired", "true");
                return Task.CompletedTask;
            }
        };
    });

builder.Services.Configure<CookiePolicyOptions>(options =>
{
    options.CheckConsentNeeded = _ => false;
    options.MinimumSameSitePolicy = SameSiteMode.None;
});

builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "access_token";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.None;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromMinutes(JwtTokenService.AccessTokenLifetimeMinute); // Настройте по необходимости
});

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownProxies.Add(IPAddress.Parse("::ffff:172.17.0.1"));
});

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

builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 2_200_000_000;
    options.ValueLengthLimit = int.MaxValue;
    options.MultipartHeadersLengthLimit = int.MaxValue;
});

builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 2_200_000_000;
});

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options => {
    // Основная схема аутентификации через Bearer token (для Swagger)
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Введите JWT токен авторизации. Пример: Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        BearerFormat = "JWT",
        Scheme = "bearer"
    });
    
    // Дополнительная схема через cookie (опционально)
    options.AddSecurityDefinition("cookie", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.ApiKey,
        In = ParameterLocation.Cookie,
        Name = "access_token",
        Description = "JWT Token from cookie"
    });
    
    options.OperationFilter<AuthorizeCheckOperationFilter>();
    options.OperationFilter<MultipartFormDataOperationFilter>();

    var xmlFileName = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    options.IncludeXmlComments(Path.Combine(AppContext.BaseDirectory, xmlFileName));
});
builder.Services.ConfigureOptions<ConfigureSwaggerOptions>();

// Подключаем MongoDB
var mongoDbConnectionString = builder.Configuration["MongoDB"];
builder.Services.AddSingleton(new MongoClient(mongoDbConnectionString));
builder.Services.AddSingleton<IMongoClient>(new MongoClient(mongoDbConnectionString));

// Подключаем Redis
var redisDefault = builder.Configuration["RedisDefault"]
                   ?? throw new InvalidOperationException("Default Redis connection is missing.");

var redisOptions = ConfigurationOptions.Parse(redisDefault);
redisOptions.AbortOnConnectFail = false;
redisOptions.ConnectRetry = builder.Configuration.GetValue<int?>("Redis:ConnectRetry") ?? 5;
redisOptions.ConnectTimeout = builder.Configuration.GetValue<int?>("Redis:ConnectTimeoutMs") ?? 5_000;
redisOptions.AsyncTimeout = builder.Configuration.GetValue<int?>("Redis:AsyncTimeoutMs") ?? 10_000;
redisOptions.SyncTimeout = builder.Configuration.GetValue<int?>("Redis:SyncTimeoutMs") ?? 10_000;
redisOptions.KeepAlive = builder.Configuration.GetValue<int?>("Redis:KeepAliveSeconds") ?? 30;

builder.Services.AddSingleton<IConnectionMultiplexer>(ConnectionMultiplexer.Connect(redisOptions));

// Подключает БД
string? connectionString = builder.Configuration["MySql"];
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("MySql connection string is missing.");

builder.Services.AddDbContext<ApplicationContext>(options => options.UseMySql(
    connectionString,
    ServerVersion.AutoDetect(connectionString),
    mySqlOptions => mySqlOptions.EnableRetryOnFailure(
        maxRetryCount: 5,
        maxRetryDelay: TimeSpan.FromSeconds(10),
        errorNumbersToAdd: null)));

var app = builder.Build();

app.UseMiddleware<RequestIdMiddleware>();
app.UseMiddleware<ErrorHandlingMiddleware>();

app.UseCors("AllowFrontend");

// Настройки среды
if (app.Environment.IsDevelopment())
    app.UseDeveloperExceptionPage();

app.UseWebSockets();
app.UseStatusCodePages();

// --- Swagger с Basic Auth ---
app.UseSwaggerBasicAuth(
    username: builder.Configuration["Swagger:UserName"]!,
    password: builder.Configuration["Swagger:Password"]!
);

app.UseSwagger(c =>
{
    c.RouteTemplate = "swagger/{documentName}/swagger.json";
});
app.UseSwaggerUI(options =>
{
    var provider = app.Services.GetRequiredService<IApiVersionDescriptionProvider>();
    foreach (var description in provider.ApiVersionDescriptions)
    {
        options.SwaggerEndpoint(
            $"/swagger/{description.GroupName}/swagger.json",
            description.GroupName.ToUpperInvariant());
    }
    options.RoutePrefix = "swagger";
});

app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

// Метрики Prometheus с Basic Auth
app.UseMetricsBasicAuth(
    username: builder.Configuration["Metrics:UserName"]!,
    password: builder.Configuration["Metrics:Password"]!
);

app.UseHttpMetrics();
app.MapControllers();

app.MapGet("/", () => "Hello World!");

app.Run();