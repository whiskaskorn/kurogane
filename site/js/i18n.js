// Интерфейсные строки. Порядок в массиве: uk, ru, en.
const S = {
  home: ['Головна', 'Главная', 'Home'], mylist: ['Список', 'Список', 'List'], today: ['сьогодні', 'сегодня', 'today'],
  more: ['Уся сторінка', 'Подробнее', 'Details'], close: ['Закрити', 'Закрыть', 'Close'], nextSlide: ['Далі', 'Дальше', 'Next'],
  remains: ['лишилось', 'осталось', 'left'], min: ['хв', 'мин', 'min'], soon: ['Ця сторінка ще в роботі', 'Эта страница ещё в работе', 'This page is still being built'],
  removeList: ['Прибрати зі списку', 'Убрать из списка', 'Remove from list'], popular: ['Часто шукають', 'Часто ищут', 'Popular searches'],
  noEps: ['Цього дня серій немає', 'В этот день серий нет', 'No episodes this day'],
  catalog: ['Каталог', 'Каталог', 'Catalogue'],
  schedule: ['Розклад', 'Расписание', 'Schedule'],
  profile: ['Профіль', 'Профиль', 'Profile'],
  login: ['Увійти', 'Войти', 'Sign in'],
  search: ['Знайти аніме', 'Найти аниме', 'Find an anime'],
  noResults: ['Нічого не знайшли. Спробуйте оригінальну назву.', 'Ничего не нашли. Попробуйте оригинальное название.', 'Nothing found. Try the original title.'],
  language: ['Мова', 'Язык', 'Language'],
  skyLabel: ['Небо', 'Небо', 'Sky'],
  auto: ['За годинником', 'По часам', 'By the clock'],
  day: ['День', 'День', 'Day'], dusk: ['Захід', 'Закат', 'Dusk'], night: ['Ніч', 'Ночь', 'Night'],
  heroLine: ['Аніме з вибором озвучки', 'Аниме с выбором озвучки', 'Anime with your choice of dub'],
  newEps: ['Нові серії', 'Новые серии', 'New episodes'],
  continue: ['Продовжити перегляд', 'Продолжить просмотр', 'Continue watching'],
  episode: ['серія', 'серия', 'episode'],
  moodsH: ['Куди вирушимо', 'Куда отправимся', 'Where to next'],
  'm.swords': ['Мечі та прокляття', 'Мечи и проклятия', 'Swords and curses'],
  'm.road': ['Довга дорога', 'Долгая дорога', 'The long road'],
  'm.worlds': ['Інші світи', 'Другие миры', 'Other worlds'],
  'm.depths': ['Ліси та глибини', 'Леса и глубины', 'Forests and depths'],
  voiceH: ['Ваша озвучка', 'Ваша озвучка', 'Your dub'],
  voiceP: ['Оберіть голос, до якого звикли. Плеєр вмикатиме його першим, а якщо його немає, запропонує найближчий вашою мовою.', 'Выберите голос, к которому привыкли. Плеер будет включать его первым, а если его нет, предложит ближайший на вашем языке.', 'Pick the voices you’re used to. The player will start with them, or with the closest match in your language.'],
  chosen: ['обрано', 'выбрано', 'selected'],
  'l.uk': ['українська', 'украинский', 'Ukrainian'], 'l.ru': ['російська', 'русский', 'Russian'], 'l.en': ['англійська', 'английский', 'English'], 'l.ja': ['японська', 'японский', 'Japanese'],
  show: ['Показати', 'Показать', 'Show'], from: ['роки', 'годы', 'years'], voiced: ['озвучка', 'озвучка', 'dub'], first: ['спершу', 'сначала', 'first'],
  allMoods: ['усі світи', 'все миры', 'every world'], anyYear: ['будь-які', 'любые', 'any'], anyDub: ['будь-яка', 'любая', 'any'],
  y90: ['до 2000', 'до 2000', 'before 2000'], y00: ['2000–2015', '2000–2015', '2000–2015'], y16: ['з 2016', 'с 2016', '2016 onwards'],
  sNew: ['новіші', 'новые', 'newest'], sOld: ['старіші', 'старые', 'oldest'], sName: ['за абеткою', 'по алфавиту', 'A to Z'],
  reset: ['Скинути фільтри', 'Сбросить фильтры', 'Reset filters'],
  emptyF: ['За такими умовами нічого немає.', 'По таким условиям ничего нет.', 'Nothing matches these filters.'],
  watch: ['Дивитися', 'Смотреть', 'Watch'], resume: ['Продовжити із серії', 'Продолжить с серии', 'Resume at episode'],
  addList: ['До списку', 'В список', 'Add to list'],
  watching: ['Дивлюся', 'Смотрю', 'Watching'], planned: ['Заплановано', 'В планах', 'Planned'], done: ['Переглянуто', 'Просмотрено', 'Completed'], dropped: ['Покинуто', 'Брошено', 'Dropped'],
  chooseDub: ['Озвучка', 'Озвучка', 'Dub'], episodes: ['Серії', 'Серии', 'Episodes'], sub: ['субтитри', 'субтитры', 'subtitles'],
  play: ['Грати', 'Воспроизвести', 'Play'], pause: ['Пауза', 'Пауза', 'Pause'], mute: ['Звук', 'Звук', 'Sound'], full: ['На весь екран', 'На весь экран', 'Full screen'], next: ['Наступна серія', 'Следующая серия', 'Next episode'], speed: ['Швидкість', 'Скорость', 'Speed'], seek: ['Перемотування', 'Перемотка', 'Seek'],
  demo: ['Демо-ролик замість серії: справжнє відео підключимо разом із сервером.', 'Демо-ролик вместо серии: настоящее видео подключим вместе с сервером.', 'A demo clip stands in for the episode until the server is connected.'],
  keys: ['Пробіл: пауза. Стрілки: ±5 секунд. F: на весь екран.', 'Пробел: пауза. Стрелки: ±5 секунд. F: на весь экран.', 'Space: pause. Arrows: ±5 seconds. F: full screen.'],
  comments: ['Коментарі', 'Комментарии', 'Comments'], write: ['Що думаєте про серію?', 'Что думаете о серии?', 'What did you think of the episode?'], send: ['Надіслати', 'Отправить', 'Post'], spoiler: ['Це спойлер', 'Это спойлер', 'Contains spoilers'], reveal: ['Спойлер. Показати', 'Спойлер. Показать', 'Spoiler. Show it'], justNow: ['щойно', 'только что', 'just now'], hAgo: ['год тому', 'ч назад', 'h ago'], remove: ['Видалити', 'Удалить', 'Delete'],
  loginToComment: ['Увійдіть, щоб коментувати', 'Войдите, чтобы комментировать', 'Sign in to comment'],
  similar: ['Поруч на мапі', 'Рядом на карте', 'Nearby on the map'],
  signIn: ['Вхід', 'Вход', 'Sign in'], signUp: ['Реєстрація', 'Регистрация', 'Create an account'],
  nick: ['Ім’я', 'Имя', 'Name'], email: ['Пошта', 'Почта', 'Email'], pass: ['Пароль', 'Пароль', 'Password'], passHint: ['Щонайменше 8 символів', 'Не меньше 8 символов', 'At least 8 characters'],
  doIn: ['Увійти', 'Войти', 'Sign in'], doUp: ['Створити профіль', 'Создать профиль', 'Create account'],
  toUp: ['Ще немає профілю? Створити', 'Ещё нет профиля? Создать', 'No account yet? Create one'], toIn: ['Уже є профіль? Увійти', 'Уже есть профиль? Войти', 'Already have an account? Sign in'],
  authDemo: ['Поки це макет: пароль нікуди не надсилається і не зберігається.', 'Пока это макет: пароль никуда не отправляется и не сохраняется.', 'This is still a mock-up: your password isn’t sent or stored anywhere.'],
  errEmail: ['Перевірте адресу пошти', 'Проверьте адрес почты', 'Check the email address'], errNick: ['Потрібно хоча б 2 символи', 'Нужно хотя бы 2 символа', 'Use at least 2 characters'],
  logout: ['Вийти', 'Выйти', 'Sign out'], guest: ['Мандрівник', 'Странник', 'Traveller'],
  emptyList: ['Тут поки порожньо. Додайте щось із каталогу.', 'Здесь пока пусто. Добавьте что-нибудь из каталога.', 'Nothing here yet. Add something from the catalogue.'],
  settings: ['Налаштування', 'Настройки', 'Settings'],
  notFound: ['Такого аніме в каталозі немає', 'Такого аниме в каталоге нет', 'That anime isn’t in the catalogue'], toCatalog: ['До каталогу', 'В каталог', 'Go to the catalogue'],
  foot: ['Навчальний проєкт. Дані й постери: AniList. Озвучки й коментарі вигадані.', 'Учебный проект. Данные и постеры: AniList. Озвучки и комментарии вымышлены.', 'A learning project. Data and posters: AniList. The dubs and comments are invented.'],
};
const DAYS = { uk: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'], ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
export const LANGS = ['uk', 'ru', 'en'];
const store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { } } };
const guess = (navigator.languages || []).map(l => l.slice(0, 2)).find(l => LANGS.includes(l));
export const lang = LANGS.includes(store.get('z.lang')) ? store.get('z.lang') : guess || 'uk';
export const setLang = l => { store.set('z.lang', l); location.reload() };
export const t = k => S[k]?.[LANGS.indexOf(lang)] ?? k;
export const days = DAYS[lang];
// «3 серии», «5 серий»
export function epCount(n) {
  if (lang === 'en') return `${n} episode${n === 1 ? '' : 's'}`;
  const w = lang === 'uk' ? ['серія', 'серії', 'серій'] : ['серия', 'серии', 'серий'];
  const c = new Intl.PluralRules(lang).select(n); return `${n} ${c === 'one' ? w[0] : c === 'few' ? w[1] : w[2]}`;
}
export function titleCount(n) {
  if (lang === 'en') return `${n} title${n === 1 ? '' : 's'}`;
  const w = ['тайтл', lang === 'uk' ? 'тайтли' : 'тайтла', lang === 'uk' ? 'тайтлів' : 'тайтлов'];
  const c = new Intl.PluralRules(lang).select(n); return `${n} ${c === 'one' ? w[0] : c === 'few' ? w[1] : w[2]}`;
}
export function apply(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  root.querySelectorAll('[data-ta]').forEach(e => e.setAttribute('aria-label', t(e.dataset.ta)));
  root.querySelectorAll('[data-tp]').forEach(e => e.placeholder = t(e.dataset.tp));
}
