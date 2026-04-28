using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using Nest;

namespace ChatFlow.Repository;

public class SearchRepository : ISearchRepository
{
    private readonly IElasticClient _elasticClient;
    private const string IndexName = "chats";
    private readonly ILogger<SearchRepository> _logger;
    private readonly IRedisCacheService _cache;

    public SearchRepository(IElasticClient elasticClient, ILogger<SearchRepository> logger, IRedisCacheService cache)
    {
        _elasticClient = elasticClient;
        _logger = logger;
        _cache = cache;
    }

    public async Task CreatePersonAsync(UserCreated user)
    {
        var indexPerson = new IndexPerson
        {
            ChatId = user.PersonId,
            Type = ChatType.User,
            Name = user.Name,
            Surname = user.Surname,
            Title = null,
            Tag = user.Tag
        };

        var response = await _elasticClient.IndexAsync(indexPerson, idx => idx.Index(IndexName).Id(indexPerson.ChatId));

        if (!response.IsValid)
            throw new Exception($"Ошибка индексирования пользователя: {response.ServerError?.Error.Reason}");

        // Поисковая выдача могла поменяться — сбрасываем все кешированные запросы.
        await _cache.RemoveByPatternAsync(CacheKeys.SearchPattern);
    }

    public async Task CreateGroupAsync(ChatDocument data)
    {
        var indexPerson = new IndexPerson
        {
            ChatId = data.ChatId,
            Type = ChatType.Group,
            Name = null,
            Surname = null,
            Title = data.Title,
            Tag = null
        };

        var response = await _elasticClient.IndexAsync(indexPerson, idx => idx.Index(IndexName).Id(indexPerson.ChatId));

        if (!response.IsValid)
            throw new Exception($"Ошибка индексирования пользователя: {response.ServerError?.Error.Reason}");

        await _cache.RemoveByPatternAsync(CacheKeys.SearchPattern);
    }

    public async Task<IReadOnlyCollection<IndexPerson>?> SearchAsync(string query, int? size = 20)
    {
        if (string.IsNullOrWhiteSpace(query))
            return Array.Empty<IndexPerson>();

        var sizeValue = size ?? 20;
        var key = CacheKeys.Search(query, sizeValue);

        var cached = await _cache.GetAsync<List<IndexPerson>>(key);
        if (cached is not null)
            return cached;

        var isTagSearch = query.StartsWith("@");

        ISearchResponse<IndexPerson> searchResponse = await _elasticClient.SearchAsync<IndexPerson>(s => s
            .Index(IndexName)
            .Size(sizeValue)
            .Query(q =>
                isTagSearch
                    ? q.Bool(b => b
                        .Must(m => m
                            .Match(mp => mp
                                .Field(f => f.Tag)
                                .Query(query.TrimStart('@'))
                            )
                        )
                        .Filter(f => f.Term(t => t.Type, ChatType.User))
                    )
                    : q.MultiMatch(mm => mm
                            .Query(query)
                            .Fields(f => f
                                .Field(p => p.Title)
                                .Field(p => p.Name)
                                .Field(p => p.Surname)
                            )
                            .Type(TextQueryType.MostFields)
                            .Fuzziness(Fuzziness.Auto)
                            .Operator(Operator.Or)
                    )
            )
        );

        if (!searchResponse.IsValid)
        {
            _logger.LogError(searchResponse.ServerError?.Error.Reason);
            return null;
        }

        var docs = searchResponse.Documents.ToList();
        await _cache.SetAsync(key, docs, CacheTtl.Search);
        return docs;
    }

    public async Task<bool> UpdatePersonAsync(UserCreated data)
    {
        var response = await _elasticClient.UpdateAsync<IndexPerson>(
            id: data.PersonId,
            selector: u => u
                .Index(IndexName)
                .Doc(new IndexPerson
                {
                    ChatId = data.PersonId,
                    Name = data.Name,
                    Surname = data.Surname,
                    Tag = data.Tag
                })
                .DocAsUpsert(false)
        );

        if (!response.IsValid)
            Console.WriteLine($"Ошибка при обновлении: {response.ServerError?.Error?.Reason}");

        // Имя/фамилия/тег у пользователя могли измениться → инвалидируем поиск.
        await _cache.RemoveByPatternAsync(CacheKeys.SearchPattern);

        _logger.LogInformation("Данные пользователя успешно обновлены");
        return response.IsValid;
    }

    public async Task<bool> DeleteDocumentAsync(string documentId)
    {
        try
        {
            var response = await _elasticClient.DeleteAsync<IndexPerson>(documentId, d => d.Index(IndexName));

            if (!response.IsValid && response.Result != Nest.Result.NotFound)
            {
                _logger.LogError("Ошибка при удалении документа ({documentId}) из ElasticSearch: {error}",
                    documentId, response.ServerError?.Error.Reason);
                return false;
            }

            await _cache.RemoveByPatternAsync(CacheKeys.SearchPattern);

            _logger.LogInformation("Документ ({documentId}) успешно удален из ElasticSearch", documentId);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Исключение при удалении документа ({documentId}) из ElasticSearch", documentId);
            return false;
        }
    }
}
