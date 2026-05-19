using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class PresenceControllerTests
{
    private readonly Mock<IUserPresenceService> _presenceService = new();
    private readonly Mock<IJwtTokenService> _jwt = new();
    private readonly PresenceController _controller;

    public PresenceControllerTests()
    {
        _controller = new PresenceController(
            TestFixtures.CreateLoggerMock<PresenceController>().Object,
            _presenceService.Object,
            _jwt.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
        JwtAuthTestHelper.SetupValidJwt(_jwt);
    }

    private static UserPresenceResponse CreatePresence(string personId, bool online = true) =>
        new()
        {
            PersonId = personId,
            Status = online ? UserPresenceStatus.Online : UserPresenceStatus.Recently,
            IsOnline = online
        };

    [Fact]
    public async Task GetPresence_ReturnsOk_WhenAuthenticated()
    {
        var presence = CreatePresence(TestFixtures.OtherPersonId);
        _presenceService
            .Setup(s => s.GetPresenceAsync(TestFixtures.OtherPersonId))
            .ReturnsAsync(presence);

        var result = await _controller.GetPresence(TestFixtures.OtherPersonId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetPresence_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);

        var result = await _controller.GetPresence(TestFixtures.OtherPersonId);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetMyPresence_ReturnsOk_WhenAuthenticated()
    {
        var presence = CreatePresence(TestFixtures.PersonId);
        _presenceService
            .Setup(s => s.GetPresenceAsync(TestFixtures.PersonId))
            .ReturnsAsync(presence);

        var result = await _controller.GetMyPresence();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetMyPresence_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);

        var result = await _controller.GetMyPresence();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }
}
