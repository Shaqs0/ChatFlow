using ChatFlow.Models.DB;
using ChatFlow.Models.Requests;
using ChatFlow.Models.Response;
using ChatFlow.Repository.Interfaces;
using ChatFlow.Service;
using ChatFlow.Service.Interfaces;
using ChatFlow.Service.Other;
using Microsoft.EntityFrameworkCore;

namespace ChatFlow.Repository;

public class ProfileRepository : IProfileRepository
{
    private readonly ApplicationContext _context;
    private readonly IRedisCacheService _cache;
    private readonly ILogger<ProfileRepository> _logger;

    public ProfileRepository(
        ApplicationContext context,
        IRedisCacheService cache,
        ILogger<ProfileRepository> logger)
    {
        _context = context;
        _cache = cache;
        _logger = logger;
    }

    public async Task CreatePersonAsync(DataPersons person)
    {
        await _context.DataPersons.AddAsync(person);

        // На всякий случай чистим возможный negative-cache по этому id/тегу,
        // чтобы свежесозданная запись не "потерялась" под старым кешем.
        await _cache.RemoveAsync(new[]
        {
            CacheKeys.UserExists(person.PersonId),
            CacheKeys.ProfileSummary(person.PersonId),
            CacheKeys.ProfileFull(person.PersonId)
        });
        if (!string.IsNullOrEmpty(person.Tag))
            await _cache.RemoveAsync(CacheKeys.ProfileTag(person.Tag));

        _logger.LogDebug("Пользователь успешно создан");
    }

    public async Task<SummaryDataPerson?> GetSummaryPersonDataAsync(string personId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.ProfileSummary(personId),
            async () =>
            {
                var person = await _context.DataPersons
                    .AsNoTracking()
                    .Include(i => i.Images)
                    .FirstOrDefaultAsync(p => p.PersonId == personId);

                if (person is null)
                    return null;

                var image = person.Images.FirstOrDefault(i => i.IsPrimary);
                string? imageUrl = image != null ? S3Service.BaseFileUrl + image.ImageId : null;

                DataImage? dataImage = null;
                if (imageUrl is not null)
                    dataImage = new DataImage
                    {
                        ImageId = image!.ImageId,
                        Url = imageUrl
                    };

                return new SummaryDataPerson
                {
                    Name = person.Name,
                    Surname = person.Surname,
                    Image = dataImage
                };
            },
            CacheTtl.ProfileSummary);
    }

    public async Task<Models.Other.DataPerson?> GetPersonDataAsync(string personId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.ProfileFull(personId),
            async () =>
            {
                var person = await _context.DataPersons
                    .AsNoTracking()
                    .Include(i => i.Images)
                    .FirstOrDefaultAsync(p => p.PersonId == personId);

                if (person is null)
                    return null;

                var images = person.Images.ToList();

                return new Models.Other.DataPerson
                {
                    Name = person.Name,
                    Surname = person.Surname,
                    Tag = person.Tag,
                    Description = person.Description,
                    Images = images.Select(i => new DataImage
                    {
                        ImageId = i.ImageId,
                        Url = S3Service.BaseFileUrl + i.ImageId
                    }).ToList(),
                };
            },
            CacheTtl.ProfileFull);
    }

    public async Task<List<DataImage>?> GetImagesPersonData(string personId)
    {
        return await _cache.GetOrSetAsync(
            CacheKeys.ProfileImages(personId),
            async () =>
            {
                var person = await _context.DataPersons
                    .AsNoTracking()
                    .Include(i => i.Images)
                    .FirstOrDefaultAsync(p => p.PersonId == personId);

                if (person is null)
                    return null;

                return person.Images.Select(i => new DataImage
                {
                    ImageId = i.ImageId,
                    Url = S3Service.BaseFileUrl + i.ImageId
                }).ToList();
            },
            CacheTtl.ProfileImages);
    }

    public async Task<bool> UserExistsAsync(string personId)
    {
        // bool — value-type, поэтому GetOrSet возвращает default(bool)=false при miss
        // → используем явную развёртку.
        var key = CacheKeys.UserExists(personId);
        var cached = await _cache.GetAsync<bool?>(key);
        if (cached.HasValue)
            return cached.Value;

        bool exists = await _context.Persons.AnyAsync(u => u.PersonId == personId);

        // Кешируем только положительный результат, чтобы не блокировать создание новых аккаунтов.
        if (exists)
            await _cache.SetAsync<bool?>(key, true, CacheTtl.UserExists);

        return exists;
    }

    public async Task<int> GetNumImageInByIdAsync(string personId)
    {
        var num = await _context.Images.CountAsync(p => p.PersonId == personId);
        _logger.LogDebug("Кол-во изображений у пользователя: {p} || {c}", personId, num);
        return num;
    }

    public async Task<Images?> GetImageByIdAsync(string personId, string imageId)
    {
        return await _context.Images.FirstOrDefaultAsync(p => p.PersonId == personId && p.ImageId == imageId);
    }

    public async Task<List<Images>> GetAllImagesAsync(string personId)
    {
        return await _context.Images.Where(p => p.PersonId == personId).ToListAsync();
    }

    public void DeleteImage(Images image)
    {
        _context.Images.Remove(image);

        // Сразу инвалидируем кеши, связанные с фотографиями профиля.
        // Реальное удаление пройдёт в SaveChangesAsync, но кеш мы обнуляем заранее
        // чтобы любое чтение между этими шагами не вернуло устаревший список.
        _ = InvalidateImageCachesAsync(image.PersonId);
    }

    public async Task<string?> GetPrimaryImage(string personId)
    {
        var key = CacheKeys.ProfilePrimaryImage(personId);
        var cached = await _cache.GetAsync<string>(key);
        if (cached is not null)
            return cached;

        var image = await _context.Images
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.PersonId == personId && p.IsPrimary == true);

        if (image is null)
            return null;

        await _cache.SetAsync(key, image.ImageId, CacheTtl.ProfilePrimaryImage);
        return image.ImageId;
    }

    public async Task AddImageDataAsync(Images images)
    {
        await _context.Images.AddAsync(images);
        await InvalidateImageCachesAsync(images.PersonId);
    }

    public async Task ClearPrimaryImageAsync(string personId)
    {
        await _context.Images.Where(p => p.PersonId == personId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.IsPrimary, false));

        await InvalidateImageCachesAsync(personId);
    }

    public async Task SetPrimaryImageAsync(string personId, string imageId)
    {
        var image = await _context.Images.FirstOrDefaultAsync(p => p.PersonId == personId && p.ImageId == imageId);

        if (image is null)
            throw new FileNotFoundException("Изображение не найдено");

        image.IsPrimary = true;

        await InvalidateImageCachesAsync(personId);
    }

    public async Task SetFirstImageIsPrimaryAsync(string personId)
    {
        var primaryImageId = await _context.Images
            .Where(p => p.PersonId == personId)
            .OrderByDescending(p => p.Created)
            .Select(p => p.Id)
            .FirstOrDefaultAsync();

        if (primaryImageId != 0)
            await _context.Images
                .Where(p => p.PersonId == personId)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(p => p.IsPrimary, p => p.Id == primaryImageId));

        await InvalidateImageCachesAsync(personId);
    }

    public async Task<DataPersons?> CheckTagAsync(string tag)
    {
        // Кешируем только PersonId, занявший тег — это всё, что используют сервисы
        // (для сравнения с current personId). Полная сущность DataPersons тут не нужна
        // и могла бы тянуть нав. свойства / циклы при сериализации.
        var key = CacheKeys.ProfileTag(tag);
        var cachedPersonId = await _cache.GetAsync<string>(key);
        if (cachedPersonId is not null)
        {
            return await _context.DataPersons
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.PersonId == cachedPersonId);
        }

        var person = await _context.DataPersons
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Tag == tag);

        if (person is not null)
            await _cache.SetAsync(key, person.PersonId, CacheTtl.ProfileTag);

        return person;
    }

    public async Task UpdateProfileDataAsync(string personId, Profile profile)
    {
        // Узнаём старый тег, чтобы освободить под него кеш.
        string? oldTag = await _context.DataPersons
            .AsNoTracking()
            .Where(p => p.PersonId == personId)
            .Select(p => p.Tag)
            .FirstOrDefaultAsync();

        await _context.DataPersons
            .Where(p => p.PersonId == personId)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(p => p.Name, profile.Name)
                .SetProperty(p => p.Surname, profile.Surname)
                .SetProperty(p => p.Tag, '@' + profile.Tag)
                .SetProperty(p => p.Description, profile.Description)
            );

        var keys = new List<string>
        {
            CacheKeys.ProfileSummary(personId),
            CacheKeys.ProfileFull(personId)
        };

        if (!string.IsNullOrEmpty(oldTag))
            keys.Add(CacheKeys.ProfileTag(oldTag));
        if (!string.IsNullOrEmpty(profile.Tag))
            keys.Add(CacheKeys.ProfileTag('@' + profile.Tag));

        await _cache.RemoveAsync(keys);
    }

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
        _logger.LogDebug("Данные сохранены в БД");
    }

    /// <summary>
    /// Сбрасывает все кеши, связанные с изображениями и кратким/полным профилем
    /// конкретного пользователя — так как смена изображений меняет SummaryDataPerson.Image.
    /// </summary>
    private Task InvalidateImageCachesAsync(string personId) =>
        _cache.RemoveAsync(new[]
        {
            CacheKeys.ProfileImages(personId),
            CacheKeys.ProfilePrimaryImage(personId),
            CacheKeys.ProfileSummary(personId),
            CacheKeys.ProfileFull(personId)
        });
}
