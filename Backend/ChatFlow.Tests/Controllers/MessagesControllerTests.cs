using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class MessagesControllerTests
{
    private readonly Mock<IMessageService> _messageService = new();
    private readonly Mock<IMediaService> _mediaService = new();
    private readonly MessagesController _controller;

    public MessagesControllerTests()
    {
        _controller = new MessagesController(
            TestFixtures.CreateLoggerMock<MessagesController>().Object,
            _messageService.Object,
            _mediaService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task SendMessage_ReturnsOk_WhenServiceSucceeds()
    {
        var message = new Message { Text = "Hi" };

        _messageService
            .Setup(s => s.SendMessageAsync(TestFixtures.AccessToken, TestFixtures.ChatId, message, It.IsAny<CancellationToken>()))
            .ReturnsAsync(SuccessSendResponse());

        var result = await _controller.SendMessage(TestFixtures.ChatId, message, CancellationToken.None);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task SendMessage_Returns403_WhenUserNotInChat()
    {
        var message = new Message { Text = "Hi" };

        _messageService
            .Setup(s => s.SendMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<Message>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(ResponseBuilder.Fail<SendMessage>(403, ResponseType.UserNotInChat));

        var result = await _controller.SendMessage(TestFixtures.ChatId, message, CancellationToken.None);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task SendMessage_Returns404_WhenChatNotFound()
    {
        var message = new Message { Text = "Hi" };

        _messageService
            .Setup(s => s.SendMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<Message>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(ResponseBuilder.Fail<SendMessage>(404, ResponseType.ChatNotFound));

        var result = await _controller.SendMessage(TestFixtures.ChatId, message, CancellationToken.None);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task UpdateMessage_ReturnsOk_WhenServiceSucceeds()
    {
        var update = new UpdateMessage { Text = "Updated" };
        var updated = TestFixtures.CreateMessage();

        _messageService
            .Setup(s => s.UpdateMessageAsync(TestFixtures.AccessToken, TestFixtures.ChatId, TestFixtures.MessageId, update))
            .ReturnsAsync(ResponseBuilder.Ok(updated));

        var result = await _controller.UpdateMessage(TestFixtures.ChatId, TestFixtures.MessageId, update);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UpdateMessage_Returns403_WhenServiceMessageCannotBeEdited()
    {
        var update = new UpdateMessage { Text = "Updated" };

        _messageService
            .Setup(s => s.UpdateMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<UpdateMessage>()))
            .ReturnsAsync(ResponseBuilder.Fail<MessageData>(403, ResponseType.MessageNotModified));

        var result = await _controller.UpdateMessage(TestFixtures.ChatId, TestFixtures.MessageId, update);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task UpdateMessage_Returns404_WhenMessageNotFound()
    {
        var update = new UpdateMessage { Text = "Updated" };

        _messageService
            .Setup(s => s.UpdateMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<UpdateMessage>()))
            .ReturnsAsync(ResponseBuilder.Fail<MessageData>(404, ResponseType.MessageNotFound));

        var result = await _controller.UpdateMessage(TestFixtures.ChatId, TestFixtures.MessageId, update);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task DeleteMessage_ReturnsNoContent_WhenDeleted()
    {
        _messageService
            .Setup(s => s.DeleteMessageAsync(TestFixtures.AccessToken, TestFixtures.ChatId, TestFixtures.MessageId))
            .ReturnsAsync(ResponseBuilder.Ok<MessageData>(null!));

        var result = await _controller.DeleteMessage(TestFixtures.ChatId, TestFixtures.MessageId);

        Assert.IsType<NoContentResult>(result);
    }

    [Fact]
    public async Task DeleteMessage_Returns403_WhenServiceMessageCannotBeDeleted()
    {
        _messageService
            .Setup(s => s.DeleteMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<MessageData>(403, ResponseType.MessageNotModified));

        var result = await _controller.DeleteMessage(TestFixtures.ChatId, TestFixtures.MessageId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task DeleteMessage_Returns404_WhenMessageNotFound()
    {
        _messageService
            .Setup(s => s.DeleteMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<MessageData>(404, ResponseType.MessageNotFound));

        var result = await _controller.DeleteMessage(TestFixtures.ChatId, TestFixtures.MessageId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetMessages_ReturnsOk_WithPagination()
    {
        _messageService
            .Setup(s => s.GetMessagesChatAsync(TestFixtures.AccessToken, TestFixtures.ChatId, 30, 0))
            .ReturnsAsync(ResponseBuilder.Ok(new MessagesPagination
            {
                Messages = [TestFixtures.CreateMessage()],
                Pagination = new PaginationResult
                {
                    TotalCount = 1,
                    ReturnedCount = 1,
                    Limit = 30,
                    Offset = 0,
                    NextOffset = 1
                }
            }));

        var result = await _controller.GetMessages(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    private static BaseResponse<string, SendMessage> SuccessSendResponse() =>
        ResponseBuilder.Ok(new SendMessage { Message = TestFixtures.CreateMessage() });
}
