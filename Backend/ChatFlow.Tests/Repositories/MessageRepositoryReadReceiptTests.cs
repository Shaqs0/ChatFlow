using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Repository;
using ChatFlow.Service.Other;
using ChatFlow.Tests.Helpers;
using Mongo2Go;
using MongoDB.Driver;

namespace ChatFlow.Tests.Repositories;

public class MessageRepositoryReadReceiptTests : IDisposable
{
    private readonly MongoDbRunner _runner;
    private readonly FakeRedisCacheService _cache = new();
    private readonly MessageRepository _repository;

    public MessageRepositoryReadReceiptTests()
    {
        _runner = MongoDbRunner.Start();
        _repository = new MessageRepository(
            new MongoClient(_runner.ConnectionString),
            TestFixtures.CreateLoggerMock<MessageRepository>().Object,
            _cache);
    }

    [Fact]
    public async Task TryAddReadReceiptAsync_InvalidatesUnreadCache()
    {
        var chat = TestFixtures.CreateGroupChat(chatId: Guid.NewGuid().ToString());
        await SeedChatAsync(chat);

        var message = TestFixtures.CreateMessage(
            chatId: chat.ChatId,
            senderId: TestFixtures.PersonId,
            messageId: Guid.NewGuid().ToString());
        await _repository.SaveMessageAsync(message, CancellationToken.None);

        var unreadKey = CacheKeys.UnreadCount(chat.ChatId, TestFixtures.OtherPersonId);
        _cache.Seed(unreadKey, 1);

        var added = await _repository.TryAddReadReceiptAsync(
            chat.ChatId,
            message.MessageId,
            new ReadMessage { PersonId = TestFixtures.OtherPersonId, TimeStamp = DateTime.UtcNow });

        Assert.True(added);
        _cache.SnapshotRemovals();
        Assert.Contains($"{CacheKeys.Prefix}:msg:unread:{chat.ChatId}:*", _cache.RemovedPatterns);
        Assert.DoesNotContain(unreadKey, _cache.RemovedKeys); // pattern delete, not single key in RemovedKeys list from RemoveAsync pattern

        var unread = await _repository.GetUnReadMessageViewAsync(chat.ChatId, TestFixtures.OtherPersonId);
        Assert.Equal(0, unread);
    }

    [Fact]
    public async Task UpdateMessageAsync_InvalidatesUnreadAndViewsCache_WhenViewsChange()
    {
        var chat = TestFixtures.CreateGroupChat(chatId: Guid.NewGuid().ToString());
        await SeedChatAsync(chat);

        var message = TestFixtures.CreateMessage(
            chatId: chat.ChatId,
            senderId: TestFixtures.PersonId,
            messageId: Guid.NewGuid().ToString());
        message.Views.Add(new ReadMessage { PersonId = TestFixtures.OtherPersonId, TimeStamp = DateTime.UtcNow });
        await _repository.SaveMessageAsync(message, CancellationToken.None);

        _cache.Seed(CacheKeys.UnreadCount(chat.ChatId, TestFixtures.OtherPersonId), 5);
        _cache.Seed(CacheKeys.MessageViews(chat.ChatId, message.MessageId), 0);

        var updated = (MessageData)message.Clone();
        updated.Text = "edited";

        var success = await _repository.UpdateMessageAsync(updated);

        Assert.True(success);
        _cache.SnapshotRemovals();
        Assert.Contains(CacheKeys.MessageViews(chat.ChatId, message.MessageId), _cache.RemovedKeys);
        Assert.Contains($"{CacheKeys.Prefix}:msg:unread:{chat.ChatId}:*", _cache.RemovedPatterns);
    }

    [Fact]
    public async Task GetUnReadMessageViewAsync_IgnoresMessagesBeforeClearHistory()
    {
        var chatId = Guid.NewGuid().ToString();
        var chat = TestFixtures.CreateGroupChat(chatId: chatId);
        chat.ClearedMessagesForUsers[TestFixtures.OtherPersonId] = DateTime.UtcNow;
        await SeedChatAsync(chat);

        var oldMessage = TestFixtures.CreateMessage(
            chatId: chatId,
            senderId: TestFixtures.PersonId,
            messageId: Guid.NewGuid().ToString());
        oldMessage.Created = DateTime.UtcNow.AddHours(-2);
        await _repository.SaveMessageAsync(oldMessage, CancellationToken.None);

        var newMessage = TestFixtures.CreateMessage(
            chatId: chatId,
            senderId: TestFixtures.PersonId,
            messageId: Guid.NewGuid().ToString());
        newMessage.Created = DateTime.UtcNow;
        await _repository.SaveMessageAsync(newMessage, CancellationToken.None);

        var unread = await _repository.GetUnReadMessageViewAsync(chatId, TestFixtures.OtherPersonId);

        Assert.Equal(1, unread);
    }

    public void Dispose() => _runner.Dispose();

    private async Task SeedChatAsync(GroupChatDocument chat)
    {
        var chatDb = new MongoClient(_runner.ConnectionString).GetDatabase("ChatData");
        await chatDb.GetCollection<ChatDocument>("chats").InsertOneAsync(chat);
    }
}
