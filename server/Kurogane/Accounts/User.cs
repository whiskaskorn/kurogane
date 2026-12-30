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
