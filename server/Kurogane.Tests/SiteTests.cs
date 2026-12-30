using System.Net.Http.Headers;
using System.Text.RegularExpressions;

namespace Kurogane.Tests;

public class SiteTests(Site site) : IClassFixture<Site>
{
    [Fact]
    public async Task Server_gives_out_the_site_itself()
    {
        var response = await site.Guest().GetAsync("/");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        Assert.Contains("js/app.js", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Site_can_be_put_on_the_home_screen_of_a_phone()
    {
        var guest = site.Guest();
        var page = await guest.GetStringAsync("/");
        var manifest = await guest.GetJson(Link("manifest"));

        string[] icons = [Link("apple-touch-icon"), .. manifest["icons"]!.AsArray().Select(i => (string)i!["src"]!)];
        foreach (var icon in icons)
            Assert.Equal("image/png", (await guest.GetAsync(icon)).Content.Headers.ContentType?.MediaType);

        string Link(string rel) => Regex.Match(page, $"<link rel=\"{rel}\" href=\"(.+?)\"").Groups[1].Value;
    }

    [Fact]
    public async Task Pages_learn_that_there_is_a_server()
    {
        var response = await site.Guest().GetAsync("/js/server.js");

        Assert.Equal("text/javascript", response.Content.Headers.ContentType?.MediaType);
        Assert.Contains("export const server = true;", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Video_comes_in_parts_so_that_seeking_works()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/media/demo.mp4") { Headers = { Range = new RangeHeaderValue(100, 199) } };

        var response = await site.Guest().SendAsync(request);

        Assert.Equal(HttpStatusCode.PartialContent, response.StatusCode);
        Assert.Equal(100, response.Content.Headers.ContentLength);
    }

    [Theory]
    [InlineData("/js/app.js", "no-cache")] // после обновления сайта браузер сразу возьмёт новый код
    [InlineData("/", "no-cache")]
    [InlineData("/img/knight.webp", "public, max-age=604800")]
    public async Task Browser_knows_how_long_to_keep_a_file(string path, string expected)
    {
        var response = await site.Guest().GetAsync(path);

        Assert.Equal(expected, response.Headers.CacheControl?.ToString());
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/api/catalog")]
    public async Task Pages_run_only_their_own_code(string path)
    {
        var response = await site.Guest().GetAsync(path);

        Assert.Contains("default-src 'self'", response.Headers.GetValues("Content-Security-Policy").Single());
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
    }

    [Fact]
    public async Task Text_is_compressed()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/catalog") { Headers = { AcceptEncoding = { new("br") } } };

        var response = await site.Guest().SendAsync(request);

        Assert.Equal(["br"], response.Content.Headers.ContentEncoding);
    }

    [Theory]
    [InlineData("/api/nope")]
    [InlineData("/nope.html")]
    public async Task Missing_page_is_not_found(string path)
    {
        Assert.Equal(HttpStatusCode.NotFound, (await site.Guest().GetAsync(path)).StatusCode);
    }

    [Fact]
    public async Task Hosting_can_ask_whether_the_server_is_alive()
    {
        Assert.Equal(HttpStatusCode.OK, (await site.Guest().GetAsync("/health")).StatusCode);
    }

    [Fact]
    public async Task Browser_is_told_to_stay_on_https()
    {
        var guest = site.CreateClient(new() { BaseAddress = new("https://anime.example.com") });

        var response = await guest.GetAsync("/");

        Assert.NotEmpty(response.Headers.GetValues("Strict-Transport-Security"));
    }

    [Fact]
    public async Task Huge_request_is_refused_before_it_is_read()
    {
        // За размером следит Kestrel, поэтому здесь нужен он, а не сервер в памяти
        await using var real = new Site();
        real.UseKestrel(0);
        real.StartServer();
        var guest = real.CreateClient();
        guest.DefaultRequestHeaders.ExpectContinue = true; // сначала спросить, примут ли запрос, и только потом слать

        var response = await guest.PostAsJsonAsync("/api/auth/register", new { name = new string('a', 1_000_000) });

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
    }
}
