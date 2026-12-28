/* STATYB: namas įkastas į šlaitą / su rūsiu – rūsio ar cokolinio aukšto sienos sluoksniai su hidroizoliacija ir drenažu (statyb-konstrukcijos.js: rūšis „base“).
   Tikrinama: skirtukas tik kai yra požeminis aukštas arba namas įkastas į šlaitą; patikros (hidroizoliacija, XPS, drenažas, žiedinis drenažas šlaite);
   nepakeitus sluoksnių energija ta pati, pastorinus XPS – gerėja; 3D pjūvyje rūsio siena piešiama šiais sluoksniais; dokumentuose – atskira lentelė. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.baseChecks && N.View3D, null, { timeout: 60000 });
  // 1) lygus sklypas be rūsio – rūsio sienos nėra
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1500);
  const F = await pg.evaluate(() => { const p = N.App.p; N.Statyb.open(N.App, 'wall'); return { sl: N.Statyb.slope(p), kinds: N.Statyb.kindsOf(p), tabs: null }; }); await pg.waitForTimeout(300);
  F.tabs = await pg.evaluate(() => [...document.querySelectorAll('.statyb [role="tab"]')].map((x) => x.textContent));
  chk(!F.sl.show && !F.sl.basement && !F.kinds.includes('base') && !F.tabs.includes('Rūsio siena'), 'lygus sklypas be rūsio: skirtuko „Rūsio siena“ nėra', F);
  // 2) tas pats namas šlaite: aukštutinėje pusėje gruntas 1,8 m virš grindų
  const Sl = await pg.evaluate(async () => { const A = N.App, p = A.p, S = p.site; const e0 = N.Norms.energy(p).C1, c0 = N.estimate(p, { extras: false }).total;
    p.site = Object.assign({}, S, { points: [{ id: 'a', x: S.x, y: S.y, z: 180 }, { id: 'b', x: S.x + S.w, y: S.y, z: 180 }, { id: 'c', x: S.x, y: S.y + S.d, z: -200 }, { id: 'd', x: S.x + S.w, y: S.y + S.d, z: -200 }] }); A.commit(); await new Promise((r) => setTimeout(r, 900));
    N.Statyb.open(A, 'base'); await new Promise((r) => setTimeout(r, 400)); const sl = N.Statyb.slope(p), C = N.Statyb.baseChecks(p);
    return { sl, kinds: N.Statyb.kindsOf(p), tabs: [...document.querySelectorAll('.statyb [role="tab"]')].map((x) => x.textContent), rows: document.querySelectorAll('.statyb [data-base] tbody tr').length, ring: C.find((x) => x.id === 'ring').text, floorRl: (() => { const c = N.Statyb.calc(N.Statyb.get(p, 'floor').layers, 'floor'); return c.R; })(), w: ((p.settings || {}).extWall || 40) / 100, body: document.querySelector('.statyb .st-body').textContent, u: parseFloat(document.getElementById('st-uval').textContent.replace(',', '.')) }; });
  chk(Sl.sl.onSlope && Sl.sl.dz > 80 && Sl.sl.show && Sl.sl.buried > 0.5 && Sl.kinds.includes('base') && Sl.tabs.includes('Rūsio siena'), `namas šlaite (aukščių skirtumas po namu ~${(Sl.sl.dz / 100).toFixed(1)} m, įkasta ~${Sl.sl.buried.toFixed(1)} m): atsiranda skirtukas „Rūsio siena“`, Sl.sl);
  // e1228: rūsio sienos U – su gruntu (LST EN ISO 13370, 9.3.3 požeminės sienos formulė), ta pati kaip energinėje klasėje; ranka: 10 tinko + 250 g/b + 240 XPS → sluoksnių R 7,11338; λgr = 2,0
  const zH = Sl.sl.buried, dwH = 2 * (7.11338 + 0.04), dtH = Math.min(dwH, Sl.w + 2 * (Sl.floorRl + 0.04)), uHand = (4 / (Math.PI * zH)) * (1 + (0.5 * dtH) / (dtH + zH)) * Math.log(zH / dwH + 1);
  chk(Sl.rows === 4 && /laikytinas būtinu/.test(Sl.ring) && /Namas šlaite: hidroizoliacija ir drenažas/.test(Sl.body) && /ne geologinė išvada/.test(Sl.body) && Math.abs(Sl.u - uHand) < 0.002, 'šlaite: 4 patikros (hidroizoliacija, šiltinimas grunte, drenažas prie sienos, žiedinis drenažas – „laikytinas būtinu“); U = LST EN ISO 13370 rankinis skaičiavimas; „ne geologinė išvada“', [Sl.rows, Sl.u, uHand, Sl.ring]);
  // 3) namas su rūsiu
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.App.newFromTemplate('su-rusiu'); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.p.levels.some((l) => l.idx < 0), null, { timeout: 60000 }); await pg.waitForTimeout(1500);
  const snap = () => pg.evaluate(() => { const p = N.App.p, e = N.Norms.energy(p); return { c1: e.C1, walls: e.el.walls.ua, cls: e.cls, est: N.estimate(p, { extras: false }).total, dR: N.Statyb.dR(p, 'base') }; });
  const R0 = await snap();
  await pg.evaluate(() => N.Statyb.open(N.App, 'base')); await pg.waitForTimeout(400);
  const D0 = await pg.evaluate(() => ({ tab: [...document.querySelectorAll('.statyb [role="tab"]')].some((x) => x.textContent === 'Rūsio siena'), presets: [...document.querySelectorAll('.statyb [data-st="preset"] option')].map((x) => x.value), flags: [...document.querySelectorAll('.statyb [data-bc]')].map((x) => x.dataset.bc + ':' + x.querySelector('.st-flag').textContent), mats: N.Statyb.get(N.App.p, 'base').layers.map((l) => l.m), sl: N.Statyb.slope(N.App.p) }));
  chk(D0.tab && D0.sl.basement && D0.presets.join() === 'gb-xps,blokai-xps,balta-vonia' && ['hidro-tept', 'xps', 'drenaz-membr', 'drenaz-uzpilas'].every((m) => D0.mats.includes(m)), 'namas su rūsiu: skirtukas „Rūsio siena“, 3 tipiniai sprendimai; numatytieji sluoksniai – g/b, hidroizoliacija, XPS, drenažinė membrana, drenuojantis užpilas', D0);
  chk(D0.flags.join() === 'wp:yra,ins:yra,drain:yra,ring:sprendžia projektuotojas', 'patikros: hidroizoliacija, XPS ir drenažas yra; žiedinis drenažas – „sprendžia projektuotojas“', D0.flags);
  chk(R0.dR === 0, 'nepakeitus sluoksnių energijos skaičiavimas tas pats (varžos skirtumas 0)');
  // XPS 240 → 340 mm: rūsio sienų nuostoliai ir C1 mažėja, sąmata – ne (KAINŲ kodai PAM-05 / 06)
  const setField = async (sel, val) => { await pg.fill(sel, val); await pg.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), sel); await pg.waitForTimeout(900); };
  const iX = await pg.evaluate(() => N.Statyb.get(N.App.p, 'base').layers.findIndex((l) => l.m === 'xps'));
  await setField(`.statyb [data-st="t"][data-i="${iX}"]`, '340');
  const R1 = await snap();
  chk(R1.dR > 2.5 && R1.walls < R0.walls && R1.c1 < R0.c1 && R1.est === R0.est, `XPS 240 → 340 mm: rūsio sienų nuostoliai ${R0.walls.toFixed(2)} → ${R1.walls.toFixed(2)} W/K, C1 mažėja; sąmata nepakito (įkainis – KAINŲ)`, [R0, R1]);
  // pašalinus hidroizoliaciją – įspėjimas lange
  const iH = await pg.evaluate(() => N.Statyb.get(N.App.p, 'base').layers.findIndex((l) => l.m === 'hidro-tept'));
  await pg.click(`.statyb [data-st="del"][data-i="${iH}"]`); await pg.waitForTimeout(900);
  const W = await pg.evaluate(() => ({ flag: document.querySelector('.statyb [data-bc="wp"] .st-flag').textContent, fix: document.querySelector('.statyb [data-bc="wp"] td:last-child').textContent }));
  chk(W.flag === 'trūksta' && /hidroizoliacij/.test(W.fix), 'pašalinus hidroizoliacijos sluoksnį – „trūksta“ su patarimu', W);
  await pg.click('.statyb [data-st="reset"]'); await pg.waitForTimeout(900);
  const R2 = await snap();
  chk(R2.dR === 0 && Math.abs(R2.c1 - R0.c1) < 1e-12, '„Grąžinti numatytuosius“ – energija kaip pradžioje');
  // 3D pjūvis: rūsio siena – rūsio sienos sluoksniai
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); });
  const V = await pg.evaluate(() => { const v = N.App.v3; v.rebuild(); const st = v.statybSet({ cut: true, axis: 'x', pos: 0.45 }); const names = [...new Set(v._statyb.grp.children.filter((o) => o.userData.statyb && o.userData.statyb.kind === 'base').map((o) => o.userData.statyb.name))]; const chips = [...document.querySelectorAll('.v3statyb [data-sp="kind"]')].map((x) => x.textContent); v.statybSet({ cut: false, open: false }); return { count: st.info.count, names, chips }; });
  chk(V.count.base >= 4 && V.names.includes('Gelžbetonis (monolitas)') && V.names.includes('XPS (ekstruzinis polistirenas)') && V.chips.includes('Rūsio siena'), `3D pjūvyje rūsio sienos piešiamos savo sluoksniais (${V.names.length} medžiagos), legendoje – „Rūsio siena“`, V);
  // dokumentai ir paprasta versija
  const Dc = await pg.evaluate(() => ({ csv: /Rūsio \/ cokolinio aukšto siena/.test(N.Statyb.layersCSV(N.App.p)), n: N.Statyb.summary(N.App.p).length }));
  chk(Dc.csv && Dc.n === 6, 'dokumentuose (CSV, PDF lapas) – atskira rūsio sienos sluoksnių lentelė');
  await pg.evaluate(() => N.UIStart.setVersion('simple', true)); await pg.waitForTimeout(600);
  const R3 = await snap();
  chk(R3.est === R0.est && R3.cls === R0.cls && Math.abs(R3.c1 - R0.c1) < 1e-12, 'paprastoje versijoje – ta pati kaina ir energinė klasė');
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB RŪSYS: KLAIDA ${bad}` : `STATYB RŪSYS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
