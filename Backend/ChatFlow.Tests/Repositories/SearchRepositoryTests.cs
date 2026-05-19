using ChatFlow.Enums;
using ChatFlow.Models.DB;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Other;
using ChatFlow.Repository;
using ChatFlow.Tests.Helpers;
using Moq;
using Nest;

namespace ChatFlow.Tests.Repositories;

public class SearchRepositoryTests
{
    private readonly Mock<IElasticClient> _elasticClient = new();
    private readonly SearchRepository _repository;

    public SearchRepositoryTests()
    {
        _repository = new SearchRepository(
            _elasticClient.Object,
            TestFixtures.CreateLoggerMock<SearchRepository>().Object,
            new PassThroughRedisCacheService());
    }

    [Fact]
    public async Task SearchAsync_ReturnsEmpty_WhenQueryIsWhitespace()
    {
        var result = await _repository.SearchAsync("   ");

        Assert.NotNull(result);
        Assert.Empty(result!);
        _elasticClient.Verify(
            c => c.SearchAsync(It.IsAny<Func<SearchDescriptor<IndexPerson>, ISearchRequest>>(), default),
            Times.Never);
    }

    [Fact]
    public async Task CreatePersonAsync_IndexesDocument_WhenElasticSucceeds()
    {
        var indexResponse = new Mock<IndexResponse>();
        indexResponse.Setup(r => r.IsValid).Returns(true);

        _elasticClient
            .Setup(c => c.IndexAsync(
                It.IsAny<IndexPerson>(),
                It.IsAny<Func<IndexDescriptor<IndexPerson>, IIndexRequest<IndexPerson>>>(),
                default))
            .ReturnsAsync(indexResponse.Object);

        await _repository.CreatePersonAsync(new UserCreated
        {
            PersonId = TestFixtures.PersonId,
            Name = "Ivan",
            Surname = "Ivanov",
            Tag = "ivan"
        });

        _elasticClient.Verify(
            c => c.IndexAsync(
                It.Is<IndexPerson>(p => p.ChatId == TestFixtures.PersonId && p.Type == ChatType.User),
                It.IsAny<Func<IndexDescriptor<IndexPerson>, IIndexRequest<IndexPerson>>>(),
                default),
            Times.Once);
    }

    [Fact]
    public async Task CreatePersonAsync_Throws_WhenElasticFails()
    {
        var indexResponse = new Mock<IndexResponse>();
        indexResponse.Setup(r => r.IsValid).Returns(false);

        _elasticClient
            .Setup(c => c.IndexAsync(
                It.IsAny<IndexPerson>(),
                It.IsAny<Func<IndexDescriptor<IndexPerson>, IIndexRequest<IndexPerson>>>(),
                default))
            .ReturnsAsync(indexResponse.Object);

        await Assert.ThrowsAsync<Exception>(() => _repository.CreatePersonAsync(new UserCreated
        {
            PersonId = TestFixtures.PersonId,
            Name = "Ivan",
            Surname = "Ivanov"
        }));
    }

    [Fact]
    public async Task CreateGroupAsync_IndexesGroupDocument()
    {
        var indexResponse = new Mock<IndexResponse>();
        indexResponse.Setup(r => r.IsValid).Returns(true);

        _elasticClient
            .Setup(c => c.IndexAsync(
                It.IsAny<IndexPerson>(),
                It.IsAny<Func<IndexDescriptor<IndexPerson>, IIndexRequest<IndexPerson>>>(),
                default))
            .ReturnsAsync(indexResponse.Object);

        var group = TestFixtures.CreateGroupChat();
        await _repository.CreateGroupAsync(group);

        _elasticClient.Verify(
            c => c.IndexAsync(
                It.Is<IndexPerson>(p => p.ChatId == group.ChatId && p.Type == ChatType.Group),
                It.IsAny<Func<IndexDescriptor<IndexPerson>, IIndexRequest<IndexPerson>>>(),
                default),
            Times.Once);
    }

    [Fact]
    public async Task SearchAsync_ReturnsDocuments_WhenElasticSucceeds()
    {
        var docs = new List<IndexPerson>
        {
            new()
            {
                ChatId = TestFixtures.PersonId,
                Type = ChatType.User,
                Name = "Ivan",
                Surname = "Ivanov"
            }
        };

        var searchResponse = new Mock<ISearchResponse<IndexPerson>>();
        searchResponse.Setup(r => r.IsValid).Returns(true);
        searchResponse.Setup(r => r.Documents).Returns(docs);

        _elasticClient
            .Setup(c => c.SearchAsync(
                It.IsAny<Func<SearchDescriptor<IndexPerson>, ISearchRequest>>(),
                default))
            .ReturnsAsync(searchResponse.Object);

        var result = await _repository.SearchAsync("Ivan");

        Assert.NotNull(result);
        Assert.Single(result!);
    }

    [Fact]
    public async Task SearchAsync_ReturnsNull_WhenElasticFails()
    {
        var searchResponse = new Mock<ISearchResponse<IndexPerson>>();
        searchResponse.Setup(r => r.IsValid).Returns(false);

        _elasticClient
            .Setup(c => c.SearchAsync(
                It.IsAny<Func<SearchDescriptor<IndexPerson>, ISearchRequest>>(),
                default))
            .ReturnsAsync(searchResponse.Object);

        var result = await _repository.SearchAsync("Ivan");

        Assert.Null(result);
    }

    [Fact]
    public async Task DeleteDocumentAsync_ReturnsTrue_WhenElasticDeletes()
    {
        var deleteResponse = new Mock<DeleteResponse>();
        deleteResponse.Setup(r => r.IsValid).Returns(true);

        _elasticClient
            .Setup(c => c.DeleteAsync(
                It.IsAny<DocumentPath<IndexPerson>>(),
                It.IsAny<Func<DeleteDescriptor<IndexPerson>, IDeleteRequest>>(),
                default))
            .ReturnsAsync(deleteResponse.Object);

        var deleted = await _repository.DeleteDocumentAsync(TestFixtures.PersonId);

        Assert.True(deleted);
    }

    [Fact]
    public async Task DeleteDocumentAsync_ReturnsFalse_WhenElasticFails()
    {
        var deleteResponse = new Mock<DeleteResponse>();
        deleteResponse.Setup(r => r.IsValid).Returns(false);

        _elasticClient
            .Setup(c => c.DeleteAsync(
                It.IsAny<DocumentPath<IndexPerson>>(),
                It.IsAny<Func<DeleteDescriptor<IndexPerson>, IDeleteRequest>>(),
                default))
            .ReturnsAsync(deleteResponse.Object);

        var deleted = await _repository.DeleteDocumentAsync(TestFixtures.PersonId);

        Assert.False(deleted);
    }
}
