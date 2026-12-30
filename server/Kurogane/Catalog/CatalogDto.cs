namespace Kurogane.Catalog;

/// <summary>
/// Каталог в том виде, в каком его знает сайт. Одна и та же форма у ответа API и у файла site/data/catalog.json,
/// поэтому страницы работают и с сервером, и без него.
/// </summary>
public record CatalogDto(string[] Featured, DubDto[] Dubs, TitleDto[] Titles, ReleaseDto[][] Schedule);

public record DubDto(string Id, string Lang, string Kind, Words Name);

public record TitleDto(
    string Id,
    int Mal,
    int Year,
    int Eps,
    string Studio,
    string Mood,
    string[] Dubs,
    Words Name,
    string Orig,
    Words About,
    int? Score,
    string? Color,
    string[] Genres,
    string Format,
    int? Min,
    string? Trailer
);

public record ReleaseDto(string Title, int Ep, string Dub);
