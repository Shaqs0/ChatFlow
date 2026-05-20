using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Service.Other;

namespace ChatFlow.Tests.Service.Other;

public class InviteJoinRulesTests
{
    [Fact]
    public void IsQuotaExhausted_ReturnsFalse_WhenMaxPersonIsZeroAndExpiresSet()
    {
        var group = new GroupChatDocument
        {
            ChatId = "chat-1",
            Type = ChatType.Group,
            ExpiresInviteCode = DateTime.UtcNow.AddDays(1),
            MaxPersonInInvite = 0,
            CurrentPersonInInvite = 0
        };

        Assert.False(InviteJoinRules.IsQuotaExhausted(group));
    }

    [Fact]
    public void IsQuotaExhausted_ReturnsFalse_WhenMaxPersonIsNull()
    {
        var group = new GroupChatDocument
        {
            ChatId = "chat-1",
            Type = ChatType.Group,
            MaxPersonInInvite = null,
            CurrentPersonInInvite = 100
        };

        Assert.False(InviteJoinRules.IsQuotaExhausted(group));
    }

    [Fact]
    public void IsQuotaExhausted_ReturnsTrue_WhenLimitReached()
    {
        var group = new GroupChatDocument
        {
            ChatId = "chat-1",
            Type = ChatType.Group,
            MaxPersonInInvite = 5,
            CurrentPersonInInvite = 5
        };

        Assert.True(InviteJoinRules.IsQuotaExhausted(group));
    }

    [Fact]
    public void IsQuotaExhausted_ReturnsFalse_WhenBelowLimit()
    {
        var group = new GroupChatDocument
        {
            ChatId = "chat-1",
            Type = ChatType.Group,
            MaxPersonInInvite = 5,
            CurrentPersonInInvite = 4
        };

        Assert.False(InviteJoinRules.IsQuotaExhausted(group));
    }
}
