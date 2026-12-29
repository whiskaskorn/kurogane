// Состояние пользователя. Сейчас localStorage, позже запросы к API с теми же методами.
import { titles, byId, dubById, dubs, ready } from './data.js';
import { lang } from './i18n.js';
const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('z.' + k)) ?? d;
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem('z.' + k, JSON.stringify(v));
  } catch {}
};
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

export const user = { get: () => read('user', null), set: (u) => write('user', u), clear: () => write('user', null) };
export const settings = {
  get: () => ({ autoNext: true, autoSkip: false, ...read('settings', {}) }),
  set: (k, v) => write('settings', { ...settings.get(), [k]: v }),
};

// Где остановились: { серия, доля серии, когда }
const seedP = {
  berserk: { ep: 12, pos: 0.62, at: 3 },
  frieren: { ep: 14, pos: 0.2, at: 2 },
  dungeon: { ep: 5, pos: 0.85, at: 1 },
};
export const progress = {
  all: () =>
    Object.entries(read('progress', seedP))
      .filter(([id]) => byId(id))
      .sort((a, b) => b[1].at - a[1].at),
  get: (id) => read('progress', seedP)[id],
  set: (id, ep, pos) => {
    const p = read('progress', seedP);
    p[id] = { ep, pos, at: Date.now() };
    write('progress', p);
  },
};
// Какие серии досмотрены
const seedW = { berserk: range(11), frieren: range(13), dungeon: range(4), spice: range(13) };
export const watched = {
  get: (id) => new Set(read('watched', seedW)[id] ?? []),
  set: (id, eps) => {
    const w = read('watched', seedW);
    w[id] = [...eps].sort((a, b) => a - b);
    write('watched', w);
  },
  add: (id, ep) => {
    const s = watched.get(id);
    s.add(ep);
    watched.set(id, s);
  },
  share: (a) => {
    const s = watched.get(a.id),
      p = progress.get(a.id);
    return Math.min(1, (s.size + (p && !s.has(p.ep) ? p.pos : 0)) / a.eps);
  },
  total: () => titles.reduce((n, a) => n + watched.get(a.id).size, 0),
};
// С какой серии продолжить: недосмотренная или следующая
export function resume(a) {
  const p = progress.get(a.id);
  if (!p) return { ep: 1, pos: 0, fresh: true };
  return p.pos >= 0.92 && p.ep < a.eps ? { ep: p.ep + 1, pos: 0 } : { ep: p.ep, pos: p.pos >= 0.92 ? 0 : p.pos };
}
export const STATUS = ['watching', 'planned', 'done', 'dropped'];
export const list = {
  all: () =>
    read('list', {
      berserk: 'watching',
      frieren: 'watching',
      dungeon: 'watching',
      mushoku: 'planned',
      vinland: 'planned',
      spice: 'done',
    }),
  get: (id) => list.all()[id],
  set: (id, s) => {
    const l = list.all();
    if (s) l[id] = s;
    else delete l[id];
    write('list', l);
  },
};
export const rating = {
  get: (id) => read('rating', { spice: 9 })[id],
  set: (id, n) => {
    const r = read('rating', { spice: 9 });
    if (n) r[id] = n;
    else delete r[id];
    write('rating', r);
  },
};
export const voice = {
  get: () => dubById(read('voice', null))?.id ?? null,
  set: (v) => write('voice', v),
  // порядок предпочтений: выбранная, на языке сайта, оригинал, остальные
  order: (a) => {
    const w = (d) => (d === voice.get() ? 0 : dubById(d).lang === lang ? 1 : d === 'orig' ? 2 : 3);
    return [...a.dubs].sort((x, y) => w(x) - w(y) || dubs.indexOf(dubById(x)) - dubs.indexOf(dubById(y)));
  },
  best: (a, ep = 1) => voice.order(a).find((d) => ready(a, d) >= ep) ?? 'orig',
};
export const myComments = { get: (id) => read('c.' + id, []), set: (id, v) => write('c.' + id, v) };
export const likes = {
  has: (k) => read('likes', []).includes(k),
  toggle: (k) => {
    const l = read('likes', []);
    write('likes', l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);
  },
};
export const draft = { get: (k) => read('draft.' + k, ''), set: (k, v) => write('draft.' + k, v) };
