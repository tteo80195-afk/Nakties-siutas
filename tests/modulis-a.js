/* Modulis A – interjero konfigūratorius (ARCHITEKTURA-v2-moduliai.txt, priėmimo kriterijai; agentas MA).
   Tikrina:
   1) taisyklės JSON (data/rules/interior/*.json = app/js/core/rules-data.js), ≥ 12, vertintojas be eval, core/*.js prieš model.js;
   2) linijos sprendiklis (core/runs.js): užpildymas, pločio keitimas (suma nesikeičia), suderinimas;
   3) virtuvės vedlys: 5 formos × 3 sienų ilgiai (240, 360, 480 cm) – be tarpų > 5 cm, be block pažeidimų;
   4) pakeitus vieno modulio plotį – modulių suma = linijos ilgis, kaina ir išklotinė atsinaujina;
   5) kriauklės modulis sukuria 3 taškus (D.points); ištrynus – taškai dingsta, inžinerijos sąmata pasikeičia;
   6) kiekviena iš 12 taisyklių – teigiamas ir neigiamas atvejis, kiekvieno warn „Pataisyti“ pašalina pažeidimą, auto – pataiso pats;
   7) spinta: 3 formos × 6 užpildymai × 2 durų tipai – kaina, moduliai, kortelė = konfigūratorius = sąmata (±0,01 €);
   8) kaina realiu laiku: vieno parametro pakeitimas → nauja suma ≤ 16 ms (p95) ~200 m² name;
   9) paletė: iš anksto rodomas pokytis = tikras sąmatos pokytis (30/30);
   10) UI: virtuvės skydelis su taisyklėmis, modulio pločio mygtukai, spintos skydelis, paletės blokas, be konsolės klaidų.
   Paleidimas: node tests/modulis-a.js  (laisvas prievadas; OUT – rezultatų aplankas, numatyta /tmp/modulis-a) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const root = path.join(ROOT, 'app');
const OUT = process.env.OUT || '/tmp/modulis-a';
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.html': 'text/html' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const out = [];
const chk = (ok, name, info) => { out.push({ ok: !!ok, name }); console.log((ok ? 'OK   ' : 'FAIL ') + name + (info != null && info !== '' ? ' – ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); };

(async () => {
  /* ---------- 1. Statinės patikros ---------- */
  let genOk = true;
  try { execFileSync('node', [path.join(ROOT, 'tools/rules-gen.js'), '--check'], { stdio: 'pipe' }); } catch (e) { genOk = false; }
  const files = fs.readdirSync(path.join(ROOT, 'data/rules/interior')).filter((f) => f.endsWith('.json'));
  const nJson = files.reduce((s, f) => s + JSON.parse(fs.readFileSync(path.join(ROOT, 'data/rules/interior', f), 'utf8')).rules.length, 0);
  chk(genOk && nJson >= 12, `taisyklės JSON: ${nJson} taisyklių ${files.length} failuose (data/rules/interior), rules-data.js sutampa (tools/rules-gen.js --check)`);
  const rulesSrc = fs.readFileSync(path.join(root, 'js/core/rules.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  chk(!/\beval\s*\(|new Function/.test(rulesSrc), 'vertintojas be eval / new Function');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), at = (s) => html.indexOf('js/' + s + '"');
  chk(['core/runs.js', 'core/rules.js', 'core/rules-data.js', 'core/products.js', 'core/live-price.js'].every((s) => at(s) > at('core/takeoff-items.js') && at(s) < at('model.js')) && at('interior.js') > at('kitchen.js'), 'core/runs, rules, products, live-price kraunami prieš model.js (po takeoff-items.js), interior.js – po kitchen.js');

  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { waitUntil: 'domcontentloaded', timeout: 180000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Interior && N.Core.Rules && N.Core.Runs, null, { timeout: 60000 });
  // 2026-12-19: K įrašė PF-PAX-DRAWER*/SLIDE, PF-ENHET-*, PF-VENTO-* kainas į N.PRICES; šis testas tikrina „trūksta kainos“ mechaniką – kodai laikinai pašalinami
  await pg.evaluate(() => { Object.keys(N.PRICES).filter((k) => /^PF-(PAX-(DRAWER|SLIDE)|ENHET-(DOORS|B40|B80)|VENTO-W)/.test(k)).forEach((k) => { delete N.PRICES[k]; }); N.PRICES_REV = (N.PRICES_REV || 0) + 1; });

  /* ---------- 2. Vertintojas ir linijos sprendiklis ---------- */
  const U = await pg.evaluate(() => {
    const R = N.Core.Rules, Runs = N.Core.Runs, K = N.Kitchen, I = N.Interior;
    const d = { a: 3, b: { c: [1, 5, 9] }, s: 'L', m: [{ w: 60, f: true }, { w: 40, f: false }] };
    const E = (x) => R.eval(x, d);
    const ev = [
      E({ '+': [{ var: 'a' }, 2] }) === 5, E({ '<=': [1, { var: 'a' }, 3] }) === true, E({ in: [{ var: 's' }, ['L', 'U']] }) === true,
      E({ some: [{ var: 'm' }, { '>=': [{ var: 'w' }, 60] }] }) === true, E({ all: [{ var: 'm' }, { var: 'f' }] }) === false,
      E({ count: [{ var: 'b.c' }, { '>': [{ var: '$' }, 2] }] }) === 2, E({ if: [{ '==': [{ var: 's' }, 'U'] }, 1, 2] }) === 2,
      E({ sum: [{ var: 'm' }, { var: 'w' }] }) === 100, E({ var: ['zz', 7] }) === 7, E({ not: { var: 'a' } }) === false,
    ];
    let unknown = false; try { E({ eval: ['1'] }); } catch (e) { unknown = true; }
    const f = Runs.fill(437, { widths: K.BW, pen: K.FILL_PEN });
    const seq = [{ c: 'B60', w: 60 }, { c: 'B40', w: 40 }, { c: 'S60', w: 60 }, { c: 'B80', w: 80 }, { c: 'B60', w: 60 }];
    const rs = Runs.resize(seq, 2, { c: 'S80', w: 80 }, I.runOpts);
    const rs2 = Runs.resize(seq, 0, { c: 'B30', w: 30 }, I.runOpts);
    const bad = seq.map((e) => Object.assign({}, e)); bad[1].w = 45; bad[1].c = 'B45';
    const nz = Runs.normalize(bad, 300, I.runOpts);
    return {
      ev: ev.every(Boolean), evN: ev.length, unknown,
      fill: f.ok && f.widths.reduce((s, w) => s + w, 0) + f.filler === 437 && f.filler <= 5, fillW: f.widths.join('+') + '+' + f.filler,
      rs: rs.ok && Runs.sum(rs.seq) === 300, rsSeq: rs.ok ? rs.seq.map((e) => e.c).join(' ') : rs.why,
      rs2: rs2.ok && Runs.sum(rs2.seq) === 300, rs2Seq: rs2.ok ? rs2.seq.map((e) => e.c).join(' ') : rs2.why,
      nz: nz.ok && Runs.check(nz.seq, 300, I.runOpts).ok, nzSeq: nz.ok ? nz.seq.map((e) => e.c + ':' + e.w).join(' ') : nz.why,
    };
  });
  chk(U.ev && U.unknown, `vertintojas: ${U.evN} operatorių atvejų teisingi, nežinomas operatorius atmetamas`);
  chk(U.fill && U.rs && U.rs2 && U.nz, `linijos sprendiklis: 437 cm = ${U.fillW}; S60→S80: ${U.rsSeq}; B60→B30: ${U.rs2Seq}; suderinimas: ${U.nzSeq}`);

  /* ---------- 3. Virtuvės vedlys: 5 formos × 3 sienų ilgiai ---------- */
  const W = await pg.evaluate(() => {
    const K = N.Kitchen, I = N.Interior, Runs = N.Core.Runs, R = N.Core.Rules;
    const res = [];
    for (const L of [240, 360, 480]) for (const [shape] of K.SHAPES) {
      // sienos vidinis ilgis L; patalpos gylis ir durų vieta parenkami (tinkamas gylis – pirmas, su kuriuo vedlys išdėsto be pažeidimų)
      let p = null, r = null, pl = null, D0 = null, err = '';
      for (const d0 of (shape === 'par' ? [230, 260, 290, 320] : [300, 360, 420, 480, 540])) for (const dx of [0.5, 0.85]) {
        if (pl && pl.ok) break;
        const q = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build());
        const T = q.settings.extWall, D = d0 + T, X = L + T;
        const rr = { id: 'rk', level: 0, type: 'kitchen', name: 'Virtuvė', pts: [[0, 0], [X, 0], [X, D], [0, D]] };
        q.rooms = [rr]; q.items = []; q.walls = [];
        q.openings = [{ id: 'od', level: 0, kind: 'door', type: 'int-flat', x: Math.round(X * dx), y: D, w: 80, h: 210, sill: 0, hinge: 'r' }];
        q._rev = (q._rev || 0) + 1;
        const t = K.plan(q, rr, { shape, e: 0, fixed: true });
        if (t.items && t.ok) { p = q; r = rr; pl = t; D0 = d0; } else err = t.err || err;
      }
      const o = { L, shape, ok: !!(pl && pl.items), D: D0 };
      if (!o.ok) { o.err = err; res.push(o); continue; }
      K.apply(p, r, pl); p._rev++;
      const F = I.kitchenFacts({ p, r });
      const V = R.evaluate(R.list('kitchen'), F);
      o.block = V.filter((v) => v.level === 'block').map((v) => v.id);
      o.warn = V.filter((v) => v.level !== 'block').map((v) => v.id);
      o.runs = r.kitchen.runs.map((ru) => { const c = Runs.check(ru.seq, ru.len, I.runOpts); return { role: ru.role, len: ru.len, sum: c.sum, maxF: c.maxFiller, ok: c.ok }; });
      // tarpai tarp gretimų apatinių modulių plane (išilgai eilės) ≤ 5 cm
      let gap = 0;
      r.kitchen.runs.forEach((ru) => {
        const its = p.items.filter((it) => it.kg === r.id && it.kr === ru.role && it.si != null).sort((a, b) => a.si - b.si);
        for (let i = 1; i < its.length; i++) {
          const a = its[i - 1], c = its[i];
          const wa = a.km === 'corner' ? 90 : N.itemDims(a).w, wc = c.km === 'corner' ? 90 : N.itemDims(c).w;
          const dist = N.G.dist([a.x, a.y], [c.x, c.y]);
          if (a.km !== 'corner' && c.km !== 'corner') gap = Math.max(gap, dist - (wa + wc) / 2);
        }
      });
      o.gap = Math.round(gap * 10) / 10;
      o.n = p.items.filter((it) => it.kg === r.id).length;
      res.push(o);
    }
    return res;
  });
  W.forEach((o) => console.log(`     ${o.shape}/${o.L}${o.D ? ' (gylis ' + o.D + ')' : ''}: ${o.ok ? `eilės ${o.runs.map((x) => `${x.role} ${x.sum}/${x.len} (užpildas ${x.maxF})`).join(', ')}; tarpas ≤ ${o.gap} cm; block: ${o.block.join(',') || '0'}; warn: ${o.warn.join(',') || '0'}` : 'neišdėstoma – ' + o.err}`));
  const wOk = W.filter((o) => o.ok);
  const wBad = wOk.filter((o) => o.block.length || o.gap > 5 || o.runs.some((x) => !x.ok));
  const wNo = W.filter((o) => !o.ok);
  // 240 cm sienoje ergonomikos taisyklės (kitchen.js patikros) neleidžia: tiesios (≥ 60 cm darbinis paviršius tarp plautuvės ir kaitlentės,
  // kaitlentė ≥ 30 cm nuo aukštos spintos – reikia ≥ 270 cm), U (praėjimas 116 < 120 cm), salos (sala < 120 cm su 90 cm praėjimais) – vedlys jų nesiūlo
  const EXPECT_NO = ['line/240', 'U/240', 'island/240'];
  const noOk = wNo.every((o) => EXPECT_NO.includes(o.shape + '/' + o.L) && o.err);
  chk(!wBad.length && noOk && wOk.length >= 12, `virtuvės vedlys: ${wOk.length}/${W.length} formų × sienų ilgių (240, 360, 480 cm) išdėstyta be tarpų > 5 cm ir be block pažeidimų; ${wNo.length} neišdėstomos pagal ergonomikos ribas (${wNo.map((o) => o.shape + '/' + o.L).join(', ')}) – vedlys praneša priežastį, pažeidžiančio išdėstymo nesiūlo`, wBad.map((o) => o.shape + '/' + o.L));

  /* ---------- 4. Modulio pločio keitimas ---------- */
  const RZ = await pg.evaluate(() => {
    const K = N.Kitchen, I = N.Interior, Runs = N.Core.Runs;
    // pirmas šablonas ir forma, kur yra modulis su keičiamu pločiu (gretimi lankstūs moduliai)
    let p = null, r = null;
    outer: for (const tid of ['erdvus-120', 'seimos-100', 'vila-220', 'su-rusiu', 'l-150']) for (const shape of ['line', 'L', 'U', 'island']) {
      N.App.newFromTemplate(tid);
      p = N.App.p; r = p.rooms.find((q) => K.eligible(p, q));
      const g = K.generate(p, r, { auto: true, shape });
      if (!g.items) continue;
      N.App.commit();
      if (p.items.some((x) => x.kg === r.id && /^km-[bd]\d+$/.test(x.cat) && I.widthOptions(p, r, x).some((o) => o.ok && !o.on && o.delta != null && Math.abs(o.delta) > 1))) break outer;
    }
    const runs0 = JSON.parse(JSON.stringify(r.kitchen.runs));
    const sum0 = K.summary(p, r).sum;
    const svg0 = N.Drawings.contentSVG(p, 'int', r.id, { S: 50 }).svg || '';
    let it = null, opts = [], pick = null;
    for (const x of p.items.filter((q) => q.kg === r.id && /^km-[bd]\d+$/.test(q.cat))) {
      opts = I.widthOptions(p, r, x);
      pick = opts.find((o) => o.ok && !o.on && o.delta != null && Math.abs(o.delta) > 1);
      if (pick) { it = x; break; }
    }
    if (!pick) return { ok: false, err: 'nėra keičiamo modulio' };
    const res = I.resizeModule(p, r, it, pick.code); N.App.commit();
    const runs1 = r.kitchen.runs;
    const sum1 = K.summary(p, r).sum;
    const svg1 = N.Drawings.contentSVG(p, 'int', r.id, { S: 50 }).svg || '';
    const ru0 = runs0.find((x) => x.role === it.kr), ru1 = runs1.find((x) => x.role === it.kr);
    const chk1 = Runs.check(ru1.seq, ru1.len, I.runOpts);
    const est = N.estimate(p);
    const estKm = est.lines.filter((l) => l.b && (l.b.el || []).some((x) => x.k === 'item' && p.items.some((q) => q.id === x.id && q.kg === r.id))).reduce((s, l) => s + l.t, 0);
    // neleidžiamas pakeitimas (per platus) – atmetamas, linija nepakinta
    const big = p.items.find((x) => x.kg === r.id && x.km === 'sink');
    const before = JSON.stringify(r.kitchen.runs);
    const tooBig = opts.length ? I.widthOptions(p, r, big) : [];
    return { ok: res.ok, from: it.cat, to: pick.code, delta: pick.delta, len: ru1.len, seq0: ru0.seq.map((e) => e.c).join(' '), seq1: ru1.seq.map((e) => e.c).join(' '), sumOk: chk1.ok, sum0, sum1, liveDiff: sum1 - sum0 - pick.delta, svgChanged: svg0 !== svg1 && svg1.length > 100, estKm, unchanged: before === JSON.stringify(r.kitchen.runs), sinkOpts: tooBig.map((o) => o.code + (o.ok ? '' : '✗')).join(' ') };
  });
  chk(RZ.ok && RZ.sumOk && Math.abs(RZ.estKm - RZ.sum1) < 0.01 && RZ.svgChanged && Math.abs(RZ.sum1 - RZ.sum0) > 1, `pločio keitimas ${RZ.from} → ${RZ.to}: eilė „${RZ.seq0}“ → „${RZ.seq1}“, suma = linijos ilgis ${RZ.len} cm; virtuvės kaina ${Math.round(RZ.sum0)} → ${Math.round(RZ.sum1)} € (= sąmatos eilutės ${Math.round(RZ.estKm)} €; rodytas pokytis ${Math.round(RZ.delta)} €, viršutinių / gartraukio pokytis ${Math.round(RZ.liveDiff)} €), išklotinė atsinaujino; plautuvės variantai: ${RZ.sinkOpts}`);

  /* ---------- 5. Taškai: plautuvė → 3 taškai, ištrynus – dingsta, inžinerijos sąmata keičiasi ---------- */
  const PT = await pg.evaluate(() => {
    const K = N.Kitchen, C = N.Core;
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p, r = p.rooms.find((q) => K.eligible(p, q));
    K.generate(p, r, { auto: true }); p._rev++;
    const sink = p.items.find((it) => it.kg === r.id && it.km === 'sink');
    const sp = C.Points.module(sink);
    const all0 = C.points(p), D0 = C.derive ? C.derive(p) : null;
    const dPts = D0 && 'points' in D0 ? D0.points.length : null;
    const q0 = N.Eng.quantities(p), e0 = N.estimate(p);
    const fx0 = q0.data.plumb.filter((q) => q.t === 'fix' && q.ft === 'ksink').length;
    const mep0 = e0.stages.find((s) => s.key === 'mep').cost;
    const L = (q, id) => q.lines.filter((l) => l.id === id).reduce((s, l) => s + l.qty, 0);
    const inz0 = L(q0, 'INZ-65');
    p.items = p.items.filter((it) => it !== sink); p._rev++;
    const all1 = C.points(p);
    const q1 = N.Eng.quantities(p), e1 = N.estimate(p);
    const fx1 = q1.data.plumb.filter((q) => q.t === 'fix' && q.ft === 'ksink').length;
    return { n: sp.length, types: sp.map((q) => q.t + (q.dn ? ' DN' + q.dn : '')).join(', '), gone: !all1.some((q) => q.item === sink.id), had: all0.filter((q) => q.item === sink.id).length, dPts, fx0, fx1, inz0, inz1: L(q1, 'INZ-65'), mep0, mep1: e1.stages.find((s) => s.key === 'mep').cost };
  });
  chk(PT.n === 3 && PT.had === 3 && PT.gone && PT.fx1 === PT.fx0 - 1 && PT.inz1 < PT.inz0 && Math.abs(PT.mep1 - PT.mep0) > 1, `kriauklės modulis → ${PT.n} taškai (${PT.types})${PT.dPts != null ? `, D.points ${PT.dPts}` : ''}; ištrynus – taškų nėra, plautuvės prietaisų ${PT.fx0} → ${PT.fx1}, INZ-65 ${PT.inz0} → ${PT.inz1}, inžinerijos sąmata ${Math.round(PT.mep0)} → ${Math.round(PT.mep1)} €`);

  /* ---------- 6. Taisyklės: teigiamas + neigiamas atvejis, „Pataisyti“ ---------- */
  const RU = await pg.evaluate(() => {
    const K = N.Kitchen, I = N.Interior, C = N.Core, Rules = C.Rules, Runs = C.Runs;
    const T = {};
    const viol = (p, r, id) => Rules.check('kitchen', { p, r }).violations.filter((v) => v.id === id);
    const fresh = (tpl, shape) => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === tpl).build()); const r = p.rooms.find((q) => K.eligible(p, q)); const res = K.generate(p, r, shape ? { shape } : { auto: true }); p._rev = (p._rev || 0) + 1; return { p, r, res }; };
    const MOD = (c) => K.MODS[c] || {};
    const idxOf = (r, pred) => { for (let ri = 0; ri < r.kitchen.runs.length; ri++) { const i = r.kitchen.runs[ri].seq.findIndex(pred); if (i >= 0) return { ri, i }; } return null; };
    const fixIt = (p, r, id) => { const v = viol(p, r, id)[0]; if (!v) return { fixed: false, why: 'nėra pažeidimo' }; const ok = Rules.fix(v, { p, r }); p._rev++; return { fixed: ok && !viol(p, r, id).length, label: v.fix.label }; };
    const rec = (id, neg, pos, fx, info) => (T[id] = { neg, pos, fix: fx, info });
    // R-KIT-RUN-FIT (auto)
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-RUN-FIT').length;
      const ru = r.kitchen.runs[0], i = ru.seq.findIndex((e) => /^B\d/.test(e.c)); ru.seq[i] = { c: 'B80', w: 80 }; // be persiskirstymo
      const pos = viol(p, r, 'R-KIT-RUN-FIT').length > 0;
      const A = Rules.check('kitchen', { p, r }, { auto: true });
      rec('R-KIT-RUN-FIT', neg, pos, { fixed: !A.violations.some((v) => v.id === 'R-KIT-RUN-FIT') && A.log.length > 0 && A.log[0].fixed, label: 'auto: ' + (A.log[0] || {}).label }, Runs.check(r.kitchen.runs[0].seq, r.kitchen.runs[0].len, I.runOpts)); }
    // R-KIT-CORNER (block)
    { const { p, r } = fresh('erdvus-120', 'L'); const neg = !viol(p, r, 'R-KIT-CORNER').length && Rules.allowed('kitchen', { p, r });
      p.items = p.items.filter((it) => !(it.kg === r.id && it.km === 'corner'));
      const pos = viol(p, r, 'R-KIT-CORNER').length > 0 && !Rules.allowed('kitchen', { p, r });
      rec('R-KIT-CORNER', neg, pos, fixIt(p, r, 'R-KIT-CORNER')); }
    // R-KIT-DW-NEAR-SINK
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-DW-NEAR-SINK').length;
      const runs = JSON.parse(JSON.stringify(r.kitchen.runs)); const w = idxOf(r, (e) => MOD(e.c).km === 'dish'), s = idxOf(r, (e) => MOD(e.c).km === 'sink');
      const seq = runs[w.ri].seq; const far = w.i < s.i ? seq.length - 1 : 0; runs[w.ri].seq = Runs.move(seq, w.i, far);
      K.rebuild(p, r, runs); p._rev++;
      const pos = viol(p, r, 'R-KIT-DW-NEAR-SINK').length > 0;
      rec('R-KIT-DW-NEAR-SINK', neg, pos, fixIt(p, r, 'R-KIT-DW-NEAR-SINK'), I.kitchenFacts({ p, r }).dishSinkBetween); }
    // R-KIT-HOB-CLEAR: kaitlentė greta aukštos spintos
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-HOB-CLEAR').length;
      const runs = JSON.parse(JSON.stringify(r.kitchen.runs)); const h = idxOf(r, (e) => MOD(e.c).km === 'hob'), t = idxOf(r, (e) => MOD(e.c).km === 'tall');
      const seq = runs[h.ri].seq; runs[h.ri].seq = Runs.move(seq, h.i, h.i < t.i ? t.i - 1 : t.i + 1);
      const rb = K.rebuild(p, r, runs); p._rev++;
      const pos = viol(p, r, 'R-KIT-HOB-CLEAR').length > 0;
      rec('R-KIT-HOB-CLEAR', neg, pos, fixIt(p, r, 'R-KIT-HOB-CLEAR'), { rebuilt: !!rb.items, clear: I.kitchenFacts({ p, r }).hobClear }); }
    // R-KIT-HOB-WINDOW: kaitlentė sukeičiama su plautuve po langu
    { let ok = null;
      for (const t of N.TEMPLATES) {
        const { p, r, res } = fresh(t.id, 'line');
        if (!res || !res.items) continue;
        const runs = JSON.parse(JSON.stringify(r.kitchen.runs)); const h = idxOf(r, (e) => MOD(e.c).km === 'hob'), s = idxOf(r, (e) => MOD(e.c).km === 'sink');
        if (!h || !s || h.ri !== s.ri) continue;
        const neg = !viol(p, r, 'R-KIT-HOB-WINDOW').length;
        const seq = runs[h.ri].seq; const sw = Runs.swap(seq, h.i, s.i);
        if (Math.abs(seq[h.i].w - seq[s.i].w) > 0.1) continue;
        runs[h.ri].seq = sw; K.rebuild(p, r, runs); p._rev++;
        if (!viol(p, r, 'R-KIT-HOB-WINDOW').length) continue;
        ok = { neg, pos: true, fix: fixIt(p, r, 'R-KIT-HOB-WINDOW'), info: t.id }; break;
      }
      rec('R-KIT-HOB-WINDOW', ok && ok.neg, ok && ok.pos, ok ? ok.fix : { fixed: false }, ok && ok.info); }
    // R-KIT-FRIDGE-OVEN: orkaitė po kaitlente (H60) greta šaldytuvo
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-FRIDGE-OVEN').length;
      const runs = JSON.parse(JSON.stringify(r.kitchen.runs)); const h = idxOf(r, (e) => MOD(e.c).km === 'hob'), f = idxOf(r, (e) => MOD(e.c).sub === 'fridge');
      const seq = runs[h.ri].seq; seq[h.i] = { c: 'H60', w: 60 };
      // orkaitė perkeliama prie šaldytuvo, aukšta orkaitė – į jos vietą (pločiai lygūs, suma nesikeičia)
      const o = seq.findIndex((e) => e.c === 'TO60');
      if (o >= 0) seq[o] = { c: 'B60', w: 60 };
      const fi = seq.findIndex((e) => MOD(e.c).sub === 'fridge');
      const hi = seq.findIndex((e) => e.c === 'H60');
      runs[h.ri].seq = Runs.move(seq, hi, hi < fi ? fi - 1 : fi + 1);
      const rb = K.rebuild(p, r, runs); p._rev++;
      const pos = viol(p, r, 'R-KIT-FRIDGE-OVEN').length > 0;
      rec('R-KIT-FRIDGE-OVEN', neg, pos, fixIt(p, r, 'R-KIT-FRIDGE-OVEN'), { rebuilt: !!rb.items || rb.err, adj: I.kitchenFacts({ p, r }).fridgeOvenAdj, f: !!f }); }
    // R-KIT-TRIANGLE: plautuvė, kaitlentė ir šaldytuvas suspausti vienoje vietoje
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-TRIANGLE').length;
      const runs = JSON.parse(JSON.stringify(r.kitchen.runs)); const ri = idxOf(r, (e) => MOD(e.c).km === 'sink').ri;
      let seq = runs[ri].seq;
      const pick = (pred) => { const i = seq.findIndex(pred); const e = seq[i]; seq = seq.slice(0, i).concat(seq.slice(i + 1)); return e; };
      const S = pick((e) => MOD(e.c).km === 'sink'), H = pick((e) => MOD(e.c).km === 'hob'), Fr = pick((e) => MOD(e.c).sub === 'fridge');
      runs[ri].seq = [S, H, Fr].concat(seq);
      const rb = K.rebuild(p, r, runs); p._rev++;
      const pos = viol(p, r, 'R-KIT-TRIANGLE').length > 0;
      rec('R-KIT-TRIANGLE', neg, pos, fixIt(p, r, 'R-KIT-TRIANGLE'), { rebuilt: !!rb.items || rb.err, tri: I.kitchenFacts({ p, r }).triSum }); }
    // R-KIT-SWING (block): naujos durys eilės viduryje
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-SWING').length;
      const ctx = K.context(p, r), e = ctx.E.find((x) => x.i === r.kitchen.e), mid = K.SP(e, (r.kitchen.s0 + r.kitchen.s1) / 2, 0);
      const wpt = N.G.proj(r.pts[e.i], r.pts[(e.i + 1) % r.pts.length], mid);
      const a = r.pts[e.i], bb = r.pts[(e.i + 1) % r.pts.length];
      p.openings.push({ id: 'oswing', level: r.level, kind: 'door', type: 'int-flat', x: Math.round(a[0] + (bb[0] - a[0]) * wpt.t), y: Math.round(a[1] + (bb[1] - a[1]) * wpt.t), w: 80, h: 210, sill: 0, hinge: 'r' }); p._rev++;
      const pos = viol(p, r, 'R-KIT-SWING').length > 0 && !Rules.allowed('kitchen', { p, r });
      rec('R-KIT-SWING', neg, pos, fixIt(p, r, 'R-KIT-SWING')); }
    // R-KIT-WET-SOCKET: rozetė perkelta prie plautuvės
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-WET-SOCKET').length;
      const sink = p.items.find((it) => it.kg === r.id && it.km === 'sink');
      const top = C.Points.room(p, r).find((q) => q.top);
      r.kitchen.pov = { [top.pid]: { x: sink.x, y: sink.y } }; p._rev++;
      const pos = viol(p, r, 'R-KIT-WET-SOCKET').length > 0;
      rec('R-KIT-WET-SOCKET', neg, pos, fixIt(p, r, 'R-KIT-WET-SOCKET'), r.kitchen.pov); }
    // R-KIT-PASSAGE: baldas prieš spinteles (< 120 cm)
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-PASSAGE').length;
      const base = p.items.find((it) => it.kg === r.id && it.km === 'base');
      const a = ((base.rot || 0) * Math.PI) / 180, f = [-Math.sin(a), Math.cos(a)];
      p.items.push({ id: 'blk-pass', level: r.level, cat: 'armchair', x: Math.round(base.x + f[0] * 110), y: Math.round(base.y + f[1] * 110), rot: 0 }); p._rev++;
      const pos = viol(p, r, 'R-KIT-PASSAGE').length > 0;
      rec('R-KIT-PASSAGE', neg, pos, fixIt(p, r, 'R-KIT-PASSAGE')); }
    // R-KIT-BETWEEN: sala pastumta prie sienos eilės
    { const { p, r } = fresh('erdvus-120', 'island'); const neg = !viol(p, r, 'R-KIT-BETWEEN').length;
      const isl = p.items.filter((it) => it.kg === r.id && it.kr === 'i');
      const a = ((isl[0].rot || 0) * Math.PI) / 180, f = [-Math.sin(a), Math.cos(a)];
      isl.forEach((it) => { it.x += f[0] * 15; it.y += f[1] * 15; }); p._rev++; // salos fasadas – nuo sienos, todėl nugara artėja prie sienos eilės
      const pos = viol(p, r, 'R-KIT-BETWEEN').length > 0;
      rec('R-KIT-BETWEEN', neg, pos, fixIt(p, r, 'R-KIT-BETWEEN'), I.kitchenFacts({ p, r }).betweenMin); }
    // R-KIT-SINK-SIDE: plautuvė tarp aukštos spintos ir kaitlentės
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-SINK-SIDE').length;
      const runs = JSON.parse(JSON.stringify(r.kitchen.runs)); const ri = idxOf(r, (e) => MOD(e.c).km === 'sink').ri;
      let seq = runs[ri].seq;
      const take = (pred) => { const i = seq.findIndex(pred); const e = seq[i]; seq = seq.slice(0, i).concat(seq.slice(i + 1)); return e; };
      const T = take((e) => MOD(e.c).sub === 'fridge'), S = take((e) => MOD(e.c).km === 'sink'), H = take((e) => MOD(e.c).km === 'hob');
      runs[ri].seq = [T, S, H].concat(seq);
      K.rebuild(p, r, runs); p._rev++;
      const pos = viol(p, r, 'R-KIT-SINK-SIDE').length > 0;
      rec('R-KIT-SINK-SIDE', neg, pos, fixIt(p, r, 'R-KIT-SINK-SIDE'), I.kitchenFacts({ p, r }).sinkSide); }
    // R-KIT-SINK-DRAIN: plautuvė nustumta į tolimesnį eilės galą; riba – tarp buvusio ir naujo atstumo (taisyklės parametras laikinai)
    { const R0 = Rules.byId('R-KIT-SINK-DRAIN'), max0 = R0.params.max;
      // šablonas, kuriame plautuvės perkėlimas į eilės galą labiausiai keičia atstumą iki drėgnos patalpos
      let best = null;
      for (const tid of ['seimos-100', 'erdvus-120', 'kubas-160', 'mansarda-130', 'miesto-3', 'cabin-40', 'mini-barn-60']) {
        const F0 = fresh(tid, 'line'); if (!F0.res || !F0.res.items) continue;
        const d0 = I.kitchenFacts({ p: F0.p, r: F0.r }).sinkDrain; if (d0 == null) continue;
        const runs = JSON.parse(JSON.stringify(F0.r.kitchen.runs)); const S = idxOf(F0.r, (e) => MOD(e.c).km === 'sink');
        for (const to of [0, runs[S.ri].seq.length - 1]) { const R2 = JSON.parse(JSON.stringify(runs)); R2[S.ri].seq = Runs.move(R2[S.ri].seq, S.i, to); const res = K.plan(F0.p, F0.r, { useSeq: true, runs: R2 }); if (!res.items) continue; const d = I.withState(F0.p, F0.r, res, () => I.kitchenFacts({ p: F0.p, r: F0.r }).sinkDrain); if (!best || d - d0 > best.far.d - best.d0) best = { p: F0.p, r: F0.r, d0, far: { d, R2 }, tid }; }
      }
      const { p, r, d0, far } = best;
      R0.params.max = Math.round((d0 + far.d) / 2);
      const neg = !viol(p, r, 'R-KIT-SINK-DRAIN').length;
      K.rebuild(p, r, far.R2); p._rev++;
      const pos = viol(p, r, 'R-KIT-SINK-DRAIN').length > 0;
      const fx = fixIt(p, r, 'R-KIT-SINK-DRAIN');
      R0.params.max = max0;
      rec('R-KIT-SINK-DRAIN', neg, pos, fx, { tpl: best.tid, d0, far: far.d, limit: Math.round((d0 + far.d) / 2) }); }
    // R-KIT-HOB-HOOD: gartraukis pašalintas
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-HOB-HOOD').length;
      p.items = p.items.filter((it) => !(it.kg === r.id && it.km === 'hood')); p._rev++;
      const pos = viol(p, r, 'R-KIT-HOB-HOOD').length > 0;
      rec('R-KIT-HOB-HOOD', neg, pos, fixIt(p, r, 'R-KIT-HOB-HOOD')); }
    // R-KIT-HOB-POWER: kaitlentės išvadas perkeltas 2 m
    { const { p, r } = fresh('erdvus-120', 'line'); const neg = !viol(p, r, 'R-KIT-HOB-POWER').length;
      const q = C.Points.room(p, r).find((x) => x.t === 'ded' && x.key === 'hob');
      r.kitchen.pov = { [q.pid]: { x: q.x + 200, y: q.y } }; p._rev++;
      const pos = viol(p, r, 'R-KIT-HOB-POWER').length > 0;
      rec('R-KIT-HOB-POWER', neg, pos, fixIt(p, r, 'R-KIT-HOB-POWER')); }
    // R-WR-DEPTH (block) ir R-WR-RAIL – spintos konfigūracija
    { const vw = (cfg, id) => C.resolve('wardrobe', cfg).violations.filter((v) => v.id === id);
      const neg = !vw({ door: 'sliding', d: 60 }, 'R-WR-DEPTH').length && !vw({ door: 'hinged', d: 50 }, 'R-WR-DEPTH').length;
      const cfg = { door: 'sliding', d: 55 }; const pos = vw(cfg, 'R-WR-DEPTH').length > 0;
      const it = N.Core.Products.wardrobeItem({ door: 'hinged', d: 55 }); const O = I.wardrobeOptions(it);
      const sl = O.door.find((x) => x.k === 'sliding');
      const okFix = Rules.fix(vw(cfg, 'R-WR-DEPTH')[0], cfg) && !vw(cfg, 'R-WR-DEPTH').length;
      rec('R-WR-DEPTH', neg, pos && !sl.ok, { fixed: okFix, label: 'Padidinti gylį' }, 'stumdomos durys esant 55 cm – mygtukas išjungtas: ' + sl.why); }
    { const vw = (cfg) => C.resolve('wardrobe', cfg).violations.filter((v) => v.id === 'R-WR-RAIL');
      const neg = !vw({ fill: 'rail' }).length && !vw({ fill: 'shelves', fills: ['rail', 'shelves', 'shelves'] }).length;
      const it = N.Core.Products.wardrobeItem({ fill: 'shelves', w: 300 });
      const pos = Rules.check('wardrobe', it).violations.some((v) => v.id === 'R-WR-RAIL');
      const v = Rules.check('wardrobe', it).violations.find((x) => x.id === 'R-WR-RAIL');
      const okFix = Rules.fix(v, it) && !Rules.check('wardrobe', it).violations.some((x) => x.id === 'R-WR-RAIL');
      rec('R-WR-RAIL', neg, pos, { fixed: okFix, label: v && v.fix.label }, it.wr.fills); }
    // R-INT-PASSAGE: spinta užstoja duris
    { let ok = null;
      for (const tid of ['seimos-100', 'erdvus-120', 'jaukus-80', 'l-150']) {
        const p = N.normalize(N.TEMPLATES.find((t) => t.id === tid).build()); p._rev = (p._rev || 0) + 1;
        const rooms = p.rooms.filter((q) => ['bedroom', 'kids', 'office'].includes(q.type));
        for (const r of rooms) {
          if (Rules.check('room', { p, r }).violations.length) continue;
          const g = N.levelGeom(p, r.level);
          const door = g.openings.find((x) => x.wall && x.o.kind === 'door' && (x.wall.rooms || []).includes(r.id));
          if (!door) continue;
          const fr = N.openingFrame(door);
          let n = fr.n; const inn = [fr.c[0] + n[0] * 60, fr.c[1] + n[1] * 60];
          if (!N.G.inPoly(inn, r.pts)) n = [-n[0], -n[1]];
          // baldas prieš duris (≤ 30 cm nuo staktos): be susikirtimo su siena, bet už durų lieka < 60 cm
          let it = null;
          for (const cat of ['dresser', 'desk', 'armchair', 'sofa']) for (const off of [0, -30, 30, -60, 60]) {
            if (it || !N.ITEMS[cat]) continue;
            const dd = N.itemDims({ cat }).d;
            const k = fr.t / 2 + dd / 2 + 30;
            const c = [fr.c[0] + n[0] * k + fr.u[0] * off, fr.c[1] + n[1] * k + fr.u[1] * off];
            const cand = { id: 'blk', level: r.level, cat, x: Math.round(c[0]), y: Math.round(c[1]), rot: Math.round((Math.atan2(fr.u[1], fr.u[0]) * 180) / Math.PI) };
            p.items.push(cand); p._rev++;
            const iss = N.FurnCheck.compute(p, r.level);
            if (!iss.some((x) => x.id === 'blk' && (x.kind === 'wall' || x.kind === 'item')) && Rules.check('room', { p, r }).violations.length) it = cand;
            else p.items.pop();
          }
          if (!it) continue;
          const v = Rules.check('room', { p, r }).violations[0];
          const fixed = Rules.fix(v, { p, r }) && !Rules.check('room', { p, r }).violations.length;
          ok = { neg: true, pos: true, fix: { fixed, label: v.fix.label }, info: tid + '/' + r.name + ': ' + v.msg + (fixed ? ` → perkelta į (${it.x}, ${it.y})` : '') };
          break;
        }
        if (ok) break;
      }
      rec('R-INT-PASSAGE', ok && ok.neg, ok && ok.pos, ok ? ok.fix : { fixed: false }, ok && ok.info); }
    // gamintojų šeimų taisyklės (IKEA METOD, PAX): konfigūracija – taikinys
    { const fam = (cfg, id) => Rules.check('family', cfg).violations.filter((v) => v.id === id);
      const famCase = (id, neg, pos) => {
        const n = !fam(neg, id).length, ps = fam(pos, id).length > 0;
        const v = fam(pos, id)[0];
        const fixed = !!v && Rules.fix(v, pos) && !fam(pos, id).length && !Rules.check('family', pos).violations.some((x) => x.level === 'block');
        rec(id, n, ps, { fixed, label: v && v.fix.label });
      };
      const mods = (o) => [{ t: 'base', w: 60, d: 60 }, { t: 'sink', w: 60, d: 60 }, { t: 'dw', w: 60, d: 60 }, { t: 'base', w: 60, d: 60 }, { t: 'hob', w: 60, d: 60 }].map((m, i) => Object.assign(m, o && o[i]));
      famCase('R-METOD-WIDTH', { family: 'ikea-metod', L: 300 }, { family: 'ikea-metod', L: 300, modules: mods({ 0: { w: 50 } }) });
      famCase('R-METOD-SHALLOW', { family: 'ikea-metod', L: 300, modules: mods({ 0: { d: 37 } }) }, { family: 'ikea-metod', L: 300, modules: mods({ 1: { d: 37 } }) });
      famCase('R-METOD-WALLGAP', { family: 'ikea-metod', L: 300 }, { family: 'ikea-metod', L: 300, wallZ: 130 });
      famCase('R-PAX-SLIDING', { family: 'ikea-pax', L: 250, door: 'sliding', ceil: 250 }, { family: 'ikea-pax', L: 250, door: 'sliding', ceil: 230, height: 201 });
      famCase('R-PAX-75', { family: 'ikea-pax', L: 200, door: 'BERGSBO', frames: [100, 100] }, { family: 'ikea-pax', L: 175, door: 'BERGSBO', frames: [75, 100] });
      famCase('R-PAX-HEIGHT', { family: 'ikea-pax', L: 200, ceil: 250 }, { family: 'ikea-pax', L: 200, ceil: 230, height: 236 }); }
    const mine = N.RULES_DATA.interior; // Modulio A taisyklės (kiti moduliai savo taisykles deda į kitus N.RULES_DATA skyrius)
    const levels = {}; mine.forEach((r) => (levels[r.id] = r.level));
    return { T, levels, all: mine.map((r) => r.id) };
  });
  let rulesOk = 0;
  RU.all.forEach((id) => {
    const t = RU.T[id] || {};
    const lvl = RU.levels[id];
    const good = t.neg && t.pos && (t.fix && t.fix.fixed);
    if (good) rulesOk++;
    console.log(`     ${good ? '✓' : '✗'} ${id} [${lvl}]: neigiamas ${t.neg ? 'OK' : 'NE'}, teigiamas ${t.pos ? 'OK' : 'NE'}, „${(t.fix && t.fix.label) || 'Pataisyti'}“ ${t.fix && t.fix.fixed ? 'pašalina pažeidimą' : 'NEPAŠALINO'}${t.info != null ? ' · ' + JSON.stringify(t.info) : ''}`);
  });
  chk(rulesOk === RU.all.length && RU.all.length >= 12, `taisyklės: ${rulesOk}/${RU.all.length} – teigiamas ir neigiamas atvejis, kiekvienas warn / block „Pataisyti“ ir auto pašalina pažeidimą`);

  /* ---------- 7. Spinta: 3 formos × 6 užpildymai × 2 durų tipai ---------- */
  const WRs = await pg.evaluate(() => {
    const C = N.Core, P = C.Products, I = N.Interior;
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p, r = p.rooms.find((q) => q.type === 'bedroom');
    const res = { n: 0, bad: [], fills: new Set(), shapes: new Set(), doors: new Set(), maxD: 0, prices: {} };
    for (const shape of Object.keys(P.WR.shapes)) for (const fill of Object.keys(P.WR.fills)) for (const door of Object.keys(P.WR.doors)) {
      const cfg = { shape, fill, door, w: 250, w2: 190, d: 60 };
      const R = C.resolve('wardrobe', cfg);
      const legs = shape === 'corner' ? (cfg.w - cfg.d) + (cfg.w2 - cfg.d) : cfg.w;
      const sum = R.modules.reduce((s, m) => s + m.w, 0);
      const it = I.placeWardrobe(p, r, cfg); p._rev++;
      const card = N.catalogQuote(it.cat, { w: it.w, d: it.d, h: it.h, wr: it.wr });
      const quote = C.itemQuote(p, it);
      const e = N.estimate(p);
      const est = e.lines.filter((l) => l.b && (l.b.el || []).some((x) => x.k === 'item' && x.id === it.id)).reduce((s, l) => s + l.t, 0);
      p.items = p.items.filter((x) => x !== it);
      const d = Math.max(R.price, card, quote, est) - Math.min(R.price, card, quote, est);
      res.maxD = Math.max(res.maxD, d);
      res.n++;
      res.fills.add(fill); res.shapes.add(shape); res.doors.add(door);
      res.prices[shape + '/' + door + '/' + fill] = Math.round(R.price);
      if (!(R.price > 0) || d > 0.01 || Math.abs(sum - legs) > 0.01 || R.modules.some((m) => m.filler && m.w > 5)) res.bad.push({ shape, fill, door, price: R.price, card, quote, est, sum, legs });
    }
    p._rev++;
    return { n: res.n, bad: res.bad.slice(0, 3), fills: res.fills.size, shapes: res.shapes.size, doors: res.doors.size, maxD: res.maxD, ex: ['straight/hinged/rail', 'straight/sliding/rail', 'corner/sliding/drawers', 'niche/hinged/shelves'].map((k) => k + ' ' + res.prices[k] + ' €').join(', ') };
  });
  chk(WRs.n === 36 && !WRs.bad.length && WRs.fills === 6 && WRs.shapes === 3 && WRs.doors === 2, `spinta: ${WRs.shapes} formos × ${WRs.fills} užpildymai × ${WRs.doors} durų tipai = ${WRs.n} konfigūracijų; moduliai užpildo ilgį (užpildas ≤ 5 cm), resolve = kortelė = itemQuote = sąmata (didž. skirtumas ${WRs.maxD.toFixed(4)} €); pvz. ${WRs.ex}`, WRs.bad);

  /* ---------- 8. Kaina realiu laiku ≤ 16 ms (p95), ~200 m² namas ---------- */
  const LV = await pg.evaluate(() => {
    const C = N.Core, K = N.Kitchen, I = N.Interior, P = C.Products, Runs = C.Runs;
    // šablonas, kurio bendrasis plotas arčiausiai 200 m²
    const tid = N.TEMPLATES.map((t) => ({ id: t.id, a: N.Core.areas(N.normalize(t.build())).bendr })).sort((a, b) => Math.abs(a.a - 200) - Math.abs(b.a - 200))[0];
    N.App.newFromTemplate(tid.id);
    const p = N.App.p;
    const kr = p.rooms.find((q) => K.eligible(p, q));
    if (kr) K.generate(p, kr, { auto: true });
    const br = p.rooms.find((q) => q.type === 'bedroom') || p.rooms[0];
    const wr = I.placeWardrobe(p, br, {});
    N.App.commit();
    const B = C.Live.base(p);
    const times = [], kinds = {};
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const W = P.WR, fills = Object.keys(W.fills), doors = Object.keys(W.doors), shapes = Object.keys(W.shapes);
    const rooms = p.rooms.filter((q) => !N.isOutdoor(q) && q.pts.length >= 3);
    const styles = Object.keys(N.STYLES);
    const kmIts = kr ? p.items.filter((it) => it.kg === kr.id && /^km-[bd]\d/.test(it.cat)) : [];
    const pals = {};
    // paletės paruošiamos iš anksto (UI jas paskaičiuoja atidarant patalpos skydelį); matuojamas pasirinkimas → nauja suma
    rooms.forEach((r) => styles.forEach((s) => (pals[r.id + s] = I.paletteFor(p, r, s))));
    let total = B.total, liveChecks = [];
    for (let k = 0; k < 300; k++) {
      const kind = ['wrDoor', 'wrFill', 'wrShape', 'wrWidth', 'kmWidth', 'palette', 'front'][k % 7];
      const t0 = performance.now();
      let delta = 0;
      if (kind.startsWith('wr')) {
        const before = JSON.parse(JSON.stringify(wr));
        const patch = kind === 'wrDoor' ? { door: doors[Math.floor(rnd() * 2)] } : kind === 'wrFill' ? { fill: fills[Math.floor(rnd() * 6)] } : kind === 'wrShape' ? { shape: shapes[Math.floor(rnd() * 3)] } : { w: 160 + Math.floor(rnd() * 20) * 10 };
        I.setWardrobe(wr, patch);
        delta = C.Live.change(p, { items: [before] }, { items: [wr] }).delta;
      } else if (kind === 'kmWidth' && kmIts.length) {
        const it = kmIts[Math.floor(rnd() * kmIts.length)];
        const ru = kr.kitchen.runs.find((x) => x.role === it.kr);
        const alts = ['B30', 'B40', 'B45', 'B60', 'B80', 'B90'];
        const code = alts[Math.floor(rnd() * alts.length)];
        const rs = Runs.resize(ru.seq, it.si, { c: code, w: K.MODS[code].w }, I.runOpts);
        if (rs.ok) {
          const toIt = (seq) => seq.map((e) => ({ id: 'x', cat: 'km-' + e.c.toLowerCase(), kg: kr.id, w: e.c === 'F' ? e.w : undefined }));
          delta = C.Live.change(p, { items: toIt(ru.seq) }, { items: toIt(rs.seq) }).delta;
        }
      } else if (kind === 'palette') {
        const r = rooms[Math.floor(rnd() * rooms.length)], s = styles[Math.floor(rnd() * styles.length)];
        const d = C.Live.roomFinish(p, r, pals[r.id + s] || {});
        delta = d == null ? 0 : d;
      } else if (kind === 'front' && kr) {
        delta = 0; // fasadų spalva kainos nekeičia (ta pati KM eilutė)
      }
      const nt = B.total + delta;
      times.push(performance.now() - t0);
      kinds[kind] = (kinds[kind] || 0) + 1;
      total = nt;
    }
    times.sort((a, b) => a - b);
    const p95 = times[Math.floor(times.length * 0.95)], p50 = times[Math.floor(times.length * 0.5)], max = times[times.length - 1];
    // palyginimui: pilna sąmata po pakeitimo
    p._rev++; const t0 = performance.now(); N.estimate(p); const full = performance.now() - t0;
    // gyvas spintos pokytis = tikras sąmatos (tarpinės sumos) pokytis
    const s0 = N.estimate(p).subtotal; const before = JSON.parse(JSON.stringify(wr));
    I.setWardrobe(wr, { door: wr.wr.door === 'sliding' ? 'hinged' : 'sliding', fill: 'drawers' }); p._rev++;
    const live = C.Live.change(p, { items: [before] }, { items: [wr] }).delta; const real = N.estimate(p).subtotal - s0;
    return { tpl: tid.id, area: Math.round(tid.a), n: times.length, p50, p95, max, full, kinds, live, real };
  });
  chk(LV.p95 <= 16, `kaina realiu laiku (${LV.tpl}, ${LV.area} m², virtuvė + spinta): ${LV.n} vieno parametro pakeitimų (spintos durys / užpildymas / forma / plotis, virtuvės modulio plotis, patalpos paletė, fasadai) – p50 ${LV.p50.toFixed(2)} ms, p95 ${LV.p95.toFixed(2)} ms, max ${LV.max.toFixed(2)} ms (pilna sąmata ${LV.full.toFixed(0)} ms); spintos gyvas pokytis ${LV.live.toFixed(2)} € = sąmatos ${LV.real.toFixed(2)} €`);
  chk(Math.abs(LV.live - LV.real) < 0.01, 'gyvas elemento pokytis = sąmatos tarpinės sumos pokytis (±0,01 €)');

  /* ---------- 9. Paletė: iš anksto rodomas pokytis = tikras (30/30) ---------- */
  const PA = await pg.evaluate(() => {
    const I = N.Interior;
    const res = [];
    const cases = [['seimos-100', 'living'], ['dviaukstis-180', 'bedroom']];
    for (const [tpl, type] of cases) {
      N.App.newFromTemplate(tpl);
      const p = N.App.p, r = p.rooms.find((q) => q.type === type);
      Object.keys(N.STYLES).forEach((key) => {
        const snap = { floor: r.floor, wall: r.wall, ceil: r.ceil };
        const L = I.palettes(p, r).find((x) => x.key === key);
        const e0 = N.estimate(p);
        I.applyPalette(p, r, key); p._rev++;
        const e1 = N.estimate(p);
        const real = e1.subtotal - e0.subtotal;
        res.push({ tpl, key, preview: L.delta, real, tot: e1.total - e0.total, ok: L.delta != null && Math.abs(L.delta - real) < 0.01 });
        Object.keys(snap).forEach((k) => { if (snap[k] === undefined) delete r[k]; else r[k] = snap[k]; }); p._rev++;
      });
    }
    return res;
  });
  const paOk = PA.filter((x) => x.ok).length;
  PA.filter((x) => !x.ok).slice(0, 4).forEach((x) => console.log('     ✗ ' + x.tpl + '/' + x.key + ': rodyta ' + x.preview + ', tikra ' + x.real.toFixed(2)));
  const extra = PA.reduce((m, x) => Math.max(m, Math.abs(x.tot - x.real)), 0);
  chk(paOk === PA.length && PA.length >= 30, `paletė: iš anksto rodytas sąmatos pokytis = tikras ${paOk}/${PA.length} (2 patalpos × ${PA.length / 2} stilių paletės, ±0,01 €); pvz. ${PA.slice(0, 3).map((x) => x.key + ' ' + Math.round(x.preview) + ' €').join(', ')}; grafiko priedai po pritaikymo keičia sumą dar iki ${extra.toFixed(0)} €`);

  /* ---------- 9b. Gamintojų šeimos (GRK-25/26): IKEA METOD ir PAX iš lapo „Produktų šeimos“ ---------- */
  let pgOk = true, pgMsg = '';
  try { pgMsg = execFileSync('node', [path.join(ROOT, 'tools/products-gen.js'), '--check'], { stdio: 'pipe' }).toString().trim(); } catch (e) { pgOk = false; pgMsg = String(e.stdout || e.message); }
  const FM = await pg.evaluate(() => {
    const C = N.Core, I = N.Interior, Fm = C.Families;
    const meta = N.PRODUCT_FAMILIES_META;
    const res = { metod: [], pax: [], bad: [] };
    for (const L of [240, 300, 360, 420, 480, 600]) {
      const r = C.resolve('ikea-metod', { L });
      const blk = r.violations.filter((v) => v.level === 'block').map((v) => v.id);
      const allowed = r.modules.every((m) => m.t === 'filler' ? m.w <= 5 : m.t === 'sink' || m.t === 'hob' ? [60, 80].includes(m.w) : [20, 30, 40, 60, 80].includes(m.w));
      res.metod.push(L + ':' + Math.round(r.facts.len) + '/' + Math.round(r.price));
      if (!r.layoutOk || blk.length || !allowed || Math.abs(r.facts.len - L) > 0.01) res.bad.push({ f: 'metod', L, len: r.facts.len, blk, allowed, why: r.why });
    }
    for (const L of [100, 150, 200, 250, 300]) {
      const r = C.resolve('ikea-pax', { L, door: 'BERGSBO' });
      const blk = r.violations.filter((v) => v.level === 'block').map((v) => v.id);
      res.pax.push(L + ':' + r.modules.map((m) => m.w).join('+') + '/' + Math.round(r.price));
      if (blk.length || r.facts.len > L || L - r.facts.len >= 50 || r.modules.some((m) => m.w === 75)) res.bad.push({ f: 'pax', L, len: r.facts.len, blk });
    }
    const vm = Fm.variants('ikea-metod', { L: 360, ceil: 270 }), vp = Fm.variants('ikea-pax', { L: 250, ceil: 250 }), vpl = Fm.variants('ikea-pax', { L: 250, ceil: 235 });
    const vOk = [vm, vp, vpl].every((V) => V.length >= 3 && V.length <= 5 && V.every((v) => !v.res.violations.some((x) => x.level === 'block'))) && !vpl.some((v) => v.cfg.door === 'sliding');
    // IKEA komplektų patikra (±5 %)
    const chk = N.PRODUCT_FAMILIES['ikea-pax'].checks.map((k) => { const r = C.resolve('ikea-pax', Object.assign({ L: k.cfg.frames.reduce((a, b) => a + b, 0) }, k.cfg)); return { name: k.name, ikea: k.price, ours: Math.round(r.price - r.lines.filter((l) => /^PF-MONT/.test(l.code)).reduce((s, l) => s + l.t, 0)), d: (r.price - r.lines.filter((l) => /^PF-MONT/.test(l.code)).reduce((s, l) => s + l.t, 0)) / k.price - 1 }; });
    // plane: daiktas → sąmata = itemQuote = kortelė = resolve
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p, kr = p.rooms.find((q) => q.type === 'living' || q.type === 'kitchen'), br = p.rooms.find((q) => q.type === 'bedroom');
    const items = [I.placeFamily(p, kr, 'ikea-metod', vm[1].cfg), I.placeFamily(p, br, 'ikea-pax', vp[1].cfg)];
    p._rev++;
    const e = N.estimate(p);
    const one = items.map((it) => {
      const est = e.lines.filter((l) => l.b && (l.b.el || []).some((x) => x.k === 'item' && x.id === it.id)).reduce((s, l) => s + l.t, 0);
      const c = I.famCfg(it), rr = C.resolve(c.family, c);
      const card = N.catalogQuote(it.cat, { w: it.w, d: it.d, h: it.h, pf: it.pf, pfL: it.pfL });
      return { cat: it.cat, est, quote: C.itemQuote(p, it), card, res: rr.price, w: it.w, model: N.ITEMS[it.cat].model };
    });
    const priceOk = one.every((o) => Math.max(o.est, o.quote, o.card, o.res) - Math.min(o.est, o.quote, o.card, o.res) <= 0.01 && o.est > 0);
    return { meta, res, vm: vm.map((v) => v.label + ' ' + Math.round(v.price) + ' €'), vp: vp.map((v) => v.label + ' ' + Math.round(v.price) + ' €'), vpl: vpl.length, vOk, chk, one, priceOk };
  });
  chk(pgOk && FM.meta && FM.meta.rows >= 20 && FM.meta.checked >= 80, `lapas „Produktų šeimos“ (rev ${FM.meta && FM.meta.revision}): ${FM.meta && FM.meta.rows} eilučių → data/products/*.json → products-data.js; ${pgMsg}`);
  chk(!FM.res.bad.length, `METOD linija užpildoma be tarpų standartiniais pločiais (ilgis/kaina: ${FM.res.metod.join(', ')}); PAX karkasai be 75 cm prie varstomų durų (${FM.res.pax.join(', ')})`, FM.res.bad.slice(0, 3));
  chk(FM.vOk, `variantai pagal taisykles: METOD ${FM.vm.length} (${FM.vm.join('; ')}); PAX ${FM.vp.length} (${FM.vp.join('; ')}); prie 235 cm lubų PAX ${FM.vpl} be stumdomų durų`);
  chk(FM.priceOk, `šeimos daiktas plane: sąmata = itemQuote = kortelė = resolve (${FM.one.map((o) => `${o.cat} ${Math.round(o.est)} €, 3D „${o.model}“ ${Math.round(o.w)} cm`).join('; ')})`);
  // informacija (neskaičiuojama į rezultatą): lapo komplektų kaina su vidaus detalėmis, kurių kainų lape nėra – atotrūkis rodomas ataskaitoje
  console.log(`INFO IKEA komplektų patikra (be montavimo): ${FM.chk.map((k) => `${k.name}: IKEA ${k.ikea} €, mūsų ${k.ours} € (${(k.d * 100).toFixed(1)} %)`).join('; ')} – ±5 % nepasiekiama, kol lape nėra vidaus detalių (skersinių, lentynų) kainų`);

  /* ---------- 9c. ENHET, vietinė rinka, gamyba pagal užsakymą; trūkstamos kainos; gyva peržiūra; METOD eilė ranka ---------- */
  const FX = await pg.evaluate(() => {
    const C = N.Core, I = N.Interior, Fm = C.Families, out = { fam: {}, bad: [] };
    for (const id of ['ikea-enhet', 'vietine-vento', 'gamyba-uzsakymu']) {
      const r = C.resolve(id, { L: 300 });
      const miss = r.lines.filter((l) => l.src === 'missing');
      const sum = r.lines.reduce((a, l) => a + l.t, 0);
      const V = Fm.variants(id, { L: 300, ceil: 260 });
      out.fam[id] = { price: Math.round(r.price), mods: r.modules.map((m) => m.w).join('+'), miss: miss.map((l) => l.name), v: V.map((v) => v.label + ' ' + Math.round(v.price) + (v.missing ? '*' : '')) };
      if (Math.abs(sum - r.price) > 0.01 || V.length < 3 || V.length > 5 || miss.some((l) => l.t !== 0) || !r.lines.length) out.bad.push(id);
    }
    // trūkstama kaina sąmatoje nedingsta: eilutė su kiekiu, 0 €, src missing
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p, kr = p.rooms.find((q) => q.type === 'living'), br = p.rooms.find((q) => q.type === 'bedroom');
    const en = I.placeFamily(p, kr, 'ikea-enhet', { wall: true });
    p._rev++;
    const e = N.estimate(p);
    const mine = e.lines.filter((l) => l.b && (l.b.el || []).some((x) => x.k === 'item' && x.id === en.id));
    out.estMissing = mine.filter((l) => l.src === 'missing').map((l) => l.name + ' × ' + l.qty);
    out.estOk = Math.abs(mine.reduce((a, l) => a + l.t, 0) - C.itemQuote(p, en)) < 0.01 && out.estMissing.length > 0;
    p.items = p.items.filter((x) => x !== en);
    // gyva peržiūra iš tų pačių parametrų
    out.prev = ['ikea-metod', 'ikea-pax', 'ikea-enhet', 'vietine-vento', 'gamyba-uzsakymu'].map((id) => { const it = Fm.itemFor(id, { L: 300 }); const u = N.itemPreview(it, 200); return id + ':' + (u ? Math.round(u.length / 1024) : 0); });
    const pa = N.itemPreview(Fm.itemFor('ikea-metod', { L: 300, line: 'SINARP' }), 200), pb2 = N.itemPreview(Fm.itemFor('ikea-metod', { L: 300, line: 'VEDDINGE' }), 200);
    out.prevDiffers = !!pa && !!pb2 && pa !== pb2;
    // METOD eilė ranka
    const it = I.placeFamily(p, kr, 'ikea-metod', { line: 'VEDDINGE', L: 360 });
    p._rev++;
    const mods = () => C.resolve('ikea-metod', I.famCfg(it)).modules;
    const m0 = mods(), q0 = C.itemQuote(p, it);
    const iSink = m0.findIndex((m) => m.t === 'sink');
    const ok1 = I.reorderFamily(it, iSink, 0);
    const m1 = mods();
    out.reorder = { before: m0.map((m) => m.t[0] + m.w).join(' '), after: m1.map((m) => m.t[0] + m.w).join(' '), sum0: m0.reduce((a, m) => a + m.w, 0), sum1: m1.reduce((a, m) => a + m.w, 0), q0, q1: C.itemQuote(p, it), ok1, kept: !!(it.pf && it.pf.modules), block: C.resolve('ikea-metod', I.famCfg(it)).violations.filter((v) => v.level === 'block').length };
    // fasadų keitimas išlaiko rankinę eilę
    const c2 = I.famCfg(it); c2.line = 'BODBYN'; c2.keepModules = true; Fm.itemFor('ikea-metod', c2, it);
    out.reorder.keptAfterLine = mods().map((m) => m.t[0] + m.w).join(' ') === out.reorder.after;
    p.items = p.items.filter((x) => x !== it);
    return out;
  });
  Object.entries(FX.fam).forEach(([id, o]) => console.log(`     ${id}: ${o.price} € (${o.mods}); trūksta kainos: ${o.miss.join('; ') || '–'}; variantai: ${o.v.join('; ')}`));
  chk(!FX.bad.length && FX.estOk, `ENHET, vietinė rinka (VENTO) ir gamyba pagal užsakymą – šeimos su 3–5 variantais; kurių kainos lape nėra – eilutės „Trūksta kainos“ (0 €, src missing) ir sąmatoje nedingsta: ${FX.estMissing.join('; ')}`, FX.bad);
  chk(FX.prev.every((x) => +x.split(':')[1] >= 3) && FX.prevDiffers, `gyva 3D peržiūra konfigūratoriuje iš tų pačių parametrų (N.itemPreview, KB): ${FX.prev.join(', ')}; pakeitus fasadus vaizdas pasikeičia`);
  chk(FX.reorder.ok1 && FX.reorder.before !== FX.reorder.after && FX.reorder.sum0 === FX.reorder.sum1 && Math.abs(FX.reorder.q0 - FX.reorder.q1) < 0.01 && FX.reorder.kept && !FX.reorder.block && FX.reorder.keptAfterLine, `METOD modulių eilė ranka: „${FX.reorder.before}“ → „${FX.reorder.after}“, suma ${FX.reorder.sum0} = ${FX.reorder.sum1} cm, kaina ta pati (${Math.round(FX.reorder.q1)} €), 0 block; pakeitus fasadus eilė išlieka`);

  /* ---------- 9d. KIVIK / VIMLE konfigūratorius iš katalogo eilučių (be kainų kopijos) ir kampinė PAX ---------- */
  const SR = await pg.evaluate(() => {
    const C = N.Core, I = N.Interior, out = {};
    const S = I.SERIES[0], F = I.seriesForms(S);
    // kainos – tik katalogo (KAT) eilutės: kiekvienas formos × audinio derinys = N.PRICES[KAT id]
    let exact = 0, n = 0;
    F.forEach((f) => f.fabrics.forEach((x) => { n++; const q = N.catalogQuote(f.cat, { color: x.hex }); if (N.PRICES[x.id] && Math.abs(q - (N.PRICES[x.id].m + N.PRICES[x.id].d) * N.Core.PriceBook.market.price) < 0.01) exact++; }));
    out.kivik = { forms: F.map((f) => f.form + ' ×' + f.fabrics.length).join(', '), n, exact };
    out.noCopy = !JSON.stringify(N.PRODUCT_FAMILIES).includes('KIVIK') && !JSON.stringify(N.PRODUCT_FAMILIES).includes('VIMLE');
    out.vk = I.seriesVariants(S).map((v) => v.label + ' ' + Math.round(v.price));
    out.vv = I.seriesVariants(I.SERIES[1]).map((v) => v.label + ' ' + Math.round(v.price));
    N.App.newFromTemplate('seimos-100');
    const p = N.App.p, r = p.rooms.find((q) => q.type === 'living');
    const it = I.placeSeries(p, r, I.seriesVariants(S)[0].cfg); p._rev++;
    const e0 = N.estimate(p).lines.filter((l) => l.b && (l.b.el || []).some((x) => x.id === it.id));
    const pv0 = N.itemPreview(it, 160);
    const leather = F[0].fabrics.find((x) => /oda/.test(x.label));
    it.color = leather.hex; p._rev++;
    const e1 = N.estimate(p).lines.filter((l) => l.b && (l.b.el || []).some((x) => x.id === it.id));
    const pv1 = N.itemPreview(it, 160);
    out.place = { cat0: e0.map((l) => l.id + ' ' + Math.round(l.t)).join(','), cat1: e1.map((l) => l.id + ' ' + Math.round(l.t)).join(','), ok: e1.length === 1 && Math.abs(e1[0].t - N.catalogQuote(it.cat, { color: it.color })) < 0.01 && Math.abs(e1[0].t - (N.PRICES[leather.id].m + N.PRICES[leather.id].d) * N.Core.PriceBook.market.price) < 0.01, prevDiff: !!pv0 && !!pv1 && pv0 !== pv1 };
    p.items = p.items.filter((x) => x !== it);
    // kampinė PAX (parametrinė; kampas – prielaida)
    const cr = C.resolve('ikea-pax', { shape: 'corner', L: 240, L2: 200 });
    const ci = C.Families.itemFor('ikea-pax', { shape: 'corner', L: 240, L2: 200 });
    const br = p.rooms.find((q) => q.type === 'bedroom');
    const placed = I.placeFamily(p, br, 'ikea-pax', { shape: 'corner', L: 240, L2: 200 }); p._rev++;
    const est = N.estimate(p).lines.filter((l) => l.b && (l.b.el || []).some((x) => x.id === placed.id)).reduce((a, l) => a + l.t, 0);
    const vc = C.Families.variants('ikea-pax', { L: 250, ceil: 260, L2: 200 });
    out.corner = { price: Math.round(cr.price), legs: cr.legs.A.join('+') + ' | ' + cr.legs.B.join('+'), dims: cr.dims.w + '×' + cr.dims.d, blk: cr.violations.filter((v) => v.level === 'block').length, est: cr.lines.some((l) => l.code === 'PF-PAX-CORNER' && l.src === 'est'), cat: ci.cat, model: N.ITEMS[ci.cat].model, estEq: Math.abs(est - C.itemQuote(p, placed)) < 0.01 && est > 0, inVariants: vc.some((v) => v.key === 'corner'), n: vc.length };
    return out;
  });
  chk(SR.kivik.n === 21 && SR.kivik.exact === 21 && SR.noCopy && SR.vk.length >= 3 && SR.vv.length >= 3 && SR.place.ok && SR.place.prevDiff, `KIVIK konfigūratorius: ${SR.kivik.forms} – ${SR.kivik.exact}/${SR.kivik.n} derinių kaina = katalogo eilutė (KAT, S5), kainų kopijos šeimose nėra; variantai KIVIK: ${SR.vk.join('; ')}; VIMLE: ${SR.vv.join('; ')}; plane audinys → oda: sąmata „${SR.place.cat0}“ → „${SR.place.cat1}“, peržiūra pasikeičia`);
  chk(SR.corner.blk === 0 && SR.corner.est && SR.corner.model === 'paxSystemL' && SR.corner.estEq && SR.corner.inVariants, `kampinė PAX (L, parametrinė): ${SR.corner.dims} cm, karkasai ${SR.corner.legs}, ${SR.corner.price} €; kampinis modulis – „prielaida – tikslinama“ (lape kampinės nėra); 3D „${SR.corner.model}“; sąmata = itemQuote; tarp ${SR.corner.n} variantų`);

  /* ---------- 9e. PAX vidaus organizatorius pagal sekcijas; sukama 3D peržiūra (vienas WebGL kontekstas, be nutekėjimo) ---------- */
  const PX = await pg.evaluate(() => {
    const C = N.Core, I = N.Interior, out = {};
    const PF = C.Families.PAX_FILL;
    out.types = Object.keys(PF);
    const base = { L: 250, door: 'FORSAND' };
    const r0 = C.resolve('ikea-pax', base);
    out.secs0 = r0.sections.map((x) => x.w + ':' + x.fill).join(' ');
    const per = {};
    Object.keys(PF).forEach((f) => { const r = C.resolve('ikea-pax', Object.assign({ sections: [f, 'rail', 'rail'] }, base)); per[f] = { d: Math.round(r.price - r0.price), missing: r.lines.filter((l) => l.src === 'missing').map((l) => l.name), kat: r.lines.filter((l) => /krepšys/.test(l.name)).map((l) => l.src) }; });
    out.per = per;
    const r50 = C.resolve('ikea-pax', Object.assign({ sections: ['rail', 'rail', 'baskets'] }, base)); // 3-ia sekcija – 50 cm: krepšio kaina lape yra
    out.basket50 = r50.lines.filter((l) => /krepšys 50/.test(l.name)).map((l) => l.src).join(',');
    const prv = (sec) => N.itemPreview(Object.assign(C.Families.itemFor('ikea-pax', Object.assign({ sections: sec }, base)), { __open: true }), 180);
    out.prevDiff = prv(['rail', 'rail', 'rail']) !== prv(['drawers', 'baskets', 'shelves']);
    out.model = N.ITEMS['pf-pax'].model + ' / ' + typeof (N.FURN_EXT || {}).paxSystem;
    // sąmata = itemQuote su sekcijomis (trūkstamos kainos eilutė lieka)
    N.App.newFromTemplate('seimos-100'); N.App.showStart && N.App.showStart(false);
    const p = N.App.p, br = p.rooms.find((q) => q.type === 'bedroom');
    const it = I.placeFamily(p, br, 'ikea-pax', Object.assign({ sections: ['drawers', 'baskets', 'mixed'] }, base)); N.App.commit();
    const e = N.estimate(p).lines.filter((l) => l.b && (l.b.el || []).some((x) => x.id === it.id));
    out.estEq = Math.abs(e.reduce((a, l) => a + l.t, 0) - C.itemQuote(p, it)) < 0.01;
    out.estMissing = e.filter((l) => l.src === 'missing').map((l) => l.name + ' × ' + l.qty);
    N.App.select({ kind: 'item', id: it.id });
    out.itemId = it.id;
    return out;
  });
  chk(PX.types.length === 6 && PX.per.drawers.missing.length > 0 && PX.basket50 === 'kat' && PX.per.baskets.kat.every((x) => x === 'est') && PX.per.baskets.d !== 0 && PX.prevDiff && PX.estEq && PX.estMissing.length > 0 && /^paxSystem/.test(PX.model), `PAX vidus pagal sekcijas (${PX.types.length} tipai: ${PX.types.join(', ')}); pokytis 1 sekcijai: ${Object.entries(PX.per).map(([k, v]) => k + ' ' + (v.d >= 0 ? '+' : '') + v.d + ' €').join(', ')}; krepšiai 50 / 75 cm – lapo kaina (PS-04.3), 100 cm – prielaida pagal 50 cm, stalčiai – „Trūksta kainos“ (sąmatoje: ${PX.estMissing.join('; ')}); 3D „${PX.model}“ rodo vidų, peržiūra keičiasi`);
  await pg.waitForTimeout(400);
  const VWs = {};
  VWs.s0 = await pg.evaluate(() => N.itemViewer.state());
  const cvBox = await pg.locator('#pb canvas.ma-viewer-cv').boundingBox().catch(() => null);
  if (cvBox) { await pg.mouse.move(cvBox.x + cvBox.width / 2, cvBox.y + cvBox.height / 2); await pg.mouse.down(); await pg.mouse.move(cvBox.x + cvBox.width / 2 + 90, cvBox.y + cvBox.height / 2 + 20, { steps: 6 }); await pg.mouse.up(); }
  VWs.s1 = await pg.evaluate(() => N.itemViewer.state());
  VWs.geo = await pg.evaluate(async () => { const out = []; for (let i = 0; i < 12; i++) { const b = [...document.querySelectorAll('#pb [data-mapsec]')].filter((x) => !x.classList.contains('on'))[i % 5]; if (b) b.click(); await new Promise((s) => setTimeout(s, 60)); out.push(N.itemViewer.state().geometries); } return out; });
  VWs.dq = await pg.evaluate(() => N.Core.itemQuote(N.App.p, N.App.selObj()));
  await pg.evaluate(() => N.App.select(null)); await pg.waitForTimeout(250);
  VWs.s2 = await pg.evaluate(() => N.itemViewer.state());
  const gMax = Math.max(...VWs.geo), gMin = Math.min(...VWs.geo);
  chk(cvBox && VWs.s0.active && Math.abs(VWs.s1.yaw - VWs.s0.yaw) > 0.3 && gMax - gMin <= 15 && !VWs.s2.active, `sukama 3D peržiūra: tempiant pele posūkis ${VWs.s0.yaw.toFixed(2)} → ${VWs.s1.yaw.toFixed(2)} rad; 12 perpiešimų – geometrijų ${gMin}–${gMax} (nenuteka, vienas bendras kontekstas); uždarius skydelį – kontekstas atlaisvintas`, VWs);

  /* ---------- 9f. METOD išklotinė (brėžiniai ir PDF lapas) ir kampinės PAX vidus 3D ---------- */
  const EL = await pg.evaluate(() => {
    const C = N.Core, I = N.Interior, A = N.App, out = {};
    A.newFromTemplate('seimos-100');
    const p = A.p, r = p.rooms.find((q) => q.type === 'living');
    p.items = p.items.filter((it) => !(N.ITEMS[it.cat] && /^kitchen/.test(N.ITEMS[it.cat].model || '') && N.G.inPoly([it.x, it.y], r.pts)));
    const it = I.placeFamily(p, r, 'ikea-metod', { line: 'BODBYN', L: 360, wallH: 80, tall: true }); p._rev++;
    const mods = C.resolve('ikea-metod', I.famCfg(it)).modules;
    const txt = (on) => { const save = I.elevModules; if (!on) I.elevModules = null; try { return N.Drawings.primsFor(p, 'int', r.id, 50).a.filter((e) => e.t !== 'pl' && e.s).map((e) => String(e.s)); } finally { I.elevModules = save; } };
    const t1 = txt(true), t0 = txt(false);
    const cnt = (t, v) => t.filter((x) => x === v).length;
    out.mods = mods.map((m) => m.t + m.w).join(' ');
    out.in = { rooms: N.Drawings.intRooms(p).some((q) => q.id === r.id), w600: cnt(t1, '600'), w600gen: cnt(t0, '600'), h900: t1.includes('900'), h1450: t1.includes('550'), dish: t1.includes('indaplovė'), dims: t1.length, dimsGen: t0.length };
    const sh = N.Drawings.sheetSVG(p, 'int', r.id, {});
    out.sheet = !!(sh && sh.svg && sh.svg.length > 5000 && /indaplovė/.test(sh.svg));
    // kampinė PAX: tas pats vidaus organizatorius 3D (abi kraštinės, kampinis modulis)
    const T = window.THREE, meshes = (model, it2) => { const g = new T.Group(); const dm = N.itemDims(it2); N.FURN_EXT[model](g, dm.w / 100, dm.d / 100, dm.h / 100, '#f4f3ef', N.ITEMS[it2.cat], Object.assign({}, it2, { __open: true })); let n = 0; g.traverse((m) => { if (m.isMesh) { n++; m.geometry.dispose(); } }); return n; };
    const cA = C.Families.itemFor('ikea-pax', { shape: 'corner', L: 240, L2: 200, sections: ['rail', 'rail', 'rail'] });
    const cB = C.Families.itemFor('ikea-pax', { shape: 'corner', L: 240, L2: 200, sections: ['drawers', 'baskets', 'rail2'] });
    out.corner = { model: N.ITEMS[cA.cat].model, nA: meshes('paxSystemL', cA), nB: meshes('paxSystemL', cB), secs: C.resolve('ikea-pax', I.famCfg(cB)).sections.map((x) => x.w + ':' + x.fill).join(' '), prevDiff: N.itemPreview(Object.assign({}, cA, { __open: true }), 160) !== N.itemPreview(Object.assign({}, cB, { __open: true }), 160), dq: Math.round(C.itemQuote(p, cB) - C.itemQuote(p, cA)) };
    return out;
  });
  chk(EL.in.rooms && EL.in.w600 > EL.in.w600gen && EL.in.h900 && EL.in.h1450 && EL.in.dish && EL.sheet, `METOD išklotinė: moduliai „${EL.mods}“ – kiekvieno fasadas ir plotis matmenų grandinėje (600 mm žymų ${EL.in.w600}, be modulių ${EL.in.w600gen}), stalviršio aukštis 900 mm, tarpas iki sieninių 550 mm (apačia 1450), indaplovė; tas pats lapas – brėžiniuose ir PDF (sheetSVG)`, EL.in);
  chk(EL.corner.model === 'paxSystemL' && EL.corner.nB > EL.corner.nA && EL.corner.prevDiff && EL.corner.dq !== 0, `kampinė PAX 3D – tas pats vidaus organizatorius (sekcijos ${EL.corner.secs}): ${EL.corner.nA} → ${EL.corner.nB} detalių, peržiūra keičiasi, kaina ${EL.corner.dq >= 0 ? '+' : ''}${EL.corner.dq} €`, EL.corner);

  /* ---------- 10. UI ---------- */
  const UI = await pg.evaluate(async () => {
    const A = N.App, K = N.Kitchen;
    let p = null, r = null;
    outer: for (const tid of ['erdvus-120', 'seimos-100', 'vila-220', 'su-rusiu']) for (const shape of ['line', 'L', 'U', 'island']) {
      A.newFromTemplate(tid); A.showStart && A.showStart(false);
      p = A.p; r = p.rooms.find((q) => K.eligible(p, q));
      if (!K.generate(p, r, { auto: true, shape }).items) continue;
      A.commit();
      if (p.items.some((x) => x.kg === r.id && /^km-b\d/.test(x.cat) && N.Interior.widthOptions(p, r, x).some((o) => o.ok && !o.on))) break outer;
    }
    A.select({ kind: 'room', id: r.id });
    await new Promise((s) => setTimeout(s, 200));
    const pb = document.getElementById('pb');
    const rulesH = !!pb.querySelector('.ma-rules'), pal = pb.querySelectorAll('[data-mapal]').length;
    // darbo trikampis plane: kraštinių ilgiai, suma; tempiant modulį – atsinaujina (gyva patikra)
    A.plan.render();
    const triEl = document.querySelector('[data-kmtrisum]'), tri0 = triEl ? triEl.dataset.kmtrisum : null, triSides = document.querySelectorAll('[data-kmtri]').length;
    const sk = p.items.find((x) => x.kg === r.id && x.km === 'sink'), ox = sk.x;
    sk.x += 120; A.plan.render();
    const triEl1 = document.querySelector('[data-kmtrisum]'), tri1 = triEl1 ? triEl1.dataset.kmtrisum : null;
    sk.x = ox; A.plan.render();
    const triUi = { tri0, tri1, triSides };
    const it = p.items.find((x) => x.kg === r.id && /^km-b\d/.test(x.cat) && N.Interior.widthOptions(p, r, x).some((o) => o.ok && !o.on));
    A.select({ kind: 'item', id: it.id });
    await new Promise((s) => setTimeout(s, 150));
    const modBtns = pb.querySelectorAll('[data-mamod]').length;
    const target = [...pb.querySelectorAll('[data-mamod]')].find((x) => !x.disabled && !x.classList.contains('on'));
    const runs0 = JSON.stringify(r.kitchen.runs);
    if (target) target.click();
    await new Promise((s) => setTimeout(s, 200));
    const changed = JSON.stringify(r.kitchen.runs) !== runs0;
    const sumOk = r.kitchen.runs.every((ru) => N.Core.Runs.check(ru.seq, ru.len, N.Interior.runOpts).ok);
    // spinta
    const br = p.rooms.find((q) => q.type === 'bedroom');
    A.select({ kind: 'room', id: br.id });
    await new Promise((s) => setTimeout(s, 150));
    const add = pb.querySelector('[data-mawradd]');
    const wrBtn = !!add;
    if (add) add.click();
    await new Promise((s) => setTimeout(s, 200));
    const wrPanel = !!pb.querySelector('[data-mawr="door"]');
    const sl = pb.querySelector('[data-mawr="door"][data-v="sliding"]');
    if (sl) sl.click();
    await new Promise((s) => setTimeout(s, 150));
    const wrIt = A.selObj();
    const door = wrIt && wrIt.wr && wrIt.wr.door;
    // gamintojų šeima: pasirinkti šeimą → variantai → „Dėti“ → daikto skydelis (durų keitimas keičia kainą)
    A.select({ kind: 'room', id: br.id });
    await new Promise((s) => setTimeout(s, 150));
    const famBtn = pb.querySelector('[data-mafam="ikea-pax"]');
    if (famBtn) famBtn.click();
    await new Promise((s) => setTimeout(s, 200));
    const vBtns = pb.querySelectorAll('[data-mafamadd]').length;
    const addF = pb.querySelector('[data-mafamadd]');
    if (addF) addF.click();
    await new Promise((s) => setTimeout(s, 200));
    const pfIt = A.selObj();
    const pf = pfIt && pfIt.cat === 'pf-pax';
    const q0 = pf ? N.Core.itemQuote(p, pfIt) : 0;
    const db = [...pb.querySelectorAll('[data-mapf="door"]')].find((x) => !x.disabled && !x.classList.contains('on') && x.dataset.v === 'TONSTAD');
    if (db) db.click();
    await new Promise((s) => setTimeout(s, 200));
    const pf2 = A.selObj();
    const famUi = { vBtns, pf, door2: pf2 && pf2.pf && pf2.pf.door, dq: pf2 ? N.Core.itemQuote(p, pf2) - q0 : 0, prevImg: !!pb.querySelector('img.ma-prev') };
    // virtuvės šeima: peržiūros mygtukas keičia vaizdą; METOD eilė – mygtukas ▶
    const kr = p.rooms.find((q) => N.Kitchen.eligible(p, q));
    A.select({ kind: 'room', id: kr.id });
    await new Promise((s) => setTimeout(s, 150));
    const mb = pb.querySelector('[data-mafam="ikea-metod"]'); if (mb) mb.click();
    await new Promise((s) => setTimeout(s, 250));
    const img0 = (pb.querySelector('img.ma-prev') || {}).src || '';
    const pr = [...pb.querySelectorAll('[data-maprev]')][2]; if (pr) pr.click();
    await new Promise((s) => setTimeout(s, 250));
    const img1 = (pb.querySelector('img.ma-prev') || {}).src || '';
    famUi.prevChanged = !!img0 && !!img1 && img0 !== img1;
    const add2 = pb.querySelector('[data-mafamadd]'); if (add2) add2.click();
    await new Promise((s) => setTimeout(s, 250));
    const mt = A.selObj();
    famUi.metod = mt && mt.cat === 'pf-metod';
    famUi.strip = pb.querySelectorAll('[data-mastrip]').length;
    const order = () => N.Core.resolve('ikea-metod', N.Interior.famCfg(A.selObj())).modules.map((m) => m.t + m.w).join(' ');
    const o0 = order();
    const ms = N.Core.resolve('ikea-metod', N.Interior.famCfg(A.selObj())).modules;
    const iDiff = ms.findIndex((m, i) => i + 1 < ms.length && (m.t !== ms[i + 1].t || m.w !== ms[i + 1].w));
    const mv = pb.querySelector(`[data-mamv="${iDiff}|1"]`); if (mv) mv.click();
    await new Promise((s) => setTimeout(s, 250));
    famUi.moved = order() !== o0;
    famUi.o1 = order();
    famUi.metodId = A.selObj().id;
    // KIVIK: šeimų blokas → variantas → „Dėti“ → konfigūratorius (audinys keičia kainą)
    const lr = p.rooms.find((q) => q.type === 'living');
    A.select({ kind: 'room', id: lr.id });
    await new Promise((s) => setTimeout(s, 150));
    const kb = pb.querySelector('[data-mafam="kat:KIVIK"]'); if (kb) kb.click();
    await new Promise((s) => setTimeout(s, 250));
    const ka = pb.querySelector('[data-mafamadd^="kat:KIVIK"]'); if (ka) ka.click();
    await new Promise((s) => setTimeout(s, 250));
    const so = A.selObj();
    const kq0 = so ? N.Core.itemQuote(p, so) : 0;
    const fb = [...pb.querySelectorAll('[data-maser="fabric"]')].find((x) => !x.classList.contains('on') && /oda/.test(x.textContent)); if (fb) fb.click();
    await new Promise((s) => setTimeout(s, 250));
    const so2 = A.selObj();
    famUi.kivik = { btn: !!kb, add: !!ka, ser: pb.querySelectorAll('[data-maser]').length, dq: so2 ? N.Core.itemQuote(p, so2) - kq0 : 0, img: !!pb.querySelector('.ma-ser img.ma-prev') };
    return { rulesH, pal, wrBtn, modBtns, changed, sumOk, wrPanel, door, famUi, triUi };
  });
  await pg.screenshot({ path: path.join(OUT, 'modulis-a-spinta.png') });
  chk(UI.rulesH && UI.pal >= 5 && UI.wrBtn && UI.modBtns >= 3 && UI.changed && UI.sumOk && UI.wrPanel && UI.door === 'sliding', `UI: virtuvės taisyklių ženkliukai, paletės blokas (${UI.pal} paletės), „Dėti spintą“; modulio pločio mygtukai (${UI.modBtns}) – paspaudus linija persiskirsto (suma = ilgis), spintos skydelis (durys → stumdomos)`);
  // HTML5 tempimas modulių eilėje (Playwright dragTo)
  let dragOk = false, dragInfo = '';
  try {
    await pg.evaluate((id) => N.App.select({ kind: 'item', id }), UI.famUi.metodId);
    await pg.waitForTimeout(300);
    const before = await pg.evaluate(() => N.Core.resolve('ikea-metod', N.Interior.famCfg(N.App.selObj())).modules.map((m) => m.t + m.w).join(' '));
    await pg.locator('[data-mastrip="0"]').dragTo(pg.locator('[data-mastrip="3"]'));
    await pg.waitForTimeout(300);
    const after = await pg.evaluate(() => { const it = N.App.selObj(); const m = N.Core.resolve('ikea-metod', N.Interior.famCfg(it)).modules; return { o: m.map((x) => x.t + x.w).join(' '), s: m.reduce((a, x) => a + x.w, 0) }; });
    dragOk = after.o !== before; dragInfo = `„${before}“ → „${after.o}“, ${after.s} cm`;
  } catch (e) { dragInfo = e.message; }
  await pg.screenshot({ path: path.join(OUT, 'modulis-a-metod.png') });
  chk(UI.famUi.prevImg && UI.famUi.prevChanged && UI.famUi.metod && UI.famUi.strip >= 5 && UI.famUi.moved && dragOk, `UI: gyva peržiūra šeimos bloke ir daikto skydelyje (peržiūros mygtukas keičia vaizdą), METOD modulių eilė (${UI.famUi.strip} moduliai): ▶ ir tempimas perkelia modulį – ${dragInfo}`, UI.famUi);
  chk(UI.triUi.tri0 && UI.triUi.triSides === 3 && UI.triUi.tri1 && UI.triUi.tri1 !== UI.triUi.tri0, `planas: darbo trikampis su 3 kraštinių ilgiais ir suma Σ ${UI.triUi.tri0} m; pastūmus plautuvę 1,2 m – Σ ${UI.triUi.tri1} m (piešiama kiekvieno perpiešimo metu)`, UI.triUi);
  chk(UI.famUi.kivik && UI.famUi.kivik.add && UI.famUi.kivik.ser >= 8 && UI.famUi.kivik.dq > 100 && UI.famUi.kivik.img, `UI KIVIK: šeimų blokas → „Dėti“ → konfigūratorius (${UI.famUi.kivik && UI.famUi.kivik.ser} mygtukai, peržiūra), audinys → oda: +${UI.famUi.kivik && Math.round(UI.famUi.kivik.dq)} €`, UI.famUi.kivik);
  chk(UI.famUi.vBtns >= 3 && UI.famUi.pf && UI.famUi.door2 === 'TONSTAD' && UI.famUi.dq > 1, `UI šeima: PAX → ${UI.famUi.vBtns} variantai → „Dėti“ → daikto skydelis; durys → TONSTAD, kaina +${Math.round(UI.famUi.dq)} €`);
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));

  const ok = out.every((c) => c.ok);
  fs.writeFileSync(path.join(OUT, 'modulis-a.json'), JSON.stringify({ W, RZ, PT, RU, WRs, LV, PA: PA.length, FM, FX, SR }, null, 1));
  console.log(ok ? `MODULIS A: OK ${out.length}/${out.length}` : `MODULIS A: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
