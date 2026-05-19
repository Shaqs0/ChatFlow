using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class UserControllerTests
{
    private readonly Mock<IImageService> _imageService = new();
    private readonly Mock<IProfileService> _profileService = new();
    private readonly UserController _controller;

    public UserControllerTests()
    {
        _controller = new UserController(
            TestFixtures.CreateLoggerMock<UserController>().Object,
            _imageService.Object,
            _profileService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task GetPublicKeys_ReturnsOk_WhenServiceSucceeds()
    {
        var keys = new List<PublicKeyResponse>
        {
            new() { DeviceId = "device-1", PublicKey = TestFixtures.CreateRsaPublicKeyBase64() }
        };
        _profileService
            .Setup(s => s.GetPublicKeyAsync(TestFixtures.PersonId))
            .ReturnsAsync(ResponseBuilder.Ok(keys));

        var result = await _controller.UploadAvatar(TestFixtures.PersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetPublicKeys_Returns404_WhenKeysNotFound()
    {
        _profileService
            .Setup(s => s.GetPublicKeyAsync(It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<List<PublicKeyResponse>>(404, ResponseType.KeysNotFound));

        var result = await _controller.UploadAvatar(TestFixtures.PersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task UploadAvatar_Returns400_WhenFileEmpty()
    {
        var file = TestFixtures.CreateJpegFormFile(0);

        var result = await _controller.UploadAvatar(file.Object);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(400, status.StatusCode);
    }

    [Fact]
    public async Task UploadAvatar_Returns400_WhenNotJpeg()
    {
        var file = new Mock<IFormFile>();
        file.Setup(f => f.Length).Returns(100);
        file.Setup(f => f.ContentType).Returns("image/png");

        var result = await _controller.UploadAvatar(file.Object);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(400, status.StatusCode);
    }

    [Fact]
    public async Task UploadAvatar_ReturnsOk_WhenServiceSucceeds()
    {
        var file = TestFixtures.CreateJpegFormFile();
        _imageService
            .Setup(s => s.UploadFile(file.Object, TestFixtures.AccessToken, 0d, 0d))
            .ReturnsAsync(ResponseBuilder.Ok("image-id"));

        var result = await _controller.UploadAvatar(file.Object);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UploadAvatar_Returns409_WhenImageLimitReached()
    {
        var file = TestFixtures.CreateJpegFormFile();
        _imageService
            .Setup(s => s.UploadFile(It.IsAny<IFormFile>(), It.IsAny<string>(), It.IsAny<double>(), It.IsAny<double>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(409, ResponseType.ImageLimitReached));

        var result = await _controller.UploadAvatar(file.Object);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(409, status.StatusCode);
    }

    [Fact]
    public async Task CountImages_ReturnsOk_ForCurrentUser()
    {
        _imageService
            .Setup(s => s.GetCountImages(TestFixtures.AccessToken, null))
            .ReturnsAsync(ResponseBuilder.Ok(new CountImage { Count = 2 }));

        var result = await _controller.CountImages();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task CountImages_Returns403_WhenPrivacyDenied_ForOtherUser()
    {
        _imageService
            .Setup(s => s.GetCountImages(TestFixtures.AccessToken, TestFixtures.OtherPersonId))
            .ReturnsAsync(ResponseBuilder.Fail<CountImage>(403, ResponseType.PrivacyDenied));

        var result = await _controller.CountImages(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetPrimaryImages_ReturnsOk_ForCurrentUser()
    {
        var image = new DataImage { ImageId = "img-1", Url = "https://example.com/1.jpg" };
        _imageService
            .Setup(s => s.GetPrimaryImage(TestFixtures.AccessToken, null))
            .ReturnsAsync(ResponseBuilder.Ok(image));

        var result = await _controller.GetPrimaryImages();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetPrimaryImages_Returns404_WhenImageNotFound()
    {
        _imageService
            .Setup(s => s.GetPrimaryImage(TestFixtures.AccessToken, TestFixtures.OtherPersonId))
            .ReturnsAsync(ResponseBuilder.Fail<DataImage>(404, ResponseType.ImageNotFound));

        var result = await _controller.GetPrimaryImages(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task UpdatePrimaryImages_ReturnsOk_WhenServiceSucceeds()
    {
        const string imageId = "img-primary";
        _imageService
            .Setup(s => s.SetImageIsPrimary(TestFixtures.AccessToken, imageId))
            .ReturnsAsync(ResponseBuilder.Ok("ok"));

        var result = await _controller.UpdatePrimaryImages(imageId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteImages_ReturnsOk_WhenServiceSucceeds()
    {
        const string imageId = "img-delete";
        _imageService
            .Setup(s => s.DeleteImage(TestFixtures.AccessToken, imageId))
            .ReturnsAsync(ResponseBuilder.Ok("deleted"));

        var result = await _controller.DeleteImages(imageId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteImages_Returns404_WhenImageNotFound()
    {
        _imageService
            .Setup(s => s.DeleteImage(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.ImageNotFound));

        var result = await _controller.DeleteImages("missing");

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }
}
