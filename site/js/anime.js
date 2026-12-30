import { titles, byId, dubById, ready } from './data.js';
import { t, lang } from './i18n.js';
import { watched, list, rating, voice, watch, startOf, resume } from './store.js';
import {
  $,
  esc,
  icon,
  plate,
  nm,
  score,
  color,
  link,
  choose,
  chooseDub,
  chooseList,
  chooseScore,
  dubNote,
  ask,
} from './ui.js';
import { createPlayer } from './player.js';
import { createTalk } from './talk.js';

export function render(v, { id, ep: want }) {
  const a = byId(id);
  if (!a) {
    v.innerHTML = `<section class="page lost"><h1>${t('notFound')}</h1><a class="btn" href="#catalog">${t('toCatalog')}</a></section>`;
    return;
  }
  const film = a.eps === 1;
  let ep = want ? Math.min(Math.max(1, want), a.eps) : resume(a).ep,
    dub = voice.best(a, ep);
  document.documentElement.style.setProperty('--c', color(id));
  v.innerHTML = `<article class="anime">
  <div class="left"><div class="pl" id="pl"></div>
    <header class="head"><div><h1>${nm(a)}</h1><p class="orig">${a.orig}</p></div><div class="now" id="now"></div><div class="tools" id="tools"></div></header>
    <section class="about2"><h2>${t('about')}</h2><div class="abox"><div id="cover"></div><p>${a.about[lang]}</p><dl>${[
      [t('year'), a.year],
      [t('studio'), a.studio],
      [t('genres'), a.genres.map(t).join(', ')],
      [t(film ? 'filmLength' : 'length'), a.min ? `${a.min} ${t('min')}` : ''],
    ]
      .filter((x) => x[1])
      .map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`)
      .join('')}</dl></div></section>
    <section class="talk" id="talk"></section></div>
  <div class="right"><section class="dubs"><h2>${t('chooseDub')}</h2><div id="dubs"></div></section>
    ${film ? '' : `<section class="eps"><h2>${t('episodes')} <small id="seen"></small></h2><div id="eps"></div></section>`}
    <section class="near"><h2>${t('similar')}</h2><div class="row">${titles
      .filter((x) => x.mood === a.mood && x !== a)
      .slice(0, 6)
      .map((x) => `<a href="${link(x.id)}">${plate(x.id)}<b>${nm(x)}</b><small>${x.year}</small></a>`)
      .join('')}</div></section></div></article>`;

  const epLabel = (n) => (film ? nm(a) : `${t('toEp')} ${n}`);
  const pl = createPlayer($('pl'), {
    time(share, stopped) {
      if (watch(a, ep, share, stopped)) {
        paint();
        tools();
      }
    },
    end() {
      this.time(1, true);
      return ep < a.eps ? `${t('toEp')} ${ep + 1}` : '';
    },
    next() {
      if (ep < a.eps) go(ep + 1, true);
    },
    prev() {
      if (ep > 1) go(ep - 1, true);
    },
    dub: () => chooseDub(a, dub, setDub),
  });
  const load = (o) =>
    pl.load({ id, title: nm(a), note: epLabel(ep), dub: dubById(dub).name[lang], pos: startOf(a, ep), ...o });
  const talk = createTalk($('talk'), a, pl.at);

  function go(n, auto) {
    if (ready(a, dub) < n) {
      // в этой озвучке серии ещё нет
      const other = voice.order(a).filter((d) => ready(a, d) >= n);
      return choose(
        t('notYet', { n, d: dubById(dub).name[lang] }),
        t('notYetP'),
        other.map((d) => ({ v: d, b: dubById(d).name[lang], s: dubNote(a, d) })),
        (d) => {
          dub = d;
          go(n, auto);
        },
      );
    }
    const same = n === ep;
    ep = n;
    if (!same) {
      talk.show(ep);
      try {
        history.replaceState(null, '', link(id, ep));
      } catch {}
    }
    // если любимая озвучка уже догнала, возвращаемся к ней
    if (voice.get() && a.dubs.includes(voice.get()) && ready(a, voice.get()) >= n) dub = voice.get();
    load({ auto });
    paint();
  }
  function setDub(d) {
    const n = ready(a, d),
      name = dubById(d).name[lang];
    if (n < ep)
      return choose(
        t('notYet', { n: ep, d: name }),
        '',
        [...(n ? [{ v: 1, b: `${t('toEp')} ${n}`, s: name }] : []), { v: 0, b: t('cancel') }],
        (x) => {
          if (x) {
            voice.set(d);
            dub = d;
            go(n, true);
          }
        },
      );
    dub = d;
    voice.set(d);
    load({ keep: true });
    paint();
  }
  function paint() {
    const seen = watched.get(id),
      n = ready(a, dub);
    $('now').innerHTML = film
      ? `<b>${t('film')}${a.min ? `, ${a.min} ${t('min')}` : ''}</b>`
      : `<button data-go="${ep - 1}" ${ep > 1 ? '' : 'disabled'} aria-label="${t('prevEp')}">${icon('prev')}</button><b>${t('toEp')} ${ep} <small>${t('of')} ${a.eps}</small></b><button data-go="${ep + 1}" ${ep < a.eps ? '' : 'disabled'} aria-label="${t('next')}">${icon('next')}</button>`;
    $('dubs').innerHTML = voice
      .order(a)
      .sort((x, y) => a.dubs.indexOf(x) - a.dubs.indexOf(y))
      .sort((x, y) => (dubById(y).lang === lang) - (dubById(x).lang === lang))
      .map(
        (d) =>
          `<button data-dub="${d}" aria-pressed="${d === dub}" class="${ready(a, d) < ep ? 'no' : ''}"><b>${dubById(d).name[lang]}</b><small>${dubNote(a, d)}</small>${d === dub ? '<i><u></u><u></u><u></u><u></u></i>' : ''}</button>`,
      )
      .join('');
    if (!film) {
      $('seen').textContent = seen.size ? `${t('seen').toLowerCase()} ${seen.size} ${t('of')} ${a.eps}` : '';
      $('eps').innerHTML = Array.from({ length: a.eps }, (_, i) => i + 1)
        .map(
          (i) =>
            `<button data-go="${i}" class="${i === ep ? 'on ' : ''}${seen.has(i) ? 'seen ' : ''}${i > n ? 'no' : ''}" ${i === ep ? 'aria-current="true"' : ''} aria-label="${t('toEp')} ${i}${seen.has(i) ? ', ' + t('seen').toLowerCase() : ''}"><span>${i}</span></button>`,
        )
        .join('');
    }
    $('cover').innerHTML = plate(id, { share: watched.share(a) }) + (score(id) ? `<b>${score(id)}</b>` : '');
  }
  function tools() {
    const s = list.get(id),
      r = rating.get(id);
    $('tools').innerHTML =
      `<button data-act="list">${icon(s ? 'check' : 'plus')}<span>${s ? t(s) : t('addList')}</span></button><button data-act="rate" class="${r ? 'lit' : ''}">${icon('star')}<span>${r ? r : t('rate')}</span></button>${a.trailer ? `<a href="https://www.youtube.com/watch?v=${esc(a.trailer)}" target="_blank" rel="noopener">${icon('film')}<span>${t('trailer')}</span></a>` : ''}`;
  }
  v.onclick = (e) => {
    const b = e.target.closest('button,a');
    if (!b) return;
    const d = b.dataset;
    if (d.go) {
      go(+d.go, true);
      if (innerWidth <= 1100) scrollTo({ top: 0, behavior: 'smooth' });
    } else if (d.dub) setDub(d.dub);
    else if (d.act === 'list') chooseList(id, tools);
    else if (d.act === 'rate') chooseScore(id, tools);
  };
  if (ready(a, dub) < ep) ep = Math.max(1, ready(a, dub));
  load({ auto: ask.play });
  ask.play = false;
  paint();
  tools();
  talk.show(ep);
  return () => {
    pl.destroy();
    v.onclick = null;
  };
}
