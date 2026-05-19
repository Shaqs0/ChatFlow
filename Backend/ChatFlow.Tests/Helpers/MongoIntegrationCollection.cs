namespace ChatFlow.Tests.Helpers;

/// <summary>
/// Общий Mongo2Go для repository-тестов; без параллельного запуска (стабильность read-after-write).
/// </summary>
[CollectionDefinition("MongoIntegration", DisableParallelization = true)]
public class MongoIntegrationCollection : ICollectionFixture<MongoRepositoryFixture>;
