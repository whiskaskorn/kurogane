// Забирает оценки, цвета и постеры из AniList: node tools/fetch-media.mjs
// Картинки кладёт в site/img/a (в git не попадают), сводку — в site/js/media.js
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { titles } from '../site/js/data.js';
const dir = new URL('../site/img/a/', import.meta.url).pathname;
fs.mkdirSync(dir, { recursive: true });
const curl = (...a) => execFileSync('curl', ['-sfL', '--retry', '3', '--max-time', '40', ...a], { maxBuffer: 5e7 });
const q = `query($i:[Int]){Page(perPage:50){media(idMal_in:$i,type:ANIME){idMal title{romaji}seasonYear episodes averageScore genres format duration trailer{id site}coverImage{extraLarge color}bannerImage}}}`;
const r = JSON.parse(
  curl(
    'https://graphql.anilist.co',
    '-H',
    'Content-Type: application/json',
    '-d',
    JSON.stringify({ query: q, variables: { i: titles.map((t) => t.mal) } }),
  ),
);
const out = {};
for (const m of r.data.Page.media) {
  const t = titles.find((t) => t.mal === m.idMal);
  if (m.episodes !== t.eps || (m.seasonYear ?? t.year) !== t.year)
    console.log(
      'Расхождение:',
      t.id,
      '| AniList:',
      m.title.romaji,
      m.seasonYear,
      m.episodes,
      m.format,
      '| data.js:',
      t.year,
      t.eps,
    );
  const get = (f, u) => fs.existsSync(f) || curl('-o', f, u);
  get(`${dir}${t.id}.src`, m.coverImage.extraLarge);
  if (m.bannerImage) get(`${dir}${t.id}.bsrc`, m.bannerImage);
  out[t.id] = {
    score: m.averageScore,
    color: m.coverImage.color,
    banner: !!m.bannerImage,
    genres: m.genres,
    format: m.format,
    min: m.duration,
    trailer: m.trailer?.site === 'youtube' ? m.trailer.id : undefined,
  };
}
fs.writeFileSync(
  new URL('../site/js/media.js', import.meta.url),
  `// Создано tools/fetch-media.mjs\nexport const media = ${JSON.stringify(out, null, 1)};\n`,
);
console.log(Object.keys(out).length, 'из', titles.length);
