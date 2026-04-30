using ChatFlow.Enums;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;

namespace ChatFlow.Service.Interfaces;

public interface IChatService
{
    /// <summary>
    /// Создает личный чат
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="otherPersonId">Идентификатор второго пользователя</param>
    /// <returns></returns>
    public Task<BaseResponse<string, CreateChat>> CreatePrivateChat(string accessToken, string otherPersonId);
    
    /// <summary>
    /// Создает секретный чат
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="otherPersonId">Идентификатор второго пользователя</param>
    /// <returns></returns>
    public Task<BaseResponse<string, CreateChat>> CreateSecretPrivateChat(string accessToken, string otherPersonId);

    /// <summary>
    /// Возвращает (и при необходимости создает) личный чат "Избранное" (чат с самим собой).
    /// Создается лениво при первом открытии из настроек.
    /// </summary>
    public Task<BaseResponse<string, CreateChat>> GetOrCreateFavoritesChat(string accessToken);

    /// <summary>
    /// Создает групповой чат
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="title">Название чата</param>
    /// <param name="personIds">Id добавляемых пользователей</param>
    /// <param name="groupTypeChat">Тип группового чата</param>
    /// <returns></returns>
    public Task<BaseResponse<string, CreateChat>> CreateGroupChat(string accessToken, string title, List<string> personIds, GroupTypeChat groupTypeChat);
    
    /// <summary>
    /// Возвращает чаты пользователя
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <returns></returns>
    public Task<BaseResponse<string, Chats>> GetChats(string accessToken);

    /// <summary>
    /// Возвращает подробную информацию о чате
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    public Task<BaseResponse<string, ChatInfo>> GetChatInfo(string accessToken, string chatId);

    public Task<BaseResponse<string, AutoDeleteSettingsResponse>> UpdateAutoDeleteSettings(
        string accessToken,
        string chatId,
        UpdateAutoDeleteSettingsRequest request);

    /// <summary>
    /// Очищает историю чата
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="isAll">Удалить для всех</param>
    /// <returns></returns>
    public Task<BaseResponse<string, string>> DeleteAllMessages(string accessToken, string chatId, bool isAll = false);

    /// <summary>
    /// Удаляет чат
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="isAll">Удалить для всех</param>
    /// <returns></returns>
    public Task<BaseResponse<string, string>> DeleteChat(string accessToken, string chatId, bool isAll = false);
    
    /// <summary>
    /// Закрепляет сообщение в чате
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <param name="isAll">Удалить для всех</param>
    /// <returns></returns>
    public Task<BaseResponse<string, string>> PinnedMessage(string accessToken, string chatId, string messageId, bool isAll = false);
    
    /// <summary>
    /// Открепляет сообщение в чате
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <param name="isAll">Удалить для всех</param>
    /// <returns></returns>
    public Task<BaseResponse<string, string>> UnPinnedMessage(string accessToken, string chatId, string messageId, bool isAll = false);
    
    /// <summary>
    /// Выдает закрепленные сообщения в чате
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    public Task<BaseResponse<string, PinnedMessage>> GetPinnedMessage(string accessToken, string chatId);
    
    
    
    /// <summary>
    /// Добавление пользователя в группу
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Кого добавляют</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> AddPersonToGroup(string accessToken, string chatId, string personId);
    
    /// <summary>
    /// Добавление пользователя в публичную группу
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> JoinPersonToGroup(string accessToken, string chatId);

    /// <summary>
    /// Выйти из группы
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> LeaveGroup(string accessToken, string chatId);

    /// <summary>
    /// Удалить из группы
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Кого удаляют</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> KickPerson(string accessToken, string chatId, string personId);

    /// <summary>
    /// Удаление группы
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> DeleteGroup(string accessToken, string chatId);

    /// <summary>
    /// Редактирование группы
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="data">Данные для редактирования</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> EditGroup(string accessToken, string chatId, EditGroupChatInfo data);

    /// <summary>
    /// Получить подробные данные о группе
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    Task<BaseResponse<string, ChatData>> GetGroup(string accessToken, string chatId);

    /// <summary>
    /// Возвращает активные публичные ключи устройств всех участников группы.
    /// Используется клиентом для E2E-шифрования сообщений в секретных группах.
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор группы</param>
    /// <returns></returns>
    Task<BaseResponse<string, List<GroupPublicKeyResponse>>> GetGroupPublicKeys(string accessToken, string chatId);

    /// <summary>
    /// Получить ссылку приглашение
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <returns></returns>
    Task<BaseResponse<string, InviteData>> GetInvite(string accessToken, string chatId);

    /// <summary>
    /// Создать/перевыпустить ссылку приглашение
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="inviteSettings"></param>
    /// <returns></returns>
    Task<BaseResponse<string, InviteData>> CreateInvite(string accessToken, string chatId, CreateInviteCode inviteSettings);

    /// <summary>
    /// Присоединиться в группу по ссылке приглашения
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="inviteCode">Инвайт код</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> JoinByInvite(string accessToken, string inviteCode);

    /// <summary>
    /// Назначение ролей
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="chatId">Идентификатор пользователя</param>
    /// <param name="toPersonId">Идентификатор пользователя кому меняется роль</param>
    /// <param name="newRole">Новая роль пользователю</param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> ChangeRole(string accessToken, string chatId, string toPersonId, Roles newRole);
    
    /// <summary>
    /// Выдает информацию приватного чата
    /// </summary>
    /// <param name="accessToken">Access токен</param>
    /// <param name="inviteCode">Инвайт код</param>
    /// <returns></returns>
    Task<BaseResponse<string, GetInfoPrivateChat>> GetInfoInvite(string accessToken, string inviteCode);
    
    /// <summary>
    /// Загружает изображение для чата
    /// </summary>
    /// <param name="accessToken"></param>
    /// <param name="chatId"></param>
    /// <param name="file"></param>
    /// <param name="top"></param>
    /// <param name="left"></param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> UploadGroupPhoto(string accessToken, string chatId, IFormFile file, double top, double left);

    /// <summary>
    /// Устанавливает изображение основным
    /// </summary>
    /// <param name="accessToken"></param>
    /// <param name="chatId"></param>
    /// <param name="photoId"></param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> SetMainPhoto(string accessToken, string chatId, string photoId);

    /// <summary>
    /// Возвращает список всех фотографий
    /// </summary>
    /// <param name="accessToken"></param>
    /// <param name="chatId"></param>
    /// <returns></returns>
    Task<BaseResponse<string, List<string>>> GetAllPhotos(string accessToken, string chatId);

    /// <summary>
    /// Возвращает основное фото
    /// </summary>
    /// <param name="accessToken"></param>
    /// <param name="chatId"></param>
    /// <returns></returns>
    Task<BaseResponse<string, byte[]>> GetMainPhoto(string accessToken, string chatId);

    /// <summary>
    /// Возвращает фото по id
    /// </summary>
    /// <param name="accessToken"></param>
    /// <param name="chatId"></param>
    /// <param name="photoId"></param>
    /// <returns></returns>
    Task<BaseResponse<string, byte[]>> GetPhotoById(string accessToken, string chatId, string photoId);
    
    /// <summary>
    /// Удаляет фото в группе по id
    /// </summary>
    /// <param name="accessToken"></param>
    /// <param name="chatId"></param>
    /// <param name="photoId"></param>
    /// <returns></returns>
    Task<BaseResponse<string, string>> DeleteGroupPhoto(string accessToken, string chatId, string photoId);
}