// Состояние зрителя: кто он, что смотрел, что выбрал. Читается сразу, без ожидания.
// У гостя и на сайте без сервера всё лежит в localStorage. У вошедшего здесь копия его профиля,
// а каждая перемена уходит на сервер через очередь из sync.js.
import { server } from './server.js';
import { titles, byId, dubById, dubs, ready } from './data.js';
import { lang } from './i18n.js';
import { save } from './sync.js';

// ---------- где лежит ----------
export const local = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('z.' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('z.' + k, JSON.stringify(v));
    } catch {}
  },
  drop(k) {
    try {
      localStorage.removeItem('z.' + k);
    } catch {}
  },
};
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
// Без сервера новый зритель видит пример: иначе не на что посмотреть
const SAMPLE = {
  progress: {
    berserk: { ep: 12, pos: 0.62, at: 3 },
    frieren: { ep: 14, pos: 0.2, at: 2 },
    dungeon: { ep: 5, pos: 0.85, at: 1 },
  },
  watched: { berserk: range(11), frieren: range(13), dungeon: range(4), spice: range(13) },
  list: {
    berserk: 'watching',
    frieren: 'watching',
    dungeon: 'watching',
    mushoku: 'planned',
    vinland: 'planned',
    spice: 'done',
  },
  rating: { spice: 9 },
};
let profile = null; // копия профиля вошедшего. Ключи те же, что в localStorage
const read = (k, d) => (profile ? profile[k] : local.get(k, server ? null : SAMPLE[k])) ?? d;
const write = (k, v) => {
  if (profile) profile[k] = v;
  else local.set(k, v);
};
// Одна запись в словаре «id аниме: значение»
const put = (k, id, v) => {
  const all = read(k, {});
  if (v) all[id] = v;
  else delete all[id];
  write(k, all);
};

// ---------- кто смотрит ----------
export const user = {
  get: () => (server ? profile?.user : local.get('user')) ?? null,
  // Следующий герб
  turn() {
    const u = user.get();
    write('user', { ...u, turn: (u.turn || 0) + 1 });
    saveSettings();
  },
};
export const settings = {
  get: () => ({ autoNext: true, autoSkip: false, ...read('settings', {}) }),
  set(k, v) {
    write('settings', { ...settings.get(), [k]: v });
    saveSettings();
  },
};
export const voice = {
  get: () => dubById(read('voice', null))?.id ?? null,
  set(v) {
    write('voice', v);
    saveSettings();
  },
  // порядок предпочтений: выбранная, на языке сайта, оригинал, остальные
  order: (a) => {
    const w = (d) => (d === voice.get() ? 0 : dubById(d).lang === lang ? 1 : d === 'orig' ? 2 : 3);
    return [...a.dubs].sort((x, y) => w(x) - w(y) || dubs.indexOf(dubById(x)) - dubs.indexOf(dubById(y)));
  },
  best: (a, ep = 1) => voice.order(a).find((d) => ready(a, d) >= ep) ?? 'orig',
};
const saveSettings = () =>
  profile && save('settings', 'me', { turn: user.get().turn, voice: voice.get(), ...settings.get() });

// ---------- что смотрел ----------
export const STATUS = ['watching', 'planned', 'done', 'dropped'];
export const list = {
  all: () => read('list', {}),
  get: (id) => list.all()[id],
  set(id, status) {
    put('list', id, status);
    if (profile) save(id + ' status', `library/${id}/status`, { status: status || null });
  },
};
export const rating = {
  get: (id) => read('rating', {})[id],
  set(id, n) {
    put('rating', id, n);
    if (profile) save(id + ' rating', `library/${id}/rating`, { rating: n || null });
  },
};
// Где остановились: { ep, pos: доля серии, at: когда }
export const progress = {
  all: () =>
    Object.entries(read('progress', {}))
      .filter(([id]) => byId(id))
      .sort((a, b) => b[1].at - a[1].at),
  get: (id) => read('progress', {})[id],
};
// Какие серии досмотрены
export const watched = {
  get: (id) => new Set(read('watched', {})[id]),
  share: (a) => {
    const s = watched.get(a.id),
      p = progress.get(a.id);
    return Math.min(1, (s.size + (p && !s.has(p.ep) ? p.pos : 0)) / a.eps);
  },
  total: () => titles.reduce((n, a) => n + watched.get(a.id).size, 0),
};

const CREDITS = 0.9; // с этого места серия досмотрена: дальше титры
// Зритель дошёл до этого места. Полка меняется сама, правило то же, что на сервере в LibraryEntry.Watch.
// Возвращает true, если досмотрена новая серия или сменилась полка.
export function watch(a, ep, pos, stopped) {
  const before = watched.get(a.id).size + (list.get(a.id) ?? '');
  put('progress', a.id, { ep, pos, at: Date.now() });

  const finished = pos > CREDITS,
    seen = watched.get(a.id);
  if (finished)
    put(
      'watched',
      a.id,
      [...seen.add(ep)].sort((x, y) => x - y),
    );

  if (finished && seen.size === a.eps) put('list', a.id, 'done');
  else if (!list.get(a.id) || list.get(a.id) === 'planned') put('list', a.id, 'watching');

  if (profile) save(`${a.id} ${ep}`, `library/${a.id}/progress`, { episode: ep, position: pos }, stopped ? 0 : 10000);
  return before !== seen.size + list.get(a.id);
}
// С какого места открыть серию: досмотренную сначала
export function startOf(a, ep) {
  const p = progress.get(a.id);
  return p?.ep === ep && p.pos <= CREDITS ? p.pos : 0;
}
// С какой серии продолжить: недосмотренная или следующая
export function resume(a) {
  const p = progress.get(a.id);
  if (!p) return { ep: 1, pos: 0, fresh: true };
  return p.pos > CREDITS && p.ep < a.eps ? { ep: p.ep + 1, pos: 0 } : { ep: p.ep, pos: startOf(a, p.ep) };
}
// Недописанный комментарий и поля формы остаются на этом устройстве
export const draft = { get: (k) => local.get('draft.' + k, ''), set: (k, v) => local.set('draft.' + k, v) };

// ---------- профиль с сервера ----------
export function enter(me) {
  profile = {
    user: { name: me.name, turn: me.turn },
    voice: me.voice,
    settings: { autoNext: me.autoNext, autoSkip: me.autoSkip },
    progress: {},
    watched: {},
    list: {},
    rating: {},
  };
  for (const x of me.library) {
    if (x.episode) profile.progress[x.title] = { ep: x.episode, pos: x.position, at: Date.parse(x.at) };
    if (x.watched.length) profile.watched[x.title] = x.watched;
    if (x.status) profile.list[x.title] = x.status;
    if (x.rating) profile.rating[x.title] = x.rating;
  }
}
export const leave = () => (profile = null);
export const snapshot = () => JSON.stringify(profile);

// Что гость успел посмотреть на этом устройстве, в том виде, в каком это принимает сервер
const RECORDS = ['progress', 'watched', 'list', 'rating'];
export const guest = {
  library() {
    const [progress, watched, list, rating] = RECORDS.map((k) => local.get(k, {}));
    const ids = new Set([progress, watched, list, rating].flatMap((x) => Object.keys(x)));
    return [...ids].map((id) => ({
      title: id,
      status: list[id] ?? null,
      rating: rating[id] ?? null,
      episode: progress[id]?.ep ?? null,
      position: progress[id]?.pos ?? 0,
      at: progress[id] ? new Date(progress[id].at).toISOString() : null,
      watched: watched[id] ?? [],
    }));
  },
  clear: () => RECORDS.forEach((k) => local.drop(k)),
};
