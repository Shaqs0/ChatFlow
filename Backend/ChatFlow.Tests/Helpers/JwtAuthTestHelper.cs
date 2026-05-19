using ChatFlow.Models.Other;
using ChatFlow.Scripts.Interfaces;
using Moq;

namespace ChatFlow.Tests.Helpers;

public static class JwtAuthTestHelper
{
    public static void SetupValidJwt(Mock<IJwtTokenService> jwt, string? personId = null)
    {
        var tokenData = TestFixtures.CreateJwtTokenData(personId);
        jwt.Setup(j => j.GetJwtTokenData(TestFixtures.AccessToken)).Returns(tokenData);
        jwt.Setup(j => j.GetJwtTokenData(It.IsAny<string>())).Returns(tokenData);
        jwt.Setup(j => j.ValidateJwtAccessToken(It.IsAny<JwtTokenData>())).ReturnsAsync(true);
    }

    public static void SetupInvalidJwt(Mock<IJwtTokenService> jwt)
    {
        jwt.Setup(j => j.GetJwtTokenData(It.IsAny<string>())).Returns(TestFixtures.CreateJwtTokenData());
        jwt.Setup(j => j.ValidateJwtAccessToken(It.IsAny<JwtTokenData>())).ReturnsAsync(false);
    }
}
