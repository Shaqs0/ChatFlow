namespace ChatFlow.Models.Response;

public class MediaDownloadResult
{
    public required Stream Stream { get; set; }

    public required string ContentType { get; set; }

    public required string FileName { get; set; }

    public long SizeBytes { get; set; }
}
