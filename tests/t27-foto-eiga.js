// T27: fotorealistinio vaizdo eiga (mėginiai n/48, likęs laikas, juosta > 0 %) ir kadro proporcijos = 3D lango proporcijos
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(1500);
  await pg.click('#start [data-act="templates"]'); await pg.waitForTimeout(800); // E1.3: šablonų sąrašas – per „Pradėti nuo šablono“
  await (await pg.$('[data-tpl="seimos-100"]') || await pg.$('[data-tpl]')).click();
  await pg.waitForTimeout(2500);
  // kaip vartotojas: nuotraukos langas atidaromas, kai 3D vaizdas jau paruoštas (tekstūros ir šešėliuoklės fone baigtos)
  await pg.waitForFunction(() => N.App.v3 && !N.App.v3._compiling, null, { timeout: 120000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const asp = await pg.evaluate(() => { const c = N.App.v3.renderer.domElement; return c.clientWidth / c.clientHeight; });
  // langas neturi sustingti: matuojame ilgiausią pertrauką tarp laikmačio kvietimų 4 s po atidarymo
  await pg.evaluate(() => { window.__gap = 0; let last = performance.now(); const t0 = last; const id = setInterval(() => { const n = performance.now(); window.__gap = Math.max(window.__gap, n - last); last = n; if (n - t0 > 4000) clearInterval(id); }, 50); });
  if (!(await pg.isVisible('#v3photo'))) { await pg.click('#ekMore'); await pg.click('#ekMorePop >> text=/Fotorealist/i'); } else await pg.click('#v3photo'); // nuo 12-21 mygtukas po „Daugiau“
  await pg.waitForTimeout(4200);
  const gap = await pg.evaluate(() => window.__gap);
  const opts = await pg.$$eval('#d-q option', (o) => o.map((x) => x.value));
  await pg.waitForFunction(() => /šiame kompiuteryje/.test((document.querySelector('#d-m') || {}).textContent || ''), null, { timeout: 30000 }).catch(() => {});
  const mtxt = await pg.$$eval('#d-m option', (o) => o.map((x) => x.textContent));
  const fails = [];
  const [w0, h0] = opts[0].split('x').map(Number);
  if (Math.abs(w0 / h0 - asp) / asp > 0.01) fails.push(`dydžio proporcijos ${w0}×${h0} ≠ 3D lango ${asp.toFixed(3)}`);
  if (gap > 1200) fails.push(`langas sustingo ${Math.round(gap)} ms`);
  if (!mtxt.every((t) => /apie .+ šiame kompiuteryje/.test(t))) fails.push('trukmė ne iš išmatuotos spartos: ' + mtxt.join(' | '));
  if (mtxt.some((t) => /1–3 min|apie 20 s\)/.test(t))) fails.push('liko kietai įrašytas pažadas');
  await pg.selectOption('#d-q', opts[0]);
  await pg.click('#dlgf button[value="go"]');
  let txt = '', pct = 0;
  try {
    await pg.waitForFunction(() => /mėginiai: (<1|\d+)\/\d+ · liko/.test((document.querySelector('.v3prog .mu') || {}).textContent || ''), null, { timeout: 400000 });
    [txt, pct] = await pg.evaluate(() => [document.querySelector('.v3prog .mu').textContent, parseFloat(document.querySelector('.v3prog .bar b').style.width)]);
  } catch (e) { fails.push('eigos tekstas „mėginiai n/N · liko …“ nepasirodė'); }
  if (txt && !/\/48/.test(txt)) fails.push('tikslas ne 48: ' + txt);
  if (txt && !(pct > 0)) fails.push('eigos juosta 0 %');
  const stopped = await pg.evaluate(() => { const b = document.querySelector('.v3prog [data-k=stop]'); if (b) b.click(); return !!b; });
  if (!stopped) fails.push('nėra mygtuko „Baigti dabar“');
  await pg.waitForSelector('#d-dl', { timeout: 400000 });
  const [iw, ih] = await pg.$eval('img.phres', (i) => new Promise((r) => (i.complete ? r([i.naturalWidth, i.naturalHeight]) : (i.onload = () => r([i.naturalWidth, i.naturalHeight])))));
  if (Math.abs(iw / ih - asp) / asp > 0.01) fails.push(`kadras ${iw}×${ih} ≠ 3D lango proporcijos ${asp.toFixed(3)}`);
  if (errs.length) fails.push(...errs.slice(0, 3));
  console.log(fails.length ? 'T27 NEPAVYKO: ' + fails.join('; ') : `T27 OK – ${mtxt[0]} – ${txt.trim()} · juosta ${pct}% · kadras ${iw}×${ih} = 3D langas ${asp.toFixed(3)} · ilgiausia pauzė ${Math.round(gap)} ms`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
