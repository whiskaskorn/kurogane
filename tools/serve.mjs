// Локальный просмотр: node tools/serve.mjs [порт]. Умеет отдавать видео частями, иначе перемотка не работает.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../site'),
  port = +process.argv[2] || 8080;
const TYPE = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
  mp4: 'video/mp4',
  txt: 'text/plain',
};
http
  .createServer((q, r) => {
    let f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])));
    if (f.endsWith(path.sep)) f += 'index.html';
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      r.writeHead(404);
      return r.end();
    }
    const size = fs.statSync(f).size,
      h = {
        'content-type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream',
        'accept-ranges': 'bytes',
        'cache-control': 'no-cache',
      },
      m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
    if (!m) {
      r.writeHead(200, { ...h, 'content-length': size });
      return fs.createReadStream(f).pipe(r);
    }
    const a = m[1] ? +m[1] : size - +m[2],
      b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (a >= size || a > b) {
      r.writeHead(416, { 'content-range': `bytes */${size}` });
      return r.end();
    }
    r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 });
    fs.createReadStream(f, { start: a, end: b }).pipe(r);
  })
  .listen(port, () => console.log(`http://localhost:${port}`));
