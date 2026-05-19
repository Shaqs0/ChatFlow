using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class ChatHistoryControllerTests
{
    private readonly Mock<IChatService> _chatService = new();
    private readonly ChatHistoryController _controller;

    public ChatHistoryControllerTests()
    {
        _controller = new ChatHistoryController(
            TestFixtures.CreateLoggerMock<ChatController>().Object,
            _chatService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task DeleteAllMessages_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.DeleteAllMessages(TestFixtures.AccessToken, TestFixtures.ChatId, false))
            .ReturnsAsync(ResponseBuilder.Ok("cleared"));

        var result = await _controller.DeleteAllMessages(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteAllMessages_Returns403_WhenNotMember()
    {
        _chatService
            .Setup(s => s.DeleteAllMessages(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<bool>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.UserNotInChat));

        var result = await _controller.DeleteAllMessages(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task DeleteAllMessages_Returns404_WhenChatNotFound()
    {
        _chatService
            .Setup(s => s.DeleteAllMessages(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<bool>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.ChatNotFound));

        var result = await _controller.DeleteAllMessages(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task DeleteAllMessagesAllPersons_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.DeleteAllMessages(TestFixtures.AccessToken, TestFixtures.ChatId, true))
            .ReturnsAsync(ResponseBuilder.Ok("cleared"));

        var result = await _controller.DeleteAllMessagesAllPersons(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteAllMessagesAllPersons_Returns400_WhenServiceFails()
    {
        _chatService
            .Setup(s => s.DeleteAllMessages(It.IsAny<string>(), It.IsAny<string>(), true))
            .ReturnsAsync(ResponseBuilder.Fail<string>(400, ResponseType.AccessDenied));

        var result = await _controller.DeleteAllMessagesAllPersons(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(400, status.StatusCode);
    }

    [Fact]
    public async Task DeleteAllMessagesAllPersons_Returns403_WhenJwtInvalid()
    {
        _chatService
            .Setup(s => s.DeleteAllMessages(It.IsAny<string>(), It.IsAny<string>(), true))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.DeleteAllMessagesAllPersons(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }
}
