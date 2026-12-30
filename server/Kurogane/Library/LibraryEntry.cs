using Kurogane.Catalog;

namespace Kurogane.Library;

/// <summary>Полка, на которую зритель поставил аниме.</summary>
public enum WatchStatus
{
    Watching,
    Planned,
    Done,
    Dropped,
}

/// <summary>
/// Всё, что зритель сделал с одним аниме: полка, оценка, где остановился и какие серии досмотрел.
/// </summary>
public class LibraryEntry
{
    /// <summary>С этого места серия считается досмотренной: дальше титры.</summary>
    const double Credits = 0.9;

    public int UserId { get; set; }
    public required string TitleId { get; set; }
    public Title? Title { get; set; }

    public WatchStatus? Status { get; set; }

    /// <summary>Оценка от 1 до 10.</summary>
    public int? Rating { get; set; }

    /// <summary>Серия, на которой остановились. Пусто, если ещё не начинали.</summary>
    public int? Episode { get; set; }

    /// <summary>Сколько этой серии просмотрено: 0 начало, 1 конец.</summary>
    public double Position { get; set; }

    public DateTime? WatchedAt { get; set; }

    /// <summary>Номера досмотренных серий.</summary>
    public List<int> Watched { get; set; } = [];

    /// <summary>Зритель дошёл до этого места. Полка меняется сама: начал смотреть, досмотрел всё.</summary>
    public void Watch(int episode, double position, int episodesInTitle)
    {
        Episode = episode;
        Position = position;
        WatchedAt = DateTime.UtcNow;

        var finished = position > Credits;
        if (finished && !Watched.Contains(episode))
            Watched = [.. Watched.Append(episode).Order()];

        if (finished && Watched.Count == episodesInTitle)
            Status = WatchStatus.Done;
        else if (Status is null or WatchStatus.Planned)
            Status = WatchStatus.Watching;
    }

    /// <summary>
    /// Добавляет то, что зритель успел посмотреть до входа. Оценку и полку из профиля не трогает,
    /// место в серии берёт то, которое свежее.
    /// </summary>
    public void Merge(LibraryEntryDto guest, int episodesInTitle)
    {
        bool InTitle(int episode) => episode >= 1 && episode <= episodesInTitle;

        Rating ??= guest.Rating;
        if (Status is null or WatchStatus.Planned)
            Status = guest.Status ?? Status;

        var at = guest.At?.ToUniversalTime();
        if (guest.Episode is { } episode && InTitle(episode) && at > (WatchedAt ?? DateTime.MinValue))
        {
            Episode = episode;
            Position = guest.Position;
            WatchedAt = at < DateTime.UtcNow ? at : DateTime.UtcNow; // часы на устройстве могут спешить
        }

        var watched = Watched.Union(guest.Watched.Where(InTitle)).Order().ToList();
        if (watched.Count > Watched.Count && watched.Count == episodesInTitle)
            Status = WatchStatus.Done;
        Watched = watched;
    }
}
