using Kurogane.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Kurogane.Accounts;

/// <summary>Профиль того, кто сейчас вошёл.</summary>
[ApiController]
[Route("api/me")]
[Authorize]
public class MeController(UserManager<User> users, SignInManager<User> signIn, Db db) : ControllerBase
{
    /// <summary>Гостю отвечает 204: не войти на сайт не ошибка.</summary>
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<MeDto>> Get() =>
        await users.GetUserAsync(User) is { } user ? await MeDto.Load(user, db) : NoContent();

    [HttpPut]
    public async Task<IActionResult> Update(SettingsForm form)
    {
        if (form.Voice != null && !await db.Dubs.AnyAsync(d => d.Id == form.Voice))
            return Wrong("voice", "Такой озвучки нет");

        var user = await CurrentUser();
        user.Turn = form.Turn;
        user.VoiceId = form.Voice;
        user.AutoNext = form.AutoNext;
        user.AutoSkip = form.AutoSkip;
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Меняет пароль. Остальные устройства после этого выходят из профиля.</summary>
    [HttpPut("password"), EnableRateLimiting("auth")]
    public async Task<IActionResult> ChangePassword(PasswordForm form)
    {
        var user = await CurrentUser();
        var result = await users.ChangePasswordAsync(user, form.Current, form.Next);
        if (!result.Succeeded)
            return Wrong("current", "Пароль не подошёл");

        await signIn.RefreshSignInAsync(user); // это устройство остаётся в профиле
        return NoContent();
    }

    /// <summary>Удаляет профиль. Библиотеку, комментарии и отметки база удаляет вслед за ним.</summary>
    [HttpPost("delete"), EnableRateLimiting("auth")]
    public async Task<IActionResult> Delete(DeleteForm form)
    {
        var user = await CurrentUser();
        if (!await users.CheckPasswordAsync(user, form.Password))
            return Wrong("password", "Пароль не подошёл");

        await users.DeleteAsync(user);
        await signIn.SignOutAsync();
        return NoContent();
    }

    async Task<User> CurrentUser() => (await users.GetUserAsync(User))!;

    ActionResult Wrong(string field, string reason)
    {
        ModelState.AddModelError(field, reason);
        return ValidationProblem();
    }
}
