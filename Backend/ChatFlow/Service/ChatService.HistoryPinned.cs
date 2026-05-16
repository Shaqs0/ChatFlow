using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Response;

namespace ChatFlow.Service;

public partial class ChatService
{
    public async Task<BaseResponse<string, string>> DeleteAllMessages(string accessToken, string chatId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        bool success;
        if (isAll || chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            success = await _messageRepository.DeleteAllMessageAsync(chatId);
            if (success) _ = _manager.SendMessageDeleteHistoryChat(chatId, chat.Persons);
        }
        else
        {
            chat.ClearedMessagesForUsers[dataToken.PersonId] = DateTime.UtcNow;
            await _chatRepository.UpdateChatDataAsync(chatId, chat);
            success = true;
        }

        if (!success)
            return CreateErrorResponse<string, string>("История чата не удалена", ResponseType.MessageNotModified, 400, "Bad Request");
        
        return new BaseResponse<string, string>
        {
            Message = "История чата успешно удалена",
            Type = ResponseType.Ok, Status = 200, Successfully = true, Errors = null, Data = "Чат очищен"
        };
    }
    
    public async Task<BaseResponse<string, string>> DeleteChat(string accessToken, string chatId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (isAll || chat.Type is ChatType.SecretPrivate or ChatType.SecretGroup)
        {
            await _chatRepository.DeleteChatAsync(chatId);
            _ = _messageRepository.DeleteAllMessageAsync(chatId);
            _ = _manager.SendMessageDeleteChat(chatId, chat.Persons);
        }
        else
        {
            chat.HiddenForUsers.Add(dataToken.PersonId);
            chat.ClearedMessagesForUsers[dataToken.PersonId] = DateTime.UtcNow;
            await _chatRepository.UpdateChatDataAsync(chatId, chat);
        }

        return new BaseResponse<string, string>
        {
            Message = "Чат успешно удален",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = chatId
        };
    }

    public async Task<BaseResponse<string, string>> PinnedMessage(string accessToken, string chatId, string messageId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, string>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        if (isAll)
        {
            foreach (var person in chat.Persons)
            {
                if (!chat.PinnedMessages.ContainsKey(person.PersonId))
                    chat.PinnedMessages[person.PersonId] = new List<PinnedMessageInfo>();

                var pinnedList = chat.PinnedMessages[person.PersonId];

                if (pinnedList.All(p => p.MessageId != messageId))
                {
                    pinnedList.Add(new PinnedMessageInfo
                    {
                        MessageId = messageId,
                        PinnedBy = dataToken.PersonId
                    });
                }
            }
        }
        else
        {
            if (!chat.PinnedMessages.ContainsKey(dataToken.PersonId))
                chat.PinnedMessages[dataToken.PersonId] = new List<PinnedMessageInfo>();

            var pinnedList = chat.PinnedMessages[dataToken.PersonId];

            if (pinnedList.All(p => p.MessageId != messageId))
            {
                pinnedList.Add(new PinnedMessageInfo
                {
                    MessageId = messageId,
                    PinnedBy = dataToken.PersonId
                });
            }
        }
        
        await _chatRepository.UpdateChatDataAsync(chatId, chat);

        /**
         * Пинать «для всех» — рассылаем уведомление каждому участнику чата.
         * Пинать «для себя» — уведомляем только все свои сессии (мультидевайс синхронизация).
         */
        var recipients = isAll
            ? chat.Persons.Select(p => p.PersonId)
            : new[] { dataToken.PersonId };
        _ = _manager.SendMessagePinned(chatId, messageId, recipients);

        return new BaseResponse<string, string>
        {
            Message = "Сообщение успешно закреплено",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = messageId
        };
    }

    public async Task<BaseResponse<string, string>> UnPinnedMessage(string accessToken, string chatId, string messageId, bool isAll = false)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, string>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, string>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, string>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");
        
        var message = await _messageRepository.GetMessageByIdAsync(chatId, messageId, dataToken.PersonId);
        
        if (message is null)
            return CreateErrorResponse<string, string>("Сообщение не найдено!", ResponseType.MessageNotFound, 404, "Not Found");
        
        if (isAll)
        {
            foreach (var personId in chat.PinnedMessages.Keys.ToList())
            {
                var pinnedList = chat.PinnedMessages[personId];
                pinnedList.RemoveAll(p => p.MessageId == messageId);

                if (pinnedList.Count == 0)
                    chat.PinnedMessages.Remove(personId);
            }
        }
        else
        {
            if (chat.PinnedMessages.TryGetValue(dataToken.PersonId, out var pinnedList))
            {
                pinnedList.RemoveAll(p => p.MessageId == messageId);
                
                if (pinnedList.Count == 0)
                    chat.PinnedMessages.Remove(dataToken.PersonId);
            }
        }
        
        await _chatRepository.UpdateChatDataAsync(chatId, chat);

        var recipients = isAll
            ? chat.Persons.Select(p => p.PersonId)
            : new[] { dataToken.PersonId };
        _ = _manager.SendMessageUnpinned(chatId, messageId, recipients);

        return new BaseResponse<string, string>
        {
            Message = "Сообщение успешно откреплено",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = messageId
        };
    }

    public async Task<BaseResponse<string, PinnedMessage>> GetPinnedMessage(string accessToken, string chatId)
    {
        var dataToken = _jwtTokenService.GetJwtTokenData(accessToken);
        if (!await _jwtTokenService.ValidateJwtAccessToken(dataToken))
            return CreateErrorResponse<string, PinnedMessage>("Не удалось проверить корректность jwt токена", ResponseType.JwtTokenVerificationFailed, 403, "Forbidden");
        
        ChatDocument? chat = await _messageRepository.GetChatAsync(chatId);
        
        if (chat is null || chat.HiddenForUsers.Contains(dataToken.PersonId))
            return CreateErrorResponse<string, PinnedMessage>("Данный чат не найден", ResponseType.ChatNotFound, 404, "Not Found");

        if (chat.Persons.All(p => p.PersonId != dataToken.PersonId))
            return CreateErrorResponse<string, PinnedMessage>("Вы не состоите в этом чате", ResponseType.UserNotInChat, 403, "Forbidden");

        if (chat.PinnedMessages.TryGetValue(dataToken.PersonId, out var pinnedList) && pinnedList.Count > 0)
        {
            var messageIds = pinnedList.Select(p => p.MessageId).ToList();
            
            var messages = await _messageRepository.GetMessagesByIdsAsync(chatId, messageIds, dataToken.PersonId);
            
            var resultMessages = new List<PinnedMessageData>();
            
            if (chat.Type == ChatType.Private || chat.Type == ChatType.Group)
            {
                var encryptMessages = _messageService.DecryptAndVerifyMany(messages);
                foreach (var messageData in encryptMessages)
                {
                    resultMessages.Add(new PinnedMessageData
                    {
                        MessageId = messageData.MessageId,
                        Text = messageData.Text
                    });
                }
            }
            else
            {
                foreach (var messageData in messages)
                {
                    resultMessages.Add(new PinnedMessageData
                    {
                        MessageId = messageData.MessageId,
                        Text = messageData.Text
                    });
                }
            }
            
            PinnedMessage message = new PinnedMessage
            {
                CountPinnedMessage = pinnedList.Count,
                Messages = resultMessages
            };
            
            return new BaseResponse<string, PinnedMessage>
            {
                Message = "Закрепленные сообщения",
                Type = ResponseType.Ok,
                Successfully = true,
                Status = 200,
                Data = message
            };
        }
        
        return new BaseResponse<string, PinnedMessage>
        {
            Message = "Закрепленные сообщения",
            Type = ResponseType.Ok,
            Successfully = true,
            Status = 200,
            Data = new PinnedMessage
            {
                CountPinnedMessage = 0,
                Messages = new List<PinnedMessageData>()
            }
        };
    }
}

