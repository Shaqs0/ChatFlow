using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class AccountControllerTests
{
    private readonly Mock<IAccountService> _accountService = new();
    private readonly AccountController _controller;

    public AccountControllerTests()
    {
        _controller = new AccountController(
            TestFixtures.CreateLoggerMock<AuthController>().Object,
            _accountService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task UpdatePhoneNumber_ReturnsOk_WhenServiceSucceeds()
    {
        var request = new UpdatePhoneRequest { PhoneNumber = "+79160000001" };
        _accountService
            .Setup(s => s.UpdateNumberPhone(TestFixtures.AccessToken, request.PhoneNumber))
            .ReturnsAsync(ResponseBuilder.Ok("updated"));

        var result = await _controller.UpdatePhoneNumber(request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UpdatePhoneNumber_Returns403_WhenPhoneInUse()
    {
        var request = new UpdatePhoneRequest { PhoneNumber = TestFixtures.ValidPhone };
        _accountService
            .Setup(s => s.UpdateNumberPhone(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.PhoneNumberInUse));

        var result = await _controller.UpdatePhoneNumber(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task UpdatePhoneNumber_Returns404_WhenPersonNotFound()
    {
        var request = new UpdatePhoneRequest { PhoneNumber = "+79160000002" };
        _accountService
            .Setup(s => s.UpdateNumberPhone(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(404, ResponseType.PersonNotFound));

        var result = await _controller.UpdatePhoneNumber(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(404, status.StatusCode);
    }

    [Fact]
    public async Task UpdatePassword_ReturnsOk_WhenServiceSucceeds()
    {
        var request = new UpdatePassword { OldPassword = "old", NewPassword = "new" };
        _accountService
            .Setup(s => s.UpdatePassword(TestFixtures.AccessToken, request.OldPassword, request.NewPassword, TestFixtures.UserIp))
            .ReturnsAsync(ResponseBuilder.Ok("ok"));

        var result = await _controller.UpdatePassword(request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task UpdatePassword_Returns406_WhenIpMissing()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(ip: null);
        var request = new UpdatePassword { OldPassword = "old", NewPassword = "new" };

        var result = await _controller.UpdatePassword(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(406, status.StatusCode);
    }

    [Fact]
    public async Task UpdatePassword_Returns403_WhenInvalidPassword()
    {
        var request = new UpdatePassword { OldPassword = "wrong", NewPassword = "new" };
        _accountService
            .Setup(s => s.UpdatePassword(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(403, ResponseType.InvalidPasswordError));

        var result = await _controller.UpdatePassword(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task Exit_ReturnsOk_WhenServiceSucceeds()
    {
        _accountService
            .Setup(s => s.ExitTheSession(TestFixtures.AccessToken))
            .ReturnsAsync(ResponseBuilder.Ok(new RevokeSession { SessionId = "session-1" }));

        var result = await _controller.Exit();

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task Exit_Returns403_WhenJwtInvalid()
    {
        _accountService
            .Setup(s => s.ExitTheSession(It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<RevokeSession>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.Exit();

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task DeleteAccount_ReturnsOk_WhenServiceSucceeds()
    {
        var request = new CheckPassword { Password = TestFixtures.ValidPassword };
        _accountService
            .Setup(s => s.DeleteAccount(TestFixtures.AccessToken, request.Password, TestFixtures.UserIp))
            .ReturnsAsync(ResponseBuilder.Ok("deleted"));

        var result = await _controller.DeleteAccount(request);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task DeleteAccount_Returns406_WhenIpMissing()
    {
        _controller.ControllerContext = TestFixtures.CreateControllerContext(ip: null);
        var request = new CheckPassword { Password = TestFixtures.ValidPassword };

        var result = await _controller.DeleteAccount(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(406, status.StatusCode);
    }

    [Fact]
    public async Task DeleteAccount_Returns429_WhenTooManyAttempts()
    {
        var request = new CheckPassword { Password = "wrong" };
        _accountService
            .Setup(s => s.DeleteAccount(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<string>(429, ResponseType.TooManyRequests));

        var result = await _controller.DeleteAccount(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(429, status.StatusCode);
    }
}
