namespace ChatFlow.Models.Other;

public class GroupPhotosResponse
{
    /// <summary>
    /// Основная фотография
    /// </summary>
    public string MainPhotoId { get; set; } = string.Empty;

    /// <summary>
    /// Все фотографии
    /// </summary>
    public List<string> PhotoIds { get; set; } = new();
}