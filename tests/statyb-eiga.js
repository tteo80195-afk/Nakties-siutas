/* STATYB 8 ratas: statybos eiga 3D (app/js/statyb-eiga.js). Tikrinama: planas = tas pats grafikas kaip darbų žiniaraštis (N.Schedule.simulate),
   kaina iki šiol auga nuo 0 iki sąmatos sumos, savaitės medžiagos susumuotos per visas savaites = užsakymo sąrašo kiekiai, sluoksniai pjūvyje
   atsiranda pagal įrengimo fazę; 3D – kiekviename etape matomos tik jau statomos dalys (per v3.setBuildAnim), pjūvis įjungtas; „Paleisti“ juda,
   uždarius viskas grąžinama; projektas ir sąmata nekinta; paprastoje versijoje nėra; EN – išversta.
   Kadrai kiekvienam etapui: node tests/statyb-eiga.js kadrai → docs/reports/kadrai/statyb/eiga-NN-<etapas>.jpg. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const FRAMES = process.argv.includes('kadrai'), OUT = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'statyb');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); });
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const LT = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/;

async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  const origin = 'http://localhost:' + srv.address().port;
  await pg.goto(origin + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.eiga && N.Statyb.orderList && N.Schedule, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(2500);
  const snap = () => pg.evaluate(() => { const c = JSON.parse(JSON.stringify(N.App.p)); delete c.updated; return JSON.stringify(c); });
  await pg.evaluate(() => { if (N.App.simOpts) N.App.simOpts(); }); // e1228: numatytąjį p.schedule įrašo KAINŲ simui.js (simOpts) vos parodžius kainos skydelį – įrašoma prieš momentinę kopiją, kad testas matuotų tik STATYB modulius
  const p0 = await snap(), est0 = await pg.evaluate(() => N.estimate(N.App.p, { extras: false }).total);

  /* ---------- 1) planas: tas pats grafikas, kaina, medžiagos ---------- */
  const D = await pg.evaluate(() => {
    const S = N.Statyb, p = N.App.p, P = S.progress(p), est = N.estimate(p), sim = N.Schedule.simulate(p, est, N.Core.Price.startOf(p), { events: false }), W = S.workSheet(p), O = S.orderList(p);
    const rows = O.groups.flatMap((g) => g.rows), mats = P.stages.flatMap((s) => s.mats.map((m) => Object.assign({ st: s.key }, m)));
    const a0 = S.progressAt(P, 0), a1 = S.progressAt(P, P.total);
    let mono = true, prev = -1; const costs = [];
    for (let d = 0; d <= P.total; d += 1) { const c = S.progressAt(P, d).cost; if (c < prev - 1e-6) mono = false; prev = c; if (d % 40 === 0) costs.push(Math.round(c)); }
    // savaitės kiekiai per visas savaites = etapo kiekiai (medžiagos ir valandos)
    const sumQ = {}, sumH = {}; let hours = 0;
    for (let w = 0; w < P.weeks; w++) { const A = S.progressAt(P, w * 5 + 0.01); A.crewWeek.forEach((c) => { sumH[c.key] = (sumH[c.key] || 0) + c.hours; hours += c.hours; c.mats.forEach((m) => { const k = c.key + '|' + m.name + '|' + m.unit; sumQ[k] = (sumQ[k] || 0) + m.qty; }); }); }
    const qOk = mats.every((m) => Math.abs((sumQ[m.st + '|' + m.name + '|' + m.unit] || 0) - m.need) <= Math.max(1e-6, m.need * 1e-6));
    const hOk = P.stages.every((s) => Math.abs((sumH[s.key] || 0) - s.hours) <= 1e-6 + s.hours * 1e-6);
    const by = (k) => P.stages.find((s) => s.kind === k);
    return { n: P.stages.length, ns: sim.stages.length, keys: P.stages.map((s) => s.key).join(), wkeys: W.steps.map((s) => s.key).join(), dates: P.stages.every((s) => { const w = W.steps.find((x) => x.key === s.key); return w && w.start === s.d0 && w.end === s.d1; }),
      times: P.stages.every((s) => { const x = sim.stages.find((q) => q.key === s.key); return x && x.start === s.t0 && Math.abs(Math.max(x.end, x.start + 0.5) - s.t1) < 1e-9 && x.cost === s.cost; }), total: P.total, simTotal: sim.total, weeks: P.weeks, cost: P.cost, est: est.total,
      c0: a0.cost, c1: a1.cost, fin: a1.finished, share1: a1.share, mono, costs, nMat: mats.length, nRows: rows.length, un: P.unassigned, dup: mats.length - new Set(mats.map((m) => m.name + '|' + m.unit)).size, qOk, hOk, hours, simH: sim.stages.reduce((a, s) => a + s.hrs, 0),
      found: by('found').mats.map((m) => m.name), walls: by('walls').mats.map((m) => m.name), ring: by('ring').mats.map((m) => m.name), roof: by('roof').mats.map((m) => m.name), kinds: P.stages.map((s) => s.kind).join(), steps: P.stages.map((s) => s.step) };
  });
  chk(D.n === D.ns && D.keys === D.wkeys && D.dates && D.times && D.total === D.simTotal && D.weeks === Math.ceil(D.total / 5), `planas = tas pats grafikas kaip darbų žiniaraštis: ${D.n} etapų, ${D.total} darbo dienos (${D.weeks} savaitės), tos pačios datos ir trukmės`, D);
  chk(Math.abs(D.cost - D.est) < 1 && D.c0 === 0 && Math.abs(D.c1 - D.cost) < 1e-6 && D.fin && Math.abs(D.share1 - 1) < 1e-9 && D.mono, `kaina iki šiol: 0 → ${Math.round(D.c1)} € = sąmatos suma, nemažėja (kas 40 d.: ${D.costs.join(' → ')})`, D);
  chk(D.nMat === D.nRows && D.un === 0 && D.dup === 0, `medžiagos: visos ${D.nRows} užsakymo sąrašo eilutės priskirtos grafiko etapui po vieną kartą`, [D.nMat, D.nRows, D.un, D.dup]);
  chk(D.qOk && D.hOk && Math.abs(D.hours - D.simH) < 1, 'savaitės medžiagų kiekiai ir valandos, susumuoti per visas savaites, lygūs etapo kiekiams (nieko nedingsta ir nedubliuojama)', [D.hours, D.simH]);
  chk(D.found.some((n) => /Betonas/.test(n)) && D.walls.some((n) => /blokeliai/.test(n)) && !D.walls.some((n) => /perdangos plokšt/i.test(n)) && D.ring.some((n) => /perdangos plokšt|Sandūrų betonas/i.test(n)) && D.roof.some((n) => /čerp|Stogo mediena/i.test(n)),
    'medžiagos pagal etapą: betonas – pamatams, blokeliai – sienoms, perdangos plokštės – perdangoms, stogo mediena ir danga – stogui', { found: D.found, ring: D.ring });
  chk(/prep,found,walls,ring,roof,openings/.test(D.kinds) && ['Pamatai', 'Sienos', 'Perdangos', 'Stogas', 'Langai ir durys', 'Vidaus apdaila'].every((s) => D.steps.includes(s)), 'etapų seka: pamatai → sienos → perdangos → stogas → langai → apdaila', D.steps);

  /* ---------- 2) sluoksniai pagal įrengimo fazę ---------- */
  const Ly = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, P = S.progress(p), by = (k) => P.stages.find((s) => s.kind === k), mid = (s) => (s.t0 + s.t1) / 2, st = (kind, d) => S.layersAt(p, P, kind, d).map((r) => r.id + ':' + r.state).join(' ');
    return { w0: st('wall', by('found').t0), w1: st('wall', mid(by('walls'))), w2: st('wall', by('roof').t0), w3: st('wall', by('facade').t1 + 0.01), w4: st('wall', P.total), r1: st('roof', mid(by('roof'))), r0: st('roof', by('walls').t0), f1: st('found', mid(by('walls'))), s1: st('slab', by('ring').t1 + 0.1), fl: st('floor', P.total),
      order: (() => { const R = P.slots; return R.found.t0 < R.walls.t0 && R.walls.t1 <= R.slab.t1 && R.slab.t0 <= R.truss.t0 && R.truss.t0 < R.cover.t0 && R.cover.t1 <= R.insul.t0 + 20 && R.insul.t0 < R.finish.t0 && R.walls.t1 <= R.plaster.t0 && R.screed.t0 <= R.floor.t0; })() }; });
  chk(!/now|done/.test(Ly.w0) && /keram-blok:now/.test(Ly.w1) && /eps-graf:later/.test(Ly.w1) && /tinkas-vid:later/.test(Ly.w1) && /keram-blok:done/.test(Ly.w2) && /eps-graf:later/.test(Ly.w2), 'sienos sluoksniai: mūrijant – blokeliai „įrengiama dabar“, šiltinimas ir tinkai „vėliau“', [Ly.w0, Ly.w1, Ly.w2]);
  chk(/eps-graf:done/.test(Ly.w3) && /tinkas-fas:done/.test(Ly.w3) && !/later|now/.test(Ly.w4) && !/later|now/.test(Ly.fl), 'po fasado etapo – šiltinimas ir fasadinis tinkas „įrengta“; statybų pabaigoje visi sluoksniai įrengti', [Ly.w3, Ly.w4]);
  chk(!/now|done/.test(Ly.r0) && /stogo-danga:(now|done)/.test(Ly.r1) && /gk:later/.test(Ly.r1) && /gb:done/.test(Ly.f1) && /xps:done/.test(Ly.f1) && /tinkas-fas:later/.test(Ly.f1) && /kiaurym:done/.test(Ly.s1) && /grindu-danga:later/.test(Ly.s1) && Ly.order, 'stogas, pamatai ir perdanga: danga – stogo etape, gipso kartonas – vidaus apdailoje, grindų danga – po perdangos; fazių eilė logiška', [Ly.r1, Ly.s1]);

  /* ---------- 3) langas 3D vaizde ---------- */
  const visOf = () => pg.evaluate(() => { const o = {}; N.App.v3.root.children.forEach((c) => { const k = String(c.userData.stage || '').replace(/:.*/, ''); if (['found', 'shell', 'roof', 'facade', 'interior'].includes(k)) o[k] = (o[k] || 0) + (c.visible ? 1 : 0); }); return JSON.stringify(o); });
  const vis0 = await visOf(), cam0 = await pg.evaluate(() => JSON.stringify(N.App.v3.viewState().pos));
  const O = await pg.evaluate(async () => { const S = N.Statyb, v = N.App.v3, P = S.progress(N.App.p); const r = S.eiga.open(N.App); await new Promise((q) => setTimeout(q, 600)); const el = document.querySelector('#v3 .v3eiga'), st = S.eiga.state();
    return { r, el: !!el, cls: el ? el.className : '', max: el ? +el.querySelector('[data-ve="day"]').max : 0, total: P.total, segs: el ? el.querySelectorAll('.ve-g [data-ve="stage"]').length : 0, chips: el ? el.querySelectorAll('.ve-steps .chip').length : 0, day: st.day, t0: P.stages[0].t0, anim: !!v.bAnim, cut: v.statybState().cut,
      play: el ? el.querySelector('[data-ve="play"]').textContent : '', bar: el ? el.querySelector('.ve-bar').getBoundingClientRect().width : 0 }; });
  chk(O.r === true && O.el && /builder-only/.test(O.cls) && O.max === Math.ceil(O.total) && O.segs === D.n && O.chips === D.n && O.day === O.t0 && O.play === 'Paleisti' && O.bar > 300, `atidaryta 3D vaizde: slankiklis 0…${O.max} d., juostoje ${O.segs} etapų, mygtukas „Paleisti“`, O);
  chk(O.anim && O.cut, '3D valdomas per esamą API: v3.setBuildAnim (statybų animacija) ir v3.statybSet (pjūvis su sluoksniais)', O);

  /* ---------- 4) kiekvienas etapas: 3D būsena, pjūvis, skydelis (+ kadrai) ---------- */
  if (FRAMES) fs.mkdirSync(OUT, { recursive: true });
  const stages = await pg.evaluate(() => N.Statyb.progress(N.App.p).stages.map((s) => ({ key: s.key, kind: s.kind, step: s.step, mid: s.rep, t0: s.t0, t1: s.t1 })));
  const seen = [];
  for (let i = 0; i < stages.length; i++) {
    const s = stages[i];
    await pg.evaluate((d) => N.Statyb.eiga.set(d), s.mid); await pg.waitForTimeout(FRAMES ? 6500 : 700);
    const R = await pg.evaluate(() => { const v = N.App.v3, st = N.Statyb.eiga.state(), g = v.scene.getObjectByName('statyb-pjuvis'), card = document.querySelector('.ve-card');
      const vis = {}; v.root.children.forEach((o) => { const k = String(o.userData.stage || '').replace(/:.*/, ''); if (!k || k === 'ground') return; vis[k] = (vis[k] || 0) + (o.visible ? 1 : 0); });
      const sec = {}; (g ? g.children : []).forEach((m) => { if (m.userData.statyb && m.visible) sec[m.userData._eSlot] = (sec[m.userData._eSlot] || 0) + 1; });
      return { day: st.day, animDay: v.bAnim ? v.bAnim.day : null, act: st.at.active.map((a) => a.key), layer: st.at.layer, cost: st.at.cost, week: st.at.week, crew: st.at.crewWeek.map((c) => c.key), mats: st.at.crewWeek.reduce((a, c) => a + c.mats.length, 0), vis, sec, secN: Object.values(sec).reduce((a, x) => a + x, 0), cut: v.statybState().cut, cutaway: !!v.cutaway,
        text: card.innerText, on: [...document.querySelectorAll('.ve-steps .chip.on')].map((x) => x.dataset.key), rows: card.querySelectorAll('.ve-l li').length }; });
    R.kind = s.kind; R.key = s.key; R.step = s.step; seen.push(R);
    if (FRAMES) { const f = path.join(OUT, `eiga-${String(i + 1).padStart(2, '0')}-${s.kind}.jpg`); await pg.locator('#v3').screenshot({ path: f, type: 'jpeg', quality: 80 }); console.log('    kadras: ' + path.relative(path.join(__dirname, '..'), f)); }
  }
  const S_ = (k) => seen.find((r) => r.kind === k);
  chk(seen.every((r) => Math.abs(r.day - r.animDay) < 1e-6 && r.act.includes(r.key) && r.on.includes(r.key) && r.crew.includes(r.key) && r.cut), 'kiekviename etape: 3D diena = slankiklio diena, etapas pažymėtas juostoje, yra savaitės brigada, pjūvis įjungtas', seen.map((r) => [r.kind, r.day, r.animDay, r.on]));
  chk(seen.every((r, i) => i === 0 || r.cost >= seen[i - 1].cost) && seen[0].cost < 6000 && seen[seen.length - 1].cost > D.cost * 0.9, `kaina iki šiol pagal etapus: ${seen.map((r) => Math.round(r.cost)).join(' → ')} €`);
  const f = S_('found'), w = S_('walls'), rg = S_('ring'), rf = S_('roof'), op = S_('openings'), fa = S_('facade'), it = S_('interior'), fi = S_('final');
  chk(!(f.vis.shell > 0) && !(f.vis.roof > 0) && f.vis.found > 0 && w.vis.shell > 0 && !(w.vis.roof > 0) && !(w.vis.openings > 0) && rf.vis.roof > 0 && !(rf.vis.facade > 0) && op.vis.openings > 0 && fa.vis.facade > 0 && it.vis.interior > 0 && fi.vis.furniture > 0,
    '3D: pamatų etape sienų ir stogo dar nėra; sienų etape – sienos be stogo ir langų; toliau atsiranda stogas, langai, fasadas, vidaus apdaila, baldai', { f: f.vis, w: w.vis, rf: rf.vis, op: op.vis });
  chk(f.layer === 'found' && w.layer === 'wall' && rg.layer === 'slab' && rf.layer === 'roof' && fa.layer === 'wall' && it.layer === 'floor' && seen.filter((r) => r.layer).every((r) => r.rows >= 3), 'skydelyje – etapo konstrukcijos sluoksniai (pamatai → siena → perdanga → stogas → siena → grindys)', seen.map((r) => [r.kind, r.layer, r.rows]));
  chk(f.sec.found > 0 && !f.sec.walls && !f.sec.cover && w.sec.walls > 0 && !w.sec.insul && !w.sec.plaster && !w.sec.cover && rf.sec.cover > 0 && fa.sec.insul > 0 && fi.secN > w.secN && w.secN > f.secN,
    `pjūvyje sluoksniai atsiranda pagal fazę: pamatų etape ${f.secN}, sienų ${w.secN}, stogo ${rf.secN}, fasado ${fa.secN}, pabaigoje ${fi.secN}`, { f: f.sec, w: w.sec, rf: rf.sec, fa: fa.sec });
  chk(/Pamatai/.test(f.text) && /Kaina iki šiol/.test(f.text) && /Šios savaitės brigada/.test(f.text) && /Šios savaitės medžiagos/.test(f.text) && /Betonas/.test(f.text) && /technika: /.test(f.text) && /Pjūvyje – sluoksniai: Pamatai/.test(f.text) && /savaitė iš/.test(f.text),
    'skydelio turinys: kas vyksta, kaina iki šiol, savaitės brigada su technika, medžiagos, sluoksniai pjūvyje', f.text.slice(0, 300));
  chk(/įrengiama dabar/.test(w.text) && /vėliau: Fasadas/.test(w.text) && /blokeliai/i.test(w.text) && !/TODO/.test(seen.map((r) => r.text).join(' ')), 'sienų etape: „įrengiama dabar“ ir „vėliau: Fasadas“; be kūrėjų žymų', w.text.slice(0, 200));

  /* ---------- 5) pertrauka, „Paleisti“, slankiklis, etapo mygtukai ---------- */
  const G = await pg.evaluate(async () => { const S = N.Statyb, P = S.progress(N.App.p), E = S.eiga, gap = (P.stages[0].t1 + P.stages[1].t0) / 2; E.set(gap); await new Promise((r) => setTimeout(r, 400)); const t = document.querySelector('.ve-card').innerText, a = E.state().at;
    E.play(); await new Promise((r) => setTimeout(r, 1300)); const d1 = E.state().day, pl = E.state().playing, lbl = document.querySelector('[data-ve="play"]').textContent; E.pause(); await new Promise((r) => setTimeout(r, 500)); const d2 = E.state().day; await new Promise((r) => setTimeout(r, 500)); const d3 = E.state().day;
    const mid = (P.stages[2].t0 + P.stages[2].t1) / 2; E.set(mid); E.play(); await new Promise((r) => setTimeout(r, 1300)); const d4 = E.state().day; E.pause();
    const rng = document.querySelector('[data-ve="day"]'); rng.value = String(Math.round(P.stages[4].t0 + 2)); rng.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 300)); const d5 = E.state().day, a5 = E.state().at.active.map((x) => x.key);
    document.querySelector('[data-ve="next"]').click(); await new Promise((r) => setTimeout(r, 300)); const d6 = E.state().day; document.querySelector('.ve-g [data-key="' + P.stages[1].key + '"]').click(); await new Promise((r) => setTimeout(r, 300)); const d7 = E.state().day;
    return { gap, idle: !a.active.length, t, d1, pl, lbl, d2, d3, mid, d4, d5, a5, k4: P.stages[4].key, d6, next: P.stages.map((s) => s.t0).sort((x, y) => x - y).find((x) => x > d5 + 0.01), d7, m1: P.stages[1].rep, hasGap: P.stages[1].t0 - P.stages[0].t1 > 3 }; });
  chk(!G.hasGap || (G.idle && /Darbai nevyksta/.test(G.t) && /Toliau: Pamatai nuo \d{4}-\d\d-\d\d/.test(G.t) && /Šią savaitę darbų nėra/.test(G.t)), 'pertrauka tarp etapų: „Darbai nevyksta … Toliau: Pamatai nuo …“', G.t.slice(0, 260));
  chk(G.pl && G.lbl === 'Sustabdyti' && G.d1 > G.gap + 2 && G.d2 === G.d3 && G.d4 > G.mid + 2 && (!G.hasGap || G.d1 - G.gap > (G.d4 - G.mid) * 2), `„Paleisti“: diena juda (${G.mid.toFixed(1)} → ${G.d4.toFixed(1)}), pertraukos prasukamos greičiau (${G.gap.toFixed(1)} → ${G.d1.toFixed(1)}), „Sustabdyti“ – sustoja`, G);
  chk(Math.abs(G.d5 - Math.round(G.d5)) < 1e-9 && G.a5.includes(G.k4) && G.d6 === G.next && Math.abs(G.d7 - G.m1) < 1e-9, 'slankiklis, „kitas etapas“ ir etapo juosta perkelia į reikiamą dieną', [G.d5, G.d6, G.next, G.d7]);

  /* ---------- 6) uždarymas, projektas nekinta, versijos ---------- */
  const C = await pg.evaluate(async () => { const S = N.Statyb, v = N.App.v3; S.eiga.close(); await new Promise((r) => setTimeout(r, 600)); const g = v.scene.getObjectByName('statyb-pjuvis');
    return { el: !!document.querySelector('.v3eiga'), anim: !!v.bAnim, cut: v.statybState().cut, stage: v.stage == null, sec: !!(g && g.visible), open: S.eiga.state().open, est: N.estimate(N.App.p, { extras: false }).total, statyb: 'statyb' in N.App.p, after: !!(v._statyb && v._statyb.after) }; });
  await pg.waitForTimeout(1200);
  const vis1 = await visOf(), cam1 = await pg.evaluate(() => JSON.stringify(N.App.v3.viewState().pos));
  chk(!C.el && !C.anim && !C.cut && !C.sec && !C.open && !C.after && C.stage && vis1 === vis0, `uždarius: skydelio nėra, animacija ir pjūvis išjungti, namas matomas visas kaip prieš tai (${vis1})`, [C, vis0, vis1]);
  chk(cam1 === cam0, 'uždarius kamera grąžinama į vaizdą, buvusį prieš atidarant', [cam0, cam1]);
  chk((await snap()) === p0 && C.est === est0, 'projektas ir sąmata nepakito (eiga tik rodo – jokio projekto lauko nerašo)');
  const B = await pg.evaluate(async () => { const S = N.Statyb; S.open(N.App, 'crew'); await new Promise((r) => setTimeout(r, 500)); const bt = document.querySelector('.statyb [data-sx="eiga"]'); const has = !!bt; if (bt) bt.click(); await new Promise((r) => setTimeout(r, 700)); const o1 = S.eiga.state().open, dlg = document.getElementById('dlg').open;
    const had = 'sim' in N.App.p, sim0 = N.App.p.sim; N.App.p.sim = { status: 'running', model: 2, stages: [] }; await new Promise((r) => setTimeout(r, 500)); const o2 = S.eiga.state().open, r2 = S.eiga.open(N.App); if (had) N.App.p.sim = sim0; else delete N.App.p.sim;
    const r3 = S.eiga.open(N.App); await new Promise((r) => setTimeout(r, 300)); N.UIStart.setVersion('simple', true); await new Promise((r) => setTimeout(r, 600)); const o3 = S.eiga.state().open, r4 = S.eiga.open(N.App), anim = !!N.App.v3.bAnim; N.UIStart.setVersion('builder', true); return { has, o1, dlg, o2, r2, r3, o3, r4, anim }; });
  chk(B.has && B.o1 && !B.dlg, 'įėjimas iš skirtuko „Brigadai“: mygtukas „Statybos eiga 3D“ uždaro langą ir atidaro eigą', B);
  chk(!B.o2 && B.r2 === false && B.r3 === true && !B.o3 && B.r4 === false && !B.anim, 'pradėjus statybų simuliaciją (K) eiga užsidaro ir neatsidaro; paprastoje versijoje – užsidaro ir neatsidaro', B);
  const p1 = await snap(), dif = (() => { const A = JSON.parse(p0), B2 = JSON.parse(p1); return [...new Set([...Object.keys(A), ...Object.keys(B2)])].filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B2[k])).map((k) => k + ': ' + JSON.stringify(A[k]).slice(0, 80) + ' → ' + JSON.stringify(B2[k]).slice(0, 80)); })();
  chk(dif.every((d) => /^_rev:/.test(d)), 'po visų veiksmų projekto duomenys tie patys (keitėsi tik versijos perjungimo revizija)', dif);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await pg.close();

  /* ---------- 7) EN ---------- */
  const pe = await b.newPage({ viewport: { width: 1440, height: 900 } }); const e2 = []; pe.on('pageerror', (e) => e2.push(e.message));
  await pe.addInitScript(() => { try { localStorage.setItem('nk-lang', 'en'); } catch (e) { /* testas */ } });
  await pe.goto(origin + '/'); await pe.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.eiga, null, { timeout: 60000 });
  await pe.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pe.waitForTimeout(2500);
  const EN = await pe.evaluate(async () => { const S = N.Statyb, P = S.progress(N.App.p), w = P.stages.find((s) => s.kind === 'walls'); S.eiga.open(N.App, (w.t0 + w.t1) / 2); await new Promise((r) => setTimeout(r, 800)); const el = document.querySelector('.v3eiga');
    const r = { card: el.querySelector('.ve-card').innerText, bar: el.querySelector('.ve-bar').innerText, titles: [...el.querySelectorAll('[title],[aria-label]')].flatMap((x) => [x.getAttribute('title') || '', x.getAttribute('aria-label') || '']).join(' | '), aria: el.getAttribute('aria-label') }; S.eiga.close(); return r; });
  chk(/Construction progress/.test(EN.card) && /Week \d+ of \d+/.test(EN.card) && /Cost to date/.test(EN.card) && /This week's crew/.test(EN.card) && /This week's materials/.test(EN.card) && /In section – layers: External wall/.test(EN.card) && /being installed now/.test(EN.card) && /later: Facade/.test(EN.card) && /machinery: crane/.test(EN.card) && !LT.test(EN.card),
    'EN: skydelis išverstas (Construction progress, Cost to date, This week\'s crew / materials, layers in section)', EN.card.slice(0, 400));
  chk(/Play/.test(EN.bar) && /Speed/.test(EN.bar) && /working day \d+ \/ \d+/.test(EN.bar) && /Foundations/.test(EN.bar) && /Windows and doors/.test(EN.bar) && !LT.test(EN.bar) && !LT.test(EN.titles) && !e2.length, 'EN: valdymo juosta, etapų pavadinimai ir užuominos išversti; be klaidų', [EN.bar.slice(0, 200), EN.titles.slice(0, 200), e2]);
  await b.close(); srv.close();
  console.log(bad ? `STATYB EIGA: KLAIDA ${bad}` : `STATYB EIGA: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
srv.listen(0, () => run().catch((e) => { console.error(e); process.exit(1); }));
