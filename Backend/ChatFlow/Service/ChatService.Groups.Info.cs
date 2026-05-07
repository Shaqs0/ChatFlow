using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;

namespace ChatFlow.Service;

public partial class ChatService
{
    public async Task<BaseResponse<string, string>> EditGroup(string accessToken, string chatId, EditGroupChatInfo data)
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

        if (me is not null && me.Role == Roles.User)
            return CreateErrorResponse<string, string>("У вас нет прав редактировать эту группу", ResponseType.AccessDenied, 403, "Forbidden");

        GroupChatDocument group = (GroupChatDocument)chat;

        if (group.TypeGroup == GroupTypeChat.Pub && data.TypeGroup == GroupTypeChat.Pri)
            return CreateErrorResponse<string, string>("Публичную группу нельзя перевести в приватную", ResponseType.ErrorCreatePrivateChat, 403, "Forbidden");

        if (chat.Type == ChatType.SecretGroup && data.TypeGroup == GroupTypeChat.Pub)
            return CreateErrorResponse<string, string>("Секретную группу нельзя перевести в публичную без пересоздания чата", ResponseType.ErrorCreatePrivateChat, 403, "Forbidden");
        
        if (group.TypeGroup == GroupTypeChat.Pri && data.TypeGroup == GroupTypeChat.Pub)
            await _searchRepository.CreateGroupAsync(group);
        
        var updatedChat = await _chatRepository.EditGroupChat(chatId, data);
        await _manager.SendMessageUpdateGroup(chatId, chat.Persons.Select(p => p.PersonId).ToList());
        await _serviceMessageService.SendAsync(
            updatedChat ?? chat,
            ServiceMessageKind.GroupUpdated,
            "Настройки чата изменены",
            actorPersonId: dataToken.PersonId,
            metadata: new Dictionary<string, string>
            {
                ["title"] = data.Title,
                ["typeGroup"] = data.TypeGroup.ToString(),
                ["canReadOldMessages"] = data.ICanReadIsOldMessage.ToString()
            });
        
        return new BaseResponse<string, string>
        {
            Message = "Группа успешно отредактирована", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = chatId
        };
    }

    public async Task<BaseResponse<string, ChatData>> GetGroup(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, ChatData>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, ChatData>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        var me = chat.Persons.FirstOrDefault(p => p.PersonId == dataToken.PersonId);
        
        GroupChatDocument group = (GroupChatDocument)chat;
        
        if (me is null && group.TypeGroup == GroupTypeChat.Pri)
            return CreateErrorResponse<string, ChatData>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        ChatData data = new ChatData
        {
            ChatId = group.ChatId,
            Title = group.Title ?? string.Empty,
            Type = group.Type,
            Description = group.Description,
            PersonIds = group.Persons,
            ImageIds = group.PhotoIds ?? new List<string>(),
            MainPhotoId = group.MainPhotoId
        };

        if (me is not null && me.Role != Roles.User && group.InviteCode is not null)
        {
            data.InviteUrl = "https://chatflowonline.ru/invites/" + group.InviteCode;
            data.ExpiresUrl = group.ExpiresInviteCode;
            data.MaxPersonUrl = group.MaxPersonInInvite;
            data.CurrentPersonUrl = group.CurrentPersonInInvite;
        }
        
        return new BaseResponse<string, ChatData>
        {
            Message = "Данные группы", Type = ResponseType.Ok, Successfully = true, Status = 200, Errors = null,
            Data = data
        };
    }

    public async Task<BaseResponse<string, List<GroupPublicKeyResponse>>> GetGroupPublicKeys(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");

        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Type is not (ChatType.Group or ChatType.SecretGroup))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Данный чат не является групповым", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, List<GroupPublicKeyResponse>>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        var result = await GetGroupPublicKeysAsync(chat);
        return new BaseResponse<string, List<GroupPublicKeyResponse>>
        {
            Message = "Публичные ключи участников группы",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Errors = null,
            Data = result
        };
    }
}

