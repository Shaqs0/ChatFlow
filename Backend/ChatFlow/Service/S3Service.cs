using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using ChatFlow.Enums;
using ChatFlow.Models.DB.Other;
using ChatFlow.Models.Requests;
using ChatFlow.Service.Interfaces;
using System.Buffers.Binary;
using System.Security.Cryptography;

namespace ChatFlow.Service;

public class S3Service: IS3Service
{
    private readonly AmazonS3Client _s3Client;
    private readonly byte[] _mediaMasterKey;
    private const string BucketName = "chatflow-avatar";
    public const string BaseFileUrl = "https://storage.yandexcloud.net/chatflow-avatar/";
    private const int NonceSize = 12;
    private const int TagSize = 16;
    private const int LengthPrefixSize = 4;

    public S3Service(IConfiguration configuration)
    {
        var accessKey = configuration["S3:ACCESS_KEY"];
        var secretKey = configuration["S3:SECRET_KEY"];
        
        var endpoint = new Uri("https://storage.yandexcloud.net"); 
        
        var credentials = new BasicAWSCredentials(accessKey, secretKey);
        var config = new AmazonS3Config
        {
            ServiceURL = endpoint.ToString(),
            ForcePathStyle = true
        };

        _s3Client = new AmazonS3Client(credentials, config);
        _mediaMasterKey = ResolveMediaMasterKey(configuration);
    }
    
    public async Task<byte[]> GetFileAsync(string key)
    {
        try
        {
            var request = new GetObjectRequest
            {
                BucketName = BucketName,
                Key = key
            };

            using var response = await _s3Client.GetObjectAsync(request);

            await using var memoryStream = new MemoryStream();
            await response.ResponseStream.CopyToAsync(memoryStream);

            return memoryStream.ToArray();
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            throw new FileNotFoundException("Файл не найден", ex);
        }
    }
    
    public async Task DeleteFileAsync(string key)
    {
        var deleteRequest = new DeleteObjectRequest
        {
            BucketName = BucketName,
            Key = key
        };

        var response = await _s3Client.DeleteObjectAsync(deleteRequest);
        
        if (response.HttpStatusCode != System.Net.HttpStatusCode.NoContent)
            throw new FileLoadException("Ошибка при удалении файла");
    }
    
    public async Task<string> UploadFileAsync(IFormFile file)
    {
        string key = Guid.NewGuid().ToString();

        await using var stream = file.OpenReadStream();
        var putRequest = new PutObjectRequest
        {
            BucketName = BucketName,
            Key = key,
            InputStream = stream
        };

        var response = await _s3Client.PutObjectAsync(putRequest);
            
        if (response.HttpStatusCode == System.Net.HttpStatusCode.OK)
            return key;

        throw new FileLoadException("Произошла ошибка при загрузке изображения");
    }

    public async Task<MessageAttachment> UploadMediaAsync(
        Stream input,
        MediaUploadOptions options,
        CancellationToken cancellationToken)
    {
        var tempPath = Path.GetTempFileName();
        try
        {
            long storedLength;
            string? noncePrefix = null;

            if (options.Encryption == MediaEncryptionType.ServerAesGcmChunked)
            {
                noncePrefix = Convert.ToBase64String(RandomNumberGenerator.GetBytes(8));
                await EncryptToFileAsync(input, tempPath, options, Convert.FromBase64String(noncePrefix), cancellationToken);
                storedLength = new FileInfo(tempPath).Length;
            }
            else
            {
                await using var tempWrite = File.Create(tempPath);
                await input.CopyToAsync(tempWrite, cancellationToken);
                storedLength = tempWrite.Length;
            }

            await using var uploadStream = File.OpenRead(tempPath);
            var putRequest = new PutObjectRequest
            {
                BucketName = BucketName,
                Key = options.StorageKey,
                InputStream = uploadStream,
                ContentType = options.ContentType
            };

            var response = await _s3Client.PutObjectAsync(putRequest, cancellationToken);
            if (response.HttpStatusCode != System.Net.HttpStatusCode.OK)
                throw new FileLoadException("Произошла ошибка при загрузке медиафайла");

            return new MessageAttachment
            {
                AttachmentId = options.AttachmentId,
                StorageKey = options.StorageKey,
                OriginalFileName = options.OriginalFileName,
                ContentType = options.ContentType,
                MediaKind = options.MediaKind,
                SizeBytes = options.SizeBytes,
                EncryptedSizeBytes = storedLength,
                Encryption = options.Encryption,
                ChunkSizeBytes = options.ChunkSizeBytes,
                NoncePrefix = noncePrefix,
                CreatedAt = DateTime.UtcNow
            };
        }
        finally
        {
            TryDeleteTempFile(tempPath);
        }
    }

    public async Task<Stream> OpenMediaStreamAsync(MessageAttachment attachment, CancellationToken cancellationToken)
    {
        var request = new GetObjectRequest
        {
            BucketName = BucketName,
            Key = attachment.StorageKey
        };

        using var response = await _s3Client.GetObjectAsync(request, cancellationToken);
        var tempPath = Path.GetTempFileName();

        try
        {
            if (attachment.Encryption == MediaEncryptionType.ServerAesGcmChunked)
            {
                await DecryptToFileAsync(response.ResponseStream, tempPath, attachment, cancellationToken);
            }
            else
            {
                await using var tempWrite = File.Create(tempPath);
                await response.ResponseStream.CopyToAsync(tempWrite, cancellationToken);
            }

            return new FileStream(
                tempPath,
                FileMode.Open,
                FileAccess.Read,
                FileShare.Read,
                bufferSize: 1024 * 128,
                FileOptions.Asynchronous | FileOptions.DeleteOnClose);
        }
        catch
        {
            TryDeleteTempFile(tempPath);
            throw;
        }
    }

    public Task DeleteMediaAsync(string storageKey)
    {
        return DeleteFileAsync(storageKey);
    }

    private async Task EncryptToFileAsync(
        Stream input,
        string outputPath,
        MediaUploadOptions options,
        byte[] noncePrefix,
        CancellationToken cancellationToken)
    {
        var key = DeriveFileKey(options.ChatId, options.MessageId, options.AttachmentId);
        using var aes = new AesGcm(key, TagSize);
        await using var output = File.Create(outputPath);

        var buffer = new byte[options.ChunkSizeBytes];
        var lengthBytes = new byte[LengthPrefixSize];
        var chunkIndex = 0;
        int read;
        while ((read = await input.ReadAsync(buffer.AsMemory(0, buffer.Length), cancellationToken)) > 0)
        {
            var nonce = BuildNonce(noncePrefix, chunkIndex++);
            var plaintext = buffer.AsSpan(0, read);
            var ciphertext = new byte[read];
            var tag = new byte[TagSize];

            aes.Encrypt(nonce, plaintext, ciphertext, tag);

            BinaryPrimitives.WriteInt32LittleEndian(lengthBytes, read);
            await output.WriteAsync(lengthBytes, cancellationToken);
            await output.WriteAsync(nonce, cancellationToken);
            await output.WriteAsync(tag, cancellationToken);
            await output.WriteAsync(ciphertext, cancellationToken);
        }
    }

    private async Task DecryptToFileAsync(
        Stream input,
        string outputPath,
        MessageAttachment attachment,
        CancellationToken cancellationToken)
    {
        var key = DeriveFileKeyFromAttachment(attachment);
        using var aes = new AesGcm(key, TagSize);
        await using var output = File.Create(outputPath);

        var lengthBytes = new byte[LengthPrefixSize];
        while (await ReadExactOrEndAsync(input, lengthBytes, cancellationToken))
        {
            var plaintextLength = BinaryPrimitives.ReadInt32LittleEndian(lengthBytes);
            var nonce = new byte[NonceSize];
            var tag = new byte[TagSize];
            var ciphertext = new byte[plaintextLength];
            var plaintext = new byte[plaintextLength];

            await ReadExactAsync(input, nonce, cancellationToken);
            await ReadExactAsync(input, tag, cancellationToken);
            await ReadExactAsync(input, ciphertext, cancellationToken);

            aes.Decrypt(nonce, ciphertext, tag, plaintext);
            await output.WriteAsync(plaintext, cancellationToken);
        }
    }

    private byte[] DeriveFileKey(string chatId, string messageId, string attachmentId)
    {
        var payload = System.Text.Encoding.UTF8.GetBytes($"{chatId}:{messageId}:{attachmentId}");
        return HMACSHA256.HashData(_mediaMasterKey, payload);
    }

    private byte[] DeriveFileKeyFromAttachment(MessageAttachment attachment)
    {
        var storageParts = attachment.StorageKey.Split('/', StringSplitOptions.RemoveEmptyEntries);
        var chatId = storageParts.Length > 1 ? storageParts[1] : string.Empty;
        var messageId = storageParts.Length > 2 ? storageParts[2] : string.Empty;
        return DeriveFileKey(chatId, messageId, attachment.AttachmentId);
    }

    private static byte[] BuildNonce(byte[] noncePrefix, int chunkIndex)
    {
        var nonce = new byte[NonceSize];
        noncePrefix.CopyTo(nonce, 0);
        BinaryPrimitives.WriteInt32LittleEndian(nonce.AsSpan(8, 4), chunkIndex);
        return nonce;
    }

    private static async Task<bool> ReadExactOrEndAsync(Stream stream, byte[] buffer, CancellationToken cancellationToken)
    {
        var read = 0;
        while (read < buffer.Length)
        {
            var current = await stream.ReadAsync(buffer.AsMemory(read, buffer.Length - read), cancellationToken);
            if (current == 0)
            {
                // Чистый EOF до начала следующего чанка — нормальное завершение файла.
                if (read == 0)
                    return false;
                throw new EndOfStreamException("Медиафайл поврежден");
            }

            read += current;
        }

        return true;
    }

    private static async Task ReadExactAsync(Stream stream, byte[] buffer, CancellationToken cancellationToken)
    {
        var read = 0;
        while (read < buffer.Length)
        {
            var current = await stream.ReadAsync(buffer.AsMemory(read, buffer.Length - read), cancellationToken);
            if (current == 0)
                throw new EndOfStreamException("Медиафайл поврежден");
            read += current;
        }
    }

    private static byte[] ResolveMediaMasterKey(IConfiguration configuration)
    {
        var configured = configuration["MediaEncryption:Key"]
                         ?? configuration["MessageEncryption:Key"]
                         ?? configuration["Encryption"];

        if (string.IsNullOrWhiteSpace(configured))
            throw new InvalidOperationException("Media encryption key is missing.");

        try
        {
            var bytes = Convert.FromBase64String(configured);
            if (bytes.Length >= 32)
                return bytes[..32];
        }
        catch (FormatException)
        {
            // Falls back to hashing plain configuration values used by older services.
        }

        return SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(configured));
    }

    private static void TryDeleteTempFile(string path)
    {
        try
        {
            if (File.Exists(path))
                File.Delete(path);
        }
        catch
        {
            // Best-effort cleanup for temp files.
        }
    }
}