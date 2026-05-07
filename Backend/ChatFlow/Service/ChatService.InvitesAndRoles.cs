using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;

namespace ChatFlow.Service;

public partial class ChatService
{
    public async Task<BaseResponse<string, InviteData>> GetInvite(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, InviteData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, InviteData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, InviteData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role == Roles.User)
            return CreateErrorResponse<string, InviteData>("У вас недостаточно прав!", ResponseType.PermissionDenied, 403, "Forbidden");

        GroupChatDocument group = (GroupChatDocument)chat;

        if (group.InviteCode is null)
            return CreateErrorResponse<string, InviteData>("Ссылка приглашения не найдена", ResponseType.InviteNotFound, 404, "NotFound");
        
        InviteData data = new InviteData
        {
            InviteUrl = "https://chatflowonline.ru/invites/" + group.InviteCode,
            ExpiresUrl = group.ExpiresInviteCode,
            MaxPersonUrl = group.MaxPersonInInvite,
            CurrentPersonUrl = group.CurrentPersonInInvite
        };
        
        return new BaseResponse<string, InviteData>
        {
            Message = "Данные ссылки-приглашения", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = data
        };
    }

    public async Task<BaseResponse<string, InviteData>> CreateInvite(string accessToken, string chatId, CreateInviteCode inviteSettings)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, InviteData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, InviteData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is null)
            return CreateErrorResponse<string, InviteData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (me.Role == Roles.User)
            return CreateErrorResponse<string, InviteData>("У вас недостаточно прав!", ResponseType.PermissionDenied, 403, "Forbidden");

        var inviteCode = GenerateInviteCode();
        
        var chat1 = await _chatRepository.SetInviteCode(chatId, inviteCode, inviteSettings);
        
        if (chat1 is null)
            return CreateErrorResponse<string, InviteData>("Не удалось обновить ссылку", ResponseType.PermissionDenied, 418, "I`m a teapot");

        await _serviceMessageService.SendAsync(
            chat1,
            ServiceMessageKind.InviteUpdated,
            "Ссылка-приглашение обновлена",
            actorPersonId: dataToken.PersonId,
            entityId: inviteCode);
        
        GroupChatDocument group = (GroupChatDocument)chat1;
        
        InviteData data = new InviteData
        {
            InviteUrl = "https://chatflowonline.ru/invites/" + group.InviteCode,
            ExpiresUrl = group.ExpiresInviteCode,
            MaxPersonUrl = group.MaxPersonInInvite,
            CurrentPersonUrl = group.CurrentPersonInInvite
        };
        
        return new BaseResponse<string, InviteData>
        {
            Message = "Данные ссылки-приглашения", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = data
        };
    }

    public async Task<BaseResponse<string, string>> JoinByInvite(string accessToken, string inviteCode)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        string? chatId = await _chatRepository.GetChatIdFromInviteCode(inviteCode);
        
        if (chatId is null)
            return CreateErrorResponse<string, string>("Данный ссылка-приглашения не найдена", ResponseType.ChatNotFound, 404, "NotFound");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");
        
        GroupChatDocument group = (GroupChatDocument)chat;
        
        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        if (me is not null)
            return new BaseResponse<string, string>
            {
                Message = "Успешно", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                Data = inviteCode
            };

        DateTime? expires = group.ExpiresInviteCode;
        
        if (expires.HasValue && expires.Value < DateTime.UtcNow)
            return CreateErrorResponse<string, string>("Срок ссылки-приглашения истек", ResponseType.AccessDenied, 403, "Forbidden");
        
        if (expires.HasValue && group.CurrentPersonInInvite >= group.MaxPersonInInvite)
            return CreateErrorResponse<string, string>("Квота ссылки-приглашения закончена!", ResponseType.AccessDenied, 403, "Forbidden");

        if (group.Persons.Count >= 200)
            return CreateErrorResponse<string, string>("Допущено максимальное кол-во пользователей в группе!", ResponseType.AccessDenied, 403, "Forbidden");
        
        var (joinedChat, added) = await _chatRepository.AddPersonToGroupChat(chatId, dataToken.PersonId);
        if (added)
        {
            await _manager.SendMessageNewPersonInChat(chatId, dataToken.PersonId, joinedChat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                joinedChat,
                ServiceMessageKind.UserJoined,
                "Пользователь присоединился по ссылке-приглашению",
                actorPersonId: dataToken.PersonId,
                targetPersonId: dataToken.PersonId,
                entityId: inviteCode);
        }
        
        return new BaseResponse<string, string>
        {
            Message = "Вы успешно присоединились в группу", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = inviteCode
        };
    }

    public async Task<BaseResponse<string, string>> ChangeRole(string accessToken, string chatId, string toPersonId, Roles newRole)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        var other = chat.Persons.FirstOrDefault(p => p.PersonId == toPersonId);

        if (me is null)
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (other is null)
            return CreateErrorResponse<string, string>("Назначаемый пользователь не состоит в чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (!CanChangeRole(me.Role, other.Role, newRole))
            return CreateErrorResponse<string, string>("Отказано. Недостаточно прав!", ResponseType.AccessDenied, 403, "Forbidden");

        if (newRole == Roles.Owner)
        {
            await _chatRepository.ChangeUserRole(chatId, dataToken.PersonId, Roles.Admin);
            var updatedChat = await _chatRepository.ChangeUserRole(chatId, toPersonId, newRole);
            
            await _manager.SendMessageTransferRole(chatId, dataToken.PersonId, toPersonId, chat.Persons.Select(p => p.PersonId).ToList());
            await _serviceMessageService.SendAsync(
                updatedChat ?? chat,
                ServiceMessageKind.OwnerTransferred,
                "Владелец чата изменен",
                actorPersonId: dataToken.PersonId,
                targetPersonId: toPersonId,
                oldValue: me.Role.ToString(),
                newValue: newRole.ToString());
            
            return new BaseResponse<string, string>
            {
                Message = "Вы успешно передали роль", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
                Data = "OK"
            };
        }
        
        var changedChat = await _chatRepository.ChangeUserRole(chatId, toPersonId, newRole);
        await _manager.SendMessageChangeRole(chatId, dataToken.PersonId, toPersonId, newRole,
            chat.Persons.Select(p => p.PersonId).ToList());
        await _serviceMessageService.SendAsync(
            changedChat ?? chat,
            ServiceMessageKind.RoleChanged,
            "Роль пользователя изменена",
            actorPersonId: dataToken.PersonId,
            targetPersonId: toPersonId,
            oldValue: other.Role.ToString(),
            newValue: newRole.ToString());
        return new BaseResponse<string, string>
        {
            Message = "Роль успешно изменена", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = "OK"
        };
    }

    public async Task<BaseResponse<string, GetInfoPrivateChat>> GetInfoInvite(string accessToken, string inviteCode)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, GetInfoPrivateChat>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        string? chatId = await _chatRepository.GetChatIdFromInviteCode(inviteCode);
        
        if (chatId is null)
            return CreateErrorResponse<string, GetInfoPrivateChat>("Данная ссылка-приглашения не найдена", ResponseType.ChatNotFound, 404, "NotFound");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, GetInfoPrivateChat>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");
        
        GroupChatDocument group = (GroupChatDocument)chat;

        DateTime? expires = group.ExpiresInviteCode;
        
        if (expires.HasValue && expires.Value < DateTime.UtcNow)
            return CreateErrorResponse<string, GetInfoPrivateChat>("Срок ссылки-приглашения истек", ResponseType.AccessDenied, 403, "Forbidden");

        return new BaseResponse<string, GetInfoPrivateChat>
        {
            Message = "Данные чата", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = new GetInfoPrivateChat
            {
                Title = group.Title ?? string.Empty,
                Description = group.Description,
                ImageId = group.MainPhotoId,
                PersonCount = group.Persons.Count
            }
        };
    }
}

