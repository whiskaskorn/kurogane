using Kurogane.Data;
using Microsoft.Extensions.DependencyInjection;

namespace Kurogane.Tests;

public class AccountTests(Site site) : IClassFixture<Site>
{
    static Task<HttpResponseMessage> Register(HttpClient client, string name, string email, string password = Site.Password) =>
        client.PostAsJsonAsync("/api/auth/register", new { name, email, password });

    static Task<HttpResponseMessage> Login(HttpClient client, string email, string password = Site.Password) =>
        client.PostAsJsonAsync("/api/auth/login", new { email, password });

    static async Task<string> Name(HttpClient client) => (string)(await client.GetJson("/api/me"))["name"]!;

    [Fact]
    public async Task Guest_has_no_profile()
    {
        var response = await site.Guest().GetAsync("/api/me");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task Registration_signs_the_viewer_in()
    {
        var client = site.Guest();

        var response = await Register(client, "Гатс", "guts@example.com");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Гатс", (string)(await response.Json())["name"]!);
        Assert.Equal("Гатс", await Name(client));
    }

    [Fact]
    public async Task Password_opens_the_profile_on_another_device()
    {
        await site.SignedUp("Rickert");
        var phone = site.Guest();

        var response = await Login(phone, "RICKERT@example.com");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Rickert", (string)(await response.Json())["name"]!);
        Assert.Equal("Rickert", await Name(phone));
    }

    [Fact]
    public async Task Wrong_password_and_unknown_email_get_the_same_answer()
    {
        await site.SignedUp("Pippin");
        var client = site.Guest();

        var wrongPassword = await Login(client, "pippin@example.com", "не тот пароль");
        var unknownEmail = await Login(client, "nobody@example.com");

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync("/api/me")).StatusCode);
    }

    [Fact]
    public async Task Sign_out_closes_the_profile()
    {
        var client = await site.SignedUp("Judeau");

        var response = await client.PostAsync("/api/auth/logout", null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync("/api/me")).StatusCode);
    }

    [Theory]
    [InlineData("name", "Г", "a@example.com", Site.Password)]
    [InlineData("name", "Имя длиной в двадцать пять", "a@example.com", Site.Password)]
    [InlineData("name", " Гатс", "a@example.com", Site.Password)]
    [InlineData("name", "Черный  мечник", "a@example.com", Site.Password)]
    [InlineData("name", "Гатс<b>", "a@example.com", Site.Password)]
    [InlineData("name", "Га\u200Bтс", "a@example.com", Site.Password)]
    [InlineData("email", "Мечник", "не почта", Site.Password)]
    [InlineData("password", "Мечник", "a@example.com", "7 знако")]
    public async Task Answer_names_the_field_that_is_wrong(string field, string name, string email, string password)
    {
        var response = await Register(site.Guest(), name, email, password);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal([field], (await response.Json())["errors"]!.AsObject().Select(e => e.Key));
    }

    [Fact]
    public async Task Taken_name_and_email_are_refused()
    {
        await site.SignedUp("Griffith");

        var response = await Register(site.Guest(), "GRIFFITH", "Griffith@Example.com");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.Json())["errors"]!;
        Assert.Equal("taken", (string)errors["name"]![0]!);
        Assert.Equal("taken", (string)errors["email"]![0]!);
    }

    [Fact]
    public async Task Simultaneous_registrations_with_one_email_create_one_account()
    {
        var answers = await Task.WhenAll(
            Enumerable.Range(1, 8).Select(i => Register(site.Guest(), $"Апостол {i}", "apostle@example.com"))
        );

        Assert.Equal(
            [HttpStatusCode.OK, .. Enumerable.Repeat(HttpStatusCode.BadRequest, 7)],
            answers.Select(a => a.StatusCode).Order()
        );
    }

    [Fact]
    public async Task Sign_in_survives_a_server_restart()
    {
        await using var before = new Site();
        var response = await Register(before.Guest(), "Пак", "puck@example.com");
        var cookie = response.Headers.GetValues("Set-Cookie").Single().Split(';')[0];

        await using var after = new Site { Database = before.Database };
        var client = after.Guest();
        client.DefaultRequestHeaders.Add("Cookie", cookie);

        Assert.Equal("Пак", await Name(client));
        // Ключи, которыми зашифрован cookie, должны лежать в базе: на хостинге папка пользователя не сохраняется
        await using var scope = after.Services.CreateAsyncScope();
        Assert.NotEmpty(scope.ServiceProvider.GetRequiredService<Db>().DataProtectionKeys);
    }

    [Fact]
    public async Task Session_cookie_is_closed_to_scripts_and_other_sites()
    {
        var response = await Register(site.Guest(), "Серпико", "serpico@example.com");

        var cookie = response.Headers.GetValues("Set-Cookie").Single().ToLowerInvariant();
        Assert.Contains("httponly", cookie);
        Assert.Contains("secure", cookie);
        Assert.Contains("samesite=lax", cookie);
    }

    [Fact]
    public async Task Guessing_a_password_locks_the_account_for_a_while()
    {
        await site.SignedUp("Zodd");
        var client = site.Guest();
        for (var i = 0; i < 10; i++)
            await Login(client, "zodd@example.com", $"догадка номер {i}");

        var response = await Login(client, "zodd@example.com");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
    }

    [Fact]
    public async Task Too_many_attempts_from_one_address_have_to_wait()
    {
        await using var strict = new Site { Settings = { ["Limits:AuthPerMinute"] = "3" } };
        var client = strict.Guest();
        for (var i = 0; i < 3; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await Login(client, $"viewer{i}@example.com")).StatusCode);

        var response = await Login(client, "viewer3@example.com");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
    }

    [Fact]
    public async Task Visitors_behind_the_same_proxy_have_separate_limits()
    {
        await using var strict = new Site
        {
            Settings =
            {
                ["ForwardedHeaders_Enabled"] = "true", // в образе это ASPNETCORE_FORWARDEDHEADERS_ENABLED
                ["ForwardedHeaders:ForwardedForHeaderName"] = "X-Real-Ip",
                ["Limits:AuthPerMinute"] = "1",
            },
        };

        Assert.Equal(HttpStatusCode.Unauthorized, await Attempt("203.0.113.1"));
        Assert.Equal(HttpStatusCode.TooManyRequests, await Attempt("203.0.113.1"));
        Assert.Equal(HttpStatusCode.Unauthorized, await Attempt("203.0.113.2"));

        // Так запрос приходит через хостинг: последним в X-Forwarded-For стоит он сам, а не зритель
        async Task<HttpStatusCode> Attempt(string visitor)
        {
            var guest = strict.Guest();
            guest.DefaultRequestHeaders.Add("X-Real-Ip", visitor);
            guest.DefaultRequestHeaders.Add("X-Forwarded-For", $"{visitor}, 198.51.100.7");
            return (await Login(guest, "nobody@example.com")).StatusCode;
        }
    }

    [Fact]
    public async Task Settings_follow_the_viewer_to_another_device()
    {
        var laptop = await site.SignedUp("Farnese");

        var response = await laptop.PutAsJsonAsync("/api/me", new { turn = 3, voice = "vezha", autoNext = false, autoSkip = true });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var phone = site.Guest();
        var me = await (await Login(phone, "farnese@example.com")).Json();
        Assert.Equal(3, (int)me["turn"]!);
        Assert.Equal("vezha", (string)me["voice"]!);
        Assert.False((bool)me["autoNext"]!);
        Assert.True((bool)me["autoSkip"]!);
    }

    [Fact]
    public async Task Unknown_voice_is_refused()
    {
        var client = await site.SignedUp("Isidro");

        var response = await client.PutAsJsonAsync("/api/me", new { turn = 0, voice = "нет такой", autoNext = true, autoSkip = false });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["voice"], (await response.Json())["errors"]!.AsObject().Select(e => e.Key));
    }

    [Fact]
    public async Task New_password_replaces_the_old_one_and_signs_out_other_devices()
    {
        var laptop = await site.SignedUp("Silat");
        var phone = site.Guest();
        await Login(phone, "silat@example.com");

        var response = await laptop.PutAsJsonAsync("/api/me/password", new { current = Site.Password, next = "совсем другой" });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal("Silat", await Name(laptop));
        Assert.Equal(HttpStatusCode.NoContent, (await phone.GetAsync("/api/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(phone, "silat@example.com")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Login(phone, "silat@example.com", "совсем другой")).StatusCode);
    }

    [Theory]
    [InlineData("current", "не тот пароль", "совсем другой")]
    [InlineData("next", Site.Password, "коротко")]
    public async Task Password_stays_when_the_form_is_wrong(string field, string current, string next)
    {
        var name = $"Dolos{Guid.NewGuid().ToString()[..8]}";
        var client = await site.SignedUp(name);

        var response = await client.PutAsJsonAsync("/api/me/password", new { current, next });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal([field], (await response.Json())["errors"]!.AsObject().Select(e => e.Key));
        Assert.Equal(HttpStatusCode.OK, (await Login(site.Guest(), Site.Email(name))).StatusCode);
    }

    [Fact]
    public async Task Deleted_profile_takes_its_data_along()
    {
        var laptop = await site.SignedUp("Rosine");
        var phone = site.Guest();
        await Login(phone, "rosine@example.com");
        await laptop.PutAsJsonAsync("/api/library/ranking/rating", new { rating = 9 });
        await laptop.PostAsJsonAsync("/api/titles/ranking/comments", new { episode = 1, text = "улетаю", spoiler = false });

        var response = await laptop.PostAsJsonAsync("/api/me/delete", new { password = Site.Password });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await laptop.GetAsync("/api/me")).StatusCode);
        Assert.Empty((await site.Guest().GetJson("/api/titles/ranking/comments"))["items"]!.AsArray());
        // На втором устройстве cookie ещё есть, но писать от имени удалённого уже нельзя
        var late = await phone.PutAsJsonAsync("/api/library/ranking/rating", new { rating = 1 });
        Assert.Equal(HttpStatusCode.Unauthorized, late.StatusCode);
        // Имя и почта свободны, и новому владельцу не достаётся чужая библиотека
        var again = await site.SignedUp("Rosine");
        Assert.Empty((await again.GetJson("/api/me"))["library"]!.AsArray());
    }

    [Fact]
    public async Task Profile_is_not_deleted_without_the_password()
    {
        var client = await site.SignedUp("Zepek");

        var response = await client.PostAsJsonAsync("/api/me/delete", new { password = "не тот пароль" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["password"], (await response.Json())["errors"]!.AsObject().Select(e => e.Key));
        Assert.Equal("Zepek", await Name(client));
    }

    [Fact]
    public async Task Guest_cannot_change_a_profile()
    {
        var response = await site.Guest().PutAsJsonAsync("/api/me", new { turn = 1, voice = "vezha", autoNext = true, autoSkip = true });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
