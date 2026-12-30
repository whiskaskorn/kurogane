using Kurogane.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace Kurogane.Tests;

public class DatabaseTests(Site site) : IClassFixture<Site>
{
    [Fact]
    public async Task Database_is_built_by_migrations_and_none_is_forgotten()
    {
        await using var scope = site.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<Db>();

        Assert.NotEmpty(await db.Database.GetAppliedMigrationsAsync());
        Assert.False(
            db.Database.HasPendingModelChanges(),
"Классы изменились, а миграции нет. Команды для обеих баз записаны в README"
        );
    }

    [Theory]
    [InlineData(
        "postgresql://neo:p%40ss@db.example.com/anime?sslmode=require&channel_binding=require",
        "Host=db.example.com;Database=anime;Username=neo;Password=p@ss;SSL Mode=Require"
    )]
    [InlineData("postgres://neo:1@localhost:5433/anime", "Host=localhost;Port=5433;Database=anime;Username=neo;Password=1")]
    [InlineData("Host=localhost;Database=anime", "Host=localhost;Database=anime")]
    public void Postgres_address_is_understood_the_way_hostings_write_it(string address, string expected)
    {
        var options = new DbContextOptionsBuilder<PostgresDb>();
        options.UsePostgres(address);
        using var db = new PostgresDb(options.Options);

        var actual = new NpgsqlConnectionStringBuilder(db.Database.GetConnectionString());

        foreach (var (key, value) in new NpgsqlConnectionStringBuilder(expected))
            Assert.Equal(value, actual[key]);
    }
}
