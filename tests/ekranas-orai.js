// EKRANAS – orai, saulėlydis, „Gyvas namas“, „Statybos eiga 3D“ sąsajoje, 1600×900 ir 390×844.
//  „Orai“ mygtukas 3D vaizde (virš paros laiko slankiklio / telefone po 3D juosta), langas: Giedra / Apsiniaukę / Lietus → N.GL.weather.get().sky,
//  Sniegas → snow, Saulėlydis → valanda vakare (saulė žemai), Diena → 14:00; „Gyvas namas“ numatytai išjungtas → N.Ejimas.lifeOn(true/false);
//  „Saulėlydis“ prie slankiklio (kompiuteryje); meniu „Statybos eiga 3D“ – tik statybininkams, atidaro eigą; mygtukai nepersidengia su 3D juosta.
// Paleidimas: node tests/ekranas-orai.js [kadrai]   (paskutinė eilutė „EKRANAS ORAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'orai');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1600, 900], [390, 844]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(2000);
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !N.App.v3._busy, null, { timeout: 45000 }).catch(() => {});
    await pg.evaluate(() => N.App.setStep('out')); await pg.waitForTimeout(1500);
    const L0 = await pg.evaluate(() => { const r = (q) => { const e = document.querySelector(q); return e && e.offsetParent ? e.getBoundingClientRect().toJSON() : null; }; return { wx: r('#ekWx'), bar: r('#v3 .v3bar'), clk: r('#v3clock'), txt: (document.querySelector('#ekWx') || {}).textContent, life: N.Ejimas && N.Ejimas.lifeOn ? N.Ejimas.lifeOn() : null }; });
    chk(L0.wx && /Giedra/.test(L0.txt), `${tag}: 3D vaizde – „Orai“ (${(L0.txt || '').trim()})`, JSON.stringify(L0));
    chk(!ov(L0.wx, L0.bar) && !ov(L0.wx, L0.clk), `${tag}: „Orai“ nepersidengia su 3D juosta ir laikrodžiu`, JSON.stringify(L0));
    chk(L0.life === false, `${tag}: „Gyvas namas“ numatytai išjungtas`);
    await pg.click('#ekWx'); await pg.waitForTimeout(500);
    const P = await pg.evaluate(() => { const p = document.querySelector('#ekWxPop'), r = p.getBoundingClientRect(), v = document.querySelector('#v3').getBoundingClientRect(); return { open: !p.hidden, sky: p.querySelectorAll('[data-wx]').length, snow: !!p.querySelector('[data-wxsnow]'), sun: !!p.querySelector('[data-wxsun]'), life: !!p.querySelector('[data-wxlife]'), inside: r.left >= v.left - 1 && r.right <= v.right + 1 && r.top >= v.top - 1 && r.bottom <= v.bottom + 1 }; });
    chk(P.open && P.sky === 3 && P.snow && P.sun && P.life && P.inside, `${tag}: lange – 3 orai, Sniegas, Saulėlydis, Gyvas namas; telpa 3D vaizde`, JSON.stringify(P));
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-orai.png`) });
    for (const k of ['debesuota', 'lietus', 'giedra']) {
      await pg.click(`#ekWxPop [data-wx="${k}"]`); await pg.waitForTimeout(500);
      chk(await pg.evaluate((k) => N.GL.weather.get().sky === k && !N.GL.weather.get().snow, k), `${tag}: orai „${k}“`);
      if (shots && k === 'lietus') { await pg.waitForTimeout(1500); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-lietus.png`) }); }
    }
    await pg.click('#ekWxPop [data-wxsnow]'); await pg.waitForTimeout(500);
    chk(await pg.evaluate(() => N.GL.weather.get().snow === true && /Sniegas/.test(document.querySelector('#ekWx').textContent)), `${tag}: „Sniegas“ įjungtas, mygtuke – „Sniegas“`);
    if (shots) { await pg.waitForTimeout(1500); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-sniegas.png`) }); }
    await pg.click('#ekWxPop [data-wx="giedra"]'); await pg.waitForTimeout(300);
    await pg.click('#ekWxPop [data-wxsun]'); await pg.waitForTimeout(700);
    const sun = await pg.evaluate(() => (N.App.v3.daylight || {}).hour);
    chk(sun > 16 && sun < 23, `${tag}: „Saulėlydis“ – ${sun && sun.toFixed(2)} val.`);
    if (shots) { await pg.waitForTimeout(1500); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-saulelydis.png`) }); }
    await pg.click('#ekWxPop [data-wxday="14"]'); await pg.waitForTimeout(500);
    chk(await pg.evaluate(() => Math.abs((N.App.v3.daylight || {}).hour - 14) < 0.01), `${tag}: „Diena“ – 14:00`);
    await pg.click('#ekWxPop [data-wxlife]'); await pg.waitForTimeout(500);
    chk(await pg.evaluate(() => N.Ejimas.lifeOn() === true && localStorage.getItem('nk-ej-gyvas') === '1' && !!document.querySelector('#ekWxPop [data-wxwalk]')), `${tag}: „Gyvas namas“ įjungtas (išsaugota), „Eiti pasižiūrėti“`);
    await pg.click('#ekWxPop [data-wxlife]'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => N.Ejimas.lifeOn() === false), `${tag}: „Gyvas namas“ vėl išjungtas`);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
    if (!phone) {
      chk(await pg.evaluate(() => !!document.querySelector('#v3clock .ek-sunset')), `${tag}: prie paros laiko slankiklio – „Saulėlydis“`);
    }
    // statybos eiga 3D – meniu (tik statybininkams)
    const simple = await pg.evaluate(() => { const b = document.querySelector('#menu [data-ekm="eiga"]'); document.querySelector('#mbtn').click(); return { has: !!b, vis: !!(b && b.offsetParent) }; });
    await pg.evaluate(() => document.querySelector('#mbtn').click());
    chk(simple.has && !simple.vis, `${tag}: paprastoje versijoje „Statybos eiga 3D“ meniu nerodoma`, JSON.stringify(simple));
    await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(500);
    await pg.click('#mbtn'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => { const b = document.querySelector('#menu [data-ekm="eiga"]'); return !!(b && b.offsetParent); }), `${tag}: statybininkui meniu – „Statybos eiga 3D“`);
    await pg.click('#menu [data-ekm="eiga"]'); await pg.waitForTimeout(2500);
    const eg = await pg.evaluate(() => { const s = N.Statyb.eiga.state ? N.Statyb.eiga.state() : null; return { s: s && JSON.stringify(s).slice(0, 120), open: !!(s && (s.open || s.on || s.active)) || !!document.querySelector('.v3eiga, #v3eiga, [class*=eiga]') }; });
    chk(await pg.evaluate(() => N.Statyb.eiga.state().open === true && !!document.querySelector('.v3eiga')), `${tag}: „Statybos eiga 3D“ atsidaro`, JSON.stringify(eg));
    await pg.waitForTimeout(1000);
    chk(await pg.evaluate(() => { const b = document.querySelector('#ekWx'); return !b || b.hidden; }), `${tag}: statybos eigos metu „Orai“ nedengia jos laiko juostos`);
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-eiga.png`) });
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS ORAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
