using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using Microsoft.EntityFrameworkCore;
using Moq;

namespace ChatFlow.Tests.Repositories;

[Collection("MongoIntegration")]
public class ChatRepositoryTests : IDisposable
{
    private readonly MongoRepositoryFixture _mongo;
    private readonly ChatFlow.ApplicationContext _context;
    private readonly ChatRepository _repository;

    public ChatRepositoryTests(MongoRepositoryFixture mongo)
    {
        _mongo = mongo;
        _mongo.Client.DropDatabase("ChatData");
        _context = InMemoryDbContextFactory.Create($"chat-repo-{Guid.NewGuid()}");
        var (multiplexer, _) = TestFixtures.CreateRedisMultiplexer();

        _repository = new ChatRepository(
            TestFixtures.CreateLoggerMock<ChatRepository>().Object,
            _context,
            multiplexer.Object,
            _mongo.Client,
            new PassThroughRedisCacheService());
    }

    [Fact]
    public async Task PersonExistAsync_ReturnsTrue_WhenUserInDatabase()
    {
        var person = TestFixtures.CreatePerson(personId: Guid.NewGuid().ToString(), phone: "+79161110001");
        _context.Persons.Add(person);
        await _context.SaveChangesAsync();

        var exists = await _repository.PersonExistAsync(person.PersonId);

        Assert.True(exists);
    }

    [Fact]
    public async Task PersonExistAsync_ReturnsFalse_WhenUserMissing()
    {
        var exists = await _repository.PersonExistAsync(Guid.NewGuid().ToString());

        Assert.False(exists);
    }

    [Fact]
    public async Task GetExistingPersonsAsync_ReturnsOnlyExistingIds()
    {
        var id1 = Guid.NewGuid().ToString();
        var id2 = Guid.NewGuid().ToString();
        _context.Persons.Add(TestFixtures.CreatePerson(personId: id1, phone: "+79161110002"));
        await _context.SaveChangesAsync();

        var result = await _repository.GetExistingPersonsAsync([id1, id2, Guid.NewGuid().ToString()]);

        Assert.Single(result);
        Assert.Contains(id1, result);
    }

    [Fact]
    public async Task CreatePrivateChatAsync_CreatesChat_AndGetPrivateChatIdFindsIt()
    {
        var user1 = Guid.NewGuid().ToString();
        var user2 = Guid.NewGuid().ToString();

        var chat = await _repository.CreatePrivateChatAsync(user1, user2);

        Assert.Equal(ChatType.Private, chat.Type);
        Assert.Equal(2, chat.Persons.Count);

        var loaded = await _repository.GetChat(chat.ChatId);
        Assert.NotNull(loaded);

        var chatId = await _repository.GetPrivateChatIdAsync(user1, user2);
        Assert.Equal(chat.ChatId, chatId);
    }

    [Fact]
    public async Task GetPrivateChatIdAsync_ReturnsNull_WhenChatDoesNotExist()
    {
        var chatId = await _repository.GetPrivateChatIdAsync(Guid.NewGuid().ToString(), Guid.NewGuid().ToString());

        Assert.Null(chatId);
    }

    [Fact]
    public async Task CreateGroupChatAsync_AddsOwnerAndMembers()
    {
        var ownerId = Guid.NewGuid().ToString();
        var memberId = Guid.NewGuid().ToString();

        var chat = await _repository.CreateGroupChatAsync(
            "Test Group",
            ownerId,
            [memberId],
            ChatType.Group,
            GroupTypeChat.Pub);

        Assert.Equal("Test Group", chat.Title);
        Assert.Equal(2, chat.Persons.Count);
        Assert.Contains(chat.Persons, p => p.PersonId == ownerId && p.Role == Roles.Owner);
        Assert.Contains(chat.Persons, p => p.PersonId == memberId);
    }

    [Fact]
    public async Task GetChat_ReturnsChat_WhenExists()
    {
        var chat = await _repository.CreateGroupChatAsync(
            "Lookup",
            Guid.NewGuid().ToString(),
            [],
            ChatType.Group,
            GroupTypeChat.Pub);

        var loaded = await _repository.GetChat(chat.ChatId);

        Assert.NotNull(loaded);
        Assert.Equal(chat.ChatId, loaded!.ChatId);
    }

    [Fact]
    public async Task AddPersonToGroupChat_AddsMember_IdempotentlyOnRepeat()
    {
        var ownerId = Guid.NewGuid().ToString();
        var memberId = Guid.NewGuid().ToString();
        var chat = await _repository.CreateGroupChatAsync(
            "Add member",
            ownerId,
            [],
            ChatType.Group,
            GroupTypeChat.Pub);

        var (afterAdd, addedFirst) = await _repository.AddPersonToGroupChat(chat.ChatId, memberId);
        var (_, addedSecond) = await _repository.AddPersonToGroupChat(chat.ChatId, memberId);

        Assert.True(addedFirst);
        Assert.False(addedSecond);
        Assert.Single(afterAdd.Persons, p => p.PersonId == memberId);
    }

    [Fact]
    public async Task CreateFavoritesChatAsync_CreatesFavoritesChat()
    {
        var personId = Guid.NewGuid().ToString();

        var chat = await _repository.CreateFavoritesChatAsync(personId);

        Assert.Equal(ChatType.Favorites, chat.Type);
        var favoritesId = await _repository.GetFavoritesChatIdAsync(personId);
        Assert.Equal(chat.ChatId, favoritesId);
    }

    public void Dispose() => _context.Dispose();
}
