using System.Security.Claims;
using ChatFlow;
using Microsoft.EntityFrameworkCore;

namespace Admin.Middleware;

public class AdminActiveEndpointFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var db = context.HttpContext.RequestServices.GetRequiredService<ApplicationContext>();
        var idStr = context.HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(idStr) || !int.TryParse(idStr, out var id))
            return Results.Unauthorized();

        var admin = await db.AdminUsers.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id);
        if (admin is null || admin.IsDisabled)
            return Results.Json(new { error = "Admin account disabled or missing." }, statusCode: StatusCodes.Status403Forbidden);

        return await next(context);
    }
}
