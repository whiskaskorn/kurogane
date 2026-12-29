import { dubs, dubById, titles } from './data.js';
import { media } from './media.js';
import { t, lang, epCount, hours, epNo } from './i18n.js';
import { user, settings, voice, watched, draft, myComments } from './store.js';
import { $, esc, icon, nm, link, plate, choose, ask } from './ui.js';
import { crest } from './crest.js';

let up = false;
export function render(v) {
  function form() {
    const s = draft.get('login') || {};
    v.innerHTML = `<section class="gate"><picture><img src="img/knight.webp" alt=""></picture><form id="gate" novalidate><h1>${t(up ? 'signUp' : 'signIn')}</h1><p class="lead">${t('guestP')}</p>
    ${up ? field('nick', 'text', 'nickname', s.nick) : ''}${field('email', 'email', 'email', s.email)}${field('pass', 'password', up ? 'new-password' : 'current-password', '', up ? t('passHint') : '')}
    <button class="btn">${t(up ? 'doUp' : 'doIn')}</button><button type="button" class="plain" id="flip">${t(up ? 'toIn' : 'toUp')}</button><p class="hint">${t('authDemo')}</p></form></section>`;
  }
  const field = (k, type, ac, val = '', hint = '') =>
    `<label for="f-${k}">${t(k)}</label><input id="f-${k}" name="${k}" type="${type}" autocomplete="${ac}" value="${esc(val || '')}" aria-describedby="e-${k}"><p class="err" id="e-${k}" data-hint="${hint}">${hint}</p>`;
  function page() {
    const me = user.get(),
      n = watched.total(),
      h = Math.round(titles.reduce((x, a) => x + watched.get(a.id).size * (media[a.id]?.min || 24), 0) / 60),
      s = settings.get(),
      d = voice.get();
    const said = titles
      .flatMap((a) => myComments.get(a.id).map((c) => [a, c]))
      .sort((x, y) => y[1].at - x[1].at)
      .slice(0, 10);
    const sw = (k) =>
      `<label class="sw"><span>${t(k)}</span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`;
    v.innerHTML = `<section class="page me"><div class="arms">${crest(me.name, me.turn)}<div><h1>${esc(me.name)}</h1><p class="lead">${t('seen')}: ${epCount(n)}, ${hours(h)}</p><p class="hint">${t('crestP')}</p><button class="btn dim" id="turn">${t('crest')}</button></div></div>
    <h2>${t('settings')}</h2><div class="set"><button id="sVoice"><span>${t('voiceH')}</span><b>${d ? dubById(d).name[lang] : t('byLang')}</b>${icon('down')}</button>${sw('autoNext')}${sw('autoSkip')}</div>
    <p class="hint">${t('voiceP')}</p>
    ${said.length ? `<section class="words"><h2>${t('myWords')}</h2><div class="said">${said.map(([a, c]) => `<a href="${link(a.id, c.ep)}">${plate(a.id, { size: '-t' })}<span><b>${nm(a)}</b><small>${a.eps > 1 ? epNo(c.ep) : t('film')}</small><span>${esc(c.text)}</span></span></a>`).join('')}</div></section>` : ''}<button class="btn dim" id="out">${t('logout')}</button></section>`;
  }
  const draw = () => (user.get() ? page() : form());
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const me = user.get();
    if (b.id === 'flip') {
      keep();
      up = !up;
      form();
      v.querySelector('input').focus();
    } else if (b.id === 'turn') {
      user.set({ ...me, turn: (me.turn || 0) + 1 });
      page();
    } else if (b.id === 'out') {
      user.clear();
      up = false;
      draw();
      scrollTo(0, 0);
    } else if (b.id === 'sVoice')
      choose(
        t('voiceH'),
        '',
        [
          { v: null, b: t('byLang'), on: !voice.get() },
          ...dubs.map((d) => ({ v: d.id, b: d.name[lang], s: t('l.' + d.lang), on: d.id === voice.get() })),
        ],
        (x) => {
          voice.set(x);
          page();
        },
      );
  };
  v.onchange = (e) => {
    if (e.target.dataset.set) settings.set(e.target.dataset.set, e.target.checked);
  };
  const keep = () =>
    draft.set('login', { nick: $('f-nick')?.value ?? draft.get('login')?.nick, email: $('f-email')?.value });
  v.oninput = (e) => {
    if (e.target.closest('#gate')) {
      keep();
      const p = $('e-' + e.target.name);
      p.textContent = p.dataset.hint;
      p.classList.remove('bad');
      e.target.removeAttribute('aria-invalid');
    }
  };
  v.onsubmit = (e) => {
    e.preventDefault();
    const nick = $('f-nick')?.value.trim(),
      email = $('f-email').value.trim(),
      pass = $('f-pass').value,
      bad = [];
    if (up && [...nick].length < 2) bad.push(['nick', t('errNick')]);
    if (!/^\S+@\S+\.\S+$/.test(email)) bad.push(['email', t('errEmail')]);
    if (pass.length < 8) bad.push(['pass', t('passHint')]);
    if (bad.length) {
      bad.forEach(([k, m]) => {
        const p = $('e-' + k);
        p.textContent = m;
        p.classList.add('bad');
        $('f-' + k).setAttribute('aria-invalid', 'true');
      });
      return $('f-' + bad[0][0]).focus();
    }
    user.set({ name: nick || email.split('@')[0], turn: 0 });
    draft.set('login', {}); // пароль никуда не сохраняем
    const back = ask.back;
    ask.back = null;
    if (back) location.hash = back;
    else {
      page();
      scrollTo(0, 0);
    }
  };
  draw();
  return () => (v.onclick = v.onchange = v.oninput = v.onsubmit = null);
}
