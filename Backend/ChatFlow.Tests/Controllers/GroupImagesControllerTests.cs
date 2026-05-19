using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class GroupImagesControllerTests
{
    private readonly Mock<IChatService> _chatService = new();
    private readonly GroupImagesController _controller;

    public GroupImagesControllerTests()
    {
        _controller = new GroupImagesController(
            TestFixtures.CreateLoggerMock<GroupImagesController>().Object,
            _chatService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task GetPhoto_ReturnsFile_WhenServiceSucceeds()
    {
        var bytes = new byte[] { 1, 2, 3 };
        _chatService
            .Setup(s => s.GetMainPhoto(TestFixtures.AccessToken, TestFixtures.ChatId))
            .ReturnsAsync(ResponseBuilder.Ok(bytes));

        var result = await _controller.GetPhoto(TestFixtures.ChatId);

        var file = Assert.IsType<FileContentResult>(result);
        Assert.Equal("image/jpeg", file.ContentType);
    }

    [Fact]
    public async Task GetPhoto_Returns404_WhenPhotoNotFound()
    {
        _chatService
            .Setup(s => s.GetMainPhoto(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<byte[]>(404, ResponseType.ImageNotFound));

        var result = await _controller.GetPhoto(TestFixtures.ChatId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetAllPhotos_ReturnsOk_WhenServiceSucceeds()
    {
        var photos = new List<string> { "photo-1", "photo-2" };
        _chatService
            .Setup(s => s.GetAllPhotos(TestFixtures.AccessToken, TestFixtures.ChatId))
            .ReturnsAsync(ResponseBuilder.Ok(photos));

        var result = await _controller.GetAllPhotos(TestFixtures.ChatId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetPhotoById_ReturnsFile_WhenServiceSucceeds()
    {
        const string photoId = "photo-1";
        var bytes = new byte[] { 4, 5, 6 };
        _chatService
            .Setup(s => s.GetPhotoById(TestFixtures.AccessToken, TestFixtures.ChatId, photoId))
            .ReturnsAsync(ResponseBuilder.Ok(bytes));

        var result = await _controller.GetPhoto(TestFixtures.ChatId, photoId);

        Assert.IsType<FileContentResult>(result);
    }

    [Fact]
    public async Task SetMainPhoto_ReturnsOk_WhenServiceSucceeds()
    {
        const string photoId = "photo-1";
        _chatService
            .Setup(s => s.SetMainPhoto(TestFixtures.AccessToken, TestFixtures.ChatId, photoId))
            .ReturnsAsync(ResponseBuilder.Ok("ok"));

        var result = await _controller.SetMainPhoto(TestFixtures.ChatId, photoId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task SetMainPhoto_Returns403_WhenPermissionDenied()
    {
        _chatService
            .Setup(s => s.SetMainPhoto(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.PermissionDenied));

        var result = await _controller.SetMainPhoto(TestFixtures.ChatId, "photo-1");

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task UploadPhoto_Returns400_WhenFileEmpty()
    {
        var file = TestFixtures.CreateJpegFormFile(0);

        var result = await _controller.UploadPhoto(TestFixtures.ChatId, file.Object, 0, 0);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(400, status.StatusCode);
    }

    [Fact]
    public async Task UploadPhoto_ReturnsOk_WhenServiceSucceeds()
    {
        var file = TestFixtures.CreateJpegFormFile();
        _chatService
            .Setup(s => s.UploadGroupPhoto(TestFixtures.AccessToken, TestFixtures.ChatId, file.Object, 0, 0))
            .ReturnsAsync(ResponseBuilder.Ok("photo-id"));

        var result = await _controller.UploadPhoto(TestFixtures.ChatId, file.Object, 0, 0);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeletePhoto_ReturnsOk_WhenServiceSucceeds()
    {
        const string photoId = "photo-1";
        _chatService
            .Setup(s => s.DeleteGroupPhoto(TestFixtures.AccessToken, TestFixtures.ChatId, photoId))
            .ReturnsAsync(ResponseBuilder.Ok("deleted"));

        var result = await _controller.DeletePhoto(TestFixtures.ChatId, photoId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeletePhoto_Returns404_WhenPhotoNotFound()
    {
        _chatService
            .Setup(s => s.DeleteGroupPhoto(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.ImageNotFound));

        var result = await _controller.DeletePhoto(TestFixtures.ChatId, "missing");

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }
}
