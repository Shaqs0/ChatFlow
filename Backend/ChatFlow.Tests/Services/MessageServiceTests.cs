using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.Extensions.Configuration;
using Moq;

namespace ChatFlow.Tests.Services;

public class MessageServiceTests
{
    private readonly Mock<IMessageRepository> _messageRepository = new();
    private readonly Mock<IJwtTokenService> _jwtTokenService = new();
    private readonly MessageService _service;

    public MessageServiceTests()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["MessageEncryption:Key"] = Convert.ToBase64String(new byte[32]),
                ["MessageEncryption:Hmac"] = Convert.ToBase64String(new byte[32])
            })
            .Build();

        _jwtTokenService
            .Setup(j => j.GetJwtTokenData(TestFixtures.AccessToken))
            .Returns(TestFixtures.CreateJwtTokenData());
        _jwtTokenService
            .Setup(j => j.ValidateJwtAccessToken(It.IsAny<JwtTokenData>()))
            .ReturnsAsync(true);

        _service = new MessageService(
            configuration,
            TestFixtures.CreateLoggerMock<MessageService>().Object,
            _messageRepository.Object,
            new Mock<IChatRepository>().Object,
            _jwtTokenService.Object,
            new Mock<IWebSocketConnectionManager>().Object,
            new Mock<IProfileRepository>().Object,
            new Mock<IOtherPersonDataRepository>().Object,
            new Mock<IS3Service>().Object,
            new PassThroughRedisCacheService());
    }

    [Fact]
    public async Task GetMessagesChatAsync_Returns403_WhenJwtInvalid()
    {
        _jwtTokenService
            .Setup(j => j.ValidateJwtAccessToken(It.IsAny<JwtTokenData>()))
            .ReturnsAsync(false);

        var result = await _service.GetMessagesChatAsync(TestFixtures.AccessToken, TestFixtures.ChatId, 30, 0);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.JwtTokenVerificationFailed, result.Type);
    }

    [Fact]
    public async Task GetMessagesChatAsync_Returns404_WhenChatNotFound()
    {
        _messageRepository.Setup(r => r.GetChatAsync(TestFixtures.ChatId)).ReturnsAsync((ChatDocument?)null);

        var result = await _service.GetMessagesChatAsync(TestFixtures.AccessToken, TestFixtures.ChatId, 30, 0);

        Assert.False(result.Successfully);
        Assert.Equal(404, result.Status);
        Assert.Equal(ResponseType.ChatNotFound, result.Type);
    }

    [Fact]
    public async Task GetMessagesChatAsync_Returns403_WhenUserNotInChat()
    {
        var chat = TestFixtures.CreateGroupChat();
        chat.Persons.Clear();
        chat.Persons.Add(new ChatUser
        {
            PersonId = "another-user",
            Role = Roles.Owner,
            Permissions = new Permissions()
        });

        _messageRepository.Setup(r => r.GetChatAsync(TestFixtures.ChatId)).ReturnsAsync(chat);

        var result = await _service.GetMessagesChatAsync(TestFixtures.AccessToken, TestFixtures.ChatId, 30, 0);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.UserNotInChat, result.Type);
    }

    [Fact]
    public async Task DeleteMessageAsync_Returns403_WhenServiceMessage()
    {
        var chat = TestFixtures.CreateGroupChat();
        var serviceMessage = TestFixtures.CreateMessage(type: MessageStatus.Service);

        _messageRepository.Setup(r => r.GetChatAsync(TestFixtures.ChatId)).ReturnsAsync(chat);
        _messageRepository
            .Setup(r => r.GetMessageByIdAsync(TestFixtures.ChatId, TestFixtures.MessageId, TestFixtures.PersonId))
            .ReturnsAsync(serviceMessage);

        var result = await _service.DeleteMessageAsync(
            TestFixtures.AccessToken,
            TestFixtures.ChatId,
            TestFixtures.MessageId);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.MessageNotModified, result.Type);
    }

    [Fact]
    public async Task DeleteMessageAsync_Returns404_WhenMessageMissing()
    {
        var chat = TestFixtures.CreateGroupChat();
        _messageRepository.Setup(r => r.GetChatAsync(TestFixtures.ChatId)).ReturnsAsync(chat);
        _messageRepository
            .Setup(r => r.GetMessageByIdAsync(TestFixtures.ChatId, TestFixtures.MessageId, TestFixtures.PersonId))
            .ReturnsAsync((MessageData?)null);

        var result = await _service.DeleteMessageAsync(
            TestFixtures.AccessToken,
            TestFixtures.ChatId,
            TestFixtures.MessageId);

        Assert.False(result.Successfully);
        Assert.Equal(404, result.Status);
        Assert.Equal(ResponseType.MessageNotFound, result.Type);
    }

    [Fact]
    public async Task UpdateMessageAsync_Returns403_WhenForwardedMessage()
    {
        var chat = TestFixtures.CreateGroupChat();
        var message = TestFixtures.CreateMessage();
        message.ForwardedFrom = new ForwardInfo
        {
            OriginalChatId = "other",
            OriginalMessageId = "other-msg",
            OriginalSenderId = TestFixtures.OtherPersonId
        };

        _messageRepository.Setup(r => r.GetChatAsync(TestFixtures.ChatId)).ReturnsAsync(chat);
        _messageRepository
            .Setup(r => r.GetMessageByIdAsync(TestFixtures.ChatId, TestFixtures.MessageId, TestFixtures.PersonId))
            .ReturnsAsync(message);

        var result = await _service.UpdateMessageAsync(
            TestFixtures.AccessToken,
            TestFixtures.ChatId,
            TestFixtures.MessageId,
            new UpdateMessage { Text = "new text" });

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.DeniedForwardMessageUpdated, result.Type);
    }

    [Fact]
    public async Task UpdateMessageAsync_Returns403_WhenServiceMessage()
    {
        var chat = TestFixtures.CreateGroupChat();
        var message = TestFixtures.CreateMessage(type: MessageStatus.Service);

        _messageRepository.Setup(r => r.GetChatAsync(TestFixtures.ChatId)).ReturnsAsync(chat);
        _messageRepository
            .Setup(r => r.GetMessageByIdAsync(TestFixtures.ChatId, TestFixtures.MessageId, TestFixtures.PersonId))
            .ReturnsAsync(message);

        var result = await _service.UpdateMessageAsync(
            TestFixtures.AccessToken,
            TestFixtures.ChatId,
            TestFixtures.MessageId,
            new UpdateMessage { Text = "new text" });

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.MessageNotModified, result.Type);
    }
}
