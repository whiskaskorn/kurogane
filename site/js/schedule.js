import { byId, dubById, schedule, today } from './data.js';
import { t, lang, days, dayName, epNo } from './i18n.js';
import { voice } from './store.js';
import { icon, plate, nm, link } from './ui.js';

export function render(v, { fresh }) {
  const now = today(),
    mine = voice.get();
  v.innerHTML = `<section class="page"><h1>${t('week')}</h1><div class="days jump">${days.map((d, i) => `<button data-to="${i}" aria-selected="${i === now}">${d}</button>`).join('')}</div>
  <div class="week">${schedule.map((l, i) => `<section id="d${i}" class="${i === now ? 'now' : i < now ? 'past' : ''}"><h2>${dayName(i)}${i === now ? ` <small>${t('today')}</small>` : ''}</h2>${l.map(({ title, ep, dub }) => `<a href="${link(title, ep)}" class="${dub === mine ? 'mine' : ''}">${plate(title, { share: i <= now ? 1 : 0 })}<span><b>${nm(byId(title))}</b><small>${epNo(ep)}${i > now ? `, ${t('coming')}` : ''}</small><small>${icon('voice')}${dubById(dub).name[lang]}</small></span></a>`).join('')}</section>`).join('')}</div></section>`;
  const to = (i, smooth) => {
    const e = v.querySelector('#d' + i);
    scrollTo({ top: e.getBoundingClientRect().top + scrollY - 128, behavior: smooth ? 'smooth' : 'instant' });
  };
  v.onclick = (e) => {
    const b = e.target.closest('[data-to]');
    if (b) to(+b.dataset.to, true);
  };
  if (fresh && now > 0 && innerWidth <= 800) requestAnimationFrame(() => to(now));
  return () => (v.onclick = null);
}
