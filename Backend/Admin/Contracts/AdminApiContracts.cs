using System.Text.Json.Serialization;
using ChatFlow.Enums;
using ChatFlow.Models.Mongo;
using ChatFlow.Models.Response;

namespace Admin.Contracts;

/// <summary>Тело запроса входа администратора.</summary>
/// <param name="Email">Email из таблицы AdminUsers (регистр не важен).</param>
/// <param name="Password">Пароль в открытом виде.</param>
public record LoginRequest(string Email, string Password);

/// <summary>Успешная аутентификация.</summary>
/// <param name="AccessToken">JWT для заголовка <c>Authorization: Bearer {token}</c>.</param>
/// <param name="TokenType">Всегда <c>Bearer</c>.</param>
public record AccessTokenResponse(
    [property: JsonPropertyName("access_token")] string AccessToken,
    [property: JsonPropertyName("token_type")] string TokenType);

/// <summary>Создание нового администратора (только SuperAdmin).</summary>
/// <param name="Email">Уникальный email.</param>
/// <param name="Password">Пароль (хешируется на сервере).</param>
/// <param name="Role"><see cref="AdminRole"/>: SuperAdmin, Admin, Support.</param>
public record CreateAdminRequest(string Email, string Password, AdminRole Role);

/// <summary>Краткая информация об администраторе.</summary>
public record AdminProfileResponse(
    int Id,
    string Email,
    string Role,
    DateTime CreatedAt,
    DateTime? LastLoginAt,
    bool IsDisabled);

/// <summary>Ответ после создания администратора.</summary>
public record CreatedAdminResponse(int Id, string Email, string Role);

/// <summary>Сброс пароля пользователя мессенджера. Если <see cref="NewPassword"/> пустой — генерируется временный пароль.</summary>
public record ResetPasswordRequest(string? NewPassword);

/// <summary>Временный пароль после сброса.</summary>
/// <param name="TemporaryPassword">Новый пароль для передачи пользователю.</param>
public record ResetPasswordResponse(
    [property: JsonPropertyName("temporaryPassword")] string TemporaryPassword);

/// <summary>Страница списка с метаданными пагинации.</summary>
public record PagedResponse<T>(long Total, int Limit, int Offset, IReadOnlyList<T> Items);

/// <summary>Элемент списка пользователей мессенджера.</summary>
public record AdminUserListItemResponse(
    string PersonId,
    string NumberPhone,
    string? Name,
    string? Surname,
    string? Tag,
    string AccountState,
    bool? IsOnline,
    DateTime? LastSeenAt);

/// <summary>Детальная карточка пользователя.</summary>
public record AdminUserDetailResponse(
    string PersonId,
    string NumberPhone,
    string? Email,
    string AccountState,
    DateTime RegistrationTime,
    string RegistrationIp,
    string? Name,
    string? Surname,
    string? Tag,
    string? Description,
    bool? IsOnline,
    DateTime? LastSeenAt,
    IReadOnlyList<AdminImageResponse> Images,
    PrivacySettingsResponse Privacy);

/// <summary>Аватар пользователя.</summary>
public record AdminImageResponse(string ImageId, bool IsPrimary, DateTime Created);

/// <summary>Элемент списка чатов.</summary>
public record AdminChatListItemResponse(
    string ChatId,
    string Type,
    DateTime CreatedAt,
    string? Title,
    IReadOnlyList<string> Participants);

/// <summary>Обновление статуса тикета поддержки.</summary>
public record PatchTicketRequest(SupportTicketStatus Status, int? AssignedAdminId);

/// <summary>Обновление статуса жалобы на пользователя.</summary>
public record PatchReportRequest(UserReportStatus Status, string? Resolution);

/// <summary>Успешная операция без полезной нагрузки.</summary>
public record OkResponse(bool Ok);

/// <summary>Ошибка API.</summary>
/// <param name="Error">Код ошибки (например <c>email_and_password_required</c>, <c>email_taken</c>).</param>
public record ApiErrorResponse([property: JsonPropertyName("error")] string Error);
