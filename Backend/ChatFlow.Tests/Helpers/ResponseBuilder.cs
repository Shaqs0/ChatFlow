using ChatFlow.Enums;
using ChatFlow.Models.Response;

namespace ChatFlow.Tests.Helpers;

public static class ResponseBuilder
{
    public static BaseResponse<string, TData> Ok<TData>(TData data, string message = "OK") =>
        new()
        {
            Message = message,
            Successfully = true,
            Status = 200,
            Type = ResponseType.Ok,
            Data = data
        };

    public static BaseResponse<string, TData> Fail<TData>(
        int status,
        ResponseType type,
        string message = "Error") =>
        new()
        {
            Message = message,
            Successfully = false,
            Status = status,
            Type = type,
            Data = default
        };
}
