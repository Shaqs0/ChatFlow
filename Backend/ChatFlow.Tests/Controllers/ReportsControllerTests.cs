using ChatFlow.Controllers;
using ChatFlow.Models.Mongo;
using ChatFlow.Models.Requests;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class ReportsControllerTests
{
    private readonly Mock<IUserReportRepository> _repository = new();
    private readonly Mock<IJwtTokenService> _jwt = new();
    private readonly ReportsController _controller;

    public ReportsControllerTests()
    {
        _controller = new ReportsController(
            TestFixtures.CreateLoggerMock<ReportsController>().Object,
            _repository.Object,
            _jwt.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
        JwtAuthTestHelper.SetupValidJwt(_jwt);
    }

    [Fact]
    public async Task CreateReport_ReturnsOk_WhenAuthenticated()
    {
        var request = new CreateUserReportRequest
        {
            TargetPersonId = TestFixtures.OtherPersonId,
            Reason = "spam"
        };
        _repository.Setup(r => r.CreateAsync(It.IsAny<UserReportDocument>(), It.IsAny<CancellationToken>())).ReturnsAsync("report-id");

        var result = await _controller.CreateReport(request);

        Assert.IsType<OkObjectResult>(result);
        _repository.Verify(r => r.CreateAsync(It.Is<UserReportDocument>(d =>
            d.FromPersonId == TestFixtures.PersonId &&
            d.TargetPersonId == request.TargetPersonId), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateReport_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);
        var request = new CreateUserReportRequest
        {
            TargetPersonId = TestFixtures.OtherPersonId,
            Reason = "spam"
        };

        var result = await _controller.CreateReport(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
        _repository.Verify(r => r.CreateAsync(It.IsAny<UserReportDocument>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateReport_PassesOptionalFields_ToRepository()
    {
        var request = new CreateUserReportRequest
        {
            TargetPersonId = TestFixtures.OtherPersonId,
            ChatId = TestFixtures.ChatId,
            MessageId = TestFixtures.MessageId,
            Reason = "harassment",
            Text = "details"
        };
        _repository.Setup(r => r.CreateAsync(It.IsAny<UserReportDocument>(), It.IsAny<CancellationToken>())).ReturnsAsync("report-id");

        await _controller.CreateReport(request);

        _repository.Verify(r => r.CreateAsync(It.Is<UserReportDocument>(d =>
            d.ChatId == TestFixtures.ChatId &&
            d.MessageId == TestFixtures.MessageId &&
            d.Text == "details"), It.IsAny<CancellationToken>()), Times.Once);
    }
}
