using Kurogane.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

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
            "Классы изменились, а миграции нет. В папке server: dotnet ef migrations add Название --project Kurogane -o Data/Migrations"
        );
    }
}
