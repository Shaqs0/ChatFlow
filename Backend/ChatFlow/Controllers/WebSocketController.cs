using System.Net.WebSockets;
using ChatFlow.Service;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[Route("ws")]
public class WebSocketController(ILogger<WebSocketController> logger, WebSocketService service): ControllerBase
{
    /// <summary>
    /// Подключение пользователей по WebSocket
    /// </summary>
    /// <returns></returns>
    /// <remarks>
    /// Backend автоматически переводит пользователя в online после успешного подключения
    /// и рассылает событие <c>user-status-updated</c> пользователям из общих чатов.
    /// После закрытия последней активной WebSocket-сессии пользователь переводится offline,
    /// сохраняется <c>LastSeenAt</c>, и рассылается такое же событие.
    ///
    /// Входящее событие от frontend:
    /// <code>
    /// {"type":"typing","data":{"chatId":"...","isTyping":true}}
    /// </code>
    ///
    /// Исходящие события от backend:
    /// <code>
    /// {"type":"user-status-updated","data":{"personId":"...","status":"online","isOnline":true,"lastSeenAt":null}}
    /// </code>
    /// <code>
    /// {"type":"user-typing","data":{"chatId":"...","personId":"...","isTyping":true}}
    /// </code>
    ///
    /// Статус <c>typing</c> отправляется пользователям в чате, где печатает отправитель.
    /// В личном чате это собеседник, в группе - остальные участники группы.
    /// Статус не сохраняется в БД и должен сбрасываться на фронте по таймеру или событию <c>isTyping=false</c>.
    ///
    /// - 400: Запрос не является WebSocket.
    /// - 401: Неавторизованный пользователь.
    /// - 406: Не удалось определить IP-адрес.
    /// </remarks>
    [Authorize]
    [HttpGet]
    public async Task Connect()
    {
        logger.LogInformation("Начало обработки запроса: (подключение WebSocket)");
        string? userIpAddress = HttpContext.Request.Headers["X-Forwarded-For"].FirstOrDefault() ?? HttpContext.Connection.RemoteIpAddress?.ToString();

        if (userIpAddress is null)
        {
            HttpContext.Response.StatusCode = 406;
            await HttpContext.Response.WriteAsync("Невозможно определить ip адрес");
            return;
        }
        
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        if (!HttpContext.WebSockets.IsWebSocketRequest)
        {
            HttpContext.Response.StatusCode = 400;
            await HttpContext.Response.WriteAsync("Запрос не является Web Socket");
            return;
        }
          
        WebSocket ws = await HttpContext.WebSockets.AcceptWebSocketAsync();
        var response = await service.ConnectPersonAsync(userIpAddress, token, ws);
        
        if (!response.Successfully)
            await ws.CloseAsync(WebSocketCloseStatus.PolicyViolation, response.Message, CancellationToken.None);
    }
}