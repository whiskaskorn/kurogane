using Kurogane.Accounts;
using Kurogane.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Kurogane.Comments;

/// <summary>Обсуждение. Читают все, пишут и отмечают вошедшие, удаляют автор и модератор.</summary>
[ApiController]
[Route("api")]
public class CommentsController(Db db, IConfiguration config) : ControllerBase
{
    const int PageSize = 20;
    const int InProfile = 10;

    /// <summary>
    /// Комментарии к аниме или к одной серии, новые сверху. Отдаёт частями: чтобы получить следующую,
    /// в before передают номер последнего полученного.
    /// </summary>
    [HttpGet("titles/{titleId}/comments")]
    public async Task<ActionResult<CommentPage>> Get(string titleId, int? episode, int? before)
    {
        if (!await db.Titles.AnyAsync(t => t.Id == titleId && t.Listed))
            return NotFound();

        var comments = db.Comments.Where(c => c.TitleId == titleId);
        if (episode != null)
            comments = comments.Where(c => c.Episode == episode);
        if (before != null)
            comments = comments.Where(c => c.Id < before);

        // Берём на один больше, чем покажем: так видно, есть ли что-то дальше
        var items = await Describe(comments.OrderByDescending(c => c.Id).Take(PageSize + 1)).ToListAsync();
        return new CommentPage([.. items.Take(PageSize)], items.Count > PageSize);
    }

    /// <summary>Последние комментарии того, кто вошёл: для его профиля.</summary>
    [HttpGet("me/comments"), Authorize]
    public Task<List<CommentDto>> GetMine()
    {
        var me = User.Id();
        return Describe(db.Comments.Where(c => c.AuthorId == me).OrderByDescending(c => c.Id).Take(InProfile))
            .ToListAsync();
    }

    [HttpPost("titles/{titleId}/comments"), Authorize, EnableRateLimiting("comments")]
    public async Task<ActionResult<CommentDto>> Add(string titleId, CommentForm form)
    {
        var title = await db.Titles.SingleOrDefaultAsync(t => t.Id == titleId && t.Listed);
        if (title is null)
            return NotFound();
        if (form.Episode > title.Episodes)
        {
            ModelState.AddModelError("episode", $"Всего серий: {title.Episodes}");
            return ValidationProblem();
        }

        var comment = new Comment
        {
            TitleId = titleId,
            AuthorId = User.Id(),
            Episode = form.Episode,
            Text = form.Text.Trim(),
            Spoiler = form.Spoiler,
            CreatedAt = DateTime.UtcNow,
        };
        db.Comments.Add(comment);
        await db.SaveChangesAsync();
        return Created((string?)null, await Describe(db.Comments.Where(c => c.Id == comment.Id)).SingleAsync());
    }

    [HttpDelete("comments/{id:int}"), Authorize]
    public async Task<IActionResult> Delete(int id)
    {
        var comment = await db.Comments.FindAsync(id);
        if (comment is null)
            return NotFound();
        if (comment.AuthorId != User.Id() && !IsModerator)
            return Forbid();

        // Отметки база удалит сама вслед за комментарием
        await db.Comments.Where(c => c.Id == id).ExecuteDeleteAsync();
        return NoContent();
    }

    /// <summary>Повторная отметка ничего не меняет, поэтому запрос можно спокойно повторять.</summary>
    [HttpPut("comments/{id:int}/like"), Authorize]
    public async Task<IActionResult> Like(int id)
    {
        var me = User.Id();
        await using var transaction = await db.Database.BeginTransactionAsync();
        if (!await db.Comments.AnyAsync(c => c.Id == id))
            return NotFound();
        if (!await db.Likes.AnyAsync(l => l.CommentId == id && l.UserId == me))
        {
            db.Likes.Add(new CommentLike { CommentId = id, UserId = me });
            await db.SaveChangesAsync();
        }
        await transaction.CommitAsync();
        return NoContent();
    }

    [HttpDelete("comments/{id:int}/like"), Authorize]
    public async Task<IActionResult> Unlike(int id)
    {
        var me = User.Id();
        if (!await db.Comments.AnyAsync(c => c.Id == id))
            return NotFound();
        await db.Likes.Where(l => l.CommentId == id && l.UserId == me).ExecuteDeleteAsync();
        return NoContent();
    }

    /// <summary>Модераторов перечисляют по именам в настройке Moderators.</summary>
    bool IsModerator =>
        config
            .GetSection("Moderators")
            .Get<string[]>()
            ?.Contains(User.Identity?.Name, StringComparer.OrdinalIgnoreCase) == true;

    // Превращает строки таблицы в то, что увидит именно этот читатель
    IQueryable<CommentDto> Describe(IQueryable<Comment> comments)
    {
        var reader = User.IdOrNull();
        var isModerator = IsModerator;
        return comments.Select(c => new CommentDto(
            c.Id,
            c.TitleId,
            c.Author!.UserName!,
            c.Author.Turn,
            c.Episode,
            c.CreatedAt,
            c.Spoiler,
            c.Text,
            c.Likes.Count,
            c.Likes.Any(l => l.UserId == reader),
            c.AuthorId == reader,
            c.AuthorId == reader || isModerator
        ));
    }
}
