using ChatFlow.Models.DB;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;

namespace ChatFlow.Repository.Interfaces;

public interface IOtherPersonDataRepository
{
    /// <summary>
    /// Создает структуру
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task InitializePersonData(string personId);

    /// <summary>
    /// Добавляет публичный ключ
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="publicKey">Публичный ключ</param>
    /// <param name="deviceId">Идентификатор устройства</param>
    /// <returns></returns>
    public Task AddPublicKey(string personId, string publicKey, string deviceId);

    /// <summary>
    /// Обновляет статус публичных ключей пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <param name="deviceId">Идентификатор устройства</param>
    /// <param name="newStatus">Новый статус</param>
    /// <returns></returns>
    public Task UpdatePublicKeyStatus(string personId, string deviceId, bool newStatus);

    /// <summary>
    /// Возвращает публичные ключи пользователя
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task<List<PublicKeyResponse>> GetActivePublicKeys(string personId);

    /// <summary>
    /// Полностью удаляет данные пользователя (включая публичные ключи) из MongoDB
    /// </summary>
    /// <param name="personId">Идентификатор пользователя</param>
    /// <returns></returns>
    public Task DeletePersonDataAsync(string personId);

    public Task<PrivacySettingsResponse> GetPrivacySettings(string personId);

    public Task<PrivacySettingsResponse> UpdatePrivacySettings(string personId, UpdatePrivacySettingsRequest request);

    public Task<ChatPermissionStatusResponse> CanSendDirectMessage(string fromPersonId, string toPersonId);

    public Task<bool> CanAddToGroup(string actorPersonId, string targetPersonId);

    /// <summary>
    /// Один запрос в PersonData: personId первого приглашённого, кто запретил добавление в группы, иначе <c>null</c>.
    /// </summary>
    public Task<string?> GetFirstGroupInviteDeniedTargetAsync(string actorPersonId, IReadOnlyCollection<string> targetPersonIds);

    public Task<bool> CanViewProfilePhotos(string viewerPersonId, string ownerPersonId);

    public Task BlockUser(string ownerPersonId, string targetPersonId);

    public Task UnblockUser(string ownerPersonId, string targetPersonId);

    public Task<ChatPermissionStatusResponse> GetBlockStatus(string myPersonId, string otherPersonId);
}