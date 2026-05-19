using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using Mongo2Go;
using MongoDB.Driver;

namespace ChatFlow.Tests.Repositories;

public class MessageRepositoryTests : IDisposable
{
    private readonly MongoDbRunner _runner;
    private readonly MessageRepository _repository;
    private readonly IMongoClient _client;

    public MessageRepositoryTests()
    {
        _runner = MongoDbRunner.Start();
        _client = new MongoClient(_runner.ConnectionString);
        _repository = new MessageRepository(
            _client,
            TestFixtures.CreateLoggerMock<MessageRepository>().Object,
            new PassThroughRedisCacheService());
    }

    [Fact]
    public async Task SaveMessageAsync_AndGetMessageByIdAsync_ReturnSavedMessage()
    {
        var chat = TestFixtures.CreateGroupChat();
        await SeedChatAsync(chat);

        var message = TestFixtures.CreateMessage(chatId: chat.ChatId, senderId: TestFixtures.PersonId);
        await _repository.SaveMessageAsync(message, CancellationToken.None);

        var loaded = await _repository.GetMessageByIdAsync(chat.ChatId, message.MessageId, TestFixtures.PersonId);

        Assert.NotNull(loaded);
        Assert.Equal(message.Text, loaded!.Text);
    }

    [Fact]
    public async Task GetMessagesByChatIdAsync_ReturnsMessages_WithPagination()
    {
        var chat = TestFixtures.CreateGroupChat(chatId: Guid.NewGuid().ToString());
        await SeedChatAsync(chat);

        for (var i = 0; i < 3; i++)
        {
            var message = TestFixtures.CreateMessage(
                chatId: chat.ChatId,
                messageId: Guid.NewGuid().ToString(),
                senderId: TestFixtures.PersonId);
            message.Text = $"Message {i}";
            await _repository.SaveMessageAsync(message, CancellationToken.None);
        }

        var (messages, totalCount) = await _repository.GetMessagesByChatIdAsync(
            chat.ChatId,
            limit: 2,
            offset: 0,
            TestFixtures.PersonId);

        Assert.Equal(3, totalCount);
        Assert.Equal(2, messages.Count);
    }

    [Fact]
    public async Task DeleteMessageAndReturnAsync_RemovesMessage()
    {
        var chat = TestFixtures.CreateGroupChat(chatId: Guid.NewGuid().ToString());
        await SeedChatAsync(chat);
        var message = TestFixtures.CreateMessage(chatId: chat.ChatId);
        await _repository.SaveMessageAsync(message, CancellationToken.None);

        var deleted = await _repository.DeleteMessageAndReturnAsync(chat.ChatId, message.MessageId);

        Assert.NotNull(deleted);
        var loaded = await _repository.GetMessageByIdAsync(chat.ChatId, message.MessageId, TestFixtures.PersonId);
        Assert.Null(loaded);
    }

    public void Dispose()
    {
        _runner.Dispose();
    }

    private async Task SeedChatAsync(GroupChatDocument chat)
    {
        var chatDb = _client.GetDatabase("ChatData");
        await chatDb.GetCollection<ChatDocument>("chats").InsertOneAsync(chat);
    }
}
