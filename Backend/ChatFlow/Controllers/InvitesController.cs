using System.ComponentModel.DataAnnotations;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/invites")]
public class InvitesController(ILogger<InvitesController> logger, IChatService service): ControllerBase
{
    /// <summary>
    /// Присоединение в чат по приглашении.
    /// </summary>
    /// <param name="inviteCode">Код приглашения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Некорректный jwt токен, срок ссылки приглашения истек, допущено максимальное кол-во пользователей,
    /// квота ссылки приглашения закончилась</response>
    /// <response code="404">Данная ссылка приглашения не найдена, данный чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{inviteCode}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> JoinGroupChat([Required] [FromRoute] string inviteCode)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.JoinByInvite(token, inviteCode);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Выдача краткой информации о приватном чате
    /// </summary>
    /// <param name="inviteCode">Код приглашения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Некорректный jwt токен, срок ссылки приглашения истек</response>
    /// <response code="404">Данная ссылка приглашения не найдена, данный чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{inviteCode}")]
    [ProducesResponseType(typeof(BaseResponse<string, GetInfoPrivateChat>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetInfoGroupChat([Required] [FromRoute] string inviteCode)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetInfoInvite(token, inviteCode);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
}