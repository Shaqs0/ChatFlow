using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class SessionsControllerTests
{
    private readonly Mock<ISessionService> _sessionService = new();
    private readonly SessionsController _controller;

    public SessionsControllerTests()
    {
        _controller = new SessionsController(TestFixtures.CreateLoggerMock<SessionsController>().Object, _sessionService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task GetSessions_ReturnsOk_WhenServiceSucceeds()
    {
        _sessionService
            .Setup(s => s.GetSessions(TestFixtures.AccessToken))
            .ReturnsAsync(ResponseBuilder.Ok(new DataSession { Count = 1, Sessions = [] }));

        var result = await _controller.GetSessions();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetSessions_Returns403_WhenJwtInvalid()
    {
        _sessionService
            .Setup(s => s.GetSessions(It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<DataSession>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.GetSessions();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task GetSessions_ReturnsEmptyList_WhenNoActiveSessions()
    {
        _sessionService
            .Setup(s => s.GetSessions(TestFixtures.AccessToken))
            .ReturnsAsync(ResponseBuilder.Ok(new DataSession { Count = 0, Sessions = [] }));

        var result = await _controller.GetSessions();

        var ok = Assert.IsType<OkObjectResult>(result);
        var body = Assert.IsType<BaseResponse<string, DataSession>>(ok.Value);
        Assert.Equal(0, body.Data!.Count);
    }

    [Fact]
    public async Task DeleteSessions_ReturnsOk_WhenRevoked()
    {
        _sessionService
            .Setup(s => s.RevokeSession(TestFixtures.AccessToken, null))
            .ReturnsAsync(ResponseBuilder.Ok(new List<RevokeSession>()));

        var result = await _controller.DeleteSessions();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteSessions_Returns403_WhenJwtInvalid()
    {
        _sessionService
            .Setup(s => s.RevokeSession(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<List<RevokeSession>>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.DeleteSessions();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task DeleteSessions_Returns404_WhenNoSessionsFound()
    {
        _sessionService
            .Setup(s => s.RevokeSession(It.IsAny<string>(), null))
            .ReturnsAsync(ResponseBuilder.Fail<List<RevokeSession>>(404, ResponseType.SessionNotFound));

        var result = await _controller.DeleteSessions();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task DeleteSessionById_ReturnsOk_WhenRevoked()
    {
        var sessionId = Guid.NewGuid().ToString();
        _sessionService
            .Setup(s => s.RevokeSession(TestFixtures.AccessToken, sessionId))
            .ReturnsAsync(ResponseBuilder.Ok(new List<RevokeSession>()));

        var result = await _controller.DeleteSessions(sessionId);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteSessionById_Returns403_WhenJwtInvalid()
    {
        _sessionService
            .Setup(s => s.RevokeSession(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<List<RevokeSession>>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.DeleteSessions(Guid.NewGuid().ToString());

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task DeleteSessionById_Returns404_WhenSessionNotFound()
    {
        _sessionService
            .Setup(s => s.RevokeSession(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<List<RevokeSession>>(404, ResponseType.SessionNotFound));

        var result = await _controller.DeleteSessions(Guid.NewGuid().ToString());

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }
}
