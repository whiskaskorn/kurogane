using Kurogane.Accounts;
using Kurogane.Catalog;
using Kurogane.Comments;
using Kurogane.Library;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Kurogane.Data;

/// <summary>
/// База данных сайта. Каждое свойство ниже соответствует таблице.
/// Таблицы для входа (зрители и их вспомогательные данные) добавляет базовый класс Identity.
/// </summary>
public class Db(DbContextOptions<Db> options) : IdentityUserContext<User, int>(options), IDataProtectionKeyContext
{
    public DbSet<Title> Titles => Set<Title>();
    public DbSet<Dub> Dubs => Set<Dub>();
    public DbSet<Release> Releases => Set<Release>();
    public DbSet<LibraryEntry> Library => Set<LibraryEntry>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<CommentLike> Likes => Set<CommentLike>();

    /// <summary>Ключи, которыми зашифрованы cookie входа. Лежат в базе, чтобы вход переживал перезапуск сервера.</summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);

        model.Entity<Title>(title =>
        {
            // Надписи на трёх языках хранятся колонками той же таблицы: Name_Uk, Name_Ru, Name_En
            title.ComplexProperty(t => t.Name);
            title.ComplexProperty(t => t.About);
            title.HasMany(t => t.Dubs).WithMany().UsingEntity("TitleDub");
        });
        model.Entity<Dub>().ComplexProperty(d => d.Name);

        model.Entity<User>(user =>
        {
            // Уникальность имени Identity закрепляет в базе сам, а почты только в коде, поэтому добавляем здесь
            user.HasIndex(u => u.NormalizedEmail).HasDatabaseName("EmailIndex").IsUnique();
            user.HasOne<Dub>().WithMany().HasForeignKey(u => u.VoiceId);
        });

        model.Entity<LibraryEntry>(entry =>
        {
            entry.HasKey(e => new { e.UserId, e.TitleId });
            entry.HasOne<User>().WithMany().HasForeignKey(e => e.UserId);
            entry.Property(e => e.Status).HasConversion<string>(); // в базе слово Watching, а не число 0
        });

        model.Entity<Comment>().HasOne<Title>().WithMany().HasForeignKey(c => c.TitleId);
        model.Entity<CommentLike>(like =>
        {
            like.HasKey(l => new { l.CommentId, l.UserId });
            like.HasOne<User>().WithMany().HasForeignKey(l => l.UserId);
        });
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder conventions) =>
        conventions.Properties<DateTime>().HaveConversion<UtcTime>();

    // SQLite не помнит часовой пояс. Время в базе всегда по Гринвичу, при чтении возвращаем эту пометку
    class UtcTime() : ValueConverter<DateTime, DateTime>(t => t, t => DateTime.SpecifyKind(t, DateTimeKind.Utc));
}
