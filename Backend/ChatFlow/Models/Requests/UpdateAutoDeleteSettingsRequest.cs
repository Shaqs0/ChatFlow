using ChatFlow.Enums;

namespace ChatFlow.Models.Requests;

public class UpdateAutoDeleteSettingsRequest
{
    /// <summary>
    /// Общий для обоих собеседников таймер автоудаления после прочтения сообщения получателем.
    /// </summary>
    public MessageAutoDeleteMode Mode { get; set; } = MessageAutoDeleteMode.Off;
}
