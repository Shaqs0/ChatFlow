using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Response;

namespace ChatFlow.Service;

public partial class ChatService
{
    public async Task<BaseResponse<string, string>> AddPersonToGroup(string accessToken, string chatId, string personId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        bool result = await _profileRepository.UserExistsAsync(personId);
        
        if (!result)
            return CreateErrorResponse<string, string>("Добавляемый пользователь не найден", ResponseType.PersonNotFound, 404, "Not Found");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 404, "Not Found");

        if (me.Role != Roles.Owner && me.Role != Roles.Admin)
            return CreateErrorResponse<string, string>("У вас нет прав на добавление новых пользователей", ResponseType.AccessDenied, 403, "Forbidden");

        if (chat.Persons.Any(p => p.PersonId == personId))
        {
            return new BaseResponse<string, string>
            {
                Message = "Пользователь уже в группе",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Errors = null,
                Data = personId
            };
        }

        if (chat.Persons.Count >= 200)
            return CreateErrorResponse<string, string>("В данной группе больше нет места", ResponseType.GroupIsCrowded, 403, "Forbidden");

        if (!await _otherPersonDataRepository.CanAddToGroup(dataToken.PersonId, personId))
            return CreateErrorResponse<string, string>("Пользователь запретил добавлять себя в группы", ResponseType.PrivacyDenied, 403, "Forbidden");

        var (updatedChat, added) = await _chatRepository.AddPersonToGroupChat(chatId, personId);
        if (added)
        {
            await _manager.SendMessageNewPersonInChat(chatId, personId, updatedChat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat,
                ServiceMessageKind.UserAdded,
                "Пользователь добавлен в чат",
                actorPersonId: dataToken.PersonId,
                targetPersonId: personId);
        }

        return new BaseResponse<string, string>
        {
            Message = added ? "Пользователь успешно добавлен" : "Пользователь уже в группе",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = personId
        };
    }

    public async Task<BaseResponse<string, string>> JoinPersonToGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        GroupChatDocument group = (GroupChatDocument)chat;
        
        if (group.TypeGroup != GroupTypeChat.Pub)
            return CreateErrorResponse<string, string>("Группа не является публичной", ResponseType.AccessDenied, 403, "Forbidden");

        if (chat.Persons.Any(p => p.PersonId == dataToken.PersonId))
        {
            return new BaseResponse<string, string>
            {
                Message = "Вы уже в группе",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Errors = null,
                Data = dataToken.PersonId
            };
        }

        if (chat.Persons.Count >= 200)
            return CreateErrorResponse<string, string>("В данной группе больше нет места", ResponseType.GroupIsCrowded, 403, "Forbidden");

        var (updatedChat, added) = await _chatRepository.AddPersonToGroupChat(chatId, dataToken.PersonId);
        if (added)
        {
            await _manager.SendMessageNewPersonInChat(chatId, dataToken.PersonId, updatedChat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat,
                ServiceMessageKind.UserJoined,
                "Пользователь присоединился к чату",
                actorPersonId: dataToken.PersonId,
                targetPersonId: dataToken.PersonId);
        }

        return new BaseResponse<string, string>
        {
            Message = added ? "Пользователь успешно добавлен" : "Вы уже в группе",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = dataToken.PersonId
        };
    }

    public async Task<BaseResponse<string, string>> LeaveGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);

        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        if (me.Role == Roles.Owner)
            return CreateErrorResponse<string, string>("Нужно передать роль Owner чтобы покинуть группу", ResponseType.AccessDenied, 403, "Forbidden");
        
        var recipients = chat.Persons.Select(p => p.PersonId).ToList();
        await _serviceMessageService.SendAsync(
            chat,
            ServiceMessageKind.UserLeft,
            "Пользователь покинул чат",
            actorPersonId: dataToken.PersonId,
            targetPersonId: dataToken.PersonId,
            websocketPersonIds: recipients);
        await _chatRepository.RemovePersonFromGroupChat(chatId, dataToken.PersonId);
        await _manager.SendMessageRemovePersonInChat(chatId, dataToken.PersonId, chat.Persons.Select(p => p.PersonId).ToList());

        return new BaseResponse<string, string>
        {
            Message = "Пользователь успешно удален из группы", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = dataToken.PersonId
        };
    }

    public async Task<BaseResponse<string, string>> KickPerson(string accessToken, string chatId, string personId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        _logger.LogInformation("{id} || {role}", me.PersonId, me.Role);

        if (me.Role != Roles.Owner && me.Role != Roles.Admin)
            return CreateErrorResponse<string, string>("У вас нет прав на удаление пользователей", ResponseType.AccessDenied, 403, "Forbidden");
        
        var recipients = chat.Persons.Select(p => p.PersonId).ToList();
        await _serviceMessageService.SendAsync(
            chat,
            ServiceMessageKind.UserRemoved,
            "Пользователь удален из чата",
            actorPersonId: dataToken.PersonId,
            targetPersonId: personId,
            websocketPersonIds: recipients);
        await _chatRepository.RemovePersonFromGroupChat(chatId, personId);
        await _manager.SendMessageRemovePersonInChat(chatId, personId, chat.Persons.Select(p => p.PersonId).ToList());

        return new BaseResponse<string, string>
        {
            Message = "Пользователь успешно удален из группы", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = dataToken.PersonId
        };
    }

    public async Task<BaseResponse<string, string>> DeleteGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role != Roles.Owner)
            return CreateErrorResponse<string, string>("Только создатель может удалить группу", ResponseType.AccessDenied, 403, "Forbidden");

        await _chatRepository.DeleteGroupChat(chatId);
        await _manager.SendMessageDeleteGroup(chatId, chat.Persons.Select(p => p.PersonId).ToList());
        
        return new BaseResponse<string, string>
        {
            Message = "Группа успешно удалена", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = chatId
        };
    }
}

