using System.ComponentModel.DataAnnotations;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/chats")]
public class ChatController(ILogger<ChatController> logger, IChatService service): ControllerBase
{
    /// <summary>
    /// Создает личный чат между двумя пользователями
    /// </summary>
    /// <remarks>
    /// Если личный чат уже существует и был скрыт текущим пользователем, backend вернет его <c>chatId</c>
    /// и восстановит чат для текущего пользователя.
    ///
    /// Перед созданием или возвратом чата backend проверяет социальные блокировки и privacy target-пользователя:
    /// если текущий пользователь заблокировал target, если target заблокировал текущего пользователя,
    /// или если <c>DirectMessagesPolicy</c> target-пользователя запрещает входящие сообщения,
    /// ручка вернет <c>403</c>. Для предварительной проверки фронт может использовать
    /// <c>GET /v1/privacy/direct-messages/{personId}/status</c>.
    /// </remarks>
    /// <param name="request">Идентификатор второго пользователя</param>
    /// <returns></returns>
    /// <response code="200">Чат создан или найден. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token, пользователь заблокирован, текущий пользователь заблокирован target-пользователем или target запретил личные сообщения. Type: <c>JwtTokenVerificationFailed</c>, <c>UserBlocked</c>, <c>BlockedByUser</c> или <c>PrivacyDenied</c>.</response>
    /// <response code="404">Target-пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("private")]
    [ProducesResponseType(typeof(BaseResponse<string, CreateChat>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreatePrivateChat([Required] [FromBody] CreatePrivateChatRequest request)
    {
        logger.LogInformation("Начало обработки запроса: (создание личного чата)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.CreatePrivateChat(token, request.ParticipantId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Создает секретный чат между двумя пользователями
    /// </summary>
    /// <remarks>
    /// Секретный чат создается поверх уже существующего личного чата, заменяя его.
    /// Если обычный личный чат еще не был создан или скрыт для текущего пользователя, backend вернет <c>403</c>.
    /// Сообщения в секретном чате должны шифроваться клиентом.
    /// </remarks>
    /// <param name="request">Идентификатор второго пользователя</param>
    /// <returns></returns>
    /// <response code="200">Секретный чат уже существует или успешно создан. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token, обычный личный чат еще не создан или чат скрыт для текущего пользователя. Type: <c>JwtTokenVerificationFailed</c> или <c>ChatNotFound</c>.</response>
    /// <response code="404">Target-пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("secret")]
    [ProducesResponseType(typeof(BaseResponse<string, CreateChat>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateSecretPrivateChat([Required] [FromBody] CreatePrivateChatRequest request)
    {
        logger.LogInformation("Начало обработки запроса: (создание защищенного личного чата)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.CreateSecretPrivateChat(token, request.ParticipantId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает (или создает) чат "Избранное" для текущего пользователя.
    /// </summary>
    /// <response code="200">Чат "Избранное" найден или создан. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token. Type: <c>JwtTokenVerificationFailed</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("favorites")]
    [ProducesResponseType(typeof(BaseResponse<string, CreateChat>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetOrCreateFavoritesChat()
    {
        logger.LogInformation("Начало обработки запроса: (избранное)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetOrCreateFavoritesChat(token);
        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Возвращает все чаты пользователя
    /// </summary>
    /// <remarks>
    /// Для личных и секретных личных чатов элементы <c>PrivateChats</c>/<c>SecretChats</c>
    /// содержат <c>Presence</c> собеседника, чтобы frontend мог показать online/last-seen в списке чатов.
    /// </remarks>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен</response>
    [Authorize]
    [HttpGet]
    [ApiVersion("1.0")]
    [ProducesResponseType(typeof(BaseResponse<string, Chats>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, Chats>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetChats()
    {
        logger.LogInformation("Начало обработки запроса: (все чаты пользователя)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetChats(token);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Выдает информацию о чате
    /// </summary>
    /// <remarks>
    /// Для личных и секретных личных чатов возвращает данные собеседника и его <c>Presence</c>.
    /// Для групповых чатов presence не заполняется.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Пользователь не состоит в чате или токен не валиден</response>
    /// <response code="404">Чат не найден</response>
    [Authorize]
    [HttpGet("{chatId}/info")]
    [ApiVersion("1.0")]
    [ProducesResponseType(typeof(BaseResponse<string, ChatInfo>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetChatInfo([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (информация чата)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetChatInfo(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Обновляет автоудаление сообщений после прочтения в личном чате.
    /// </summary>
    /// <remarks>
    /// Работает только для обычных и секретных личных чатов с двумя участниками.
    /// Настройка общая для обоих собеседников, и любой участник чата может ее изменить.
    /// Допустимые значения: <c>Off</c>, <c>Seconds1</c> ... <c>Seconds15</c>, <c>Seconds30</c>,
    /// <c>Minute1</c>, <c>Hour1</c>, <c>Day1</c>, <c>Week1</c>.
    ///
    /// При изменении backend создает системное сообщение <c>AutoDeleteSettingsChanged</c> и отправляет его по WebSocket.
    /// Таймер применяется к новым прочтениям: когда получатель отмечает сообщение как прочитанное, backend удалит его
    /// после выбранной задержки и отправит WebSocket-событие <c>message-delete</c>.
    /// </remarks>
    /// <param name="chatId">Идентификатор личного чата.</param>
    /// <param name="request">Новый режим автоудаления.</param>
    /// <response code="200">Настройка обновлена. Type: <c>Ok</c>.</response>
    /// <response code="400">Чат не является личным или настройка не была изменена.</response>
    /// <response code="403">JWT невалиден или пользователь не состоит в чате.</response>
    /// <response code="404">Чат не найден.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPut("{chatId}/auto-delete")]
    [ProducesResponseType(typeof(BaseResponse<string, AutoDeleteSettingsResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, AutoDeleteSettingsResponse>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, AutoDeleteSettingsResponse>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, AutoDeleteSettingsResponse>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateAutoDeleteSettings(
        [Required] [FromRoute] string chatId,
        [Required] [FromBody] UpdateAutoDeleteSettingsRequest request)
    {
        logger.LogInformation("Начало обработки запроса: (обновление автоудаления сообщений)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.UpdateAutoDeleteSettings(token, chatId, request);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Удаляет чат только для себя
    /// </summary>
    /// <remarks>
    /// Если чат секретный, то чат удалится для обоих собеседников
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате или токен не валиден</response>
    /// <response code="404">Чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{chatId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteChat([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (удаление чата)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.DeleteChat(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Удаляет чат для обоих собеседников
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате</response>
    /// <response code="404">Чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{chatId}/all")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteChatAllPersons([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (удаление чата для всех)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.DeleteChat(token, chatId, true);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
}