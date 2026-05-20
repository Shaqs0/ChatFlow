using ChatFlow.Scripts;

namespace ChatFlow.Tests.Scripts;

public class MessageDeviceKeysTests
{
    private const string DeviceIdLower = "a3e65f7e-fac7-4d2b-ba20-49dc276192bb";
    private const string DeviceIdUpper = "A3E65F7E-FAC7-4D2B-BA20-49DC276192BB";
    private const string DeviceIdBraced = "{A3E65F7E-FAC7-4D2B-BA20-49DC276192BB}";

    [Theory]
    [InlineData(DeviceIdLower, DeviceIdUpper)]
    [InlineData(DeviceIdUpper, DeviceIdLower)]
    [InlineData(DeviceIdBraced, DeviceIdLower)]
    [InlineData(DeviceIdLower, DeviceIdBraced)]
    public void HasKey_MatchesGuidRegardlessOfCaseOrBraces(string tokenDeviceId, string storedKey)
    {
        var keys = new Dictionary<string, string> { [storedKey] = "encrypted-key" };

        Assert.True(MessageDeviceKeys.HasKey(keys, tokenDeviceId));
    }

    [Fact]
    public void TryGetKey_ReturnsStoredValue_WhenKeyFormatDiffers()
    {
        var keys = new Dictionary<string, string> { [DeviceIdBraced] = "payload-key" };

        var found = MessageDeviceKeys.TryGetKey(keys, DeviceIdLower, out var value);

        Assert.True(found);
        Assert.Equal("payload-key", value);
    }

    [Fact]
    public void HasKey_ReturnsFalse_WhenDeviceKeyMissing()
    {
        var keys = new Dictionary<string, string>
        {
            ["11111111-1111-1111-1111-111111111111"] = "other-key"
        };

        Assert.False(MessageDeviceKeys.HasKey(keys, DeviceIdLower));
    }

    [Fact]
    public void GetMongoKeyFieldCandidates_IncludesBraceAndCaseVariants()
    {
        var candidates = MessageDeviceKeys.GetMongoKeyFieldCandidates(DeviceIdLower);

        Assert.Contains(DeviceIdLower, candidates);
        Assert.Contains(DeviceIdUpper, candidates);
        Assert.Contains(DeviceIdBraced, candidates);
    }
}
