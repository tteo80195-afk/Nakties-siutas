/* STATYB: tas pats projektas abiejose versijose. Perjungus versiją projektas ir kaina nesikeičia; paprastoje versijoje statybininko
   dalykai nematomi; statybininko lange sluoksnių redaktorius keičia U vertę ir energijos skaičiavimą, o nepakeisti sluoksniai – nieko. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.open, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('simple', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1200);
  // projekto atspaudas be sąsajos būsenos (p.ui – versija; _rev – keitimų skaitiklis; updated – išsaugojimo laiko žyma)
  const snap = () => pg.evaluate(() => { const A = N.App, q = JSON.parse(JSON.stringify(A.p)); delete q.ui; delete q._rev; delete q.sim; delete q.updated; const e = N.Norms.energy(A.p); return { json: JSON.stringify(q), est: Math.round(N.estimate(A.p, { extras: false }).total * 100) / 100, cls: e.cls, c1: e.C1, uWall: e.uWall, uRoof: e.uRoof, uFloor: e.uFloor, ver: N.UIStart.version(A.p), statyb: A.p.statyb || null }; });
  const vis = () => pg.evaluate(() => { const v = (el) => !!el && getComputedStyle(el).display !== 'none'; document.getElementById('menu').hidden = false; const r = { menu: v(document.querySelector('#menu [data-m="statyb"]')), bar: v(document.getElementById('v3statyb')), panel: [...document.querySelectorAll('#panel [data-statyb]')].some((x) => v(x) && v(x.parentNode)) }; document.getElementById('menu').hidden = true; return r; });

  await pg.click('#steps li[data-step="out"]'); await pg.waitForTimeout(900);
  const s0 = await snap();
  chk(s0.ver === 'simple' && !s0.statyb, 'paprasta versija: projekte nėra p.statyb');
  const diff = (a, b) => { const out = []; const walk = (x, y, k) => { if (JSON.stringify(x) === JSON.stringify(y) || out.length > 8) return; if (x && y && typeof x === 'object' && typeof y === 'object') new Set(Object.keys(x).concat(Object.keys(y))).forEach((q) => walk(x[q], y[q], k + '.' + q)); else out.push(k + ': ' + String(JSON.stringify(x)).slice(0, 60) + ' → ' + String(JSON.stringify(y)).slice(0, 60)); }; walk(JSON.parse(a), JSON.parse(b), 'p'); return out; };
  const v0 = await vis();
  chk(!v0.menu && !v0.panel && !v0.bar, 'paprastoje versijoje statybininko mygtukai nematomi (meniu, skiltis „Išorė“, 3D juosta)', v0);
  chk(await pg.evaluate(() => !document.querySelector('.statyb')), 'paprastoje versijoje langas neatidarytas');

  // → statybininko versija
  await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(900);
  await pg.click('#steps li[data-step="out"]'); await pg.waitForTimeout(700);
  const s1 = await snap(), v1 = await vis();
  chk(s1.ver === 'builder' && s1.json === s0.json, 'perjungus į statybininko versiją projektas tas pats (JSON sutampa)', s1.json === s0.json ? undefined : diff(s0.json, s1.json));
  chk(s1.est === s0.est, `kaina ta pati: ${s0.est} = ${s1.est}`, [s0.est, s1.est]);
  chk(s1.cls === s0.cls && s1.c1 === s0.c1 && s1.uWall === s0.uWall, 'energinė klasė ir U vertės tos pačios');
  chk(v1.menu && v1.panel, 'statybininko versijoje mygtukai matomi (meniu ir skiltis „Išorė → Konstrukcija“)', v1);

  // langas: 6 skirtukai, numatytieji sluoksniai, U artima energijos skaičiavimo U
  await pg.evaluate(() => document.querySelector('#panel [data-statyb="wall"]').click()); await pg.waitForTimeout(400);
  const d0 = await pg.evaluate(() => ({ open: document.getElementById('dlg').open, tabs: [...document.querySelectorAll('.statyb [data-st="tab"][role="tab"]')].map((x) => x.textContent), rows: document.querySelectorAll('.statyb .st-tbl tbody tr').length, u: parseFloat(document.getElementById('st-uval').textContent.replace(',', '.')), presets: document.querySelectorAll('.statyb [data-st="preset"] option').length, svg: !!document.querySelector('.statyb svg.st-sec rect') }));
  chk(d0.open && d0.tabs.length >= 6 && ['Siena', 'Stogas', 'Grindys ant grunto', 'Perdanga', 'Pamatai', 'Energinė klasė'].every((t) => d0.tabs.includes(t)) && d0.rows >= 4 && d0.presets >= 7 && d0.svg, 'langas atidarytas: skirtukai (5 konstrukcijos + energinė klasė), sluoksnių lentelė, ≥ 7 sienų sprendimai, pjūvio eskizas', d0);
  chk(Math.abs(d0.u - s1.uWall) / s1.uWall < 0.05, `sienos U iš sluoksnių (${d0.u}) sutampa su energijos skaičiavimo U (${s1.uWall.toFixed(3)}) ±5 %`);
  const s2 = await snap();
  chk(s2.json === s1.json && s2.est === s1.est, 'vien atidarius langą projektas ir kaina nepasikeitė');

  // λ keitimas: blokeliai 0,18 → 0,30 (prastesni) – U didėja, kaina nesikeičia (kaina – KAINŲ kodai), energija reaguoja
  const setField = async (sel, val) => { await pg.fill(sel, val); await pg.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), sel); await pg.waitForTimeout(700); };
  const iBlok = await pg.evaluate(() => N.Statyb.get(N.App.p, 'wall').layers.findIndex((l) => l.m === 'keram-blok'));
  await setField(`.statyb [data-st="lam"][data-i="${iBlok}"]`, '0,30');
  const s3 = await snap(), u3 = await pg.evaluate(() => parseFloat(document.getElementById('st-uval').textContent.replace(',', '.')));
  chk(u3 > d0.u && s3.uWall > s1.uWall && s3.c1 > s1.c1, `prastesnė blokelių λ: U ${d0.u} → ${u3}, energijos skaičiavime ${s1.uWall.toFixed(4)} → ${s3.uWall.toFixed(4)}, C1 didėja`);
  chk(s3.est === s1.est && s3.statyb && s3.statyb.k.wall, 'kaina nepakito (λ nekeičia įkainio), pakeitimas įrašytas p.statyb');
  chk(await pg.evaluate(() => document.getElementById('dlg').open), 'langas lieka atidarytas po pakeitimo');

  // pagrindinio šiltinimo storis → tas pats projekto laukas (p.exterior.insWall), kaina keičiasi per bendrą sąmatą
  const iMain = await pg.evaluate(() => N.Statyb.get(N.App.p, 'wall').layers.findIndex((l) => l.main));
  await setField(`.statyb [data-st="t"][data-i="${iMain}"]`, '300');
  const s4 = await snap(), ins4 = await pg.evaluate(() => N.App.p.exterior.insWall);
  chk(ins4 === 30 && s4.uWall < s3.uWall && s4.est !== s3.est, `šiltinimo storis 300 mm → p.exterior.insWall = 30 cm, U mažėja, sąmata perskaičiuota (${s3.est} → ${s4.est})`, { ins4 });

  // perjungus atgal į paprastą – niekas neprarasta: tas pats projektas, kaina, energija; mygtukai paslėpti
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('simple', true); }); await pg.waitForTimeout(900);
  const s5 = await snap(), v5 = await vis();
  chk(s5.ver === 'simple' && s5.json === s4.json && s5.est === s4.est && s5.uWall === s4.uWall && s5.cls === s4.cls, 'atgal į paprastą: projektas (su p.statyb), kaina, U ir klasė tie patys', s5.json === s4.json ? [s4.est, s5.est, s4.uWall, s5.uWall] : diff(s4.json, s5.json));
  chk(!v5.menu && !v5.panel && !v5.bar, 'paprastoje versijoje statybininko mygtukai vėl nematomi', v5);
  await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(700);
  const s6 = await snap();
  chk(s6.json === s4.json && s6.est === s4.est, 'vėl į statybininko: tas pats projektas ir kaina', s6.json === s4.json ? [s4.est, s6.est] : diff(s4.json, s6.json));

  // tipinis sprendimas ir „Grąžinti numatytuosius“
  await pg.evaluate(() => N.Statyb.open(N.App, 'wall')); await pg.waitForTimeout(300);
  await pg.selectOption('.statyb [data-st="preset"]', 'karkasas'); await pg.waitForTimeout(900);
  const s7 = await pg.evaluate(() => ({ st: N.App.p.exterior.structure, preset: N.Statyb.get(N.App.p, 'wall').preset, frac: N.Statyb.get(N.App.p, 'wall').layers.some((l) => l.frac > 0), custom: N.Statyb.get(N.App.p, 'wall').custom }));
  chk(s7.st === 'SIE-04' && s7.preset === 'karkasas' && s7.frac && !s7.custom, 'tipinis sprendimas „Medinis karkasas“ → esamas kodas SIE-04 (kaina per KAINAS), sluoksniai su karkaso dalimi', s7);
  await pg.selectOption('.statyb [data-st="preset"]', 'clt'); await pg.waitForTimeout(900);
  chk(await pg.evaluate(() => !!document.querySelector('.statyb .st-near') && N.Statyb.get(N.App.p, 'wall').layers.some((l) => l.m === 'clt')), 'CLT: sluoksniai – CLT, kaina pažymėta „pagal artimiausią įkainį – tikslinama“');
  await pg.click('.statyb [data-st="reset"]'); await pg.waitForTimeout(800);
  chk(await pg.evaluate(() => !N.Statyb.get(N.App.p, 'wall').custom && N.Statyb.dR(N.App.p, 'wall') === 0), '„Grąžinti numatytuosius“ – rankinių sluoksnių nebėra');

  // kiti skirtukai ir energinė klasė
  for (const k of ['roof', 'floor', 'slab', 'found']) {
    await pg.click(`.statyb [data-st="tab"][data-tab="${k}"]`); await pg.waitForTimeout(200);
    const r = await pg.evaluate(() => ({ u: parseFloat(document.getElementById('st-uval').textContent.replace(',', '.')), rows: document.querySelectorAll('.statyb .st-tbl tbody tr').length, pre: document.querySelectorAll('.statyb [data-st="preset"] option').length }));
    chk(r.u > 0 && r.rows >= 3 && r.pre >= 3, `skirtukas „${k}“: sluoksniai ${r.rows}, sprendimai ${r.pre}, U = ${r.u}`, r);
  }
  await pg.click('.statyb [data-st="tab"][data-tab="energy"]'); await pg.waitForTimeout(300);
  const e0 = await pg.evaluate(() => ({ cls: document.getElementById('st-cls').textContent, norm: N.Norms.energy(N.App.p).cls, rows: [...document.querySelectorAll('.statyb [data-er]')].map((x) => x.dataset.er), pre: /ne sertifikatas/.test(document.querySelector('.statyb .st-pre').textContent), miss: [...document.querySelectorAll('.statyb [data-miss]')].map((x) => x.dataset.miss) }));
  chk(e0.cls === e0.norm && ['c1', 'c2', 'n50', 'eta', 'aei', 'henv'].every((k) => e0.rows.includes(k)) && e0.miss.join() === 'A+,A++', `energinė klasė ${e0.cls} = bendras skaičiavimas; reikalavimų lentelė ir „ko trūksta“ iki A+ ir A++`, e0);
  chk(e0.pre, 'aiškiai pažymėta „Preliminarus įvertinimas – ne sertifikatas“');
  // blogas sandarumas → klasė krenta, sąraše atsiranda n50
  await setField('.statyb [data-st="n50"]', '1,5');
  const e1 = await pg.evaluate(() => { const E = N.Statyb.energy(N.App.p); return { cls: E.cls, n50: N.App.p.utilities.n50, missA: E.missing['A++'].map((m) => m.id), missAp: E.missing['A+'].map((m) => m.id), shown: document.getElementById('st-cls').textContent, li: document.querySelector('.statyb ul[data-miss="A++"]') ? document.querySelector('.statyb ul[data-miss="A++"]').textContent : '' }; });
  chk(e1.n50 === 1.5 && e1.cls !== 'A++' && e1.cls !== 'A+' && e1.missA.includes('n50') && e1.missAp.includes('n50') && /Sandarumas/.test(e1.li) && e1.shown === e1.cls, `n50 = 1,5 → klasė ${e1.cls}; „ko trūksta“ rodo sandarumą`, e1);
  await setField('.statyb [data-st="n50"]', '');
  const e2 = await pg.evaluate(() => ({ cls: N.Statyb.energy(N.App.p).cls, n50: N.App.p.utilities.n50 }));
  chk(e2.cls === e0.cls && e2.n50 === undefined, 'išvalius n50 – grįžta programos prielaida ir ta pati klasė', e2);
  // prastas namas: ploni sluoksniai, be rekuperacijos – sąraše turi būti konkretūs trūkumai
  const e3 = await pg.evaluate(() => { const A = N.App, p = A.p; p.exterior = Object.assign({}, p.exterior, { insWall: 15, insRoof: 25, insFloor: 15 }); p.utilities = Object.assign({}, p.utilities, { recup: false, solar: 0 }); const g = N.Statyb.get(p, 'wall'); g.layers.find((l) => l.main).lam = 0.045; N.Statyb.set(p, 'wall', g.layers); A.commit(); const E = N.Statyb.energy(p); return { cls: E.cls, m: E.missing['A++'].map((x) => x.id), fix: E.missing['A++'].every((x) => x.fix && x.txt) }; });
  chk(e3.cls !== 'A++' && e3.m.length >= 2 && e3.fix && e3.m.includes('n50'), `prastesnis namas (${e3.cls}): iki A++ trūksta ${e3.m.join(', ')} – kiekvienam nurodyta, ką daryti`, e3);

  // paprasta versija: numatytieji sluoksniai seka lygį (Ekonomiškai / Optimaliai / Premium), p.statyb nekuriamas; rankiniai sluoksniai lygio nekeičia kainos
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('simple', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1200);
  const lv = await pg.evaluate(async () => { const W = (ms) => new Promise((r) => setTimeout(r, ms)), o = {}; for (const k of ['eco', 'opt', 'prem']) { N.Levels.set(N.App, k); await W(500); const p = N.App.p, S = N.Statyb.summary(p); o[k] = { wall: S[0].preset, found: S[4].preset, uWall: S[0].U, custom: S.some((x) => x.custom), statyb: !!p.statyb, est: Math.round(N.estimate(p, { extras: false }).total) }; } return o; });
  chk(lv.eco.wall === 'silik' && lv.opt.wall === 'keram' && lv.prem.wall === 'karkasas' && lv.eco.found === 'poliniai' && lv.opt.found === 'juostiniai' && lv.prem.found === 'plokste', 'paprastoje versijoje sluoksniai – pagal lygį: Ekonomiškai silikatas + poliniai, Optimaliai keramika + juostiniai, Premium karkasas + plokštė', lv);
  chk(!lv.eco.statyb && !lv.opt.statyb && !lv.prem.statyb && !lv.eco.custom && lv.eco.uWall > lv.opt.uWall && lv.opt.uWall > lv.prem.uWall, 'lygiai p.statyb nekuria; sienos U gerėja E → O → P', lv);
  const lvB = await pg.evaluate(async () => { const W = (ms) => new Promise((r) => setTimeout(r, ms)); N.UIStart.setVersion('builder', true); await W(500); const p = N.App.p; return { est: Math.round(N.estimate(p, { extras: false }).total), wall: N.Statyb.summary(p)[0].preset, q: N.Levels.mode(p) }; });
  chk(lvB.est === lv.prem.est && lvB.wall === 'karkasas' && lvB.q === 'prem', 'statybininko versijoje tas pats lygis, tie patys sluoksniai ir ta pati kaina', [lv.prem.est, lvB]);
  // 3D juosta: „Daugiau → Konstrukcija“ tik statybininko versijoje
  const more = await pg.evaluate(async () => { const W = (ms) => new Promise((r) => setTimeout(r, ms)), list = async () => { const m = document.getElementById('ekMore'); if (!m) return null; m.click(); await W(250); const r = [...document.querySelectorAll('#ekMorePop [data-ekm]')].map((x) => x.textContent.trim()); m.click(); await W(100); return r; }; const b = await list(); N.UIStart.setVersion('simple', true); await W(400); const s = await list(); return { b, s }; });
  chk(more.b === null || (more.b.includes('Konstrukcija') && !more.s.includes('Konstrukcija')), '3D juostos meniu „Daugiau“: „Konstrukcija“ yra statybininko versijoje, paprastoje – nėra', more);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  if (process.env.OUT) { try { fs.mkdirSync(process.env.OUT, { recursive: true }); await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.Statyb.open(N.App, 'wall'); }); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(process.env.OUT, 'statyb-siena.png') }); await pg.click('.statyb [data-st="tab"][data-tab="energy"]'); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(process.env.OUT, 'statyb-energija.png') }); } catch (e) { console.log('  (kadras nepavyko: ' + e.message + ')'); } }
  await b.close(); srv.close();
  console.log(bad ? `STATYB VERSIJOS: KLAIDA ${bad}` : `STATYB VERSIJOS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
