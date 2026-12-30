// Каталог: аниме, озвучки, расписание. С сервером приходит из базы, без него из файла той же формы.
// Названия, годы, студии и число серий настоящие. Озвучки и расписание вымышлены.
import { server } from './server.js';
import { get } from './api.js';

export const moods = ['swords', 'road', 'worlds', 'depths'];
export let titles = [],
  dubs = [],
  featured = [], // что показать на главной
  schedule = []; // семь дней, с понедельника: [{ title, ep, dub }]

export async function loadCatalog() {
  ({ titles, dubs, featured, schedule } = await get(server ? 'api/catalog' : 'data/catalog.json'));
}
export const byId = (id) => titles.find((t) => t.id === id);
export const dubById = (id) => dubs.find((d) => d.id === id);

// Сегодня: 0 — понедельник
export const today = () => (new Date().getDay() + 6) % 7;
// Сколько серий уже готово в этой озвучке: по расписанию, иначе все
export function ready(a, dub) {
  const e = schedule.flatMap((l, day) => l.filter((x) => x.title === a.id && x.dub === dub).map((x) => [day, x.ep]));
  if (!e.length) return a.eps;
  const out = e.filter((x) => x[0] <= today()).map((x) => x[1]);
  return Math.min(a.eps, out.length ? Math.max(...out) : Math.min(...e.map((x) => x[1])) - 1);
}
