using System.ComponentModel.DataAnnotations;
using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Net.Http.Headers;

namespace ChatFlow.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Produces("application/json")]
[Route("v{version:apiVersion}/chats")]
public class MessagesController(ILogger<MessagesController> logger, IMessageService service, IMediaService mediaService): ControllerBase
{
    /// <summary>
    /// Выдает все сообщения с пагинацией
    /// </summary>
    /// <remarks>
    /// Если для секретного чата поля Signature и Keys отсутствует, то сообщение было переслано из другого чата и его можно не расшифровывать 
    /// Системные сообщения имеют <c>MessageType = Service</c> и поле <c>ServiceMessage</c>; их создает backend при важных действиях в чате.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="limit">Кол-во сообщений в выдаче</param>
    /// <param name="offset">Отступ от начала списка</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен или пользователь не состоит в чате</response>
    /// <response code="404">Чат или сообщения не найдены</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/messages")]
    [ProducesResponseType(typeof(BaseResponse<string, MessagesPagination>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, MessagesPagination>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, MessagesPagination>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMessages([Required] [FromRoute] string chatId, [FromQuery] int limit = 30,
        [FromQuery] int offset = 0)
    {
        logger.LogInformation("Начало обработки запроса: (все сообщения чата)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetMessagesChatAsync(token, chatId, limit, offset);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Выдает последнее сообщение чата
    /// </summary>
    /// <remarks>
    /// Если для секретного чата поля Signature и Keys отсутствует, то сообщение было переслано из другого чата и его можно не расшифровывать 
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен или пользователь не состоит в чате</response>
    /// <response code="404">Чат или сообщения не найдены</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/messages/last")]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMessageLast([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (последнее сообщение)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetLastMessageAsync(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Возвращает информацию о сообщении
    /// </summary>
    /// <remarks>
    /// Нужна например, чтобы узнать содержимое пересылаемого сообщения
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/messages/{messageId}")]
    public async Task<IActionResult> GetMessage([Required] [FromRoute] string chatId, [Required] [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (данные сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetMessageDataAsync(token, chatId, messageId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    
    /// <summary>
    /// Позволяет изменить сообщение
    /// </summary>
    /// <remarks>
    /// Пересылаемое сообщение нельзя изменить.
    /// Системное сообщение (<c>MessageType = Service</c>) также нельзя изменить.
    /// Текст редактируется этой JSON-ручкой. Медиафайлы не передаются здесь, потому что большие multipart upload
    /// отделены в <c>PUT /v1/chats/{chatId}/messages/{messageId}/media/{attachmentId}</c>.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщение</param>
    /// <param name="message">Объект обновляемого сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="400">Сообщение не было изменено</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате, нет прав на редактирование или сообщение системное</response>
    /// <response code="404">Чат или сообщения не найдены</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPut("{chatId}/messages/{messageId}")]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateMessage([Required] [FromRoute] string chatId,
        [Required] [FromRoute] string messageId, [Required] [FromBody] UpdateMessage message)
    {
        logger.LogInformation("Начало обработки запроса: (изменение сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.UpdateMessageAsync(token, chatId, messageId, message);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Позволяет удалить сообщение
    /// </summary>
    /// <remarks>
    /// После удаления MongoDB-документа backend best-effort удаляет все связанные media objects из S3.
    /// Если S3 delete временно не удался, ошибка логируется для последующей операционной очистки, а само сообщение уже удалено.
    /// Системные сообщения (<c>MessageType = Service</c>) нельзя удалять.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="204">Сообщение удалено, связанные media attachments поставлены на удаление из S3.</response>
    /// <response code="400">Сообщение не было удалено</response>
    /// <response code="403">Невалидный jwt токен, пользователь не состоит в чате или сообщение системное</response>
    /// <response code="404">Чат или сообщения не найдены</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpDelete("{chatId}/messages/{messageId}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageData>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteMessage([Required] [FromRoute] string chatId,
        [Required] [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (удаление сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.DeleteMessageAsync(token, chatId, messageId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return NoContent();
    }
    
    /// <summary>
    /// Позволяет отправить сообщение
    /// </summary>
    /// <remarks>
    /// Для обычных личных и групповых чатов backend шифрует текст на сервере, поэтому поля <c>Signature</c> и <c>Keys</c>
    /// передавать нельзя. Для секретных личных и секретных групповых чатов сообщение должно быть уже зашифровано клиентом,
    /// а <c>Signature</c> и <c>Keys</c> обязательны.
    ///
    /// Для личных чатов (<c>Private</c> и <c>SecretPrivate</c>) перед сохранением сообщения backend повторно проверяет
    /// block/privacy статус между участниками. Это защищает старые уже созданные чаты после изменения настроек приватности.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата в который отправить сообщение</param>
    /// <param name="message">Данные сообщения</param>
    /// <param name="cancellationToken">Токен отмены отправки сообщения</param>
    /// <returns></returns>
    /// <response code="200">Сообщение успешно отправлено. Type: <c>Ok</c>.</response>
    /// <response code="400">Переданы недопустимые поля для типа чата или отсутствуют обязательные поля E2E-сообщения. Type: <c>InvalidMessageFields</c> или <c>MissingRequiredFields</c>.</response>
    /// <response code="403">Невалидный jwt token, пользователь не состоит в чате, нет прав писать в чат, пользователь заблокирован или privacy запрещает ЛС. Type: <c>JwtTokenVerificationFailed</c>, <c>UserNotInChat</c>, <c>AccessDenied</c>, <c>UserBlocked</c>, <c>BlockedByUser</c> или <c>PrivacyDenied</c>.</response>
    /// <response code="404">Чат или reply-сообщение не найдено. Type: <c>ChatNotFound</c> или <c>MessageNotFound</c>.</response>
    [Authorize]
    [HttpPost("{chatId}/messages")]
    [ApiVersion("1.0")]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SendMessage([Required] [FromRoute] string chatId, [FromBody] Message message, CancellationToken cancellationToken)
    {
        logger.LogInformation("Начало обработки запроса: (отправка сообщения)");
        try
        {
            var token = HttpContext.Request.Cookies["access_token"]!;

            var response = await service.SendMessageAsync(token, chatId, message, cancellationToken);

            if (!response.Successfully)
                return StatusCode(response.Status, response);

            return Ok(response);
        }
        catch (OperationCanceledException)
        {
            return StatusCode(StatusCodes.Status499ClientClosedRequest, "Client closed request");
        }
    }

    /// <summary>
    /// Отправляет сообщение с медиафайлами.
    /// </summary>
    /// <remarks>
    /// Принимает <c>multipart/form-data</c>: поле <c>text</c>, массив <c>files</c>, а для secret-чата также
    /// <c>signature</c> и <c>keys</c>. Можно отправить media-only сообщение без текста, если есть хотя бы один файл.
    ///
    /// Лимиты: максимум 10 файлов, 500 MB на файл и 2 GB суммарно на сообщение.
    /// В обычных чатах backend шифрует файлы AES-GCM chunked и текст серверным message encryption.
    /// В secret-чатах backend не шифрует файлы и считает, что клиент уже передал encrypted payload.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата.</param>
    /// <param name="cancellationToken">Токен отмены загрузки.</param>
    /// <response code="200">Сообщение создано. Type: <c>Ok</c>.</response>
    /// <response code="400">Нет текста и файлов, слишком много файлов, некорректные secret-поля или файл не прошел validation. Type: <c>MissingRequiredFields</c>, <c>TooManyFiles</c>, <c>InvalidMessageFields</c>, <c>InvalidFile</c>.</response>
    /// <response code="403">JWT невалиден, пользователь не состоит в чате, нет прав писать или privacy/block запрещает сообщение. Type: <c>JwtTokenVerificationFailed</c>, <c>UserNotInChat</c>, <c>AccessDenied</c>, <c>UserBlocked</c>, <c>BlockedByUser</c>, <c>PrivacyDenied</c>.</response>
    /// <response code="404">Чат не найден. Type: <c>ChatNotFound</c>.</response>
    /// <response code="413">Файл или суммарный payload превышает лимит. Type: <c>FileTooLarge</c>.</response>
    /// <response code="415">Неподдерживаемый MIME или magic bytes не совпали. Type: <c>UnsupportedMediaType</c> или <c>InvalidFile</c>.</response>
    [Authorize]
    [HttpPost("{chatId}/messages/media")]
    [ApiVersion("1.0")]
    [RequestSizeLimit(2_200_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 2_200_000_000, ValueLengthLimit = int.MaxValue, MultipartHeadersLengthLimit = int.MaxValue)]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> SendMediaMessage(
        [Required] [FromRoute] string chatId,
        CancellationToken cancellationToken)
    {
        logger.LogInformation("Начало обработки запроса: (отправка сообщения с медиа)");
        var tempFiles = new List<(string Path, FileStream Stream)>();
        try
        {
            var request = await ReadMediaMessageRequestAsync(tempFiles, cancellationToken);
            var token = HttpContext.Request.Cookies["access_token"]!;
            var response = await mediaService.SendMediaMessageAsync(token, chatId, request, cancellationToken);
            if (!response.Successfully)
                return StatusCode(response.Status, response);

            return Ok(response);
        }
        catch (OperationCanceledException)
        {
            return StatusCode(StatusCodes.Status499ClientClosedRequest, "Client closed request");
        }
        catch (BadHttpRequestException ex) when (ex.StatusCode == StatusCodes.Status413PayloadTooLarge)
        {
            return StatusCode(StatusCodes.Status413PayloadTooLarge, new BaseResponse<string, SendMessage>
            {
                Message = "Размер запроса превышает допустимый лимит",
                Type = ResponseType.FileTooLarge,
                Status = 413,
                Successfully = false,
                Errors = "Payload Too Large"
            });
        }
        catch (InvalidDataException ex)
        {
            return BadRequest(new BaseResponse<string, SendMessage>
            {
                Message = ex.Message,
                Type = ResponseType.InvalidFile,
                Status = 400,
                Successfully = false,
                Errors = "Bad Request"
            });
        }
        catch (IOException ex)
        {
            return BadRequest(new BaseResponse<string, SendMessage>
            {
                Message = $"Некорректный multipart/form-data: {ex.Message}",
                Type = ResponseType.InvalidFile,
                Status = 400,
                Successfully = false,
                Errors = "Bad Request"
            });
        }
        finally
        {
            CleanupTempFiles(tempFiles);
        }
    }

    /// <summary>
    /// Скачивает media attachment сообщения.
    /// </summary>
    /// <remarks>
    /// Файл отдается только через backend, без публичного S3 URL. Перед выдачей проверяется JWT, membership,
    /// скрытие/очистка истории и доступ к secret-сообщению по device key. Для обычных чатов backend расшифровывает
    /// AES-GCM chunks и стримит plaintext. Для secret-чата отдается клиентский encrypted payload.
    /// </remarks>
    /// <response code="200">Файл найден и отдается stream-response.</response>
    /// <response code="403">JWT невалиден или пользователь не состоит в чате.</response>
    /// <response code="404">Чат, сообщение или attachment не найден.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/messages/{messageId}/media/{attachmentId}")]
    [ProducesResponseType(typeof(FileStreamResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, MediaDownloadResult>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, MediaDownloadResult>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadAttachment(
        [Required] [FromRoute] string chatId,
        [Required] [FromRoute] string messageId,
        [Required] [FromRoute] string attachmentId,
        CancellationToken cancellationToken)
    {
        logger.LogInformation("Начало обработки запроса: (download media attachment)");
        var token = HttpContext.Request.Cookies["access_token"]!;
        var response = await mediaService.OpenAttachmentAsync(token, chatId, messageId, attachmentId, cancellationToken);
        if (!response.Successfully || response.Data is null)
            return StatusCode(response.Status, response);

        return File(response.Data.Stream, response.Data.ContentType, response.Data.FileName);
    }

    /// <summary>
    /// Заменяет один media attachment сообщения.
    /// </summary>
    /// <remarks>
    /// Текст сообщения редактируется обычной JSON-ручкой, а тяжелые файлы заменяются этой отдельной multipart-ручкой.
    /// Старый S3 object удаляется после успешного сохранения новой metadata. Для secret-чата файл сохраняется pass-through.
    /// </remarks>
    /// <response code="200">Attachment заменен. Type: <c>Ok</c>.</response>
    /// <response code="400">Файл пустой или не прошел validation. Type: <c>InvalidFile</c>.</response>
    /// <response code="403">JWT невалиден, пользователь не состоит в чате или не является автором сообщения.</response>
    /// <response code="404">Сообщение или attachment не найден.</response>
    /// <response code="413">Файл превышает 500 MB. Type: <c>FileTooLarge</c>.</response>
    /// <response code="415">Неподдерживаемый MIME или magic bytes не совпали.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPut("{chatId}/messages/{messageId}/media/{attachmentId}")]
    [RequestSizeLimit(550_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 550_000_000, ValueLengthLimit = int.MaxValue, MultipartHeadersLengthLimit = int.MaxValue)]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(BaseResponse<string, MessageAttachment>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageAttachment>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageAttachment>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageAttachment>), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageAttachment>), StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType(typeof(BaseResponse<string, MessageAttachment>), StatusCodes.Status415UnsupportedMediaType)]
    public async Task<IActionResult> ReplaceAttachment(
        [Required] [FromRoute] string chatId,
        [Required] [FromRoute] string messageId,
        [Required] [FromRoute] string attachmentId,
        CancellationToken cancellationToken)
    {
        logger.LogInformation("Начало обработки запроса: (replace media attachment)");
        var tempFiles = new List<(string Path, FileStream Stream)>();
        try
        {
            var file = await ReadSingleFileAsync(tempFiles, cancellationToken);
            var token = HttpContext.Request.Cookies["access_token"]!;
            var response = await mediaService.ReplaceAttachmentAsync(token, chatId, messageId, attachmentId, file, cancellationToken);
            if (!response.Successfully)
                return StatusCode(response.Status, response);

            return Ok(response);
        }
        catch (InvalidDataException ex)
        {
            return BadRequest(new BaseResponse<string, MessageAttachment>
            {
                Message = ex.Message,
                Type = ResponseType.InvalidFile,
                Status = 400,
                Successfully = false,
                Errors = "Bad Request"
            });
        }
        catch (IOException ex)
        {
            return BadRequest(new BaseResponse<string, MessageAttachment>
            {
                Message = $"Некорректный multipart/form-data: {ex.Message}",
                Type = ResponseType.InvalidFile,
                Status = 400,
                Successfully = false,
                Errors = "Bad Request"
            });
        }
        finally
        {
            CleanupTempFiles(tempFiles);
        }
    }

    /// <summary>
    /// Позволяет отправить сообщение с ответом
    /// </summary>
    /// <remarks>
    /// Работает как обычная отправка сообщения, но дополнительно проверяет существование сообщения,
    /// на которое пользователь отвечает. Для личных чатов также применяется проверка block/privacy статуса.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата в который отправить сообщение</param>
    /// <param name="messageId">Идентификатор отвечаемого сообщения</param>
    /// <param name="message">Данные сообщения</param>
    /// <param name="cancellationToken">Токен отмены отправки сообщения</param>
    /// <returns></returns>
    /// <response code="200">Сообщение-ответ успешно отправлено. Type: <c>Ok</c>.</response>
    /// <response code="400">Переданы недопустимые поля для типа чата или отсутствуют обязательные поля E2E-сообщения. Type: <c>InvalidMessageFields</c> или <c>MissingRequiredFields</c>.</response>
    /// <response code="403">Невалидный jwt token, пользователь не состоит в чате, нет прав писать в чат, пользователь заблокирован или privacy запрещает ЛС. Type: <c>JwtTokenVerificationFailed</c>, <c>UserNotInChat</c>, <c>AccessDenied</c>, <c>UserBlocked</c>, <c>BlockedByUser</c> или <c>PrivacyDenied</c>.</response>
    /// <response code="404">Чат или сообщение, на которое идет ответ, не найдено. Type: <c>ChatNotFound</c> или <c>MessageNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{chatId}/messages/{messageId}/reply")]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SendReplyMessage([Required] [FromRoute] string chatId, [Required] [FromRoute] string messageId, [FromBody] Message message, CancellationToken cancellationToken)
    {
        logger.LogInformation("Начало обработки запроса: (отправка сообщения c ответом)");
        try
        {
            var token = HttpContext.Request.Cookies["access_token"]!;

            var response = await service.SendReplyMessageAsync(token, chatId, messageId, message, cancellationToken);

            if (!response.Successfully)
                return StatusCode(response.Status, response);

            return Ok(response);
        }
        catch (OperationCanceledException)
        {
            return StatusCode(StatusCodes.Status499ClientClosedRequest, "Client closed request");
        }
    }

    /// <summary>
    /// Позволяет переслать сообщение
    /// </summary>
    /// <remarks>
    /// Если передан объект <c>message</c>, он будет отправлен ответом на пересылаемое сообщение,
    /// и в ответе будет объект нового сообщения, а не пересылаемого.
    ///
    /// Нельзя пересылать из секретного чата и нельзя пересылать в секретный чат.
    /// Если целевой чат является личным, backend проверяет block/privacy статус с собеседником перед сохранением.
    /// </remarks>
    /// <param name="chatId">Идентификатор чата откуда переслать сообщение</param>
    /// <param name="messageId">Идентификатор пересылаемого сообщения</param>
    /// <param name="request">Данные для пересылки сообщения</param>
    /// <param name="cancellationToken">Токен отмены отправки сообщения</param>
    /// <returns></returns>
    /// <response code="200">Сообщение успешно переслано. Type: <c>Ok</c>.</response>
    /// <response code="400">В дополнительном сообщении переданы недопустимые поля для обычного чата. Type: <c>InvalidMessageFields</c>.</response>
    /// <response code="403">Невалидный jwt token, пользователь не состоит в исходном/целевом чате, пересылка из/в секретный чат запрещена, нет прав писать в целевой чат, пользователь заблокирован или privacy запрещает ЛС. Type: <c>JwtTokenVerificationFailed</c>, <c>UserNotInChat</c>, <c>DeniedForwardFromSecretChat</c>, <c>AccessDenied</c>, <c>UserBlocked</c>, <c>BlockedByUser</c> или <c>PrivacyDenied</c>.</response>
    /// <response code="404">Исходный чат, целевой чат или пересылаемое сообщение не найдено. Type: <c>ChatNotFound</c> или <c>MessageNotFound</c>.</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{chatId}/messages/{messageId}/forward")]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, SendMessage>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SendMessage1([Required] [FromRoute] string chatId, [Required] [FromRoute] string messageId, [FromBody] ForwardMessageRequest request, CancellationToken cancellationToken)
    {
        logger.LogInformation("Начало обработки запроса: (отправка пересылаемого сообщения)");
        try
        {
            var token = HttpContext.Request.Cookies["access_token"]!;

            var response = await service.SendForwardMessageAsync(token, chatId, messageId, request, cancellationToken);

            if (!response.Successfully)
                return StatusCode(response.Status, response);

            return Ok(response);
        }
        catch (OperationCanceledException)
        {
            return StatusCode(StatusCodes.Status499ClientClosedRequest, "Client closed request");
        }
    }
    
    /// <summary>
    /// Позволяет отметить сообщение как прочитанное
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, не состоишь в чате, запрещено для этого сообщения</response>
    /// <response code="404">Чат или сообщение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpPost("{chatId}/messages/{messageId}/read")]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, string>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetMessageTheView([Required] [FromRoute] string chatId, [Required]  [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (прочтение сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.ReadTheMessage(token, chatId, messageId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }
    
    /// <summary>
    /// Выдача просмотров для сообщения
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, не состоишь в чате, запрещено для этого сообщения</response>
    /// <response code="404">Чат или сообщение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/messages/{messageId}/read")]
    [ProducesResponseType(typeof(BaseResponse<string, List<PersonReadMessage>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, List<PersonReadMessage>>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, List<PersonReadMessage>>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMessageTheView([Required] [FromRoute] string chatId, [Required]  [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (выдача просмотров для сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetTheReadMessage(token, chatId, messageId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    /// <summary>
    /// Выдача кол-ва просмотров для сообщения
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, не состоишь в чате</response>
    /// <response code="404">Чат или сообщение не найдено</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/messages/{messageId}/read/count")]
    [ProducesResponseType(typeof(BaseResponse<string, CountReadMessage>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, CountReadMessage>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, CountReadMessage>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCountViewTheMessageAsync([Required] [FromRoute] string chatId,
        [Required] [FromRoute] string messageId)
    {
        logger.LogInformation("Начало обработки запроса: (выдача кол-ва просмотров для сообщения)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetTheCountReadMessage(token, chatId, messageId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }


    /// <summary>
    /// Выдает кол-во непрочитанных сообщений
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    /// <response code="200">Успешно</response>
    /// <response code="403">Невалидный jwt токен, не состоишь в чате</response>
    /// <response code="404">Чат не найден</response>
    [Authorize]
    [ApiVersion("1.0")]
    [HttpGet("{chatId}/messages/unread")]
    [ProducesResponseType(typeof(BaseResponse<string, UnReadMessageResult>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(BaseResponse<string, UnReadMessageResult>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(BaseResponse<string, UnReadMessageResult>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetUnReadMessageAsync([Required] [FromRoute] string chatId)
    {
        logger.LogInformation("Начало обработки запроса: (выдача кол-ва непросмотренных сообщений)");
        var token = HttpContext.Request.Cookies["access_token"]!;

        var response = await service.GetUnReadMessageAsync(token, chatId);

        if (!response.Successfully)
            return StatusCode(response.Status, response);

        return Ok(response);
    }

    private async Task<MediaMessageRequest> ReadMediaMessageRequestAsync(
        List<(string Path, FileStream Stream)> tempFiles,
        CancellationToken cancellationToken)
    {
        if (!Request.HasFormContentType)
            throw new InvalidDataException("Content-Type multipart/form-data обязателен");

        var form = await Request.ReadFormAsync(cancellationToken);
        var request = new MediaMessageRequest
        {
            Text = form["text"].FirstOrDefault() ?? string.Empty,
            Signature = form["signature"].FirstOrDefault(),
            Keys = form["keys"].FirstOrDefault()
        };

        request.Files.AddRange(form.Files.GetFiles("files"));
        request.Files.AddRange(form.Files.GetFiles("files[]"));
        request.Files.AddRange(form.Files.GetFiles("file"));
        request.Files.AddRange(form.Files.GetFiles("file[]"));

        if (request.Files.Count == 0)
            request.Files.AddRange(form.Files);

        return request;
    }

    private async Task<IFormFile> ReadSingleFileAsync(
        List<(string Path, FileStream Stream)> tempFiles,
        CancellationToken cancellationToken)
    {
        if (!Request.HasFormContentType)
            throw new InvalidDataException("Content-Type multipart/form-data обязателен");

        var form = await Request.ReadFormAsync(cancellationToken);
        var file = form.Files.GetFile("file") ?? form.Files.FirstOrDefault();
        if (file is not null)
            return file;

        throw new InvalidDataException("Файл не найден в multipart/form-data");
    }

    private MultipartReader CreateMultipartReader()
    {
        if (string.IsNullOrWhiteSpace(Request.ContentType))
            throw new InvalidDataException("Content-Type multipart/form-data обязателен");

        var mediaType = MediaTypeHeaderValue.Parse(Request.ContentType);
        var boundary = HeaderUtilities.RemoveQuotes(mediaType.Boundary).Value;
        if (string.IsNullOrWhiteSpace(boundary))
            throw new InvalidDataException("Multipart boundary не найден");

        return new MultipartReader(boundary, Request.Body);
    }

    private static async Task<IFormFile> ReadSectionFileAsync(
        MultipartSection section,
        ContentDispositionHeaderValue contentDisposition,
        List<(string Path, FileStream Stream)> tempFiles,
        CancellationToken cancellationToken)
    {
        var tempPath = Path.GetTempFileName();
        var fileStream = new FileStream(tempPath, FileMode.Create, FileAccess.ReadWrite, FileShare.Read);
        await section.Body.CopyToAsync(fileStream, cancellationToken);
        fileStream.Position = 0;
        tempFiles.Add((tempPath, fileStream));

        var name = HeaderUtilities.RemoveQuotes(contentDisposition.Name).Value ?? "files";
        var fileName = HeaderUtilities.RemoveQuotes(contentDisposition.FileNameStar).Value
                       ?? HeaderUtilities.RemoveQuotes(contentDisposition.FileName).Value
                       ?? "file";

        return new FormFile(fileStream, 0, fileStream.Length, name, fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = section.ContentType ?? "application/octet-stream"
        };
    }

    private static void CleanupTempFiles(List<(string Path, FileStream Stream)> tempFiles)
    {
        foreach (var (path, stream) in tempFiles)
        {
            stream.Dispose();
            try
            {
                System.IO.File.Delete(path);
            }
            catch
            {
                // Best-effort cleanup for multipart temp files.
            }
        }
    }
}