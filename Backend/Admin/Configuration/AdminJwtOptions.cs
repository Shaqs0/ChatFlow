namespace Admin.Configuration;

public class AdminJwtOptions
{
    public const string SectionName = "AdminJwt";

    public string Issuer { get; set; } = "ChatFlow.Admin";
    public string Audience { get; set; } = "ChatFlow.Admin";
    public string SigningKey { get; set; } = "";
    public int AccessTokenMinutes { get; set; } = 480;
}
