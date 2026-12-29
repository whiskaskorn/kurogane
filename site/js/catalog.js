import { titles, moods, dubs, dubById } from './data.js';
import { media } from './media.js';
import { t, lang, epCount, titleCount } from './i18n.js';
import { plate, nm, score, link, $ } from './ui.js';

const clean = { mood: '', genre: '', year: '', dub: '', sort: 'new' };
export const filter = { ...clean };
export const resetFilter = () => Object.assign(filter, clean);
const YEARS = { y90: (y) => y < 2000, y00: (y) => y >= 2000 && y < 2016, y16: (y) => y >= 2016 };
const SORT = {
  new: (a, b) => b.year - a.year,
  old: (a, b) => a.year - b.year,
  top: (a, b) => (media[b.id]?.score || 0) - (media[a.id]?.score || 0),
  short: (a, b) => a.eps - b.eps,
};
const LANG = { uk: 'укр', ru: 'рус', en: 'eng', ja: '日本' };

export function render(v) {
  const genres = [...new Set(titles.flatMap((a) => media[a.id]?.genres || []))].sort((a, b) =>
    t(a).localeCompare(t(b), lang),
  );
  const options = {
    mood: [['', t('allMoods')], ...moods.map((m) => [m, t('m.' + m)])],
    genre: [['', t('anyGenre')], ...genres.map((g) => [g, t(g)])],
    year: [['', t('anyYear')], ...Object.keys(YEARS).map((y) => [y, t(y)])],
    dub: [['', t('anyDub')], ...dubs.map((d) => [d.id, d.name[lang]])],
    sort: [
      ['new', t('sNew')],
      ['top', t('sTop')],
      ['old', t('sOld')],
      ['short', t('sName')],
    ],
  };
  // настоящий <select> лежит поверх слова: на телефоне откроется системный список
  const pick = (k, label) =>
    `<span class="pick"><b></b><select data-k="${k}" aria-label="${label}">${options[k].map(([x, n]) => `<option value="${x}">${n}</option>`).join('')}</select></span>`;
  v.innerHTML = `<section class="page"><h1>${t('catalog')}</h1><p class="ask">${t('show')} ${pick('mood', t('moodsH'))}, ${t('genre')} ${pick('genre', t('genre'))}, ${t('from')} ${pick('year', t('from'))}, ${t('voiced')} ${pick('dub', t('voiced'))}, ${t('first')} ${pick('sort', t('first'))}</p><p class="count" id="count" role="status"></p><div class="grid many" id="cards"></div></section>`;
  const eye = new IntersectionObserver(
    (l) =>
      l.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          eye.unobserve(e.target);
        }
      }),
    { rootMargin: '0px 0px -14% 0px', threshold: 0.3 },
  );
  function draw() {
    v.querySelectorAll('select').forEach((s) => {
      s.value = filter[s.dataset.k];
      s.previousElementSibling.textContent = s.selectedOptions[0].textContent;
    });
    const l = titles
      .filter(
        (a) =>
          (!filter.mood || a.mood === filter.mood) &&
          (!filter.genre || media[a.id]?.genres.includes(filter.genre)) &&
          (!filter.year || YEARS[filter.year](a.year)) &&
          (!filter.dub || a.dubs.includes(filter.dub)),
      )
      .sort(SORT[filter.sort]);
    const dirty = Object.keys(clean).some((k) => k !== 'sort' && filter[k]);
    $('count').innerHTML =
      `${l.length ? titleCount(l.length) : t('emptyF')}${dirty ? ` <button id="reset">${t('reset')}</button>` : ''}`;
    $('cards').innerHTML = l
      .map(
        (a) =>
          `<a href="${link(a.id)}">${plate(a.id)}<span class="ep"><b>${score(a.id) ?? ''}</b></span><strong>${nm(a)}</strong><small>${a.year}, ${a.eps > 1 ? epCount(a.eps) : t('film')}</small><small class="ls">${[...new Set(a.dubs.map((d) => dubById(d).lang))].map((x) => `<span>${LANG[x]}</span>`).join('')}</small></a>`,
      )
      .join('');
    eye.disconnect();
    $('cards')
      .querySelectorAll('a')
      .forEach((x) => eye.observe(x));
  }
  v.onchange = (e) => {
    if (e.target.dataset.k) {
      filter[e.target.dataset.k] = e.target.value;
      draw();
    }
  };
  v.onclick = (e) => {
    if (e.target.id === 'reset') {
      resetFilter();
      draw();
    }
  };
  draw();
  return () => {
    eye.disconnect();
    v.onchange = v.onclick = null;
  };
}
