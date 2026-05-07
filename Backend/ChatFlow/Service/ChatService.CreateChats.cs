using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Monitoring;

namespace ChatFlow.Service;

public partial class ChatService
{
    public async Task<BaseResponse<string, CreateChat>> CreatePrivateChat(string accessToken, string otherPersonId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat>
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null };

        if (!await _chatRepository.PersonExistAsync(otherPersonId))
            return new BaseResponse<string, CreateChat>
                { Message = "Невозможно создать чат", Type = ResponseType.PersonNotFound, Successfully = false, Status = 404, Errors = "Not Found", Data = null };

        var permission = await _otherPersonDataRepository.CanSendDirectMessage(dataToken.PersonId, otherPersonId);
        if (!permission.CanWrite)
            return CreatePrivacyDeniedResponse<CreateChat>(permission);

        string? chatId = await _chatRepository.GetPrivateChatIdAsync(dataToken.PersonId, otherPersonId);

        if (chatId is not null)
        {
            ChatDocument? chat = await _chatRepository.GetChat(chatId);
            if (chat!.HiddenForUsers.Contains(dataToken.PersonId))
            {
                chat.HiddenForUsers.Remove(dataToken.PersonId);
                await _chatRepository.UpdateChatDataAsync(chatId, chat);
            }

            return new BaseResponse<string, CreateChat>
            {
                Message = "Личный чат",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Errors = null,
                Data = new CreateChat { ChatId = chatId }
            };
        }

        ChatDocument chatData = await _chatRepository.CreatePrivateChatAsync(dataToken.PersonId, otherPersonId);
        _ = SendMessageToCreateChatAsync(chatData.Persons, chatData.ChatId);
        MetricsRegistry.ChatCreationCounter.WithLabels("private").Inc();

        return new BaseResponse<string, CreateChat>
        {
            Message = "Создан чат",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = new CreateChat { ChatId = chatData.ChatId }
        };
    }

    public async Task<BaseResponse<string, CreateChat>> CreateSecretPrivateChat(string accessToken, string otherPersonId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat>
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null };

        if (!await _chatRepository.PersonExistAsync(otherPersonId))
            return new BaseResponse<string, CreateChat>
                { Message = "Невозможно создать чат", Type = ResponseType.PersonNotFound, Successfully = false, Status = 404, Errors = "Not Found", Data = null };

        string? chatId = await _chatRepository.GetPrivateChatIdAsync(dataToken.PersonId, otherPersonId);

        if (chatId is null)
            return new BaseResponse<string, CreateChat>
            {
                Message = "Сначала нужно создать личный чат",
                Type = ResponseType.ChatNotFound,
                Successfully = true,
                Status = 403,
                Errors = "Forbidden",
                Data = null
            };

        ChatDocument data = (await _chatRepository.GetChat(chatId))!;

        if (data.HiddenForUsers.Contains(dataToken.PersonId))
            return new BaseResponse<string, CreateChat>
            {
                Message = "Сначала нужно создать личный чат",
                Type = ResponseType.ChatNotFound,
                Successfully = true,
                Status = 403,
                Errors = "Forbidden",
                Data = null
            };

        if (data.Type == ChatType.SecretPrivate)
            return new BaseResponse<string, CreateChat>
            {
                Message = "Секретный чат",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Errors = null,
                Data = new CreateChat { ChatId = chatId }
            };

        data.Type = ChatType.SecretPrivate;

        string oldChatId = data.ChatId;
        string newChatId = Guid.NewGuid().ToString();

        data.ChatId = newChatId;
        data.CreatedAt = DateTime.UtcNow;

        await _messageRepository.DeleteAllMessageAsync(oldChatId);
        await _chatRepository.UpdateChatDataAsync(oldChatId, data);

        await _manager.SendMessageMigrationChat(oldChatId, newChatId, data);
        await _serviceMessageService.SendAsync(
            data,
            ServiceMessageKind.PrivateChatConvertedToSecret,
            "Личный чат стал секретным",
            actorPersonId: dataToken.PersonId,
            oldValue: oldChatId,
            newValue: newChatId);
        MetricsRegistry.ChatCreationCounter.WithLabels("secret").Inc();

        return new BaseResponse<string, CreateChat>
        {
            Message = "Секретный чат",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = new CreateChat { ChatId = newChatId }
        };
    }

    public async Task<BaseResponse<string, CreateChat>> GetOrCreateFavoritesChat(string accessToken)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat>
            {
                Message = "Не удалось проверить корректность jwt токена",
                Type = ResponseType.JwtTokenVerificationFailed,
                Errors = "Forbidden",
                Status = 403,
                Successfully = false,
                Data = null
            };

        var chatId = await _chatRepository.GetFavoritesChatIdAsync(dataToken.PersonId);
        if (string.IsNullOrWhiteSpace(chatId))
            chatId = (await _chatRepository.CreateFavoritesChatAsync(dataToken.PersonId)).ChatId;

        return new BaseResponse<string, CreateChat>
        {
            Message = "Избранное",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = new CreateChat { ChatId = chatId }
        };
    }

    public async Task<BaseResponse<string, CreateChat>> CreateGroupChat(string accessToken, string title, List<string> personIds, GroupTypeChat groupTypeChat)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return new BaseResponse<string, CreateChat>
                { Message = "Не удалось проверить корректность jwt токена", Type = ResponseType.JwtTokenVerificationFailed, Errors = "Forbidden", Status = 403, Successfully = false, Data = null };

        if (personIds.Count > 200)
            return new BaseResponse<string, CreateChat>
                { Message = "Невозможно добавить в чат больше 200 человек", Type = ResponseType.MistakeLotOfPeople, Errors = "Bad Request", Status = 400, Successfully = false, Data = null };

        var existingPersonsTask = _chatRepository.GetExistingPersonsAsync(personIds);
        var deniedInviteTask = _otherPersonDataRepository.GetFirstGroupInviteDeniedTargetAsync(dataToken.PersonId, personIds);
        await Task.WhenAll(existingPersonsTask, deniedInviteTask);

        var existingPersons = await existingPersonsTask;
        var missingPersons = personIds.Except(existingPersons).ToList();

        if (missingPersons.Any())
            return new BaseResponse<string, CreateChat>
                { Message = "Некоторые пользователи не найдены", Type = ResponseType.MissingPersons, Errors = "NotFound", Status = 404, Successfully = false, Data = null };

        var deniedTarget = await deniedInviteTask;
        if (deniedTarget is not null)
            return CreateErrorResponse<string, CreateChat>("Пользователь запретил добавлять себя в группы", ResponseType.PrivacyDenied, 403, "Forbidden");

        var chatType = groupTypeChat == GroupTypeChat.Pub
            ? ChatType.Group
            : ChatType.SecretGroup;
        var resultChat = await _chatRepository.CreateGroupChatAsync(title, dataToken.PersonId, personIds, chatType, groupTypeChat);

        var recipientIds = resultChat.Persons.Select(p => p.PersonId).Distinct().ToList();

        var indexPublicGroupTask = groupTypeChat == GroupTypeChat.Pub
            ? _searchRepository.CreateGroupAsync(resultChat)
            : Task.CompletedTask;

        var notifyWsTask = _manager.SendMessageCreateGroupChat(resultChat.ChatId, recipientIds);

        await Task.WhenAll(indexPublicGroupTask, notifyWsTask);

        await _serviceMessageService.SendAsync(
            resultChat,
            ServiceMessageKind.GroupCreated,
            groupTypeChat == GroupTypeChat.Pub ? "Группа создана" : "Секретная группа создана",
            actorPersonId: dataToken.PersonId,
            newValue: title);

        return new BaseResponse<string, CreateChat>
        {
            Message = "Групповой чат",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = new CreateChat { ChatId = resultChat.ChatId }
        };
    }
}

