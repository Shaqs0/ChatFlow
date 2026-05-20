using ChatFlow.Models.DB.Other;

namespace ChatFlow.Service.Other;

public static class InviteJoinRules
{
    /// <summary>
    /// Квота исчерпана, если задан положительный лимит и текущее число вступивших его достигло.
    /// <c>MaxPersonInInvite</c> null или 0 — без ограничения по количеству.
    /// </summary>
    public static bool IsQuotaExhausted(GroupChatDocument group)
    {
        var maxPersons = group.MaxPersonInInvite;
        if (maxPersons is null or <= 0)
            return false;

        var current = group.CurrentPersonInInvite ?? 0;
        return current >= maxPersons.Value;
    }
}
