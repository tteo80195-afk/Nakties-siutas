/* GRK-15: esamos būklės (remonto) režimas.
   1) Kambarys iš 4 sienų ilgių ir 2 įstrižainių: 300 atsitiktinių keturkampių (matavimai suapvalinti iki 1 mm) – kampų paklaida ≤ 1 cm;
      su klaidingu matavimu (+3 cm) – neatitikimas rodomas. UI: dialogas „Kambarys iš matavimų“ → kambarys, kurio vidiniai matmenys = išmatuoti.
   2) Būsenos: šablono namas, įjungtas remonto režimas, teptuku pažymima griaunama vidinė siena ir langas, nubraižoma nauja siena ir naujos durys
      esamoje sienoje (tikri pelės veiksmai). Brėžinys (SVG lapas ir DXF): griaunama – punktyru, nauja – užpildu, legenda.
   3) Sąmata: etapai „Griovimas ir išvežimas“ ir „Nauja“; griovimo m³ ir t = rankinis skaičiavimas iš elementų.
   Paleidimas: node tests/remontas.js → docs/reports/remontas.md, remontas-*.png */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const REP = path.join(ROOT, 'docs', 'reports');
const srv = http.createServer((q, s) => { let p = path.join(ROOT, 'app', decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|favicon|404/.test(m.text())) errs.push('ERR ' + m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.waitForTimeout(1500);
  const checks = [];
  const ck = (name, ok, val) => checks.push({ name, ok: !!ok, val });

  // ---- 1. sprendinio tikslumas ----
  const solv = await pg.evaluate(() => {
    let seed = 42; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const G = N.G; let maxErr = 0, maxMis = 0, n = 0, worst = null; const bad = [];
    for (let k = 0; k < 300; k++) {
      // atsitiktinis iškilas keturkampis: stačiakampis 2,5–7 m su kampų poslinkiais iki ±35 cm
      const w = 250 + rnd() * 450, h = 250 + rnd() * 450, j = () => (rnd() - 0.5) * 70;
      const P = [[0, 0], [w + j(), j()], [w + j(), h + j()], [j(), h + j()]];
      // į tą patį koordinačių rėmą (A = 0, AB – x ašis)
      const ang = Math.atan2(P[1][1], P[1][0]);
      const T = P.map((q) => G.rot(q, -ang));
      const d = (a, b2) => Math.round(G.dist(T[a], T[b2]) * 10) / 10; // 1 mm
      const m = { ab: d(0, 1), bc: d(1, 2), cd: d(2, 3), da: d(3, 0), ac: d(0, 2), bd: d(1, 3) };
      const R = N.REN.solveQuad(m);
      if (!R.ok) { bad.push(k); continue; }
      const e = Math.max(...R.pts.map((q, i) => G.dist(q, T[i])));
      if (e > maxErr) { maxErr = e; worst = m; }
      maxMis = Math.max(maxMis, R.mismatch); n++;
    }
    // klaidingas matavimas: +3 cm prie BC
    const m2 = { ab: 412.3, bc: 365.0 + 3, cd: 412.3, da: 365.0, ac: Math.round(Math.hypot(412.3, 365) * 10) / 10, bd: Math.round(Math.hypot(412.3, 365) * 10) / 10 };
    const R2 = N.REN.solveQuad(m2);
    return { n, bad, maxErr, maxMis, worst, mis2: R2.mismatch, maxRes2: R2.maxRes };
  });
  ck('Kambarys iš matavimų: 300 keturkampių, kampų paklaida ≤ 1 cm', solv.n === 300 && solv.maxErr <= 1, `išspręsta ${solv.n}/300, didžiausia paklaida ${solv.maxErr.toFixed(3)} cm, neatitikimas ≤ ${solv.maxMis.toFixed(2)} cm`);
  ck('Klaidingas matavimas (+3 cm) – neatitikimas rodomas', solv.mis2 > 1, `įstrižainės BD neatitikimas ${solv.mis2.toFixed(1)} cm, likutinė paklaida ${solv.maxRes2.toFixed(1)} cm`);

  // ---- 2. UI: šablonas, remonto režimas, kambarys iš matavimų ----
  await pg.evaluate(() => { const tp = N.TEMPLATES.find((x) => x.id === 'seimos-100'); const p = N.normalize(tp.build()); N.App.setProject(p, true); N.App.showStart(false); N.App.select(null); });
  await pg.waitForTimeout(600);
  await pg.click('#f-renov'); await pg.waitForTimeout(400);
  const en = await pg.evaluate(() => ({ on: !!(N.App.p.renov && N.App.p.renov.on), base: N.App.p.renov ? N.App.p.renov.base.o.length : 0 }));
  ck('Remonto režimas įjungiamas (viskas, kas nubraižyta, – esama)', en.on && en.base > 0, `angų bazėje ${en.base}`);
  // kambarys iš matavimų (tikras keturkampis 4,12 × 3,65 m su kreivu kampu)
  const truth = await pg.evaluate(() => { const G = N.G; const T = [[0, 0], [412.3, 0], [418.8, 365.4], [-6.2, 371.9]]; const d = (a, b) => (G.dist(T[a], T[b]) / 100).toFixed(3).replace('.', ','); return { T, m: { ab: d(0, 1), bc: d(1, 2), cd: d(2, 3), da: d(3, 0), ac: d(0, 2), bd: d(1, 3) } }; });
  await pg.click('[data-renroom="1"]'); await pg.waitForTimeout(300);
  for (const k of ['ab', 'bc', 'cd', 'da', 'ac', 'bd']) await pg.fill('#rm-' + k, truth.m[k]);
  await pg.waitForTimeout(200);
  const mis = await pg.$eval('#ren-mis', (e) => ({ v: +e.dataset.mis, cls: e.className, txt: e.textContent }));
  await pg.screenshot({ path: path.join(REP, 'remontas-matavimai.png') });
  // neatitikimas: BC +4 cm → įspėjimas
  await pg.fill('#rm-bc', String((parseFloat(truth.m.bc.replace(',', '.')) + 0.04).toFixed(3)).replace('.', ','));
  await pg.waitForTimeout(150);
  const mis2 = await pg.$eval('#ren-mis', (e) => ({ v: +e.dataset.mis, cls: e.className }));
  await pg.fill('#rm-bc', truth.m.bc);
  await pg.waitForTimeout(150);
  await pg.click('#dlg button[value="ok"]'); await pg.waitForTimeout(500);
  const room = await pg.evaluate((T) => {
    const p = N.App.p, r = p.rooms[p.rooms.length - 1], e = p.settings.extWall / 2, G = N.G;
    // vidinis kontūras = ašys pastumtos per e į vidų (lygiai kaip sienų vidiniai paviršiai)
    const ax = G.area(r.pts) < 0 ? r.pts.slice().reverse() : r.pts.slice();
    const inner = N.REN.offsetOut(ax, -e);
    const L = (q, a, b) => G.dist(q[a], q[b]);
    const tl = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]].map(([a, b]) => L(T, a, b));
    // atitikmuo: ciklinis poslinkis / kryptis su mažiausia paklaida
    let best = Infinity;
    for (const rev of [false, true]) for (let s = 0; s < 4; s++) {
      const q = [0, 1, 2, 3].map((i) => inner[rev ? (s - i + 8) % 4 : (s + i) % 4]);
      const ml = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]].map(([a, b]) => L(q, a, b));
      best = Math.min(best, Math.max(...ml.map((x, i) => Math.abs(x - tl[i]))));
    }
    const net = N.roomNetArea ? N.roomNetArea(p, r) : null;
    return { name: r.name, n: r.pts.length, err: best, area: G.absArea(inner) / 1e4, net, truthArea: G.absArea(T) / 1e4, mismatch: r.measured && r.measured.mismatch };
  }, truth.T);
  ck('Dialogas: suderinti matavimai – pažymėta žaliai', mis.v <= 1 && /note/.test(mis.cls), `neatitikimas ${mis.v} cm: „${mis.txt.slice(0, 90)}…“`);
  ck('Dialogas: BC +4 cm – neatitikimas rodomas (įspėjimas)', mis2.v > 1 && /warn/.test(mis2.cls), `neatitikimas ${mis2.v} cm`);
  ck('Sukurtas kambarys: vidiniai matmenys = išmatuoti (≤ 1 cm)', room.n === 4 && room.err <= 1, `didžiausias sienų ir įstrižainių nuokrypis ${room.err.toFixed(2)} cm; vidinis plotas ${room.area.toFixed(2)} m² (tiesa ${room.truthArea.toFixed(2)} m²${room.net != null ? ', naudingasis ' + room.net.toFixed(2) + ' m²' : ''})`);
  // kambarį pašaliname (toliau tikriname šablono namo būsenas)
  await pg.evaluate(() => { const p = N.App.p; p.rooms.pop(); N.App.select(null); N.App.commit(); N.App.plan.fit(); });
  await pg.waitForTimeout(400);

  // ---- būsenos teptuku ----
  const scr = (w) => pg.evaluate((w) => { const P = N.App.plan, r = P.svg.getBoundingClientRect(); return [r.left + P.view.x + w[0] * P.view.s, r.top + P.view.y + w[1] * P.view.s]; }, w);
  const tgt = await pg.evaluate(() => {
    const p = N.App.p, g = N.levelGeom(p, 0), G = N.G;
    const iw = g.walls.filter((w) => !w.ext && w.derived && !g.openings.some((x) => x.wall === w) && G.dist(w.a, w.b) > 250).sort((a, b) => G.dist(b.a, b.b) - G.dist(a.a, a.b));
    const win = g.openings.find((x) => x.o.kind === 'window' && x.wall && x.wall.ext);
    const iw2 = g.walls.filter((w) => !w.ext && w.derived && w !== iw[0] && !g.openings.some((x) => x.wall === w) && G.dist(w.a, w.b) > 200);
    const mid = (w) => [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    const room = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0];
    const bb = G.bbox(room.pts);
    return { wall: mid(iw[0]), wallLen: G.dist(iw[0].a, iw[0].b), win: [win.o.x, win.o.y], winId: win.o.id, door: iw2.length ? mid(iw2[0]) : null, nw: [[bb.x0 + 80, (bb.y0 + bb.y1) / 2], [bb.x0 + 80 + Math.min(260, bb.w - 160), (bb.y0 + bb.y1) / 2]] };
  });
  await pg.click('[data-renb="demo"]'); await pg.waitForTimeout(200);
  let q = await scr(tgt.wall); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(250);
  q = await scr(tgt.win); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(250);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  // nauja siena (įrankis „Siena“) ir naujos durys esamoje sienoje
  await pg.click('#dock [data-tool="wall"]');
  for (const w of tgt.nw) { q = await scr(w); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(150); }
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  if (tgt.door) { await pg.click('#dock [data-tool="door"]'); q = await scr(tgt.door); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(300); await pg.keyboard.press('Escape'); }
  await pg.evaluate(() => { N.App.setTool('select'); N.App.select(null); });
  await pg.waitForTimeout(400);
  const st = await pg.evaluate(() => {
    const p = N.App.p, g = N.levelGeom(p, 0), S = (x) => N.REN.stateOf(p, 0, x);
    const cnt = { exist: 0, demo: 0, new: 0 };
    g.walls.forEach((w) => cnt[S(w)]++);
    const oc = { exist: 0, demo: 0, new: 0 }; p.openings.filter((o) => o.level === 0).forEach((o) => oc[S(o)]++);
    return { walls: cnt, ops: oc, layer: { demo: N.App.plan.svg.querySelectorAll('.ren-demo').length, nw: N.App.plan.svg.querySelectorAll('.ren-new').length, od: N.App.plan.svg.querySelectorAll('.ren-odemo').length, on: N.App.plan.svg.querySelectorAll('.ren-onew').length } };
  });
  await pg.screenshot({ path: path.join(REP, 'remontas-planas.png') });
  ck('Teptukas: griaunama siena ir langas', st.walls.demo >= 1 && st.ops.demo >= 1, `sienos: esamos ${st.walls.exist}, griaunamos ${st.walls.demo}, naujos ${st.walls.new}; angos: esamos ${st.ops.exist}, griaunamos ${st.ops.demo}, naujos ${st.ops.new}`);
  ck('Nauja siena ir naujos durys – automatiškai „nauja“', st.walls.new >= 1 && st.ops.new >= 1, `naujos sienos ${st.walls.new}, naujos angos ${st.ops.new}`);
  ck('Plane: griaunama punktyru, nauja užpildu', st.layer.demo >= 1 && st.layer.nw >= 1 && st.layer.od >= 1, JSON.stringify(st.layer));

  // ---- brėžiniai ----
  const dr = await pg.evaluate(() => {
    const D = N.Drawings, p = N.App.p, r = D.sheetSVG(p, 'plan', 0);
    const svg = r.svg;
    const dxf = N.DXF.fromProject(p);
    const lay = (dxf.match(/\r\nLAYER\r\n[\s\S]*?ENDTAB/) || [''])[0];
    const grLines = (dxf.match(/\r\n\s*8\r\nGRIAUNAMA\r\n\s*6\r\nDASHED\r\n/g) || []).length;
    const nwHatch = (dxf.match(/HATCH\r\n[\s\S]{0,80}?\r\n\s*8\r\nNAUJA\r\n/g) || []).length;
    return { svg, legend: svg.includes('Remonto žymėjimas') && svg.includes('Griaunama (punktyras)') && svg.includes('Nauja (užpildas)'), dashed: (svg.match(/#c62828[^>]*stroke-dasharray|stroke-dasharray[^>]*#c62828/g) || []).length, filled: (svg.match(/fill="#16181d"/g) || []).length, info: r.info && r.info.renov, dxfLayers: ['GRIAUNAMA', 'NAUJA'].filter((l) => lay.includes('\r\n' + l + '\r\n')), grLines, nwHatch };
  });
  ck('Brėžinio lapas: legenda (esama / griaunama punktyru / nauja užpildu)', dr.legend && dr.dashed >= 4 && dr.filled >= 1, `punktyrinių griaunamų linijų ${dr.dashed}, užpildytų naujų ${dr.filled}, info ${JSON.stringify(dr.info)}`);
  ck('DXF: sluoksniai GRIAUNAMA (DASHED) ir NAUJA (HATCH)', dr.dxfLayers.length === 2 && dr.grLines >= 4 && dr.nwHatch >= 1, `sluoksniai ${dr.dxfLayers.join(', ')}, DASHED linijų ${dr.grLines}, NAUJA užpildų ${dr.nwHatch}`);
  // lapo vaizdas
  const png = await pg.evaluate(async (svg) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); const c = document.createElement('canvas'); c.width = 1680; c.height = 1188; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png'); }, dr.svg);
  fs.writeFileSync(path.join(REP, 'remontas-brezinys.png'), Buffer.from(png.split(',')[1], 'base64'));

  // ---- sąmata ----
  const est = await pg.evaluate(() => {
    const p = N.App.p, e = N.estimate(p), Q = N.REN.quantities(p), G = N.G;
    // rankinis skaičiavimas iš elementų: L × H × t − angos; masė = (t − šiltinimas) × tankis + šiltinimas × 0,05
    const H = N.getLevel(p, 0).height / 100, g = N.levelGeom(p, 0);
    let vol = 0, mass = 0;
    g.walls.forEach((w) => {
      if (N.REN.stateOf(p, 0, w) !== 'demo') return;
      const L = G.dist(w.a, w.b) / 100, T = w.t / 100, opA = g.openings.filter((x) => x.wall === w).reduce((s, x) => s + (x.o.w * x.o.h) / 1e4, 0);
      const mat = w.ext ? p.exterior.structure || 'SIE-01' : w.t >= 15 ? 'SIE-06' : p.exterior.partition || 'SIE-05';
      const a = L * H - opA; vol += a * T; mass += a * T * N.REN.DENS[mat];
    });
    g.openings.forEach((x) => {
      const so = N.REN.stateOf(p, 0, x.o), sw = x.wall ? N.REN.stateOf(p, 0, x.wall) : null, a = (x.o.w * x.o.h) / 1e4;
      if (so === 'demo' || (sw === 'demo' && so !== 'new')) mass += a * 0.03;
      if (so === 'new' && sw === 'exist') { const T = x.wall.t / 100, mat = x.wall.ext ? p.exterior.structure || 'SIE-01' : x.wall.t >= 15 ? 'SIE-06' : p.exterior.partition || 'SIE-05'; vol += a * T; mass += a * T * N.REN.DENS[mat]; }
    });
    const ln = (id) => e.lines.filter((l) => l.id === id).reduce((s, l) => s + l.qty, 0);
    return { demoIds: e.lines.filter((l) => l.stage === 'demo').map((l) => l.id + ' ' + l.unit), stages: e.stages.map((s) => ({ key: s.key, name: s.name, n: s.lines.length, cost: Math.round(s.cost) })), lines: e.lines.map((l) => `${l.stage}: ${l.name} – ${l.qty} ${l.unit}, ${Math.round(l.t)} €`), total: Math.round(e.total), base: Math.round(e.renov.baseTotal), vol: Q.tot.vol, mass: Q.tot.mass, manVol: vol, manMass: mass, waste: ln('DEM-05'), loose: Q.tot.loose };
  });
  ck('Sąmatoje etapai „Griovimas ir išvežimas“ ir „Nauja“', est.stages.length === 2 && est.stages[0].name === 'Griovimas ir išvežimas' && est.stages[1].name === 'Nauja', est.stages.map((s) => `${s.name}: ${s.n} eil., ${s.cost} €`).join('; '));
  ck('Griovimo eilutės – tik griovimo įkainiai (DEM-01…06)', est.demoIds.length >= 2 && est.demoIds.every((x) => /^DEM-0\d /.test(x)) && est.demoIds.some((x) => / t$/.test(x)), est.demoIds.join(', '));
  ck('Griovimo kiekiai iš elementų (m³, t) = rankinis skaičiavimas', Math.abs(est.vol - est.manVol) < 0.005 && Math.abs(est.mass - est.manMass) < 0.01 && Math.abs(est.waste - +est.mass.toFixed(2)) < 0.011, `${est.vol.toFixed(3)} m³ / ${est.mass.toFixed(3)} t (rankiniu būdu ${est.manVol.toFixed(3)} m³ / ${est.manMass.toFixed(3)} t); išvežti ${est.waste} t, supurento ~${est.loose.toFixed(1)} m³`);
  // sąmatos ekranas
  await pg.click('#steps li[data-step="cost"]'); await pg.waitForTimeout(900);
  await pg.screenshot({ path: path.join(REP, 'remontas-samata.png') });
  const costTxt = await pg.evaluate(() => document.body.innerText);
  ck('Sąmatos ekrane matomi abu etapai', /Griovimas ir išvežimas/.test(costTxt) && /Nauja/.test(costTxt), /Griovimas ir išvežimas/.test(costTxt) ? 'rodoma' : 'nerodoma');
  // išjungus – įprasta sąmata
  const off = await pg.evaluate(() => { const p = N.App.p; p.renov.on = false; const t = N.estimate(p).total; p.renov.on = true; return Math.round(t); });
  ck('Išjungus režimą – įprasta naujos statybos sąmata', off === est.base, `${off} € (= ${est.base} €)`);
  ck('Klaidų konsolėje nėra', errs.length === 0, errs.slice(0, 3).join(' | ') || '0');
  await b.close(); srv.close();

  const fail = checks.filter((c) => !c.ok).length;
  const L = ['# GRK-15: esamos būklės (remonto) režimas', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/remontas.js\``, '',
    'Kelias: Planas → aukšto skydelis „Remonto režimas“ (žymimasis langelis). Įjungus viskas, kas nubraižyta, tampa esama būkle; vėliau nubraižytos sienos ir angos – naujos. Teptukas „Esama / Griaunama / Nauja“ – spustelėti sieną ar angą. „Kambarys iš matavimų“ – 4 sienos (tarp vidinių paviršių) ir 2 įstrižainės.', '',
    '## Kambarys iš matavimų', '',
    'Keturkampis ABCD iš 6 matavimų (5 nežinomieji): pradinis sprendinys – trikampiai ABC ir ACD, galutinis – mažiausiųjų kvadratų (Gauss–Newton), todėl perteklinė įstrižainė paskirsto paklaidą. Neatitikimas = įstrižainė BD, apskaičiuota iš kitų 5 matavimų, minus išmatuota; > 1 cm – įspėjimas „permatuokite“. Kambario kontūras modelyje – sienų ašys (vidinis kontūras pastumiamas per pusę sienos storio), todėl vidiniai matmenys lygūs išmatuotiems.', '',
    '## Brėžiniai', '', 'LT praktika: griaunama – raudonas punktyras be užpildo, nauja – juodas užpildas, esama – kaip įprasta (medžiagos štrichuotė); angos: griaunama – punktyrinis kryžius, nauja esamoje sienoje – storas kontūras. Legenda „Remonto žymėjimas“ – po plano brėžiniu kiekviename lape; DXF – sluoksniai GRIAUNAMA (DASHED) ir NAUJA (HATCH SOLID).', '',
    '## Sąmata', '', 'Režimui įjungus sąmata = du etapai: **Griovimas ir išvežimas** (mūro griovimas m³, karkasinių / GK sienų išardymas m², langų ir durų išmontavimas vnt., angų išpjovimas esamose sienose m³, atliekų išvežimas t) ir **Nauja** (naujos sienos m², langai ir durys, sąramos, angų užmūrijimas). Kiekiai iš elementų: sienos ilgis × aukštis × storis − angos; masė = (storis − šiltinimas) × tankis + šiltinimas × 0,05 t/m³; tankiai (prielaida – tikslinama): keraminiai blokeliai 0,85, akytasis betonas 0,5, silikatas 1,8, medinis karkasas 0,2, GK pertvaros 0,25, mūrinės pertvaros 1,6 t/m³; langai ir durys 30 kg/m²; supurento tūrio koef. 1,5. Įkainiai DEM-01…06 – prielaida, tikslinama kainų lentelėje.', '',
    '| Eilutė |', '|---|', ...est.lines.map((l) => `| ${l} |`), '',
    '## Patikros', '', '| Patikra | Rezultatas | Reikšmė |', '|---|---|---|'];
  checks.forEach((c) => L.push(`| ${c.name} | ${c.ok ? 'taip' : '**NE**'} | ${String(c.val).replace(/\|/g, '/')} |`));
  L.push('', 'Ekrano nuotraukos: `remontas-matavimai.png` (dialogas su peržiūra ir neatitikimu), `remontas-planas.png` (būsenos plane), `remontas-brezinys.png` (plano lapas su legenda), `remontas-samata.png` (sąmata su dviem etapais).', '',
    fail ? `**NEPAVYKO: ${fail}**` : '**Rezultatas: visos patikros tenkinamos.**');
  fs.writeFileSync(path.join(REP, 'remontas.md'), L.join('\n') + '\n');
  checks.forEach((c) => console.log((c.ok ? 'OK  ' : 'NE  ') + c.name + ' – ' + c.val));
  console.log(fail ? `GRK-15: NEPAVYKO ${fail}` : `GRK-15: OK (${checks.length} patikros)`);
  process.exit(fail ? 1 : 0);
})();
