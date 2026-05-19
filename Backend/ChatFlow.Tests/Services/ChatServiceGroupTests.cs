using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Moq;

namespace ChatFlow.Tests.Services;

public class ChatServiceGroupTests
{
    private readonly Mock<IJwtTokenService> _jwtTokenService = new();
    private readonly Mock<IChatRepository> _chatRepository = new();
    private readonly Mock<IOtherPersonDataRepository> _otherPersonDataRepository = new();
    private readonly Mock<ISearchRepository> _searchRepository = new();
    private readonly Mock<IWebSocketConnectionManager> _webSocketManager = new();
    private readonly Mock<IChatServiceMessageService> _serviceMessageService = new();
    private readonly ChatService _service;

    public ChatServiceGroupTests()
    {
        _jwtTokenService
            .Setup(j => j.GetJwtTokenData(TestFixtures.AccessToken))
            .Returns(TestFixtures.CreateJwtTokenData());
        _jwtTokenService
            .Setup(j => j.ValidateJwtAccessToken(It.IsAny<ChatFlow.Models.Other.JwtTokenData>()))
            .ReturnsAsync(true);

        _webSocketManager
            .Setup(w => w.SendMessageCreateGroupChat(It.IsAny<string>(), It.IsAny<List<string>>()))
            .Returns(Task.CompletedTask);
        _searchRepository
            .Setup(s => s.CreateGroupAsync(It.IsAny<ChatDocument>()))
            .Returns(Task.CompletedTask);
        _serviceMessageService
            .Setup(s => s.SendAsync(
                It.IsAny<ChatDocument>(),
                It.IsAny<ServiceMessageKind>(),
                It.IsAny<string>(),
                It.IsAny<string?>(),
                It.IsAny<string?>(),
                It.IsAny<string?>(),
                It.IsAny<string?>(),
                It.IsAny<string?>(),
                It.IsAny<string?>(),
                It.IsAny<Dictionary<string, string>?>(),
                It.IsAny<IEnumerable<string>?>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(TestFixtures.CreateMessage());

        _service = new ChatService(
            TestFixtures.CreateLoggerMock<ChatService>().Object,
            _chatRepository.Object,
            _jwtTokenService.Object,
            new Mock<IProfileRepository>().Object,
            _webSocketManager.Object,
            new Mock<IMessageRepository>().Object,
            new Mock<IMessageService>().Object,
            _searchRepository.Object,
            new Mock<IS3Service>().Object,
            _otherPersonDataRepository.Object,
            new PassThroughRedisCacheService(),
            new Mock<IUserPresenceService>().Object,
            _serviceMessageService.Object);
    }

    [Fact]
    public async Task CreateGroupChat_ReturnsOk_WhenAllMembersExist()
    {
        var members = new List<string> { TestFixtures.OtherPersonId };
        var createdChat = TestFixtures.CreateGroupChat(memberIds: members.ToArray());

        _chatRepository.Setup(r => r.GetExistingPersonsAsync(members)).ReturnsAsync(members);
        _otherPersonDataRepository
            .Setup(r => r.GetFirstGroupInviteDeniedTargetAsync(TestFixtures.PersonId, members))
            .ReturnsAsync((string?)null);
        _chatRepository
            .Setup(r => r.CreateGroupChatAsync("Team", TestFixtures.PersonId, members, ChatType.Group, GroupTypeChat.Pub))
            .ReturnsAsync(createdChat);

        var result = await _service.CreateGroupChat(TestFixtures.AccessToken, "Team", members, GroupTypeChat.Pub);

        Assert.True(result.Successfully);
        Assert.Equal(200, result.Status);
        Assert.Equal(createdChat.ChatId, result.Data!.ChatId);
    }

    [Fact]
    public async Task CreateGroupChat_Returns400_WhenMoreThan200Members()
    {
        var members = Enumerable.Range(0, 201).Select(i => Guid.NewGuid().ToString()).ToList();

        var result = await _service.CreateGroupChat(TestFixtures.AccessToken, "Huge", members, GroupTypeChat.Pub);

        Assert.False(result.Successfully);
        Assert.Equal(400, result.Status);
        Assert.Equal(ResponseType.MistakeLotOfPeople, result.Type);
    }

    [Fact]
    public async Task CreateGroupChat_Returns404_WhenSomeMembersMissing()
    {
        var members = new List<string> { TestFixtures.OtherPersonId, "missing-user" };
        _chatRepository.Setup(r => r.GetExistingPersonsAsync(members)).ReturnsAsync(new List<string> { TestFixtures.OtherPersonId });
        _otherPersonDataRepository
            .Setup(r => r.GetFirstGroupInviteDeniedTargetAsync(TestFixtures.PersonId, members))
            .ReturnsAsync((string?)null);

        var result = await _service.CreateGroupChat(TestFixtures.AccessToken, "Team", members, GroupTypeChat.Pub);

        Assert.False(result.Successfully);
        Assert.Equal(404, result.Status);
        Assert.Equal(ResponseType.MissingPersons, result.Type);
    }

    [Fact]
    public async Task CreateGroupChat_Returns403_WhenInviteDeniedByPrivacy()
    {
        var members = new List<string> { TestFixtures.OtherPersonId };
        _chatRepository.Setup(r => r.GetExistingPersonsAsync(members)).ReturnsAsync(members);
        _otherPersonDataRepository
            .Setup(r => r.GetFirstGroupInviteDeniedTargetAsync(TestFixtures.PersonId, members))
            .ReturnsAsync(TestFixtures.OtherPersonId);

        var result = await _service.CreateGroupChat(TestFixtures.AccessToken, "Team", members, GroupTypeChat.Pub);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.PrivacyDenied, result.Type);
    }

    [Fact]
    public async Task CreateGroupChat_Returns403_WhenJwtInvalid()
    {
        _jwtTokenService
            .Setup(j => j.ValidateJwtAccessToken(It.IsAny<ChatFlow.Models.Other.JwtTokenData>()))
            .ReturnsAsync(false);

        var result = await _service.CreateGroupChat(TestFixtures.AccessToken, "Team", [], GroupTypeChat.Pub);

        Assert.False(result.Successfully);
        Assert.Equal(403, result.Status);
        Assert.Equal(ResponseType.JwtTokenVerificationFailed, result.Type);
    }
}
