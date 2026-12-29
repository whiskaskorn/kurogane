// Состояние пользователя. Сейчас localStorage, позже запросы к API с теми же методами.
import { byId, dubById } from './data.js';
import { lang } from './i18n.js';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('z.' + k)) ?? d } catch { return d } };
const write = (k, v) => { try { localStorage.setItem('z.' + k, JSON.stringify(v)) } catch { } };

export const user = { get: () => read('user', null), set: u => write('user', u), clear: () => write('user', null) };

const seed = { berserk: { ep: 12, pos: .62, at: 3 }, frieren: { ep: 14, pos: .2, at: 2 }, dungeon: { ep: 5, pos: .85, at: 1 } };
export const progress = {
  all: () => Object.entries(read('progress', seed)).filter(([id]) => byId(id)).sort((a, b) => b[1].at - a[1].at),
  get: id => read('progress', seed)[id],
  set: (id, ep, pos) => { const p = read('progress', seed); p[id] = { ep, pos, at: Date.now() }; write('progress', p) },
};
export const list = {
  all: () => read('list', { berserk: 'watching', frieren: 'watching', dungeon: 'watching', mushoku: 'planned', vinland: 'planned', spice: 'done' }),
  set: (id, s) => { const l = list.all(); if (s) l[id] = s; else delete l[id]; write('list', l) },
};
export const voice = {
  get: () => dubById(read('voice', null))?.id ?? null, set: v => write('voice', v),
  // выбранная → любая на языке интерфейса → оригинал
  best: a => a.dubs.includes(voice.get()) ? voice.get() : a.dubs.find(d => dubById(d).lang === lang) ?? 'orig',
};
export const sky = { get: () => read('sky', 'auto'), set: v => write('sky', v), now: () => { const s = sky.get(); if (s !== 'auto') return s; const h = new Date().getHours(); return h >= 7 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'dusk' : 'night' } };
export const myComments = { get: id => read('c.' + id, []), set: (id, v) => write('c.' + id, v) };
