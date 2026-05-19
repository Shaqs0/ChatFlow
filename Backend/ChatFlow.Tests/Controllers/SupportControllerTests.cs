using ChatFlow.Controllers;
using ChatFlow.Enums;
using ChatFlow.Models.Mongo;
using ChatFlow.Models.Requests;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Scripts.Interfaces;
using ChatFlow.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace ChatFlow.Tests.Controllers;

public class SupportControllerTests
{
    private readonly Mock<ISupportTicketRepository> _repository = new();
    private readonly Mock<IJwtTokenService> _jwt = new();
    private readonly SupportController _controller;

    public SupportControllerTests()
    {
        _controller = new SupportController(
            TestFixtures.CreateLoggerMock<SupportController>().Object,
            _repository.Object,
            _jwt.Object);
        _controller.ControllerContext = TestFixtures.CreateControllerContext();
        JwtAuthTestHelper.SetupValidJwt(_jwt);
    }

    [Fact]
    public async Task CreateTicket_ReturnsOk_WhenAuthenticated()
    {
        var request = new CreateSupportTicketRequest
        {
            Kind = SupportTicketKind.Help,
            Subject = "Need help",
            Text = "Cannot login"
        };
        _repository.Setup(r => r.CreateAsync(It.IsAny<SupportTicketDocument>(), It.IsAny<CancellationToken>())).ReturnsAsync("ticket-id");

        var result = await _controller.CreateTicket(request);

        Assert.IsType<OkObjectResult>(result);
        _repository.Verify(r => r.CreateAsync(It.Is<SupportTicketDocument>(d =>
            d.FromPersonId == TestFixtures.PersonId &&
            d.Kind == SupportTicketKind.Help), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateTicket_Returns403_WhenJwtInvalid()
    {
        JwtAuthTestHelper.SetupInvalidJwt(_jwt);
        var request = new CreateSupportTicketRequest
        {
            Kind = SupportTicketKind.Other,
            Subject = "Question",
            Text = "Details"
        };

        var result = await _controller.CreateTicket(request);

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(403, status.StatusCode);
    }

    [Fact]
    public async Task CreateTicket_SavesForgotPasswordKind()
    {
        var request = new CreateSupportTicketRequest
        {
            Kind = SupportTicketKind.ForgotPassword,
            Subject = "Reset password",
            Text = "Lost access"
        };
        _repository.Setup(r => r.CreateAsync(It.IsAny<SupportTicketDocument>(), It.IsAny<CancellationToken>())).ReturnsAsync("ticket-id");

        await _controller.CreateTicket(request);

        _repository.Verify(r => r.CreateAsync(It.Is<SupportTicketDocument>(d =>
            d.Kind == SupportTicketKind.ForgotPassword), It.IsAny<CancellationToken>()), Times.Once);
    }
}
