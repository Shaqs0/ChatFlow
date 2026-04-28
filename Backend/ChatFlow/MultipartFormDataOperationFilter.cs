using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace ChatFlow;

public class MultipartFormDataOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        if (context.MethodInfo.Name == "SendMediaMessage")
        {
            operation.RequestBody = new OpenApiRequestBody
            {
                Required = true,
                Content =
                {
                    ["multipart/form-data"] = new OpenApiMediaType
                    {
                        Schema = new OpenApiSchema
                        {
                            Type = "object",
                            Properties =
                            {
                                ["text"] = new OpenApiSchema
                                {
                                    Type = "string",
                                    Description = "Текст сообщения или caption. Можно оставить пустым, если есть files."
                                },
                                ["signature"] = new OpenApiSchema
                                {
                                    Type = "string",
                                    Nullable = true,
                                    Description = "Только для secret-чата: подпись клиентского encrypted message."
                                },
                                ["keys"] = new OpenApiSchema
                                {
                                    Type = "string",
                                    Nullable = true,
                                    Description = "Только для secret-чата: JSON object deviceId -> encryptedKey."
                                },
                                ["files"] = new OpenApiSchema
                                {
                                    Type = "array",
                                    Description = "Файлы сообщения, максимум 10.",
                                    Items = new OpenApiSchema
                                    {
                                        Type = "string",
                                        Format = "binary"
                                    }
                                }
                            }
                        },
                        Encoding =
                        {
                            ["files"] = new OpenApiEncoding
                            {
                                Style = ParameterStyle.Form,
                                Explode = true
                            }
                        }
                    }
                }
            };
        }

        if (context.MethodInfo.Name == "ReplaceAttachment")
        {
            operation.RequestBody = new OpenApiRequestBody
            {
                Required = true,
                Content =
                {
                    ["multipart/form-data"] = new OpenApiMediaType
                    {
                        Schema = new OpenApiSchema
                        {
                            Type = "object",
                            Required = new HashSet<string> { "file" },
                            Properties =
                            {
                                ["file"] = new OpenApiSchema
                                {
                                    Type = "string",
                                    Format = "binary",
                                    Description = "Новый файл attachment."
                                }
                            }
                        }
                    }
                }
            };
        }
    }
}
