using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class PinnedMessagesControllerTests
{
    private readonly Mock<IChatService> _chatService = new();
    private readonly PinnedMessagesController _controller;

    public PinnedMessagesControllerTests()
    {
        _controller = new PinnedMessagesController(
            TestFixtures.CreateLoggerMock<MessagesController>().Object,
            _chatService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task PinnedMessage_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.PinnedMessage(TestFixtures.AccessToken, TestFixtures.ChatId, TestFixtures.MessageId, false))
            .ReturnsAsync(ResponseBuilder.Ok("pinned"));

        var result = await _controller.PinnedMessage(TestFixtures.ChatId, TestFixtures.MessageId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task PinnedMessage_Returns404_WhenMessageNotFound()
    {
        _chatService
            .Setup(s => s.PinnedMessage(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<bool>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.MessageNotFound));

        var result = await _controller.PinnedMessage(TestFixtures.ChatId, TestFixtures.MessageId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task PinnedMessage_Returns403_WhenNotMember()
    {
        _chatService
            .Setup(s => s.PinnedMessage(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<bool>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.UserNotInChat));

        var result = await _controller.PinnedMessage(TestFixtures.ChatId, TestFixtures.MessageId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task PinnedMessageAll_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.PinnedMessage(TestFixtures.AccessToken, TestFixtures.ChatId, TestFixtures.MessageId, true))
            .ReturnsAsync(ResponseBuilder.Ok("pinned"));

        var result = await _controller.PinnedMessageAll(TestFixtures.ChatId, TestFixtures.MessageId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UnPinnedMessage_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.UnPinnedMessage(TestFixtures.AccessToken, TestFixtures.ChatId, TestFixtures.MessageId, false))
            .ReturnsAsync(ResponseBuilder.Ok("unpinned"));

        var result = await _controller.UnPinnedMessage(TestFixtures.ChatId, TestFixtures.MessageId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UnPinnedMessageAll_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.UnPinnedMessage(TestFixtures.AccessToken, TestFixtures.ChatId, TestFixtures.MessageId, true))
            .ReturnsAsync(ResponseBuilder.Ok("unpinned"));

        var result = await _controller.UnPinnedMessageAll(TestFixtures.ChatId, TestFixtures.MessageId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetPinnedMessage_ReturnsOk_WhenServiceSucceeds()
    {
        var pinned = new PinnedMessage { CountPinnedMessage = 1 };
        _chatService
            .Setup(s => s.GetPinnedMessage(TestFixtures.AccessToken, TestFixtures.ChatId))
            .ReturnsAsync(ResponseBuilder.Ok(pinned));

        var result = await _controller.GetPinnedMessage(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetPinnedMessage_Returns404_WhenChatNotFound()
    {
        _chatService
            .Setup(s => s.GetPinnedMessage(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<PinnedMessage>(404, ResponseType.ChatNotFound));

        var result = await _controller.GetPinnedMessage(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetPinnedMessage_Returns403_WhenJwtInvalid()
    {
        _chatService
            .Setup(s => s.GetPinnedMessage(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<PinnedMessage>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetPinnedMessage(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }
}
