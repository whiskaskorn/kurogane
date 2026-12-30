using Kurogane.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kurogane.Accounts;

/// <summary>Профиль того, кто сейчас вошёл.</summary>
[ApiController]
[Route("api/me")]
[Authorize]
public class MeController(UserManager<User> users, Db db) : ControllerBase
{
    /// <summary>Гостю отвечает 204: не войти на сайт не ошибка.</summary>
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<MeDto>> Get() =>
        await users.GetUserAsync(User) is { } user ? await MeDto.Load(user, db) : NoContent();

    [HttpPut]
    public async Task<IActionResult> Update(SettingsForm form)
    {
        if (form.Voice != null && !await db.Dubs.AnyAsync(d => d.Id == form.Voice))
        {
            ModelState.AddModelError("voice", "Такой озвучки нет");
            return ValidationProblem();
        }
        var user = (await users.GetUserAsync(User))!;
        user.Turn = form.Turn;
        user.VoiceId = form.Voice;
        user.AutoNext = form.AutoNext;
        user.AutoSkip = form.AutoSkip;
        await db.SaveChangesAsync();
        return NoContent();
    }
}
