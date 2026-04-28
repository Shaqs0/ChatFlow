using ChatFlow.Enums;

namespace ChatFlow.Service.Other;

public static class MessageAutoDeleteModeExtensions
{
    public static TimeSpan? ToTimeSpan(this MessageAutoDeleteMode mode)
    {
        return mode switch
        {
            MessageAutoDeleteMode.Off => null,
            MessageAutoDeleteMode.Seconds1 => TimeSpan.FromSeconds(1),
            MessageAutoDeleteMode.Seconds2 => TimeSpan.FromSeconds(2),
            MessageAutoDeleteMode.Seconds3 => TimeSpan.FromSeconds(3),
            MessageAutoDeleteMode.Seconds4 => TimeSpan.FromSeconds(4),
            MessageAutoDeleteMode.Seconds5 => TimeSpan.FromSeconds(5),
            MessageAutoDeleteMode.Seconds6 => TimeSpan.FromSeconds(6),
            MessageAutoDeleteMode.Seconds7 => TimeSpan.FromSeconds(7),
            MessageAutoDeleteMode.Seconds8 => TimeSpan.FromSeconds(8),
            MessageAutoDeleteMode.Seconds9 => TimeSpan.FromSeconds(9),
            MessageAutoDeleteMode.Seconds10 => TimeSpan.FromSeconds(10),
            MessageAutoDeleteMode.Seconds11 => TimeSpan.FromSeconds(11),
            MessageAutoDeleteMode.Seconds12 => TimeSpan.FromSeconds(12),
            MessageAutoDeleteMode.Seconds13 => TimeSpan.FromSeconds(13),
            MessageAutoDeleteMode.Seconds14 => TimeSpan.FromSeconds(14),
            MessageAutoDeleteMode.Seconds15 => TimeSpan.FromSeconds(15),
            MessageAutoDeleteMode.Seconds30 => TimeSpan.FromSeconds(30),
            MessageAutoDeleteMode.Minute1 => TimeSpan.FromMinutes(1),
            MessageAutoDeleteMode.Hour1 => TimeSpan.FromHours(1),
            MessageAutoDeleteMode.Day1 => TimeSpan.FromDays(1),
            MessageAutoDeleteMode.Week1 => TimeSpan.FromDays(7),
            _ => null
        };
    }

    public static string ToDisplayText(this MessageAutoDeleteMode mode)
    {
        return mode switch
        {
            MessageAutoDeleteMode.Off => "выключено",
            MessageAutoDeleteMode.Seconds1 => "1 секунда",
            MessageAutoDeleteMode.Seconds2 => "2 секунды",
            MessageAutoDeleteMode.Seconds3 => "3 секунды",
            MessageAutoDeleteMode.Seconds4 => "4 секунды",
            MessageAutoDeleteMode.Seconds5 => "5 секунд",
            MessageAutoDeleteMode.Seconds6 => "6 секунд",
            MessageAutoDeleteMode.Seconds7 => "7 секунд",
            MessageAutoDeleteMode.Seconds8 => "8 секунд",
            MessageAutoDeleteMode.Seconds9 => "9 секунд",
            MessageAutoDeleteMode.Seconds10 => "10 секунд",
            MessageAutoDeleteMode.Seconds11 => "11 секунд",
            MessageAutoDeleteMode.Seconds12 => "12 секунд",
            MessageAutoDeleteMode.Seconds13 => "13 секунд",
            MessageAutoDeleteMode.Seconds14 => "14 секунд",
            MessageAutoDeleteMode.Seconds15 => "15 секунд",
            MessageAutoDeleteMode.Seconds30 => "30 секунд",
            MessageAutoDeleteMode.Minute1 => "1 минута",
            MessageAutoDeleteMode.Hour1 => "1 час",
            MessageAutoDeleteMode.Day1 => "1 день",
            MessageAutoDeleteMode.Week1 => "1 неделя",
            _ => mode.ToString()
        };
    }
}
