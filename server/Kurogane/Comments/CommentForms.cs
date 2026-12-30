using System.ComponentModel.DataAnnotations;

namespace Kurogane.Comments;

// Что присылает и получает сайт

public record CommentForm([Range(1, int.MaxValue)] int Episode, [Required, StringLength(1000)] string Text, bool Spoiler);

/// <summary>Комментарий глазами того, кто его читает.</summary>
/// <param name="Name">Имя автора.</param>
/// <param name="Turn">Герб автора.</param>
/// <param name="Liked">Читатель поставил отметку.</param>
/// <param name="Mine">Читатель и есть автор.</param>
public record CommentDto(
    int Id,
    string Title,
    string Name,
    int Turn,
    int Episode,
    DateTime At,
    bool Spoiler,
    string Text,
    int Likes,
    bool Liked,
    bool Mine,
    bool CanDelete
);

/// <summary>Часть обсуждения. Если <paramref name="More"/>, дальше есть ещё.</summary>
public record CommentPage(List<CommentDto> Items, bool More);
