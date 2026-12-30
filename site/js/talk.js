// Обсуждение под плеером: поле для ответа, вкладки «эта серия» и «все», отметки, удаление
import { t, lang, epNo, ago } from './i18n.js';
import { comments } from './comments.js';
import { user, draft } from './store.js';
import { $, esc, icon, choose, toast, ask } from './ui.js';
import { failure } from './form.js';
import { crest } from './crest.js';

// seek(секунды): время в тексте комментария мотает видео
export function createTalk(root, a, seek) {
  const film = a.eps === 1,
    open = new Set(); // показанные спойлеры
  let ep,
    tab, // 'ep' или 'all'. Пусто, пока зритель не выбрал сам: тогда решает load
    items = [],
    more = false,
    request = 0;

  const me = user.get();
  root.innerHTML = `<div class="h"><h2>${t('comments')}</h2>${film ? '' : '<div class="seg" id="which"></div>'}</div>
  ${
    me
      ? `<form id="say">${crest(me.name, me.turn)}<div><textarea id="cText" rows="2" maxlength="1000" placeholder="${film ? t('comments') : t('write')}" aria-label="${film ? t('comments') : t('write')}">${esc(draft.get(a.id))}</textarea><p class="hint">${t('cHint')}</p><div class="send"><label><input type="checkbox" id="cSpoil"><span>${t('spoiler')}</span></label><button class="btn">${t('send')}</button></div></div></form>`
      : `<a class="btn wide2" href="#login" data-login>${t('loginToComment')}</a>`
  }
  <ul id="said"></ul><div id="rest"></div>`;
  const list = $('said'),
    rest = $('rest');

  const count = (c) => icon('up') + (c.likes || '');
  // Время в тексте становится кнопкой. Сначала текст обезвреживается, потом ищем в нём время
  const text = (s) => esc(s).replace(/(^|[^\d:])(\d{1,2}:[0-5]\d)(?![\d:])/g, '$1<button data-at="$2">$2</button>');
  const row = (c) => {
    const closed = c.spoiler && !open.has(c.id);
    return `<li>${crest(c.name, c.turn)}<div><p class="by"><b>${esc(c.name)}</b> <small>${film ? '' : `${epNo(c.episode)}, `}${ago(c.at)}</small></p>
    ${closed ? `<button class="veil" data-veil="${esc(c.id)}">${t('reveal')}</button>` : ''}<p class="txt" ${closed ? 'hidden' : ''}>${text(c.text)}</p>
    <button class="up" data-like="${esc(c.id)}" aria-pressed="${!!c.liked}" aria-label="${t('like')}">${count(c)}</button>${c.canDelete ? `<button class="up" data-del="${esc(c.id)}">${icon('trash')}${t('remove')}</button>` : ''}</div></li>`;
  };
  function paint() {
    if (!film)
      $('which').innerHTML =
        `<button data-tab="ep" aria-pressed="${tab !== 'all'}">${t('cEp')} ${ep}</button><button data-tab="all" aria-pressed="${tab === 'all'}">${t('cAll')}</button>`;
    list.innerHTML = items.map(row).join('') || `<li class="none">${t(tab === 'all' ? 'noTalk' : 'noComments')}</li>`;
    rest.innerHTML = more ? `<button class="btn dim" id="more">${t('more')}</button>` : '';
  }

  async function load() {
    const mine = ++request,
      late = () => mine !== request; // пока ждали ответа, открыли другую серию или вкладку
    list.setAttribute('aria-busy', 'true');
    try {
      let page = await comments.load(a, { episode: tab === 'all' ? null : ep });
      if (late()) return;
      if (!tab && !page.items.length) {
        // о серии молчат: показываем всё обсуждение
        page = await comments.load(a);
        if (late()) return;
        if (page.items.length) tab = 'all';
      }
      ({ items, more } = page);
      paint();
    } catch (e) {
      if (late()) return;
      items = [];
      more = false;
      paint();
      list.innerHTML = `<li class="none">${failure(e)} <button class="plain" id="reload">${t('retry')}</button></li>`;
    }
    list.removeAttribute('aria-busy');
  }
  async function loadMore(button) {
    const mine = ++request;
    button.disabled = true;
    try {
      const page = await comments.load(a, { episode: tab === 'all' ? null : ep, before: items.at(-1).id });
      if (mine !== request) return;
      items.push(...page.items);
      more = page.more;
      paint();
    } catch (e) {
      button.disabled = false;
      toast(failure(e));
    }
  }
  async function like(button, c) {
    if (!user.get())
      return choose(t('loginToLike'), '', [{ v: 1, b: t('login') }], () => {
        ask.back = location.hash;
        location.hash = '#login';
      });
    // Отметка видна сразу, а если сервер отказал, снимается обратно
    const set = (liked) => {
      c.liked = liked;
      c.likes += liked ? 1 : -1;
      button.setAttribute('aria-pressed', liked);
      button.innerHTML = count(c);
    };
    set(!c.liked);
    try {
      await comments.like(c, c.liked);
    } catch (e) {
      set(!c.liked);
      toast(failure(e));
    }
  }
  const remove = (c) =>
    choose(
      t('removeQ'),
      '',
      [
        { v: true, b: t('remove') },
        { v: false, b: t('cancel') },
      ],
      async (yes) => {
        if (!yes) return;
        try {
          await comments.remove(c);
          items = items.filter((x) => x !== c);
          paint();
        } catch (e) {
          toast(failure(e));
        }
      },
    );

  root.onclick = (e) => {
    const b = e.target.closest('button,a');
    if (!b) return;
    const d = b.dataset,
      find = (id) => items.find((c) => String(c.id) === id);
    if (d.tab) {
      tab = d.tab;
      paint();
      load();
    } else if (d.like) like(b, find(d.like));
    else if (d.del) remove(find(d.del));
    else if (d.veil) {
      open.add(find(d.veil).id);
      b.nextElementSibling.hidden = false;
      b.remove();
    } else if (d.at) {
      const [m, s] = d.at.split(':');
      seek(m * 60 + +s);
    } else if (b.id === 'more') loadMore(b);
    else if (b.id === 'reload') load();
    else if ('login' in d) ask.back = location.hash;
  };
  root.oninput = (e) => {
    if (e.target.id === 'cText') draft.set(a.id, e.target.value);
  };
  root.onsubmit = async (e) => {
    e.preventDefault();
    const field = $('cText'),
      button = e.target.querySelector('.btn'),
      value = field.value.trim();
    if (!value) return field.focus();
    button.disabled = true;
    try {
      await comments.add(a, { episode: ep, text: value, spoiler: $('cSpoil').checked });
      draft.set(a.id, '');
      field.value = '';
      $('cSpoil').checked = false;
      load();
    } catch (x) {
      toast(x.status === 429 ? t('tooFast') : failure(x)); // текст остаётся в поле
    }
    button.disabled = false;
  };

  return {
    // Открыли другую серию
    show(n) {
      ep = n;
      tab = film ? 'all' : undefined;
      load();
    },
  };
}
