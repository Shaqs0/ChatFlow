using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/privacy")]
public class PrivacyController(
    ILogger<PrivacyController> logger,
    IOtherPersonDataRepository otherPersonDataRepository,
    IJwtTokenService jwtTokenService): ControllerBase
{
    /// <summary>
    /// Возвращает мои настройки приватности.
    /// </summary>
    /// <remarks>
    /// Ручка нужна фронту для экрана настроек приватности.
    /// Возвращает политики личных сообщений, добавления в группы, видимости профильных фото,
    /// списки allow/deny и список пользователей, которых текущий пользователь заблокировал.
    /// Для старых пользователей без сохраненных настроек backend возвращает открытые значения по умолчанию:
    /// <c>Everyone</c> и пустые списки.
    /// </remarks>
    /// <returns>Текущие настройки приватности и блокировок пользователя.</returns>
    /// <response code="200">Настройки успешно получены. Type: <c>Ok</c>.</response>
    /// <response code="403">Access token невалиден или истек. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("me")]
    [ProducesResponseType(typeof(BaseResponse<string, PrivacySettingsResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetMyPrivacySettings()
    {
        logger.LogInformation("Начало обработки запроса: (настройки приватности пользователя)");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        var settings = await otherPersonDataRepository.GetPrivacySettings(auth.Data!);
        return Ok(CreateSuccessResponse("Настройки приватности", settings));
    }

    /// <summary>
    /// Обновляет мои настройки приватности.
    /// </summary>
    /// <remarks>
    /// Полностью заменяет текущие политики и списки приватности пользователя.
    /// Фронт должен отправлять все поля DTO, даже если меняет только одну настройку.
    /// После обновления backend сбрасывает Redis-кеш приватности и кеши профильных фото пользователя,
    /// потому что видимость аватара и списка фото зависит от этих настроек.
    ///
    /// Политики:
    /// <c>Everyone</c> - доступ открыт всем, кроме deny-list;
    /// <c>AllowList</c> - доступ только пользователям из allow-list;
    /// <c>DenyList</c> - доступ всем, кроме deny-list;
    /// <c>Nobody</c> - доступ закрыт всем, кроме самого владельца профиля для фото.
    /// </remarks>
    /// <param name="request">Новые политики и allow/deny списки.</param>
    /// <returns>Актуальные настройки после сохранения.</returns>
    /// <response code="200">Настройки успешно обновлены. Type: <c>Ok</c>.</response>
    /// <response code="403">Access token невалиден или истек. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPut("me")]
    [ProducesResponseType(typeof(BaseResponse<string, PrivacySettingsResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UpdateMyPrivacySettings([FromBody] UpdatePrivacySettingsRequest request)
    {
        logger.LogInformation("Начало обработки запроса: (обновление настроек приватности пользователя)");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        var settings = await otherPersonDataRepository.UpdatePrivacySettings(auth.Data!, request);
        return Ok(CreateSuccessResponse("Настройки приватности обновлены", settings));
    }

    /// <summary>
    /// Блокирует пользователя для личного общения.
    /// </summary>
    /// <remarks>
    /// После блокировки выбранный пользователь не сможет писать текущему пользователю в существующем личном чате
    /// и не сможет создать новый личный чат с ним. Текущий пользователь также увидит в status endpoint,
    /// что диалог заблокирован с его стороны (<c>IsBlockedByMe = true</c>).
    /// Групповые чаты этой ручкой не удаляются и не меняются.
    /// Повторный вызов для уже заблокированного пользователя безопасен.
    /// </remarks>
    /// <param name="personId">Идентификатор пользователя, которого нужно заблокировать.</param>
    /// <returns>Строка <c>OK</c>, если операция выполнена.</returns>
    /// <response code="200">Пользователь заблокирован. Type: <c>Ok</c>.</response>
    /// <response code="403">Access token невалиден или истек. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("block/{personId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> BlockUser([FromRoute] string personId)
    {
        logger.LogInformation("Начало обработки запроса: (блокировка пользователя)");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        await otherPersonDataRepository.BlockUser(auth.Data!, personId);
        return Ok(CreateSuccessResponse("Пользователь заблокирован", "OK"));
    }

    /// <summary>
    /// Снимает блокировку пользователя.
    /// </summary>
    /// <remarks>
    /// Удаляет пользователя из моего списка блокировок.
    /// После разблокировки возможность писать снова определяется настройкой <c>DirectMessagesPolicy</c>
    /// у получателя и тем, не заблокировал ли получатель текущего пользователя.
    /// Повторный вызов для пользователя, которого нет в block-list, безопасен.
    /// </remarks>
    /// <param name="personId">Идентификатор пользователя, которого нужно разблокировать.</param>
    /// <returns>Строка <c>OK</c>, если операция выполнена.</returns>
    /// <response code="200">Пользователь разблокирован. Type: <c>Ok</c>.</response>
    /// <response code="403">Access token невалиден или истек. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("block/{personId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> UnblockUser([FromRoute] string personId)
    {
        logger.LogInformation("Начало обработки запроса: (разблокировка пользователя)");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        await otherPersonDataRepository.UnblockUser(auth.Data!, personId);
        return Ok(CreateSuccessResponse("Пользователь разблокирован", "OK"));
    }

    /// <summary>
    /// Проверяет, можно ли писать пользователю в личные сообщения.
    /// </summary>
    /// <remarks>
    /// Ручка предназначена для фронта перед открытием composer или перед отправкой первого сообщения.
    /// Она не создает чат и не меняет данные.
    ///
    /// Ответ:
    /// <c>CanWrite</c> - итоговое разрешение отправлять сообщение;
    /// <c>IsBlockedByMe</c> - текущий пользователь заблокировал target;
    /// <c>HasBlockedMe</c> - target заблокировал текущего пользователя;
    /// <c>DirectMessagesAllowed</c> - target policy разрешает входящие сообщения от текущего пользователя;
    /// <c>Reason</c> - причина запрета: <c>UserBlocked</c>, <c>BlockedByUser</c> или <c>PrivacyDenied</c>.
    ///
    /// Те же правила применяются backend-ом при создании личного чата и отправке сообщения,
    /// поэтому фронт может использовать этот endpoint для UX, но не должен считать его единственной защитой.
    /// </remarks>
    /// <param name="personId">Идентификатор пользователя, которому текущий пользователь хочет написать.</param>
    /// <returns>Статус возможности отправки личного сообщения.</returns>
    /// <response code="200">Статус успешно рассчитан. Type: <c>Ok</c>.</response>
    /// <response code="403">Access token невалиден или истек. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("direct-messages/{personId}/status")]
    [ProducesResponseType(typeof(BaseResponse<string, ChatPermissionStatusResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDirectMessageStatus([FromRoute] string personId)
    {
        logger.LogInformation("Начало обработки запроса: (статус личных сообщений)");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        var status = await otherPersonDataRepository.GetBlockStatus(auth.Data!, personId);
        return Ok(CreateSuccessResponse("Статус личных сообщений", status));
    }

    private async Task<BaseResponse<string, string>> GetAuthenticatedPersonId()
    {
        var token = HttpContext.Request.Cookies["access_token"]!;
        var tokenData = jwtTokenService.GetJwtTokenData(token);

        if (!await jwtTokenService.ValidateJwtAccessToken(tokenData))
        {
            return CreateErrorResponse<string, string>(
                "Не удалось проверить корректность jwt токена",
                ResponseType.JwtTokenVerificationFailed,
                403,
                "Forbidden");
        }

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
