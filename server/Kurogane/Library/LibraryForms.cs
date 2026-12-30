using System.ComponentModel.DataAnnotations;
using Kurogane.Data;
using Microsoft.EntityFrameworkCore;

namespace Kurogane.Library;

// Что присылает и получает сайт

public record ProgressForm([Range(1, int.MaxValue)] int Episode, [Range(0d, 1d)] double Position);

/// <summary>Пустой статус убирает аниме из списка.</summary>
public record StatusForm(WatchStatus? Status);

/// <summary>Пустая оценка убирает прежнюю.</summary>
public record RatingForm([Range(1, 10)] int? Rating);

public record LibraryEntryDto(
    string Title,
    WatchStatus? Status,
    [Range(1, 10)] int? Rating,
    int? Episode,
    [Range(0d, 1d)] double Position,
    DateTime? At,
    List<int> Watched
)
{
    /// <summary>Всё, что есть в профиле у этого зрителя.</summary>
    public static Task<List<LibraryEntryDto>> Load(Db db, int userId) =>
        db
            .Library.Where(e => e.UserId == userId)
            .Select(e => new LibraryEntryDto(
                e.TitleId,
                e.Status,
                e.Rating,
                e.Episode,
                e.Position,
                e.WatchedAt,
                e.Watched
            ))
            .ToListAsync();
}
