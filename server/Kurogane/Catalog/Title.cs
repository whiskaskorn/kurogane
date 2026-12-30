namespace Kurogane.Catalog;

/// <summary>Надпись на трёх языках сайта.</summary>
public record Words(string Uk, string Ru, string En);

/// <summary>Аниме в каталоге.</summary>
public class Title
{
    /// <summary>Короткое имя из адреса страницы, например <c>berserk</c>.</summary>
    public required string Id { get; set; }

    /// <summary>Есть ли тайтл в файле каталога. Убранные из файла прячем, но не удаляем: на них ссылаются комментарии.</summary>
    public bool Listed { get; set; }

    /// <summary>Порядок в каталоге.</summary>
    public int Position { get; set; }

    /// <summary>Место на главной, если тайтл там показан.</summary>
    public int? FeaturedPosition { get; set; }

    public int MalId { get; set; }
    public int Year { get; set; }
    public int Episodes { get; set; }
    public string Studio { get; set; } = "";
    public string Mood { get; set; } = "";
    public required Words Name { get; set; }
    public string OriginalName { get; set; } = "";
    public required Words About { get; set; }

    /// <summary>Средняя оценка AniList из 100.</summary>
    public int? Score { get; set; }

    /// <summary>Главный цвет обложки.</summary>
    public string? Color { get; set; }

    public List<string> Genres { get; set; } = [];
    public string Format { get; set; } = "";
    public int? EpisodeMinutes { get; set; }

    /// <summary>Номер ролика на YouTube.</summary>
    public string? Trailer { get; set; }

    public List<Dub> Dubs { get; set; } = [];
}

/// <summary>Озвучка или субтитры.</summary>
public class Dub
{
    public required string Id { get; set; }
    public int Position { get; set; }
    public string Lang { get; set; } = "";
    public string Kind { get; set; } = "";
    public required Words Name { get; set; }
}

/// <summary>Строка расписания: в какой день недели выходит серия в этой озвучке.</summary>
public class Release
{
    public int Id { get; set; }

    /// <summary>День недели, 0 означает понедельник.</summary>
    public int Day { get; set; }

    public required string TitleId { get; set; }
    public Title? Title { get; set; }
    public required string DubId { get; set; }
    public Dub? Dub { get; set; }
    public int Episode { get; set; }
}
