using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Other;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service.Interfaces;

namespace ChatFlow.Service;

public class WebSocketService
{
    private readonly ILogger<WebSocketService> _logger;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IWebSocketConnectionManager _connectionManager;
    private readonly IUserPresenceService _presenceService;

    public WebSocketService(
        IWebSocketConnectionManager connectionManager,
        ILogger<WebSocketService> logger,
        IJwtTokenService jwtTokenService,
        IUserPresenceService presenceService)
    {
        _connectionManager = connectionManager;
        _logger = logger;
        _jwtTokenService = jwtTokenService;
        _presenceService = presenceService;
    }

    public async Task<BaseResponse<string, string>> ConnectPersonAsync(string userIpAdress, string accessToken, WebSocket socket)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, string> 
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null};

        if (socket.State != WebSocketState.Open)
            return new BaseResponse<string, string>
                { Message = "Соединение должно быть открытым", Type = ResponseType.WebSocketIsNotOpen, Successfully = false, Status = 400, Errors = "Bad Request", Data = null };
        
        PersonRegion region = await DeterminingIpAddress.GetPositionUser(userIpAdress, _logger);
        
        _connectionManager.AddConnection(region, dataToken.PersonId, dataToken.SessionId, socket);
        _logger.LogInformation("Подключен новый пользователь {personId}", dataToken.PersonId);
        await _presenceService.MarkOnlineAndBroadcastAsync(dataToken.PersonId);
        await ListenAndHoldOpenConnectionAsync(region, dataToken.PersonId, dataToken.SessionId, socket);
        return new BaseResponse<string, string> 
            { Message = "Соединение закрыто", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null, Data = null };
    }

    private async Task ListenAndHoldOpenConnectionAsync(PersonRegion region, string personId, string sessionId, WebSocket ws)
    
    {
        var buffer = new byte[4096];

        try
        {
            while (ws.State == WebSocketState.Open)
            {
                var result = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);
                if (result.MessageType == WebSocketMessageType.Close)
                    break;

                if (result.MessageType != WebSocketMessageType.Text)
                    continue;

                var message = await ReadTextMessageAsync(ws, buffer, result);
                await HandleClientMessageAsync(personId, message);
            }
        }
        catch (WebSocketException ex)
        {
            if (ex.Message.Contains("closed the WebSocket connection without completing the close handshake"))
                _logger.LogInformation($"Клиент {personId} отключился некорректно (без полного закрытия соединения).");
            else
                _logger.LogError(ex, "Ошибка WebSocket");
        }
        finally
        {
            await _connectionManager.RemoveConnection(region, personId, sessionId);
            if (!_connectionManager.HasActiveConnections(personId))
                await _presenceService.MarkOfflineAndBroadcastAsync(personId);
        }
    }

    private async Task<string> ReadTextMessageAsync(WebSocket ws, byte[] buffer, WebSocketReceiveResult result)
    {
        var builder = new StringBuilder();
        builder.Append(Encoding.UTF8.GetString(buffer, 0, result.Count));

        while (!result.EndOfMessage)
        {
            result = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);
            builder.Append(Encoding.UTF8.GetString(buffer, 0, result.Count));
        }

        return builder.ToString();
    }

    private async Task HandleClientMessageAsync(string personId, string message)
    {
        try
        {
            var envelope = JsonSerializer.Deserialize<WsClientMessage<JsonElement>>(message, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (envelope is null)
                return;

            if (!string.Equals(envelope.Type, "typing", StringComparison.OrdinalIgnoreCase))
                return;

            var request = envelope.Data.Deserialize<TypingRequest>(new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (request is null)
                return;

            await _presenceService.BroadcastTypingAsync(personId, request.ChatId, request.IsTyping);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "Некорректное WebSocket сообщение от пользователя {personId}", personId);
        }
    }

    private record WsClientMessage<T>(string Type, T Data);
}