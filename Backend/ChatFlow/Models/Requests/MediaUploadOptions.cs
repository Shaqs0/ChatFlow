using ChatFlow.Enums;

namespace ChatFlow.Models.Requests;

public class MediaUploadOptions
{
    public required string StorageKey { get; set; }

    public required string AttachmentId { get; set; }

    public required string ChatId { get; set; }

    public required string MessageId { get; set; }

    public required string ContentType { get; set; }

    public required string OriginalFileName { get; set; }

    public required MediaKind MediaKind { get; set; }

    public required MediaEncryptionType Encryption { get; set; }

    public required long SizeBytes { get; set; }

    public int ChunkSizeBytes { get; set; } = 1024 * 1024;
}
