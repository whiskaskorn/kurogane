using Kurogane.Accounts;
using Kurogane.Catalog;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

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
    }
}
