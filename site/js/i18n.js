// Интерфейсные строки. Порядок в массиве: uk, ru, en.
const S = {
  home: ['Головна', 'Главная', 'Home'],
  mylist: ['Список', 'Список', 'List'],
  today: ['сьогодні', 'сегодня', 'today'],
  close: ['Закрити', 'Закрыть', 'Close'],
  min: ['хв', 'мин', 'min'],
  removeList: ['Прибрати зі списку', 'Убрать из списка', 'Remove from list'],
  popular: ['Часто шукають', 'Часто ищут', 'Popular searches'],
  catalog: ['Каталог', 'Каталог', 'Catalogue'],
  schedule: ['Розклад', 'Расписание', 'Schedule'],
  profile: ['Профіль', 'Профиль', 'Profile'],
  login: ['Увійти', 'Войти', 'Sign in'],
  search: ['Знайти аніме', 'Найти аниме', 'Find an anime'],
  noResults: [
    'Нічого не знайшли. Спробуйте оригінальну назву.',
    'Ничего не нашли. Попробуйте оригинальное название.',
    'Nothing found. Try the original title.',
  ],
  newEps: ['Нові серії', 'Новые серии', 'New episodes'],
  continue: ['Продовжити перегляд', 'Продолжить просмотр', 'Continue watching'],
  moodsH: ['Куди вирушимо', 'Куда отправимся', 'Where to next'],
  'm.swords': ['Мечі та прокляття', 'Мечи и проклятия', 'Swords and curses'],
  'm.road': ['Довга дорога', 'Долгая дорога', 'The long road'],
  'm.worlds': ['Інші світи', 'Другие миры', 'Other worlds'],
  'm.depths': ['Морок і глибини', 'Мрак и глубины', 'Darkness and depths'],
  voiceH: ['Ваша озвучка', 'Ваша озвучка', 'Your dub'],
  voiceP: [
    'Оберіть голос, до якого звикли. Плеєр вмикатиме його першим, а якщо його немає, запропонує найближчий вашою мовою.',
    'Выберите голос, к которому привыкли. Плеер будет включать его первым, а если его нет, предложит ближайший на вашем языке.',
    'Pick the voices you’re used to. The player will start with them, or with the closest match in your language.',
  ],
  'l.uk': ['українська', 'украинский', 'Ukrainian'],
  'l.ru': ['російська', 'русский', 'Russian'],
  'l.en': ['англійська', 'английский', 'English'],
  'l.ja': ['японська', 'японский', 'Japanese'],
  show: ['Показати', 'Показать', 'Show'],
  from: ['роки', 'годы', 'years'],
  voiced: ['озвучка', 'озвучка', 'dub'],
  first: ['спершу', 'сначала', 'sorted by'],
  allMoods: ['усі світи', 'все миры', 'every world'],
  anyYear: ['будь-які', 'любые', 'any'],
  anyDub: ['будь-яка', 'любая', 'any'],
  y90: ['до 2000', 'до 2000', 'before 2000'],
  y00: ['2000–2015', '2000–2015', '2000–2015'],
  y16: ['з 2016', 'с 2016', '2016 onwards'],
  sNew: ['новіші', 'новые', 'newest'],
  sOld: ['старіші', 'старые', 'oldest'],
  sName: ['коротші', 'короткие', 'shortest'],
  reset: ['Скинути фільтри', 'Сбросить фильтры', 'Reset filters'],
  emptyF: ['За такими умовами нічого немає.', 'По таким условиям ничего нет.', 'Nothing matches these filters.'],
  watch: ['Дивитися', 'Смотреть', 'Watch'],
  addList: ['До списку', 'В список', 'Add to list'],
  watching: ['Дивлюся', 'Смотрю', 'Watching'],
  planned: ['Заплановано', 'В планах', 'Planned'],
  done: ['Переглянуто', 'Просмотрено', 'Completed'],
  dropped: ['Покинуто', 'Брошено', 'Dropped'],
  chooseDub: ['Озвучка', 'Озвучка', 'Dub'],
  episodes: ['Серії', 'Серии', 'Episodes'],
  sub: ['субтитри', 'субтитры', 'subtitles'],
  play: ['Грати', 'Воспроизвести', 'Play'],
  pause: ['Пауза', 'Пауза', 'Pause'],
  mute: ['Звук', 'Звук', 'Sound'],
  full: ['На весь екран', 'На весь экран', 'Full screen'],
  next: ['Наступна серія', 'Следующая серия', 'Next episode'],
  speed: ['Швидкість', 'Скорость', 'Speed'],
  seek: ['Перемотування', 'Перемотка', 'Seek'],
  comments: ['Коментарі', 'Комментарии', 'Comments'],
  write: ['Що думаєте про серію?', 'Что думаете о серии?', 'What did you think of the episode?'],
  send: ['Надіслати', 'Отправить', 'Post'],
  spoiler: ['Це спойлер', 'Это спойлер', 'Contains spoilers'],
  reveal: ['Спойлер. Показати', 'Спойлер. Показать', 'Spoiler. Show it'],
  justNow: ['щойно', 'только что', 'just now'],
  remove: ['Видалити', 'Удалить', 'Delete'],
  loginToComment: ['Увійдіть, щоб коментувати', 'Войдите, чтобы комментировать', 'Sign in to comment'],
  similar: ['Схоже', 'Похожее', 'More like this'],
  signIn: ['Вхід', 'Вход', 'Sign in'],
  signUp: ['Реєстрація', 'Регистрация', 'Create an account'],
  nick: ['Ім’я', 'Имя', 'Name'],
  email: ['Пошта', 'Почта', 'Email'],
  pass: ['Пароль', 'Пароль', 'Password'],
  passHint: ['Щонайменше 8 символів', 'Не меньше 8 символов', 'At least 8 characters'],
  doIn: ['Увійти', 'Войти', 'Sign in'],
  doUp: ['Створити профіль', 'Создать профиль', 'Create account'],
  toUp: ['Ще немає профілю? Створити', 'Ещё нет профиля? Создать', 'No account yet? Create one'],
  toIn: ['Уже є профіль? Увійти', 'Уже есть профиль? Войти', 'Already have an account? Sign in'],
  authDemo: [
    'Поки це макет: пароль нікуди не надсилається і не зберігається.',
    'Пока это макет: пароль никуда не отправляется и не сохраняется.',
    'This is still a mock-up: your password isn’t sent or stored anywhere.',
  ],
  errEmail: ['Перевірте адресу пошти', 'Проверьте адрес почты', 'Check the email address'],
  errNick: ['Від 2 до 24 символів', 'От 2 до 24 символов', 'Use 2 to 24 characters'],
  errNickMarks: [
    'Букви, цифри, пробіл, крапка, дефіс і підкреслення',
    'Буквы, цифры, пробел, точка, дефис и подчёркивание',
    'Letters, digits, spaces, dots, hyphens and underscores',
  ],
  takenNick: ['Це ім’я вже зайняте', 'Это имя уже занято', 'That name is taken'],
  takenEmail: [
    'На цю пошту вже є профіль',
    'На эту почту уже есть профиль',
    'There’s already an account with this email',
  ],
  errLogin: ['Пошта або пароль не підійшли', 'Почта или пароль не подошли', 'Wrong email or password'],
  whyIn: [
    'Список і прогрес будуть на всіх ваших пристроях, а під серіями можна буде писати.',
    'Список и прогресс будут на всех ваших устройствах, а под сериями можно будет писать.',
    'Your list and progress follow you to every device, and you can join the comments.',
  ],
  moved: ['Ваш список тепер у профілі', 'Ваш список теперь в профиле', 'Your list is now in your account'],
  // связь с сервером
  errLoad: ['Сайт не завантажився', 'Сайт не загрузился', 'The site didn’t load'],
  errNet: [
    'Немає зв’язку із сервером. Спробуйте ще раз.',
    'Нет связи с сервером. Попробуйте ещё раз.',
    'Can’t reach the server. Try again.',
  ],
  errMany: [
    'Забагато спроб. Зачекайте хвилину.',
    'Слишком много попыток. Подождите минуту.',
    'Too many attempts. Wait a minute.',
  ],
  errOther: [
    'Щось пішло не так. Спробуйте ще раз.',
    'Что-то пошло не так. Попробуйте ещё раз.',
    'Something went wrong. Try again.',
  ],
  notSaved: [
    'Не вдалося зберегти. Спробуємо ще раз, коли з’явиться зв’язок.',
    'Не удалось сохранить. Попробуем ещё раз, когда появится связь.',
    'Couldn’t save that. We’ll try again once you’re back online.',
  ],
  signedOut: [
    'Ви вийшли з профілю. Увійдіть ще раз.',
    'Вы вышли из профиля. Войдите ещё раз.',
    'You’ve been signed out. Sign in again.',
  ],
  logout: ['Вийти', 'Выйти', 'Sign out'],
  emptyList: [
    'Тут поки порожньо. Додайте щось із каталогу.',
    'Здесь пока пусто. Добавьте что-нибудь из каталога.',
    'Nothing here yet. Add something from the catalogue.',
  ],
  settings: ['Налаштування', 'Настройки', 'Settings'],
  notFound: ['Такого аніме в каталозі немає', 'Такого аниме в каталоге нет', 'That anime isn’t in the catalogue'],
  toCatalog: ['До каталогу', 'В каталог', 'Go to the catalogue'],
  foot: [
    'Навчальний проєкт. Дані й постери: AniList. Озвучки, розклад і коментарі вигадані.',
    'Учебный проект. Данные и постеры: AniList. Озвучки, расписание и комментарии вымышлены.',
    'A learning project. Data and posters: AniList. The dubs, schedule and comments are invented.',
  ],
  footServer: [
    'Навчальний проєкт. Дані й постери: AniList. Озвучки й розклад вигадані.',
    'Учебный проект. Данные и постеры: AniList. Озвучки и расписание вымышлены.',
    'A learning project. Data and posters: AniList. The dubs and schedule are invented.',
  ],
  // страница аниме и плеер
  of: ['з', 'из', 'of'],
  film: ['фільм', 'фильм', 'film'],
  prevEp: ['Попередня серія', 'Предыдущая серия', 'Previous episode'],
  back10: ['Назад на 10 секунд', 'Назад на 10 секунд', 'Back 10 seconds'],
  fwd10: ['Вперед на 10 секунд', 'Вперёд на 10 секунд', 'Forward 10 seconds'],
  pip: ['Картинка в картинці', 'Картинка в картинке', 'Picture in picture'],
  volume: ['Гучність', 'Громкость', 'Volume'],
  skipOp: ['Пропустити заставку', 'Пропустить заставку', 'Skip opening'],
  nextIn: ['Наступна серія через', 'Следующая серия через', 'Next episode in'],
  playNow: ['Увімкнути', 'Включить', 'Play now'],
  cancel: ['Скасувати', 'Отмена', 'Cancel'],
  again: ['Дивитися ще раз', 'Смотреть ещё раз', 'Watch again'],
  errVideo: ['Відео не завантажилось', 'Видео не загрузилось', 'The video didn’t load'],
  retry: ['Спробувати ще раз', 'Попробовать ещё раз', 'Try again'],
  allEps: ['усі серії', 'все серии', 'all episodes'],
  upTo: ['до серії', 'до серии', 'up to episode'],
  notYet: [
    'Серія {n} в озвучці «{d}» ще не вийшла',
    'Серия {n} в озвучке «{d}» ещё не вышла',
    'Episode {n} isn’t out in the {d} dub yet',
  ],
  notYetP: [
    'Можна подивитися її в іншій озвучці. Ваш вибір для решти серій не зміниться.',
    'Можно посмотреть её в другой озвучке. Ваш выбор для остальных серий не изменится.',
    'You can watch it in another dub. Your choice for the other episodes stays the same.',
  ],
  trailer: ['Трейлер', 'Трейлер', 'Trailer'],
  rate: ['Оцінити', 'Оценить', 'Rate'],
  yourScore: ['Ваша оцінка', 'Ваша оценка', 'Your score'],
  removeScore: ['Прибрати оцінку', 'Убрать оценку', 'Remove score'],
  about: ['Про аніме', 'Об аниме', 'About'],
  year: ['Рік', 'Год', 'Year'],
  studio: ['Студія', 'Студия', 'Studio'],
  genres: ['Жанри', 'Жанры', 'Genres'],
  length: ['Серія триває', 'Длина серии', 'Episode length'],
  filmLength: ['Триває', 'Длится', 'Length'],
  cEp: ['До серії', 'К серии', 'Episode'],
  cAll: ['Усі', 'Все', 'All'],
  noComments: [
    'Про цю серію ще ніхто не написав.',
    'Об этой серии ещё никто не написал.',
    'Nobody has written about this episode yet.',
  ],
  noTalk: [
    'Тут ще ніхто не написав. Почніть розмову.',
    'Здесь ещё никто не написал. Начните разговор.',
    'Nobody has written here yet. Start the conversation.',
  ],
  more: ['Показати ще', 'Показать ещё', 'Show more'],
  removeQ: ['Видалити коментар?', 'Удалить комментарий?', 'Delete this comment?'],
  loginToLike: [
    'Увійдіть, щоб відзначати коментарі',
    'Войдите, чтобы отмечать комментарии',
    'Sign in to like comments',
  ],
  tooFast: [
    'Забагато коментарів поспіль. Зачекайте хвилину.',
    'Слишком много комментариев подряд. Подождите минуту.',
    'Too many comments in a row. Wait a minute.',
  ],
  like: ['Подобається', 'Нравится', 'Like'],
  cHint: [
    'Напишіть час, наприклад 0:20, і він стане посиланням на момент.',
    'Напишите время, например 0:20, и оно станет ссылкой на момент.',
    'Type a time like 0:20 and it becomes a link to that moment.',
  ],
  // каталог и расписание
  genre: ['жанр', 'жанр', 'genre'],
  anyGenre: ['будь-який', 'любой', 'any'],
  sTop: ['найкращі', 'лучшие', 'top rated'],
  week: ['Розклад тижня', 'Расписание недели', 'This week'],
  coming: ['чекаємо', 'ждём', 'coming'],
  // список и профиль
  myList: ['Мій список', 'Мой список', 'My list'],
  listP: [
    'Обкладинка набирає колір разом із переглядом.',
    'Обложка набирает цвет вместе с просмотром.',
    'A cover fills with colour as you watch.',
  ],
  toEp: ['Серія', 'Серия', 'Episode'],
  toFilm: ['Дивитися', 'Смотреть', 'Watch'],
  move: ['Статус', 'Статус', 'Status'],
  seen: ['Переглянуто', 'Просмотрено', 'Watched'],
  crest: ['Інший герб', 'Другой герб', 'Another crest'],
  crestP: ['Герб складено за вашим ім’ям.', 'Герб составлен по вашему имени.', 'Your crest is drawn from your name.'],
  autoNext: ['Вмикати наступну серію', 'Включать следующую серию', 'Play the next episode'],
  autoSkip: ['Пропускати заставки', 'Пропускать заставки', 'Skip openings'],
  byLang: ['Мовою сайту', 'На языке сайта', 'In the site’s language'],
  guestP: [
    'Увійдіть, щоб писати коментарі. Список і прогрес працюють і без входу.',
    'Войдите, чтобы писать комментарии. Список и прогресс работают и без входа.',
    'Sign in to comment. Your list and progress work without an account.',
  ],
  myWords: ['Ваші коментарі', 'Ваши комментарии', 'Your comments'],
  noWords: ['Ви ще нічого не написали.', 'Вы пока ничего не написали.', 'You haven’t written anything yet.'],
  passNew: ['Змінити пароль', 'Сменить пароль', 'Change password'],
  passNow: ['Поточний пароль', 'Текущий пароль', 'Current password'],
  passNext: ['Новий пароль', 'Новый пароль', 'New password'],
  passDone: [
    'Пароль змінено. На інших пристроях треба увійти знову.',
    'Пароль сменён. На других устройствах нужно войти заново.',
    'Password changed. Other devices will need to sign in again.',
  ],
  errPass: ['Пароль не підійшов', 'Пароль не подошёл', 'Wrong password'],
  save: ['Зберегти', 'Сохранить', 'Save'],
  drop: ['Видалити профіль', 'Удалить профиль', 'Delete account'],
  dropP: [
    'Список, оцінки, прогрес і коментарі зникнуть назавжди.',
    'Список, оценки, прогресс и комментарии исчезнут навсегда.',
    'Your list, scores, progress and comments will be gone for good.',
  ],
  dropDo: ['Видалити назавжди', 'Удалить навсегда', 'Delete for good'],
  dropDone: ['Профіль видалено', 'Профиль удалён', 'Account deleted'],
  // жанры AniList
  Action: ['бойовик', 'экшен', 'action'],
  Adventure: ['пригоди', 'приключения', 'adventure'],
  Drama: ['драма', 'драма', 'drama'],
  Fantasy: ['фентезі', 'фэнтези', 'fantasy'],
  Horror: ['жахи', 'ужасы', 'horror'],
  Supernatural: ['надприродне', 'сверхъестественное', 'supernatural'],
  Mecha: ['меха', 'меха', 'mecha'],
  Romance: ['романтика', 'романтика', 'romance'],
  'Sci-Fi': ['фантастика', 'фантастика', 'sci-fi'],
  'Slice of Life': ['повсякденність', 'повседневность', 'slice of life'],
  Mystery: ['детектив', 'детектив', 'mystery'],
  Psychological: ['психологія', 'психология', 'psychological'],
  Thriller: ['трилер', 'триллер', 'thriller'],
  Ecchi: ['еччі', 'этти', 'ecchi'],
  Comedy: ['комедія', 'комедия', 'comedy'],
};
const DAYS = {
  uk: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};
export const LANGS = ['uk', 'ru', 'en'];
const store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
const guess = (navigator.languages || []).map((l) => l.slice(0, 2)).find((l) => LANGS.includes(l));
export let lang = LANGS.includes(store.get('z.lang')) ? store.get('z.lang') : guess || 'uk';
export let days = DAYS[lang];
export function setLang(l) {
  lang = l;
  days = DAYS[l];
  store.set('z.lang', l);
}
// t('notYet', { n: 3 }) подставляет значения вместо {n}
export const t = (k, v) => {
  const s = S[k]?.[LANGS.indexOf(lang)] ?? k;
  return v ? s.replace(/\{(\w+)\}/g, (_, x) => v[x]) : s;
};
const plural = (n, uk, ru, en) => {
  const w = { uk, ru, en }[lang],
    c = new Intl.PluralRules(lang).select(n);
  return `${n} ${lang === 'en' ? w[c === 'one' ? 0 : 1] : w[c === 'one' ? 0 : c === 'few' ? 1 : 2]}`;
};
export const hours = (n) => plural(n, ['година', 'години', 'годин'], ['час', 'часа', 'часов'], ['hour', 'hours']);
export const dayName = (i) => {
  const s = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2024, 0, 1 + i)),
  );
  return s[0].toUpperCase() + s.slice(1);
};
// «5 мин. назад», через двое суток дата
export function ago(at) {
  const d = new Date(at),
    m = Math.round((Date.now() - d) / 6e4),
    f = new Intl.RelativeTimeFormat(lang, { style: 'short' });
  if (m < 1) return t('justNow');
  if (m < 60) return f.format(-m, 'minute');
  if (m < 48 * 60) return f.format(-Math.floor(m / 60), 'hour');
  const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year }).format(d);
}
export const epCount = (n) =>
  plural(n, ['серія', 'серії', 'серій'], ['серия', 'серии', 'серий'], ['episode', 'episodes']);
export const titleCount = (n) =>
  plural(n, ['тайтл', 'тайтли', 'тайтлів'], ['тайтл', 'тайтла', 'тайтлов'], ['title', 'titles']);
// «12 серия», по-английски «Episode 12»
export const epNo = (n) => (lang === 'en' ? `Episode ${n}` : `${n} ${lang === 'uk' ? 'серія' : 'серия'}`);
export const epTag = (n) => (lang === 'en' ? `ep. <b>${n}</b>` : `<b>${n}</b> ${lang === 'uk' ? 'серія' : 'серия'}`);
export const minLeft = (n) => ({ uk: `лишилось ${n} хв`, ru: `осталось ${n} мин`, en: `${n} min left` })[lang];
export function apply(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-t]').forEach((e) => (e.textContent = t(e.dataset.t)));
  root.querySelectorAll('[data-ta]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.ta)));
  root.querySelectorAll('[data-tp]').forEach((e) => (e.placeholder = t(e.dataset.tp)));
}
