using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Requests;

namespace ChatFlow.Repository.Interfaces;

public interface IChatRepository
{
    /// <summary>
    /// Возвращает статус наличия пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task<bool> PersonExistAsync(string personId);
    
    /// <summary>
    /// Возвращает идентификатор личного чата между пользователями
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="otherPersonId">Идентификатор второго пользователя</param>
    /// <returns></returns>
    public Task<string?> GetPrivateChatIdAsync(string personId, string otherPersonId);

    /// <summary>
    /// Возвращает идентификатор чата "Избранное" (чат пользователя с самим собой).
    /// </summary>
    public Task<string?> GetFavoritesChatIdAsync(string personId);
    
    /// <summary>
    /// Создание приватного чата
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="otherPersonId">Идентификатор второго пользователя</param>
    /// <returns></returns>
    public Task<ChatDocument> CreatePrivateChatAsync(string personId, string otherPersonId);

    /// <summary>
    /// Создает чат "Избранное" (сам с собой).
    /// </summary>
    public Task<ChatDocument> CreateFavoritesChatAsync(string personId);

    /// <summary>
    /// Возвращает список существующих пользователей
    /// </summary>
    /// <param name="personIds">Идентификаторы пользователей</param>
    /// <returns></returns>
    public Task<List<string>> GetExistingPersonsAsync(List<string> personIds);
    
    /// <summary>
    /// Создание группового чата
    /// </summary>
    /// <param name="title">Название чата</param>
    /// <param name="ownerPersonId">Id создателя</param>
    /// <param name="personIds">Id добавляемых пользователей</param>
    /// <param name="chatType">Тип документа чата (Group или SecretGroup)</param>
    /// <param name="groupTypeChat">Публичность группы</param>
    /// <returns></returns>
    public Task<ChatDocument> CreateGroupChatAsync(string title, string ownerPersonId, List<string> personIds, ChatType chatType, GroupTypeChat groupTypeChat);
    
    /// <summary>
    /// Добавление пользователя в группу (идемпотентно: повтор для уже состоящего участника не дублирует запись).
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Идентификатор добавляемого пользователя</param>
    /// <returns>Чат после операции и флаг: <c>true</c>, если участник был добавлен сейчас.</returns>
    public Task<(ChatDocument Chat, bool Added)> AddPersonToGroupChat(string chatId, string personId);

    /// <summary>
    /// Удаление пользователя из группы
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Идентификатор добавляемого пользователя</param>
    /// <returns></returns>
    public Task<ChatDocument?> RemovePersonFromGroupChat(string chatId, string personId);

    /// <summary>
    /// Удаляет группу
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    public Task<bool> DeleteGroupChat(string chatId);

    /// <summary>
    /// Редактирует данные группы
    /// </summary>
    /// <param name="chatId">Идентификатор группы</param>
    /// <param name="data">Новые данные группы</param>
    /// <returns></returns>
    public Task<ChatDocument?> EditGroupChat(string chatId, EditGroupChatInfo data);

    public Task<ChatDocument?> SetPrivateChatAutoDeleteMode(string chatId, MessageAutoDeleteMode mode);

    /// <summary>
    /// Изменение Invite кода
    /// </summary>
    /// <param name="chatId"></param>
    /// <param name="inviteCode"></param>
    /// <param name="data"></param>
    /// <returns></returns>
    public Task<ChatDocument?> SetInviteCode(string chatId, string inviteCode, CreateInviteCode data);
    
    /// <summary>
    /// Получение ChatId из Invite кода
    /// </summary>
    /// <param name="inviteCode"></param>
    /// <returns></returns>
    public Task<string?> GetChatIdFromInviteCode(string inviteCode);
    
    public Task<ChatDocument?> AddPhotoToGroupChat(string chatId, string photoId);

    public Task<bool> IsPhotoInGroup(string chatId, string photoId);

    public Task<ChatDocument?> SetMainPhoto(string chatId, string photoId);

    public Task<List<string>> GetAllPhotos(string chatId);

    public Task<string> GetMainPhotoId(string chatId);

    public Task<GroupPhotosResponse> GetGroupPhotos(string chatId);

    public Task<ChatDocument?> RemovePhotoFromGroup(string chatId, string photoId);

    public Task<ChatDocument?> ChangeUserRole(string chatId, string personId, Roles newRole);
    
    /// <summary>
    /// Возвращает все чаты пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task<List<ChatDocument>?> GetChats(string personId);
    
    /// <summary>
    /// Возвращает чаты по идентификатору
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    public Task<ChatDocument?> GetChat(string chatId);

    /// <summary>
    /// Обновляет информацию в чате
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="chatDocument">Информация чата</param>
    /// <returns></returns>
    public Task<bool> UpdateChatDataAsync(string chatId, ChatDocument chatDocument);
    
    /// <summary>
    /// Удаляет чат
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    public Task<bool> DeleteChatAsync(string chatId);

    /// <summary>
    /// Возвращает все чаты, в которых состоит пользователь
    /// (без учета HiddenForUsers, чтобы корректно почистить все ссылки на пользователя)
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task<List<ChatDocument>> GetAllChatsByPersonAsync(string personId);

    /// <summary>
    /// Удаляет invite-записи в MySQL для конкретного чата
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    public Task DeleteInvitesForChatAsync(string chatId);
}