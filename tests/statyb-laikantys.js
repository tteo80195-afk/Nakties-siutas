/* STATYB: skirtukas „Laikantys elementai“ – perdangos (tipas, storis, tarpatramis), sijos, kolonos, sąramos, laikančios sienos ir radiniai iš
   N.Core.Structure / N.Struct (nieko neskaičiuoja pats). Tikrinama: reikšmės = branduolio reikšmės, redagavimas keičia tuos pačius projekto laukus,
   per didelis tarpatramis pažymimas „reikia konstruktoriaus skaičiavimo“, pasiūlymas (sija su kolonomis) pritaikomas, niekur nėra žodžio „galutinis“. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.bearing && N.Core.Structure, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('erdvus-120'); }); await pg.waitForTimeout(1500);
  const B0 = await pg.evaluate(() => { const p = N.App.p, B = N.Statyb.bearing(p), D = N.Core.Structure.derive(p); return { slabs: B.slabs.map((s) => ({ code: s.code, tMm: s.tMm, limit: s.limit, max: s.maxSpan, ok: s.ok, eng: s.eng, why: s.why, opts: s.opts.length })), core: D.slabs.map((s) => ({ tMm: s.tMm, limit: s.limit, max: s.maxSpan, ok: s.ok })), beams: B.beams.length, cols: B.cols.length, lint: B.lintels, walls: B.walls, finds: B.findings.map((f) => f.code), check: N.Struct.check(p).length, big: N.Core.Structure.bigOpenings(p).length }; });
  chk(B0.slabs.length === B0.core.length && B0.slabs.length >= 1 && B0.slabs.every((s, i) => s.tMm === B0.core[i].tMm && s.limit === B0.core[i].limit && s.max === B0.core[i].max && s.ok === B0.core[i].ok), 'perdangos: storis, tarpatramis ir riba – tie patys kaip branduolio (N.Core.Structure.derive)', B0);
  chk(B0.slabs[0].opts >= 3 && B0.walls.length >= 1 && B0.walls[0].ext > 20 && B0.lint.n >= 5 && B0.lint.need >= 15, `laikančios sienos (${B0.walls[0].ext.toFixed(1)} m išorinių), sąramos ${B0.lint.n} angoms (atrama ≥ ${B0.lint.need} cm), perdangos storio variantai iš lentelės`, B0);
  chk(B0.lint.big.length === B0.big && B0.lint.big.every((q) => q.eng && q.product), `didelės angos su plienine sąrama: ${B0.lint.big.length} – visos pažymėtos „reikia konstruktoriaus skaičiavimo“`, B0.lint.big);
  chk(B0.finds.length === B0.check, 'radiniai – tie patys kaip N.Struct.check', [B0.finds, B0.check]);
  // langas
  await pg.evaluate(() => N.Statyb.open(N.App, 'bear')); await pg.waitForTimeout(400);
  const D0 = await pg.evaluate(() => { const t = document.querySelector('.statyb').textContent; return { tab: [...document.querySelectorAll('.statyb [role="tab"]')].some((x) => x.textContent === 'Laikantys elementai'), pre: /Preliminari patikra – ne konstrukcinis skaičiavimas/.test(t) && /atestuotas konstruktorius/.test(t), tables: [...document.querySelectorAll('.statyb [data-bear]')].map((x) => x.dataset.bear), final: /galutin/i.test(t), flags: document.querySelectorAll('.statyb .st-flag').length }; });
  chk(D0.tab && D0.pre && ['slabs', 'lintels', 'walls'].every((k) => D0.tables.includes(k)) && D0.flags >= 2, 'lange: perdangų, sąramų ir laikančių sienų lentelės su būsenos žymomis; antraštėje – „ne konstrukcinis skaičiavimas“, „atestuotas konstruktorius“', D0);
  chk(!D0.final, 'niekur nėra žodžio „galutinis“');
  // perdangos storis → aukšto laukas p.levels[].slab; riba pagal lentelę; kaina perskaičiuojama
  const est = () => pg.evaluate(() => Math.round(N.estimate(N.App.p, { extras: false }).total));
  const e0 = await est();
  await pg.selectOption('.statyb [data-sx="slabT"]', '34.5'); await pg.waitForTimeout(900);
  const T1 = await pg.evaluate(() => ({ slab: N.getLevel(N.App.p, 0).slab, s: N.Statyb.bearing(N.App.p).slabs[0], open: document.getElementById('dlg').open }));
  chk(T1.slab === 34.5 && T1.s.tMm === 265 && T1.s.limit === 900 && T1.open, 'storesnė perdanga (265 mm): įrašyta į aukšto lauką (34,5 cm), riba 9,0 m', T1);
  { const e1 = await est(); if (e1 === e0) console.log('  (pastaba → K: perdangos storis 220 → 265 mm sąmatos nekeičia – PER-01 įkainis vienas visiems storiams)'); }
  await pg.selectOption('.statyb [data-sx="slabT"]', '30'); await pg.waitForTimeout(900);
  chk((await est()) === e0, 'grąžinus 220 mm – kaina ta pati kaip pradžioje');
  // perdangos tipas → p.exterior.slabType (tas pats laukas kaip skiltyje „Išorė“ ir sluoksnių redaktoriuje)
  await pg.selectOption('.statyb [data-sx="slabType"]', 'PER-02'); await pg.waitForTimeout(900);
  const T2 = await pg.evaluate(() => ({ t: N.App.p.exterior.slabType, preset: N.Statyb.get(N.App.p, 'slab').preset, s: N.Statyb.bearing(N.App.p).slabs.map((x) => [x.code, x.eng, x.why]), sel: (document.getElementById('f-slab') || {}).value }));
  chk(T2.t === 'PER-02' && T2.preset === 'medine' && T2.s.some((x) => x[0] === 'PER-02' && x[1]), 'tipas „medinė“: tas pats projekto laukas, sluoksnių redaktoriuje – medinė sijinė perdanga, žyma „reikia konstruktoriaus skaičiavimo“', T2);
  await pg.selectOption('.statyb [data-sx="slabType"]', 'PER-01'); await pg.waitForTimeout(700);
  // per didelis tarpatramis: vienas 11 × 9 m kambarys be vidinių sienų
  await pg.evaluate(() => { const A = N.App, p = A.p; p.rooms = p.rooms.slice(0, 1); p.rooms[0].pts = [[0, 0], [1100, 0], [1100, 900], [0, 900]]; p.openings = []; p.items = []; p.wallProps = {}; p.eng = null; A.commit(); N.Statyb.open(A, 'bear'); }); await pg.waitForTimeout(1200);
  const O = await pg.evaluate(() => { const B = N.Statyb.bearing(N.App.p); return { s: B.slabs[0], finds: B.findings.map((f) => [f.code, f.span]), props: document.querySelectorAll('.statyb [data-sx="prop"]').length, bad: document.querySelectorAll('.statyb .st-flag.bad').length, need: B.needEng }; });
  chk(!O.s.ok && O.s.eng && O.s.maxSpan > O.s.limit && O.finds.some((f) => f[0] === 'str-span') && O.bad >= 1 && O.need, `tarpatramis ${(O.s.maxSpan / 100).toFixed(1)} m > ${(O.s.limit / 100).toFixed(1)} m: „netinka pagal lentelę – reikia konstruktoriaus skaičiavimo“`, O);
  chk(O.props >= 2, `prie radinio – preliminarūs pasiūlymai su kaina (${O.props})`);
  const eA = await est();
  await pg.evaluate(() => { const bs = [...document.querySelectorAll('.statyb [data-sx="prop"]')]; (bs.find((x) => /kolon/.test(x.textContent)) || bs[0]).click(); }); await pg.waitForTimeout(1300);
  const A1 = await pg.evaluate(() => { const B = N.Statyb.bearing(N.App.p); return { beams: B.beams.map((x) => [x.product, x.len, x.eng, x.cols]), cols: B.cols.map((x) => [x.product, x.eng]), s: B.slabs[0], span: B.findings.filter((f) => f.code === 'str-span').length, sup: (N.App.p.supports || []).length, rows: document.querySelectorAll('.statyb [data-sup]').length, del: document.querySelectorAll('.statyb [data-sx="delSup"]').length }; });
  chk(A1.beams.length === 1 && A1.cols.length >= 1 && A1.span === 0 && A1.s.ok && A1.beams[0][2] && A1.cols.every((c) => c[1]) && A1.rows === A1.sup, `pritaikius pasiūlymą: sija ${A1.beams[0] && A1.beams[0][0]} ir ${A1.cols.length} kolonos (p.supports), tarpatramio radinio nebėra, abu pažymėti „reikia konstruktoriaus skaičiavimo“`, A1);
  chk((await est()) > eA, `sija ir kolonos įkainotos per KAINAS (${eA} → ${await est()} €)`);
  await pg.click('.statyb [data-sx="delSup"]'); await pg.waitForTimeout(1300);
  const A2 = await pg.evaluate(() => { const B = N.Statyb.bearing(N.App.p); return { sup: (N.App.p.supports || []).length, span: B.findings.filter((f) => f.code === 'str-span').length }; });
  chk(A2.sup === 0 && A2.span === 1 && (await est()) === eA, 'pašalinus siją – kolonos irgi pašalintos, radinys grįžta, kaina kaip prieš tai', A2);
  // „Rodyti plane“ uždaro langą; paprastoje versijoje – tie patys duomenys ir kaina, lango nėra
  await pg.click('.statyb [data-sx="focus"]'); await pg.waitForTimeout(700);
  chk(await pg.evaluate(() => !document.getElementById('dlg').open), '„Rodyti plane“ – langas užsidaro, radinys parodomas plane');
  await pg.evaluate(() => N.UIStart.setVersion('simple', true)); await pg.waitForTimeout(600);
  chk((await est()) === eA && await pg.evaluate(() => getComputedStyle(document.querySelector('#menu [data-m="statyb"]')).display === 'none'), 'paprastoje versijoje: kaina ta pati, statybininko lango nėra');
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB LAIKANTYS: KLAIDA ${bad}` : `STATYB LAIKANTYS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
