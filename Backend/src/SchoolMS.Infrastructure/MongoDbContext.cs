using Microsoft.Extensions.Configuration;
using MongoDB.Driver;

namespace SchoolMS.Infrastructure;

public class MongoDbContext
{
    public IMongoDatabase Database { get; }

    public MongoDbContext(IConfiguration configuration)
    {
        var connectionString =
            configuration["MongoDb:ConnectionString"];

        var databaseName =
            configuration["MongoDb:DatabaseName"];

        if (string.IsNullOrWhiteSpace(connectionString) ||
            string.IsNullOrWhiteSpace(databaseName))
        {
            throw new InvalidOperationException(
                "MongoDB configuration is missing.");
        }

        var client = new MongoClient(connectionString);

        Database = client.GetDatabase(databaseName);
    }
}