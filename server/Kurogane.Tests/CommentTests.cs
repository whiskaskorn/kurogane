namespace Kurogane.Tests;

public class CommentTests(Site site) : IClassFixture<Site>
{
    static async Task<int> Say(HttpClient client, string title, string text, int episode = 1, bool spoiler = false)
    {
        var response = await client.PostAsJsonAsync($"/api/titles/{title}/comments", new { episode, text, spoiler });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (int)(await response.Json())["id"]!;
    }

    static async Task<JsonArray> Read(HttpClient client, string title) =>
        (await client.GetJson($"/api/titles/{title}/comments"))["items"]!.AsArray();

    static IEnumerable<string> Texts(JsonArray comments) => comments.Select(c => (string)c!["text"]!);

    [Fact]
    public async Task Comment_is_visible_to_everyone()
    {
        var author = await site.SignedUp("Кьяска");
        await author.PutAsJsonAsync("/api/me", new { turn = 5, voice = (string?)null, autoNext = true, autoSkip = false });

        await Say(author, "dungeon", "0:20 <b>вот</b> это кадр", episode: 3, spoiler: true);

        var seen = Assert.Single(await Read(site.Guest(), "dungeon"))!;
        Assert.Equal("Кьяска", (string)seen["name"]!);
        Assert.Equal(5, (int)seen["turn"]!);
        Assert.Equal("0:20 <b>вот</b> это кадр", (string)seen["text"]!);
        Assert.Equal(3, (int)seen["episode"]!);
        Assert.True((bool)seen["spoiler"]!);
        Assert.Equal(0, (int)seen["likes"]!);
        Assert.EndsWith("Z", (string)seen["at"]!);
        Assert.False((bool)seen["mine"]!);
        Assert.True((bool)Assert.Single(await Read(author, "dungeon"))!["mine"]!);
    }

    [Fact]
    public async Task Newest_comments_come_first_and_can_be_limited_to_an_episode()
    {
        var client = await site.SignedUp("Mozgus");
        await Say(client, "lodoss", "первый", episode: 1);
        await Say(client, "lodoss", "второй", episode: 2);
        await Say(client, "lodoss", "третий", episode: 1);

        Assert.Equal(["третий", "второй", "первый"], Texts(await Read(client, "lodoss")));
        var episode = (await client.GetJson("/api/titles/lodoss/comments?episode=1"))["items"]!.AsArray();
        Assert.Equal(["третий", "первый"], Texts(episode));
    }

    [Fact]
    public async Task Long_discussion_comes_in_parts()
    {
        var client = await site.SignedUp("Nina");
        for (var i = 1; i <= 45; i++)
            await Say(client, "kimetsu", $"{i}");

        var read = new List<string>();
        var url = "/api/titles/kimetsu/comments";
        var parts = 0;
        JsonNode part;
        do
        {
            part = await client.GetJson(url);
            var items = part["items"]!.AsArray();
            read.AddRange(Texts(items));
            url = $"/api/titles/kimetsu/comments?before={items[^1]!["id"]}";
            parts++;
        } while ((bool)part["more"]!);

        Assert.Equal(Enumerable.Range(1, 45).Reverse().Select(i => $"{i}"), read);
        Assert.Equal(3, parts);
    }

    [Fact]
    public async Task Only_the_author_deletes_a_comment()
    {
        var author = await site.SignedUp("Joachim");
        var id = await Say(author, "abyss", "зря я это написал");
        var other = await site.SignedUp("Albion");
        await other.PutAsync($"/api/comments/{id}/like", null);

        Assert.Equal(HttpStatusCode.Unauthorized, (await site.Guest().DeleteAsync($"/api/comments/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await other.DeleteAsync($"/api/comments/{id}")).StatusCode);
        Assert.Single(await Read(author, "abyss"));

        Assert.Equal(HttpStatusCode.NoContent, (await author.DeleteAsync($"/api/comments/{id}")).StatusCode);
        Assert.Empty(await Read(author, "abyss"));
        Assert.Equal(HttpStatusCode.NotFound, (await author.DeleteAsync($"/api/comments/{id}")).StatusCode);
    }

    [Fact]
    public async Task Moderator_deletes_any_comment()
    {
        await using var moderated = new Site { Settings = { ["Moderators:0"] = "Void" } };
        var author = await moderated.SignedUp("Slan");
        var id = await Say(author, "berserk", "реклама");
        var moderator = await moderated.SignedUp("Void");
        Assert.True((bool)Assert.Single(await Read(moderator, "berserk"))!["canDelete"]!);

        Assert.Equal(HttpStatusCode.NoContent, (await moderator.DeleteAsync($"/api/comments/{id}")).StatusCode);

        Assert.Empty(await Read(author, "berserk"));
    }

    [Fact]
    public async Task Like_counts_once_per_viewer_and_can_be_taken_back()
    {
        var author = await site.SignedUp("Flora");
        var id = await Say(author, "moribito", "тихая серия");
        var first = await site.SignedUp("Molda");
        var second = await site.SignedUp("Danan");

        var answers = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => first.PutAsync($"/api/comments/{id}/like", null)));
        await second.PutAsync($"/api/comments/{id}/like", null);

        Assert.All(answers, a => Assert.Equal(HttpStatusCode.NoContent, a.StatusCode));
        var comment = Assert.Single(await Read(first, "moribito"))!;
        Assert.Equal(2, (int)comment["likes"]!);
        Assert.True((bool)comment["liked"]!);
        Assert.False((bool)Assert.Single(await Read(author, "moribito"))!["liked"]!);

        await first.DeleteAsync($"/api/comments/{id}/like");
        await first.DeleteAsync($"/api/comments/{id}/like");
        comment = Assert.Single(await Read(first, "moribito"))!;
        Assert.Equal(1, (int)comment["likes"]!);
        Assert.False((bool)comment["liked"]!);
    }

    [Fact]
    public async Task Guest_can_only_read()
    {
        var id = await Say(await site.SignedUp("Erika"), "magus", "привет");

        var said = await site.Guest().PostAsJsonAsync("/api/titles/magus/comments", new { episode = 1, text = "я гость", spoiler = false });
        var liked = await site.Guest().PutAsync($"/api/comments/{id}/like", null);

        Assert.Equal(HttpStatusCode.Unauthorized, said.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, liked.StatusCode);
    }

    [Theory]
    [InlineData("", 1)]
    [InlineData("  \n ", 1)]
    [InlineData("мимо", 0)]
    [InlineData("мимо", 26)] // в «Берсерке» 25 серий
    public async Task Empty_text_and_missing_episode_are_refused(string text, int episode)
    {
        var client = await site.SignedUp($"Adonis{Guid.NewGuid().ToString()[..8]}");

        var response = await client.PostAsJsonAsync("/api/titles/berserk/comments", new { episode, text, spoiler = false });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Text_is_limited_to_a_thousand_characters()
    {
        var client = await site.SignedUp("Gennon");

        await Say(client, "fatezero", new string('ы', 1000));
        var response = await client.PostAsJsonAsync("/api/titles/fatezero/comments", new { episode = 1, text = new string('ы', 1001), spoiler = false });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Unknown_title_and_comment_are_not_found()
    {
        var client = await site.SignedUp("Julius");

        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/titles/nope/comments")).StatusCode);
        Assert.Equal(
            HttpStatusCode.NotFound,
            (await client.PostAsJsonAsync("/api/titles/nope/comments", new { episode = 1, text = "эй", spoiler = false })).StatusCode
        );
        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsync("/api/comments/999999/like", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync("/api/comments/999999/like")).StatusCode);
    }

    [Fact]
    public async Task Profile_shows_own_latest_comments()
    {
        var client = await site.SignedUp("Charlotte");
        await Say(client, "goblin", "раз", episode: 2);
        await Say(client, "overlord", "два", episode: 7);
        await Say(await site.SignedUp("Anna"), "goblin", "чужой");

        var mine = (await client.GetJson("/api/me/comments")).AsArray();

        Assert.Equal(["два", "раз"], Texts(mine));
        Assert.Equal(["overlord", "goblin"], mine.Select(c => (string)c!["title"]!));
        Assert.Equal(7, (int)mine[0]!["episode"]!);
        Assert.Equal(HttpStatusCode.Unauthorized, (await site.Guest().GetAsync("/api/me/comments")).StatusCode);
    }

    [Fact]
    public async Task Flood_has_to_wait()
    {
        await using var strict = new Site { Settings = { ["Limits:CommentsPerMinute"] = "2" } };
        var client = await strict.SignedUp("Bakiraka");
        await Say(client, "berserk", "раз");
        await Say(client, "berserk", "два");

        var response = await client.PostAsJsonAsync("/api/titles/berserk/comments", new { episode = 1, text = "три", spoiler = false });

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
        // Ограничение у каждого своё
        await Say(await strict.SignedUp("Tapasa"), "berserk", "а я первый раз");
    }
}
