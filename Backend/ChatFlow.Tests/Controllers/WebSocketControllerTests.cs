using ChatFlow.Controllers;
using ChatFlow.Tests.Helpers;

namespace ChatFlow.Tests.Controllers;

public class WebSocketControllerTests
{
    [Fact]
    public async Task Connect_Returns400_WhenNotWebSocketRequest()
    {
        var controller = new WebSocketController(
            TestFixtures.CreateLoggerMock<WebSocketController>().Object,
            null!);
        controller.ControllerContext = TestFixtures.CreateControllerContext();

        await controller.Connect();

        Assert.Equal(400, controller.HttpContext.Response.StatusCode);
    }

    [Fact]
    public async Task Connect_Returns406_WhenIpMissing()
    {
        var controller = new WebSocketController(
            TestFixtures.CreateLoggerMock<WebSocketController>().Object,
            null!);
        controller.ControllerContext = TestFixtures.CreateControllerContext(ip: null);

        await controller.Connect();

        Assert.Equal(406, controller.HttpContext.Response.StatusCode);
    }
}
