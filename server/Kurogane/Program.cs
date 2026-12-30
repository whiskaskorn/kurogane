using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Kurogane.Accounts;
using Kurogane.Catalog;
using Kurogane.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(
    new WebApplicationOptions
    {
        Args = args,
        // После публикации сайт лежит рядом с сервером в wwwroot, а при разработке берётся прямо из папки site
        WebRootPath = Directory.Exists("wwwroot") ? "wwwroot" : "../../site",
    }
);
var config = builder.Configuration;

// ---------- База ----------
// Обычно это файл SQLite. Хостинги дают PostgreSQL и кладут его адрес в DATABASE_URL. Остальной код разницы не видит
if (config["DATABASE_URL"] is { Length: > 0 } address)
    builder.Services.AddDbContext<Db, PostgresDb>(options => options.UsePostgres(address));
else
    builder.Services.AddDbContext<Db>(options => options.UseSqlite(config.GetConnectionString("Default")));
builder.Services.AddScoped<CatalogSeeder>();

// ---------- Вход ----------
// Пароли хеширует и проверяет Identity. В браузере остаётся только зашифрованный cookie.
builder
    .Services.AddIdentityCore<User>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.User.AllowedUserNameCharacters = ""; // какие имена годятся, решает RegisterForm
        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = false;
        options.Password.RequireLowercase = false;
        options.Password.RequireUppercase = false;
        options.Password.RequireNonAlphanumeric = false;
        options.Lockout.MaxFailedAccessAttempts = 10;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    })
    .AddSignInManager()
    .AddEntityFrameworkStores<Db>();
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "kurogane";
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest // при разработке сайт открывают по http
        : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromDays(30);
    // Сверяем cookie с базой при каждом запросе: сменили пароль или удалили профиль, и другие устройства сразу выходят
    options.Events.OnValidatePrincipal = async context =>
    {
        var signIn = context.HttpContext.RequestServices.GetRequiredService<SignInManager<User>>();
        if (await signIn.ValidateSecurityStampAsync(context.Principal) is null)
            context.RejectPrincipal();
    };
});
builder.Services.AddAuthorization();
builder.Services.AddDataProtection().SetApplicationName("Kurogane").PersistKeysToDbContext<Db>();

// ---------- Ограничения ----------
// Попытки входа считаем по адресу зрителя. На хостинге запрос приходит через посредников, поэтому настоящий адрес
// лежит в заголовке. Как он называется, у каждого хостинга своё и задаётся в настройках
builder.Services.Configure<ForwardedHeadersOptions>(config.GetSection("ForwardedHeaders"));
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 256 * 1024); // больше сайту не нужно
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", http => PerMinute(http.Connection.RemoteIpAddress?.ToString(), "Limits:AuthPerMinute"));
    options.AddPolicy("comments", http => PerMinute(http.User.IdOrNull()?.ToString(), "Limits:CommentsPerMinute"));
});
RateLimitPartition<string> PerMinute(string? who, string setting) =>
    RateLimitPartition.GetFixedWindowLimiter(
        who ?? "",
        _ => new() { PermitLimit = config.GetValue<int>(setting), Window = TimeSpan.FromMinutes(1) }
    );

// ---------- API ----------
builder
    .Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Поля в списке ошибок называются так же, как в запросе: name, а не Name
        options.JsonSerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase;
        // Статусы словами: watching, а не 0
        options.JsonSerializerOptions.Converters.Add(
            new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false)
        );
    });

builder.Services.AddResponseCompression(options => options.EnableForHttps = true);
builder.Services.AddHealthChecks();

var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    // Миграции приводят базу к нынешнему виду, а данные в ней оставляют
    await scope.ServiceProvider.GetRequiredService<Db>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<CatalogSeeder>().Run();
}

// ---------- Путь запроса ----------
// Запрос проходит эти шаги сверху вниз. Файлы сайта отдаются раньше, чем проверяется вход: он им не нужен.
if (!app.Environment.IsDevelopment())
    app.UseHsts(); // браузер запомнит, что сюда ходят только по https
app.UseResponseCompression();
app.Use(
    (http, next) =>
    {
        // Страница исполняет только наш код, даже если в комментарий сумеют протащить чужой
        http.Response.Headers.ContentSecurityPolicy =
            "default-src 'self'; img-src 'self' data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; "
            + "object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
        http.Response.Headers.XContentTypeOptions = "nosniff";
        return next();
    }
);
app.UseDefaultFiles();
app.UseStaticFiles(
    new StaticFileOptions
    {
        OnPrepareResponse = file =>
        {
            // Код браузер каждый раз сверяет с сервером, картинки, шрифты и видео хранит неделю
            var isCode = Path.GetExtension(file.File.Name) is ".html" or ".js" or ".css" or ".json";
            file.Context.Response.Headers.CacheControl = isCode ? "no-cache" : "public, max-age=604800";
        },
    }
);
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();
// Без сервера сайт читает файл js/server.js, где написано false. Так он узнаёт, куда обращаться за данными
app.MapGet("/js/server.js", () => Results.Text("export const server = true;\n", "text/javascript"));
app.MapHealthChecks("/health"); // сюда заглядывает хостинг, чтобы узнать, запустился ли сервер
app.Run();
