using System.ComponentModel.DataAnnotations;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/chats/{chatId}/pinned")]
public class PinnedMessagesController(ILogger<MessagesController> logger, IChatService service): ControllerBase
{
    /// <summary>
    /// Закрепляет сообщение для себя
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате</response>
    /// <response code="404">Чат или сообщение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{messageId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PinnedMessage([Required] [FromRoute] string chatId, [Required] [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (закрепление сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.PinnedMessage(token, chatId, messageId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Закрепляет сообщение для всех
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате</response>
    /// <response code="404">Чат или сообщение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{messageId}/all")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> PinnedMessageAll([Required] [FromRoute] string chatId, [Required] [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (закрепление сообщения для всех)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.PinnedMessage(token, chatId, messageId, true);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Открепляет сообщение для себя
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате</response>
    /// <response code="404">Чат или сообщение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{messageId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UnPinnedMessage([Required] [FromRoute] string chatId, [Required] [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (открепление сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.UnPinnedMessage(token, chatId, messageId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Открепляет сообщение для всех
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате</response>
    /// <response code="404">Чат или сообщение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{messageId}/all")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UnPinnedMessageAll([Required] [FromRoute] string chatId, [Required] [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (открепление сообщения для всех)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.UnPinnedMessage(token, chatId, messageId, true);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Выдает закрепленные сообщения для чата
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате</response>
    /// <response code="404">Чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet]
    [ProducesResponseType(typeof(BaseResponse<string, PinnedMessage>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, PinnedMessage>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, PinnedMessage>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPinnedMessage([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (выдача закрепленных сообщений)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        
        var response = await service.GetPinnedMessage(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
}