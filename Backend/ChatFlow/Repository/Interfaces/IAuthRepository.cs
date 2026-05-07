using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.Other;

namespace ChatFlow.Repository.Interfaces;

public interface IAuthRepository
{
    /// <summary>
    /// Выдает данные пользователя по номеру телефона
    /// </summary>
    /// <param name="phoneNumber">Номер телефона</param>
    /// <returns></returns>
    public Task<Persons?> GetUserByPhoneNumberAsync(string phoneNumber);
    
    /// <summary>
    /// Выдает данные пользователя по ID
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task<Persons?> GetUserByIdAsync(string personId);
    
    /// <summary>
    /// Добавляет нового пользователя
    /// </summary>
    /// <param name="person">Данные пользователя</param>
    /// <returns></returns>
    public Task<bool> AddUserAsync(Persons person);
    
    /// <summary>
    /// Добавляет данные нового пользователя
    /// </summary>
    /// <param name="person">Данные пользователя</param>
    /// <returns></returns>
    public Task<bool> AddUserDataAsync(DataPersons person);
    
    /// <summary>
    /// Блокировка токена
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="token">Токен</param>
    /// <returns></returns>
    public Task AddJwtTokenToBanAsync(string personId, string token);
    
    /// <summary>
    /// Блокировка сессии
    /// </summary>
    /// <param name="sessionId">Идентификатор сессии</param>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task AddSessionToBanAsync(string sessionId, string personId);

    /// <summary>
    /// Добавляет в бан список сессий
    /// </summary>
    /// <param name="sessionIds">Идентификаторы сессий</param>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task AddSessionsToBanAsync(IEnumerable<string> sessionIds, string personId);

    /// <summary>
    /// Проверка токена на блокировку
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="token">Токен</param>
    /// <param name="sessionId">Идентификатор сессии</param>
    /// <returns>True - токен не валиден</returns>
    public Task<bool> IsBannedTokenAsync(string personId, string token, string sessionId);
    
    /// <summary>
    /// Сохраняет данные в БД
    /// </summary>
    /// <returns></returns>
    public Task SaveChangesAsync();
    
    /// <summary>
    /// Возвращает кол-во сессий для пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task<int> GetNumberSessionsAsync(string personId);
    
    /// <summary>
    /// Добавляет новую сессию для пользователя
    /// </summary>
    /// <param name="session">Обьект сессии</param>
    /// <returns></returns>
    public Task<bool> AddSessionAsync(Sessions session);

    /// <summary>
    /// Возвращает объект сессии
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="sessionId">Идентификатор сессии</param>
    /// <returns></returns>
    public Task<Sessions?> GetSessionByIdAsync(string personId, string sessionId);

    /// <summary>
    /// Возвращает все сессии для пользователя 
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="state">Состояние сессии</param>
    /// <returns></returns>
    public IQueryable<Sessions> GetSessionsAsync(string personId, bool state = false);
    
    /// <summary>
    /// Отзывает все токены
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task RevokeAllSessionsAsync(string personId);

    /// <summary>
    /// Возвращает все сессии пользователя (включая отозванные)
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task<List<Sessions>> GetAllSessionsAsync(string personId);

    /// <summary>
    /// Полностью удаляет учетную запись пользователя из MySQL
    /// (Persons + связанные DataPersons и Images по каскаду, а также Sessions)
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task DeleteUserAsync(string personId);

    /// <summary>
    /// Удаляет Redis-кеш, связанный с пользователем
    /// (бан-листы токенов/сессий, кэш существования пользователя, кэш публичных ключей,
    /// кэш профиля, изображений, тега и записи Persons по id/телефону)
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task ClearUserCacheAsync(string personId);

    /// <summary>
    /// Обновляет номер телефона пользователя через ExecuteUpdate (без EF tracking)
    /// и инвалидирует соответствующие кеш-ключи.
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="newPhoneNumber">Новый номер телефона</param>
    /// <returns>true — запись была обновлена</returns>
    public Task<bool> UpdatePhoneNumberAsync(string personId, string newPhoneNumber);

    /// <summary>
    /// Обновляет хеш пароля и увеличивает PasswordVersion через ExecuteUpdate
    /// (без EF tracking) и инвалидирует кеш пользователя.
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="newPasswordHash">Новый хеш пароля</param>
    /// <returns>true — запись была обновлена</returns>
    public Task<bool> UpdatePasswordAsync(string personId, string newPasswordHash);

    /// <summary>
    /// Устанавливает состояние аккаунта и инвалидирует кеш пользователя.
    /// </summary>
    public Task<bool> SetAccountStateAsync(string personId, AccountState state);

    /// <summary>
    /// Возвращает первые take записей пользователей (для прогрева кеша на старте).
    /// </summary>
    /// <param name="take">Сколько записей вернуть</param>
    /// <returns></returns>
    public Task<List<Persons>> GetRecentUsersAsync(int take);
}