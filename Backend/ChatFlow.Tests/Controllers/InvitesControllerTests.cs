using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class InvitesControllerTests
{
    private const string InviteCode = "invite-code-123";
    private readonly Mock<IChatService> _chatService = new();
    private readonly InvitesController _controller;

    public InvitesControllerTests()
    {
        _controller = new InvitesController(_chatService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task JoinGroupChat_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.JoinByInvite(TestFixtures.AccessToken, InviteCode))
            .ReturnsAsync(ResponseBuilder.Ok(TestFixtures.ChatId));

        var result = await _controller.JoinGroupChat(InviteCode);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task JoinGroupChat_Returns403_WhenInviteExpired()
    {
        _chatService
            .Setup(s => s.JoinByInvite(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.AccessDenied));

        var result = await _controller.JoinGroupChat(InviteCode);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task JoinGroupChat_Returns404_WhenInviteNotFound()
    {
        _chatService
            .Setup(s => s.JoinByInvite(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.InviteNotFound));

        var result = await _controller.JoinGroupChat(InviteCode);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetInfoGroupChat_ReturnsOk_WhenServiceSucceeds()
    {
        var info = new GetInfoPrivateChat { Title = "Group", PersonCount = 5 };
        _chatService
            .Setup(s => s.GetInfoInvite(TestFixtures.AccessToken, InviteCode))
            .ReturnsAsync(ResponseBuilder.Ok(info));

        var result = await _controller.GetInfoGroupChat(InviteCode);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetInfoGroupChat_Returns403_WhenInviteExpired()
    {
        _chatService
            .Setup(s => s.GetInfoInvite(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<GetInfoPrivateChat>(403, ResponseType.AccessDenied));

        var result = await _controller.GetInfoGroupChat(InviteCode);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetInfoGroupChat_Returns404_WhenChatNotFound()
    {
        _chatService
            .Setup(s => s.GetInfoInvite(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<GetInfoPrivateChat>(404, ResponseType.ChatNotFound));

        var result = await _controller.GetInfoGroupChat(InviteCode);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }
}
