namespace ChatFlow.Service.Other;

/// <summary>
/// Централизованные конвенции именования ключей Redis и TTL для слоя кеша.
/// Формат: service:entity:id:attribute (через двоеточие, без пробелов).
/// </summary>
public static class CacheKeys
{
    public const string Prefix = "chatflow";

    // ---------- Persons (MySQL: Persons) ----------

    /// <summary>chatflow:user:byId:{personId} — entity Persons</summary>
    public static string UserById(string personId) => $"{Prefix}:user:byId:{personId}";

    /// <summary>chatflow:user:byPhone:{phone} — entity Persons</summary>
    public static string UserByPhone(string phone) => $"{Prefix}:user:byPhone:{phone}";

    /// <summary>chatflow:user:exists:{personId} — bool</summary>
    public static string UserExists(string personId) => $"{Prefix}:user:exists:{personId}";

    // ---------- DataPersons / Profile ----------

    /// <summary>chatflow:profile:summary:{personId} — SummaryDataPerson</summary>
    public static string ProfileSummary(string personId) => $"{Prefix}:profile:summary:{personId}";

    /// <summary>chatflow:profile:full:{personId} — DataPerson</summary>
    public static string ProfileFull(string personId) => $"{Prefix}:profile:full:{personId}";

    /// <summary>chatflow:profile:images:{personId} — List&lt;DataImage&gt;</summary>
    public static string ProfileImages(string personId) => $"{Prefix}:profile:images:{personId}";

    /// <summary>chatflow:profile:primaryImage:{personId} — string (image id)</summary>
    public static string ProfilePrimaryImage(string personId) => $"{Prefix}:profile:primaryImage:{personId}";

    /// <summary>chatflow:profile:tag:{tag} — string personId, занявший тег</summary>
    public static string ProfileTag(string tag) => $"{Prefix}:profile:tag:{tag}";

    // ---------- Прочее ----------

    /// <summary>chatflow:public_keys:{personId} — List&lt;PublicKeyResponse&gt;</summary>
    public static string PublicKeys(string personId) => $"{Prefix}:public_keys:{personId}";

    /// <summary>chatflow:privacy:{personId} — OtherPersonData privacy/block payload</summary>
    public static string Privacy(string personId) => $"{Prefix}:privacy:{personId}";

    /// <summary>
    /// Все ключи, которые нужно сбросить при удалении пользователя.
    /// Шаблон, не реальный ключ — используется для SCAN.
    /// </summary>
    public static IEnumerable<string> AllUserKeys(string personId, string? phoneNumber = null)
    {
        yield return UserById(personId);
        yield return UserExists(personId);
        yield return ProfileSummary(personId);
        yield return ProfileFull(personId);
        yield return ProfileImages(personId);
        yield return ProfilePrimaryImage(personId);
        yield return PublicKeys(personId);
        yield return Privacy(personId);
        if (!string.IsNullOrWhiteSpace(phoneNumber))
            yield return UserByPhone(phoneNumber);
    }

    // ---------- Chats (MongoDB: ChatData.chats) ----------

    /// <summary>chatflow:chat:{chatId} — ChatDocument (полный документ)</summary>
    public static string Chat(string chatId) => $"{Prefix}:chat:{chatId}";

    /// <summary>chatflow:chat:list:{personId} — List&lt;ChatDocument&gt; (видимые чаты пользователя)</summary>
    public static string ChatListForUser(string personId) => $"{Prefix}:chat:list:{personId}";

    /// <summary>
    /// chatflow:chat:private:{a}:{b} — chatId личного чата между двумя пользователями.
    /// Идентификаторы сортируются (lex), чтобы пара (A,B) и (B,A) шла в один и тот же ключ.
    /// </summary>
    public static string PrivateChatPair(string personA, string personB)
    {
        var (lo, hi) = string.CompareOrdinal(personA, personB) <= 0 ? (personA, personB) : (personB, personA);
        return $"{Prefix}:chat:private:{lo}:{hi}";
    }

    /// <summary>chatflow:chat:favorites:{personId} — chatId избранного (чат "сам с собой")</summary>
    public static string FavoritesChat(string personId) => $"{Prefix}:chat:favorites:{personId}";

    /// <summary>chatflow:chat:invite:{inviteCode} — chatId по инвайт-коду</summary>
    public static string ChatByInvite(string inviteCode) => $"{Prefix}:chat:invite:{inviteCode}";

    /// <summary>chatflow:chat:photos:{chatId} — GroupPhotosResponse</summary>
    public static string ChatPhotos(string chatId) => $"{Prefix}:chat:photos:{chatId}";

    /// <summary>chatflow:chat:mainPhoto:{chatId} — string (mainPhotoId)</summary>
    public static string ChatMainPhoto(string chatId) => $"{Prefix}:chat:mainPhoto:{chatId}";

    /// <summary>chatflow:chat:allPhotos:{chatId} — List&lt;string&gt;</summary>
    public static string ChatAllPhotos(string chatId) => $"{Prefix}:chat:allPhotos:{chatId}";

    /// <summary>chatflow:chat:publicKeys:{chatId} — List&lt;GroupPublicKeyResponse&gt;</summary>
    public static string ChatPublicKeys(string chatId) => $"{Prefix}:chat:publicKeys:{chatId}";

    // ---------- Messages (MongoDB: Messages.messages) ----------

    /// <summary>chatflow:msg:{chatId}:{messageId} — MessageData</summary>
    public static string Message(string chatId, string messageId) => $"{Prefix}:msg:{chatId}:{messageId}";

    /// <summary>chatflow:msg:last:{chatId}:{personId} — последнее сообщение для конкретного пользователя</summary>
    public static string LastMessage(string chatId, string personId) =>
        $"{Prefix}:msg:last:{chatId}:{personId}";

    /// <summary>chatflow:msg:last:{chatId}:{deviceId}:{personId} — последнее сообщение для конкретного устройства</summary>
    public static string LastMessageForDevice(string chatId, string deviceId, string personId) =>
        $"{Prefix}:msg:last:{chatId}:{deviceId}:{personId}";

    /// <summary>chatflow:msg:unread:{chatId}:{personId} — int</summary>
    public static string UnreadCount(string chatId, string personId) =>
        $"{Prefix}:msg:unread:{chatId}:{personId}";

    /// <summary>chatflow:msg:views:{chatId}:{messageId} — int</summary>
    public static string MessageViews(string chatId, string messageId) =>
        $"{Prefix}:msg:views:{chatId}:{messageId}";

    /// <summary>SCAN-шаблон для всех сообщений конкретного чата (используется при DeleteAll).</summary>
    public static string MessagePatternForChat(string chatId) => $"{Prefix}:msg:{chatId}:*";

    /// <summary>SCAN-шаблон для всех "last message" / "unread" ключей по конкретному чату.</summary>
    public static string MessageMetaPatternForChat(string chatId) =>
        $"{Prefix}:msg:*:{chatId}:*";

    // ---------- Search (Elasticsearch) ----------

    /// <summary>chatflow:search:{size}:{query} — IReadOnlyCollection&lt;IndexPerson&gt;</summary>
    public static string Search(string query, int size) =>
        $"{Prefix}:search:{size}:{query}";

    /// <summary>SCAN-шаблон для сброса всех результатов поиска при изменении индекса.</summary>
    public const string SearchPattern = $"{Prefix}:search:*";
}

/// <summary>
/// TTL по умолчанию для разных типов кеша.
/// Цель: сбалансировать свежесть данных и нагрузку на MySQL/MongoDB.
/// Изменения в данных всегда инвалидируют ключ явно — TTL это страховка от утечек памяти.
/// </summary>
public static class CacheTtl
{
    /// <summary>Persons по id / по телефону. 1 час.</summary>
    public static readonly TimeSpan User = TimeSpan.FromHours(1);

    /// <summary>Признак существования пользователя. 1 час.</summary>
    public static readonly TimeSpan UserExists = TimeSpan.FromHours(1);

    /// <summary>Краткие данные профиля. 30 минут.</summary>
    public static readonly TimeSpan ProfileSummary = TimeSpan.FromMinutes(30);

    /// <summary>Полные данные профиля. 30 минут.</summary>
    public static readonly TimeSpan ProfileFull = TimeSpan.FromMinutes(30);

    /// <summary>Список изображений профиля. 30 минут.</summary>
    public static readonly TimeSpan ProfileImages = TimeSpan.FromMinutes(30);

    /// <summary>Идентификатор главного изображения. 1 час.</summary>
    public static readonly TimeSpan ProfilePrimaryImage = TimeSpan.FromHours(1);

    /// <summary>Проверка занятости тега (быстро меняется). 5 минут.</summary>
    public static readonly TimeSpan ProfileTag = TimeSpan.FromMinutes(5);

    /// <summary>Активные публичные ключи устройств. 1 день.</summary>
    public static readonly TimeSpan PublicKeys = TimeSpan.FromDays(1);

    /// <summary>Настройки приватности и блокировки. 15 минут.</summary>
    public static readonly TimeSpan Privacy = TimeSpan.FromMinutes(15);

    // --- Чаты ---

    /// <summary>Документ чата. 30 минут.</summary>
    public static readonly TimeSpan Chat = TimeSpan.FromMinutes(30);

    /// <summary>Список чатов пользователя. 5 минут (часто меняется).</summary>
    public static readonly TimeSpan ChatList = TimeSpan.FromMinutes(5);

    /// <summary>Ассоциация (A, B) → chatId личного чата. 1 час.</summary>
    public static readonly TimeSpan PrivateChatLookup = TimeSpan.FromHours(1);

    /// <summary>Избранное (personId) → chatId. 1 час.</summary>
    public static readonly TimeSpan FavoritesChatLookup = TimeSpan.FromHours(1);

    /// <summary>Invite-код → chatId. 30 минут (с учётом ExpiresInviteCode).</summary>
    public static readonly TimeSpan InviteLookup = TimeSpan.FromMinutes(30);

    /// <summary>Фотографии чата. 30 минут.</summary>
    public static readonly TimeSpan ChatPhotos = TimeSpan.FromMinutes(30);

    /// <summary>Публичные ключи устройств участников группы. 5 минут.</summary>
    public static readonly TimeSpan ChatPublicKeys = TimeSpan.FromMinutes(5);

    // --- Сообщения ---

    /// <summary>Конкретное сообщение. 15 минут.</summary>
    public static readonly TimeSpan Message = TimeSpan.FromMinutes(15);

    /// <summary>Последнее сообщение в чате (нужно для превью списка). 2 минуты — компромисс.</summary>
    public static readonly TimeSpan LastMessage = TimeSpan.FromMinutes(2);

    /// <summary>Кол-во непрочитанных сообщений. 30 секунд (короткий TTL — счётчик быстро устаревает).</summary>
    public static readonly TimeSpan UnreadCount = TimeSpan.FromSeconds(30);

    /// <summary>Кол-во просмотров сообщения. 1 минута.</summary>
    public static readonly TimeSpan MessageViews = TimeSpan.FromMinutes(1);

    // --- Поиск ---

    /// <summary>Результаты поискового запроса. 1 минута (релевантность важна).</summary>
    public static readonly TimeSpan Search = TimeSpan.FromMinutes(1);
}