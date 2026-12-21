// V2-E3 „Schema v2 ir stabilios sienos“ (agentas E3): priėmimo kriterijai iš docs/ARCHITEKTURA-v2.txt f) E3.
//  1. data/assemblies/*.json = app/js/core/assemblies-data.js (node tools/assemblies-gen.js); 6 rinkiniai, Σ sluoksnių 400 / 120 / 205 mm;
//     core/*.js (assemblies-data, schema, walls, migrate) index.html įkeliami prieš model.js.
//  2. 29/29 šablonų migruoja be klaidų (N.Core.validate ok); migrate(migrate(p)) = migrate(p); toV1(migrate(v1)) = v1.
//  3. Kiekviena išvesta siena turi raktą w:<A>|<B|ext>:<n>, numatytasis storis = Σ sluoksnių = 40 / 12 cm.
//  4. Perkėlus kambario viršūnę 10 cm (kaip plan2d: kartu su sutampančiomis kitų kambarių viršūnėmis), kai tie patys kambariai
//     ribojasi, sienų raktų aibė nepasikeičia (tikrinamos visos viršūnės × 4 kryptys visuose šablonuose).
//  5. wallProps: rinkinys keičia storį (Σ sluoksnių) ir laikantį vaidmenį, išlieka po viršūnės perkėlimo; T34 p.bearing → wallProps.bearing.
//  6. Kiekiai nepasikeitė: kiekvienam šablonui sąmatos eilutės, sumos, plotai ir konstrukcijų radiniai su core/walls.js ir be jo identiški.
//  7. Senas v1 projektas iš localStorage atsidaro, migruojamas, išsaugomas su schema: 2.
// Naudojimas: node tests/v2-schema.js   (serveris listen(0))
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => ((o[k] = canon(v[k])), o), {}) : v);

function dataChecks() {
  console.log('1. Sluoksnių rinkiniai ir įkėlimo tvarka');
  const dir = path.join(ROOT, 'data/assemblies');
  const json = {};
  fs.readdirSync(dir).filter((f) => f.endsWith('.json')).forEach((f) => { const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); json[a.id] = a; });
  const w = {};
  new Function('window', fs.readFileSync(path.join(APP, 'js/core/assemblies-data.js'), 'utf8'))(w);
  chk(JSON.stringify(canon(json)) === JSON.stringify(canon(w.N.Core.ASSEMBLIES)), 'data/assemblies/*.json ir app/js/core/assemblies-data.js identiški (node tools/assemblies-gen.js)');
  const all = Object.keys(json).sort(), ids = all.filter((i) => json[i].kind === 'wall'); // E9 prideda stogų rinkinius (ASM-ROOF-*, tests/v2-stogai.js)
  chk(ids.join() === 'ASM-EXT-SIE01,ASM-EXT-SIE02,ASM-EXT-SIE03,ASM-EXT-SIE04,ASM-INT-GK100,ASM-INT-SIL175', 'pradiniai 6 sienų rinkiniai: ' + ids.join(', ') + (all.length > ids.length ? ` (+ kiti: ${all.filter((i) => !ids.includes(i)).join(', ')})` : ''));
  const sum = (a) => a.layers.reduce((s, l) => s + l.t, 0);
  const sums = ids.map((id) => id + ' ' + sum(json[id]) + ' mm');
  chk(ids.filter((i) => /EXT/.test(i)).every((i) => sum(json[i]) === 400) && sum(json['ASM-INT-GK100']) === 120 && sum(json['ASM-INT-SIL175']) === 205, 'Σ sluoksnių: ' + sums.join(', '));
  chk(['SIE-01', 'SIE-02', 'SIE-03', 'SIE-04'].every((s) => ids.some((i) => json[i].role === 'ext' && json[i].structure === s)), 'išorinės – po vieną kiekvienai N.STRUCTURES konstrukcijai (SIE-01…04)');
  chk(all.every((i) => json[i].fit && json[i].layers.some((l) => l.id === json[i].fit) && json[i].layers.every((l) => l.id && l.name && typeof l.t === 'number')), 'kiekvienas rinkinys turi fit sluoksnį, sluoksniai – id, name, t (mm)');
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8'), at = (s) => html.indexOf(s);
  const order = ['js/core/assemblies-data.js', 'js/core/schema.js', 'js/core/walls.js', 'js/core/migrate.js'];
  chk(order.every((s) => at(s) > 0 && at(s) < at('js/model.js')), 'index.html: ' + order.map((s) => s.slice(8)).join(', ') + ' įkeliami prieš model.js');
  const sh = fs.readFileSync(path.join(ROOT, 'tests/check.sh'), 'utf8');
  chk(/tests\/v2-schema\.js/.test(sh), 'tests/check.sh paleidžia v2-schema.js');
}

(async () => {
  dataChecks();
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext();
  const pg = await ctx.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Core.migrate, null, { timeout: 90000 });

  /* ---------- 2–4. Šablonai: migracija, raktai, storiai, viršūnių perkėlimas ---------- */
  console.log('2. Migracija (29 šablonai)');
  const R = await pg.evaluate(() => {
    const C = N.Core, W = C.walls, out = [];
    const cs = (v) => JSON.stringify((function c(v) { return Array.isArray(v) ? v.map(c) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => ((o[k] = c(v[k])), o), {}) : v; })(v));
    for (const t of N.TEMPLATES) {
      const o = { id: t.id, err: null };
      try {
        const raw = t.build();
        const v1 = N.clone(raw);
        o.v1schema = v1.schema;
        const log = [];
        const m1 = C.migrate(N.clone(v1), log);
        const m2 = C.migrate(N.clone(m1));
        o.idem = cs(m1) === cs(m2);
        o.log = log;
        const { _rev, ...v1n } = v1; // _rev – laikinas (talpyklų) laukas, į JSON neįrašomas
        o.back = cs(C.migrate.toV1(m1)) === cs(v1n);
        const p = N.normalize(N.clone(raw)); // kaip programoje (normalize → migrate)
        const V = C.validate(p);
        o.valid = V.ok; o.errors = V.errors.slice(0, 3); o.warn = V.warnings.length;
        o.schema = p.schema;
        // raktai ir storiai
        let nW = 0, badKey = 0, badT = 0, badL = 0, dupKey = 0, merged = 0;
        const S = p.settings;
        p.levels.forEach((l) => {
          const seen = new Set();
          N.levelGeom(p, l.idx).walls.forEach((w) => {
            if (!w.derived) return;
            nW++;
            if (!w.key || !W.KEY_RE.test(w.key) || !(w.keys || []).every((k) => W.KEY_RE.test(k))) badKey++;
            (w.keys || []).forEach((k) => { if (seen.has(k)) dupKey++; seen.add(k); });
            if ((w.keys || []).length > 1) merged++;
            if (w.t !== (w.ext ? S.extWall : S.intWall)) badT++;
            const L = W.layers(p, w);
            if (!L || Math.abs(L.mm / 10 - w.t) > 1e-9) badL++;
          });
        });
        Object.assign(o, { nW, badKey, badT, badL, dupKey, merged, sample: N.levelGeom(p, p.levels[0].idx).walls.filter((w) => w.derived).slice(0, 2).map((w) => w.keys.join('+')) });
        // viršūnių perkėlimas 10 cm: visos viršūnės × 4 kryptys
        let moves = 0, sameAdj = 0, keep = 0, broke = 0, idShift = 0;
        const brokeEx = [];
        const pairs = (ks) => ks.map((k) => k.replace(/:\d+$/, '')).filter((v, i, a) => a.indexOf(v) === i).sort().join(' ');
        p.levels.forEach((l) => {
          const li = l.idx;
          const k0 = W.keys(p, li), a0 = pairs(k0);
          const id0 = {}; N.levelGeom(p, li).walls.forEach((w) => (id0[w.id] = w.key));
          const verts = [];
          p.rooms.filter((r) => r.level === li && !N.isOutdoor(r)).forEach((r) => r.pts.forEach((v) => { if (!verts.some((u) => Math.abs(u[0] - v[0]) < 0.5 && Math.abs(u[1] - v[1]) < 0.5)) verts.push(v.slice()); }));
          for (const v0 of verts) for (const d of [[10, 0], [0, 10], [-10, 0], [0, -10]]) {
            const q = N.clone(p);
            q.rooms.forEach((r) => { if (r.level === li) r.pts = r.pts.map((v) => (Math.abs(v[0] - v0[0]) < 0.5 && Math.abs(v[1] - v0[1]) < 0.5 ? [v[0] + d[0], v[1] + d[1]] : v)); });
            moves++;
            const k1 = W.keys(q, li);
            if (pairs(k1) !== a0) continue; // pasikeitė, kurie kambariai ribojasi – raktai gali keistis (dokumentas: „kol tie patys kambariai ribojasi“)
            sameAdj++;
            if (k1.join() === k0.join()) keep++;
            else { broke++; if (brokeEx.length < 2) brokeEx.push({ v0, d, gone: k0.filter((k) => !k1.includes(k)), new: k1.filter((k) => !k0.includes(k)) }); }
            // palyginimui: v1 id d<li>_<i> nurodo kitą sieną
            if (N.levelGeom(q, li).walls.some((w) => id0[w.id] !== undefined && id0[w.id] !== w.key)) idShift++;
          }
        });
        Object.assign(o, { moves, sameAdj, keep, broke, brokeEx, idShift });
      } catch (e) { o.err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
      out.push(o);
    }
    return out;
  });
  const fails = (f) => R.filter(f).map((o) => o.id);
  chk(R.length === 29, `šablonų: ${R.length}`);
  chk(!fails((o) => o.err).length, 'migracija be išimčių ' + R.filter((o) => o.err).map((o) => o.id + ': ' + o.err).join('; '));
  chk(!fails((o) => !o.valid).length, `N.Core.validate ok 29/29 (įspėjimų iš viso ${R.reduce((s, o) => s + (o.warn || 0), 0)}) ` + R.filter((o) => !o.valid).map((o) => o.id + ': ' + o.errors.join(' | ')).join('; '));
  chk(!fails((o) => o.schema !== 2).length, 'po normalize → migrate visi šablonai schema: 2');
  chk(!fails((o) => !o.idem).length, 'migrate(migrate(p)) = migrate(p) 29/29 ' + fails((o) => !o.idem).join(', '));
  chk(!fails((o) => !o.back).length, 'v2 → v1 vaizdas: toV1(migrate(v1)) = v1 29/29 ' + fails((o) => !o.back).join(', '));
  console.log('    migracijos žurnalas (pirmas šablonas):', JSON.stringify(R[0].log), '· raktų pavyzdys:', R[0].sample.join(' · '));
  console.log('3. Sienų raktai ir storiai');
  const nW = R.reduce((s, o) => s + (o.nW || 0), 0), nM = R.reduce((s, o) => s + (o.merged || 0), 0);
  chk(!fails((o) => o.badKey || o.dupKey).length, `${nW} išvestų sienų – visos su raktu w:<A>|<B|ext>:<n>, raktai nesikartoja (${nM} sienų sujungtos iš kelių atkarpų – keys)` + fails((o) => o.badKey || o.dupKey).join(', '));
  chk(!fails((o) => o.badT || o.badL).length, 'numatytasis storis = settings 40 / 12 cm = Σ sluoksnių visose sienose ' + fails((o) => o.badT || o.badL).join(', '));
  console.log('4. Viršūnės perkėlimas 10 cm');
  const M = R.reduce((a, o) => ({ moves: a.moves + (o.moves || 0), same: a.same + (o.sameAdj || 0), keep: a.keep + (o.keep || 0), broke: a.broke + (o.broke || 0), idShift: a.idShift + (o.idShift || 0) }), { moves: 0, same: 0, keep: 0, broke: 0, idShift: 0 });
  chk(M.broke === 0 && M.keep === M.same && M.same > 0, `perkėlimų ${M.moves}, iš jų ${M.same} su tais pačiais besiribojančiais kambariais – raktų aibė nepasikeitė ${M.keep}/${M.same}` + (M.broke ? ' ' + JSON.stringify(R.filter((o) => o.broke).map((o) => [o.id, o.brokeEx])).slice(0, 600) : ''));
  chk(!fails((o) => !o.keep).length, 'kiekviename šablone yra perkėlimų, po kurių raktai nepasikeitė ' + fails((o) => !o.keep).join(', '));
  console.log(`    palyginimui: v1 id (d<aukštas>_<eil.>) po tų pačių perkėlimų nurodė kitą sieną ${M.idShift}/${M.same} atvejų`);

  /* ---------- 5. wallProps ---------- */
  console.log('5. wallProps: storis iš sluoksnių, laikanti siena, stabilumas');
  const P = await pg.evaluate(() => {
    const C = N.Core, W = C.walls;
    const t = N.TEMPLATES.find((x) => x.id === 'seimos-100');
    const p = N.normalize(t.build());
    const li = 0;
    const g0 = N.levelGeom(p, li);
    const iw = g0.walls.filter((w) => w.derived && !w.ext).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b));
    const mw = g0.walls.find((w) => w.derived && !w.ext && w.keys.length > 1);
    const target = iw[0], key = target.keys[0];
    const bear0 = N.bearingWalls(p, li).length, nW0 = g0.walls.length;
    const est0 = N.estimate(p).total;
    const q = N.clone(p); q._rev = 1;
    W.setProps(q, key, { asm: 'ASM-INT-SIL175' });
    const g1 = N.levelGeom(q, li), w1 = W.byKey(q, key, li);
    const L1 = W.layers(q, w1);
    const others = g1.walls.filter((w) => w !== w1 && w.derived && !w.ext);
    const r = { key, t1: w1.t, asm: w1.asm, L1: L1.layers.map((l) => l.id + ' ' + l.t).join(', '), bear1: N.isBearingWall(w1), othersT: [...new Set(others.map((w) => w.t))], est1: N.estimate(q).total, est0, valid: C.validate(q).ok };
    // bearing be storio keitimo
    const q2 = N.clone(p); q2._rev = 1;
    W.setProps(q2, key, { bearing: true });
    const w2 = W.byKey(q2, key, li);
    Object.assign(r, { t2: w2.t, bear2: w2.bearing === true && N.isBearingWall(w2), bearCnt: [bear0, N.bearingWalls(q2, li).length] });
    // sujungta siena išsiskaido tik tada, kai jos atkarpoms priskirti skirtingi wallProps
    if (mw) {
      const q3 = N.clone(p); q3._rev = 1;
      W.setProps(q3, mw.keys[0], { asm: 'ASM-INT-SIL175' });
      const a = W.byKey(q3, mw.keys[0], li), bb = W.byKey(q3, mw.keys[1], li);
      Object.assign(r, { mKeys: mw.keys.join('+'), split: a !== bb && a.t === 20.5 && bb.t === 12, nW3: [nW0, N.levelGeom(q3, li).walls.length] });
    }
    // stabilumas: perkeliama viena tos sienos viršūnė 10 cm išilgai sienos (kartu su sutampančiomis) – wallProps lieka toje pačioje sienoje
    const v0 = w1.a, u = [(w1.b[0] - w1.a[0]) / N.G.dist(w1.a, w1.b), (w1.b[1] - w1.a[1]) / N.G.dist(w1.a, w1.b)];
    const d = [Math.round(u[0] * 10), Math.round(u[1] * 10)];
    const q4 = N.clone(q); q4._rev = 2;
    q4.rooms.forEach((rr) => { if (rr.level === li) rr.pts = rr.pts.map((v) => (Math.abs(v[0] - v0[0]) < 0.5 && Math.abs(v[1] - v0[1]) < 0.5 ? [v[0] + d[0], v[1] + d[1]] : v)); });
    const w4 = W.byKey(q4, key, li);
    Object.assign(r, { moved: d, t4: w4 && w4.t, len: [Math.round(N.G.dist(w1.a, w1.b)), w4 && Math.round(N.G.dist(w4.a, w4.b))], sameRooms: w4 && w4.rooms.slice().sort().join() === w1.rooms.slice().sort().join() });
    // anga gauna sienos raktą
    const og = g0.openings.filter((x) => x.wall);
    r.openKeys = [og.filter((x) => x.key && x.key === x.wall.key).length, og.length];
    // validate atmeta blogus duomenis
    const bad = N.clone(p); bad.rooms[1].id = bad.rooms[0].id; bad.wallProps = { 'x:1': {}, [key]: { asm: 'ASM-NERA' } };
    r.badErr = C.validate(bad).errors.length;
    const fixed = C.migrate(N.clone(bad));
    r.fixedIds = new Set(fixed.rooms.map((x) => x.id)).size === fixed.rooms.length;
    return r;
  });
  chk(P.t1 === 20.5 && P.asm === 'ASM-INT-SIL175' && P.bear1 && P.othersT.join() === '12' && P.valid, `siena ${P.key} su ASM-INT-SIL175: storis ${P.t1} cm = Σ (${P.L1}), laikanti ${P.bear1}; kitos pertvaros ${P.othersT.join('/')} cm`);
  chk(P.est1 !== P.est0, `sąmata reaguoja į sluoksnius: ${P.est0.toFixed(2)} → ${P.est1.toFixed(2)} €`);
  chk(P.t2 === 12 && P.bear2 && P.bearCnt[1] === P.bearCnt[0] + 1, `wallProps.bearing: siena laikanti, storis nepakito (${P.t2} cm), laikančių sienų ${P.bearCnt.join(' → ')}`);
  if (P.mKeys) chk(P.split, `sujungta siena (${P.mKeys}) išsiskaido tik dėl skirtingų wallProps (sienų ${P.nW3.join(' → ')})`);
  chk(P.t4 === 20.5 && P.sameRooms, `perkėlus sienos viršūnę ${JSON.stringify(P.moved)} cm (ilgis ${P.len.join(' → ')} cm), wallProps lieka toje pačioje sienoje (${P.t4} cm)`);
  chk(P.openKeys[0] === P.openKeys[1] && P.openKeys[1] > 0, `angos gauna sienos raktą (levelGeom openings[].key): ${P.openKeys.join('/')}`);
  chk(P.badErr >= 3 && P.fixedIds, `validate atmeta pasikartojantį kambario id, blogą raktą ir nežinomą rinkinį (${P.badErr} klaidos); migrate pataiso id`);

  // T34 p.bearing (S1 laikančiomis pažymėtos linijos) → wallProps.bearing (architekto peržiūra 10:20)
  const PB = await pg.evaluate(() => {
    const C = N.Core, W = C.walls, cs = (v) => JSON.stringify(v);
    const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    const li = 0, g = N.levelGeom(p, li);
    const w = g.walls.filter((x) => x.derived && !x.ext).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b))[0];
    const base = { bear: N.bearingWalls(p, li).length, n: g.walls.length };
    const v1 = C.migrate.toV1(p);
    v1.bearing = [{ level: li, a: w.a.slice(), b: w.b.slice() }, { level: li, a: [-9999, -9999], b: [-9990, -9999] }];
    const log = [];
    const m = N.normalize(C.migrate(N.clone(v1), log));
    const m2 = C.migrate(N.clone(m));
    const wb = W.byKey(m, w.keys[0], li);
    const back = C.migrate.toV1(m);
    const q = N.clone(m); q._rev = 5;
    const v0 = wb.a, L = N.G.dist(wb.a, wb.b), d = [Math.round(((wb.b[0] - wb.a[0]) / L) * 10), Math.round(((wb.b[1] - wb.a[1]) / L) * 10)];
    q.rooms.forEach((r) => { if (r.level === li) r.pts = r.pts.map((v) => (Math.abs(v[0] - v0[0]) < 0.5 && Math.abs(v[1] - v0[1]) < 0.5 ? [v[0] + d[0], v[1] + d[1]] : v)); });
    const wq = W.byKey(q, w.keys[0], li);
    return {
      keys: w.keys.join('+'), gone: !('bearing' in m), props: w.keys.every((k) => m.wallProps[k] && m.wallProps[k].bearing === true),
      bear: [base.bear, N.bearingWalls(m, li).length], n: [base.n, N.levelGeom(m, li).walls.length], isB: N.isBearingWall(wb) && wb.t === 12,
      idem: cs(m) === cs(m2), log: log.filter((x) => /bearing/.test(x)).length,
      back: (back.bearing || []).length === 1 && cs(back.bearing[0]) === cs({ level: li, a: wb.a, b: wb.b }) && !('wallProps' in back),
      moved: !!(wq && N.isBearingWall(wq) && wq.bearing === true), valid: C.validate(m).ok,
    };
  });
  chk(PB.gone && PB.props && PB.isB && PB.valid, `p.bearing → wallProps.bearing: siena ${PB.keys} laikanti (storis 12 cm), p.bearing pašalintas (neatitikusi linija – žurnale, ${PB.log} įrašai)`);
  chk(PB.bear[1] === PB.bear[0] + 1 && PB.n[0] === PB.n[1] && PB.idem, `sienų tiek pat (${PB.n.join(' → ')}), laikančių ${PB.bear.join(' → ')}; migracija idempotentiška`);
  chk(PB.back && PB.moved, 'v1 vaizdas atkuria p.bearing liniją; po viršūnės perkėlimo siena lieka laikanti');

  // B2 (rev 51): pervadinus pasikartojantį kambario id, nuorodos (virtuvės grupė kg, durys _into, aplinkos zona room:<id>, stogas) perrašomos pagal geometriją
  const RN = await pg.evaluate(() => {
    const C = N.Core;
    const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'su-garazu-120').build());
    const idx = (f) => p.rooms.findIndex(f);
    const ki = idx((r) => r.type === 'kitchen' || /kitchen|virtuv/i.test(r.type + ' ' + (r.name || '')));
    const so = (p.site.objects || []).find((o) => /^room:/.test(o.ref || ''));
    const ti = so ? idx((r) => 'room:' + r.id === so.ref) : -1;
    const K = p.rooms[ki], T = p.rooms[ti];
    const c = N.G.centroid(K.pts);
    // virtuvės modulių grupė (kg) ir durys į virtuvę (_into); garažo stogas su virtuve tame pačiame sąraše netikrinamas
    const kgIds = [];
    for (let i = 0; i < 3; i++) { const id = 'km-test-' + i; kgIds.push(id); p.items.push({ id, level: K.level, cat: 'kitchen-base', x: c[0] + i * 10, y: c[1], rot: 0, kg: K.id }); }
    p.openings.push({ id: 'o-test-into', level: K.level, kind: 'door', x: c[0], y: c[1], w: 90, h: 210, _into: K.id });
    // dublikatai: ankstesni kambariai gauna virtuvės ir lauko zonos id → pervadinami vėlesni (virtuvė ir zona)
    // donorai perkeliami į sąrašo pradžią (pirmas id lieka jiems)
    const donors = p.rooms.map((r, i) => i).filter((i) => i !== ki && i !== ti && !N.isOutdoor(p.rooms[i]));
    const v = N.clone(p);
    const DK = v.rooms[donors[0]], DT = v.rooms[donors[1]];
    DK.id = K.id; DT.id = T.id;
    v.rooms = [DK, DT].concat(v.rooms.filter((r) => r !== DK && r !== DT));
    const dK = 0, dT = 1, byPts = (q, R0) => q.rooms.find((r) => JSON.stringify(r.pts) === JSON.stringify(R0.pts));
    const log = [];
    const m = C.migrate(N.clone(v), log);
    const K2 = byPts(m, K), T2 = byPts(m, T);
    const its = m.items.filter((it) => kgIds.includes(it.id));
    const op = m.openings.find((o) => o.id === 'o-test-into');
    // autoriaus cfg turi išlikti (objektas tas pats, ne sukurtas iš naujo)
    v.site.objects.find((o) => o.id === so.id).cfg = { test: 1 };
    const m2s = C.migrate(N.clone(v));
    const so2 = (m2s.site.objects || []).find((o) => o.id === so.id);
    const ids = m.rooms.map((r) => r.id);
    return {
      ki, ti, dK, dT, kRen: K2.id !== K.id, donorKeeps: dK != null && m.rooms[dK].id === K.id,
      kg: its.length === 3 && its.every((it) => it.kg === K2.id), into: op && op._into === K2.id,
      site: !!(so2 && so2.ref === 'room:' + byPts(m2s, T).id && byPts(m2s, T).id !== T.id && so2.cfg && so2.cfg.test === 1), uniq: new Set(ids).size === ids.length,
      valid: C.validate(m).ok, idem: JSON.stringify(m) === JSON.stringify(C.migrate(N.clone(m))), log: log.filter((x) => /nuorodos/.test(x)).join(' | '),
    };
  });
  chk(RN.dK != null && RN.kRen && RN.donorKeeps && RN.kg && RN.into, `pasikartojantis virtuvės id: virtuvė pervadinta, virtuvės moduliai (kg) ir durys (_into) nurodo naują id (${RN.log}) ${JSON.stringify([RN.ki, RN.dK, RN.kRen, RN.donorKeeps, RN.kg, RN.into])}`);
  chk(RN.dT != null && RN.site, 'pasikartojantis lauko zonos id: site.objects ref room:<id> nurodo pervadintą zoną, autoriaus cfg išliko');
  chk(RN.uniq && RN.valid && RN.idem, 'po pervadinimo id unikalūs, validate ok, migracija idempotentiška');

  // Sklypo patvirtinimas (N1 → schema 2): p.site.confirmed iš tos pačios taisyklės kaip norms.js; šiaurė – p.site.north
  console.log('5b. Sklypas: site.confirmed ir site.north');
  const SC = await pg.evaluate(() => {
    const C = N.Core, rule = C.migrate.siteEntered, out = [];
    const states = (p) => { const m = {}; N.Norms.checklist(p).forEach((c) => (m[c.codes[0]] = c.state + '|' + c.reason)); return m; };
    for (const t of N.TEMPLATES) {
      const raw = t.build(), want = rule(raw);
      const m = C.migrate(N.clone(raw)); m._rev = 11;
      const q = N.clone(m); delete q.site.confirmed; q._rev = 12; // be lauko – senoji taisyklė
      out.push({ id: t.id, want, got: m.site.confirmed, same: JSON.stringify(states(m)) === JSON.stringify(states(q)) });
    }
    // sintetiniai: numatytasis sklypas ir sklypas su riba / kitu dydžiu
    const d0 = N.normalize(N.newProject('numatytasis')); d0.rooms.push({ id: 'r1', level: 0, type: 'living', pts: [[0, 0], [500, 0], [500, 400], [0, 400]] }); d0._rev = 21;
    const s1 = N.clone(d0); delete s1.site.confirmed; s1.site.poly = [[-500, -500], [2000, -500], [2000, 1500], [-500, 1500]]; s1.site.w = 2500; s1.site.d = 2000;
    const m1 = C.migrate(s1); m1._rev = 22;
    const siteRows = (p) => N.Norms.checklist(p).filter((c) => /sklypo dydis ir ribos neįvesti/.test(c.reason)).length;
    // autoriaus patvirtinimas išlieka ir pašalina „Nepatikrinta“ dėl sklypo
    const d1 = N.clone(d0); d1.site.confirmed = true; d1.site.confirmedBy = 'user'; d1._rev = 23;
    // migracijos nustatytas confirmed (duomenys buvo) nebegalioja, sklypą grąžinus į numatytąjį (normu-busenos.js atvejis)
    const d2 = N.clone(m1); Object.assign(d2.site, { w: 3000, d: 2400, poly: null }); d2._rev = 24;
    const d1m = C.migrate(N.clone(d1));
    return { list: out, d0: d0.site.confirmed, d0rows: siteRows(d0), m1: m1.site.confirmed, m1rows: siteRows(m1), d1keep: d1m.site.confirmed === true && d1m.site.confirmedBy === 'user', d1rows: siteRows(d1), d2rows: siteRows(d2), valid: C.validate(d0).ok && C.validate(m1).ok,
      badNorth: C.validate(Object.assign(N.clone(d0), { site: Object.assign({}, d0.site, { north: 400 }) })).ok, back: !('confirmed' in C.migrate.toV1(m1).site) };
  });
  const scBad = SC.list.filter((o) => o.got !== o.want || !o.same);
  chk(SC.list.length === 29 && !scBad.length, `29 šablonai: site.confirmed = sklypo taisyklė (true ${SC.list.filter((o) => o.got).length}, false ${SC.list.filter((o) => !o.got).length}), normų būsenos su lauku ir be jo tos pačios ` + scBad.map((o) => o.id).join(', '));
  chk(SC.d0 === false && SC.d0rows > 0 && SC.m1 === true && SC.m1rows === 0 && SC.valid, `sintetiniai: numatytasis 30 × 24 m – confirmed false (${SC.d0rows} sklypo taisyklės „Nepatikrinta“); su riba 25 × 20 m – true (0)`);
  chk(SC.d1keep && SC.d1rows === 0 && SC.d2rows > 0 && !SC.badNorth && SC.back, `autoriaus patvirtinimas (confirmedBy user) išlieka per migrate ir pašalina „Nepatikrinta“; migracijos confirmed grąžinus numatytąjį sklypą negalioja (${SC.d2rows}); north 400° – validate klaida; v1 vaizde confirmed nėra`);
  // normų skydelio veiksmai: „Nurodyti šiaurę“ / „Patvirtinti sklypą“ atidaro lauką, antrieji mygtukai nustato reikšmę
  const UI = await pg.evaluate(async () => {
    const A = N.App, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // šablonas be šiaurės ir su numatytuoju (nepatvirtintu) sklypu – abi „Nepatikrinta“ priežastys
    const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
    delete p.site.north; Object.assign(p.site, { w: 3000, d: 2400, confirmed: false }); delete p.site.poly; delete p.site.points; p.site.reg = {};
    A.setProject(p); A.showStart(false);
    // savininko sprendimas 2026-12-20: projektui su namu be šiaurės setProject įrašo numatytąją (įėjimas iš šiaurės; šablonams 180°) ir northAuto;
    // mygtukams patikrinti šiaurė vėl ištrinama (kaip vartotojui išvalius lauką)
    const auto = { north: A.p.site.north, northAuto: A.p.site.northAuto };
    delete A.p.site.north; delete A.p.site.northAuto; A.p._rev++; if (N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(A.p);
    const openN = () => { if (A.step !== 'cost') A.setStep('cost'); A.normsOpen = true; A.renderPanel(); }; // normų skydelis – „Sąmata“ žingsnyje
    openN();
    const btns = [...document.querySelectorAll('#pb [data-ngo]')].map((b) => b.dataset.ngo + ':' + b.textContent);
    const click = async (k) => { const b = document.querySelector('#pb [data-ngo="' + k + '"]'); if (!b) return null; b.click(); await wait(250); return document.activeElement && document.activeElement.id; };
    const r = { btns, auto };
    r.north = await click('north'); r.step = A.step;
    openN(); r.site = await click('site');
    openN(); await click('north0'); r.northVal = A.p.site.north;
    openN(); await click('site-ok'); r.conf = A.p.site.confirmed && A.p.site.confirmedBy === 'user';
    openN(); r.left = [...document.querySelectorAll('#pb [data-ngo]')].length;
    A.normsOpen = false;
    return r;
  });
  chk(UI.btns.filter((b) => /^north:/.test(b)).length === 1 && UI.btns.filter((b) => /^site:/.test(b)).length === 1 && UI.north === 'f-north' && UI.step === 'ext' && UI.site === 'f-sw', `normų skydelis: ${UI.btns.join(', ')}; „Nurodyti šiaurę“ → „Išorė ir aplinka“, laukas ${UI.north}; „Patvirtinti sklypą“ → laukas ${UI.site}`);
  chk(UI.auto.north === 180 && UI.auto.northAuto === true, `numatytoji šiaurė: šablonas be šiaurės → setProject įrašo north ${UI.auto.north}° (įėjimas iš šiaurės), northAuto ${UI.auto.northAuto}`);
  chk(UI.northVal === 0 && UI.conf === true && UI.left === 0, `„Šiaurė – plano viršus“ → north ${UI.northVal}°, „Numatytasis tinka“ → confirmed ${UI.conf}; mygtukų neliko`);

  /* ---------- 6. Kiekiai su core/walls.js ir be jo ---------- */
  console.log('6. Kiekiai nepasikeitė (A/B: be core/walls.js ir su juo)');
  const AB = await pg.evaluate(() => {
    const W0 = N.Core.walls, out = [];
    const snap = (p) => {
      const est = N.estimate(p);
      const lines = est.lines.map((l) => [l.stage, l.id, l.name, l.level, +l.qty.toFixed(6), +l.t.toFixed(6)].join('|'));
      let A = {}; try { A = N.Norms.areas(p) || {}; } catch (e) {}
      let st = []; try { st = (N.Struct ? N.Struct.check(p) : []).map((f) => f.code).sort(); } catch (e) {}
      let cls = null; try { cls = N.Norms.energy(p).cls; } catch (e) {}
      const walls = p.levels.map((l) => N.levelGeom(p, l.idx).walls.map((w) => [w.id, w.a, w.b, w.t, w.ext, N.isBearingWall(w)].join('/')).join(';')).join('#');
      return JSON.stringify({ total: est.total.toFixed(6), lines, naud: A.naud, bend: A.bend, gross: A.gross, st, cls, walls });
    };
    for (const t of N.TEMPLATES) {
      const raw = t.build();
      let a, b2;
      try {
        N.Core.walls = undefined; N.invalidate();
        const pa = N.normalize(N.clone(raw)); pa._rev = 7001; a = snap(pa);
      } finally { N.Core.walls = W0; N.invalidate(); }
      const pb = N.normalize(N.clone(raw)); pb._rev = 7002; b2 = snap(pb);
      out.push({ id: t.id, same: a === b2, a: a.length, diff: a === b2 ? null : [a.slice(0, 300), b2.slice(0, 300)] });
    }
    return out;
  });
  const abBad = AB.filter((x) => !x.same);
  chk(!abBad.length && AB.length === 29, `29 šablonai: sąmatos eilutės ir suma, plotai, energinė klasė, konstrukcijų radiniai ir sienų storiai identiški ${abBad.map((x) => x.id).join(', ')}`);
  if (abBad.length) console.log(JSON.stringify(abBad[0].diff));

  /* ---------- 7. Senas v1 projektas iš localStorage ---------- */
  console.log('7. Senas v1 projektas iš localStorage');
  const prep = await pg.evaluate(() => {
    const t = N.TEMPLATES.find((x) => x.id === 'su-garazu-120');
    const p = N.normalize(t.build());
    const v1 = N.Core.migrate.toV1(p);
    v1.id = 'p-senas-v1'; v1.name = 'Senas v1 projektas'; v1.v = 1; v1.updated = Date.now() - 86400000;
    delete v1.rooms[2].id;                    // senas įrašas be kambario id
    v1.rooms[3].id = v1.rooms[4].id;          // ir su pasikartojančiu id
    const est = N.estimate(N.normalize(N.clone(v1))).total;
    clearTimeout(N.App._st); N.App.save = () => {}; // atidėtas ankstesnio projekto išsaugojimas neturi perrašyti v1 įrašo (lenktynės)
    localStorage.clear();
    N.LS.set('nk-p-' + v1.id, v1);
    N.LS.set('nk-index', [{ id: v1.id, name: v1.name, updated: v1.updated, json: null }]);
    N.LS.set('nk-last', v1.id);
    localStorage.setItem('__v1', JSON.stringify(v1)); // atskaitai po perkrovimo (tas pats kodas – lygiagretūs agentai keičia failus)
    return { est, rooms: v1.rooms.length, hasSchema: 'schema' in v1 || 'wallProps' in v1 };
  });
  errs.length = 0;
  await pg.reload();
  await pg.waitForFunction(() => N.App && N.App.p && !document.getElementById('start').hidden && document.querySelector('#start .us-contb'), null, { timeout: 90000 }); await pg.click('#start .us-contb'); await pg.waitForFunction(() => document.getElementById('start').hidden); // kritikas 4 (1): pradžia lieka – „Tęsti projektą …“
  await pg.waitForTimeout(800);
  const opened = await pg.evaluate(() => {
    const p = N.App.p, ids = p.rooms.map((r) => r.id);
    const ref = N.estimate(N.normalize(JSON.parse(localStorage.getItem('__v1')))).total;
    return { id: p.id, schema: p.schema, wp: typeof p.wallProps, rooms: p.rooms.length, uniq: new Set(ids).size === ids.length && ids.every(Boolean), est: N.estimate(p).total, ref, valid: N.Core.validate(p).ok, keys: N.Core.walls.keys(p).length };
  });
  chk(!prep.hasSchema && opened.id === 'p-senas-v1' && opened.rooms === prep.rooms && opened.valid, `v1 projektas (be schema, be wallProps) atsidarė: ${opened.rooms} patalpos, schema ${opened.schema}, validate ok, ${opened.keys} sienų raktai`);
  chk(opened.uniq, 'kambarys be id ir pasikartojantis id gavo unikalius id');
  chk(Math.abs(opened.est - opened.ref) < 0.005, `sąmata tokia pati kaip v1 projekto: ${opened.ref.toFixed(2)} → ${opened.est.toFixed(2)} € (prieš perkrovimą ${prep.est.toFixed(2)} €)`);
  const saved = await pg.evaluate(async () => {
    const A = N.App, id = A.p.id;
    A.p.rooms[0].name = 'Po migracijos'; A.commit();
    const t0 = performance.now();
    while (performance.now() - t0 < 8000) { const l = N.LS.get('nk-p-' + id); if (l && l.rooms[0].name === 'Po migracijos') return { schema: l.schema, wp: l.wallProps && typeof l.wallProps, v: l.v }; await new Promise((r) => setTimeout(r, 50)); }
    return null;
  });
  chk(saved && saved.schema === 2 && saved.wp === 'object', `išsaugota su schema: ${saved && saved.schema}, wallProps ${saved && saved.wp} (v1 laukas v = ${saved && saved.v} paliktas)`);
  chk(!errs.length, 'klaidų puslapyje nėra ' + errs.slice(0, 3).join(' | '));

  await b.close(); srv.close();
  console.log(`\nV2-E3 SCHEMA: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
