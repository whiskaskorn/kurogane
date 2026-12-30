// Забирает оценки, цвета и постеры из AniList: node tools/fetch-media.mjs
// Картинки кладёт в site/img/a (в git не попадают), остальное дописывает в site/data/catalog.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const site = fileURLToPath(new URL('../site', import.meta.url)),
  file = path.join(site, 'data/catalog.json'),
  dir = path.join(site, 'img/a'),
  catalog = JSON.parse(fs.readFileSync(file, 'utf8'));
fs.mkdirSync(dir, { recursive: true });
const curl = (...a) => execFileSync('curl', ['-sfL', '--retry', '3', '--max-time', '40', ...a], { maxBuffer: 5e7 });
const get = (f, u) => fs.existsSync(f) || curl('-o', f, u);

const query = `query($i:[Int]){Page(perPage:50){media(idMal_in:$i,type:ANIME){idMal title{romaji}seasonYear episodes averageScore genres format duration trailer{id site}coverImage{extraLarge color}bannerImage}}}`;
const answer = JSON.parse(
  curl(
    'https://graphql.anilist.co',
    '-H',
    'Content-Type: application/json',
    '-d',
    JSON.stringify({ query, variables: { i: catalog.titles.map((t) => t.mal) } }),
  ),
);
for (const m of answer.data.Page.media) {
  const t = catalog.titles.find((t) => t.mal === m.idMal);
  if (m.episodes !== t.eps || (m.seasonYear ?? t.year) !== t.year)
    console.log(
      `Расхождение: ${t.id}, у нас ${t.year} и ${t.eps} сер., в AniList ${m.seasonYear} и ${m.episodes} сер.`,
    );
  get(path.join(dir, `${t.id}.src`), m.coverImage.extraLarge);
  if (m.bannerImage) get(path.join(dir, `${t.id}.bsrc`), m.bannerImage);
  Object.assign(t, {
    score: m.averageScore,
    color: m.coverImage.color,
    genres: m.genres,
    format: m.format,
    min: m.duration,
    trailer: m.trailer?.site === 'youtube' ? m.trailer.id : undefined,
  });
}

// Короткое пишет в одну строку, длинное разворачивает: так файл удобно править руками
function print(x, pad = '') {
  const flat = JSON.stringify(x, null, 1)
    .replace(/\n\s*/g, ' ')
    .replace(/^\[ (.*) \]$/, '[$1]');
  if (typeof x !== 'object' || x === null || pad.length + flat.length < 110) return flat;
  const inner = pad + '  ',
    list = Array.isArray(x),
    rows = list
      ? x.map((v) => print(v, inner))
      : Object.entries(x)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => `${JSON.stringify(k)}: ${print(v, inner)}`);
  return `${list ? '[' : '{'}\n${rows.map((r) => inner + r).join(',\n')}\n${pad}${list ? ']' : '}'}`;
}
fs.writeFileSync(file, print(catalog) + '\n');
console.log(answer.data.Page.media.length, 'из', catalog.titles.length);
