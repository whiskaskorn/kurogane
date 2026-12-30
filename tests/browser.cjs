// Общее для сценариев: поднимает сайт, открывает его глазами зрителя и собирает итоги. Нужен Playwright.
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const [dir = 'test-results', ...only] = process.argv.slice(2);
const DESK = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

const res = [];
const ok = (name, passed, got = '') =>
  res.push((passed ? '  ok  ' : 'FAIL  ') + name + (passed ? '' : '  -> ' + JSON.stringify(got)));

const freePort = () =>
  new Promise((done) => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });

// Сайт без сервера: папка site как она есть
function files(port) {
  return spawn('node', ['tools/serve.mjs', port], { cwd: root });
}
// Сайт вместе с ASP.NET на пустой базе
function aspnet(port) {
  const project = path.join(root, 'server/Kurogane'),
    base = path.join(os.tmpdir(), `kurogane-${port}.db`);
  execFileSync('dotnet', ['build', project, '-v', 'q', '--nologo'], { stdio: 'inherit' });
  const server = spawn(
    'dotnet',
    [
      'bin/Debug/net10.0/Kurogane.dll',
      `--urls=http://localhost:${port}`,
      `--ConnectionStrings:Default=Data Source=${base}`,
      // все сценарии идут с одного адреса, обычные ограничения им мешали бы
      '--Limits:AuthPerMinute=10000',
      '--Limits:CommentsPerMinute=10000',
      '--Logging:LogLevel:Default=Warning',
    ],
    { cwd: project, env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development' } },
  );
  server.on('exit', () => ['', '-shm', '-wal'].forEach((x) => fs.rmSync(base + x, { force: true })));
  return server;
}
async function answers(url) {
  for (let i = 0; i < 150; i++) {
    if (
      await fetch(url).then(
        (r) => r.ok,
        () => false,
      )
    )
      return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Сайт не запустился: ' + url);
}

// Прогоняет сценарии одновременно. start: files или aspnet
async function run(start, flows) {
  fs.mkdirSync(dir, { recursive: true });
  const port = process.env.PORT || (await freePort()),
    url = `http://localhost:${port}/`,
    site = process.env.PORT ? null : start(port); // если порт указан, сайт там уже работает
  site?.stderr.pipe(process.stderr);
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    await answers(url);
    // Новый зритель на своём устройстве. expected: какие ответы с ошибкой сценарий вызывает сам
    const open = async (name, device, hash = '', { expected = [], profile } = {}) => {
      const c = await browser.newContext({ locale: 'ru-RU', ...device });
      if (profile) await signUp(c, profile);
      const g = await c.newPage();
      g.setDefaultTimeout(5000);
      g.on('pageerror', (e) => ok(`${name}: ошибка JS ${e.message}`, false));
      g.on('console', (m) => /Content Security Policy/.test(m.text()) && ok(`${name}: ${m.text()}`, false));
      g.on('response', (r) => {
        if (r.status() >= 400 && !expected.includes(r.status())) ok(`${name} ${r.status()} ${r.url()}`, false);
      });
      await g.goto(url + hash);
      await g.waitForSelector('#view > *');
      await g.waitForTimeout(400);
      return g;
    };
    const signUp = async (context, name) => {
      const r = await context.request.post(url + 'api/auth/register', {
        data: { name, email: mail(name), password: PASS },
      });
      if (!r.ok()) throw new Error(`регистрация ${name}: ${r.status()}`);
    };
    const kit = {
      url,
      open,
      shot: (g, n) => g.screenshot({ path: `${dir}/${n}.png` }),
      video: (g) =>
        g.evaluate(() => {
          const v = document.querySelector('video');
          return v && { t: v.currentTime, p: v.paused, d: v.duration };
        }),
      go: async (g, hash) => {
        await g.evaluate((h) => (location.hash = h), hash);
        await g.waitForTimeout(450);
      },
    };
    await Promise.all(
      Object.entries(flows)
        .filter(([k]) => !only.length || only.includes(k))
        .map(([k, f]) =>
          f(kit).catch((e) => ok(`${k} оборвался: ${e.message.split('\n').slice(0, 3).join(' ')}`, false)),
        ),
    );
  } finally {
    await browser.close();
    site?.kill();
  }
  console.log(res.join('\n'));
  process.exitCode = !res.length || res.some((r) => r.startsWith('FAIL')) ? 1 : 0;
}

const PASS = 'черный меч 1997';
// У каждого имени своя почта. Адреса example.com ничьи
const mail = (name) => encodeURIComponent(name).replaceAll('%', '').toLowerCase() + '@example.com';

module.exports = { run, files, aspnet, ok, DESK, PHONE, PASS, mail };
