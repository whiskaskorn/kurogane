import { dubs, dubById, byId, titles } from './data.js';
import { server } from './server.js';
import { t, lang, epCount, hours, epNo } from './i18n.js';
import { user, settings, voice, watched, draft } from './store.js';
import { signIn, signUp, signOut, changePassword, remove } from './account.js';
import { comments } from './comments.js';
import { $, esc, icon, nm, link, plate, choose, toast, ask } from './ui.js';
import { field, complain, calm, submit, failure } from './form.js';
import { crest } from './crest.js';

const NAME = /^[\p{L}\p{M}\p{N}_.-]+( [\p{L}\p{M}\p{N}_.-]+)*$/u; // то же правило на сервере в RegisterForm
let up = false; // форма регистрации, а не входа

export function render(v) {
  /* ---------- вход и регистрация ---------- */
  function gate() {
    const s = draft.get('login') || {};
    v.innerHTML = `<section class="gate"><picture><img src="img/knight.webp" alt=""></picture><form class="fields" id="gate" novalidate><h1>${t(up ? 'signUp' : 'signIn')}</h1><p class="lead">${t(server ? 'whyIn' : 'guestP')}</p>
    ${up ? field('nick', 'text', 'nickname', { value: s.nick }) : ''}${field('email', 'email', 'email', { value: s.email })}${field('pass', 'password', up ? 'new-password' : 'current-password', { hint: up ? t('passHint') : '' })}
    <p class="whole" role="alert"></p><button class="btn">${t(up ? 'doUp' : 'doIn')}</button><button type="button" class="plain" id="flip">${t(up ? 'toIn' : 'toUp')}</button>${server ? '' : `<p class="hint">${t('authDemo')}</p>`}</form></section>`;
  }
  // Имя и почта переживают перезагрузку и переход к регистрации, пароль никуда не сохраняется
  const keep = () =>
    draft.set('login', { nick: $('f-nick')?.value ?? draft.get('login')?.nick, email: $('f-email').value });

  function enter(form) {
    const name = $('f-nick')?.value.trim().replace(/\s+/g, ' '),
      email = $('f-email').value.trim(),
      password = $('f-pass').value,
      bad = [];
    if (up && (name.length < 2 || name.length > 24)) bad.push(['nick', t('errNick')]);
    else if (up && !NAME.test(name)) bad.push(['nick', t('errNickMarks')]);
    if (!/^\S+@\S+\.\S+$/.test(email)) bad.push(['email', t('errEmail')]);
    if (password.length < 8) bad.push(['pass', t('passHint')]);
    if (bad.length) return complain(bad);

    return submit(
      form,
      async () => {
        const moved = await (up ? signUp(name, email, password) : signIn(email, password));
        draft.set('login', {});
        if (moved) toast(t('moved'));
        const back = ask.back;
        ask.back = null;
        if (back) return (location.hash = back);
        page();
        scrollTo(0, 0);
      },
      (e) => {
        if (e.status === 401) return [['pass', t('errLogin')]];
        const { name, email, password } = e.errors ?? {};
        return [
          name && ['nick', t(name[0] === 'taken' ? 'takenNick' : 'errNickMarks')],
          email && ['email', t(email[0] === 'taken' ? 'takenEmail' : 'errEmail')],
          password && ['pass', t('passHint')],
        ].filter(Boolean);
      },
    );
  }

  /* ---------- профиль ---------- */
  function page() {
    const me = user.get(),
      n = watched.total(),
      min = titles.reduce((x, a) => x + watched.get(a.id).size * (a.min || 24), 0),
      time = min < 60 ? `${min} ${t('min')}` : hours(Math.round(min / 60)),
      s = settings.get(),
      d = voice.get();
    const sw = (k) =>
      `<label class="sw"><span>${t(k)}</span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`;
    const fold = (id, title, text, fields, button) =>
      `<details id="${id}"><summary><span>${title}</span>${icon('down')}</summary><form class="fields" novalidate>${text ? `<p class="hint">${text}</p>` : ''}${fields}<p class="whole" role="alert"></p><button class="btn">${button}</button></form></details>`;
    v.innerHTML = `<section class="page me"><div class="arms">${crest(me.name, me.turn)}<div><h1>${esc(me.name)}</h1><p class="lead">${t('seen')}: ${epCount(n)}${n ? ', ' + time : ''}</p><p class="hint">${t('crestP')}</p><button class="btn dim" id="turn">${t('crest')}</button></div></div>
    <div class="tune"><h2>${t('settings')}</h2><div class="set"><button id="sVoice"><span>${t('voiceH')}</span><b>${d ? dubById(d).name[lang] : t('byLang')}</b>${icon('down')}</button>${sw('autoNext')}${sw('autoSkip')}</div>
    <p class="hint">${t('voiceP')}</p>
    ${server ? `<div class="set">${fold('pass', t('passNew'), '', field('current', 'password', 'current-password', { label: t('passNow') }) + field('next', 'password', 'new-password', { label: t('passNext'), hint: t('passHint') }), t('save'))}${fold('drop', t('drop'), t('dropP'), field('password', 'password', 'current-password', { label: t('pass') }), t('dropDo'))}</div>` : ''}</div>
    <section class="words"><h2>${t('myWords')}</h2><div class="said" id="mine" aria-busy="true"></div></section><button class="btn dim" id="out">${t('logout')}</button></section>`;
    words();
  }
  async function words() {
    const box = $('mine');
    let html;
    try {
      const said = (await comments.mine()).filter((c) => byId(c.title));
      html = said
        .map((c) => {
          const a = byId(c.title);
          return `<a href="${link(a.id, c.episode)}">${plate(a.id, { size: '-t' })}<span><b>${nm(a)}</b><small>${a.eps > 1 ? epNo(c.episode) : t('film')}</small><span>${esc(c.text)}</span></span></a>`;
        })
        .join('');
    } catch (e) {
      html = `<p class="hint">${failure(e)}</p>`;
    }
    box.innerHTML = html || `<p class="hint">${t('noWords')}</p>`;
    box.removeAttribute('aria-busy');
  }
  const newPassword = (form) =>
    $('f-next').value.length < 8
      ? complain([['next', t('passHint')]])
      : submit(
          form,
          async () => {
            await changePassword($('f-current').value, $('f-next').value);
            form.reset();
            form.parentElement.open = false;
            toast(t('passDone'));
          },
          (e) =>
            [e.errors?.current && ['current', t('errPass')], e.errors?.next && ['next', t('passHint')]].filter(Boolean),
        );
  const dropProfile = (form) =>
    submit(
      form,
      async () => {
        await remove($('f-password').value);
        toast(t('dropDone'));
        gone();
      },
      (e) => e.errors?.password && [['password', t('errPass')]],
    );
  function gone() {
    up = false;
    gate();
    scrollTo(0, 0);
  }

  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'flip') {
      keep();
      up = !up;
      gate();
      v.querySelector('input').focus();
    } else if (b.id === 'turn') {
      user.turn();
      v.querySelector('.arms .crest').outerHTML = crest(user.get().name, user.get().turn);
    } else if (b.id === 'out') {
      b.disabled = true;
      signOut().then(gone, (e) => {
        b.disabled = false;
        toast(failure(e));
      });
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
          b.querySelector('b').textContent = x ? dubById(x).name[lang] : t('byLang');
        },
      );
  };
  v.onchange = (e) => {
    if (e.target.dataset.set) settings.set(e.target.dataset.set, e.target.checked);
  };
  v.oninput = (e) => {
    if (e.target.closest('.fields')) calm(e.target);
    if (e.target.closest('#gate')) keep();
  };
  v.onsubmit = (e) => {
    e.preventDefault();
    if (e.target.id === 'gate') enter(e.target);
    else if (e.target.closest('#pass')) newPassword(e.target);
    else dropProfile(e.target);
  };
  if (user.get()) page();
  else gate();
  return () => (v.onclick = v.onchange = v.oninput = v.onsubmit = null);
}
