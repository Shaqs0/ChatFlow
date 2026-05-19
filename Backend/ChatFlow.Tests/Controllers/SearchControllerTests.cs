using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Response;
using ChatFlow.Service.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class SearchControllerTests
{
    private readonly Mock<ISearchService> _searchService = new();
    private readonly SearchController _controller;

    public SearchControllerTests()
    {
        _controller = new SearchController(
            TestFixtures.CreateLoggerMock<SearchController>().Object,
            _searchService.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
    }

    [Fact]
    public async Task Search_ReturnsOk_WhenServiceSucceeds()
    {
        const string query = "ivan";
        _searchService
            .Setup(s => s.SearchAsync(TestFixtures.AccessToken, query))
            .ReturnsAsync(ResponseBuilder.Ok(TestFixtures.CreateSearchResult(query, 1)));

        var result = await _controller.Search(query);

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task Search_Returns403_WhenJwtInvalid()
    {
        _searchService
            .Setup(s => s.SearchAsync(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<SearchResult>(403, ResponseType.JwtTokenVerificationFailed));

        var result = await _controller.Search("test");

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task Search_Returns503_WhenNoResults()
    {
        _searchService
            .Setup(s => s.SearchAsync(It.IsAny<string>(), It.IsAny<string>()))
            .ReturnsAsync(ResponseBuilder.Fail<SearchResult>(503, ResponseType.SearchNotFound));

        var result = await _controller.Search("missing");

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(503, status.StatusCode);
    }
}
