// node art/scene.js выход.png ширина высота [камера JSON] [взгляд JSON]
const fs = require('fs'),
  { chromium } = require('playwright');
(async () => {
  const [, , o, w, h, cam, look] = process.argv;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage();
  p.setDefaultTimeout(0);
  await p.goto('file://' + __dirname + '/scene.html');
  const t = Date.now();
  const u = await p.evaluate(
    ([w, h, c, l]) => render(w, h, c, l).catch((e) => 'ERR' + e),
    [+w, +h, cam ? JSON.parse(cam) : undefined, look ? JSON.parse(look) : undefined],
  );
  if (u.startsWith('ERR')) throw u;
  fs.writeFileSync(o, Buffer.from(u.split(',')[1], 'base64'));
  console.log(Date.now() - t, 'ms');
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
