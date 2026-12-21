// Sklypo reglamento patikros (CED-03, agentas B): ranka sudarytas sklypas su žinomais skaičiais.
// Naudojimas: node tests/reglamentas.js; OUT=katalogas (numatyta /tmp/reglamentas) – ekrano kopijos.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app'), OUT = process.env.OUT || '/tmp/reglamentas';
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);

/* Sklypas 20 × 30 m (600 m²), gatvė pietuose. Namas – viena patalpa 10 × 8 m sienų ašimis (siena 40 cm):
   užstatymas 10,4 × 8,4 = 87,36 m²; naudingasis = bendrasis 9,6 × 7,6 = 72,96 m².
   Sienų paviršiai: x 480…1520, y 980…1820 → iki ribų V 4,80, R 4,80, Š 9,80, P 11,80 m.
   Terasa 4 × 3 = 12 m²; įvažiavimas 3 × 6 m, iš jų sklype 3 × 4 = 12 m² (2 m išeina už ribos); veja – ne kietoji danga.
   Želdynai = 600 − 87,36 − 24 = 488,64 m² = 81,44 %. Tankis 14,56 %, intensyvumas 0,1216.
   Stogas dvišlaitis 35°, iškyša 0,5 m: kraigas − karnizas = (8,4 / 2 + 0,5) · tg 35° = 3,291 m. */
const BUILD = `(() => {
  const p = N.newProject('Reglamento testas');
  Object.assign(p.site, { x: 0, y: 0, w: 2000, d: 3000, street: 'S' });
  p.levels = [{ idx: 0, height: 280, slab: 30 }];
  p.rooms = [{ id: 'r1', type: 'living', level: 0, pts: [[500,1000],[1500,1000],[1500,1800],[500,1800]] },
    { id: 't1', type: 'terrace', level: 0, pts: [[600,1850],[1000,1850],[1000,2150],[600,2150]] },
    { id: 'd1', type: 'driveway', level: 0, pts: [[1600,2600],[1900,2600],[1900,3200],[1600,3200]] },
    { id: 'l1', type: 'lawn', level: 0, pts: [[100,100],[1100,100],[1100,900],[100,900]] }];
  Object.assign(p.roof, { type: 'gable', pitch: 35, overhang: 50 });
  p.items = []; p.openings = [];
  return N.normalize(p);
})()`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  let ok = 0, bad = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('KLAIDA:', m); } };
  const near = (a, b, tol = 0.005) => Math.abs(a - b) <= tol;

  // 1. Rodikliai be ribų (informacija) – žinomi skaičiai
  const r1 = await pg.evaluate((B) => {
    const p = eval(B), S = N.Norms.siteReg(p);
    const codes = N.Norms.check(p).filter((f) => f.code === 'cover' || /^reg-/.test(f.code)).map((f) => f.code);
    return { S, codes, coverSTR: N.Norms.coverSTR(600), html: N.Norms.siteInfoHTML(p) };
  }, BUILD);
  const S = r1.S, E = Object.fromEntries(S.edges.map((x) => [x.dir, x]));
  chk(near(S.plot, 600, 0.01), 'sklypo plotas 600 m² → ' + S.plot);
  chk(near(S.foot, 87.36, 0.01) && near(S.cover, 0.1456, 1e-4), 'užstatymas 87,36 m², tankis 14,56 % → ' + S.foot + ' ' + S.cover);
  chk(near(S.gfa, 72.96, 0.01) && near(S.intens, 0.1216, 1e-4), 'intensyvumas 72,96 / 600 = 0,1216 → ' + S.intens);
  chk(S.floors === 1, 'aukštų 1');
  chk(near(E.W.d, 4.8) && near(E.E.d, 4.8) && near(E.N.d, 9.8) && near(E.S.d, 11.8) && E.S.street, 'atstumai V/R/Š/P 4,80/4,80/9,80/11,80, gatvė P → ' + JSON.stringify(S.edges));
  chk(near(S.hard, 24, 0.01) && near(S.green, 488.64, 0.01) && near(S.greenShare, 0.8144, 1e-4), 'kietosios 24 m² (įvažiavimas apkirptas), želdynai 488,64 m² = 81,44 % → ' + S.hard + ' ' + S.green);
  chk(near(S.ridge - S.eave, 4.7 * Math.tan((35 * Math.PI) / 180), 0.002), 'kraigas − karnizas = 4,70 · tg35° = 3,291 m → ' + (S.ridge - S.eave).toFixed(4));
  chk(S.ridge > 6 && S.ridge < 7.5 && near(S.ground, -45, 0.01), 'kraigo aukštis ' + S.ridge.toFixed(2) + ' m nuo žemės −0,45');
  chk(r1.coverSTR === 40, 'STR 1 priedo 1 lentelė: 600 m² → 40 %');
  chk(!r1.codes.length, 'be ribų pažeidimų nėra (STR: 40 %, 0,4) → ' + r1.codes.join(','));
  chk(/Užstatymo tankis/.test(r1.html) && /14,6 %|14,56/.test(r1.html) && /nenustatyta/.test(r1.html), 'rodikliai rodomi ir be ribų');

  // 2. Ribos – kiekviena pažeidžiama tiksliai
  const r2 = await pg.evaluate((B) => {
    const p = eval(B);
    p.site.reg = { cover: 14, intens: 0.12, hRidge: 6, hEave: 3, floors: 1, dist: 5, line: 12, pitchMin: 40, pitchMax: 45, green: 85 };
    p._rev++;
    const f = N.Norms.check(p).filter((x) => x.code === 'cover' || /^reg-/.test(x.code));
    const S = N.Norms.siteReg(p);
    return { f: f.map((x) => ({ c: x.code, t: x.title, fx: x.fx })), ridge: S.ridge, eave: S.eave, list: N.Norms.checklist(p).filter((c) => c.codes.some((k) => k === 'cover' || /^reg-/.test(k))).map((c) => c.name + ':' + c.status) };
  }, BUILD);
  const cnt = (c) => r2.f.filter((x) => x.c === c).length;
  chk(cnt('cover') === 1, 'tankis 14,56 > 14 %');
  chk(cnt('reg-intens') === 1, 'intensyvumas 0,1216 > 0,12');
  chk(cnt('reg-height') === (r2.ridge > 6 ? 1 : 0) + (r2.eave > 3 ? 1 : 0) && cnt('reg-height') >= 1, 'aukščio ribos: kraigas ' + r2.ridge.toFixed(2) + ' / karnizas ' + r2.eave.toFixed(2));
  chk(cnt('reg-floors') === 0, '1 aukštas ≤ 1');
  chk(cnt('reg-dist') === 2 && r2.f.filter((x) => x.c === 'reg-dist').every((x) => /rytų|vakarų/.test(x.t)), 'atstumas 5 m: pažeista tik R ir V (4,80 m)');
  chk(cnt('reg-line') === 1, 'statybos linija 12 m: namas 11,80 m nuo gatvės');
  chk(cnt('reg-pitch') === 1 && r2.f.find((x) => x.c === 'reg-pitch').fx.to === 40, 'nuolydis 35° ∉ 40–45° → taisymas į 40°');
  chk(cnt('reg-green') === 1, 'želdynai 81,44 % < 85 %');
  chk(r2.list.length >= 8 && r2.list.every((s) => /Klaida|Atitinka/.test(s)), 'taisyklių sąraše: ' + r2.list.join(' | '));

  // 3. Ribos, kurios tenkinamos: tik ties riba
  const r3 = await pg.evaluate((B) => {
    const p = eval(B);
    p.site.reg = { cover: 14.56, intens: 0.1216, dist: 4.8, line: 11.8, lineFix: true, green: 81.44, pitchMin: 30, pitchMax: 35 };
    return N.Norms.check(p).filter((x) => x.code === 'cover' || /^reg-/.test(x.code)).map((x) => x.code);
  }, BUILD);
  chk(!r3.length, 'tiksliai ties ribomis – pažeidimų nėra → ' + r3.join(','));
  const r3b = await pg.evaluate((B) => { const p = eval(B); p.site.reg = { line: 10, lineFix: true }; return N.Norms.check(p).filter((x) => x.code === 'reg-line').map((x) => x.title); }, BUILD);
  chk(r3b.length === 1 && /privalomos/.test(r3b[0]), 'privaloma linija 10 m, fasadas 11,80 m → pažeidimas');
  const r3c = await pg.evaluate((B) => { const p = eval(B); p.roof.type = 'flat'; p.site.reg = { pitchMin: 30, pitchMax: 45 }; return N.Norms.check(p).filter((x) => x.code === 'reg-pitch').map((x) => x.title + (x.fx ? '+fx' : '')); }, BUILD);
  chk(r3c.length === 1 && /Plokščias/.test(r3c[0]) && !/\+fx/.test(r3c[0]), 'plokščias stogas, kai leidžiama 30–45° – be automatinio taisymo');

  // 4. Laisvos formos sklypas: nuožulni pietinė riba (0,2400)–(2000,3000); plotas 540 m²
  const r4 = await pg.evaluate((B) => {
    const p = eval(B); p.site.poly = [[0, 0], [2000, 0], [2000, 3000], [0, 2400]]; p._rev++;
    const S = N.Norms.siteReg(p);
    return { plot: S.plot, edges: S.edges, cover: N.Norms.areas(p).cover };
  }, BUILD);
  const sl = r4.edges.find((x) => x.street);
  // artimiausias sienos kampas (480, 1820): |480·600 − (1820 − 2400)·2000| / √(2000² + 600²)
  const want = Math.abs(480 * 600 - (1820 - 2400) * 2000) / Math.hypot(2000, 600) / 100;
  chk(near(r4.plot, 540, 0.01) && near(r4.cover, 87.36 / 540, 1e-4), 'laisvos formos sklypas 540 m², tankis skaičiuojamas nuo jo → ' + r4.plot);
  chk(sl && near(sl.d, want, 0.005), `nuožulni riba: ${want.toFixed(3)} m (rankinis) → ${sl && sl.d.toFixed(3)}`);

  // 5. Skydelis: įvedimas „Išorė ir aplinka“, „Pataisyti“ normų skydelyje
  await pg.evaluate((B) => { N.App.setProject(eval(B)); N.App.showStart(false); N.App.setStep('ext'); }, BUILD);
  await pg.waitForTimeout(800);
  const has = await pg.$('details.sreg');
  chk(!!has, 'skydelyje yra „Sklypo reglamentas“');
  await pg.evaluate(() => { const d = document.querySelector('details.sreg'); d.open = true; d.scrollIntoView(); });
  await pg.fill('#f-rg-pitchMin', '40'); await pg.press('#f-rg-pitchMin', 'Enter'); await pg.waitForTimeout(300);
  await pg.fill('#f-rg-pitchMax', '45'); await pg.press('#f-rg-pitchMax', 'Enter'); await pg.waitForTimeout(300);
  await pg.fill('#f-rg-cover', '30'); await pg.press('#f-rg-cover', 'Enter'); await pg.waitForTimeout(300);
  const r5 = await pg.evaluate(() => ({ reg: N.App.p.site.reg, sum: (document.querySelector('details.sreg summary') || {}).textContent }));
  chk(r5.reg && r5.reg.pitchMin === 40 && r5.reg.pitchMax === 45 && r5.reg.cover === 30, 'ribos įrašytos į p.site.reg → ' + JSON.stringify(r5.reg));
  chk(/3 rib/.test(r5.sum) && /1 pažeid/.test(r5.sum), 'santrauka: 3 ribos, 1 pažeidimas → ' + r5.sum);
  await pg.evaluate(() => { const d = document.querySelector('details.sreg'); if (d) { d.open = true; d.scrollIntoView(); } });
  await pg.screenshot({ path: path.join(OUT, 'reglamentas-skydelis.png') });
  await pg.evaluate(() => { N.App.setStep('cost'); N.App.normsOpen = true; N.App.renderPanel(); });
  await pg.waitForTimeout(500);
  const r6 = await pg.evaluate(() => {
    const t = document.querySelector('.rgtab'); const i = (N.App._nf || []).findIndex((f) => f.code === 'reg-pitch');
    return { table: !!t, rows: t ? t.querySelectorAll('tr').length : 0, idx: i };
  });
  chk(r6.table && r6.rows >= 10, 'normų skydelyje – „Sklypo rodikliai“ (' + r6.rows + ' eil.)');
  await pg.evaluate(() => { const t = document.querySelector('.rgtab'); if (t) t.scrollIntoView(); });
  await pg.screenshot({ path: path.join(OUT, 'reglamentas-normos.png') });
  const fixBtn = await pg.$(`[data-nf="${r6.idx}"] + .nfx .nfix`);
  chk(!!fixBtn, 'nuolydžio radinys turi „Pataisyti“');
  if (fixBtn) { await fixBtn.click(); await pg.waitForTimeout(400); }
  const r7 = await pg.evaluate(() => ({ pitch: N.App.p.roof.pitch, left: N.Norms.check(N.App.p).filter((f) => f.code === 'reg-pitch').length }));
  chk(r7.pitch === 40 && r7.left === 0, 'pataisyta: nuolydis 40°, pažeidimo nebėra → ' + JSON.stringify(r7));
  await pg.evaluate(() => N.App.undo());
  chk((await pg.evaluate(() => N.App.p.roof.pitch)) === 35, 'atšaukus – vėl 35°');

  // 6. Šablonai be ribų: bendrosios STR normos – tik įspėjimai (taikomos, kai detalusis planas nenustato)
  const r8 = await pg.evaluate(() => N.TEMPLATES.map((t) => { const p = N.normalize(t.build()); return [t.id, N.Norms.check(p).filter((f) => f.code === 'cover' || /^reg-/.test(f.code)).map((f) => f.severity + ':' + f.code).join(',')]; }).filter((x) => x[1]));
  chk(!r8.some((x) => /klaida/.test(x[1])), 'šablonuose be reglamento – jokių klaidų → ' + JSON.stringify(r8));
  // K3 (2026-12-21): miesto-3 sklypas padidintas (intensyvumas ≤ 0,4) – šablonuose reglamento įspėjimų nebelieka;
  // pati intensyvumo patikra tikrinama tuo pačiu šablonu, sumažinus sklypą
  chk(r8.length === 0, 'K3: šablonuose be reglamento – reglamento įspėjimų nėra → ' + JSON.stringify(r8));
  const r8b = await pg.evaluate(() => { const t = N.TEMPLATES.find((q) => q.id === 'miesto-3'); const p = N.normalize(t.build()); p.site.w = Math.round(p.site.w * 0.7); p.site.d = Math.round(p.site.d * 0.7); return N.Norms.check(p).filter((f) => f.code === 'reg-intens').map((f) => f.severity); });
  chk(r8b.length === 1 && r8b[0] === 'įspėjimas', 'miesto-3 su sumažintu sklypu (×0,7) – intensyvumo įspėjimas „reg-intens“ → ' + JSON.stringify(r8b));
  chk(!errs.length, 'konsolės klaidos: ' + errs.join(' | '));
  console.log(bad ? `REGLAMENTAS: ${bad} KLAIDŲ (${ok} gerai)` : `REGLAMENTAS OK (${ok}/${ok}) – tankis, intensyvumas, aukštis, aukštai, atstumai, statybos linija, nuolydis, želdynai`);
  process.exitCode = bad ? 1 : 0;
  await b.close(); srv.close();
})();
