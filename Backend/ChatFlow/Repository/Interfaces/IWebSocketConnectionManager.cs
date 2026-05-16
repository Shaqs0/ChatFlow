using System.Net.WebSockets;
using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Response;

namespace ChatFlow.Repository.Interfaces;

public interface IWebSocketConnectionManager
{
    /// <summary>
    /// Добавление подключения пользователя
    /// </summary>
    /// <param name="region">Адрес пользователя</param>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="sessionId">Идентификатор сессии</param>
    /// <param name="socket">Подключение пользователя</param>
    /// <returns></returns>
    void AddConnection(PersonRegion region, string personId, string sessionId, WebSocket socket);

    /// <summary>
    /// Удаления подключения пользователя
    /// </summary>
    /// <param name="region">Адрес пользователя</param>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="sessionId">Идентификатор сессии</param>
    /// <returns></returns>
    Task RemoveConnection(PersonRegion region, string personId, string sessionId);
    
    /// <summary>
    /// Удаления подключения пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="sessionId">Идентификатор сессии</param>
    /// <returns></returns>
    Task RemoveConnection(string personId, string sessionId);
    
    /// <summary>
    /// Возвращает подключение пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="sessionId">Идентификатор сессии</param>
    /// <returns></returns>
    WebSocket? GetConnectionById(string personId, string sessionId);

    bool HasActiveConnections(string personId);

    /// <summary>
    /// Отправляет сообщение пользователю
    /// </summary>
    /// <param name="persons">Список пользователей</param>
    /// <param name="message">Объект сообщения</param>
    /// <returns></returns>
    public Task SendMessageToUserAsync(MessageData message, List<ChatUser> persons);

    /// <summary>
    /// Отправляет сообщение пользователю об удалении сообщения
    /// </summary>
    /// <param name="message">Данные сообщения</param>
    /// <param name="persons">Список пользователей</param>
    /// <returns></returns>
    public Task SendMessageDeleteMessageAsync(MessageData message, List<ChatUser> persons);

    /// <summary>
    /// Отправляет сообщение о том что был создан чат
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task SendMessageCreateChat(string chatId, string personId);
    
    /// <summary>
    /// Отправляет сообщение пользователям о создании группового чата
    /// </summary>
    /// <param name="chatId"></param>
    /// <param name="personIds"></param>
    /// <returns></returns>
    public Task SendMessageCreateGroupChat(string chatId, List<string> personIds);

    /// <summary>
    /// Отправляет сообщение о добавлении нового пользователя
    /// </summary>
    /// <param name="chatId"></param>
    /// <param name="personId"></param>
    /// <param name="personIds"></param>
    /// <returns></returns>
    public Task SendMessageNewPersonInChat(string chatId, string personId, List<string> personIds);
    
    /// <summary>
    /// Отправляет сообщение об удалении группы
    /// </summary>
    /// <param name="chatId"></param>
    /// <param name="personIds"></param>
    /// <returns></returns>
    public Task SendMessageDeleteGroup(string chatId, List<string> personIds);
    
    /// <summary>
    /// Отправляет сообщение об редактировании группы
    /// </summary>
    /// <param name="chatId"></param>
    /// <param name="personIds"></param>
    /// <returns></returns>
    public Task SendMessageUpdateGroup(string chatId, List<string> personIds);
    
    /// <summary>
    /// Отправляет сообщение об удалении пользователя
    /// </summary>
    /// <param name="chatId"></param>
    /// <param name="personId"></param>
    /// <param name="personIds"></param>
    /// <returns></returns>
    public Task SendMessageRemovePersonInChat(string chatId, string personId, List<string> personIds);

    /// <summary>
    /// Оповещает пользователей о миграции чата
    /// </summary>
    /// <param name="oldChatId">Старый идентификатор чата</param>
    /// <param name="newChatId">Новый идентификатор чата</param>
    /// <param name="chatData">Данные чата</param>
    /// <returns></returns>
    public Task SendMessageMigrationChat(string oldChatId, string newChatId, ChatDocument chatData);

    /// <summary>
    /// Отправляет сообщение об очистке истории чата
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="persons">Список пользователей</param>
    /// <returns></returns>
    public Task SendMessageDeleteHistoryChat(string chatId, List<ChatUser> persons);

    /// <summary>
    /// Отправляет сообщение о прочтении сообщения
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор сообщения</param>
    /// <param name="person">Объект пользователя</param>
    /// <returns></returns>
    public Task SendMessageViewMessage(string chatId, string messageId, ChatUser person);
    
    /// <summary>
    /// Отправляет сообщение о том что чат был удален
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="persons">Объект пользователя</param>
    /// <returns></returns>
    public Task SendMessageDeleteChat(string chatId, List<ChatUser> persons);
    
    /// <summary>
    /// Отправляет сообщение о добавлении нового файла
    /// </summary>
    /// <param name="chatId"></param>
    /// <param name="photoId"></param>
    /// <param name="persons"></param>
    /// <returns></returns>
    public Task SendMessageAddNewPhoto(string chatId, string photoId, List<string> persons);
    
    public Task SendMessageIsNewMainPhoto(string chatId, string photoId, List<string> persons);
    
    public Task SendMessageDeletePhoto(string chatId, string photoId, List<string> persons);
    
    /// <summary>
    /// Отправляет сообщение о назначение новых прав
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Кто назначил новую роль</param>
    /// <param name="toPersonId">Кому была назначена новая роль</param>
    /// <param name="newRole">Новая роль</param>
    /// <param name="persons">Список пользователей в чате</param>
    /// <returns></returns>
    public Task SendMessageChangeRole(string chatId, string personId, string toPersonId, Roles newRole, List<string> persons);
    
    /// <summary>
    /// Отправляет сообщение о передачи роль Onwer
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="personId">Кто передал роль</param>
    /// <param name="toPersonId">Кому передали роль</param>
    /// <param name="persons">Список пользователей в чате</param>
    /// <returns></returns>
    public Task SendMessageTransferRole(string chatId, string personId, string toPersonId, List<string> persons);

    Task SendUserStatusUpdated(UserPresenceResponse presence, List<string> personIds);

    Task SendUserTyping(TypingStatusResponse typing, List<string> personIds);

    /// <summary>
    /// Оповещает участников о том, что сообщение закреплено.
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор закреплённого сообщения</param>
    /// <param name="personIds">Получатели уведомления</param>
    Task SendMessagePinned(string chatId, string messageId, IEnumerable<string> personIds);

    /// <summary>
    /// Оповещает участников о том, что сообщение откреплено.
    /// </summary>
    /// <param name="chatId">Идентификатор чата</param>
    /// <param name="messageId">Идентификатор откреплённого сообщения</param>
    /// <param name="personIds">Получатели уведомления</param>
    Task SendMessageUnpinned(string chatId, string messageId, IEnumerable<string> personIds);
}