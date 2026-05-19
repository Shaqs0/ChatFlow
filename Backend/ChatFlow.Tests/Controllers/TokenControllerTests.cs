using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class TokenControllerTests
{
    private const string RefreshToken = "test-refresh-token";
    private readonly Mock<ITokenService> _tokenService = new();
    private readonly TokenController _controller;

    public TokenControllerTests()
    {
        _controller = new TokenController(TestFixtures.CreateLoggerMock<TokenController>().Object, _tokenService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext(refreshToken: RefreshToken);
    }

    [Fact]
    public async Task RefreshToken_ReturnsOk_WhenServiceSucceeds()
    {
        _tokenService
            .Setup(s => s.RefreshAccessToken(RefreshToken))
            .ReturnsAsync(ResponseBuilder.Ok(new AuthTokens
            {
                PersonId = TestFixtures.PersonId,
                DeviceId = Guid.NewGuid().ToString(),
                AccessTokenExpiration = DateTime.UtcNow.AddHours(1),
                AccessToken = "new-access",
                RefreshToken = "new-refresh"
            }));

        var result = await _controller.RefreshToken();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task RefreshToken_ReturnsBadRequest_WhenUserAgentMissing()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(
            userAgent: null,
            refreshToken: RefreshToken);

        var result = await _controller.RefreshToken();

        Assert.IsType<BadRequestObjectResult>(result);
        _tokenService.Verify(s => s.RefreshAccessToken(It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task RefreshToken_Returns403_WhenJwtInvalid()
    {
        _tokenService
            .Setup(s => s.RefreshAccessToken(It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<AuthTokens>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.RefreshToken();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task RefreshToken_Returns423_WhenUserBlocked()
    {
        _tokenService
            .Setup(s => s.RefreshAccessToken(It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<AuthTokens>(423, ResponseType.PersonNotFoundOrBlocked));

        var result = await _controller.RefreshToken();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(423, status.StatusCode);
    }
}
