using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class ProfileControllerTests
{
    private readonly Mock<IProfileService> _profileService = new();
    private readonly ProfileController _controller;

    public ProfileControllerTests()
    {
        _controller = new ProfileController(TestFixtures.CreateLoggerMock<ProfileController>().Object, _profileService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task GetProfileSummary_Me_ReturnsOk_WhenServiceSucceeds()
    {
        _profileService
            .Setup(s => s.GetSummaryProfileData(TestFixtures.AccessToken, null))
            .ReturnsAsync(ResponseBuilder.Ok(new SummaryDataPerson { Name = "Ivan", Surname = "Ivanov" }));

        var result = await _controller.GetProfileSummary();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetProfileSummary_Me_Returns403_WhenJwtInvalid()
    {
        _profileService
            .Setup(s => s.GetSummaryProfileData(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<SummaryDataPerson>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetProfileSummary();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetProfileSummary_Me_Returns404_WhenPersonNotFound()
    {
        _profileService
            .Setup(s => s.GetSummaryProfileData(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<SummaryDataPerson>(404, ResponseType.PersonNotFound));

        var result = await _controller.GetProfileSummary();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetProfileSummary_ByPersonId_ReturnsOk_WhenServiceSucceeds()
    {
        _profileService
            .Setup(s => s.GetSummaryProfileData(TestFixtures.AccessToken, TestFixtures.OtherPersonId))
            .ReturnsAsync(ResponseBuilder.Ok(new SummaryDataPerson { Name = "Anna", Surname = "Petrova" }));

        var result = await _controller.GetProfileSummary(TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetProfileSummary_ByPersonId_Returns403_WhenJwtInvalid()
    {
        _profileService
            .Setup(s => s.GetSummaryProfileData(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<SummaryDataPerson>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetProfileSummary(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetProfileSummary_ByPersonId_Returns404_WhenPersonNotFound()
    {
        _profileService
            .Setup(s => s.GetSummaryProfileData(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<SummaryDataPerson>(404, ResponseType.PersonNotFound));

        var result = await _controller.GetProfileSummary(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetProfileImages_Me_ReturnsOk_WhenServiceSucceeds()
    {
        _profileService
            .Setup(s => s.GetProfileImages(TestFixtures.AccessToken, null))
            .ReturnsAsync(ResponseBuilder.Ok(new List<DataImage>()));

        var result = await _controller.GetProfileImages();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetProfileImages_Me_Returns403_WhenJwtInvalid()
    {
        _profileService
            .Setup(s => s.GetProfileImages(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<List<DataImage>>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetProfileImages();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetProfileImages_Me_Returns404_WhenPersonNotFound()
    {
        _profileService
            .Setup(s => s.GetProfileImages(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<List<DataImage>>(404, ResponseType.PersonNotFound));

        var result = await _controller.GetProfileImages();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetProfileImages_ByPersonId_ReturnsOk_WhenServiceSucceeds()
    {
        _profileService
            .Setup(s => s.GetProfileImages(TestFixtures.AccessToken, TestFixtures.OtherPersonId))
            .ReturnsAsync(ResponseBuilder.Ok(new List<DataImage>()));

        var result = await _controller.GetProfileImages(TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetProfileImages_ByPersonId_Returns403_WhenPrivacyDenied()
    {
        _profileService
            .Setup(s => s.GetProfileImages(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<List<DataImage>>(403, ResponseType.PrivacyDenied));

        var result = await _controller.GetProfileImages(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetProfileImages_ByPersonId_Returns404_WhenPersonNotFound()
    {
        _profileService
            .Setup(s => s.GetProfileImages(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<List<DataImage>>(404, ResponseType.PersonNotFound));

        var result = await _controller.GetProfileImages(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetFullProfile_Me_ReturnsOk_WhenServiceSucceeds()
    {
        _profileService
            .Setup(s => s.GetProfileData(TestFixtures.AccessToken, null))
            .ReturnsAsync(ResponseBuilder.Ok(new DataPerson { Name = "Ivan", Surname = "Ivanov" }));

        var result = await _controller.GetFullProfile();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetFullProfile_Me_Returns403_WhenJwtInvalid()
    {
        _profileService
            .Setup(s => s.GetProfileData(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<DataPerson>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetFullProfile();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetFullProfile_Me_Returns404_WhenPersonNotFound()
    {
        _profileService
            .Setup(s => s.GetProfileData(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<DataPerson>(404, ResponseType.PersonNotFound));

        var result = await _controller.GetFullProfile();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task GetFullProfile_ByPersonId_ReturnsOk_WhenServiceSucceeds()
    {
        _profileService
            .Setup(s => s.GetProfileData(TestFixtures.AccessToken, TestFixtures.OtherPersonId))
            .ReturnsAsync(ResponseBuilder.Ok(new DataPerson { Name = "Anna", Surname = "Petrova" }));

        var result = await _controller.GetFullProfile(TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetFullProfile_ByPersonId_Returns403_WhenJwtInvalid()
    {
        _profileService
            .Setup(s => s.GetProfileData(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<DataPerson>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetFullProfile(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetFullProfile_ByPersonId_Returns404_WhenPersonNotFound()
    {
        _profileService
            .Setup(s => s.GetProfileData(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<DataPerson>(404, ResponseType.PersonNotFound));

        var result = await _controller.GetFullProfile(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task UpdateProfile_ReturnsOk_WhenServiceSucceeds()
    {
        var profile = new Profile { Name = "Ivan", Surname = "Ivanov", Tag = "ivan_i" };
        _profileService
            .Setup(s => s.UpdateProfileData(TestFixtures.AccessToken, profile))
            .ReturnsAsync(ResponseBuilder.Ok("updated", "Профиль обновлен"));

        var result = await _controller.UpdateProfile(profile);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UpdateProfile_Returns403_WhenJwtInvalid()
    {
        var profile = new Profile { Name = "Ivan", Surname = "Ivanov" };
        _profileService
            .Setup(s => s.UpdateProfileData(It.IsAny<string>(), It.IsAny<Profile>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.UpdateProfile(profile);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task UpdateProfile_Returns409_WhenTagInUse()
    {
        var profile = new Profile { Name = "Ivan", Surname = "Ivanov", Tag = "taken" };
        _profileService
            .Setup(s => s.UpdateProfileData(It.IsAny<string>(), It.IsAny<Profile>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(409, ResponseType.TagAlreadyExists));

        var result = await _controller.UpdateProfile(profile);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(409, status.StatusCode);
    }
}
