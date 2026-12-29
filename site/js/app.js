// Оболочка сайта и маршруты вида #catalog, #anime-berserk-12
import { titles, byId, featured } from './data.js';
import { t, lang, LANGS, setLang, epCount, apply } from './i18n.js';
import { $, icon, plate, nm, score, link, closeSheet, ask } from './ui.js';
import { defs } from './crest.js';
import * as home from './home.js';
import * as catalog from './catalog.js';
import * as schedule from './schedule.js';
import * as list from './list.js';
import * as profile from './profile.js';
import * as anime from './anime.js';

const pages = { home, catalog, schedule, mylist: list, profile, login: profile };
const view = $('view');
$('defs').innerHTML = defs;
let leave,
  now = null,
  clicked = true;
const scrolls = {};
history.scrollRestoration = 'manual';

function shell(name) {
  apply();
  $('langs').innerHTML = LANGS.map(
    (l) =>
      `<button data-lang="${l}" lang="${l}" ${l === lang ? 'aria-current="true"' : ''}>${{ uk: 'укр', ru: 'рус', en: 'eng' }[l]}</button>`,
  ).join('');
  $('tabs').innerHTML = ['home', 'catalog', 'schedule', 'mylist', 'profile']
    .map(
      (k) =>
        `<a href="#${k}" ${k === name || (k === 'profile' && name === 'login') ? 'aria-current="page"' : ''}>${icon(k)}<span>${t(k)}</span></a>`,
    )
    .join('');
}
function route(fresh = true) {
  const h = location.hash.slice(1),
    m = h.match(/^anime-([a-z]+)(?:-(\d+))?$/),
    name = m ? 'anime' : pages[h] ? h : 'home';
  leave?.();
  closeSheet();
  if ($('searchBox').open) $('searchBox').close();
  document.body.dataset.page = name;
  shell(name);
  leave = m ? anime.render(view, { id: m[1], ep: +m[2] || 0 }) : pages[name].render(view, { fresh });
  document.title =
    (m && byId(m[1]) ? nm(byId(m[1])) : name === 'home' ? '' : t(name)) + (name === 'home' ? '' : ' · ') + 'Kurogane';
}
addEventListener(
  'scroll',
  () => {
    if (now !== null) scrolls[now] = scrollY;
  },
  { passive: true },
);
addEventListener('hashchange', () => {
  const back = !clicked;
  clicked = false;
  now = null;
  route(!back);
  now = location.hash;
  scrollTo({ top: back ? scrolls[now] || 0 : 0, behavior: 'instant' });
  if (!back) view.focus({ preventScroll: true });
});

/* ---------- поиск ---------- */
const box = $('searchBox'),
  q = $('q'),
  norm = (s) => s.toLowerCase().replaceAll('ё', 'е').replace(/[’'ʼ]/g, '');
function find() {
  const s = norm(q.value.trim()),
    r = s
      ? titles.filter((a) => norm([...Object.values(a.name), a.orig, a.studio].join(' ')).includes(s))
      : featured.map(byId);
  $('found').innerHTML =
    (s ? '' : `<p>${t('popular')}</p>`) +
    (r
      .map(
        (a) =>
          `<a href="${link(a.id)}">${plate(a.id, { size: '-t' })}<span><b>${nm(a)}</b><small>${a.year}, ${a.eps > 1 ? epCount(a.eps) : t('film')}${score(a.id) ? ', ' + score(a.id) : ''}</small></span></a>`,
      )
      .join('') || `<p>${t('noResults')}</p>`);
}
const openSearch = () => {
  q.value = '';
  find();
  box.showModal();
  q.focus();
};
q.addEventListener('input', find);
box.querySelector('form').addEventListener('submit', (e) => {
  if (document.activeElement === q) {
    e.preventDefault();
    if (q.value.trim()) $('found').querySelector('a')?.click();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !e.target.matches('input,textarea,select') && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    openSearch();
  }
});

document.addEventListener(
  'click',
  (e) => {
    if (e.target instanceof HTMLDialogElement) return e.target.close();
    const b = e.target.closest('button,a');
    if (!b) return;
    if (b.id === 'openSearch') openSearch();
    else if (b.dataset.lang) {
      const v = view.querySelector('video');
      ask.play = !!v && !v.paused;
      setLang(b.dataset.lang);
      const y = scrollY;
      route(false);
      scrollTo({ top: y, behavior: 'instant' });
    } else if (b.matches('a[href^="#"]')) {
      clicked = true;
      if (b.getAttribute('href') === (location.hash || '#home')) {
        clicked = false;
        if (box.open) box.close();
        scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  },
  true,
);
route();
now = location.hash;
clicked = false;
