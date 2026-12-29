import { titles } from './data.js';
import { t, epCount, titleCount } from './i18n.js';
import { list, watched, rating, resume, STATUS } from './store.js';
import { icon, plate, nm, link, chooseList, ask } from './ui.js';

let tab = 'watching';
export function render(v) {
  function draw() {
    const all = list.all(),
      by = (s) => titles.filter((a) => all[a.id] === s),
      l = by(tab);
    v.innerHTML = `<section class="page"><h1>${t('myList')}</h1><p class="lead">${t('listP')}</p><div class="seg big">${STATUS.map((s) => `<button data-tab="${s}" aria-pressed="${s === tab}">${t(s)} <small>${by(s).length}</small></button>`).join('')}</div>
    ${
      l.length
        ? `<div class="mine2">${l
            .map((a) => {
              const n = watched.get(a.id).size,
                p = resume(a),
                full = n >= a.eps;
              return `<div><a href="${link(a.id)}" tabindex="-1" aria-hidden="true">${plate(a.id, { share: watched.share(a) })}</a><div><a href="${link(a.id)}"><b>${nm(a)}</b></a><small>${a.eps > 1 ? (n ? `${n} ${t('of')} ${epCount(a.eps)}` : epCount(a.eps)) : t('film')}${rating.get(a.id) ? `, ${t('yourScore').toLowerCase()} ${rating.get(a.id)}` : ''}</small><p>${full ? '' : `<a class="btn" href="${link(a.id, p.ep)}" data-play>${icon('play')}${a.eps > 1 ? `${t('toEp')} ${p.ep}` : t('toFilm')}</a>`}<button class="btn dim" data-move="${a.id}">${t('move')}</button></p></div></div>`;
            })
            .join('')}</div>`
        : `<p class="empty">${t('emptyList')}</p><a class="btn" href="#catalog">${t('toCatalog')}</a>`
    }</section>`;
  }
  v.onclick = (e) => {
    const b = e.target.closest('button,a');
    if (!b) return;
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      draw();
    } else if (b.dataset.move) chooseList(b.dataset.move, draw);
    else if ('play' in b.dataset) ask.play = true;
  };
  draw();
  return () => (v.onclick = null);
}
