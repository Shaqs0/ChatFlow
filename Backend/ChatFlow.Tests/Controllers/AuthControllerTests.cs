using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class AuthControllerTests
{
    private readonly Mock<IAuthService> _authService = new();
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _controller = new AuthController(TestFixtures.CreateLoggerMock<AuthController>().Object, _authService.Object);
    }

    [Fact]
    public async Task RegistrationUser_ReturnsOk_WhenServiceSucceeds()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(accessToken: null);
        var request = CreateRegistrationRequest();

        _authService
            .Setup(s => s.RegistrationUserAsync(request, TestFixtures.UserIp))
            .ReturnsAsync(new BaseResponse<string, string>
            {
                Successfully = true,
                Status = 200,
                Message = "Пользователь успешно создан",
                Data = "Успешно",
                Type = ResponseType.Ok
            });

        var result = await _controller.RegistrationUser(request);

        var ok = Assert.IsType<OkObjectResult>(result);
        var body = Assert.IsType<BaseResponse<string, string>>(ok.Value);
        Assert.True(body.Successfully);
    }

    [Fact]
    public async Task RegistrationUser_ReturnsBadRequest_WhenUserAgentMissing()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(userAgent: null);
        var request = CreateRegistrationRequest();

        var result = await _controller.RegistrationUser(request);

        Assert.IsType<BadRequestObjectResult>(result);
        _authService.Verify(s => s.RegistrationUserAsync(It.IsAny<RegistrationUser>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task RegistrationUser_Returns406_WhenIpCannotBeResolved()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(ip: null);
        var request = CreateRegistrationRequest();

        var result = await _controller.RegistrationUser(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(406, status.StatusCode);
        _authService.Verify(s => s.RegistrationUserAsync(It.IsAny<RegistrationUser>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task RegistrationUser_ReturnsServiceStatus_WhenPhoneAlreadyUsed()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(accessToken: null);
        var request = CreateRegistrationRequest();

        _authService
            .Setup(s => s.RegistrationUserAsync(request, TestFixtures.UserIp))
            .ReturnsAsync(new BaseResponse<string, string>
            {
                Successfully = false,
                Status = 403,
                Type = ResponseType.PhoneNumberInUse,
                Message = "Данный номер телефона занят"
            });

        var result = await _controller.RegistrationUser(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task AuthorizationUser_ReturnsOk_WhenServiceSucceeds()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(accessToken: null);
        var request = CreateAuthRequest();

        _authService
            .Setup(s => s.AuthorizationUserAsync(
                request.Login,
                request.Password,
                TestFixtures.UserIp,
                request.PublicKey,
                TestFixtures.UserAgent,
                request.RefreshToken))
            .ReturnsAsync(ResponseBuilder.Ok(new AuthTokens
            {
                AccessToken = "access",
                RefreshToken = "refresh",
                PersonId = TestFixtures.PersonId,
                DeviceId = Guid.NewGuid().ToString(),
                AccessTokenExpiration = DateTime.UtcNow.AddHours(1)
            }));

        var result = await _controller.AuthorizationUser(request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task AuthorizationUser_ReturnsBadRequest_WhenUserAgentMissing()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(userAgent: null);
        var request = CreateAuthRequest();

        var result = await _controller.AuthorizationUser(request);

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task AuthorizationUser_Returns404_WhenUserNotFound()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(accessToken: null);
        var request = CreateAuthRequest();

        _authService
            .Setup(s => s.AuthorizationUserAsync(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string?>()))
            .ReturnsAsync(ResponseBuilder.Fail<AuthTokens>(404, ResponseType.PersonNotFound));

        var result = await _controller.AuthorizationUser(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    private static RegistrationUser CreateRegistrationRequest() => new()
    {
        Name = "Ivan",
        Surname = "Ivanov",
        Login = TestFixtures.ValidPhone,
        Password = TestFixtures.ValidPassword
    };

    private static AuthUser CreateAuthRequest() => new()
    {
        Login = TestFixtures.ValidPhone,
        Password = TestFixtures.ValidPassword,
        PublicKey = TestFixtures.CreateRsaPublicKeyBase64()
    };
}
