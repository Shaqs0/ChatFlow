using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/presence")]
public class PresenceController(
    ILogger<PresenceController> logger,
    IUserPresenceService presenceService,
    IJwtTokenService jwtTokenService): ControllerBase
{
    /// <summary>
    /// Возвращает текущий online/last-seen статус пользователя.
    /// </summary>
    /// <remarks>
    /// Ручка возвращает только persistent/live presence без статуса <c>typing</c>.
    /// <c>IsOnline</c> считается по активным WebSocket-соединениям пользователя:
    /// если открыта хотя бы одна WS-сессия, пользователь online; если нет ни одной, offline.
    /// <c>LastSeenAt</c> берется из БД и обновляется при закрытии последней WS-сессии.
    /// </remarks>
    /// <param name="personId">Идентификатор пользователя, чей статус нужно получить.</param>
    /// <returns>Текущий статус присутствия пользователя.</returns>
    /// <response code="200">Статус успешно получен. Type: <c>Ok</c>.</response>
    /// <response code="403">Access token невалиден или истек. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{personId}")]
    [ProducesResponseType(typeof(BaseResponse<string, UserPresenceResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetPresence([FromRoute] string personId)
    {
        logger.LogInformation("Начало обработки запроса: (статус присутствия пользователя)");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        var presence = await presenceService.GetPresenceAsync(personId);
        return Ok(CreateSuccessResponse("Статус присутствия пользователя", presence));
    }

    /// <summary>
    /// Возвращает мой текущий online/last-seen статус.
    /// </summary>
    /// <remarks>
    /// Удобная ручка для инициализации UI текущего пользователя.
    /// Логика такая же, как у <c>GET /v1/presence/{personId}</c>.
    /// </remarks>
    /// <returns>Текущий статус присутствия авторизованного пользователя.</returns>
    /// <response code="200">Статус успешно получен. Type: <c>Ok</c>.</response>
    /// <response code="403">Access token невалиден или истек. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("me")]
    [ProducesResponseType(typeof(BaseResponse<string, UserPresenceResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetMyPresence()
    {
        logger.LogInformation("Начало обработки запроса: (мой статус присутствия)");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        var presence = await presenceService.GetPresenceAsync(auth.Data!);
        return Ok(CreateSuccessResponse("Мой статус присутствия", presence));
    }

    private async Task<BaseResponse<string, string>> GetAuthenticatedPersonId()
    {
        var token = HttpContext.Request.Cookies["access_token"]!;
        var tokenData = jwtTokenService.GetJwtTokenData(token);

        if (!await jwtTokenService.ValidateJwtAccessToken(tokenData))
            return CreateErrorResponse<string, string>(
                "Не удалось проверить корректность jwt токена",
                ResponseType.JwtTokenVerificationFailed,
                403,
                "Forbidden");

        return CreateSuccessResponse("Пользователь авторизован", tokenData.PersonId);
    }

    private static BaseResponse<string, T> CreateSuccessResponse<T>(string message, T data)
    {
        return new BaseResponse<string, T>
        {
            Message = message,
            Successfully = true,
            Status = 200,
            Type = ResponseType.Ok,
            Errors = null,
            Data = data
        };
    }

    private static BaseResponse<TError, TData> CreateErrorResponse<TError, TData>(
        string message,
        ResponseType type,
        int status,
        TError errors)
    {
        return new BaseResponse<TError, TData>
        {
            Message = message,
            Successfully = false,
            Status = status,
            Type = type,
            Errors = errors,
            Data = default
        };
    }
}
