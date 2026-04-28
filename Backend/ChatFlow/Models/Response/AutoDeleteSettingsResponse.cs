using ChatFlow.Enums;
using System.Text.Json.Serialization;

namespace ChatFlow.Models.Response;

public class AutoDeleteSettingsResponse
{
    public MessageAutoDeleteMode Mode { get; set; } = MessageAutoDeleteMode.Off;

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Seconds { get; set; }
}
