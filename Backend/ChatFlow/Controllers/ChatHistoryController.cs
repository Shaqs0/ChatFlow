using System.ComponentModel.DataAnnotations;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/chats/{chatId}/history")]
public class ChatHistoryController(ILogger<ChatController> logger, IChatService service): ControllerBase
{
    /// <summary>
    /// Очищает историю чата у себя
    /// </summary>
    /// <remarks>
    /// Если чат секретный, то чат удалится для обоих собеседников
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="400">Не удалось очистить историю чата</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате или токен не валиден</response>
    /// <response code="404">Чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteAllMessages([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (удаление истории чата)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.DeleteAllMessages(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Очищает историю чата для обоих собеседников
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="400">Не удалось очистить историю чата</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате или токен не валиден</response>
    /// <response code="404">Чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("all")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteAllMessagesAllPersons([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (удаление истории чата для всех)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.DeleteAllMessages(token, chatId, true);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
}