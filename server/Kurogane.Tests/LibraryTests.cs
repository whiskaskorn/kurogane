namespace Kurogane.Tests;

public class LibraryTests(Site site) : IClassFixture<Site>
{
    static Task<HttpResponseMessage> Watch(HttpClient client, string title, int episode, double position) =>
        client.PutAsJsonAsync($"/api/library/{title}/progress", new { episode, position });

    static Task<HttpResponseMessage> SetStatus(HttpClient client, string title, string? status) =>
        client.PutAsJsonAsync($"/api/library/{title}/status", new { status });

    static Task<HttpResponseMessage> Rate(HttpClient client, string title, int? rating) =>
        client.PutAsJsonAsync($"/api/library/{title}/rating", new { rating });

    static async Task<JsonNode> Entry(HttpClient client, string title) =>
        (await client.GetJson("/api/me"))["library"]!.AsArray().Single(e => (string)e!["title"]! == title)!;

    static IEnumerable<int> Watched(JsonNode entry) => entry["watched"]!.AsArray().Select(n => (int)n!);

    [Fact]
    public async Task Another_device_continues_from_the_same_moment()
    {
        var laptop = await site.SignedUp("Schierke");
        var before = DateTime.UtcNow;

        var response = await Watch(laptop, "frieren", 3, 0.4);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var phone = site.Guest();
        var me = await (await phone.PostAsJsonAsync("/api/auth/login", new { email = Site.Email("Schierke"), password = Site.Password })).Json();
        var entry = Assert.Single(me["library"]!.AsArray())!;
        Assert.Equal("frieren", (string)entry["title"]!);
        Assert.Equal(3, (int)entry["episode"]!);
        Assert.Equal(0.4, (double)entry["position"]!);
        // Время с буквой Z на конце: иначе браузер примет его за местное
        Assert.EndsWith("Z", (string)entry["at"]!);
        Assert.InRange(((DateTime)entry["at"]!).ToUniversalTime(), before, DateTime.UtcNow);
    }

    [Fact]
    public async Task Episode_is_watched_near_its_end_and_stays_watched()
    {
        var client = await site.SignedUp("Ivalera");

        await Watch(client, "frieren", 1, 0.5);
        Assert.Empty(Watched(await Entry(client, "frieren")));

        await Watch(client, "frieren", 1, 0.91);
        Assert.Equal([1], Watched(await Entry(client, "frieren")));

        await Watch(client, "frieren", 1, 0.1);
        Assert.Equal([1], Watched(await Entry(client, "frieren")));
    }

    [Fact]
    public async Task Planned_title_becomes_watching_once_started()
    {
        var client = await site.SignedUp("Azan");
        await SetStatus(client, "vinland", "planned");

        await Watch(client, "vinland", 1, 0.02);

        Assert.Equal("watching", (string)(await Entry(client, "vinland"))["status"]!);
    }

    [Fact]
    public async Task Title_is_done_when_every_episode_is_watched()
    {
        var client = await site.SignedUp("Manifico");
        for (var episode = 1; episode <= 9; episode++)
            await Watch(client, "hellsing", episode, 1);
        Assert.Equal("watching", (string)(await Entry(client, "hellsing"))["status"]!);

        await Watch(client, "hellsing", 10, 1);

        Assert.Equal("done", (string)(await Entry(client, "hellsing"))["status"]!);
    }

    [Fact]
    public async Task Dropped_title_does_not_return_to_the_list_by_itself()
    {
        var client = await site.SignedUp("Roderick");
        await SetStatus(client, "titan", "dropped");

        await Watch(client, "titan", 1, 0.3);

        Assert.Equal("dropped", (string)(await Entry(client, "titan"))["status"]!);
    }

    [Fact]
    public async Task Status_and_rating_can_be_set_and_taken_back()
    {
        var client = await site.SignedUp("Sonia");

        Assert.Equal(HttpStatusCode.NoContent, (await SetStatus(client, "claymore", "planned")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Rate(client, "claymore", 9)).StatusCode);
        var entry = await Entry(client, "claymore");
        Assert.Equal("planned", (string)entry["status"]!);
        Assert.Equal(9, (int)entry["rating"]!);

        await SetStatus(client, "claymore", null);
        await Rate(client, "claymore", null);
        entry = await Entry(client, "claymore");
        Assert.Null(entry["status"]);
        Assert.Null(entry["rating"]);
    }

    [Fact]
    public async Task Parallel_updates_do_not_lose_episodes()
    {
        var client = await site.SignedUp("Skeleton");

        await Task.WhenAll(Enumerable.Range(1, 8).Select(episode => Watch(client, "berserk", episode, 0.95)));

        Assert.Equal(Enumerable.Range(1, 8), Watched(await Entry(client, "berserk")));
    }

    [Fact]
    public async Task Every_viewer_has_their_own_library()
    {
        await Rate(await site.SignedUp("Mule"), "dororo", 7);

        var other = await (await site.SignedUp("Luca")).GetJson("/api/me");

        Assert.Empty(other["library"]!.AsArray());
    }

    [Theory]
    [InlineData("progress", "{\"episode\": 0, \"position\": 0.5}")]
    [InlineData("progress", "{\"episode\": 26, \"position\": 0.5}")] // в «Берсерке» 25 серий
    [InlineData("progress", "{\"episode\": 1, \"position\": 1.5}")]
    [InlineData("progress", "{\"episode\": 1, \"position\": -0.5}")]
    [InlineData("status", "{\"status\": \"burned\"}")]
    [InlineData("rating", "{\"rating\": 0}")]
    [InlineData("rating", "{\"rating\": 11}")]
    public async Task Impossible_values_are_refused(string what, string body)
    {
        var client = await site.SignedUp($"Gambino{Guid.NewGuid().ToString()[..8]}");

        var response = await client.PutAsync($"/api/library/berserk/{what}", new StringContent(body, null, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty((await client.GetJson("/api/me"))["library"]!.AsArray());
    }

    [Fact]
    public async Task What_a_guest_watched_moves_into_the_new_profile()
    {
        var client = await site.SignedUp("Theresia");

        var response = await client.PostAsJsonAsync(
            "/api/library/import",
            new[]
            {
                new { title = "spice", status = "watching", rating = 8, episode = 4, position = 0.25, at = "2026-12-01T20:00:00Z", watched = new[] { 1, 2, 3 } },
            }
        );

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var returned = Assert.Single((await response.Json()).AsArray())!;
        var entry = await Entry(client, "spice");
        Assert.Equal(entry.ToJsonString(), returned.ToJsonString());
        Assert.Equal("watching", (string)entry["status"]!);
        Assert.Equal(8, (int)entry["rating"]!);
        Assert.Equal(4, (int)entry["episode"]!);
        Assert.Equal(0.25, (double)entry["position"]!);
        Assert.StartsWith("2026-12-01T20:00:00", (string)entry["at"]!);
        Assert.Equal([1, 2, 3], Watched(entry));
    }

    [Fact]
    public async Task Import_adds_to_the_profile_without_spoiling_it()
    {
        var client = await site.SignedUp("Laban");
        await Watch(client, "hellsing", 5, 0.95);
        await SetStatus(client, "hellsing", "dropped");
        await Rate(client, "hellsing", 6);

        await client.PostAsJsonAsync(
            "/api/library/import",
            new[]
            {
                new { title = "hellsing", status = "watching", rating = 10, episode = 2, position = 0.5, at = "2020-01-01T00:00:00Z", watched = new[] { 1 } },
            }
        );

        var entry = await Entry(client, "hellsing");
        Assert.Equal("dropped", (string)entry["status"]!);
        Assert.Equal(6, (int)entry["rating"]!);
        Assert.Equal(5, (int)entry["episode"]!); // в профиле смотрели позже, чем в гостях
        Assert.Equal([1, 5], Watched(entry));
    }

    [Fact]
    public async Task Import_takes_the_latest_moment_and_finishes_what_is_complete()
    {
        var client = await site.SignedUp("Foss");
        await SetStatus(client, "vampired", "planned");

        await client.PostAsJsonAsync(
            "/api/library/import",
            new[] { new { title = "vampired", episode = 1, position = 1.0, at = "2026-12-01T20:00:00Z", watched = new[] { 1 } } }
        );

        var entry = await Entry(client, "vampired");
        Assert.Equal("done", (string)entry["status"]!);
        Assert.Equal(1, (int)entry["episode"]!);
    }

    [Fact]
    public async Task Import_skips_what_the_catalog_does_not_have()
    {
        var client = await site.SignedUp("Jarvis");

        var response = await client.PostAsJsonAsync(
            "/api/library/import",
            new object[]
            {
                new { title = "nope", status = "watching", watched = new[] { 1 } },
                new { title = "hellsing", episode = 99, position = 0.5, at = "2026-12-01T20:00:00Z", watched = new[] { 0, 3, 99 } },
                new { title = "hellsing", rating = 5, watched = new[] { 4 } },
            }
        );

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var entry = Assert.Single((await client.GetJson("/api/me"))["library"]!.AsArray())!;
        Assert.Equal([3, 4], Watched(entry));
        Assert.Null(entry["episode"]);
        Assert.Equal(5, (int)entry["rating"]!);
    }

    [Fact]
    public async Task Moment_from_a_wrong_clock_does_not_land_in_the_future()
    {
        var client = await site.SignedUp("Wyald");

        await client.PostAsJsonAsync(
            "/api/library/import",
            new[] { new { title = "frieren", episode = 1, position = 0.5, at = "2099-01-01T00:00:00Z", watched = Array.Empty<int>() } }
        );

        var at = (DateTime)(await Entry(client, "frieren"))["at"]!;
        Assert.True(at.ToUniversalTime() <= DateTime.UtcNow, $"{at}");
    }

    [Fact]
    public async Task Import_does_not_finish_a_title_the_viewer_is_rewatching()
    {
        var client = await site.SignedUp("Boscogn");
        await Watch(client, "vampired", 1, 1);
        await SetStatus(client, "vampired", "watching");

        await client.PostAsJsonAsync(
            "/api/library/import",
            new[] { new { title = "vampired", episode = 1, position = 0.3, at = "2020-01-01T00:00:00Z", watched = new[] { 1 } } }
        );

        Assert.Equal("watching", (string)(await Entry(client, "vampired"))["status"]!);
    }

    [Fact]
    public async Task Unknown_title_is_not_found()
    {
        var client = await site.SignedUp("Corkus");

        Assert.Equal(HttpStatusCode.NotFound, (await Rate(client, "nope", 5)).StatusCode);
    }

    [Fact]
    public async Task Guest_has_no_library_on_the_server()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await Watch(site.Guest(), "berserk", 1, 0.5)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SetStatus(site.Guest(), "berserk", "planned")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Rate(site.Guest(), "berserk", 5)).StatusCode);
    }
}
