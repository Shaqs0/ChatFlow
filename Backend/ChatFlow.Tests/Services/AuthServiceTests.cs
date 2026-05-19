using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Models.Other;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service;
using ChatFlow.Service.Other;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Identity;
using Moq;
using StackExchange.Redis;

namespace ChatFlow.Tests.Services;

public class AuthServiceTests
{
    private readonly Mock<IAuthRepository> _authRepository = new();
    private readonly Mock<IEncryptionService> _encryption = new();
    private readonly Mock<ISearchRepository> _searchRepository = new();
    private readonly Mock<IOtherPersonDataRepository> _otherPersonDataRepository = new();
    private readonly Mock<IJwtTokenService> _jwtTokenService = new();
    private readonly Mock<IDatabase> _redisDatabase = new();
    private readonly AuthService _service;

    public AuthServiceTests()
    {
        var multiplexer = new Mock<StackExchange.Redis.IConnectionMultiplexer>();
        multiplexer.Setup(m => m.GetDatabase(It.IsAny<int>(), It.IsAny<object>())).Returns(_redisDatabase.Object);
        _redisDatabase
            .Setup(d => d.StringGetAsync(It.IsAny<RedisKey>(), It.IsAny<CommandFlags>()))
            .ReturnsAsync(RedisValue.Null);

        _encryption.Setup(e => e.Encrypt(It.IsAny<string>())).Returns<string>(value => $"enc:{value}");
        _searchRepository.Setup(s => s.CreatePersonAsync(It.IsAny<UserCreated>()))
            .Returns(Task.CompletedTask);
        _otherPersonDataRepository.Setup(r => r.InitializePersonData(It.IsAny<string>())).Returns(Task.CompletedTask);

        var loginAttempts = new LoginAttemptService(multiplexer.Object);
        _service = new AuthService(
            _authRepository.Object,
            _encryption.Object,
            _searchRepository.Object,
            loginAttempts,
            _otherPersonDataRepository.Object,
            _jwtTokenService.Object);
    }

    [Fact]
    public async Task RegistrationUser_ReturnsSuccess_WhenPhoneIsFree()
    {
        var request = new RegistrationUser
        {
            Name = "Ivan",
            Surname = "Ivanov",
            Login = TestFixtures.ValidPhone,
            Password = TestFixtures.ValidPassword
        };

        _authRepository.Setup(r => r.GetUserByPhoneNumberAsync(request.Login)).ReturnsAsync((ChatFlow.Models.DB.Persons?)null);
        _authRepository.Setup(r => r.AddUserAsync(It.IsAny<ChatFlow.Models.DB.Persons>())).ReturnsAsync(true);
        _authRepository.Setup(r => r.AddUserDataAsync(It.IsAny<ChatFlow.Models.DB.DataPersons>())).ReturnsAsync(true);
        _authRepository.Setup(r => r.SaveChangesAsync()).Returns(Task.CompletedTask);

        var result = await _service.RegistrationUserAsync(request, TestFixtures.UserIp);

        Assert.True(result.Successfully);
        Assert.Equal(200, result.Status);
        _authRepository.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task RegistrationUser_Returns400_WhenPasswordTooWeak()
    {
        var request = new RegistrationUser
        {
            Name = "Ivan",
            Surname = "Ivanov",
            Login = TestFixtures.ValidPhone,
            Password = TestFixtures.WeakPassword
        };

        var result = await _service.RegistrationUserAsync(request, TestFixtures.UserIp);

        Assert.False(result.Successfully);
        Assert.Equal(400, result.Status);
        Assert.Equal(ResponseType.InvalidString, result.Type);
        _authRepository.Verify(r => r.AddUserAsync(It.IsAny<ChatFlow.Models.DB.Persons>()), Times.Never);
    }

    [Fact]
    public async Task RegistrationUser_Returns400_WhenPhoneFormatInvalid()
    {
        var request = new RegistrationUser
        {
            Name = "Ivan",
            Surname = "Ivanov",
            Login = "not-a-phone",
            Password = TestFixtures.ValidPassword
        };

        var result = await _service.RegistrationUserAsync(request, TestFixtures.UserIp);

        Assert.False(result.Successfully);
        Assert.Equal(400, result.Status);
        Assert.Equal(ResponseType.PhoneNumberNotValid, result.Type);
    }

    [Fact]
    public async Task RegistrationUser_Returns403_WhenPhoneAlreadyRegistered()
    {
        var request = new RegistrationUser
        {
            Name = "Ivan",
            Surname = "Ivanov",
            Login = TestFixtures.ValidPhone,
            Password = TestFixtures.ValidPassword
        };

        _authRepository
            .Setup(r => r.GetUserByPhoneNumberAsync(request.Login))
            .ReturnsAsync(TestFixtures.CreatePerson(phone: request.Login));

        var result = await _service.RegistrationUserAsync(request, TestFixtures.UserIp);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.PhoneNumberInUse, result.Type);
    }

    [Fact]
    public async Task AuthorizationUser_Returns404_WhenUserNotFound()
    {
        _authRepository.Setup(r => r.GetUserByPhoneNumberAsync(TestFixtures.ValidPhone)).ReturnsAsync((ChatFlow.Models.DB.Persons?)null);

        var result = await _service.AuthorizationUserAsync(
            TestFixtures.ValidPhone,
            TestFixtures.ValidPassword,
            TestFixtures.UserIp,
            TestFixtures.CreateRsaPublicKeyBase64(),
            TestFixtures.UserAgent);

        Assert.False(result.Successfully);
        Assert.Equal(404, result.Status);
        Assert.Equal(ResponseType.PersonNotFound, result.Type);
    }

    [Fact]
    public async Task AuthorizationUser_Returns403_WhenPasswordInvalid()
    {
        var hasher = new PasswordHasher<ChatFlow.Models.DB.Persons>();
        var person = TestFixtures.CreatePerson();
        person.PasswordHash = hasher.HashPassword(person, "AnotherPass1!");

        _authRepository.Setup(r => r.GetUserByPhoneNumberAsync(TestFixtures.ValidPhone)).ReturnsAsync(person);
        _authRepository.Setup(r => r.GetNumberSessionsAsync(person.PersonId)).ReturnsAsync(0);

        var result = await _service.AuthorizationUserAsync(
            TestFixtures.ValidPhone,
            TestFixtures.ValidPassword,
            TestFixtures.UserIp,
            TestFixtures.CreateRsaPublicKeyBase64(),
            TestFixtures.UserAgent);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.InvalidPasswordError, result.Type);
    }

    [Fact]
    public async Task AuthorizationUser_Returns403_WhenAccountBlocked()
    {
        var hasher = new PasswordHasher<ChatFlow.Models.DB.Persons>();
        var person = TestFixtures.CreatePerson(state: AccountState.Blocked);
        person.PasswordHash = hasher.HashPassword(person, TestFixtures.ValidPassword);

        _authRepository.Setup(r => r.GetUserByPhoneNumberAsync(TestFixtures.ValidPhone)).ReturnsAsync(person);

        var result = await _service.AuthorizationUserAsync(
            TestFixtures.ValidPhone,
            TestFixtures.ValidPassword,
            TestFixtures.UserIp,
            TestFixtures.CreateRsaPublicKeyBase64(),
            TestFixtures.UserAgent);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.AccountIsBlocked, result.Type);
    }

    [Fact]
    public async Task AuthorizationUser_Returns400_WhenLoginIsNeitherPhoneNorEmail()
    {
        var result = await _service.AuthorizationUserAsync(
            "invalid-login",
            TestFixtures.ValidPassword,
            TestFixtures.UserIp,
            TestFixtures.CreateRsaPublicKeyBase64(),
            TestFixtures.UserAgent);

        Assert.False(result.Successfully);
        Assert.Equal(400, result.Status);
    }
}
