namespace ChatFlow.Scripts;

public class CookiesManager
{
    public static void SetAccessTokenCookie(HttpResponse response, string accessToken, string refreshToken)
    {
        var accessCookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = true, 
            SameSite = SameSiteMode.None,
            Expires = DateTimeOffset.Now.AddMinutes(JwtTokenService.AccessTokenLifetimeMinute)
        };

        var refreshCookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.None,
            Expires = DateTimeOffset.Now.AddDays(JwtTokenService.RefreshTokenLifetimeDay)
        };
        
    
        response.Cookies.Append("access_token", accessToken, accessCookieOptions);
        response.Cookies.Append("refresh_token", refreshToken, refreshCookieOptions);
    }
}