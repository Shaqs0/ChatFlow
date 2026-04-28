using ChatFlow.Models.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/profiles")]
public class ProfileController(ILogger<ProfileController> logger, IProfileService service): ControllerBase
{
    /// <summary>
    /// Возвращает краткую информацию о пользователе
    /// </summary>
    /// <remarks>
    /// Возвращает summary текущего пользователя: имя, фамилию и основной аватар.
    /// Для владельца профиля privacy фото не применяется, поэтому аватар возвращается при наличии.
    /// Ответ содержит <c>Presence</c> текущего пользователя.
    /// </remarks>
    /// <returns></returns>
    /// <response code="200">Summary успешно получен. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token. Type: <c>JwtTokenVerificationFailed</c>.</response>
    /// <response code="404">Пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("me/summary")]
    [ProducesResponseType(typeof(BaseResponse<string, SummaryDataPerson>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, SummaryDataPerson>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, SummaryDataPerson>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfileSummary()
    {
        logger.LogInformation("Начало обработки запроса: (краткая информация пользователя)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetSummaryProfileData(token);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает краткую информацию о пользователе
    /// </summary>
    /// <remarks>
    /// Возвращает summary другого пользователя: имя, фамилию и основной аватар.
    /// Если privacy владельца запрещает текущему пользователю видеть профильные фото,
    /// backend вернет успешный ответ, но поле <c>Image</c> будет <c>null</c>.
    /// Это нужно, чтобы фронт мог показать имя/фамилию, но скрыть аватар.
    /// Ответ содержит <c>Presence</c> пользователя профиля.
    /// </remarks>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    /// <response code="200">Summary успешно получен; <c>Image</c> может быть <c>null</c> из-за privacy. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token. Type: <c>JwtTokenVerificationFailed</c>.</response>
    /// <response code="404">Пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{personId?}/summary")]
    [ProducesResponseType(typeof(BaseResponse<string, SummaryDataPerson>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, SummaryDataPerson>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, SummaryDataPerson>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfileSummary([FromRoute] string personId)
    {
        logger.LogInformation("Начало обработки запроса: (краткая информация пользователя)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetSummaryProfileData(token, personId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает все фотографии пользователя
    /// </summary>
    /// <remarks>
    /// Возвращает все профильные изображения текущего пользователя.
    /// Для владельца профиля privacy фото не применяется.
    /// </remarks>
    /// <returns></returns>
    /// <response code="200">Список фотографий успешно получен. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token. Type: <c>JwtTokenVerificationFailed</c>.</response>
    /// <response code="404">Пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("me/images")]
    [ProducesResponseType(typeof(BaseResponse<string, List<DataImage>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfileImages()
    {
        logger.LogInformation("Начало обработки запроса: (все фотографии пользователя)");

        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetProfileImages(token);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает все фотографии пользователя
    /// </summary>
    /// <remarks>
    /// Возвращает все профильные изображения другого пользователя.
    /// Если privacy владельца запрещает текущему пользователю видеть фото,
    /// backend вернет <c>403</c> с Type <c>PrivacyDenied</c>.
    /// </remarks>
    /// <returns></returns>
    /// <response code="200">Список фотографий успешно получен. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token или доступ к фото запрещен privacy-настройками владельца. Type: <c>JwtTokenVerificationFailed</c> или <c>PrivacyDenied</c>.</response>
    /// <response code="404">Пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{personId}/images")]
    [ProducesResponseType(typeof(BaseResponse<string, List<DataImage>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfileImages([FromRoute] string personId)
    {
        logger.LogInformation("Начало обработки запроса: (все фотографии пользователя)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetProfileImages(token, personId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает полную информацию о пользователе
    /// </summary>
    /// <remarks>
    /// Возвращает полный профиль текущего пользователя, включая список его фотографий.
    /// Для владельца профиля privacy фото не применяется.
    /// Ответ содержит <c>Presence</c> текущего пользователя.
    /// </remarks>
    /// <returns></returns>
    /// <response code="200">Профиль успешно получен. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token. Type: <c>JwtTokenVerificationFailed</c>.</response>
    /// <response code="404">Пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("")]
    [ProducesResponseType(typeof(BaseResponse<string, DataPerson>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, DataPerson>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, DataPerson>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetFullProfile()
    {
        logger.LogInformation("Начало обработки запроса: (полная информация пользователя)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetProfileData(token);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает полную информацию о пользователе
    /// </summary>
    /// <remarks>
    /// Возвращает полный профиль другого пользователя.
    /// Если privacy владельца запрещает текущему пользователю видеть профильные фото,
    /// backend вернет успешный ответ, но поле <c>Images</c> будет <c>null</c>.
    /// Остальные публичные поля профиля остаются доступными.
    /// Ответ содержит <c>Presence</c> пользователя профиля.
    /// </remarks>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    /// <response code="200">Профиль успешно получен; <c>Images</c> может быть <c>null</c> из-за privacy. Type: <c>Ok</c>.</response>
    /// <response code="403">Невалидный jwt token. Type: <c>JwtTokenVerificationFailed</c>.</response>
    /// <response code="404">Пользователь не найден. Type: <c>PersonNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{personId}")]
    [ProducesResponseType(typeof(BaseResponse<string, DataPerson>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, DataPerson>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, DataPerson>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetFullProfile([FromRoute] string personId)
    {
        logger.LogInformation("Начало обработки запроса: (полная информация пользователя)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetProfileData(token, personId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Обновляет информацию в профиле
    /// </summary>
    /// <param name="profile">Данные профиля</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен</response>
    /// <response code="409">Тег занят</response>
    [Authorize]
    [HttpPut]
    [ApiVersion("1.0")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateProfile([FromBody] Profile profile)
    {
        logger.LogInformation("Начало обработки запроса: (обновление информации в профиле)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.UpdateProfileData(token, profile);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
}