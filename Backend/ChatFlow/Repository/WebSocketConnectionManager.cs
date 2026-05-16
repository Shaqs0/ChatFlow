using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Response;
using ChatFlow.Monitoring;
using ChatFlow.Repository.Interfaces;

namespace ChatFlow.Repository;

public class WebSocketConnectionManager(ILogger<WebSocketConnectionManager> logger) : IWebSocketConnectionManager
{
    private readonly ConcurrentDictionary<string, ConcurrentDictionary<string, WebSocket>> _connections = new();
    
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) }
    };

    public void AddConnection(PersonRegion region, string personId, string sessionId, WebSocket socket)
    {
        MetricsRegistry.TotalActiveConnections
            .Inc();
        
        MetricsRegistry.ActiveConnectionsByGeo
            .WithLabels(region.Country, region.City, region.Latitude, region.Longitude)
            .Inc();

        if (!_connections.ContainsKey(personId))
            _connections[personId] = new ConcurrentDictionary<string, WebSocket>();
            
        var sessions = _connections[personId];
        if (!sessions.ContainsKey(sessionId))
            sessions[sessionId] = socket;
    }

    public async Task RemoveConnection(PersonRegion region, string personId, string sessionId)
    {
        if (_connections.TryGetValue(personId, out var sessions) && 
            sessions.TryRemove(sessionId, out var session))
        {
            if (sessions.IsEmpty)
                _connections.TryRemove(personId, out _);
    
            try
            {
                if (session.State == WebSocketState.Open || session.State == WebSocketState.CloseReceived)
                    await session.CloseAsync(WebSocketCloseStatus.NormalClosure, "Closed", CancellationToken.None);
            }
            catch (Exception error)
            {
                logger.LogError(error, $"Не удалось закрыть соединение для пользователя: {personId}");
            }

            MetricsRegistry.TotalActiveConnections
                .Dec();
            
            MetricsRegistry.ActiveConnectionsByGeo
                .WithLabels(region.Country, region.City, region.Latitude, region.Longitude)
                .Inc();
        }
    }
    
    public async Task RemoveConnection(string personId, string sessionId)
    {
        if (_connections.TryGetValue(personId, out var sessions) && 
            sessions.TryRemove(sessionId, out var session))
        {
            if (sessions.IsEmpty)
                _connections.TryRemove(personId, out _);
    
            try
            {
                if (session.State == WebSocketState.Open || session.State == WebSocketState.CloseReceived)
                    await session.CloseAsync(WebSocketCloseStatus.NormalClosure, "Closed", CancellationToken.None);
            }
            catch (Exception error)
            {
                logger.LogError(error, $"Не удалось закрыть соединение для пользователя: {personId}");
            }

            MetricsRegistry.TotalActiveConnections
                .Dec();
        }
    }

    public WebSocket? GetConnectionById(string personId, string sessionId)
    {
        return _connections.TryGetValue(personId, out var sessions)
            ? sessions.GetValueOrDefault(sessionId)
            : null;
    }

    public bool HasActiveConnections(string personId)
    {
        return _connections.TryGetValue(personId, out var sessions)
               && sessions.Values.Any(socket => socket.State == WebSocketState.Open);
    }


    public async Task SendMessageToUserAsync(MessageData message, List<ChatUser> persons)
    {
        var payload = new WsMessage<MessageData>("message", message);
        await SendToPersonsAsync(persons.Select(p => p.PersonId), payload);
    }

    public async Task SendMessageDeleteMessageAsync(MessageData message, List<ChatUser> persons)
    {
        var payload = new WsMessage<DeleteMessagePayload>(
            "message-delete",
            new DeleteMessagePayload(message.ChatId, message.MessageId)
        );
        await SendToPersonsAsync(persons.Select(p => p.PersonId), payload);
    }

    public async Task SendMessageCreateChat(string chatId, string personId)
    {
        var payload = new WsMessage<string>("new-chat", chatId);
        await SendToPersonAsync(personId, payload);
    }

    public async Task SendMessageCreateGroupChat(string chatId, List<string> personIds)
    {
        var payload = new WsMessage<string>("new-group-chat", chatId);
        await SendToPersonsAsync(personIds, payload);
    }
    
    public async Task SendMessageNewPersonInChat(string chatId, string personId, List<string> personIds)
    {
        var payload = new WsMessage<string>("new-person-in-group", chatId);
        await SendToPersonsAsync(personIds, payload);
    }

    public async Task SendMessageDeleteGroup(string chatId, List<string> personIds)
    {
        var payload = new WsMessage<string>("delete-group", chatId);
        await SendToPersonsAsync(personIds, payload);
    }

    public async Task SendMessageUpdateGroup(string chatId, List<string> personIds)
    {
        var payload = new WsMessage<string>("update-group", chatId);
        await SendToPersonsAsync(personIds, payload);
    }

    public async Task SendMessageRemovePersonInChat(string chatId, string personId, List<string> personIds)
    {
        var payload = new WsMessage<string>("remove-person-in-group", chatId);
        await SendToPersonsAsync(personIds, payload);
    }

    public async Task SendMessageMigrationChat(string oldChatId, string newChatId, ChatDocument chatData)
    {
        var payload = new WsMessage<MigrationChatPayload>("migration-chat", new MigrationChatPayload(oldChatId, newChatId, chatData.Type));
        await SendToPersonsAsync(chatData.Persons.Select(p => p.PersonId), payload);
    }

    public async Task SendMessageDeleteHistoryChat(string chatId, List<ChatUser> persons)
    {
        var payload = new WsMessage<string>("delete-history-chat", chatId);
        await SendToPersonsAsync(persons.Select(p => p.PersonId), payload);
    }

    public async Task SendMessageViewMessage(string chatId, string messageId, ChatUser person)
    {
        var payload = new WsMessage<ViewMessage>("view-message", new ViewMessage(chatId, messageId));
        await SendToPersonAsync(person.PersonId, payload);
    }

    public async Task SendMessageDeleteChat(string chatId, List<ChatUser> persons)
    {
        var payload = new WsMessage<string>("delete-chat", chatId);
        await SendToPersonsAsync(persons.Select(p => p.PersonId), payload);
    }

    public async Task SendMessageAddNewPhoto(string chatId, string photoId, List<string> persons)
    {
        var payload = new WsMessage<NewPhoto>("add-photo-chat", new NewPhoto(chatId, photoId));
        await SendToPersonsAsync(persons, payload);
    }
    
    public async Task SendMessageIsNewMainPhoto(string chatId, string photoId, List<string> persons)
    {
        var payload = new WsMessage<NewPhoto>("set-main-photo-chat", new NewPhoto(chatId, photoId));
        await SendToPersonsAsync(persons, payload);
    }
    
    public async Task SendMessageDeletePhoto(string chatId, string photoId, List<string> persons)
    {
        var payload = new WsMessage<NewPhoto>("delete-photo-chat", new NewPhoto(chatId, photoId));
        await SendToPersonsAsync(persons, payload);
    }

    public async Task SendMessageChangeRole(string chatId, string personId, string toPersonId, Roles newRole, List<string> persons)
    {
        var payload = new WsMessage<ChangeRole>("change-role-chat", new ChangeRole(chatId, personId, toPersonId, newRole));
        await SendToPersonsAsync(persons, payload);
    }

    public async Task SendMessageTransferRole(string chatId, string personId, string toPersonId, List<string> persons)
    {
        var payload = new WsMessage<ChangeRole>("transfer-role-chat", new ChangeRole(chatId, personId, toPersonId, Roles.Owner));
        await SendToPersonsAsync(persons, payload);
    }

    public async Task SendUserStatusUpdated(UserPresenceResponse presence, List<string> personIds)
    {
        var payload = new WsMessage<UserPresenceResponse>("user-status-updated", presence);
        await SendToPersonsAsync(personIds, payload);
    }

    public async Task SendUserTyping(TypingStatusResponse typing, List<string> personIds)
    {
        var payload = new WsMessage<TypingStatusResponse>("user-typing", typing);
        await SendToPersonsAsync(personIds, payload);
    }

    private Task SendToPersonsAsync(IEnumerable<string> personIds, object payload)
    {
        var tasks = personIds.Select(personId => SendToPersonAsync(personId, payload));
        return Task.WhenAll(tasks);
    }
    private async Task SendToPersonAsync(string personId, object payload)
    {
        if (!_connections.TryGetValue(personId, out var sessions))
        {
            logger.LogDebug($"Нет активных сессий для пользователя: {personId}");
            return;
        }

        // TODO: оптимизировать сериализацию
        var json = JsonSerializer.Serialize(payload, JsonOptions);
        var buffer = Encoding.UTF8.GetBytes(json);
        var segment = new ArraySegment<byte>(buffer);

        foreach (var (sessionId, socket) in sessions)
        {
            if (socket.State != WebSocketState.Open)
            {
                logger.LogDebug($"Сессия {sessionId} пользователя {personId} не в состоянии Open");
                continue;
            }

            try
            {
                await socket.SendAsync(segment, WebSocketMessageType.Text, true, CancellationToken.None);
                logger.LogDebug($"Сообщение отправлено пользователю {personId}, сессия {sessionId}");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, $"Ошибка при отправке сообщения пользователю {personId}, сессия {sessionId}");
            }
        }
    }
    
    public async Task SendMessagePinned(string chatId, string messageId, IEnumerable<string> personIds)
    {
        var payload = new WsMessage<PinnedMessagePayload>("message-pinned", new PinnedMessagePayload(chatId, messageId));
        await SendToPersonsAsync(personIds, payload);
    }

    public async Task SendMessageUnpinned(string chatId, string messageId, IEnumerable<string> personIds)
    {
        var payload = new WsMessage<PinnedMessagePayload>("message-unpinned", new PinnedMessagePayload(chatId, messageId));
        await SendToPersonsAsync(personIds, payload);
    }

    private record ChangeRole(string chatId, string personId, string toPersonId, Roles newRole);
    private record WsMessage<T>(string Type, T Data);
    private record DeleteMessagePayload(string ChatId, string MessageId);
    private record MigrationChatPayload(string OldChatId, string NewChatId, ChatType NewChatType);
    private record ViewMessage(string ChatId, string MessageId);
    private record NewPhoto(string ChatId, string PhotoId);
    private record PinnedMessagePayload(string ChatId, string MessageId);
}