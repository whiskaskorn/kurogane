using Kurogane.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kurogane.Catalog;

[ApiController]
[Route("api/catalog")]
public class CatalogController(Db db) : ControllerBase
{
    /// <summary>Весь каталог одним ответом: тайтлы, озвучки и расписание недели.</summary>
    [HttpGet]
    public async Task<CatalogDto> Get()
    {
        var titles = await db.Titles.AsNoTracking().Where(t => t.Listed).OrderBy(t => t.Position).Include(t => t.Dubs).ToListAsync();
        var dubs = await db.Dubs.AsNoTracking().OrderBy(d => d.Position).ToListAsync();
        var releases = await db.Releases.AsNoTracking().OrderBy(r => r.Id).ToListAsync();

        return new CatalogDto(
            [.. titles.Where(t => t.FeaturedPosition != null).OrderBy(t => t.FeaturedPosition).Select(t => t.Id)],
            [.. dubs.Select(d => new DubDto(d.Id, d.Lang, d.Kind, d.Name))],
            [.. titles.Select(ToDto)],
            [.. Enumerable.Range(0, 7).Select(day => releases.Where(r => r.Day == day).Select(ToDto).ToArray())]
        );
    }

    static ReleaseDto ToDto(Release r) => new(r.TitleId, r.Episode, r.DubId);

    static TitleDto ToDto(Title t) =>
        new(
            t.Id,
            t.MalId,
            t.Year,
            t.Episodes,
            t.Studio,
            t.Mood,
            [.. t.Dubs.OrderBy(d => d.Position).Select(d => d.Id)],
            t.Name,
            t.OriginalName,
            t.About,
            t.Score,
            t.Color,
            [.. t.Genres],
            t.Format,
            t.EpisodeMinutes,
            t.Trailer
        );
}
