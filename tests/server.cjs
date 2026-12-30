// Сайт вместе с сервером: регистрация, перенос данных гостя, два устройства, чужие комментарии, обрыв связи.
// Запуск: node tests/server.cjs [папка_для_скриншотов] [сценарий...]. Сервер поднимается сам на пустой базе.
const { run, aspnet, ok, DESK, PHONE, PASS, mail } = require('./browser.cjs');

// Досматривает открытую серию до титров
const watchToCredits = async (g) => {
  await g.click('.start');
  await g.waitForFunction(() => document.querySelector('video').currentTime > 0);
  await g.evaluate(() => {
    const v = document.querySelector('video');
    v.currentTime = v.duration * 0.93;
  });
  await g.waitForSelector('#eps .on.seen');
  await g.evaluate(() => document.querySelector('video').pause());
};
const fill = async (g, form) => {
  for (const [k, x] of Object.entries(form)) await g.fill('#f-' + k, x);
  await g.click('#gate .btn');
};
const errors = (g) => g.$$eval('.err.bad', (e) => e.map((x) => x.textContent));
const saved = (g, key) => g.evaluate((k) => localStorage.getItem('z.' + k), key);
const api = async (g, path) => (await g.context().request.get(new URL('api/' + path, g.url()).href)).json();
const entry = (me, id) => me.library.find((x) => x.title === id);
// Сайт сохраняет в фоне. Ждёт, пока профиль на сервере станет таким, как надо
const settled = async (g, test) => {
  for (let i = 0; i < 40; i++) {
    if (test(await api(g, 'me'))) return true;
    await g.waitForTimeout(150);
  }
  return false;
};

run(aspnet, {
  // Гость смотрит, регистрируется, и всё, что он успел, оказывается на другом его устройстве
  async guest({ open, go, shot }) {
    const g = await open('гость', PHONE);
    ok(
      'нового зрителя не встречает чужой прогресс',
      (await g.locator('.cont').count()) === 0 && /Смотреть/.test(await g.textContent('.act .play')),
      await g.textContent('.act .play'),
    );
    ok('в подвале не сказано, что комментарии вымышлены', !/омментарии/.test(await g.textContent('footer')));
    await go(g, '#anime-berserk-3');
    await watchToCredits(g);
    await g.click('[data-act=rate]');
    await g.click('.score [data-n="8"]');
    await go(g, '#anime-vinland');
    await g.click('[data-act=list]');
    await g.click('.opts button:nth-child(2)');
    await go(g, '#login');
    await g.click('#flip');
    await shot(g, 'signup');
    await fill(g, { nick: 'Каска', email: mail('Каска'), pass: PASS });
    await g.waitForSelector('.arms');
    ok('после регистрации открылся профиль', /Каска/.test(await g.textContent('.arms h1')));
    ok('пароль в браузере не остался', !(await g.evaluate(() => JSON.stringify(localStorage))).includes(PASS));
    ok(
      'записи гостя переехали',
      !(await saved(g, 'progress')) && !(await saved(g, 'list')) && !(await saved(g, 'rating')),
    );
    await shot(g, 'me');

    const two = await open('второе устройство', DESK, '#login');
    await fill(two, { email: mail('Каска'), pass: PASS });
    await two.waitForSelector('.arms');
    await go(two, '#mylist');
    const list = await two.textContent('.mine2');
    ok('список на втором устройстве', /Берсерк/.test(list) && /1 из 25/.test(list) && /оценка 8/.test(list), list);
    await two.click('[data-tab=planned]');
    ok('планы на втором устройстве', /Винланд/.test(await two.textContent('.mine2')));
    await go(two, '#home');
    ok('продолжить можно со следующей серии', /4 серия/.test(await two.textContent('.act .play')));

    // Смотрит дальше на компьютере, потом возвращается к телефону
    await go(two, '#anime-berserk-4');
    await watchToCredits(two);
    ok(
      'прогресс сохранился на сервере',
      await settled(two, (me) => entry(me, 'berserk')?.episode === 4 && entry(me, 'berserk')?.watched.length === 2),
    );
    await go(g, '#home');
    await g.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await g.waitForTimeout(600);
    ok(
      'телефон узнал о просмотренном',
      /5 серия/.test(await g.textContent('.act .play')),
      await g.textContent('.act .play'),
    );

    await go(g, '#profile');
    await g.click('#out');
    await g.waitForSelector('#gate');
    await go(g, '#mylist');
    ok('после выхода список пуст', (await g.locator('.empty').count()) === 1);
    await g.reload();
    await g.waitForSelector('#view > *');
    ok('и после перезагрузки тоже', (await g.locator('.empty').count()) === 1);
  },

  // Что говорит форма, когда сервер отказывает
  async refusals({ open, go, shot }) {
    await open('Гатс', DESK, '', { profile: 'Гатс' });
    const g = await open('форма', PHONE, '#login', { expected: [400, 401, 429] });
    await fill(g, { email: mail('Гатс'), pass: 'не тот пароль' });
    await g.waitForSelector('.err.bad');
    ok('неверный пароль', /не подошли/.test((await errors(g)).join()), await errors(g));
    ok('почта осталась в поле', (await g.inputValue('#f-email')) === mail('Гатс'));

    await g.click('#flip');
    await fill(g, { nick: 'Г', email: mail('Гатс'), pass: PASS });
    ok('короткое имя', /От 2 до 24/.test((await errors(g)).join()), await errors(g));
    await fill(g, { nick: '<Гатс>' });
    ok('недопустимые знаки в имени', /Буквы/.test((await errors(g)).join()), await errors(g));
    await fill(g, { nick: '  гатс ' });
    await g.waitForFunction(() => document.querySelectorAll('.err.bad').length === 2);
    const e = await errors(g);
    ok('занятые имя и почта', /имя/i.test(e[0]) && /занято/.test(e[0]) && /почту/.test(e[1]), e);
    await shot(g, 'taken');

    await g.route('**/api/auth/register', (r) => r.fulfill({ status: 429 }));
    await fill(g, { nick: 'Гриффит' });
    await g.waitForFunction(() => /много/.test(document.querySelector('#gate').textContent));
    ok('слишком много попыток', true);
    await g.unroute('**/api/auth/register');
    await g.route('**/api/auth/register', (r) => r.abort());
    await fill(g, {});
    await g.waitForFunction(() => /связи/.test(document.querySelector('#gate').textContent));
    ok('нет связи', true);
    await g.unroute('**/api/auth/register');
    await fill(g, { email: mail('Гриффит') });
    await g.waitForSelector('.arms');
    ok('после отказов регистрация проходит', /Гриффит/.test(await g.textContent('.arms h1')));
    await go(g, '#home');
  },

  // Двое обсуждают серию, третий только читает
  async talk({ open, go, shot }) {
    const page = '#anime-frieren-2';
    const a = await open('Фрирен', PHONE, page, { profile: 'Фрирен' });
    ok('пустое обсуждение', /никто не написал/.test(await a.textContent('.talk ul')), await a.textContent('.talk ul'));
    await a.fill('#cText', '0:20 <b>какое</b> небо');
    await a.check('#cSpoil', { force: true });
    await a.click('.send .btn');
    await a.waitForSelector('.talk li .veil');
    ok('поле очистилось', (await a.inputValue('#cText')) === '' && !(await a.isChecked('#cSpoil')));

    const b = await open('Химмель', DESK, page, { profile: 'Химмель' });
    const li = b.locator('.talk li').first();
    ok(
      'чужой комментарий виден, спойлер закрыт',
      /Фрирен/.test(await li.textContent()) && (await li.locator('.veil').count()) === 1,
    );
    ok('чужой комментарий не удалить', (await li.locator('[data-del]').count()) === 0);
    await li.locator('.veil').click();
    ok('разметка в чужом тексте не сработала', (await li.locator('.txt b').count()) === 0);
    await li.locator('[data-at]').click();
    await b.waitForFunction(() => document.querySelector('video').currentTime > 19);
    ok('время в комментарии мотает видео', true);
    await b.fill('#cText', 'черновик');
    await li.locator('[data-like]').click();
    await b.waitForFunction(() => document.querySelector('.talk [data-like]').getAttribute('aria-pressed') === 'true');
    ok('отметка не стирает черновик', (await b.inputValue('#cText')) === 'черновик');
    ok('открытый спойлер остаётся открытым', (await li.locator('.veil').count()) === 0);
    await b.waitForTimeout(300);
    await shot(b, 'talk');

    await a.reload();
    await a.waitForSelector('.talk li [data-like]');
    ok('автор видит отметку', /1/.test(await a.textContent('.talk li [data-like]')));

    const c = await open('читатель', PHONE, page);
    ok('гость читает', /Фрирен/.test(await c.textContent('.talk ul')));
    await c.click('.talk [data-like]');
    await c.waitForSelector('#sheet[open]');
    await shot(c, 'asklogin');
    await c.click('#sheet .opts button:nth-child(1)');
    await c.waitForSelector('#gate');
    ok('отметка предлагает войти', true);
    await fill(c, { email: mail('Химмель'), pass: PASS });
    await c.waitForSelector('.talk li');
    ok('после входа вернулся к серии', c.url().endsWith(page), c.url());
    ok(
      'своя отметка видна с другого устройства',
      (await c.getAttribute('.talk [data-like]', 'aria-pressed')) === 'true',
    );

    await go(a, '#profile');
    await a.waitForSelector('.said a');
    ok('комментарий в профиле', /небо/.test(await a.textContent('.said')));
    await go(a, page);
    await a.waitForSelector('[data-del]');
    await a.click('[data-del]');
    await a.click('#sheet .opts button:nth-child(1)');
    await a.waitForFunction(() => /никто не написал/.test(document.querySelector('.talk ul').textContent));
    ok('удаление с подтверждением', true);

    // Длинное обсуждение приходит частями
    for (let i = 1; i <= 25; i++)
      await b.context().request.post(new URL('api/titles/frieren/comments', b.url()).href, {
        data: { episode: 5, text: 'Мысль ' + i, spoiler: false },
      });
    await go(b, '#anime-frieren-5');
    await b.waitForSelector('.talk li');
    const first = await b.locator('.talk li').count();
    await b.click('#more');
    await b.waitForFunction((n) => document.querySelectorAll('.talk li').length > n, first);
    const texts = await b.$$eval('.talk li .txt', (e) => e.map((x) => x.textContent));
    ok('остаток приходит по кнопке', first === 20 && texts.length === 25 && texts[24] === 'Мысль 1', [
      first,
      texts.length,
    ]);
    ok('кнопка исчезла, когда всё показано', (await b.locator('#more').count()) === 0);

    // Сервер не отвечает: текст не теряется
    await b.route('**/api/titles/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await b.fill('#cText', 'не потеряйся');
    await b.click('.send .btn');
    await b.waitForSelector('.toast.on');
    ok('без связи текст остаётся в поле', (await b.inputValue('#cText')) === 'не потеряйся');
  },

  // Настройки одни на всех устройствах, смена пароля выводит чужие
  async profile({ open, go, shot }) {
    const a = await open('Серпико', PHONE, '#profile', { profile: 'Серпико', expected: [400] });
    const b = await open('его второе устройство', DESK, '#login', { expected: [401] });
    await fill(b, { email: mail('Серпико'), pass: PASS });
    await b.waitForSelector('.arms');

    await a.click('#sVoice');
    await a.click('#sheet .opts button:nth-child(3)');
    const before = await a.locator('.arms .crest').innerHTML();
    await a.click('#turn');
    ok('герб сменился', before !== (await a.locator('.arms .crest').innerHTML()));
    await a.click('.sw:has([data-set=autoSkip])');
    ok('настройки дошли до сервера', await settled(a, (me) => me.autoSkip && me.voice === 'struna' && me.turn === 1));
    await b.reload();
    await b.waitForSelector('.arms');
    ok(
      'озвучка на втором устройстве',
      /Третя струна/.test(await b.textContent('#sVoice')),
      await b.textContent('#sVoice'),
    );
    ok('переключатель на втором устройстве', await b.isChecked('[data-set=autoSkip]'));
    const crest = (g) => g.locator('.arms .crest').innerHTML();
    ok('герб на втором устройстве', (await crest(a)) === (await crest(b)));

    await a.click('#pass summary');
    await a.fill('#f-current', 'не тот пароль');
    await a.fill('#f-next', 'новый пароль 1998');
    await shot(a, 'password');
    await a.click('#pass .btn');
    await a.waitForSelector('#pass .err.bad');
    ok('старый пароль проверяется', /не подош/.test((await errors(a)).join()), await errors(a));
    await a.fill('#f-current', PASS);
    await a.click('#pass .btn');
    await a.waitForSelector('.toast.on');
    ok('пароль сменён', /сменён/.test(await a.textContent('.toast')), await a.textContent('.toast'));

    await go(b, '#anime-spice');
    await b.click('[data-act=rate]');
    await b.click('.score [data-n="9"]');
    await b.waitForSelector('.talk [data-login]');
    ok(
      'второе устройство вышло из профиля',
      /ыйдите|ышли|ойдите/.test(await b.textContent('.toast')),
      await b.textContent('.toast'),
    );
    await a.reload();
    await a.waitForSelector('.arms');
    ok('своё устройство осталось в профиле', true);

    await a.click('#drop summary');
    await a.fill('#f-password', 'новый пароль 1998');
    await a.locator('#drop .btn').scrollIntoViewIfNeeded();
    await shot(a, 'drop');
    await a.click('#drop .btn');
    await a.waitForSelector('#gate');
    ok('профиль удалён', /удалён/.test(await a.textContent('.toast')));
    await go(b, '#login');
    await fill(b, { email: mail('Серпико'), pass: 'новый пароль 1998' });
    await b.waitForSelector('.err.bad');
    ok('войти в удалённый профиль нельзя', /не подошли/.test((await errors(b)).join()), await errors(b));
  },

  // Связь пропала и вернулась
  async offline({ open, url }) {
    const g = await open('Изидро', PHONE, '#anime-claymore-1', { profile: 'Изидро' });
    await g.context().setOffline(true);
    await g.click('[data-act=rate]');
    await g.click('.score [data-n="7"]');
    await g.waitForSelector('.toast.on');
    ok('сайт говорит, что не сохранил', /сохранить/.test(await g.textContent('.toast')), await g.textContent('.toast'));
    ok('оценка на экране есть', /7/.test(await g.textContent('[data-act=rate]')));
    await g.context().setOffline(false);
    ok('связь вернулась, оценка дошла', await settled(g, (me) => entry(me, 'claymore')?.rating === 7));

    // Ушли с сайта посреди серии: место не потерялось
    await g.click('.start');
    await g.waitForFunction(() => document.querySelector('video').currentTime > 3);
    await g.goto('about:blank');
    await g.goto(url);
    ok('место в серии дошло при уходе с сайта', await settled(g, (me) => entry(me, 'claymore')?.position > 0));
  },

  // Сервер не отвечает при открытии
  async down({ open, url, shot }) {
    const g = await open('без сервера', PHONE, '#catalog');
    await g.route('**/api/**', (r) => r.abort());
    await g.reload();
    await g.waitForSelector('#again');
    await shot(g, 'down');
    ok('вместо пустой страницы объяснение', /связи/.test(await g.textContent('#view')), await g.textContent('#view'));
    await g.unroute('**/api/**');
    await g.click('#again');
    await g.waitForSelector('#cards a');
    ok('повторить можно без перезагрузки', g.url() === url + '#catalog', g.url());
  },
});
