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
[Route("v{version:apiVersion}/reports")]
public class ReportsController(
    ILogger<ReportsController> logger,
    IUserReportRepository userReportRepository,
    IJwtTokenService jwtTokenService) : ControllerBase
{
    /// <summary>
    /// Пожаловаться на пользователя или сообщение
    /// </summary>
    [Authorize]
    [HttpPost]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateReport([FromBody] [Required] CreateUserReportRequest request)
    {
        logger.LogInformation("Создание жалобы");
        var auth = await GetAuthenticatedPersonId();
        if (!auth.Successfully)
            return StatusCode(auth.Status, auth);

        var doc = new UserReportDocument
        {
            FromPersonId = auth.Data!,
            TargetPersonId = request.TargetPersonId,
            ChatId = request.ChatId,
            MessageId = request.MessageId,
            Reason = request.Reason,
            Text = request.Text,
            Status = UserReportStatus.Open,
            CreatedAt = DateTime.UtcNow
        };

        var id = await userReportRepository.CreateAsync(doc);
        return Ok(new BaseResponse<string, string>
        {
            Successfully = true,
            Status = 200,
            Type = ResponseType.Ok,
            Message = "Жалоба принята",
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
