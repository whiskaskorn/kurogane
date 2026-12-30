using System.ComponentModel.DataAnnotations;
using Kurogane.Accounts;
using Kurogane.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kurogane.Library;

/// <summary>Список, оценки и прогресс того, кто вошёл. Прочитать их можно вместе с профилем: GET api/me.</summary>
[ApiController]
[Route("api/library/{titleId}")]
[Authorize]
public class LibraryController(Db db) : ControllerBase
{
    /// <summary>Плеер присылает сюда, до какого места дошёл зритель.</summary>
    [HttpPut("progress")]
    public Task<IActionResult> SaveProgress(string titleId, ProgressForm form) =>
        Change(
            titleId,
            entry =>
            {
                var episodes = entry.Title!.Episodes;
                if (form.Episode > episodes)
                    ModelState.AddModelError("episode", $"Всего серий: {episodes}");
                else
                    entry.Watch(form.Episode, form.Position, episodes);
            }
        );

    [HttpPut("status")]
    public Task<IActionResult> SetStatus(string titleId, StatusForm form) =>
        Change(titleId, entry => entry.Status = form.Status);

    [HttpPut("rating")]
    public Task<IActionResult> SetRating(string titleId, RatingForm form) =>
        Change(titleId, entry => entry.Rating = form.Rating);

    /// <summary>Переносит в профиль то, что зритель смотрел на этом устройстве до входа. Отвечает всей библиотекой.</summary>
    [HttpPost("/api/library/import")]
    public async Task<List<LibraryEntryDto>> Import([MaxLength(500)] List<LibraryEntryDto> guest)
    {
        var userId = User.Id();
        await using var transaction = await db.Database.BeginTransactionAsync();
        var titles = await db.Titles.Where(t => t.Listed).ToDictionaryAsync(t => t.Id);
        var library = await db.Library.Where(e => e.UserId == userId).ToDictionaryAsync(e => e.TitleId);

        foreach (var item in guest)
        {
            if (!titles.TryGetValue(item.Title, out var title))
                continue;
            if (!library.TryGetValue(title.Id, out var entry))
            {
                entry = library[title.Id] = new LibraryEntry { UserId = userId, TitleId = title.Id };
                db.Library.Add(entry);
            }
            entry.Merge(item, title.Episodes);
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await LibraryEntryDto.Load(db, userId);
    }

    /// <summary>
    /// Достаёт запись об аниме, меняет и сохраняет. Всё в одной транзакции: пока она открыта, другие ждут,
    /// и два запроса подряд не затрут друг друга.
    /// </summary>
    async Task<IActionResult> Change(string titleId, Action<LibraryEntry> change)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();

        var title = await db.Titles.SingleOrDefaultAsync(t => t.Id == titleId && t.Listed);
        if (title is null)
            return NotFound();

        var userId = User.Id();
        var entry = await db.Library.FindAsync(userId, titleId);
        if (entry is null)
        {
            entry = new LibraryEntry { UserId = userId, TitleId = titleId, Title = title };
            db.Library.Add(entry);
        }

        change(entry);
        if (!ModelState.IsValid)
            return ValidationProblem();

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }
}
