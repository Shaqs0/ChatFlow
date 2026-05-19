using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using Microsoft.AspNetCore.Identity;

namespace ChatFlow.Service;

public class AccountService : IAccountService
{
    private readonly IAuthRepository _authRepository;
    private readonly IChatRepository _chatRepository;
    private readonly IMessageRepository _messageRepository;
    private readonly IProfileRepository _profileRepository;
    private readonly ISearchRepository _searchRepository;
    private readonly IOtherPersonDataRepository _otherPersonDataRepository;
    private readonly IS3Service _s3Service;
    private readonly IWebSocketConnectionManager _connectionManager;
    private readonly ITokenValidator _tokenValidator;
    private readonly PasswordHasher<Persons> _passwordHasher;
    private readonly ISessionService _sessionService;
    private readonly LoginAttemptService _loginAttemptService;
    private readonly ILogger<AccountService> _logger;

    public AccountService(
        IAuthRepository authRepository,
        IChatRepository chatRepository,
        IMessageRepository messageRepository,
        IProfileRepository profileRepository,
        ISearchRepository searchRepository,
        IOtherPersonDataRepository otherPersonDataRepository,
        IS3Service s3Service,
        IWebSocketConnectionManager connectionManager,
        ITokenValidator tokenValidator,
        ISessionService sessionService,
        LoginAttemptService loginAttemptService,
        ILogger<AccountService> logger)
    {
        _authRepository = authRepository;
        _chatRepository = chatRepository;
        _messageRepository = messageRepository;
        _profileRepository = profileRepository;
        _searchRepository = searchRepository;
        _otherPersonDataRepository = otherPersonDataRepository;
        _s3Service = s3Service;
        _connectionManager = connectionManager;
        _tokenValidator = tokenValidator;
        _sessionService = sessionService;
        _loginAttemptService = loginAttemptService;
        _logger = logger;
        _passwordHasher = new PasswordHasher<Persons>();
    }

    /// <summary>
    /// Позволяет обновить номер телефона
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="phoneNumber">Номер телефона</param>
    /// <returns></returns>
    public async Task<BaseResponse<string, string>> UpdateNumberPhone(string accessToken, string phoneNumber)
    {
        var (isValid, dataToken) = await _tokenValidator.TryValidateTokenAsync(accessToken);
        
        if (!isValid)
            return ResponseFactory.JwtTokenInvalid<string>();
        
        var checkNumberPhone = await _authRepository.GetUserByPhoneNumberAsync(phoneNumber);
        if (checkNumberPhone != null)
            return ResponseFactory.PhoneNumberInUse<string>();
            
        var person = await _authRepository.GetUserByIdAsync(dataToken!.PersonId);
        if (person == null)
            return ResponseFactory.PersonNotFound<string>();

        // Используем ExecuteUpdate-метод репозитория: он сам сбрасывает кеш по id и обоим телефонам.
        var updated = await _authRepository.UpdatePhoneNumberAsync(person.PersonId, phoneNumber);
        if (!updated)
            return ResponseFactory.PersonNotFound<string>();

        return ResponseFactory.Success("Номер телефона успешно обновлен", "Номер телефона обновлен");
    }
    
    /// <summary>
    /// Позволяет обновить пароль
    /// </summary>
    /// <param name="accessToken">Access токена</param>
    /// <param name="oldPassword">Старый пароль</param>
    /// <param name="newPassword">Новый пароль</param>
    /// <param name="userIpAddress">Ip адрес пользователя</param>
    /// <returns></returns>
    public async Task<BaseResponse<string, string>> UpdatePassword(string accessToken, string oldPassword, string newPassword, string userIpAddress)
    {
        var (isBlocked, nextAllowed) = await _loginAttemptService.CheckBlockStatusAsync(userIpAddress);
        if (isBlocked)
        {
            var nextAllowedAt = nextAllowed ?? DateTime.UtcNow;
            var remaining = nextAllowedAt - DateTime.UtcNow;
            return ResponseFactory.TooManyRequests<string>(nextAllowedAt, remaining);
        }
        
        var (isValid, dataToken) = await _tokenValidator.TryValidateTokenAsync(accessToken);
        if (!isValid)
            return ResponseFactory.JwtTokenInvalid<string>();
            
        var person = await _authRepository.GetUserByIdAsync(dataToken!.PersonId);
        if (person is null)
            return ResponseFactory.PersonNotFound<string>();
        
        if (person.AccountState == AccountState.Blocked)
            return ResponseFactory.AccountBlocked<string>();
        
        var data = await _authRepository.GetSessionByIdAsync(dataToken.PersonId, dataToken.SessionId);

        if (data is null)
        {
            _logger.LogWarning("У пользователя ({personId}) отсутствует сессия: ({sessionId})", person.PersonId, dataToken.SessionId);
            return ResponseFactory.PersonNotFound<string>();
        }
        if (data.CreatedAt + TimeSpan.FromDays(1) > DateTime.UtcNow)
            return ResponseFactory.AccountCooldown<string>("Смену пароля нельзя выполнять в течение 24 часов после входа.");
        
        if (person.PasswordHash is null)
        {
            _logger.LogWarning("У пользователя ({personId}) отсутствует пароль", person.PersonId);
            return ResponseFactory.InvalidPassword<string>("Пароль не найден");
        }
        
        if (_passwordHasher.VerifyHashedPassword(person, person.PasswordHash, oldPassword) != PasswordVerificationResult.Success)
        {
            await _loginAttemptService.RegisterFailedAttemptAsync(userIpAddress);
            Metrics.TrackFailedLogin(userIpAddress);
            return ResponseFactory.InvalidPassword<string>("Данный пароль не верен");
        }
            
        if (oldPassword == newPassword)
            return ResponseFactory.InvalidPassword<string>("Данный пароль уже используется");

        if (!PasswordValidator.TryValidate(newPassword, out var passwordError))
            return ResponseFactory.BadRequest<string>(passwordError);

        await UpdateUserPasswordAsync(person.PersonId, newPassword);
        await _sessionService.RevokeSession(accessToken);
        
        return ResponseFactory.Success("Вы успешно обновили пароль", "успешно");
    }
    
    /// <summary>
    /// Обновляет пароль пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="newPassword">Новый пароль</param>
    private async Task UpdateUserPasswordAsync(string personId, string newPassword)
    {
        // ExecuteUpdate в репозитории атомарно меняет PasswordHash и инкрементит PasswordVersion,
        // а также инвалидирует кеш user:byId и user:byPhone.
        await _authRepository.UpdatePasswordAsync(personId, newPassword);
    }

    /// <summary>
    /// Позволяет выйти пользователю из аккаунта
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <returns></returns>
    public async Task<BaseResponse<string, RevokeSession>> ExitTheSession(string accessToken)
    {
        var (isValid, dataToken) = await _tokenValidator.TryValidateTokenAsync(accessToken);
        if (!isValid)
            return ResponseFactory.JwtTokenInvalid<RevokeSession>();
        
        await _sessionService.RevokeSession(accessToken, dataToken!.SessionId);
        return ResponseFactory.Success("Пользователь успешно вышел из аккаунта", new RevokeSession { SessionId = dataToken.SessionId });
    }

    /// <summary>
    /// Полностью удаляет аккаунт пользователя из всех систем хранения:
    /// MySQL, MongoDB (чаты, сообщения, ключи), ElasticSearch, S3, Redis
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="password">Текущий пароль для подтверждения</param>
    /// <param name="userIpAddress">IP адрес пользователя</param>
    /// <returns></returns>
    public async Task<BaseResponse<string, string>> DeleteAccount(string accessToken, string password, string userIpAddress)
    {
        var (isBlocked, nextAllowed) = await _loginAttemptService.CheckBlockStatusAsync(userIpAddress);
        if (isBlocked)
        {
            var remaining = nextAllowed!.Value - DateTime.UtcNow;
            return ResponseFactory.TooManyRequests<string>(nextAllowed.Value, remaining);
        }
        
        var (isValid, dataToken) = await _tokenValidator.TryValidateTokenAsync(accessToken);
        if (!isValid)
            return ResponseFactory.JwtTokenInvalid<string>();
        
        var person = await _authRepository.GetUserByIdAsync(dataToken!.PersonId);
        if (person is null)
            return ResponseFactory.PersonNotFound<string>();
        
        if (person.AccountState == AccountState.Blocked)
            return ResponseFactory.AccountBlocked<string>();

        var session = await _authRepository.GetSessionByIdAsync(dataToken.PersonId, dataToken.SessionId);
        if (session is null)
        {
            _logger.LogWarning("У пользователя ({personId}) отсутствует сессия: ({sessionId})", person.PersonId, dataToken.SessionId);
            return ResponseFactory.PersonNotFound<string>();
        }
        
        if (session.CreatedAt + TimeSpan.FromDays(1) > DateTime.UtcNow)
            return ResponseFactory.AccountCooldown<string>("Удаление аккаунта нельзя выполнять в течение 24 часов после входа.");
        
        if (person.PasswordHash is null)
        {
            _logger.LogWarning("У пользователя ({personId}) отсутствует пароль для подтверждения удаления", person.PersonId);
            return ResponseFactory.InvalidPassword<string>("Пароль не найден");
        }
        
        if (_passwordHasher.VerifyHashedPassword(person, person.PasswordHash, password) != PasswordVerificationResult.Success)
        {
            await _loginAttemptService.RegisterFailedAttemptAsync(userIpAddress);
            Metrics.TrackFailedLogin(userIpAddress);
            _logger.LogWarning("Неверный пароль при попытке удаления аккаунта ({personId}) с IP {ip}", person.PersonId, userIpAddress);
            return ResponseFactory.InvalidPassword<string>("Данный пароль не верен");
        }
        
        await _loginAttemptService.ResetAttemptsAsync(userIpAddress);

        _logger.LogInformation("Запущен процесс удаления аккаунта ({personId})", person.PersonId);

        try
        {
            await DeleteUserFromAllChatsAsync(person.PersonId);
            await _otherPersonDataRepository.DeletePersonDataAsync(person.PersonId);
            await _searchRepository.DeleteDocumentAsync(person.PersonId);
            await DeleteUserAvatarsAsync(person.PersonId);
            await CloseAllUserConnectionsAsync(person.PersonId);
            await _authRepository.DeleteUserAsync(person.PersonId);
            await _authRepository.ClearUserCacheAsync(person.PersonId);

            _logger.LogInformation("Аккаунт ({personId}) успешно удален", person.PersonId);

            return ResponseFactory.Success("Аккаунт успешно удален", "Аккаунт удален");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Критическая ошибка при удалении аккаунта ({personId}). Возможна частичная очистка данных.", person.PersonId);
            return new BaseResponse<string, string>
            {
                Message = "Произошла ошибка при удалении аккаунта. Попробуйте позже.",
                Successfully = false,
                Status = 500,
                Type = ResponseType.Ok,
                Errors = "Internal Server Error"
            };
        }
    }

    /// <summary>
    /// Удаляет пользователя из всех чатов:
    /// - Личные/секретные чаты удаляются вместе с сообщениями
    /// - В групповых: если пользователь Owner - роль передается старшему (admin > user) по дате вступления;
    ///   если пользователь единственный участник - чат удаляется
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    private async Task DeleteUserFromAllChatsAsync(string personId)
    {
        var chats = await _chatRepository.GetAllChatsByPersonAsync(personId);

        foreach (var chat in chats)
        {
            try
            {
                if (chat.Type == ChatType.Private || chat.Type == ChatType.SecretPrivate)
                {
                    await _messageRepository.DeleteAllMessageAsync(chat.ChatId);
                    await _chatRepository.DeleteChatAsync(chat.ChatId);
                    
                    var otherPersons = chat.Persons.Where(p => p.PersonId != personId).ToList();
                    if (otherPersons.Count > 0)
                        _ = _connectionManager.SendMessageDeleteChat(chat.ChatId, otherPersons);
                }
                else if (chat.Type is ChatType.Group or ChatType.SecretGroup)
                {
                    var me = chat.Persons.FirstOrDefault(p => p.PersonId == personId);
                    if (me is null) continue;

                    var others = chat.Persons.Where(p => p.PersonId != personId).ToList();
                    
                    if (others.Count == 0)
                    {
                        await _messageRepository.DeleteAllMessageAsync(chat.ChatId);
                        await _chatRepository.DeleteGroupChat(chat.ChatId);
                        await _chatRepository.DeleteInvitesForChatAsync(chat.ChatId);
                        
                        await _searchRepository.DeleteDocumentAsync(chat.ChatId);
                        continue;
                    }
                    
                    if (me.Role == Roles.Owner)
                    {
                        var newOwner = others
                            .OrderByDescending(p => p.Role == Roles.Admin)
                            .ThenBy(p => p.JoinedAt)
                            .First();

                        await _chatRepository.ChangeUserRole(chat.ChatId, newOwner.PersonId, Roles.Owner);

                        _ = _connectionManager.SendMessageTransferRole(
                            chat.ChatId,
                            personId,
                            newOwner.PersonId,
                            others.Select(p => p.PersonId).ToList());
                    }

                    await _chatRepository.RemovePersonFromGroupChat(chat.ChatId, personId);

                    _ = _connectionManager.SendMessageRemovePersonInChat(
                        chat.ChatId,
                        personId,
                        others.Select(p => p.PersonId).ToList());
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Ошибка при удалении пользователя ({personId}) из чата {chatId}", personId, chat.ChatId);
            }
        }
    }

    /// <summary>
    /// Удаляет аватары пользователя из S3
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    private async Task DeleteUserAvatarsAsync(string personId)
    {
        try
        {
            var images = await _profileRepository.GetAllImagesAsync(personId);
            foreach (var image in images)
            {
                try
                {
                    await _s3Service.DeleteFileAsync(image.ImageId);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Не удалось удалить файл {imageId} из S3 при удалении аккаунта ({personId})", image.ImageId, personId);
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при удалении аватаров пользователя ({personId})", personId);
        }
    }

    /// <summary>
    /// Закрывает все активные WebSocket-соединения пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    private async Task CloseAllUserConnectionsAsync(string personId)
    {
        try
        {
            var sessions = await _authRepository.GetAllSessionsAsync(personId);
            var sessionIds = sessions.Select(s => s.SessionId).ToList();

            if (sessionIds.Count > 0)
                await _sessionService.CloseConnection(sessionIds, personId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при закрытии WebSocket соединений пользователя ({personId})", personId);
        }
    }
}