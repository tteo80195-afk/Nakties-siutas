// E3.4 (P, KELIONE 4): nuovaža į požeminį garažą – įrankis „Nuovaža“ plano įrankių juostoje, 4 tipai (tiesi, su 90° posūkiu,
// lenkta, zigzagu), nuo −1 / −2 iki 1 aukšto. Tikrinama: kiekvienas tipas sukuriamas paspaudus prie išorinės sienos, yra 2D ir 3D,
// sukuriamas požeminis garažas su vartais, skydelio skaičiai keičia geometriją, nuolydžio ir pločio įspėjimai, sąmatos eilutės
// (be kainos kodo – „Trūksta kainos“), atšaukimas.
// Paleidimas: node tests/p-nuovaza.js  (paskutinė eilutė „NUOVAŽA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.setLevel(0); N.App.setTool('select'); N.App.plan.fit(); });
  await pg.waitForTimeout(400);
  const wait = (ms) => pg.waitForTimeout(ms);

  chk(await pg.evaluate(() => !!document.querySelector('#dock [data-tool="ramp"]')), 'Plano įrankių juostoje yra „Nuovaža“');
  for (const v of ['simple', 'builder']) { // abiejose versijose
    await pg.evaluate((v) => { N.UIStart.setVersion(v, true); N.App.renderDock(); }, v); await wait(200);
    chk(await pg.evaluate(() => !!document.querySelector('#dock [data-tool="ramp"]') && !!document.querySelector('#dock [data-tool="secret"]')), `Versija „${v}“: įrankiai „Nuovaža“ ir „Slaptas kambarys“ matomi`);
  }

  // išorinės sienos vidurio taškas (ekrane), šiek tiek už namo
  const wallPt = (k) => pg.evaluate((k) => {
    const A = N.App, p = A.p, G = N.G, g = N.levelGeom(p, 0);
    const ws = g.walls.filter((w) => w.ext && G.dist(w.a, w.b) >= 500).sort((a, b) => G.dist(b.a, b.b) - G.dist(a.a, a.b));
    const w = ws[k % ws.length], L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
    let n = [-u[1], u[0]];
    const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    if (g.rooms.some((r) => G.inPoly([m[0] + n[0] * 40, m[1] + n[1] * 40], r.pts))) n = [-n[0], -n[1]];
    const q = [m[0] + n[0] * 35, m[1] + n[1] * 35], v = A.plan.view, rc = A.plan.svg.getBoundingClientRect();
    return { x: rc.left + v.x + q[0] * v.s, y: rc.top + v.y + q[1] * v.s, n };
  }, k);

  const TYPES = ['straight', 'turn90', 'curved', 'zigzag'];
  const ids = {};
  for (let i = 0; i < TYPES.length; i++) {
    const ty = TYPES[i];
    await pg.click('#dock [data-tool="ramp"]'); await wait(250);
    await pg.click(`#pb [data-nz="type"][data-v="${ty}"]`); await wait(150);
    if (i === 3) { await pg.click('#pb [data-nz="from"][data-v="-2"]'); await wait(150); }
    const pt = await wallPt(i);
    const n0 = await pg.evaluate(() => (N.App.p.ramps || []).length);
    await pg.mouse.click(pt.x, pt.y); await wait(900);
    const r = await pg.evaluate((n0) => {
      const A = N.App, p = A.p, R = (p.ramps || [])[n0];
      if (!R) return null;
      const ck = N.Nuovaza.check(p, R);
      const v3 = A.v3, has3d = !!(v3 && v3.root && v3.root.children.some((o) => o.userData.ramp === R.id));
      return { id: R.id, type: R.type, from: R.fromLevel, to: R.toLevel, pts: R.pts.length, w: R.width, slope: ck.pr.slope, L: ck.pr.L, sel: A.sel && A.sel.kind, svg: !!document.querySelector(`#svg [data-kind="ramp"][data-id="${R.id}"]`), has3d, v3: !!v3, head: (document.querySelector('#pb h2') || {}).textContent };
    }, n0);
    if (r && !r.has3d && r.v3) { await wait(800); r.has3d = await pg.evaluate((id) => N.App.v3.root.children.some((o) => o.userData.ramp === id), r.id); }
    chk(r && r.type === ty && r.pts >= 2 && r.w === 300 && r.to === 0 && r.from === (i === 3 ? -2 : -1), `Sukurta nuovaža „${ty}“ (nuo ${i === 3 ? -2 : -1} iki 1 aukšto, plotis 3,0 m)`, JSON.stringify(r));
    chk(r && r.slope > 0.08 && r.slope <= 0.15, `„${ty}“: numatytasis nuolydis ≤ 15 %`, r && r.slope);
    chk(r && r.svg, `„${ty}“: 2D plane yra`);
    chk(r && (r.has3d || !r.v3), `„${ty}“: 3D scenoje yra`, JSON.stringify({ v3: r && r.v3 }));
    chk(r && r.sel === 'ramp' && r.head === 'Nuovaža', `„${ty}“: pažymėta, skydelio antraštė „Nuovaža“`, r && r.head);
    if (r) ids[ty] = r.id;
  }
  // tipų geometrija: posūkis 3 taškai, lenkta – lankas, zigzagas – ≥ 4
  const geo = await pg.evaluate((ids) => Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, N.App.p.ramps.find((r) => r.id === id).pts.length])), ids);
  chk(geo.straight === 2 && geo.turn90 === 3 && geo.curved >= 10 && geo.zigzag >= 4, 'Tipų ašys: tiesi 2, posūkis 3, lenkta lankas, zigzagas ≥ 4 taškai', JSON.stringify(geo));

  // požeminis garažas
  const gar = await pg.evaluate(() => { const p = N.App.p; return { l1: !!N.getLevel(p, -1), l2: !!N.getLevel(p, -2), g1: p.rooms.filter((r) => r.level === -1 && r.type === 'garage').length, d1: p.openings.filter((o) => o.level === -1 && o.type === 'garage').length, g2: p.rooms.filter((r) => r.level === -2 && r.type === 'garage').length }; });
  chk(gar.l1 && gar.g1 >= 1 && gar.d1 >= 1, 'Požeminis garažas −1 aukšte su vartais į nuovažą', JSON.stringify(gar));
  chk(gar.l2 && gar.g2 >= 1, 'Nuovaža nuo −2: sukurtas −2 aukštas ir garažas', JSON.stringify(gar));

  // skydelio skaičiai keičia geometriją (tiesi)
  await pg.evaluate((id) => { N.App.setLevel(0); N.App.select({ kind: 'ramp', id, level: 0 }); }, ids.straight); await wait(400);
  const fill = async (sel, v) => { await pg.fill(sel, v); await pg.$eval(sel, (el) => el.dispatchEvent(new Event('change', { bubbles: true }))); await wait(500); };
  const st = () => pg.evaluate((id) => { const p = N.App.p, R = p.ramps.find((r) => r.id === id), ck = N.Nuovaza.check(p, R); return { len: R.len, w: R.width, L: ck.pr.L, slope: ck.pr.slope, end: R.pts[R.pts.length - 1], err: [...document.querySelectorAll('#pb .nz-err')].map((e) => e.dataset.k + ':' + e.textContent), warn: [...document.querySelectorAll('#pb .nz-warn')].map((e) => e.dataset.k), ok: !!document.querySelector('#pb .nz-ok'), slopeF: (document.querySelector('#nz-slope') || {}).value }; }, ids.straight);
  const s0 = await st();
  chk(await pg.$('#nz-len') && await pg.$('#nz-width') && await pg.$('#nz-dir') && s0.ok, 'Skydelyje – ilgis, plotis, kryptis skaičiais; nuolydis tinka', JSON.stringify(s0));
  await fill('#nz-len', '10');
  const s1 = await st();
  chk(s1.len === 1000 && Math.abs(s1.L - 1000) < 1 && (s1.end[0] !== s0.end[0] || s1.end[1] !== s0.end[1]), 'Ilgis 10 m → ašis 10 m, galas pasislinko', JSON.stringify({ s0: s0.end, s1: s1.end, L: s1.L }));
  chk(s1.slope > 0.18 && s1.err.some((x) => x.startsWith('slope:') && /Per statu/.test(x)), 'Per statu (> 18 %) – aiškus įspėjimas', JSON.stringify(s1.err));
  const sv = await pg.evaluate((id) => (document.querySelector(`#svg [data-kind="ramp"][data-id="${id}"] polygon`) || {}).getAttribute && document.querySelector(`#svg [data-kind="ramp"][data-id="${id}"] polygon`).getAttribute('stroke'), ids.straight);
  chk(sv === '#c0392b', 'Per stati nuovaža plane – raudona', sv);
  // tarpinis: 15–18 %
  await pg.evaluate((id) => { const p = N.App.p, R = p.ramps.find((r) => r.id === id), pr = N.Nuovaza.profile(p, R); R.len = Math.round(pr.drop / 0.165); N.Nuovaza.regen(R); N.App.commit(); }, ids.straight); await wait(400);
  const s1b = await st();
  chk(s1b.slope > 0.15 && s1b.slope <= 0.18 && s1b.warn.includes('slope') && !s1b.err.some((x) => x.startsWith('slope')), 'Nuolydis 15–18 % – įspėjimas (ne klaida)', JSON.stringify(s1b));
  await pg.click('#pb [data-k="fit"]'); await wait(500);
  const s2 = await st();
  chk(s2.slope <= 0.15 && s2.ok, '„Pritaikyti ilgį“ – nuolydis ≤ 15 %', JSON.stringify(s2));
  await fill('#nz-width', '2,5');
  const s3 = await st();
  chk(s3.w === 250 && s3.err.some((x) => x.startsWith('width:') && /3,0 m/.test(x)), 'Plotis 2,5 m – įspėjimas „≥ 3,0 m“', JSON.stringify(s3.err));
  // atšaukimas grąžina plotį
  await pg.evaluate(() => N.App.undo()); await wait(400);
  const s4 = await pg.evaluate((id) => N.App.p.ramps.find((r) => r.id === id).width, ids.straight);
  chk(s4 === 300, 'Atšaukus – plotis vėl 3,0 m', s4);
  // lenktos spindulys keičia ašį
  await pg.evaluate((id) => N.App.select({ kind: 'ramp', id, level: 0 }), ids.curved); await wait(300);
  const c0 = await pg.evaluate((id) => JSON.stringify(N.App.p.ramps.find((r) => r.id === id).pts.slice(-1)), ids.curved);
  await fill('#nz-rad', '15');
  const c1 = await pg.evaluate((id) => { const R = N.App.p.ramps.find((r) => r.id === id); return { rad: R.rad, end: JSON.stringify(R.pts.slice(-1)) }; }, ids.curved);
  chk(c1.rad === 1500 && c1.end !== c0, 'Lenkta: spindulys 15 m → ašis pasikeitė', JSON.stringify(c1));

  // sąmata
  const est = await pg.evaluate(() => {
    const D = N.Core.derive(N.App.p), L = D.cost.lines.filter((l) => l.b && (l.b.el || []).some((e) => e.k === 'ramp'));
    return { codes: [...new Set(L.map((l) => l.id))], miss: L.filter((l) => l.src === 'missing').map((l) => l.id), priced: L.filter((l) => l.src !== 'missing' && l.t > 0).map((l) => l.id) };
  });
  chk(['APL-ZEM-01', 'PAM-08', 'NUO-01', 'NUO-02'].every((c) => est.codes.includes(c)), 'Sąmatoje – iškasa, atraminės sienutės, plokštė, latakas', JSON.stringify(est));
  chk(est.priced.includes('APL-ZEM-01') && est.priced.includes('PAM-08'), 'Iškasa ir sienutės su kaina', JSON.stringify(est.priced));
  chk(est.miss.includes('NUO-01') || est.priced.includes('NUO-01'), 'NUO-01: eilutė lieka (be kainos – „Trūksta kainos“)', JSON.stringify(est.miss));
  const pn = await pg.evaluate(() => ({ lines: document.querySelectorAll('#pb .nz-line').length, miss: [...document.querySelectorAll('#pb .nz-miss')].map((e) => e.textContent) }));
  chk(pn.lines >= 4 && (pn.miss.length === 0 || pn.miss.every((x) => x === 'Trūksta kainos')), 'Skydelyje – sąmatos eilutės („Trūksta kainos“, kai kainos nėra)', JSON.stringify(pn));

  // schema
  const sc = await pg.evaluate(() => { const v = N.Core.validate(N.App.p); return { ok: v.ok, w: v.warnings.filter((x) => /ramps/.test(x)) }; });
  chk(sc.ok && !sc.w.length, 'Schema: p.ramps be klaidų ir įspėjimų', JSON.stringify(sc));

  // trynimas ir atšaukimas
  const nBefore = await pg.evaluate(() => N.App.p.ramps.length);
  await pg.evaluate((id) => N.App.select({ kind: 'ramp', id, level: 0 }), ids.zigzag); await wait(300);
  await pg.click('#pb [data-k="del"]'); await wait(400);
  const nDel = await pg.evaluate(() => N.App.p.ramps.length);
  await pg.evaluate(() => N.App.undo()); await wait(400);
  const nUndo = await pg.evaluate(() => N.App.p.ramps.length);
  chk(nDel === nBefore - 1 && nUndo === nBefore, 'Ištrinta ir atšaukus grąžinta', JSON.stringify({ nBefore, nDel, nUndo }));
  // atšaukus sukūrimą – nuovažos nebėra
  let n = nUndo;
  for (let k = 0; k < 40 && n > 0; k++) { await pg.evaluate(() => N.App.undo()); n = await pg.evaluate(() => (N.App.p.ramps || []).length); }
  chk(n === 0, 'Atšaukiant iki pradžios – nuovažų neliko', n);

  chk(!errs.length, 'Naršyklės klaidų nėra', errs.slice(0, 3).join(' | '));
  console.log(`NUOVAŽA: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
