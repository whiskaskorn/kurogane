using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;

namespace Kurogane.Data;

// Дома база лежит в файле SQLite: ничего не нужно ставить. На бесплатных хостингах файлы не переживают
// перезапуск, поэтому там та же база живёт в PostgreSQL. Всё, что для этого нужно, собрано здесь.

/// <summary>
/// Те же таблицы, что в <see cref="Db"/>. Отдельный класс нужен затем, чтобы у PostgreSQL были свои миграции:
/// колонки там называются другими типами.
/// </summary>
public class PostgresDb(DbContextOptions<PostgresDb> options) : Db(options);

public static class Postgres
{
    /// <summary>Похожа ли строка подключения на PostgreSQL. У SQLite в ней путь к файлу.</summary>
    public static bool IsPostgres(string connection) =>
        connection.StartsWith("postgres", StringComparison.OrdinalIgnoreCase)
        || connection.Contains("Host=", StringComparison.OrdinalIgnoreCase);

    public static DbContextOptionsBuilder UsePostgres(this DbContextOptionsBuilder options, string connection) =>
        options.UseNpgsql(ConnectionString(connection)).AddInterceptors(new OneWriterAtATime());

    static string ConnectionString(string address)
    {
        var result = address.Contains("://") ? FromUri(new Uri(address)) : new NpgsqlConnectionStringBuilder(address);
        // Хостинг усыпляет базу, когда к ней не обращаются. Закрываем простаивающие соединения раньше, чем это сделает он
        result.ConnectionIdleLifetime = 60;
        return result.ConnectionString;
    }

    // Хостинги выдают адрес базы в виде postgresql://имя:пароль@сервер/база?sslmode=require, а Npgsql такого не понимает
    static NpgsqlConnectionStringBuilder FromUri(Uri uri)
    {
        var user = uri.UserInfo.Split(':', 2);
        var result = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.Trim('/'),
            Username = Uri.UnescapeDataString(user[0]),
            Password = Uri.UnescapeDataString(user[1]),
        };
        if (System.Web.HttpUtility.ParseQueryString(uri.Query)["sslmode"] is { } mode)
            result.SslMode = Enum.Parse<SslMode>(mode.Replace("-", ""), ignoreCase: true);
        return result;
    }

    /// <summary>
    /// В SQLite пишет кто-то один, остальные ждут, и код на это рассчитывает: прочитал, решил, записал.
    /// PostgreSQL пускает транзакции одновременно, поэтому каждая первым делом берёт общий замок.
    /// Он снимается сам, когда транзакция закончится.
    /// </summary>
    class OneWriterAtATime : DbTransactionInterceptor
    {
        public override async ValueTask<DbTransaction> TransactionStartedAsync(
            DbConnection connection,
            TransactionEndEventData e,
            DbTransaction transaction,
            CancellationToken stop = default
        )
        {
            await using var command = connection.CreateCommand();
            command.Transaction = transaction;
            command.CommandText = "SELECT pg_advisory_xact_lock(1)";
            await command.ExecuteNonQueryAsync(stop);
            return transaction;
        }
    }
}
