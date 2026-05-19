using System.Security.Cryptography;
using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Response;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Moq;

namespace ChatFlow.Tests.Helpers;

public static class TestFixtures
{
    public const string ValidPhone = "+79161234567";
    public const string ValidPassword = "Password1!ab";
    public const string WeakPassword = "123123123123";
    public const string AccessToken = "test-access-token";
    public const string PersonId = "11111111-1111-1111-1111-111111111111";
    public const string OtherPersonId = "22222222-2222-2222-2222-222222222222";
    public const string ChatId = "chat-11111111-1111-1111-1111-111111111111";
    public const string MessageId = "msg-11111111-1111-1111-1111-111111111111";
    public const string UserAgent = "ChatFlowTests/1.0";
    public const string UserIp = "127.0.0.1";

    public static string CreateRsaPublicKeyBase64()
    {
        using var rsa = RSA.Create(2048);
        return Convert.ToBase64String(rsa.ExportSubjectPublicKeyInfo());
    }

    public static JwtTokenData CreateJwtTokenData(string? personId = null, string? deviceId = null) =>
        new()
        {
            PersonId = personId ?? PersonId,
            SessionId = Guid.NewGuid().ToString(),
            DeviceId = deviceId ?? Guid.NewGuid().ToString(),
            Id = 1,
            TokenType = TokenType.AccessToken,
            PasswordVersion = 1,
            Jti = Guid.NewGuid().ToString(),
            Token = AccessToken
        };

    public static Persons CreatePerson(
        string? personId = null,
        string? phone = null,
        AccountState state = AccountState.Active,
        string? passwordHash = null)
    {
        return new Persons
        {
            PersonId = personId ?? PersonId,
            NumberPhone = phone ?? ValidPhone,
            PasswordHash = passwordHash ?? "hash",
            PasswordVersion = 1,
            RegistrationIp = "encrypted-ip",
            AccountState = state,
            RegistrationTime = DateTime.UtcNow
        };
    }

    public static GroupChatDocument CreateGroupChat(
        string? chatId = null,
        string? ownerId = null,
        params string[] memberIds)
    {
        var owner = ownerId ?? PersonId;
        var chat = new GroupChatDocument
        {
            ChatId = chatId ?? ChatId,
            Type = ChatType.Group,
            Title = "Test group",
            TypeGroup = GroupTypeChat.Pub,
            Persons =
            [
                new ChatUser
                {
                    PersonId = owner,
                    Role = Roles.Owner,
                    Permissions = new Permissions()
                }
            ]
        };

        foreach (var memberId in memberIds)
        {
            if (memberId == owner)
                continue;

            chat.Persons.Add(new ChatUser
            {
                PersonId = memberId,
                Role = Roles.User,
                Permissions = new Permissions()
            });
        }

        return chat;
    }

    public static MessageData CreateMessage(
        string? chatId = null,
        string? messageId = null,
        string? senderId = null,
        MessageStatus type = MessageStatus.Send)
    {
        return new MessageData
        {
            MessageId = messageId ?? MessageId,
            ChatId = chatId ?? ChatId,
            SenderId = senderId ?? PersonId,
            Text = "Hello",
            MessageType = type,
            Created = DateTime.UtcNow
        };
    }

    public static ControllerContext CreateControllerContext(
        string? ip = UserIp,
        string? userAgent = UserAgent,
        string? accessToken = AccessToken,
        string? refreshToken = null)
    {
        var context = new DefaultHttpContext();
        if (ip is not null)
            context.Connection.RemoteIpAddress = System.Net.IPAddress.Parse(ip);

        if (userAgent is not null)
            context.Request.Headers.UserAgent = userAgent;

        var cookies = new List<string>();
        if (accessToken is not null)
            cookies.Add($"access_token={accessToken}");
        if (refreshToken is not null)
            cookies.Add($"refresh_token={refreshToken}");
        if (cookies.Count > 0)
            context.Request.Headers.Cookie = string.Join("; ", cookies);

        return new ControllerContext { HttpContext = context };
    }

    public static (Mock<StackExchange.Redis.IConnectionMultiplexer> Multiplexer, Mock<StackExchange.Redis.IDatabase> Database)
        CreateRedisMultiplexer()
    {
        var multiplexer = new Mock<StackExchange.Redis.IConnectionMultiplexer>();
        var database = new Mock<StackExchange.Redis.IDatabase>();
        multiplexer.Setup(m => m.GetDatabase(It.IsAny<int>(), It.IsAny<object>())).Returns(database.Object);
        return (multiplexer, database);
    }

    public static Mock<ILogger<T>> CreateLoggerMock<T>() => new();

    public static SearchResult CreateSearchResult(string query = "test", int count = 0) =>
        new()
        {
            Query = query,
            Count = count,
            Search = new Search()
        };

    public static Mock<IFormFile> CreateJpegFormFile(long length = 100)
    {
        var file = new Mock<IFormFile>();
        file.Setup(f => f.Length).Returns(length);
        file.Setup(f => f.ContentType).Returns("image/jpeg");
        return file;
    }
}
