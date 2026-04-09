using System.ComponentModel.DataAnnotations;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/groups")]
public class GroupImagesController(ILogger<GroupImagesController> logger, IChatService service): ControllerBase
{
    /// <summary>
    /// Возвращает основное фото группы
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно (файл)</response>
    /// <response code="403">Некорректный jwt токен</response>
    /// <response code="404">Данный чат не найден, фотография не найдена</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/photos/main")]
    [ProducesResponseType(typeof(BaseResponse<string, byte[]>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPhoto([FromRoute] string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetMainPhoto(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        string contentType = "image/jpeg";
        return File(response.Data!, contentType);
    }

    /// <summary>
    /// Возвращает список всех фотографий в группе
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Некорректный jwt токен</response>
    /// <response code="404">Данный чат не найден, изображения не найдены</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/photos")]
    [ProducesResponseType(typeof(BaseResponse<string, List<string>>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAllPhotos(string chatId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetAllPhotos(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает изображение по Id
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="photoId">Идентификатор фотографии</param>
    /// <returns></returns>
    /// <response code="200">Успешно (файл)</response>
    /// <response code="403">Некорректный jwt токен</response>
    /// <response code="404">Данный чат не найден, данное изображение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/photos/{photoId}")]
    [ProducesResponseType(typeof(BaseResponse<string, byte[]>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPhoto(string chatId, string photoId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetPhotoById(token, chatId, photoId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        string contentType = "image/jpeg";
        return File(response.Data!, contentType);
    }

    /// <summary>
    /// Устанавливает изображение основным
    /// </summary>
    /// <remarks>
    /// Чтобы сделать изображение основным нужно иметь права owner или admin
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="photoId">Идентификатор фотографии</param>
    /// <returns></returns>
    /// <response code="200">Изображение успешно установлено как основное</response>
    /// <response code="403">Некорректный jwt токен, вы не состоите в этом чате, недостаточно прав</response>
    /// <response code="404">Данный чат не найден, фотография не найдена</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPut("{chatId}/photos/{photoId}/main")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetMainPhoto(string chatId, string photoId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.SetMainPhoto(token, chatId, photoId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Загружает фотографию для группы
    /// </summary>
    /// <remarks>
    /// <b>Новое фото станет основным.</b> Фотография должна быть квадратная, размером не больше 500х500. все что
    /// свыше будет обрезано. Тип файла .jpeg, вес до 4мб. Должны быть права owner или admin
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="file">Фотография</param>
    /// <param name="top">Отступ сверху для обрезки фото</param>
    /// <param name="left">Отступ слева для обрезки фото</param>
    /// <returns></returns>
    /// <response code="200">Изображение успешно загружено</response>
    /// <response code="400">Некорректный тип файла, файл не выбран или пуст</response>
    /// <response code="403">Некорректный jwt токен, вы не состоите в этом чате, недостаточно прав</response>
    /// <response code="404">Данный чат не найден</response>
    /// <response code="413">Файл слишком большой (больше 4мб)</response>
    /// <response code="502">Не удалось загрузить файл из-за внутренней ошибки</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{chatId}/photos")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<object, object>),StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status502BadGateway)]
    public async Task<IActionResult> UploadPhoto([Required] [FromRoute] string chatId, [Required] IFormFile file, [FromQuery] double? top,
        [FromQuery] double? left)
    {
        logger.LogInformation("Начало обработки запроса: (добавление изображения)");
        if (file.Length == 0)
            return StatusCode(StatusCodes.Status400BadRequest, new BaseResponse<string, string>
            {
                Message = "Файл отсутствует.",
                Type = ResponseType.ImageNotFound,
                Successfully = false, Status = 400,
                Errors = "BadRequest", Data = null
            });

        if (!file.ContentType.Equals("image/jpeg", StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status400BadRequest, new BaseResponse<string, string>
            {
                Message = "Поддерживается только формат JPG.",
                Type = ResponseType.InvalidFile,
                Successfully = false, Status = 400,
                Errors = "BadRequest", Data = null
            });

        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.UploadGroupPhoto(token, chatId, file, top??0, left??0);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Удаляет фотографию группы
    /// </summary>
    /// <remarks>
    /// Чтобы удалить изображение нужно иметь права owner или admin
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="photoId">Идентификатор фотографии</param>
    /// <returns></returns>
    /// <response code="200">Изображение успешно удалено</response>
    /// <response code="403">Некорректный jwt токен, вы не состоите в этом чате, недостаточно прав</response>
    /// <response code="404">Данный чат не найден, данное изображение не найдено</response>
    /// <response code="502">Не удалось удалить изображение из-за внутренней ошибки</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{chatId}/photos/{photoId}")]
    [ProducesResponseType(typeof(BaseResponse<string, string>),StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(BaseResponse<string, object>),StatusCodes.Status502BadGateway)]
    public async Task<IActionResult> DeletePhoto([Required] [FromRoute] string chatId, [Required] [FromRoute] string photoId)
    {
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.DeleteGroupPhoto(token, chatId, photoId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
}