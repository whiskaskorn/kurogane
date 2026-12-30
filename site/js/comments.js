// Комментарии. С сервером настоящие. Без него чужие вымышлены, а свои лежат в localStorage.
// Вид один: { id, title, name, turn, episode, at, spoiler, text, likes, liked, mine, canDelete }
import { server } from './server.js';
import { api, get } from './api.js';
import { titles } from './data.js';
import { lang } from './i18n.js';
import { user, local } from './store.js';

const online = {
  // Новые сверху, частями: before — номер последнего из уже полученных
  load(a, { episode, before } = {}) {
    const q = new URLSearchParams();
    if (episode) q.set('episode', episode);
    if (before) q.set('before', before);
    return api('GET', `titles/${a.id}/comments?${q}`);
  },
  add: (a, comment) => api('POST', `titles/${a.id}/comments`, comment),
  remove: (c) => api('DELETE', `comments/${c.id}`),
  like: (c, liked) => api(liked ? 'PUT' : 'DELETE', `comments/${c.id}/like`),
  mine: () => api('GET', 'me/comments'),
};

let demo;
const liked = (id) => local.get('likes', []).includes(id);
const own = (a) =>
  local.get('c.' + a.id, []).map((c) => ({
    id: c.key,
    title: a.id,
    name: c.who,
    turn: c.turn,
    episode: c.ep,
    at: c.at,
    spoiler: c.spoiler,
    text: c.text,
    likes: +liked(c.key),
    liked: liked(c.key),
    mine: true,
    canDelete: true,
  }));
const offline = {
  async load(a, { episode } = {}) {
    demo ??= await get('data/demo-comments.json');
    const others = (demo[a.id] ?? demo.any).map((c, i) => {
      const id = `${a.id}.${i}`;
      return {
        id,
        title: a.id,
        name: c.who,
        turn: 0,
        episode: Math.min(c.ep, a.eps),
        at: Date.now() - c.ago * 36e5,
        spoiler: c.spoiler,
        text: c.text[lang],
        likes: c.up + liked(id),
        liked: liked(id),
      };
    });
    return { items: [...own(a), ...others].filter((c) => !episode || c.episode === episode), more: false };
  },
  async add(a, { episode, text, spoiler }) {
    const { name, turn } = user.get(),
      key = 'm' + Date.now().toString(36);
    local.set('c.' + a.id, [
      { key, who: name, turn, ep: episode, at: Date.now(), spoiler, text },
      ...local.get('c.' + a.id, []),
    ]);
    return own(a)[0];
  },
  async remove(c) {
    const k = 'c.' + c.title;
    local.set(
      k,
      local.get(k, []).filter((x) => x.key !== c.id),
    );
  },
  async like(c, on) {
    const others = local.get('likes', []).filter((x) => x !== c.id);
    local.set('likes', on ? [...others, c.id] : others);
  },
  mine: async () =>
    titles
      .flatMap(own)
      .sort((x, y) => y.at - x.at)
      .slice(0, 10),
};
export const comments = server ? online : offline;
