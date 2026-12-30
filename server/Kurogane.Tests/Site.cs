using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Kurogane.Tests;

/// <summary>Настоящий сервер в памяти со своей пустой базой. Тесты ходят в него по HTTP, как браузер.</summary>
public class Site : WebApplicationFactory<Program>
{
    public const string Password = "черный меч 1997";

    /// <summary>Строка подключения. Чтобы проверить перезапуск сервера, второй Site можно открыть на той же базе.</summary>
    public string Database { get; init; } = NewDatabase();

    /// <summary>Настройки сервера поверх appsettings.json.</summary>
    public Dictionary<string, string> Settings { get; } = new()
    {
        // Все тесты приходят с одного адреса, поэтому обычные ограничения им мешали бы.
        ["Limits:AuthPerMinute"] = "10000",
        ["Limits:CommentsPerMinute"] = "10000",
    };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", Database);
        foreach (var (key, value) in Settings) builder.UseSetting(key, value);
    }

    /// <summary>Зритель без входа. Куки хранит, как браузер.</summary>
    public HttpClient Guest() => CreateClient(new() { AllowAutoRedirect = false, BaseAddress = new("https://localhost") });

    /// <summary>Новый зарегистрированный зритель.</summary>
    public async Task<HttpClient> SignedUp(string name)
    {
        var client = Guest();
        var response = await client.PostAsJsonAsync("/api/auth/register", new { name, email = Email(name), password = Password });
        response.EnsureSuccessStatusCode();
        return client;
    }

    // Обычно база лежит в файле. Если задана переменная TEST_POSTGRES, те же тесты идут на PostgreSQL
    static string NewDatabase()
    {
        var name = $"kurogane-{Guid.NewGuid():N}";
        return Environment.GetEnvironmentVariable("TEST_POSTGRES") is { } server
            ? $"{server};Database={name}"
            : $"Data Source={Path.Combine(Path.GetTempPath(), name + ".db")}";
    }

    /// <summary>Почта, с которой SignedUp регистрирует зрителя.</summary>
    public static string Email(string name) => $"{name.ToLowerInvariant()}@example.com";
}

public static class HttpExtensions
{
    public static async Task<JsonNode> GetJson(this HttpClient client, string url)
    {
        var response = await client.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.Json();
    }

    public static async Task<JsonNode> Json(this HttpResponseMessage response) =>
        JsonNode.Parse(await response.Content.ReadAsStringAsync())
        ?? throw new InvalidOperationException("Пустой ответ вместо JSON");
}
