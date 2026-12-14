// V2 (agentas S3): N.Core.derive(p) → D – išvesties objektas (ARCHITEKTURA-v2 b dalis). Naršyklės testas, 29 šablonai.
//  - D tik sujungia esamus šaltinius: D.areas === N.Core.areas(p), D.rooms = netArea / roomArea, D.walls – visi core/walls.js raktai,
//    D.slabs / D.struct = core/structure.js, D.takeoff = core/takeoff.js, D.cost.total = N.estimate(p).total, D.norms = check / summaryCounts,
//    D.site eilutės yra sąmatoje (tas pats kiekis), D.facade (jei modulis yra);
//  - tingumas, talpykla (_rev, N.PRICES_REV), refresh;
//  - UI vartotojai skaito D: aukšto skydelis (plotai), sąmatos skydelis (App.est() === D.cost), normų suvestinė (data-nsum = D.norms.counts.shown);
//  - CLAUDE.md: taisyklė „naujas UI skaito D“.
// node tests/v2-derive.js            – testas
// node tests/v2-derive.js --export   – įrašo tests/golden/projects/<šablonas>.json (deterministiniai id kaip tests/golden.js) branduolio testui be naršyklės
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const EXPORT = process.argv.includes('--export');
const EXP_TPL = ['seimos-100', 'mansarda-130', 'su-rusiu'];
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); let p = u.startsWith('/__proj/') ? path.join(__dirname, 'golden/projects', path.basename(u)) : path.join(root, u); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 }); await pg.waitForTimeout(800);
  if (EXPORT) {
    const dir = path.join(__dirname, 'golden/projects'); fs.mkdirSync(dir, { recursive: true });
    for (const id of EXP_TPL) {
      const j = await pg.evaluate((id) => {
        let c = 0; const uid0 = N.uid; N.uid = (pre = '') => pre + 'g' + (c++).toString(36).padStart(5, '0');
        try { N.App.newFromTemplate(id); } finally { N.uid = uid0; }
        const p = JSON.parse(JSON.stringify(N.App.p)); delete p._rev; return JSON.stringify(p);
      }, id);
      fs.writeFileSync(path.join(dir, id + '.json'), j + '\n');
      console.log('įrašyta tests/golden/projects/' + id + '.json');
    }
    await b.close(); srv.close(); return;
  }
  const R = await pg.evaluate(async () => {
    const A = N.App, bad = [], S = { tpl: 0, rooms: 0, walls: 0, slabs: 0, take: 0, site: 0, ms: 0, msMax: 0, msId: '' };
    const near = (a, b, d = 1e-9) => Math.abs(a - b) <= d;
    for (const t of N.TEMPLATES) {
      A.newFromTemplate(t.id); const p = A.p; S.tpl++;
      // tingumas ir trukmė – naujai kopijai (App.p jau perskaitė D: aukšto skydelis, sąmata)
      const q = N.normalize(t.build()), Dq = N.Core.derive(q);
      if (Dq.has('cost') || Dq.has('areas')) bad.push(t.id + ': D ne tingus');
      const t0 = performance.now();
      Dq.parts.forEach((k) => { if (k !== 'price') void Dq[k]; });
      const ms = performance.now() - t0; S.ms += ms; if (ms > S.msMax) { S.msMax = ms; S.msId = t.id; }
      const D = N.Core.derive(p);
      D.parts.forEach((k) => { if (k !== 'price') void D[k]; });
      if (D.areas !== N.Core.areas(p)) bad.push(t.id + ': D.areas ≠ N.Core.areas');
      const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3);
      rooms.forEach((r) => { S.rooms++; const d = D.rooms[r.id]; if (!d || d.netArea !== N.Core.areas.netArea(p, r) || d.area !== N.Core.areas.roomArea(p, r) || d.level !== r.level) bad.push(`${t.id} ${r.name}: D.rooms`); });
      if (Object.keys(D.rooms).length !== rooms.length) bad.push(t.id + ': D.rooms kiekis');
      const wk = N.Core.walls.keys(p), cov = new Set(Object.values(D.walls).flatMap((w) => w.keys));
      S.walls += wk.length; if (wk.some((k) => !cov.has(k))) bad.push(`${t.id}: D.walls be ${wk.filter((k) => !cov.has(k)).slice(0, 2)}`);
      const sl = (N.Core.Structure.slabsD || N.Core.Structure.slabs)(p); S.slabs += sl.length; // V2-E5: perdangos su kiekiais (slabsD)
      if (D.slabs.length !== sl.length || D.slabs.some((s, i) => s.li !== sl[i].li || s.type !== (sl[i].code || sl[i].type) || (sl[i].area != null && Math.abs(s.area - sl[i].area) > 1e-9))) bad.push(t.id + ': D.slabs');
      if (JSON.stringify(D.struct.map((f) => f.code || f.title)) !== JSON.stringify(N.Core.Structure.findings(p).map((f) => f.code || f.title))) bad.push(t.id + ': D.struct');
      // E3: D.roofs = N.Core.roofs.list(p) (kiekis ir laukai id, kind, level)
      const RL = N.Core.roofs.list(p); S.roofs = (S.roofs || 0) + RL.length;
      if (!Array.isArray(D.roofs) || D.roofs.length !== RL.length || !RL.length || D.roofs.some((r, i) => r.id !== RL[i].id || !r.id || !r.kind || r.level == null)) bad.push(`${t.id}: D.roofs ${D.roofs && D.roofs.length} ≠ ${RL.length}`);
      const tk = N.Core.takeoff(p); S.take += tk.length;
      if (D.takeoff.src !== 'core/takeoff' || D.takeoff.lines.length !== tk.length) bad.push(t.id + ': D.takeoff');
      const e = N.estimate(p);
      if (!near(D.cost.total, e.total, 1e-6)) bad.push(`${t.id}: D.cost.total ${D.cost.total} ≠ N.estimate ${e.total}`);
      const sc = N.Norms.summaryCounts(p);
      if (D.norms.list !== N.Norms.cached.check(p) || JSON.stringify(D.norms.counts) !== JSON.stringify(sc)) bad.push(t.id + ': D.norms');
      if (!D.energy || D.energy.cls !== N.Norms.energy(p).cls) bad.push(t.id + ': D.energy');
      if (D.site) D.site.lines.forEach((l) => { S.site++; if (!e.lines.some((x) => x.stage === 'landscape' && x.id === l.code && near(x.qty, l.qty, 0.051))) bad.push(`${t.id}: D.site ${l.code} ${l.qty} nėra sąmatoje`); });
      // UI vartotojai
      A.setStep('plan');
      const lv = D.areas.levels[0];
      A.setLevel(lv.li); A.sel = null;
      const h = A.panelLevel();
      const f1 = (v) => N.fmtN(v, 1);
      if (!h.includes(`<b>${f1(lv.naud)} m²</b><span>naudingasis plotas`) || !h.includes(`statybinis plotas (pagal išorinį sienų kontūrą) ${f1(lv.gross)} m², plotas pagal sienų ašis ${f1(lv.axis)} m²`)) bad.push(t.id + ': aukšto skydelis ≠ D.areas');
      if (A.est() !== N.Core.derive(p).cost) bad.push(t.id + ': App.est() ≠ D.cost');
      A.setStep('cost'); A.normsOpen = true;
      const np = N.Norms.ui.panel(A); A.normsOpen = false;
      const m = /data-nsum="(\d+)"/.exec(np);
      if (!m || +m[1] !== D.norms.counts.shown) bad.push(`${t.id}: normų suvestinė ${m && m[1]} ≠ D.norms.counts.shown ${D.norms.counts.shown}`);
    }
    // E4 laiko patikra: kiekvienam šablonui – mažiausias iš 3 šviežių kopijų pilno D (be P50/P90) laikas; apkrovos daugiklis iš kalibravimo ciklo
    const calib = () => { let best = Infinity; for (let k = 0; k < 7; k++) { const t0 = performance.now(); let s = 0; for (let i = 0; i < 3e6; i++) s += Math.sqrt(i) * 1.0001; best = Math.min(best, performance.now() - t0); window.__cal = s; } return best; };
    const cal0 = calib(), TM = {};
    for (let k = 0; k < 3; k++) for (const t of N.TEMPLATES) {
      const q = N.normalize(t.build()), Dq = N.Core.derive(q), t0 = performance.now();
      Dq.parts.forEach((x) => { if (x !== 'price') void Dq[x]; });
      TM[t.id] = Math.min(TM[t.id] == null ? Infinity : TM[t.id], performance.now() - t0);
    }
    const cal = Math.min(cal0, calib()), tv = Object.entries(TM).sort((a, b) => b[1] - a[1]);
    S.time = { avg: tv.reduce((s, x) => s + x[1], 0) / tv.length, max: tv[0][1], maxId: tv[0][0], cal };
    // talpykla ir raktas
    A.newFromTemplate('seimos-100'); const p = A.p;
    const D1 = N.Core.derive(p), same = N.Core.derive(p) === D1;
    const c1 = D1.cost; D1.refresh('cost'); const refreshed = D1.cost !== c1 && near(D1.cost.total, c1.total, 1e-6);
    const pr0 = N.PRICES_REV; N.PRICES_REV = (N.PRICES_REV || 0) + 1; const byPrice = N.Core.derive(p) !== D1; N.PRICES_REV = pr0;
    A.commit(); const byRev = N.Core.derive(p) !== D1;
    N.Core.derive.invalidate(p); const inv = N.Core.derive(p) !== D1;
    // siteui.js atvejis: A._est = null (stogo langai) – est() perskaičiuoja D.cost
    const c2 = A.est(); A._est = null; const c3 = A.est(); const estReset = c3 !== c2 && c3 === N.Core.derive(p).cost;
    const facade = N.Core.derive(p).facade;
    return { bad, S, same, refreshed, byPrice, byRev, inv, estReset, facade: facade == null ? 'null (modulio nėra)' : typeof facade };
  });
  chk(R.S.tpl >= 29 && !R.bad.length, `${R.S.tpl} šablonų: D.areas/rooms (${R.S.rooms})/walls (${R.S.walls} raktų)/slabs (${R.S.slabs})/struct/takeoff (${R.S.take} eil.)/roofs (${R.S.roofs})/cost/norms/energy/site (${R.S.site} eil. sąmatoje) = šaltiniai; facade – ${R.facade}`, R.bad.slice(0, 5).join(' || '));
  chk(R.same && R.refreshed && R.byPrice && R.byRev && R.inv && R.estReset, 'talpykla: tas pats D tam pačiam raktui; nauja po _rev ir N.PRICES_REV; refresh / invalidate; App.est() po _est = null', JSON.stringify(R));
  chk(!R.bad.some((x) => /skydelis|est\(\)|suvestinė/.test(x)), 'UI skaito D: aukšto skydelis (plotai), sąmata (App.est() = D.cost), normų suvestinė (D.norms.counts)');
  // E4: vidurkis ≤ 150 ms, ilgiausias ≤ 300 ms; apkrovos atlaida – kalibravimo ciklas (be apkrovos ~5 ms), daugiklis 1–3
  const TT = R.S.time, f = Math.min(3, Math.max(1, TT.cal / 5));
  chk(TT.avg <= 150 * f && TT.max <= 300 * f, `E4 laikas: pilnas D (be P50/P90), mažiausias iš 3 – vid. ${Math.round(TT.avg)} ms (≤ ${Math.round(150 * f)}), ilgiausias ${Math.round(TT.max)} ms – ${TT.maxId} (≤ ${Math.round(300 * f)}); apkrovos daugiklis ${f.toFixed(2)} (kalibravimas ${TT.cal.toFixed(1)} ms)`);
  // naršyklė ir branduolys be naršyklės (npm run test:core) – tas pats D tiems patiems projektams
  let NJ = null, nerr = '';
  try { NJ = JSON.parse(require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'core.node.js'), '--json'], { encoding: 'utf8', timeout: 60000 }).trim().split('\n').pop()); } catch (e) { nerr = e.message.split('\n')[0]; }
  if (NJ) {
    const BJ = await pg.evaluate(async (ids) => {
      const o = {};
      for (const id of ids) {
        const j = await (await fetch('/__proj/' + id + '.json')).json();
        const p = N.normalize(j); if (N.Core.migrate) N.Core.migrate(p);
        const D = N.Core.derive(p);
        o[id] = { naud: D.areas.naud, build: D.areas.build, total: D.cost.total, cls: D.energy && D.energy.cls, norms: D.norms.list.length, rooms: Object.fromEntries(Object.entries(D.rooms).map(([k, v]) => [k, v.netArea])) };
      }
      return o;
    }, EXP_TPL);
    const diff = [];
    EXP_TPL.forEach((id) => {
      const a = BJ[id], b = NJ[id];
      if (!b) return diff.push(id + ': node nėra');
      if (Math.abs(a.total - b.total) > 0.05) diff.push(`${id}: sąmata naršyklėje ${a.total.toFixed(2)}, be naršyklės ${b.total.toFixed(2)}`);
      if (Math.abs(a.naud - b.naud) > 1e-6 || Math.abs(a.build - b.build) > 1e-6 || a.cls !== b.cls || a.norms !== b.norms) diff.push(`${id}: plotai / klasė / normos ${JSON.stringify([a.naud, a.build, a.cls, a.norms])} ≠ ${JSON.stringify([b.naud, b.build, b.cls, b.norms])}`);
      Object.keys(a.rooms).forEach((k) => { if (Math.abs(a.rooms[k] - b.rooms[k]) > 1e-6) diff.push(`${id} ${k}: netArea ${a.rooms[k]} ≠ ${b.rooms[k]}`); });
    });
    chk(!diff.length, `branduolys be naršyklės (tests/core.node.js) = naršyklė: ${EXP_TPL.length} projektai (sąmata, plotai, kambariai, klasė, normų radiniai)`, diff.slice(0, 4).join(' || '));
  } else chk(false, 'tests/core.node.js --json', nerr);
  const md = fs.readFileSync(path.join(__dirname, '../CLAUDE.md'), 'utf8');
  chk(/N\.Core\.derive/.test(md) && /naujas UI/i.test(md), 'CLAUDE.md: taisyklė „naujas UI skaito D (N.Core.derive)“');
  const proj = EXP_TPL.every((id) => fs.existsSync(path.join(__dirname, 'golden/projects', id + '.json')));
  chk(proj, 'tests/golden/projects/: eksportuoti 3 šablonai branduolio testui be naršyklės', EXP_TPL.join(', '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.slice(0, 3).join(' | '));
  const ok = out.every((c) => c.ok) && !errs.length;
  console.log(ok ? `V2 DERIVE: OK ${out.length}/${out.length}` : `V2 DERIVE: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
