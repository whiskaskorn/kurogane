import { titles, byId, dubById, featured, schedule, moods, today } from './data.js';
import { media } from './media.js';
import { t, lang, days, epCount, titleCount, epNo, epTag, minLeft } from './i18n.js';
import { progress, list, voice, resume } from './store.js';
import { $, icon, plate, nm, score, color, link, chooseDub, chooseList, ask } from './ui.js';
import { filter, resetFilter } from './catalog.js';

let cur = 0,
  shownDay = null;
export function render(v) {
  let timer,
    drag = null;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pick = {},
    dubOf = (a) => pick[a.id] ?? voice.best(a, resume(a).ep);
  const cont = progress
    .all()
    .map(([id]) => [byId(id), resume(byId(id))])
    .filter(([a, p]) => !(p.ep === a.eps && !p.pos))
    .slice(0, 8);
  v.innerHTML = `<section class="feat" id="feat"><div class="stage">${featured.map((id) => `<div class="slide"><div class="wide">${plate(id, { size: '-b' })}</div><div class="tall">${plate(id)}</div></div>`).join('')}</div>
    <div class="info" id="info"></div><div class="reel">${featured.map((id, i) => `<button data-go="${i}" aria-label="${nm(byId(id))}">${plate(id, { size: '-t' })}<i></i></button>`).join('')}</div></section>
  ${cont.length ? `<section class="band"><h2>${t('continue')}</h2><div class="row cont">${cont.map(([a, p]) => `<a href="${link(a.id, p.ep)}" data-play>${plate(a.id, { size: '-b', share: Math.max(p.pos, 0.06) })}<span class="go">${icon('play')}</span><i style="--p:${p.pos * 100}%"></i><b>${nm(a)}</b><small>${a.eps > 1 ? `${epNo(p.ep)}, ` : ''}${minLeft(Math.max(1, Math.round((media[a.id]?.min || 24) * (1 - p.pos))))}</small></a>`).join('')}</div></section>` : ''}
  <section class="band"><div class="h"><h2>${t('newEps')}</h2><div class="days" role="tablist">${days.map((d, i) => `<button role="tab" data-day="${i}">${d}</button>`).join('')}</div></div><div class="grid" id="eps"></div></section>
  <section class="band"><h2>${t('moodsH')}</h2><div class="moods">${moods
    .map((m) => {
      const l = titles.filter((a) => a.mood === m);
      return `<a href="#catalog" data-mood="${m}"><span class="fan">${l
        .slice(0, 4)
        .map((a) => plate(a.id, { size: '-t' }))
        .join('')}</span><b>${t('m.' + m)}</b><small>${titleCount(l.length)}</small></a>`;
    })
    .join('')}</div></section>`;

  const slides = v.querySelectorAll('.slide'),
    reel = v.querySelector('.reel'),
    feat = $('feat'),
    stage = v.querySelector('.stage');
  function info() {
    const a = byId(featured[cur]),
      p = resume(a),
      st = list.get(a.id);
    $('info').classList.toggle('long', nm(a).length > 16);
    $('info').innerHTML = `<h1><a href="${link(a.id)}">${nm(a)}</a></h1><p class="orig">${a.orig}</p>
    <p class="meta"><b>${score(a.id) ?? ''}</b><span>${a.year}</span><span>${epCount(a.eps)}</span><span>${a.studio}</span></p>
    <p class="about">${a.about[lang]}</p>
    <button class="dub" id="hDub">${icon('voice')}<span>${t('chooseDub')}</span><b>${dubById(dubOf(a)).name[lang]}</b>${icon('down')}</button>
    <div class="act"><a class="play" href="${link(a.id, p.ep)}" data-play>${icon('play')}${p.fresh ? t('watch') : epNo(p.ep)}</a><button id="hList">${icon(st ? 'check' : 'plus')}${st ? t(st) : t('addList')}</button></div>`;
  }
  function go(i, byHand) {
    cur = (i + featured.length) % featured.length;
    slides.forEach((s, k) => s.classList.toggle('on', k === cur));
    reel.querySelectorAll('button').forEach((b, k) => {
      b.classList.toggle('on', k === cur);
      b.setAttribute('aria-current', k === cur);
    });
    const b = reel.children[cur];
    reel.scrollTo({ left: b.offsetLeft - reel.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' });
    document.documentElement.style.setProperty('--c', color(featured[cur]));
    info();
    clearTimeout(timer);
    const auto = !byHand && !calm;
    feat.classList.toggle('auto', auto);
    if (auto) timer = setTimeout(() => go(cur + 1), 8000);
  }
  function day(i) {
    shownDay = i;
    v.querySelectorAll('[data-day]').forEach((b, k) => b.setAttribute('aria-selected', k === i));
    const mine = voice.get(),
      out = i <= today();
    $('eps').innerHTML = [...schedule[i]]
      .sort((a, b) => (b[2] === mine) - (a[2] === mine))
      .map(
        ([id, ep, d]) =>
          `<a href="${link(id, ep)}" class="${d === mine ? 'mine' : ''}">${plate(id, { share: out ? 1 : 0 })}<span class="ep">${epTag(ep)}</span><strong>${nm(byId(id))}</strong><small>${icon('voice')}${dubById(d).name[lang]}${out ? '' : `, ${t('coming')}`}</small></a>`,
      )
      .join('');
  }
  stage.onpointerdown = (e) => (drag = e.clientX);
  stage.onpointercancel = () => (drag = null);
  stage.onpointerup = (e) => {
    if (drag === null) return;
    const d = e.clientX - drag;
    drag = null;
    if (Math.abs(d) > 40) go(cur + (d < 0 ? 1 : -1), true);
    else location.hash = link(featured[cur]);
  };
  v.onclick = (e) => {
    const b = e.target.closest('button,a');
    if (!b) return;
    const a = byId(featured[cur]);
    if (b.dataset.go) go(+b.dataset.go, true);
    else if (b.dataset.day) day(+b.dataset.day);
    else if (b.id === 'hDub') {
      go(cur, true);
      chooseDub(a, dubOf(a), (d) => {
        pick[a.id] = d;
        voice.set(d);
        info();
        day(shownDay);
      });
    } else if (b.id === 'hList') {
      go(cur, true);
      chooseList(a.id, info);
    } else if (b.dataset.mood) {
      resetFilter();
      filter.mood = b.dataset.mood;
    } else if ('play' in b.dataset) ask.play = true;
  };
  day(shownDay ?? today());
  info();
  let f = requestAnimationFrame(() => (f = requestAnimationFrame(() => go(cur))));
  return () => {
    clearTimeout(timer);
    cancelAnimationFrame(f);
    v.onclick = null;
  };
}
