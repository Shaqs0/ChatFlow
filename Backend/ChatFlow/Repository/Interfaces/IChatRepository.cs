using ChatFlow.Models.DB.Other;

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
    /// Создание приватного чата
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="otherPersonId">Идентификатор второго пользователя</param>
    /// <returns></returns>
    public Task<ChatDocument> CreatePrivateChatAsync(string personId, string otherPersonId);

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
    /// <returns></returns>
    public Task<ChatDocument> CreateGroupChatAsync(string title, string ownerPersonId, List<string> personIds);
    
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
}