/* Aplinka (L), P4: aplinkos sluoksniai plane – užrašai nesilieja: stogo šlaitų užrašai, inžineriniai tinklai ir reljefo aukščių užrašai Aplinkos žingsnyje rodomi
   tik įjungus sluoksnį (arba skiltyje „Reljefas“ / „Inžinerija“); užrašai išdėstomi laisvoje vietoje (be persidengimo). Paleidimas: node tests/aplinka-sluoksniai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(1500);
  const probe = () => pg.evaluate(() => {
    const sv = document.querySelector('#svg') || document.querySelector('svg');
    const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => getComputedStyle(e).display !== 'none').length;
    const texts = [...document.querySelectorAll('#svg .t-ep text, #svg text.t-clab, #svg text.t-zg')].map((t) => t.getBoundingClientRect()).filter((r) => r.width > 0);
    let overlap = 0;
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], c = texts[j]; if (a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1) overlap++; }
    return { zone: sv && sv.getAttribute('data-zone'), nets: sv && sv.getAttribute('data-nets'), roofLab: vis('#svg .r-elab'), trench: vis('#svg .eng-trench'), trenchAll: document.querySelectorAll('#svg .eng-trench').length, epText: vis('#svg .t-ep text'), nTexts: texts.length, overlap, layers: document.querySelectorAll('input[data-layer]').length };
  });
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); N.App.applySlope('slope', { dz: 300, dir: 180 }); N.App.commit(); N.App.setStep('ext'); N.App.plan.render(); });
  await pg.waitForTimeout(500);
  let r = await probe();
  ok(r.zone === 'site' && r.roofLab === 0, `Sklypas: stogo šlaitų užrašų nėra (${r.roofLab})`);
  ok(r.trenchAll > 0 && r.trench === 0, `Sklypas: tinklų sluoksnis išjungtas (yra ${r.trenchAll}, matomų ${r.trench})`);
  ok(r.epText === 0, `Sklypas: aukščių užrašų nėra (${r.epText})`);
  ok(r.layers >= 2, `skydelyje yra sluoksnių jungikliai (${r.layers})`);
  // įjungiame tinklus
  await pg.evaluate(() => { N.SiteLayers.set(N.App, 'nets', true); N.App.plan.render(); });
  r = await probe();
  ok(r.nets === '1' && r.trench > 0, `tinklai įjungti: rodomi (${r.trench})`);
  // aukščių užrašai per jungiklį
  await pg.evaluate(() => { N.SiteLayers.set(N.App, 'elev', true); N.App.plan.render(); });
  r = await probe();
  ok(r.epText > 0 && r.nTexts > 0, `aukščių užrašai įjungti (${r.epText})`);
  ok(r.overlap === 0, `užrašai nesidengia (persidengimų ${r.overlap} iš ${r.nTexts})`);
  // reljefo skiltis: užrašai pagal numatymą
  await pg.evaluate(() => { delete N.App.siteElev; N.App.siteNets = false; N.App.extTab = 'relief'; const b = document.querySelector('[data-extab=relief]'); b && b.click(); N.App.plan.render(); });
  await pg.waitForTimeout(300);
  r = await probe();
  ok(r.epText > 0 && r.trench === 0, `Reljefas: aukščių užrašai rodomi, tinklai – ne (${r.epText} / ${r.trench})`);
  ok(r.overlap === 0, `Reljefas: užrašai nesidengia (${r.overlap})`);
  // inžinerijos skiltyje tinklai rodomi (jų jungiklis)
  await pg.evaluate(() => { const b = document.querySelector('[data-extab=eng]'); b && b.click(); N.App.plan.render(); });
  await pg.waitForTimeout(300);
  r = await probe();
  ok(r.zone === 'out' && r.trench > 0, `Inžinerija: tinklai rodomi (${r.trench}, zona ${r.zone})`);
  ok(errs.length === 0, 'be klaidų: ' + errs.slice(0, 2).join(' | '));
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISI OK');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
