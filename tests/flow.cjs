// Проходит по сайту как зритель: плеер, озвучки, вход, комментарии, каталог, список.
// Сначала node tools/serve.mjs 8124, затем node tests/flow.cjs папка_для_скриншотов [сценарий...]. Нужен Playwright.
const { chromium } = require('playwright');
const dir = process.argv[2] || 'test-results';
require('fs').mkdirSync(dir, { recursive: true });
const res = [];
const ok = (n, c, x = '') => res.push((c ? '  ok  ' : 'FAIL  ') + n + (c ? '' : '  -> ' + JSON.stringify(x)));
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const open = async (name, o, hash = '', init) => {
    const c = await b.newContext({ locale: 'ru-RU', ...o });
    const g = await c.newPage();
    g.setDefaultTimeout(4000);
    g.on('pageerror', (e) => ok(name + ': ошибка JS ' + e.message, false));
    g.on('response', (r) => r.status() >= 400 && ok(name + ' ' + r.status() + ' ' + r.url(), false));
    if (init) await g.addInitScript(init);
    await g.goto('http://localhost:' + (process.env.PORT || 8124) + '/' + hash);
    await g.waitForTimeout(500);
    return g;
  };
  const D = { viewport: { width: 1440, height: 900 } },
    M = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
  const vid = (g) =>
    g.evaluate(() => {
      const v = document.querySelector('video');
      return v && { t: v.currentTime, p: v.paused, d: v.duration };
    });
  const shot = (g, n) => g.screenshot({ path: `${dir}/${n}.png` });
  const flows = {
    async player() {
      const g = await open('player', D);
      await g.click('.act .play');
      await g.waitForTimeout(1300);
      let v = await vid(g);
      ok('главная: кнопка серии включает видео с места остановки', v && !v.p && v.t > 24 && v.t < 30, v);
      await g.mouse.move(600, 300);
      await g.waitForTimeout(300);
      await shot(g, 'play');
      await g.keyboard.press('Space');
      await g.waitForTimeout(150);
      v = await vid(g);
      ok('пробел ставит на паузу', v.p, v);
      const t0 = v.t;
      await g.keyboard.press('ArrowRight');
      await g.waitForTimeout(200);
      v = await vid(g);
      ok('стрелка мотает на 5 секунд', Math.abs(v.t - t0 - 5) < 0.3, [t0, v.t]);
      await g.keyboard.press('m');
      await g.waitForTimeout(100);
      ok('M выключает звук', await g.evaluate(() => document.querySelector('video').muted));
      await g.click('[data-p=speed]');
      await g.click('.opts button:nth-child(4)');
      ok('скорость 1.5', (await g.evaluate(() => document.querySelector('video').playbackRate)) === 1.5);
      await g.click('#dubs [data-dub=koster]');
      await g.waitForTimeout(200);
      const h = await g.textContent('#sheet h2');
      ok('озвучка без этой серии объясняет это', /12/.test(h) && /не вышла/.test(h), h);
      await shot(g, 'notyet');
      await g.click('#sheet .opts button:nth-child(1)');
      await g.waitForTimeout(500);
      ok('переход к серии 10', /Серия 10/.test(await g.textContent('#now')), await g.textContent('#now'));
      await g.click('[data-go="13"]');
      await g.waitForTimeout(300);
      ok(
        'серия 13 в этой озвучке недоступна, предложены другие',
        await g.evaluate(() => document.querySelector('#sheet').open),
      );
      await g.click('#sheet .opts button:nth-child(1)');
      await g.waitForTimeout(600);
      ok(
        'серия 13 включилась в другой озвучке',
        /Серия 13/.test(await g.textContent('#now')) && !(await vid(g)).p,
        await vid(g),
      );
      ok('адрес страницы обновился', g.url().endsWith('#anime-berserk-13'), g.url());
      await g.evaluate(() => {
        const v = document.querySelector('video');
        v.currentTime = v.duration - 0.4;
      });
      await g.waitForSelector('.over:not([hidden]) span');
      await shot(g, 'end');
      ok(
        'серия отмечена просмотренной',
        await g.evaluate(() => document.querySelector('#eps [data-go="13"]').classList.contains('seen')),
      );
      await g.click('.over [data-p=next]');
      await g.waitForTimeout(500);
      ok('следующая серия', /Серия 14/.test(await g.textContent('#now')));
      await g.click('#langs [data-lang=en]');
      await g.waitForTimeout(600);
      ok(
        'смена языка на месте, видео продолжается',
        /Episode 14/.test(await g.textContent('#now')) && !(await vid(g)).p,
        [await g.textContent('#now'), await vid(g)],
      );
      await g.click('#tabs a:nth-child(1)');
      await g.waitForTimeout(500);
      ok('уход со страницы: видео убрано', await g.evaluate(() => !document.querySelector('video')));
      ok('главная помнит серию', /14/.test(await g.textContent('.act .play')), await g.textContent('.act .play'));
    },
    async talk() {
      const g = await open('talk', M, '#anime-berserk-12');
      await g.tap('[data-login]');
      await g.waitForTimeout(400);
      await g.tap('#gate .btn');
      await g.waitForTimeout(100);
      ok('пустая форма входа показывает ошибки', (await g.locator('.err.bad').count()) === 2);
      await shot(g, 'autherr');
      await g.tap('#flip');
      await g.fill('#f-nick', 'Каска');
      await g.fill('#f-email', 'a@b.co');
      await g.fill('#f-pass', '12345678');
      await g.tap('#gate .btn');
      await g.waitForTimeout(600);
      ok('после входа вернулись к серии', g.url().endsWith('#anime-berserk-12'), g.url());
      ok('пароль не сохранён', !(await g.evaluate(() => JSON.stringify(localStorage))).includes('12345678'));
      await g.fill('#cText', '0:20 <b>вот</b> это кадр');
      await g.check('#cSpoil', { force: true });
      await g.tap('.send .btn');
      await g.waitForTimeout(200);
      const li = g.locator('.talk li').first();
      ok(
        'комментарий появился, спойлер закрыт',
        (await li.locator('.veil').count()) === 1 && /Каска/.test(await li.textContent()),
        await li.textContent(),
      );
      await li.locator('.veil').tap();
      ok('разметка в тексте не сработала', (await li.locator('.txt b').count()) === 0);
      await li.scrollIntoViewIfNeeded();
      await shot(g, 'comment');
      await li.locator('[data-at]').tap();
      await g.waitForTimeout(700);
      const v = await vid(g);
      ok('время в комментарии мотает видео', v.t > 19.5 && v.t < 22 && !v.p, v);
      await shot(g, 'mplay');
      await g.locator('.talk li').nth(1).locator('[data-like]').tap();
      ok('лайк считается', /15/.test(await g.locator('.talk li').nth(1).textContent()));
      await g.evaluate(() => (location.hash = '#profile'));
      await g.waitForTimeout(400);
      await shot(g, 'profile');
      ok('комментарий виден в профиле', /вот/.test(await g.textContent('.said')));
      await g.goBack();
      await g.waitForTimeout(400);
      await g.locator('[data-del]').first().tap();
      ok('удаление комментария', !/Каска/.test(await g.textContent('.talk ul')));
    },
    async touch() {
      const g = await open('touch', M, '#anime-frieren-3');
      await g.tap('.start');
      await g.waitForTimeout(3300);
      ok('управление прячется', !(await g.evaluate(() => document.querySelector('.pl').classList.contains('ui'))));
      await g.touchscreen.tap(195, 120);
      await g.waitForSelector('.pl.ui');
      await shot(g, 'touch');
      ok(
        'касание показывает управление, видео идёт',
        (await g.evaluate(() => document.querySelector('.pl').classList.contains('ui'))) && !(await vid(g)).p,
      );
      const a = (await vid(g)).t;
      await g.touchscreen.tap(350, 120);
      await g.waitForTimeout(90);
      await g.touchscreen.tap(350, 120);
      await g.waitForTimeout(250);
      const c = (await vid(g)).t;
      ok('двойное касание справа: +10 секунд', c - a > 9.5 && c - a < 12.5, [a, c]);
      await g.evaluate(() => scrollTo(0, 900));
      await g.waitForTimeout(300);
      await shot(g, 'sticky');
      const r = await g.evaluate(() => document.querySelector('.pl').getBoundingClientRect().top);
      ok('плеер остаётся вверху при прокрутке', Math.abs(r) < 1, r);
      ok('двойное касание не включает полный экран', await g.evaluate(() => !document.fullscreenElement));
      await g.evaluate(() => scrollTo(0, 0));
      await g.tap('[data-act=rate]');
      await g.waitForTimeout(350);
      await shot(g, 'rate');
      await g.tap('.score [data-n="9"]');
      ok('оценка сохранилась', /9/.test(await g.textContent('[data-act=rate]')));
      await g.tap('[data-act=list]');
      await g.tap('.opts button:nth-child(3)');
      ok('статус изменён', /Просмотрено/.test(await g.textContent('[data-act=list]')));
    },
    async cat() {
      const g = await open('cat', D, '#catalog');
      await g.selectOption('[data-k=genre]', 'Horror');
      await g.selectOption('[data-k=year]', 'y90');
      const n = await g.locator('#cards a').count();
      ok('фильтр: ужасы до 2000', n > 0 && n < 5, n);
      await shot(g, 'filter');
      await g.selectOption('[data-k=dub]', 'struna');
      await g.click('#reset');
      ok('сброс фильтра', (await g.locator('#cards a').count()) === 24);
      await g.selectOption('[data-k=sort]', 'top');
      const s = await g.$$eval('#cards .ep b', (e) => e.map((x) => +x.textContent));
      ok(
        'сортировка по оценке',
        s.every((x, i) => !i || s[i - 1] >= x),
        s,
      );
      await g.evaluate(() => scrollTo(0, 900));
      await g.waitForTimeout(200);
      await g.locator('#cards a').nth(14).click();
      await g.waitForTimeout(400);
      ok('страница открылась сверху', (await g.evaluate(() => scrollY)) === 0);
      await g.goBack();
      await g.waitForTimeout(400);
      const y = await g.evaluate(() => scrollY);
      ok('назад: место в каталоге на месте', Math.abs(y - 900) < 60, y);
      await g.keyboard.press('/');
      await g.keyboard.type('жажда');
      await g.waitForTimeout(100);
      ok('поиск находит', (await g.locator('#found a').count()) === 1);
      await g.keyboard.press('Enter');
      await g.waitForTimeout(500);
      ok('ввод открывает результат', /anime-vampired/.test(g.url()), g.url());
      await shot(g, 'film');
      await g.evaluate(() => (location.hash = '#anime-nope'));
      await g.waitForTimeout(300);
      ok('неизвестное аниме: понятная страница', (await g.locator('.lost').count()) === 1);
      await shot(g, 'lost');
      await g.evaluate(() => (location.hash = '#home'));
      await g.waitForTimeout(400);
      await g.click('[data-mood=depths]');
      await g.waitForTimeout(400);
      ok(
        'подборка с главной открывает фильтр',
        (await g.textContent('.ask')).includes('Мрак'),
        await g.textContent('.ask'),
      );
    },
    async swipe() {
      const g = await open('swipe', M);
      await g.waitForTimeout(400);
      await g.tap('#hDub');
      await g.waitForTimeout(150);
      await shot(g, 'hdub');
      await g.tap('.opts button:nth-child(2)');
      ok('озвучка меняется на главной', await g.evaluate(() => !document.querySelector('#sheet').open));
      await g.tap('[data-day="4"]');
      ok('день недели', (await g.locator('#eps a').count()) > 0);
      await g.tap('.stage', { position: { x: 190, y: 150 } });
      await g.waitForTimeout(400);
      ok('касание постера открывает аниме', /anime-/.test(g.url()), g.url());
      await g.evaluate(() => (location.hash = '#mylist'));
      await g.waitForTimeout(300);
      await g.tap('[data-tab=dropped]');
      await shot(g, 'empty');
      ok('пустой список', (await g.locator('.empty').count()) === 1);
      await g.tap('[data-tab=done]');
      ok('просмотренное', /Волчица/.test(await g.textContent('.mine2')));
    },
  };
  const only = process.argv.slice(3);
  await Promise.all(
    Object.entries(flows)
      .filter(([k]) => !only.length || only.includes(k))
      .map(([k, f]) => f().catch((e) => ok(k + ' оборвался: ' + e.message.split('\n')[0], false))),
  );
  await b.close();
  console.log(res.join('\n'));
  process.exitCode = res.some((r) => r.startsWith('FAIL')) ? 1 : 0;
})();
