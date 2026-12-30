using System.Security.Claims;
using Microsoft.AspNetCore.Identity;

namespace Kurogane.Accounts;

/// <summary>
/// Зритель. Имя, почту и хеш пароля хранит базовый класс Identity, здесь только то, что нужно нашему сайту.
/// </summary>
public class User : IdentityUser<int>
{
    /// <summary>Какой по счёту герб выбран: герб рисуется по имени и этому числу.</summary>
    public int Turn { get; set; }

    /// <summary>Любимая озвучка. Пусто, если подходит любая на языке сайта.</summary>
    public string? VoiceId { get; set; }

    /// <summary>Включать ли следующую серию.</summary>
    public bool AutoNext { get; set; } = true;

    /// <summary>Пропускать ли заставки.</summary>
    public bool AutoSkip { get; set; }
}

public static class SignedInUser
{
    /// <summary>Номер того, кто прислал запрос. Лежит в cookie, в базу за ним ходить не нужно. У гостя пусто.</summary>
    public static int? IdOrNull(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    /// <summary>То же для методов, куда гостя не пускает [Authorize].</summary>
    public static int Id(this ClaimsPrincipal user) =>
        user.IdOrNull() ?? throw new InvalidOperationException("Метод доступен гостям: добавьте [Authorize].");
}
