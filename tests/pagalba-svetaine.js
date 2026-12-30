/* PRODUKTAS: svetaine/index.html – vienas failas, be išorinių nuorodų, telefonas ir kompiuteris be horizontalaus slinkimo,
   visi paveikslai įsikrauna, nėra kainų (€) ir nuorodos į http(s). PGS_SHOTS=aplankas – kadrai. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'svetaine', 'index.html');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL ' + m); } };
(async () => {
  const html = fs.readFileSync(file, 'utf8');
  const text = html.replace(/data:image\/[^"]+/g, '');
  ok(!/https?:\/\//.test(text), 'yra išorinė nuoroda');
  ok(!/€|\bEUR\b/.test(text), 'yra kaina ar valiuta');
  const b = await chromium.launch();
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const pg = await b.newPage({ viewport: vp });
    const req = [], errs = [];
    pg.on('request', (r) => { if (!/^(file|data):/.test(r.url())) req.push(r.url()); });
    pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto('file://' + file);
    await pg.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; }); } });
    const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, imgs: [...document.images].filter((i) => !i.naturalWidth).length, alt: [...document.images].filter((i) => !i.alt).length,
      small: [...document.querySelectorAll('a,summary')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height < 40; }).length, anchors: [...document.querySelectorAll('a[href^="#"]')].filter((a) => !document.querySelector(a.getAttribute('href'))).length }));
    ok(r.sw <= vp.width, `${vp.width}: horizontalus slinkimas ${r.sw}`);
    ok(!r.imgs && !r.alt && !r.anchors, `${vp.width}: paveikslai ${r.imgs}, be alt ${r.alt}, nuorodos ${r.anchors}`);
    ok(!r.small, `${vp.width}: ${r.small} mygtukų žemesni kaip 40 px`);
    ok(!req.length && !errs.length, `${vp.width}: užklausos ${req.length}, klaidos ${errs.join()}`);
    if (process.env.PGS_SHOTS) { fs.mkdirSync(process.env.PGS_SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(process.env.PGS_SHOTS, `svetaine-${vp.width}.png`), fullPage: true }); }
    await pg.close();
  }
  await b.close();
  console.log(fails ? fails + ' klaidos' : 'PASS');
  process.exit(fails ? 1 : 0);
})();
