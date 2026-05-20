namespace ChatFlow.Scripts;

/// <summary>
/// Сопоставление deviceId с ключами E2E-сообщений (GUID в разном регистре и с/без фигурных скобок).
/// </summary>
public static class MessageDeviceKeys
{
    public static bool HasKey(Dictionary<string, string>? keys, string deviceId) =>
        TryGetKey(keys, deviceId, out _);

    public static bool TryGetKey(Dictionary<string, string>? keys, string deviceId, out string? keyValue)
    {
        keyValue = null;
        if (keys is null or { Count: 0 } || string.IsNullOrWhiteSpace(deviceId))
            return false;

        if (keys.TryGetValue(deviceId, out keyValue))
            return true;

        var target = NormalizeDeviceId(deviceId);
        foreach (var (key, value) in keys)
        {
            if (NormalizeDeviceId(key) == target)
            {
                keyValue = value;
                return true;
            }
        }

        return false;
    }

    /// <summary>
    /// Варианты имён поля <c>Keys.&lt;deviceId&gt;</c> для MongoDB (Exists).
    /// </summary>
    public static IReadOnlyList<string> GetMongoKeyFieldCandidates(string deviceId)
    {
        if (string.IsNullOrWhiteSpace(deviceId))
            return [];

        var candidates = new HashSet<string>(StringComparer.Ordinal)
        {
            deviceId.Trim()
        };

        if (Guid.TryParse(deviceId.Trim(), out var guid))
        {
            candidates.Add(guid.ToString("D"));
            candidates.Add(guid.ToString("D").ToLowerInvariant());
            candidates.Add(guid.ToString("D").ToUpperInvariant());
            candidates.Add(guid.ToString("B"));
            candidates.Add(guid.ToString("B").ToUpperInvariant());
            candidates.Add(guid.ToString("N"));
            candidates.Add(guid.ToString("N").ToUpperInvariant());
        }
        else
        {
            candidates.Add(deviceId.Trim().ToLowerInvariant());
            candidates.Add(deviceId.Trim().ToUpperInvariant());
        }

        return candidates.ToList();
    }

    public static string NormalizeDeviceId(string deviceId)
    {
        if (string.IsNullOrWhiteSpace(deviceId))
            return deviceId;

        var trimmed = deviceId.Trim();
        return Guid.TryParse(trimmed, out var guid)
            ? guid.ToString("D").ToLowerInvariant()
            : trimmed.ToLowerInvariant();
    }
}
