using System.Text.Json;
using Kurogane.Data;
using Microsoft.EntityFrameworkCore;

namespace Kurogane.Catalog;

/// <summary>Переносит каталог из файла в базу при каждом запуске. Чтобы добавить аниме, достаточно дописать файл.</summary>
public class CatalogSeeder(Db db, IConfiguration config, IWebHostEnvironment environment)
{
    public async Task Run()
    {
        var file = config["Catalog:File"] ?? Path.Combine(environment.WebRootPath, "data/catalog.json");
        await using var stream = File.OpenRead(file);
        var catalog =
            await JsonSerializer.DeserializeAsync<CatalogDto>(stream, JsonSerializerOptions.Web)
            ?? throw new InvalidOperationException($"Каталог пуст: {file}");

        await using var transaction = await db.Database.BeginTransactionAsync();
        var dubs = await SaveDubs(catalog.Dubs);
        await SaveTitles(catalog, dubs);
        await db.SaveChangesAsync();
        await ReplaceSchedule(catalog.Schedule);
        await transaction.CommitAsync();
    }

    async Task<Dictionary<string, Dub>> SaveDubs(DubDto[] items)
    {
        var dubs = await db.Dubs.ToDictionaryAsync(d => d.Id);
        foreach (var (position, item) in items.Index())
        {
            if (!dubs.TryGetValue(item.Id, out var dub))
            {
                dub = dubs[item.Id] = new Dub { Id = item.Id, Name = item.Name };
                db.Dubs.Add(dub);
            }
            dub.Position = position;
            dub.Lang = item.Lang;
            dub.Kind = item.Kind;
            dub.Name = item.Name;
        }
        return dubs;
    }

    async Task SaveTitles(CatalogDto catalog, Dictionary<string, Dub> dubs)
    {
        var titles = await db.Titles.Include(t => t.Dubs).ToDictionaryAsync(t => t.Id);
        foreach (var title in titles.Values)
            title.Listed = false;

        foreach (var (position, item) in catalog.Titles.Index())
        {
            if (!titles.TryGetValue(item.Id, out var title))
            {
                title = new Title { Id = item.Id, Name = item.Name, About = item.About };
                db.Titles.Add(title);
            }
            var featured = Array.IndexOf(catalog.Featured, item.Id);
            title.Listed = true;
            title.Position = position;
            title.FeaturedPosition = featured < 0 ? null : featured;
            title.MalId = item.Mal;
            title.Year = item.Year;
            title.Episodes = item.Eps;
            title.Studio = item.Studio;
            title.Mood = item.Mood;
            title.Name = item.Name;
            title.OriginalName = item.Orig;
            title.About = item.About;
            title.Score = item.Score;
            title.Color = item.Color;
            title.Genres = [.. item.Genres];
            title.Format = item.Format;
            title.EpisodeMinutes = item.Min;
            title.Trailer = item.Trailer;
            title.Dubs = [.. item.Dubs.Select(id => dubs[id])];
        }
    }

    async Task ReplaceSchedule(ReleaseDto[][] days)
    {
        await db.Releases.ExecuteDeleteAsync();
        foreach (var (day, releases) in days.Index())
        {
            foreach (var item in releases)
                db.Releases.Add(new Release { Day = day, TitleId = item.Title, DubId = item.Dub, Episode = item.Ep });
        }
        await db.SaveChangesAsync();
    }
}
