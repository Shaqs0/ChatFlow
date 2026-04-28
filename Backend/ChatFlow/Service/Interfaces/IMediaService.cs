using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;

namespace ChatFlow.Service.Interfaces;

public interface IMediaService
{
    Task<BaseResponse<string, SendMessage>> SendMediaMessageAsync(
        string accessToken,
        string chatId,
        MediaMessageRequest request,
        CancellationToken cancellationToken);

    Task<BaseResponse<string, MessageAttachment>> ReplaceAttachmentAsync(
        string accessToken,
        string chatId,
        string messageId,
        string attachmentId,
        IFormFile file,
        CancellationToken cancellationToken);

    Task<BaseResponse<string, MediaDownloadResult>> OpenAttachmentAsync(
        string accessToken,
        string chatId,
        string messageId,
        string attachmentId,
        CancellationToken cancellationToken);
}
