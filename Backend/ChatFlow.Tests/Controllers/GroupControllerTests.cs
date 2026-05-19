using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class GroupControllerTests
{
    private readonly Mock<IChatService> _chatService = new();
    private readonly GroupController _controller;

    public GroupControllerTests()
    {
        _controller = new GroupController(TestFixtures.CreateLoggerMock<GroupController>().Object, _chatService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task CreateGroupChat_ReturnsOk_WhenServiceSucceeds()
    {
        var request = new CreateGroupChatRequest
        {
            Title = "Team",
            PersonIds = [TestFixtures.OtherPersonId],
            ChatType = GroupTypeChat.Pub
        };

        _chatService
            .Setup(s => s.CreateGroupChat(
                TestFixtures.AccessToken,
                request.Title,
                request.PersonIds!,
                request.ChatType))
            .ReturnsAsync(ResponseBuilder.Ok(new CreateChat { ChatId = TestFixtures.ChatId }));

        var result = await _controller.CreateGroupChat(request);

        var ok = Assert.IsType<OkObjectResult>(result);
        var body = Assert.IsType<BaseResponse<string, CreateChat>>(ok.Value);
        Assert.Equal(TestFixtures.ChatId, body.Data!.ChatId);
    }

    [Fact]
    public async Task CreateGroupChat_Returns400_WhenTooManyMembers()
    {
        var request = new CreateGroupChatRequest
        {
            Title = "Huge",
            PersonIds = [],
            ChatType = GroupTypeChat.Pub
        };

        _chatService
            .Setup(s => s.CreateGroupChat(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<List<string>>(),
                It.IsAny<GroupTypeChat>()))
            .ReturnsAsync(ResponseBuilder.Fail<CreateChat>(400, ResponseType.MistakeLotOfPeople));

        var result = await _controller.CreateGroupChat(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(400, status.StatusCode);
    }

    [Fact]
    public async Task CreateGroupChat_Returns403_WhenJwtInvalid()
    {
        var request = new CreateGroupChatRequest
        {
            Title = "Team",
            PersonIds = [],
            ChatType = GroupTypeChat.Pub
        };

        _chatService
            .Setup(s => s.CreateGroupChat(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<List<string>>(),
                It.IsAny<GroupTypeChat>()))
            .ReturnsAsync(ResponseBuilder.Fail<CreateChat>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.CreateGroupChat(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task AddPersonToChat_ReturnsOk_WhenMemberAdded()
    {
        _chatService
            .Setup(s => s.AddPersonToGroup(TestFixtures.AccessToken, TestFixtures.ChatId, TestFixtures.OtherPersonId))
            .ReturnsAsync(new BaseResponse<string, string>
            {
                Successfully = true,
                Status = 200,
                Message = "Пользователь добавлен",
                Type = ResponseType.Ok
            });

        var result = await _controller.AddPersonToChat(TestFixtures.ChatId, TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task AddPersonToChat_Returns404_WhenChatNotFound()
    {
        _chatService
            .Setup(s => s.AddPersonToGroup(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.ChatNotFound));

        var result = await _controller.AddPersonToChat(TestFixtures.ChatId, TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task AddPersonToChat_Returns403_WhenPrivacyDenied()
    {
        _chatService
            .Setup(s => s.AddPersonToGroup(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.PrivacyDenied));

        var result = await _controller.AddPersonToChat(TestFixtures.ChatId, TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }
}
