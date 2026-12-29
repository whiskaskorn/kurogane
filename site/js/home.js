import { titles, byId, dubById, featured, schedule, moods, dubs } from './data.js';
import { media } from './media.js';
import { t, lang, LANGS, setLang, days, epCount, titleCount, apply } from './i18n.js';
import { progress, list, voice } from './store.js';

const $ = id => document.getElementById(id);
const icon = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const art = (id, k = '') => `img/a/${id}${k}.webp`;
const nm = a => a.name[lang];
const score = id => media[id]?.score ? (media[id].score / 10).toFixed(1) : null;
// гравюра снизу, цвет проступает поверх
const plate = (id, k = '') => `<span class="plate"><img src="${art(id, k ? '-be' : '-e')}" alt="" loading="lazy"><img class="c" src="${art(id, k)}" alt="" loading="lazy"></span>`;
const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.remove('on'), 2200) };

apply();
$('langs').innerHTML = LANGS.map(l => `<button data-lang="${l}" ${l === lang ? 'aria-current="true"' : ''}>${{ uk: 'укр', ru: 'рус', en: 'eng' }[l]}</button>`).join('');
$('tabs').innerHTML = ['home', 'catalog', 'schedule', 'mylist', 'profile'].map((k, i) => `<a href="${k === 'home' ? './' : k === 'schedule' ? '#new' : '#'}" ${i ? '' : 'aria-current="page"'} ${/home|schedule/.test(k) ? '' : 'data-soon'}>${icon(k)}<span>${t(k)}</span></a>`).join('');

/* ---------- витрина ---------- */
const pick = {}; // озвучка, выбранная для конкретного тайтла
const dubOf = a => pick[a.id] ?? voice.best(a);
let cur = 0, timer;
$('feat').innerHTML = `<div class="stage">${featured.map((id, i) => `<div class="slide" data-i="${i}">${media[id]?.banner ? `<div class="wide">${plate(id, '-b')}</div>` : ''}<div class="tall">${plate(id)}</div></div>`).join('')}</div>
<div class="info" id="info" aria-live="polite"></div>
<div class="reel">${featured.map((id, i) => `<button data-go="${i}" aria-label="${nm(byId(id))}">${plate(id)}<i></i></button>`).join('')}</div>`;
function info() {
  const a = byId(featured[cur]), p = progress.get(a.id), st = list.all()[a.id], d = dubById(dubOf(a));
  $('info').classList.toggle('long', nm(a).length > 16);
  $('info').innerHTML = `<h1>${nm(a)}</h1><p class="orig">${a.orig}</p>
  <p class="meta">${score(a.id) ? `<b>${score(a.id)}</b>` : ''}<span>${a.year}</span><span>${epCount(a.eps)}</span><span>${a.studio}</span></p>
  <p class="about">${a.about[lang]}</p>
  <button class="dub" data-dub="${a.id}">${icon('voice')}<span>${t('chooseDub')}</span><b>${d.name[lang]}</b>${icon('down')}</button>
  <div class="act"><button class="play" data-soon>${icon('play')}${p ? `${p.ep} ${t('episode')}` : t('watch')}</button><button class="add" data-list="${a.id}">${icon(st ? 'check' : 'plus')}${st ? t(st) : t('addList')}</button></div>`;
}
function go(i, user) {
  cur = (i + featured.length) % featured.length;
  document.querySelectorAll('.slide').forEach((s, k) => s.classList.toggle('on', k === cur));
  document.querySelectorAll('.reel button').forEach((s, k) => { s.classList.toggle('on', k === cur); s.setAttribute('aria-current', k === cur) });
  const b = document.querySelector('.reel .on'), r = b.parentElement; r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' });
  document.documentElement.style.setProperty('--c', media[featured[cur]]?.color || '#e2dcce');
  info(); clearTimeout(timer);
  $('feat').classList.toggle('auto', !user && !matchMedia('(prefers-reduced-motion:reduce)').matches);
  if ($('feat').classList.contains('auto')) timer = setTimeout(() => go(cur + 1), 8000);
}
let x0 = null; const stage = $('feat').querySelector('.stage');
stage.addEventListener('pointerdown', e => x0 = e.clientX);
stage.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(cur + (e.clientX < x0 ? 1 : -1), true); x0 = null });
stage.addEventListener('pointercancel', () => x0 = null);

/* ---------- продолжить ---------- */
const cont = progress.all(); $('contBox').hidden = !cont.length;
$('cont').innerHTML = cont.map(([id, p]) => { const a = byId(id); return `<a href="#" data-soon>${plate(id, media[id]?.banner ? '-b' : '')}<span class="go">${icon('play')}</span><i style="--p:${p.pos * 100}%"></i><b>${nm(a)}</b><small>${p.ep} ${t('episode')}, ${t('remains')} ${Math.max(1, Math.round(24 * (1 - p.pos)))} ${t('min')}</small></a>` }).join('');

/* ---------- новые серии ---------- */
const today = (new Date().getDay() + 6) % 7;
$('days').innerHTML = days.map((d, i) => `<button role="tab" data-day="${i}">${d}</button>`).join('');
function day(i) {
  document.querySelectorAll('[data-day]').forEach((b, k) => b.setAttribute('aria-selected', k === i));
  const mine = voice.get();
  $('eps').innerHTML = [...schedule[i]].sort((a, b) => (b[2] === mine) - (a[2] === mine)).map(([id, ep, d]) => `<a href="#" data-soon class="${d === mine ? 'mine' : ''}">${plate(id)}<span class="ep"><b>${ep}</b> ${t('episode')}</span><strong>${nm(byId(id))}</strong><small>${icon('voice')}${dubById(d).name[lang]}</small></a>`).join('');
}

/* ---------- миры ---------- */
$('moods').innerHTML = moods.map(m => { const l = titles.filter(a => a.mood === m); return `<a href="#" data-soon><span class="fan">${l.map(a => plate(a.id)).join('')}</span><b>${t('m.' + m)}</b><small>${titleCount(l.length)}</small></a>` }).join('');

/* ---------- шторки ---------- */
const sheet = $('sheet');
const open = h => { sheet.innerHTML = h; sheet.showModal() };
function dubSheet(id) {
  const a = byId(id), now = dubOf(a);
  open(`<h2>${t('chooseDub')}</h2><p>${nm(a)}</p><div class="opts">${a.dubs.map(dubById).sort((x, y) => (y.lang === lang) - (x.lang === lang)).map(d => `<button data-setdub="${d.id}" data-for="${id}" aria-pressed="${d.id === now}"><b>${d.name[lang]}</b><small>${t('l.' + d.lang)}${d.kind === 'sub' ? ', ' + t('sub') : ''}</small>${d.id === now ? icon('check') : ''}</button>`).join('')}</div>`);
}
function listSheet(id) {
  const st = list.all()[id];
  open(`<h2>${t('addList')}</h2><p>${nm(byId(id))}</p><div class="opts">${['watching', 'planned', 'done', 'dropped'].map(s => `<button data-setlist="${s}" data-for="${id}" aria-pressed="${s === st}"><b>${t(s)}</b>${s === st ? icon('check') : ''}</button>`).join('')}${st ? `<button data-setlist="" data-for="${id}"><b>${t('removeList')}</b></button>` : ''}</div>`);
}

/* ---------- поиск ---------- */
const norm = s => s.toLowerCase().replaceAll('ё', 'е').replace(/[’']/g, '');
function find() {
  const q = norm($('q').value.trim());
  const r = q ? titles.filter(a => norm([...Object.values(a.name), a.orig, a.studio].join(' ')).includes(q)) : featured.map(byId);
  $('found').innerHTML = (q ? '' : `<p>${t('popular')}</p>`) + (r.length ? r.map(a => `<a href="#" data-soon>${plate(a.id)}<span><b>${nm(a)}</b><small>${a.year}, ${epCount(a.eps)}${score(a.id) ? ', ' + score(a.id) : ''}</small></span></a>`).join('') : `<p>${t('noResults')}</p>`);
}
$('q').addEventListener('input', find);
$('searchBox').querySelector('form').addEventListener('submit', e => { if (e.submitter === null || document.activeElement === $('q')) e.preventDefault() });

document.addEventListener('click', e => {
  if (e.target instanceof HTMLDialogElement) return e.target.close();
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.go) go(+d.go, true); else if (d.day) day(+d.day); else if (d.lang) setLang(d.lang);
  else if (d.dub) { go(cur, true); dubSheet(d.dub) } else if (d.list) { go(cur, true); listSheet(d.list) }
  else if (d.setdub) { pick[d.for] = d.setdub; voice.set(d.setdub); sheet.close(); info(); day(+document.querySelector('[data-day][aria-selected=true]').dataset.day) }
  else if ('setlist' in d) { list.set(d.for, d.setlist); sheet.close(); info() }
  else if (b.id === 'openSearch') { find(); $('searchBox').showModal(); $('q').focus() }
  else if ('soon' in d) { e.preventDefault(); toast(t('soon')) }
});
document.addEventListener('keydown', e => { if (e.key === '/' && !e.target.matches('input')) { e.preventDefault(); $('openSearch').click() } });
day(today); info(); requestAnimationFrame(() => requestAnimationFrame(() => go(0)));
