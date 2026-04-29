using System.ComponentModel.DataAnnotations;
using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/groups")]
public class GroupController(ILogger<GroupController> logger, IChatService service): ControllerBase
{
    /// <summary>
    /// Создание группового чата
    /// </summary>
    /// <remarks>
    /// Создание группы до 200 участников.
    /// Если тип группы приватный, создается E2E-секретная группа: сообщения должны шифроваться на клиенте,
    /// а публичные группы остаются обычными и доступны для поиска.
    ///
    /// Перед созданием backend проверяет <c>GroupInvitesPolicy</c> каждого добавляемого пользователя.
    /// Если хотя бы один пользователь запретил добавлять себя в группы текущему создателю,
    /// вся операция завершится <c>403</c>, группа не будет создана.
    /// </remarks>
    /// <param name="request">Информация чата</param>
    /// <returns></returns>
    /// <response code="200">Группа успешно создана. Type: <c>Ok</c>.</response>
    /// <response code="400">Указано более 200 пользователей. Type: <c>MistakeLotOfPeople</c>.</response>
    /// <response code="403">Некорректный jwt token или один из пользователей запретил добавлять себя в группы. Type: <c>JwtTokenVerificationFailed</c> или <c>PrivacyDenied</c>.</response>
    /// <response code="404">Не все пользователи найдены. Type: <c>MissingPersons</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost]
    [ProducesResponseType(typeof(BaseResponse<string, CreateChat>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<object, object>),StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateGroupChat([Required] [FromBody] CreateGroupChatRequest request)
    {
        logger.LogInformation("Начало обработки запроса: (создание группового чата)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        List<string> personIds = request.PersonIds ?? new List<string>();
        var response = await service.CreateGroupChat(token, request.Title, personIds, request.ChatType);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Добавление пользователя в групповой чат
    /// </summary>
    /// <remarks>
    /// Чтобы добавить нового пользователя, текущий пользователь должен состоять в группе с ролью <c>Owner</c> или <c>Admin</c>.
    /// Перед добавлением backend проверяет <c>GroupInvitesPolicy</c> добавляемого пользователя.
    /// Если target запретил текущему пользователю добавлять себя в группы, ручка вернет <c>403</c>.
    /// Повторное добавление пользователя, который уже состоит в группе, идемпотентно: возвращается <c>200 OK</c>
    /// без дублирования участника и без лишних WebSocket/сервисных событий.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    /// <response code="200">Пользователь добавлен, либо уже был в группе (идемпотентно). Type: <c>Ok</c>. Текст в <c>Message</c> различает новое добавление и повтор.</response>
    /// <response code="403">Некорректный jwt token, группа переполнена, недостаточно прав или target запретил добавление в группы. Type: <c>JwtTokenVerificationFailed</c>, <c>GroupIsCrowded</c>, <c>AccessDenied</c> или <c>PrivacyDenied</c>.</response>
    /// <response code="404">Чат не найден, добавляемый пользователь не найден или текущий пользователь не состоит в группе. Type: <c>ChatNotFound</c>, <c>PersonNotFound</c> или <c>UserNotInChat</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{chatId}/members/{personId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddPersonToChat([Required] [FromRoute] string chatId, [Required] [FromRoute] string personId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.AddPersonToGroup(token, chatId, personId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Присоединиться в публичный групповой чат
    /// </summary>
    /// <remarks>
    /// Чтобы войти в группу, группа должна быть публичной.
    /// Повторный запрос, если пользователь уже в группе, возвращает <c>200 OK</c> (идемпотентно), без дублей и без лишних событий.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно присоединились или уже были в группе. Type: <c>Ok</c>.</response>
    /// <response code="403">Некорректный jwt токен, группа переполнена, группа приватная</response>
    /// <response code="404">Данный чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{chatId}/members/me")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> JoinPersonToChat([Required] [FromRoute] string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.JoinPersonToGroup(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    
    /// <summary>
    /// Назначает роль пользователю
    /// </summary>
    /// <remarks>
    /// Правила: <b>Нельзя назначить роль выше себя.</b>
    /// <b>`User`</b> не может менять роли,
    /// <b>`Admin`</b> может повышать или понижать других пользователей(кроме Owner),
    /// <b>`Owner`</b> может всем менять роли, а также передать свою роль другому(после передачи станет Admin)
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Идентификатор пользователя кому меняется роль</param>
    /// <param name="role">Новая роль пользователю</param>
    /// <returns></returns>
    /// <response code="200">Успешное</response>
    /// <response code="403">Некорректный jwt токен, недостаточно прав</response>
    /// <response code="404">Данный чат не найден, пользователь не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPut("{chatId}/members/{personId}/role")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ChangeRoleToRole([Required] [FromRoute] string chatId, [Required] [FromRoute] string personId, [Required] [FromBody] Roles role)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.ChangeRole(token, chatId, personId, role);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    
    /// <summary>
    /// Выход из группы (для себя)
    /// </summary>
    /// <remarks>
    /// Пользователь, с ролью owner не может покинуть группу
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно вышел из группы</response>
    /// <response code="403">Некорректный jwt токен, пользователь с ролью Owner</response>
    /// <response code="404">Данный чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{chatId}/members/me")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> LeaveMeGroupChat([Required] [FromRoute] string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.LeaveGroup(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Изгнание из группы
    /// </summary>
    /// <remarks>
    /// Чтобы выгнать пользователя из группы нужны права onwer или admin
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    /// <response code="200">Пользователь успешно удален из группы</response>
    /// <response code="403">Некорректный jwt токен, нет прав на удаления пользователя</response>
    /// <response code="404">Данный чат не найден, вы не состоите в группе</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{chatId}/members/{personId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> LeaveGroupChat([Required] [FromRoute] string chatId, [Required] [FromRoute] string personId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.KickPerson(token, chatId, personId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Удаление группового чата
    /// </summary>
    /// <remarks>
    /// Только создатель может удалить группу
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Группа успешно удалена</response>
    /// <response code="403">Некорректный jwt токен, нет прав на удаления группы</response>
    /// <response code="404">Данный чат не найден, вы не состоите в группе</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{chatId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteGroupChat([Required] [FromRoute] string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.DeleteGroup(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Редактирование группового чата
    /// </summary>
    /// <remarks>
    /// Правило смены типа группы, публичную группу нельзя сделать приватной
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="data">Новые данные группы</param>
    /// <returns></returns>
    /// <response code="200">Группа успешно отредактирована</response>
    /// <response code="403">Некорректный jwt токен, нет прав на редактирование группы, публичную группу нельзя перевести в приватную</response>
    /// <response code="404">Данный чат не найден, вы не состоите в группе</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPut("{chatId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> EditGroupChat([Required] [FromRoute] string chatId, [Required] [FromBody] EditGroupChatInfo data)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.EditGroup(token, chatId, data);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Выдача подробной информации о групповом чате
    /// </summary>
    /// <remarks>
    /// Если группа приватная, то только ее пользователи могут получать данные о группе.
    /// <b>Для пользователей с правами owner и admin выдается информация о ссылке-приглашении</b>
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Некорректный jwt токен</response>
    /// <response code="404">Данный чат не найден, вы не состоите в группе(для прив. групп)</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}")]
    [ProducesResponseType(typeof(BaseResponse<string, ChatData>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetGroupChat([Required] [FromRoute] string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetGroup(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает активные публичные ключи устройств всех участников группы.
    /// </summary>
    /// <remarks>
    /// Используется клиентом перед отправкой сообщения в E2E-секретную группу:
    /// клиент шифрует ключ сообщения для каждого deviceId из ответа.
    /// </remarks>
    /// <param name="chatId">Идентификатор группы</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Некорректный jwt токен или пользователь не состоит в группе</response>
    /// <response code="404">Группа не найдена</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/public-keys")]
    [ProducesResponseType(typeof(BaseResponse<string, List<GroupPublicKeyResponse>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetGroupPublicKeys([Required] [FromRoute] string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetGroupPublicKeys(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Получить ссылку приглашение
    /// </summary>
    /// <remarks>
    /// Только пользователи с правами owner и admin могут получать ссылку-приглашение
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Некорректный jwt токен, недостаточно прав</response>
    /// <response code="404">Данный чат не найден, вы не состоите в группе</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/invites")]
    [ProducesResponseType(typeof(BaseResponse<string, InviteData>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetInvite([Required] [FromRoute] string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetInvite(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Создать/обновить ссылку приглашение
    /// </summary>
    /// <remarks>
    /// Только пользователи с правами owner и admin могут выпускать ссылку-приглашение. <b>Срок действия ссылки указывать в UTC формате</b>
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="inviteSettings">Настройки ссылки-приглашения (необязательно)</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Некорректный jwt токен, недостаточно прав</response>
    /// <response code="404">Данный чат не найден, вы не состоите в группе</response>
    /// <response code="418">Не удалось обновить ссылку-приглашения</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{chatId}/invites")]
    [ProducesResponseType(typeof(BaseResponse<string, InviteData>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status418ImATeapot)]
    public async Task<IActionResult> CreateInvite([Required] [FromRoute] string chatId, [FromBody] CreateInviteCode inviteSettings)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.CreateInvite(token, chatId, inviteSettings);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
}