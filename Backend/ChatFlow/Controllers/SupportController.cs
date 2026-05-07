using System.ComponentModel.DataAnnotations;
using ChatFlow.Enums;
using ChatFlow.Models.Mongo;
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
[Route("v{version:apiVersion}/support")]
public class SupportController(
    ILogger<SupportController> logger,
    ISupportTicketRepository supportTicketRepository,
    IJwtTokenService jwtTokenService) : ControllerBase
{
    /// <summary>
    /// Создать тикет в поддержку
    /// </summary>
    [Authorize]
    [HttpPost("tickets")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateTicket([FromBody] [Required] CreateSupportTicketRequest request)
    {
        logger.LogInformation("Создание тикета поддержки");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        var doc = new SupportTicketDocument
        {
            FromPersonId = auth.Data!,
            Kind = request.Kind,
            Subject = request.Subject,
            Text = request.Text,
            Status = SupportTicketStatus.Open,
            CreatedAt = DateTime.UtcNow
        };

        var id = await supportTicketRepository.CreateAsync(doc);
        return Ok(new BaseResponse<string, string>
        {
            Successfully = true,
            Status = 200,
            Type = ResponseType.Ok,
            Message = "Тикет создан",
            Data = id,
            Errors = null
        });
    }

    private async Task<BaseResponse<string, string>> GetAuthenticatedPersonId()
    {
        var token = HttpContext.Request.Cookies["access_token"]!;
        var tokenData = jwtTokenService.GetJwtTokenData(token);

        if (!await jwtTokenService.ValidateJwtAccessToken(tokenData))
        {
            return new BaseResponse<string, string>
            {
                Message = "Не удалось проверить корректность jwt токена",
                Successfully = false,
                Status = 403,
                Type = ResponseType.JwtTokenVerificationFailed,
                Errors = "Forbidden",
                Data = null
            };
        }

        return new BaseResponse<string, string>
        {
            Message = "Ok",
            Successfully = true,
            Status = 200,
            Type = ResponseType.Ok,
            Errors = null,
            Data = tokenData.PersonId
        };
    }
}
