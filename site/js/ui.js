// Общие кирпичики интерфейса
import { byId, dubById, ready } from './data.js';
import { t, lang } from './i18n.js';
import { list, rating, voice, STATUS } from './store.js';

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const nm = (a) => a.name[lang];
export const score = (id) => (byId(id)?.score ? (byId(id).score / 10).toFixed(1) : null);
export const color = (id) => byId(id)?.color || '#e2dcce';
export const link = (id, ep) => `#anime-${id}${ep ? '-' + ep : ''}`;
// Гравюра лежит снизу, цвет поверх. size: '' постер, '-b' баннер, '-t' миниатюра.
// share от 0 до 1 красит только эту долю картинки
export function plate(id, { size = '', share, eager } = {}) {
  const e = size === '-b' ? '-be' : size === '-t' ? '-te' : '-e',
    l = eager ? '' : ' loading="lazy"';
  const part =
    share === undefined ? '' : ` part" style="--s:${share >= 1 ? 115 : share <= 0 ? -12 : Math.round(share * 100)}%`;
  return `<span class="plate${part}"><img src="img/a/${id}${e}.webp" alt=""${l}><img class="c" src="img/a/${id}${size}.webp" alt=""${l}></span>`;
}
export function toast(s) {
  const e = $('toast');
  e.textContent = s;
  e.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove('on'), 2400);
}

const sheet = $('sheet');
export const closeSheet = () => sheet.open && sheet.close();
export function openSheet(h) {
  closeSheet();
  sheet.innerHTML = h;
  sheet.showModal();
}
// Шторка с вариантами: items = [{ v, b: заголовок, s: пояснение, on: выбран }]
export function choose(title, sub, items, done) {
  openSheet(
    `<h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}<div class="opts">${items.map((x, i) => `<button data-i="${i}" aria-pressed="${!!x.on}"><b>${x.b}</b>${x.s ? `<small>${x.s}</small>` : ''}${x.on ? icon('check') : ''}</button>`).join('')}</div>`,
  );
  sheet.querySelector('.opts').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      sheet.close();
      done(items[b.dataset.i].v);
    }
  };
}
export const dubNote = (a, d) => {
  const x = dubById(d),
    n = ready(a, d);
  return `${t('l.' + x.lang)}${a.eps > 1 ? ', ' + (n >= a.eps ? t('allEps') : `${t('upTo')} ${n}`) : ''}`;
};
export const chooseDub = (a, now, done) =>
  choose(
    t('chooseDub'),
    nm(a),
    voice.order(a).map((d) => ({ v: d, b: dubById(d).name[lang], s: dubNote(a, d), on: d === now })),
    done,
  );
export const chooseList = (id, done) => {
  const s = list.get(id);
  choose(
    t('addList'),
    nm(byId(id)),
    [...STATUS.map((v) => ({ v, b: t(v), on: v === s })), ...(s ? [{ v: '', b: t('removeList') }] : [])],
    (v) => {
      list.set(id, v);
      done?.();
    },
  );
};
export function chooseScore(id, done) {
  const n = rating.get(id);
  openSheet(
    `<h2>${t('yourScore')}</h2><p>${nm(byId(id))}</p><div class="score">${Array.from({ length: 10 }, (_, i) => `<button data-n="${i + 1}" aria-pressed="${n === i + 1}">${i + 1}</button>`).join('')}</div>${n ? `<button class="plain" data-n="0">${t('removeScore')}</button>` : ''}`,
  );
  sheet.onclick = (e) => {
    const b = e.target.closest('[data-n]');
    if (b) {
      sheet.onclick = null;
      sheet.close();
      rating.set(id, +b.dataset.n);
      done?.();
    }
  };
}
sheet.addEventListener('close', () => (sheet.onclick = null));
// Просьбы к следующей странице: включить видео сразу (кнопка «Смотреть»), куда вернуться после входа
export const ask = { play: false, back: null };
