namespace Kurogane.Tests;

public class CatalogTests(Site site) : IClassFixture<Site>
{
    static string CatalogFile => Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../site/data/catalog.json"));

    [Fact]
    public async Task Returns_the_same_catalog_as_the_file_the_static_site_uses()
    {
        var expected = JsonNode.Parse(await File.ReadAllTextAsync(CatalogFile));

        var actual = await site.Guest().GetJson("/api/catalog");

        Assert.Equal(expected!.ToJsonString(), actual.ToJsonString());
    }

    [Fact]
    public async Task Restart_applies_catalog_changes_without_duplicating_titles()
    {
        var file = Path.GetTempFileName();
        var catalog = JsonNode.Parse(await File.ReadAllTextAsync(CatalogFile))!;
        await File.WriteAllTextAsync(file, catalog.ToJsonString());

        await using var before = new Site { Settings = { ["Catalog:File"] = file } };
        var titles = (await before.Guest().GetJson("/api/catalog"))["titles"]!.AsArray().Count;

        catalog["titles"]![0]!["eps"] = 99;
        catalog["titles"]![0]!["dubs"] = new JsonArray("orig");
        catalog["schedule"]![0]![0]!["ep"] = 21;
        await File.WriteAllTextAsync(file, catalog.ToJsonString());

        await using var after = new Site { Database = before.Database, Settings = { ["Catalog:File"] = file } };
        var updated = await after.Guest().GetJson("/api/catalog");

        Assert.Equal(titles, updated["titles"]!.AsArray().Count);
        Assert.Equal(99, (int)updated["titles"]![0]!["eps"]!);
        Assert.Equal("[\"orig\"]", updated["titles"]![0]!["dubs"]!.ToJsonString());
        Assert.Equal(catalog["schedule"]!.ToJsonString(), updated["schedule"]!.ToJsonString());
    }

    [Fact]
    public async Task Title_removed_from_the_file_disappears_from_the_catalog()
    {
        var file = Path.GetTempFileName();
        var catalog = JsonNode.Parse(await File.ReadAllTextAsync(CatalogFile))!;
        await File.WriteAllTextAsync(file, catalog.ToJsonString());
        await using var before = new Site { Settings = { ["Catalog:File"] = file } };
        await before.Guest().GetJson("/api/catalog");

        var removed = (string)catalog["titles"]![23]!["id"]!;
        catalog["titles"]!.AsArray().RemoveAt(23);
        catalog["schedule"] = new JsonArray([.. Enumerable.Range(0, 7).Select(_ => new JsonArray())]);
        await File.WriteAllTextAsync(file, catalog.ToJsonString());

        await using var after = new Site { Database = before.Database, Settings = { ["Catalog:File"] = file } };
        var titles = (await after.Guest().GetJson("/api/catalog"))["titles"]!.AsArray();

        Assert.DoesNotContain(removed, titles.Select(t => (string)t!["id"]!));
    }
}
