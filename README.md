# Kurogane 黒鉄

![Замок и путник, гравюра](site/img/hero-1600.webp)

**Сайт работает: [kurogane.up.railway.app](https://kurogane.up.railway.app)**

Аниме-сайт в духе тёмного фэнтези: каталог, плеер с выбором озвучки, расписание, список, профиль, комментарии. Интерфейс на украинском, русском и английском.

Главный приём: обложки нарисованы чёрно-белой гравюрой и набирают цвет по мере просмотра. В расписании в цвете только вышедшие серии.

Сервер на ASP.NET Core 10, клиент на HTML, CSS и JavaScript без сборки. Проект учебный, поэтому код сервера написан так, чтобы его было удобно читать.

## Посмотреть, ничего не устанавливая

[Откройте репозиторий в GitHub Codespaces](https://codespaces.new/whiskaskorn/kurogane?quickstart=1) и нажмите зелёную кнопку. GitHub сам скачает постеры, соберёт и запустит сайт, это займёт несколько минут. Потом он предложит открыть порт 5264: это и есть сайт, видите его только вы. Там же можно править код.

Личному аккаунту GitHub даёт на это [120 часов процессора в месяц](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces) бесплатно, то есть 60 часов работы на обычной машине с двумя ядрами.

## Запуск у себя

Нужны [.NET 10](https://dotnet.microsoft.com/download), [Node 22+](https://nodejs.org) и [Python 3.10+](https://www.python.org).

```sh
pip install numpy pillow
node tools/fetch-media.mjs                # постеры из AniList, один раз
python tools/make-media.py                # гравюры из них, тоже один раз. На Linux и macOS python3
dotnet run --project server/Kurogane      # http://localhost:5264
```

База появится сама в файле `server/Kurogane/kurogane.db`. Удалите его, чтобы начать с чистой.

Если есть Docker, хватит двух команд, остальное он скачает сам:

```sh
docker build -t kurogane .
docker run -p 8080:8080 -v kurogane:/data kurogane    # http://localhost:8080
```

Сайт работает и совсем без сервера: `node tools/serve.mjs`. Тогда список и прогресс хранит браузер, а вход показан как макет.

## Как устроен сервер

Папки названы по смыслу, а не по типу классов: всё про комментарии лежит в `Comments`. Читать удобнее в таком порядке.

| Где | Что там | На что посмотреть |
| --- | --- | --- |
| `Program.cs` | Из чего собран сервер и какие шаги проходит каждый запрос | Файлы сайта отдаются раньше проверки входа |
| `Catalog/` | Тайтлы, озвучки, расписание | `CatalogSeeder` при запуске переносит `site/data/catalog.json` в базу |
| `Accounts/` | Регистрация, вход, настройки, пароль, удаление профиля | Пароли хеширует ASP.NET Core Identity, в браузере только cookie |
| `Library/` | Полки, оценки, прогресс | Правило «досмотрел серию, сменилась полка» живёт в самом классе `LibraryEntry` |
| `Comments/` | Комментарии, спойлеры, отметки, модераторы | Страница за страницей по `before`, а не по номеру |
| `Data/` | База и миграции | Один и тот же код работает с SQLite и PostgreSQL |

Клиент узнаёт о сервере просто: в файле `site/js/server.js` написано `false`, а ASP.NET на тот же адрес отвечает `true`. Дальше `store.js` берёт записи из браузера или с сервера, и страницы разницы не видят.

### Запросы

Готовые примеры лежат в [`Kurogane.http`](server/Kurogane/Kurogane.http): их можно выполнять прямо в Visual Studio, Rider или VS Code.

| Запрос | Что делает |
| --- | --- |
| `GET /api/catalog` | Тайтлы, озвучки, расписание |
| `POST /api/auth/register`, `login`, `logout` | Регистрация, вход, выход |
| `GET /api/me`, `PUT /api/me` | Профиль вместе со списком, настройки |
| `PUT /api/me/password`, `POST /api/me/delete` | Смена пароля, удаление профиля |
| `GET /api/me/comments` | Мои последние комментарии |
| `PUT /api/library/{тайтл}/progress`, `status`, `rating` | Где остановился, на какой полке, оценка |
| `POST /api/library/import` | Перенос записей, сделанных до регистрации |
| `GET /api/titles/{тайтл}/comments`, `POST` | Прочитать и написать |
| `DELETE /api/comments/{id}` | Удалить своё или, для модератора, любое |
| `PUT /api/comments/{id}/like`, `DELETE` | Поставить и снять отметку |

Ошибки приходят в одном виде: `{"errors": {"name": ["taken"]}}`. Слова на нужном языке подставляет клиент.

### Настройки

Лежат в `appsettings.json`, на хостинге их задают переменными окружения.

| Настройка | Переменная | Смысл |
| --- | --- | --- |
| `ConnectionStrings:Default` | `ConnectionStrings__Default` | Файл базы SQLite |
| | `DATABASE_URL` | Адрес PostgreSQL. Если задан, база там, а не в файле |
| `Moderators` | `Moderators__0`, `Moderators__1` | Имена тех, кто может удалять чужие комментарии |
| `Limits:AuthPerMinute` | `Limits__AuthPerMinute` | Сколько попыток входа в минуту с одного адреса |
| `Limits:CommentsPerMinute` | `Limits__CommentsPerMinute` | Сколько комментариев в минуту от одного человека |
| `ForwardedHeaders:ForwardedForHeaderName` | `ForwardedHeaders__ForwardedForHeaderName` | В каком заголовке хостинг передаёт адрес посетителя. Обычно `X-Forwarded-For` |

### Когда меняются классы

Поменяли класс, который хранится в базе, добавьте миграцию. Для каждой базы своя:

```sh
cd server
dotnet tool restore
dotnet build
dotnet ef migrations add Название --project Kurogane --context Db -o Data/Migrations/Sqlite
dotnet ef migrations add Название --project Kurogane --context PostgresDb -o Data/Migrations/Postgres -- --DATABASE_URL Host=localhost
```

Применятся они сами при следующем запуске. Если миграцию забыть, об этом скажет тест.

## Проверки

```sh
cd server && dotnet test          # сервер: настоящие запросы к настоящей базе

npm install --no-save playwright && npx playwright install chromium
node tests/server.cjs             # сайт с сервером глазами зрителя, на телефоне и компьютере
node tests/flow.cjs               # сайт без сервера
```

То же самое GitHub делает после каждой отправки кода, и ещё раз прогоняет тесты сервера на PostgreSQL.

## Где сайт живёт

На [Railway](https://railway.com), карта для этого не нужна. Первый месяц там пробный. Когда он закончится, сайт остановится: на [странице тарифов](https://railway.com/workspace/plans) выберите [бесплатный](https://docs.railway.com/pricing/free-plan) и запустите сайт снова.

Как запустить такой же:

1. Войдите в Railway через GitHub и создайте проект из этого репозитория. Railway соберёт сайт по `Dockerfile`.
2. Подключите к сервису диск (Volume) с путём `/data`. На нём лежит файл базы, без диска она пропадёт при первом же обновлении.
3. Добавьте переменные:

   | Переменная | Зачем |
   | --- | --- |
   | `RAILWAY_RUN_UID=0` | Диск принадлежит администратору, иначе сервер не сможет в него писать |
   | `PORT=8080` | На каком порту сервер ждёт запросы |
   | `ForwardedHeaders__ForwardedForHeaderName=X-Real-Ip` | Здесь Railway передаёт адрес посетителя |

4. В настройках сервиса создайте адрес для порта 8080 и укажите `/health` для проверки, что сервер запустился.

Чтобы удалять чужие комментарии, зарегистрируйтесь на сайте и добавьте переменную `Moderators__0` со своим именем.

Образ подойдёт и любому другому хостингу с Docker. Если хранить файлы там негде, задайте `DATABASE_URL` с адресом PostgreSQL.

Версию без сервера бесплатно держит сам GitHub: **Settings → Pages → Source → GitHub Actions**, адрес будет `whiskaskorn.github.io/kurogane`.

## Что вымышлено

Студии озвучки и расписание, а без сервера ещё и комментарии. Вместо серий играет один демо-ролик: чужих видео здесь нет. Постеров в репозитории тоже нет, они принадлежат правообладателям и скачиваются при сборке.

## Откуда взято

Данные и постеры: [AniList](https://anilist.co). Шрифты Alegreya и Alegreya Sans, знак 鉄 из шрифта Yuji Mai, все под лицензией SIL OFL. Замок, путник и ролик сделаны для этого сайта.
