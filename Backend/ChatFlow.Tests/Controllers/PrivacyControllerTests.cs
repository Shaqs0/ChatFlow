using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class PrivacyControllerTests
{
    private readonly Mock<IOtherPersonDataRepository> _repository = new();
    private readonly Mock<IJwtTokenService> _jwt = new();
    private readonly PrivacyController _controller;

    public PrivacyControllerTests()
    {
        _controller = new PrivacyController(
            TestFixtures.CreateLoggerMock<PrivacyController>().Object,
            _repository.Object,
            _jwt.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
        JwtAuthTestHelper.SetupValidJwt(_jwt);
    }

    [Fact]
    public async Task GetMyPrivacySettings_ReturnsOk_WhenAuthenticated()
    {
        var settings = new PrivacySettingsResponse();
        _repository.Setup(r => r.GetPrivacySettings(TestFixtures.PersonId)).ReturnsAsync(settings);

        var result = await _controller.GetMyPrivacySettings();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetMyPrivacySettings_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);

        var result = await _controller.GetMyPrivacySettings();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task UpdateMyPrivacySettings_ReturnsOk_WhenAuthenticated()
    {
        var request = new UpdatePrivacySettingsRequest { DirectMessagesPolicy = PrivacyPolicy.Nobody };
        var settings = new PrivacySettingsResponse { DirectMessagesPolicy = PrivacyPolicy.Nobody };
        _repository
            .Setup(r => r.UpdatePrivacySettings(TestFixtures.PersonId, request))
            .ReturnsAsync(settings);

        var result = await _controller.UpdateMyPrivacySettings(request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UpdateMyPrivacySettings_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);

        var result = await _controller.UpdateMyPrivacySettings(new UpdatePrivacySettingsRequest());

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task BlockUser_ReturnsOk_WhenAuthenticated()
    {
        _repository.Setup(r => r.BlockUser(TestFixtures.PersonId, TestFixtures.OtherPersonId)).Returns(Task.CompletedTask);

        var result = await _controller.BlockUser(TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task BlockUser_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);

        var result = await _controller.BlockUser(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task UnblockUser_ReturnsOk_WhenAuthenticated()
    {
        _repository.Setup(r => r.UnblockUser(TestFixtures.PersonId, TestFixtures.OtherPersonId)).Returns(Task.CompletedTask);

        var result = await _controller.UnblockUser(TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UnblockUser_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);

        var result = await _controller.UnblockUser(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetDirectMessageStatus_ReturnsOk_WhenAuthenticated()
    {
        var status = new ChatPermissionStatusResponse { CanWrite = true };
        _repository
            .Setup(r => r.GetBlockStatus(TestFixtures.PersonId, TestFixtures.OtherPersonId))
            .ReturnsAsync(status);

        var result = await _controller.GetDirectMessageStatus(TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetDirectMessageStatus_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);

        var result = await _controller.GetDirectMessageStatus(TestFixtures.OtherPersonId);

        var statusResult = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, statusResult.StatusCode);
    }
}
