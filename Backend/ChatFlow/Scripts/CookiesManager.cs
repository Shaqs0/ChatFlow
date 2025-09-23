namespace ChatFlow.Scripts;

public class CookiesManager
{
    public static void SetAccessTokenCookie(HttpResponse response, string token)
    {
        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.None,
            Expires = DateTimeOffset.Now.AddMinutes(JwtTokenService.AccessTokenLifetimeMinute)
        };
    
        response.Cookies.Append("access_token", token, cookieOptions);
    }
}