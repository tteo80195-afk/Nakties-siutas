// Regresija T3 + T6 + T4 + e-seimas (Henv, Kers, vėdinimas) (agentas B): energinės klasės pagal STR 2.01.02:2016 (redakcija nuo 2019-02-01, suvestinė nuo 2026-01-01).
//  T3: A++ – C1 < 0,30 ir C2 ≤ 0,70 (15 p.), n50 ≤ 0,6 (10 lentelė), rekuperatorius η ≥ 0,80 (1 lentelės 7.3 p.), AEI > 50 % (2 priedo 89 p.).
//      Namas su C1 ≈ 0,25 ir AEI 66 % – A++ (anksčiau A+); granulių katilas (AEI ~98 %) – A++; kortelėje nebėra „A++ ≤ 0,25“.
//  T6: visi šablonai pagal nutylėjimą A++, o sienų / stogo / grindų U ≤ U(A++) (6 lentelė: 0,11 / 0,10 / 0,12).
// Naudojimas: node tests/regresija-t3.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1000);
  const R = await pg.evaluate(() => {
    const out = { checks: [], rows: [] };
    const chk = (ok, name, info) => out.checks.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
    const tpl = (id) => N.normalize(N.TEMPLATES.find((t) => t.id === id).build());
    const E = (p) => N.Norms.energy(p);
    const f3 = (v) => (v == null ? '-' : v.toFixed(3));
    // 0. ribos – iš STR
    const S = N.Norms.STR_ENERGY, CL = N.ENERGY_CLASSES;
    chk(S && /2\.01\.02/.test(S.src), 'ribų konstanta su šaltiniu', S && S.src);
    chk(JSON.stringify(CL.slice(0, 8).map((c) => c[1])) === JSON.stringify([0.3, 0.5, 0.7, 1, 1.5, 2, 2.5, 3]), 'C1 ribos = STR 15 p. (0,30 / 0,50 / 0,70 / 1,00 / 1,50 / 2,00 / 2,50 / 3,00)', CL.map((c) => c[1]).join(' '));
    chk(S.C2['A++'] === 0.7 && S.C2['A+'] === 0.8 && S.C2.A === 0.85 && S.C2.B === 0.99, 'C2 ribos = STR 15 p.');
    chk(S.n50['A++'] === 0.6 && S.etaRec['A++'] === 0.8 && S.renewA === 0.5, 'A++: n50 ≤ 0,6, η ≥ 0,80, AEI > 50 %');
    chk(S.U.wall === 0.11 && S.U.roof === 0.1 && S.U.floor === 0.12, 'U(A++) = 6 lentelė (0,11 / 0,10 / 0,12)');

    // 1. T3: namas su C1 ≈ 0,25 ir AEI ~66 % (oras–vanduo) – A++
    const base = tpl('seimos-100');
    const tries = [];
    // C1 ≈ 0,25 kitais rodikliais atitinkant A++ (Henv ≤ Henv(A++)): plonesnis šiltinimas + A++ langai, pasukta šiaurė (mažiau saulės)
    for (const tid of ['seimos-100', 'cabin-40', 'mini-barn-60']) for (const w of [20, 25, 30]) for (const r of [30, 35, 40]) for (const f of [15, 20, 25, 30]) for (const nr of [0, 180]) {
      const q = tpl(tid); Object.assign(q.exterior, { insWall: w, insRoof: r, insFloor: f });
      q.openings.forEach((o) => { if (o.kind === 'window') o.frame = 'pvcA'; }); q.site = Object.assign({}, q.site, { north: nr });
      const e = E(q); tries.push({ tid, w, r, f, nr, e, q });
    }
    tries.sort((a, b) => (b.e.Henv <= b.e.HenvA) - (a.e.Henv <= a.e.HenvA) || Math.abs(a.e.C1 - 0.25) - Math.abs(b.e.C1 - 0.25));
    const t = tries[0];
    out.c025 = { tid: t.tid, ins: [t.w, t.r, t.f], C1: t.e.C1, C2: t.e.C2, ren: t.e.renewShare, cls: t.e.cls, blocks: t.e.blocks };
    // a) klasifikavimas (N.Norms.classify – ta pati funkcija, kurią naudoja energy()): testuotojo atvejis C1 0,25 + AEI 66 %
    const K = (m) => N.Norms.classify(Object.assign({ C1: 0.25, C2: 0.61, n50: 0.6, etaRec: 0.8, fanW: 0.45, renewShare: 0.66, Kers: 0.85, Henv: 60, HenvA: 67 }, m));
    chk(K({}).cls === 'A++', 'C1 0,25 + AEI 66 % (kiti rodikliai atitinka) → A++', JSON.stringify(K({})));
    chk(K({ C1: 0.29 }).cls === 'A++' && K({ C1: 0.30 }).cls === 'A+', 'riba C1 < 0,30: 0,29 → A++, 0,30 → A+ (STR 15.1 p.)');
    chk(K({ renewShare: 0.98, C2: 0.17 }).cls === 'A++', 'granulės: AEI 98 %, C2 0,17 → A++');
    chk(K({ C2: 0.85 }).cls === 'A' && K({ renewShare: 0.5 }).cls === 'A+' && K({ n50: 1.0 }).cls === 'A' && K({ etaRec: 0.7 }).cls === 'A' && K({ Henv: 68 }).cls === 'A+',
      'C2 0,85 → A; AEI 50 % → A+; n50 1,0 → A; η 0,70 → A; Henv > norma → A+');
    // b) tikras namas: didžiausias C1, kai Henv ≤ Henv(A++) – A++ ir be energijos klaidos
    chk(t.e.C1 > 0.2 && t.e.Henv <= t.e.HenvA, 'tikras namas su aukščiausiu C1, kai Henv ≤ Henv(A++)', f3(t.e.C1) + ` (${t.tid}, šiltinimas ${t.w}/${t.r}/${t.f} cm, šiaurė ${t.nr}°, Henv ${Math.round(t.e.Henv)}/${Math.round(t.e.HenvA)})`);
    chk(Math.abs(t.e.renewShare - 0.66) < 0.03, 'jo AEI ≈ 66 %', Math.round(t.e.renewShare * 100) + ' %');
    chk(t.e.cls === 'A++' && t.e.passA && !t.e.blocks.length, 'tikras namas → A++', t.e.cls + ' ' + t.e.blocks.join('; '));
    const fe = N.Norms.check(t.q).filter((x) => x.code === 'energy');
    chk(!fe.length, 'normų patikroje nėra „Energinė klasė … – reikia A++“', fe.map((x) => x.title).join('; '));

    // 2. visi šildymo variantai tam pačiam namui (C1 ≈ 0,25)
    const heat = {};
    Object.keys(N.HEATING).forEach((id) => {
      const q = JSON.parse(JSON.stringify(t.q)); q.utilities = Object.assign({}, q.utilities, { heat: id });
      const e = E(q); heat[id] = e;
      out.rows.push({ id, name: N.HEATING[id].short, C1: e.C1, C2: e.C2, ren: e.renewShare, cls: e.cls, blocks: e.blocks.join('; ') });
    });
    chk(heat['INZ-33'].renewShare > 0.95 && heat['INZ-33'].cls === 'A++', 'granulių katilas (AEI ~98 %) → A++', Math.round(heat['INZ-33'].renewShare * 100) + ' % ' + heat['INZ-33'].cls + ' C2 ' + f3(heat['INZ-33'].C2));
    chk(heat['INZ-02'].cls === 'A++' && heat['INZ-31'].cls === 'A++', 'šilumos siurbliai oras–vanduo ir geoterminis → A++');
    chk(heat['INZ-22'].cls !== 'A++' && /50 %/.test(heat['INZ-22'].blocks.join()), 'dujinis katilas → ne A++ (AEI ≤ 50 %, C2 > 0,70)', heat['INZ-22'].cls + ': ' + heat['INZ-22'].blocks.join('; '));
    chk(heat['INZ-32'].cls !== 'A++' && /C2/.test(heat['INZ-32'].blocks.join()), 'oras–oras su elektriniu boileriu → ne A++ dėl C2', heat['INZ-32'].cls + ' C2 ' + f3(heat['INZ-32'].C2));
    const hs = N.Norms.cached.heatings(t.q);
    chk(new Set(hs.map((r) => r.cls)).size > 1, 'šildymo lentelėje klasės skiriasi (ne visur A+)', hs.map((r) => r.name + ' ' + r.cls).join(', '));
    // saulės elektrinė dengia boilerio elektrą → C2 mažėja
    const qpv = JSON.parse(JSON.stringify(t.q)); qpv.utilities = Object.assign({}, qpv.utilities, { heat: 'INZ-32', solar: 10 });
    chk(E(qpv).C2 < heat['INZ-32'].C2, 'saulės elektrinė mažina C2', f3(heat['INZ-32'].C2) + ' → ' + f3(E(qpv).C2));
    // be rekuperacijos – n50 ≈ 1,0 > 0,6 → ne A++ ir ne A+
    const qn = JSON.parse(JSON.stringify(t.q)); qn.utilities = Object.assign({}, qn.utilities, { recup: false });
    const en = E(qn);
    chk(en.cls !== 'A++' && en.cls !== 'A+' && en.n50 > 0.6, 'be rekuperacijos (n50 1,0) → ne A++ / A+', en.cls + ' n50 ' + en.n50);

    // 3. kortelė ir lentelės tekstai
    const panel = N.Norms.ui.panel({ p: t.q });
    chk(!/A\+\+ ≤ 0,25/.test(panel) && /C1 &lt; 0,30|C1 < 0,30/.test(panel) && /C2 ≤ 0,70/.test(panel), 'kortelėje „A++: C1 < 0,30, C2 ≤ 0,70“, be „A++ ≤ 0,25“');
    const ext = N.Norms.ui.extBlock({ p: t.q });
    chk(/daugiau nei 50 %/.test(ext) && !/A\+\+ reikia ≥ 50/.test(ext), 'šildymo lentelėje „A++ reikia daugiau nei 50 %“');

    // 4. T6: visi šablonai – A++, U ≤ U(A++)
    out.tpl = N.TEMPLATES.map((T) => {
      const p = N.normalize(T.build()), e = E(p), I = N.insulOf(p);
      return { id: T.id, cls: e.cls, C1: e.C1, C2: e.C2, uWall: e.uWall, uRoof: e.uRoof, uRoofLow: e.uRoofLow, uFloor: e.uFloor, uOk: e.uOk, ins: [I.wall, I.roof, I.floor], energyFinding: N.Norms.check(p).some((x) => x.code === 'energy') };
    });
    const badCls = out.tpl.filter((x) => x.cls !== 'A++' || x.energyFinding);
    chk(!badCls.length, `visi ${out.tpl.length} šablonai – A++ be energijos klaidos`, badCls.map((x) => x.id + ' ' + x.cls).join(', '));
    const badU = out.tpl.filter((x) => !(x.uOk.wall && x.uOk.roof && x.uOk.floor));
    chk(!badU.length, 'visų šablonų sienų ≤ 0,11, stogo ≤ 0,10, grindų ≤ 0,12 W/(m²·K)', badU.map((x) => x.id + ' ' + JSON.stringify(x.uOk)).join(', '));
    chk(out.tpl.every((x) => x.uWall <= 0.11 + 1e-9 && x.uRoof <= 0.1 + 1e-9 && x.uRoofLow <= 0.1 + 1e-9), 'U vertės tiesiogiai (sienos, stogas, žemesni stogai)', 'max sienų ' + f3(Math.max(...out.tpl.map((x) => x.uWall))) + ', stogo ' + f3(Math.max(...out.tpl.map((x) => Math.max(x.uRoof, x.uRoofLow)))) + ', grindų ' + f3(Math.max(...out.tpl.map((x) => x.uFloor))));
    // vartotojo pasirinktas plonesnis šiltinimas paliekamas (numatytasis tik kai nepasirinkta)
    const qu = tpl('seimos-100'); qu.exterior.insWall = 20; chk(N.insulOf(qu).wall === 20 && E(qu).uWall > 0.11, 'pasirinktas 20 cm sienų šiltinimas išlieka (U > 0,11)');
    // sąmatoje papildomas šiltinimas matomas
    const est = N.estimate(tpl('seimos-100'));
    const lines = (est.lines || est.items || []).filter((l) => /šiltinimas/i.test(l.name || '') && /→/.test(l.name || ''));
    chk(lines.length >= 2, 'sąmatoje – šiltinimo storio eilutės (A++ kaina)', lines.map((l) => l.name).slice(0, 3).join(' | '));
    // 4b. e-seimas: Henv(A++), Kers (rodiklis), vėdinimas 0,7 m³/(h·m²), ventiliatoriai ≤ 0,45 Wh/m³, fPR – 2.18 lentelė
    chk(S.vo === 0.7 && S.psiHw === 10 && S.fp.el === 2.3 && S.fpr.el === 0.2 && S.fp.pv === 0.01 && S.fpr.pellet === 1 && S.fanMax['A++'] === 0.45 && S.psi.fw === 0.1 && S.psi.op === 0.05 && S.U.win === 0.8 && S.U.door === 1.2, 'STR konstantos: vo 0,7, ψhw 10, fPRn/fPRr (2.18), ventiliatoriai 0,45, Ψ 0,10 / 0,05, U langų 0,8, durų 1,2');
    chk(N.FUELS.el.fp === 2.3, 'elektros fPRn pirminei energijai = 2,3 (2.18 lentelė)', N.FUELS.el.fp);
    const badH = out.tpl.filter((x) => { const e = E(tpl(x.id)); return !(e.Henv <= e.HenvA + 1e-6); });
    chk(!badH.length, 'visų šablonų Henv ≤ Henv(A++)', badH.map((x) => x.id).join(', '));
    const e0 = E(base);
    chk(Math.abs(e0.qv - 0.7 * e0.Ah) < 1e-6 && Math.abs(e0.fanW - 0.45) < 1e-9, 'vėdinimo debitas 0,7 m³/(h·m²), ventiliatoriai 0,45 Wh/m³', Math.round(e0.qv) + ' m³/h');
    chk(e0.Kers > 0 && e0.Kers < 5 && e0.renP > 0 && e0.nrenP > 0, 'Kers apskaičiuotas (rodiklis)', e0.Kers.toFixed(2));
    const qf = JSON.parse(JSON.stringify(base)); qf.utilities = Object.assign({}, qf.utilities, { fanW: 0.6 });
    const ef = E(qf); chk(ef.cls !== 'A++' && ef.failA.includes('fan'), 'ventiliatoriai 0,6 Wh/m³ → ne A++', ef.cls);
    const qw = JSON.parse(JSON.stringify(base)); qw.openings.forEach((o) => { if (o.kind === 'window') o.frame = 'pvc2'; });
    const ew = E(qw); chk(ew.cls !== 'A++' && ew.failA.includes('henv') && /Henv/.test(ew.blocks.join()), 'langai U 1,2 → Henv viršija A++ normą, ne A++', Math.round(ew.Henv) + '/' + Math.round(ew.HenvA) + ' ' + ew.cls);
    const pk = N.Norms.ui.panel({ p: base });
    chk(/Kers ≈/.test(pk) && /apytiksliai/.test(pk) && /paveikslu/.test(pk) && (e0.Kers >= 1 || /su ~3 kW saulės elektrine Kers &gt; 1|su ~3 kW saulės elektrine Kers > 1/.test(pk)), 'skydelyje Kers ≈ … (apytiksliai, formulė – paveikslas) ir patarimas „su ~3 kW saulės elektrine Kers > 1“');
    chk(/Henv = /.test(pk), 'skydelyje Henv ir A++ norma');
    const q3 = JSON.parse(JSON.stringify(base)); q3.utilities = Object.assign({}, q3.utilities, { solar: 3 });
    chk(E(q3).Kers > 1, 'su 3 kW saulės elektrine Kers > 1', E(q3).Kers.toFixed(2));
    chk(E(tpl('su-rusiu')).passA, 'šildomas rūsys (U 0,12) – A++');

    // 5. T4: laiptų norma (N.stairGeom: aukštis = aukštas + perdanga; h ≤ 20, b ≥ 25 – STR 2.02.09:2005 47.4 p.; 2h + b 60–65 – rekomendacija)
    const qs = tpl('kompaktiskas-110'), st = qs.items.find((it) => (N.ITEMS[it.cat] || {}).stairs === 'straight');
    chk(st && typeof N.stairGeom === 'function', 'šablone yra tiesūs laiptai ir N.stairGeom');
    const g0 = N.stairGeom(st, qs);
    chk(!N.Norms.check(qs).some((x) => /steep|stairrule/.test(x.code)), 'šablono laiptai atitinka', `n ${g0.n}, h ${g0.h}, b ${g0.b}, 2h+b ${g0.rule}`);
    st.d = 250; st.w = st.w || 100;
    const g1 = N.stairGeom(st, qs), f1 = N.Norms.check(qs).find((x) => x.code === 'steep');
    chk(f1 && f1.severity === 'klaida' && /20 cm/.test(f1.text || f1.msg || f1.body || JSON.stringify(f1)), 'sutrumpinti laiptai (2,5 m) → raudona klaida „Per statūs laiptai“', `h ${g1.h}, b ${g1.b}`);
    const fx = f1 && f1.fx; chk(fx && fx.k === 'stairfit' && fx.d >= 400, 'pataisymas – laiptų ilgis pagal 2h + b ≈ 62', fx && fx.d);
    if (fx) { N.Norms.applyFix({ p: qs, commit() {}, renderAll() {}, render() {}, toast() {} }, f1); chk(!N.Norms.check(qs).some((x) => x.code === 'steep' || x.code === 'stairrule'), 'po pataisymo laiptai atitinka', JSON.stringify(N.stairGeom(st, qs))); }
    const rule = N.Norms.RULE_LIST.find((c) => c[1].includes('steep'));
    chk(rule && rule[1].includes('stairrule') && /47\.4 p\./.test(rule[2]) && /11 lentelė/.test(rule[2]), 'taisyklė „Kodėl?“ su šaltiniais (47.4 p., 11 lentelė)');
    const tplErr = N.TEMPLATES.filter((T) => N.Norms.check(N.normalize(T.build())).some((x) => x.severity === 'klaida')).map((T) => T.id);
    chk(!tplErr.length, 'visi šablonai – 0 normų klaidų', tplErr.join(', '));
    return out;
  });
  const ok = R.checks.every((c) => c.ok) && !errs.length;
  R.checks.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  console.log('\nŠildymo variantai (namas C1 ≈ ' + R.c025.C1.toFixed(3) + ': ' + R.c025.tid + '):');
  R.rows.forEach((r) => console.log('  ' + r.name.padEnd(18), 'C1', r.C1.toFixed(3), 'C2', r.C2.toFixed(2), 'AEI', String(Math.round(r.ren * 100)).padStart(3) + ' %', r.cls.padEnd(4), r.blocks));
  if (errs.length) console.log('Konsolės klaidos:', errs.join(' | '));
  console.log(ok ? 'REGRESIJA T3/T6: OK ' + R.checks.length + '/' + R.checks.length : 'REGRESIJA T3/T6: KLAIDA ' + R.checks.filter((c) => !c.ok).length + '/' + R.checks.length);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
