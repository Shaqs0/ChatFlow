namespace ChatFlow.Models.Response;

public class GroupPublicKeyResponse
{
    public required string PersonId { get; set; }
    public List<PublicKeyResponse> Keys { get; set; } = new();
}
