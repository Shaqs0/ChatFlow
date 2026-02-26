using System.Text;
using Prometheus;

namespace ChatFlow.Middleware;

public static class MetricsBasicAuthMiddleware
{
    public static void UseMetricsBasicAuth(this IApplicationBuilder app, string username, string password)
    {
        app.UseWhen(ctx => ctx.Request.Path.StartsWithSegments("/metrics"), appBuilder =>
        {
            appBuilder.Use(async (context, next) =>
            {
                var headers = context.Request.Headers;

                if (!headers.ContainsKey("Authorization"))
                {
                    context.Response.Headers["WWW-Authenticate"] = "Basic";
                    context.Response.StatusCode = 401;
                    await context.Response.WriteAsync("Unauthorized");
                    return;
                }

                var authHeader = headers["Authorization"].ToString();
                var encodedUsernamePassword = authHeader.Substring("Basic ".Length).Trim();
                var decodedBytes = Convert.FromBase64String(encodedUsernamePassword);
                var decoded = Encoding.UTF8.GetString(decodedBytes);
                var parts = decoded.Split(':');

                if (parts.Length != 2 || parts[0] != username || parts[1] != password)
                {
                    context.Response.StatusCode = 403;
                    await context.Response.WriteAsync("Forbidden");
                    return;
                }

                await next(context);
            });

            appBuilder.UseRouting();
            appBuilder.UseAuthorization();
            appBuilder.UseEndpoints(endpoints =>
            {
                endpoints.MapMetrics();
            });
        });
    }
}