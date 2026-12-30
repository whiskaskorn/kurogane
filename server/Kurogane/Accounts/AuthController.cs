using Kurogane.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Kurogane.Accounts;

/// <summary>Регистрация, вход и выход. Вошедшего браузер помнит по зашифрованному cookie.</summary>
[ApiController]
[Route("api/auth")]
public class AuthController(UserManager<User> users, SignInManager<User> signIn, Db db) : ControllerBase
{
    /// <summary>Создаёт профиль и сразу входит в него.</summary>
    [HttpPost("register"), EnableRateLimiting("auth")]
    public async Task<ActionResult<MeDto>> Register(RegisterForm form)
    {
        var user = new User { UserName = form.Name, Email = form.Email };

        // Пока открыта одна транзакция, другие ждут. Без неё два одновременных запроса с одной почтой
        // оба увидели бы, что она свободна.
        await using var transaction = await db.Database.BeginTransactionAsync();
        var result = await users.CreateAsync(user, form.Password);
        await transaction.CommitAsync();

        if (!result.Succeeded)
        {
            foreach (var error in result.Errors)
                AddError(error);
            return ValidationProblem();
        }
        await signIn.SignInAsync(user, isPersistent: true);
        return await MeDto.Load(user, db);
    }

    /// <summary>Вход по почте и паролю. Не говорит, что именно не подошло.</summary>
    [HttpPost("login"), EnableRateLimiting("auth")]
    public async Task<ActionResult<MeDto>> Login(LoginForm form)
    {
        var user = await users.FindByEmailAsync(form.Email);
        if (user is null)
            return Unauthorized();

        var result = await signIn.PasswordSignInAsync(user, form.Password, isPersistent: true, lockoutOnFailure: true);
        if (result.IsLockedOut)
            return StatusCode(StatusCodes.Status429TooManyRequests);
        return result.Succeeded ? await MeDto.Load(user, db) : Unauthorized();
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }

    // Переводит ошибку Identity в пару «поле, причина», по которой сайт покажет текст на языке зрителя
    void AddError(IdentityError error)
    {
        var (field, reason) = error.Code switch
        {
            nameof(IdentityErrorDescriber.DuplicateUserName) => ("name", "taken"),
            nameof(IdentityErrorDescriber.DuplicateEmail) => ("email", "taken"),
            _ => ("password", error.Description),
        };
        ModelState.AddModelError(field, reason);
    }
}
