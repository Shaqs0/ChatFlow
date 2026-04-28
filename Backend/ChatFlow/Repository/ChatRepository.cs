using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Repository.Interfaces;
using Microsoft.EntityFrameworkCore;
using MongoDB.Driver;
using StackExchange.Redis;

namespace ChatFlow.Repository;

public class ChatRepository: IChatRepository
{
    private readonly ILogger<ChatRepository> _logger;
    private readonly ApplicationContext _context;
    private readonly IDatabase _database;
    private readonly IMongoCollection<ChatDocument> _chatCollections;

    public ChatRepository(ILogger<ChatRepository> logger, ApplicationContext context, IConnectionMultiplexer connectionMultiplexer, IMongoClient client)
    {
        _logger = logger;
        _context = context;
        _database = connectionMultiplexer.GetDatabase();
        
        var database = client.GetDatabase("ChatData");
        _chatCollections = database.GetCollection<ChatDocument>("chats");
    }

    public async Task<bool> PersonExistAsync(string personId)
    {
        var cacheKey = $"user:exists:{personId}";
        
        var cached = await _database.StringGetAsync(cacheKey);
        if (cached.HasValue)
            return cached == "1";
        
        var exists = await _context.Persons.AnyAsync(u => u.PersonId == personId);

        if (exists)
            await _database.StringSetAsync(cacheKey, "1", TimeSpan.FromHours(1));
        else
            await _database.StringSetAsync(cacheKey, "0");

        return exists;
    }

    public async Task<string?> GetPrivateChatIdAsync(string personId, string otherPersonId)
    {
        var typeFilter = Builders<ChatDocument>.Filter.Or(
            Builders<ChatDocument>.Filter.Eq(c => c.Type, ChatType.Private),
            Builders<ChatDocument>.Filter.Eq(c => c.Type, ChatType.SecretPrivate)
        );

        var filter = Builders<ChatDocument>.Filter.And(
            typeFilter,
            Builders<ChatDocument>.Filter.Size(c => c.Persons, 2),
            Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == personId),
            Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == otherPersonId)
        );

        var chat = await _chatCollections.Find(filter).FirstOrDefaultAsync();
        return chat?.ChatId;
    }

    public async Task<ChatDocument> CreatePrivateChatAsync(string personId, string otherPersonId)
    {
        var chat = new PrivateChatDocument
        {
            ChatId = Guid.NewGuid().ToString(),
            Type = ChatType.Private,
            CreatedAt = DateTime.UtcNow,
            Persons = new List<ChatUser>
            {
                new ()
                {
                    PersonId = personId,
                    Role = Roles.Owner
                },
                new ()
                {
                    PersonId = otherPersonId,
                    Role = Roles.User
                }
            },
            HiddenForUsers = new List<string>
            {
                otherPersonId
            }
            
        };

        await _chatCollections.InsertOneAsync(chat);
        return chat;
    }

    public async Task<List<string>> GetExistingPersonsAsync(List<string> personIds)
    {
        var existingUserIds = await _context.Persons
            .Where(u => personIds.Contains(u.PersonId))
            .Select(u => u.PersonId)
            .ToListAsync();
        return existingUserIds;
    }

    public async Task<ChatDocument> CreateGroupChatAsync(string title, string ownerPersonId, List<string> personIds)
    {
        var chat = new GroupChatDocument
        {
            ChatId = Guid.NewGuid().ToString(),
            Type = ChatType.Group,
            CreatedAt = DateTime.UtcNow,
            Title = title,
            Persons = new List<ChatUser>
            {
                new ()
                {
                    PersonId = ownerPersonId,
                    Role = Roles.Owner,
                    Permissions = new Permissions()
                }
            }
        };
        
        chat.Persons.AddRange(
            personIds.Select(
                id => new ChatUser
                {
                    PersonId = id,
                    Role = Roles.User,
                    Permissions = new Permissions()
                })
        );
        
        await _chatCollections.InsertOneAsync(chat);
        return chat;
    }

    public async Task<ChatDocument> AddPersonToGroupChat(string chatId, string personId)
    {
        var newUser = new ChatUser
        {
            PersonId = personId,
            Role = Roles.User,
            Permissions = new Permissions(),
            JoinedAt = DateTime.UtcNow
        };

        var update = Builders<ChatDocument>.Update.Push(x => x.Persons, newUser);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });

        return result!;
    }
    
    public async Task<ChatDocument?> RemovePersonFromGroupChat(string chatId, string personId)
    {
        var update = Builders<ChatDocument>.Update
            .PullFilter(x => x.Persons, p => p.PersonId == personId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId,
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });

        return result;
    }
    
    public async Task<bool> DeleteGroupChat(string chatId)
    {
        var result = await _chatCollections.DeleteOneAsync(x => x.ChatId == chatId);

        return result.DeletedCount > 0;
    }
    
    public async Task<ChatDocument?> EditGroupChat(string chatId, EditGroupChatInfo data)
    {
        var update = Builders<ChatDocument>.Update
            .Set(x => x.Title, data.Title)
            .Set(x => x.Description, data.Description)
            .Set("ICanReadIsOldMessage", data.ICanReadIsOldMessage)
            .Set("TypeGroup", data.TypeGroup);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId && x.Type == ChatType.Group,
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });

        return result;
    }
    
    
    public async Task<ChatDocument?> SetInviteCode(string chatId, string inviteCode, CreateInviteCode data)
    {
        // Создаём апдейт
        var update = Builders<ChatDocument>.Update
            .Set("InviteCode", inviteCode)
            .Set("ExpiresInviteCode", data.ExpiresUrl)
            .Set("MaxPersonInInvite", data.MaxPersonUrl)
            .Set("CurrentPersonInInvite", 0);

        // Обновляем только групповой чат
        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId && x.Type == ChatType.Group,
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });
        
        var result1 = await _context.Invites.FirstOrDefaultAsync(i => i.ChatId == chatId);
        
        if (result1 is not null)
        {
            result1.InviteCode = inviteCode;
            result1.ExpiresInvite = data.ExpiresUrl;
        }
        else
        {
            await _context.Invites.AddAsync(new Invite
            {
                ChatId = chatId,
                InviteCode = inviteCode,
                ExpiresInvite = data.ExpiresUrl
            });
        }
        await _context.SaveChangesAsync();

        return result;
    }

    public async Task<string?> GetChatIdFromInviteCode(string inviteCode)
    {
        var result = await _context.Invites.FirstOrDefaultAsync(i => i.InviteCode == inviteCode);
        return result?.ChatId;
    }
    
    public async Task<ChatDocument?> AddPhotoToGroupChat(string chatId, string photoId)
    {
        var update = Builders<ChatDocument>.Update
            .Push("PhotoIds", photoId)
            .Set("MainPhotoId", photoId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId && x.Type == ChatType.Group,
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });

        return result;
    }
    
    public async Task<ChatDocument?> ChangeUserRole(string chatId, string personId, Roles newRole)
    {
        var update = Builders<ChatDocument>.Update
            .Set("Persons.$.Role", newRole);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId 
                 && x.Type == ChatType.Group 
                 && x.Persons.Any(p => p.PersonId == personId),
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });

        return result;
    }
    
    public async Task<bool> IsPhotoInGroup(string chatId, string photoId)
    {
        var filter = Builders<ChatDocument>.Filter.And(
            Builders<ChatDocument>.Filter.Eq(x => x.ChatId, chatId),
            Builders<ChatDocument>.Filter.Eq(x => x.Type, ChatType.Group),
            Builders<ChatDocument>.Filter.AnyEq("PhotoIds", photoId)
        );

        var exists = await _chatCollections.Find(filter).AnyAsync();

        return exists;
    }
    
    public async Task<ChatDocument?> SetMainPhoto(string chatId, string photoId)
    {
        var update = Builders<ChatDocument>.Update
            .Set("MainPhotoId", photoId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId && x.Type == ChatType.Group,
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });

        return result;
    }
    
    public async Task<List<string>> GetAllPhotos(string chatId)
    {
        var result = await _chatCollections
            .Find(x => x.ChatId == chatId)
            .Project(Builders<ChatDocument>.Projection.Expression(
                x => ((GroupChatDocument)x).PhotoIds
            ))
            .FirstOrDefaultAsync();

        return result ?? new List<string>();
    }
    
    public async Task<string> GetMainPhotoId(string chatId)
    {
        var result = await _chatCollections
            .Find(x => x.ChatId == chatId && x.Type == ChatType.Group)
            .Project(Builders<ChatDocument>.Projection.Expression(
                x => ((GroupChatDocument)x).MainPhotoId
            ))
            .FirstOrDefaultAsync();

        return result ?? string.Empty;
    }
    
    public async Task<GroupPhotosResponse> GetGroupPhotos(string chatId)
    {
        var result = await _chatCollections
            .Find(x => x.ChatId == chatId && x.Type == ChatType.Group)
            .Project(Builders<ChatDocument>.Projection.Expression(x => new GroupPhotosResponse
            {
                MainPhotoId = ((GroupChatDocument)x).MainPhotoId ?? string.Empty,
                PhotoIds = ((GroupChatDocument)x).PhotoIds ?? new List<string>()
            }))
            .FirstOrDefaultAsync();

        return result ?? new GroupPhotosResponse();
    }
    
    public async Task<ChatDocument?> RemovePhotoFromGroup(string chatId, string photoId)
    {
        var chat = await _chatCollections
            .Find(x => x.ChatId == chatId && x.Type == ChatType.Group)
            .FirstOrDefaultAsync();

        if (chat == null)
            return null;

        var groupChat = (GroupChatDocument)chat;

        // Удаляем фото
        var updatedPhotoIds = groupChat.PhotoIds?
            .Where(x => x != photoId)
            .ToList() ?? new List<string>();

        // Обновляем main photo
        string? newMainPhotoId = groupChat.MainPhotoId == photoId
            ? updatedPhotoIds.FirstOrDefault()
            : groupChat.MainPhotoId;

        var update = Builders<ChatDocument>.Update
            .Set("PhotoIds", updatedPhotoIds)
            .Set("MainPhotoId", newMainPhotoId);

        var result = await _chatCollections.FindOneAndUpdateAsync(
            x => x.ChatId == chatId && x.Type == ChatType.Group,
            update,
            new FindOneAndUpdateOptions<ChatDocument>
            {
                ReturnDocument = ReturnDocument.After
            });

        return result;
    }
    
    public async Task<List<ChatDocument>?> GetChats(string personId)
    {
        var filter = Builders<ChatDocument>.Filter.And(
            Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == personId),
            Builders<ChatDocument>.Filter.Not(
                Builders<ChatDocument>.Filter.AnyEq(c => c.HiddenForUsers, personId)
            )
        );

        return await _chatCollections.Find(filter).ToListAsync();
    }

    public async Task<ChatDocument?> GetChat(string chatId)
    {
        var filter = Builders<ChatDocument>.Filter.Eq(c => c.ChatId, chatId);
        var chat = await _chatCollections.Find(filter).FirstOrDefaultAsync();
        return chat;
    }

    public async Task<bool> UpdateChatDataAsync(string chatId, ChatDocument chatDocument)
    {
        try
        {
            var filter = Builders<ChatDocument>.Filter.Eq(c => c.ChatId, chatId);

            // Полная замена документа
            var result = await _chatCollections.ReplaceOneAsync(filter, chatDocument);

            return result.ModifiedCount > 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при обновлении чата {ChatId}", chatId);
            return false;
        }
    }

    public async Task<bool> DeleteChatAsync(string chatId)
    {
        try
        {
            var filter = Builders<ChatDocument>.Filter.Eq(c => c.ChatId, chatId);

            var result = await _chatCollections.DeleteOneAsync(filter);

            return result.DeletedCount > 0;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ошибка при удалении чата {ChatId}", chatId);
            return false;
        }
    }

    public async Task<List<ChatDocument>> GetAllChatsByPersonAsync(string personId)
    {
        var filter = Builders<ChatDocument>.Filter.ElemMatch(c => c.Persons, p => p.PersonId == personId);
        return await _chatCollections.Find(filter).ToListAsync();
    }

    public async Task DeleteInvitesForChatAsync(string chatId)
    {
        await _context.Invites
            .Where(i => i.ChatId == chatId)
            .ExecuteDeleteAsync();
    }
}