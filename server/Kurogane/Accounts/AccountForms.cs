using System.ComponentModel.DataAnnotations;
using Kurogane.Data;
using Kurogane.Library;

namespace Kurogane.Accounts;

// Что присылает и получает сайт. Поля с неверными значениями до контроллера не доходят:
// [ApiController] сам отвечает 400 и перечисляет их в errors.

public record RegisterForm(
    [StringLength(24, MinimumLength = 2), RegularExpression(RegisterForm.NamePattern)] string Name,
    [StringLength(254), EmailAddress] string Email,
    [StringLength(200, MinimumLength = 8)] string Password
)
{
    /// <summary>Слова из букв любого языка, цифр и знаков «_», «-», «.» через один пробел.</summary>
    const string NamePattern = @"[\p{L}\p{M}\p{N}_.\-]+( [\p{L}\p{M}\p{N}_.\-]+)*";
}

public record LoginForm([StringLength(254)] string Email, [StringLength(200)] string Password);

public record SettingsForm([Range(0, int.MaxValue)] int Turn, string? Voice, bool AutoNext, bool AutoSkip);

public record PasswordForm(
    [StringLength(200)] string Current,
    [StringLength(200, MinimumLength = 8)] string Next
);

public record DeleteForm([StringLength(200)] string Password);

/// <summary>Профиль вошедшего зрителя и всё, что он смотрел: сайту хватает одного запроса, чтобы нарисовать страницу.</summary>
public record MeDto(
    string Name,
    int Turn,
    string? Voice,
    bool AutoNext,
    bool AutoSkip,
    List<LibraryEntryDto> Library
)
{
    public static async Task<MeDto> Load(User user, Db db) =>
        new(
            user.UserName!,
            user.Turn,
            user.VoiceId,
            user.AutoNext,
            user.AutoSkip,
            await LibraryEntryDto.Load(db, user.Id)
        );
}
