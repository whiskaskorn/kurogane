using Kurogane.Accounts;

namespace Kurogane.Comments;

/// <summary>Комментарий к серии.</summary>
public class Comment
{
    public int Id { get; set; }
    public required string TitleId { get; set; }
    public int AuthorId { get; set; }
    public User? Author { get; set; }
    public int Episode { get; set; }
    public required string Text { get; set; }

    /// <summary>Автор предупредил о спойлере: сайт спрячет текст, пока его не попросят показать.</summary>
    public bool Spoiler { get; set; }

    public DateTime CreatedAt { get; set; }
    public List<CommentLike> Likes { get; set; } = [];
}

/// <summary>Отметка «нравится». Пара чисел в ключе не даёт одному зрителю отметить комментарий дважды.</summary>
public class CommentLike
{
    public int CommentId { get; set; }
    public int UserId { get; set; }
}
