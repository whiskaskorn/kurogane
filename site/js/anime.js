import { titles, byId, dubById, comments, ready } from './data.js';
import { media } from './media.js';
import { t, lang, epNo } from './i18n.js';
import { user, progress, watched, list, rating, voice, resume, myComments, likes, draft } from './store.js';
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
  toast,
  ask,
} from './ui.js';
import { createPlayer, clock } from './player.js';
import { crest } from './crest.js';

export function render(v, { id, ep: want }) {
  const a = byId(id);
  if (!a) {
    v.innerHTML = `<section class="page lost"><h1>${t('notFound')}</h1><a class="btn" href="#catalog">${t('toCatalog')}</a></section>`;
    return;
  }
  const m = media[id] || {},
    film = a.eps === 1;
  let ep = want ? Math.min(Math.max(1, want), a.eps) : resume(a).ep,
    dub = voice.best(a, ep),
    tab;
  document.documentElement.style.setProperty('--c', color(id));
  v.innerHTML = `<article class="anime">
  <div class="left"><div class="pl" id="pl"></div>
    <header class="head"><div><h1>${nm(a)}</h1><p class="orig">${a.orig}</p></div><div class="now" id="now"></div><div class="tools" id="tools"></div></header>
    <section class="about2"><h2>${t('about')}</h2><div class="abox"><div id="cover"></div><p>${a.about[lang]}</p><dl>${[
      [t('year'), a.year],
      [t('studio'), a.studio],
      [t('genres'), (m.genres || []).map(t).join(', ')],
      [t(film ? 'filmLength' : 'length'), m.min ? `${m.min} ${t('min')}` : ''],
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
    time(f) {
      if (!(f >= 0)) return;
      progress.set(id, ep, f);
      if (f > 0.9 && !watched.get(id).has(ep)) {
        watched.add(id, ep);
        if (watched.get(id).size === a.eps) list.set(id, 'done');
        paint();
      }
      if (!list.get(id) || list.get(id) === 'planned') {
        list.set(id, 'watching');
        tools();
      }
    },
    end() {
      watched.add(id, ep);
      progress.set(id, ep, 1);
      if (watched.get(id).size === a.eps) list.set(id, 'done');
      paint();
      tools();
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
  const load = (o = {}) => {
    const p = progress.get(id);
    pl.load({
      id,
      title: nm(a),
      note: epLabel(ep),
      dub: dubById(dub).name[lang],
      pos: p?.ep === ep && p.pos < 0.92 ? p.pos : 0,
      ...o,
    });
  };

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
      tab = undefined;
      try {
        history.replaceState(null, '', link(id, ep));
      } catch {}
    }
    // если любимая озвучка уже догнала, возвращаемся к ней
    if (voice.get() && a.dubs.includes(voice.get()) && ready(a, voice.get()) >= n) dub = voice.get();
    load({ auto });
    paint();
    talk();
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
      ? `<b>${t('film')}${m.min ? `, ${m.min} ${t('min')}` : ''}</b>`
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
      `<button data-act="list">${icon(s ? 'check' : 'plus')}<span>${s ? t(s) : t('addList')}</span></button><button data-act="rate" class="${r ? 'lit' : ''}">${icon('star')}<span>${r ? r : t('rate')}</span></button>${m.trailer ? `<a href="https://www.youtube.com/watch?v=${esc(m.trailer)}" target="_blank" rel="noopener">${icon('film')}<span>${t('trailer')}</span></a>` : ''}`;
  }
  /* ---------- комментарии ---------- */
  const ago = (h) =>
    h < 1
      ? t('justNow')
      : h < 48
        ? `${Math.floor(h)} ${t('hAgo')}`
        : new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }).format(Date.now() - h * 36e5);
  function talk() {
    const me = user.get(),
      mine = myComments.get(id).map((c) => ({ ...c, mine: true, ago: (Date.now() - c.at) / 36e5 }));
    const all = [
        ...mine,
        ...(comments[id] || comments.any).map((c, i) => ({
          ...c,
          key: `${id}.${i}`,
          ep: Math.min(c.ep, a.eps),
          text: c.text[lang],
        })),
      ],
      here = all.filter((c) => c.ep === ep);
    if (film) tab = 'all';
    else tab ??= here.length ? 'ep' : 'all';
    const shown = tab === 'ep' ? here : all;
    $('talk').innerHTML =
      `<div class="h"><h2>${t('comments')}</h2>${film ? '' : `<div class="seg"><button data-tab="ep" aria-pressed="${tab === 'ep'}">${t('cEp')} ${ep}</button><button data-tab="all" aria-pressed="${tab === 'all'}">${t('cAll')}</button></div>`}</div>
    ${me ? `<form id="say">${crest(me.name, me.turn)}<div><textarea id="cText" rows="2" maxlength="1000" placeholder="${film ? t('comments') : t('write')}" aria-label="${t('write')}">${esc(draft.get(id))}</textarea><p class="hint">${t('cHint')}</p><div class="send"><label><input type="checkbox" id="cSpoil"><span>${t('spoiler')}</span></label><button class="btn">${t('send')}</button></div></div></form>` : `<a class="btn wide2" href="#login" data-login>${t('loginToComment')}</a>`}
    <ul>${shown.map((c) => `<li>${crest(c.who, c.turn)}<div><p class="by"><b>${esc(c.who)}</b> <small>${film ? '' : `${epNo(c.ep)}, `}${ago(c.ago)}</small></p>${c.spoiler ? `<button class="veil" data-veil>${t('reveal')}</button>` : ''}<p class="txt" ${c.spoiler ? 'hidden' : ''}>${esc(c.text).replace(/(^|[^\d:])(\d{1,2}:[0-5]\d)(?![\d:])/g, '$1<button data-at="$2">$2</button>')}</p><button class="up" data-like="${esc(c.key)}" aria-pressed="${likes.has(c.key)}" aria-label="${t('like')}">${icon('up')}${(c.up || 0) + likes.has(c.key) || ''}</button>${c.mine ? `<button class="up" data-del="${esc(c.key)}">${icon('trash')}${t('remove')}</button>` : ''}</div></li>`).join('') || `<li class="none">${t('noComments')}</li>`}</ul>`;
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
    else if (d.tab) {
      tab = d.tab;
      talk();
    } else if (d.like) {
      likes.toggle(d.like);
      talk();
    } else if (d.del) {
      myComments.set(
        id,
        myComments.get(id).filter((c) => c.key !== d.del),
      );
      talk();
    } else if ('veil' in d) {
      b.nextElementSibling.hidden = false;
      b.remove();
    } else if (d.at) {
      const [x, y] = d.at.split(':');
      pl.at(x * 60 + +y);
    } else if ('login' in d) ask.back = location.hash;
  };
  v.oninput = (e) => {
    if (e.target.id === 'cText') draft.set(id, e.target.value);
  };
  v.onsubmit = (e) => {
    e.preventDefault();
    const text = $('cText').value.trim();
    if (!text) return $('cText').focus();
    const me = user.get();
    myComments.set(id, [
      {
        key: 'm' + Date.now().toString(36),
        who: me.name,
        turn: me.turn,
        ep,
        at: Date.now(),
        spoiler: $('cSpoil').checked,
        text,
      },
      ...myComments.get(id),
    ]);
    draft.set(id, '');
    talk();
  };
  if (ready(a, dub) < ep) ep = Math.max(1, ready(a, dub));
  load({ auto: ask.play });
  ask.play = false;
  paint();
  tools();
  talk();
  return () => {
    pl.destroy();
    v.onclick = v.oninput = v.onsubmit = null;
  };
}
