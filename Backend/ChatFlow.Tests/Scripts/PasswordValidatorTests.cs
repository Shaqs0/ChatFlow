using ChatFlow.Scripts;

namespace ChatFlow.Tests.Scripts;

public class PasswordValidatorTests
{
    [Theory]
    [InlineData("Password1!ab")]
    [InlineData("Aa1!aaaaaa")]
    [InlineData("MyP@ssw0rd")]
    public void IsValid_ReturnsTrue_ForStrongPasswords(string password)
    {
        Assert.True(PasswordValidator.IsValid(password));
    }

    [Theory]
    [InlineData("123123123123")]
    [InlineData("passwordonly")]
    [InlineData("PASSWORDONLY1")]
    [InlineData("NoDigits!!")]
    [InlineData("NoSymbol123")]
    [InlineData("Short1!")]
    [InlineData("")]
    public void IsValid_ReturnsFalse_ForWeakPasswords(string password)
    {
        Assert.False(PasswordValidator.IsValid(password));
    }

    [Fact]
    public void TryValidate_ReturnsDetailedMessage_WhenInvalid()
    {
        var ok = PasswordValidator.TryValidate("123123123123", out var error);

        Assert.False(ok);
        Assert.Contains("10", error);
        Assert.Contains("буквы", error);
    }
}
