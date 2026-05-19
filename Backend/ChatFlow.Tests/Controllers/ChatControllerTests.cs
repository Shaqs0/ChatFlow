using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class ChatControllerTests
{
    private readonly Mock<IChatService> _chatService = new();
    private readonly ChatController _controller;

    public ChatControllerTests()
    {
        _controller = new ChatController(TestFixtures.CreateLoggerMock<ChatController>().Object, _chatService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task CreatePrivateChat_ReturnsOk_WhenServiceSucceeds()
    {
        var request = new CreatePrivateChatRequest { ParticipantId = TestFixtures.OtherPersonId };
        _chatService
            .Setup(s => s.CreatePrivateChat(TestFixtures.AccessToken, request.ParticipantId))
            .ReturnsAsync(ResponseBuilder.Ok(new CreateChat { ChatId = TestFixtures.ChatId }));

        var result = await _controller.CreatePrivateChat(request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task CreatePrivateChat_Returns403_WhenPrivacyDenied()
    {
        var request = new CreatePrivateChatRequest { ParticipantId = TestFixtures.OtherPersonId };
        _chatService
            .Setup(s => s.CreatePrivateChat(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<CreateChat>(403, ResponseType.PrivacyDenied));

        var result = await _controller.CreatePrivateChat(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task CreatePrivateChat_Returns404_WhenPersonNotFound()
    {
        var request = new CreatePrivateChatRequest { ParticipantId = TestFixtures.OtherPersonId };
        _chatService
            .Setup(s => s.CreatePrivateChat(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<CreateChat>(404, ResponseType.PersonNotFound));

        var result = await _controller.CreatePrivateChat(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task CreateSecretPrivateChat_ReturnsOk_WhenServiceSucceeds()
    {
        var request = new CreatePrivateChatRequest { ParticipantId = TestFixtures.OtherPersonId };
        _chatService
            .Setup(s => s.CreateSecretPrivateChat(TestFixtures.AccessToken, request.ParticipantId))
            .ReturnsAsync(ResponseBuilder.Ok(new CreateChat { ChatId = TestFixtures.ChatId }));

        var result = await _controller.CreateSecretPrivateChat(request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task CreateSecretPrivateChat_Returns403_WhenChatNotFound()
    {
        var request = new CreatePrivateChatRequest { ParticipantId = TestFixtures.OtherPersonId };
        _chatService
            .Setup(s => s.CreateSecretPrivateChat(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<CreateChat>(403, ResponseType.ChatNotFound));

        var result = await _controller.CreateSecretPrivateChat(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task CreateSecretPrivateChat_Returns404_WhenPersonNotFound()
    {
        var request = new CreatePrivateChatRequest { ParticipantId = TestFixtures.OtherPersonId };
        _chatService
            .Setup(s => s.CreateSecretPrivateChat(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<CreateChat>(404, ResponseType.PersonNotFound));

        var result = await _controller.CreateSecretPrivateChat(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetOrCreateFavoritesChat_ReturnsOk_WhenServiceSucceeds()
    {
        _chatService
            .Setup(s => s.GetOrCreateFavoritesChat(TestFixtures.AccessToken))
            .ReturnsAsync(ResponseBuilder.Ok(new CreateChat { ChatId = "fav-chat" }));

        var result = await _controller.GetOrCreateFavoritesChat();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetOrCreateFavoritesChat_Returns403_WhenJwtInvalid()
    {
        _chatService
            .Setup(s => s.GetOrCreateFavoritesChat(It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<CreateChat>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetOrCreateFavoritesChat();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetChats_ReturnsOk_WithChatList()
    {
        _chatService
            .Setup(s => s.GetChats(TestFixtures.AccessToken))
            .ReturnsAsync(ResponseBuilder.Ok(new Chats()));

        var result = await _controller.GetChats();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetChats_Returns403_WhenJwtInvalid()
    {
        _chatService
            .Setup(s => s.GetChats(It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<Chats>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetChats();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetChatInfo_ReturnsOk_WhenChatExists()
    {
        _chatService
            .Setup(s => s.GetChatInfo(TestFixtures.AccessToken, TestFixtures.ChatId))
            .ReturnsAsync(ResponseBuilder.Ok(new ChatInfo { Type = ChatType.Group }));

        var result = await _controller.GetChatInfo(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetChatInfo_Returns403_WhenUserNotInChat()
    {
        _chatService
            .Setup(s => s.GetChatInfo(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<ChatInfo>(403, ResponseType.UserNotInChat));

        var result = await _controller.GetChatInfo(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetChatInfo_Returns404_WhenChatNotFound()
    {
        _chatService
            .Setup(s => s.GetChatInfo(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<ChatInfo>(404, ResponseType.ChatNotFound));

        var result = await _controller.GetChatInfo(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task UpdateAutoDeleteSettings_ReturnsOk_WhenUpdated()
    {
        var request = new UpdateAutoDeleteSettingsRequest { Mode = MessageAutoDeleteMode.Off };
        _chatService
            .Setup(s => s.UpdateAutoDeleteSettings(TestFixtures.AccessToken, TestFixtures.ChatId, request))
            .ReturnsAsync(ResponseBuilder.Ok(new AutoDeleteSettingsResponse()));

        var result = await _controller.UpdateAutoDeleteSettings(TestFixtures.ChatId, request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UpdateAutoDeleteSettings_Returns400_WhenNotPrivateChat()
    {
        var request = new UpdateAutoDeleteSettingsRequest { Mode = MessageAutoDeleteMode.Minute1 };
        _chatService
            .Setup(s => s.UpdateAutoDeleteSettings(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<UpdateAutoDeleteSettingsRequest>()))
            .ReturnsAsync(ResponseBuilder.Fail<AutoDeleteSettingsResponse>(400, ResponseType.UnknownChatType));

        var result = await _controller.UpdateAutoDeleteSettings(TestFixtures.ChatId, request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(400, status.StatusCode);
    }

    [Fact]
    public async Task UpdateAutoDeleteSettings_Returns404_WhenChatNotFound()
    {
        var request = new UpdateAutoDeleteSettingsRequest { Mode = MessageAutoDeleteMode.Off };
        _chatService
            .Setup(s => s.UpdateAutoDeleteSettings(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<UpdateAutoDeleteSettingsRequest>()))
            .ReturnsAsync(ResponseBuilder.Fail<AutoDeleteSettingsResponse>(404, ResponseType.ChatNotFound));

        var result = await _controller.UpdateAutoDeleteSettings(TestFixtures.ChatId, request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task DeleteChat_ReturnsOk_WhenDeletedForSelf()
    {
        _chatService
            .Setup(s => s.DeleteChat(TestFixtures.AccessToken, TestFixtures.ChatId, false))
            .ReturnsAsync(ResponseBuilder.Ok("deleted", "Чат удален"));

        var result = await _controller.DeleteChat(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteChat_Returns403_WhenJwtInvalid()
    {
        _chatService
            .Setup(s => s.DeleteChat(It.IsAny<string>(), It.IsAny<string>(), false))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.DeleteChat(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task DeleteChat_Returns404_WhenChatNotFound()
    {
        _chatService
            .Setup(s => s.DeleteChat(It.IsAny<string>(), It.IsAny<string>(), false))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.ChatNotFound));

        var result = await _controller.DeleteChat(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task DeleteChatAllPersons_ReturnsOk_WhenDeletedForAll()
    {
        _chatService
            .Setup(s => s.DeleteChat(TestFixtures.AccessToken, TestFixtures.ChatId, true))
            .ReturnsAsync(ResponseBuilder.Ok("deleted", "Чат удален для всех"));

        var result = await _controller.DeleteChatAllPersons(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteChatAllPersons_Returns403_WhenUserNotInChat()
    {
        _chatService
            .Setup(s => s.DeleteChat(It.IsAny<string>(), It.IsAny<string>(), true))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.UserNotInChat));

        var result = await _controller.DeleteChatAllPersons(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task DeleteChatAllPersons_Returns404_WhenChatNotFound()
    {
        _chatService
            .Setup(s => s.DeleteChat(It.IsAny<string>(), It.IsAny<string>(), true))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.ChatNotFound));

        var result = await _controller.DeleteChatAllPersons(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }
}
