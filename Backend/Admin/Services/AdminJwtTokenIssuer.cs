using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Admin.Configuration;
using ChatFlow.Enums;
using ChatFlow.Models.DB;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Admin.Services;

public class AdminJwtTokenIssuer(IOptions<AdminJwtOptions> options)
{
    private readonly AdminJwtOptions _opt = options.Value;

    public string CreateAccessToken(AdminUser admin)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_opt.SigningKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expires = DateTime.UtcNow.AddMinutes(_opt.AccessTokenMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, admin.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, admin.Email),
            new(ClaimTypes.Role, admin.Role.ToString()),
            new("admin_role", admin.Role.ToString())
        };

        var token = new JwtSecurityToken(
            issuer: _opt.Issuer,
            audience: _opt.Audience,
            claims: claims,
            expires: expires,
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public static bool RoleAtLeast(AdminRole actor, AdminRole required) =>
        required switch
        {
            AdminRole.SuperAdmin => actor == AdminRole.SuperAdmin,
            AdminRole.Admin => actor is AdminRole.SuperAdmin or AdminRole.Admin,
            AdminRole.Support => actor is AdminRole.SuperAdmin or AdminRole.Admin or AdminRole.Support,
            _ => false
        };
}
