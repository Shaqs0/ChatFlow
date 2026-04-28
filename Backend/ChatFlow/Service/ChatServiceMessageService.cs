using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;

namespace ChatFlow.Service;

public class ChatServiceMessageService : IChatServiceMessageService
{
    public const string SystemSenderId = "system";

    private readonly IMessageRepository _messageRepository;
    private readonly IWebSocketConnectionManager _connectionManager;
    private readonly ILogger<ChatServiceMessageService> _logger;

    public ChatServiceMessageService(
        IMessageRepository messageRepository,
        IWebSocketConnectionManager connectionManager,
        ILogger<ChatServiceMessageService> logger)
    {
        _messageRepository = messageRepository;
        _connectionManager = connectionManager;
        _logger = logger;
    }

    public async Task<MessageData> SendAsync(
        ChatDocument chat,
        ServiceMessageKind kind,
        string text,
        string? actorPersonId = null,
        string? targetPersonId = null,
        string? secondaryTargetPersonId = null,
        string? entityId = null,
        string? oldValue = null,
        string? newValue = null,
        Dictionary<string, string>? metadata = null,
        IEnumerable<string>? websocketPersonIds = null,
        CancellationToken cancellationToken = default)
    {
        var message = new MessageData
        {
            MessageId = Guid.NewGuid().ToString(),
            ChatId = chat.ChatId,
            Text = text,
            SenderId = SystemSenderId,
            MessageType = MessageStatus.Service,
            Created = DateTime.UtcNow,
            ServiceMessage = new ServiceMessageInfo
            {
                Kind = kind,
                ActorPersonId = actorPersonId,
                TargetPersonId = targetPersonId,
                SecondaryTargetPersonId = secondaryTargetPersonId,
                EntityId = entityId,
                OldValue = oldValue,
                NewValue = newValue,
                Metadata = metadata ?? new Dictionary<string, string>()
            },
            Views = string.IsNullOrWhiteSpace(actorPersonId)
                ? new List<ReadMessage>()
                : new List<ReadMessage>
                {
                    new()
                    {
                        PersonId = actorPersonId,
                        TimeStamp = DateTime.UtcNow
                    }
                }
        };

        await _messageRepository.SaveMessageAsync(message, cancellationToken);

        var recipients = ResolveRecipients(chat, websocketPersonIds);
        _ = _connectionManager.SendMessageToUserAsync(message, recipients);
        _logger.LogInformation("Service message {Kind} created for chat {ChatId}", kind, chat.ChatId);

        return message;
    }

    private static List<ChatUser> ResolveRecipients(ChatDocument chat, IEnumerable<string>? websocketPersonIds)
    {
        if (websocketPersonIds is null)
            return chat.Persons;

        var ids = websocketPersonIds.ToHashSet();
        var knownUsers = chat.Persons.Where(person => ids.Contains(person.PersonId)).ToList();
        var missingUsers = ids
            .Except(knownUsers.Select(user => user.PersonId))
            .Select(id => new ChatUser { PersonId = id, Role = Roles.User });

        knownUsers.AddRange(missingUsers);
        return knownUsers;
    }
}
