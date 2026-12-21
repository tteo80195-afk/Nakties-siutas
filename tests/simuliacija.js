// Statybų simuliacija, 2 modelis (agentas F): duomenys data/schedule/lt-vienbutis.json ↔ app/js/schedule-data.js,
// savybių testai (kietėjimo laukimas, lapkritis vs balandis, P90 ≥ P50, mokėjimų dalys), Monte Karlo greitis (< 300 ms),
// „Statybos“ skydelio eiga (šablonas → simuliacija → ×20 → pabaiga) ir senos simuliacijos suderinamumas.
// Naudojimas: node tests/simuliacija.js   (OUT=katalogas ekrano kopijoms; numatyta docs/reports)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const OUT = process.env.OUT || path.join(ROOT, 'docs/reports');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});

let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };

// --- 1. Duomenys: JSON ir JS kopijos sutampa, schema, šaltiniai ---
function dataChecks() {
  console.log('1. Duomenys');
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/schedule/lt-vienbutis.json'), 'utf8'));
  const w = {};
  new Function('window', fs.readFileSync(path.join(APP, 'js/schedule-data.js'), 'utf8'))(w);
  const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => ((o[k] = canon(v[k])), o), {}) : v);
  chk(JSON.stringify(canon(json)) === JSON.stringify(canon(w.N.SCHEDULE_DATA)), 'data/schedule/lt-vienbutis.json ir app/js/schedule-data.js identiški (node tools/schedule-data.js)');
  const K = json.stages.filter((s) => s.system === 'frame'), M = json.stages.filter((s) => s.system === 'masonry');
  chk(K.map((s) => s.id).join() === 'K01,K02,K03,K04,K05,K06,K07,K08,K09,K10,K11,K12', 'karkaso etapai K01–K12');
  chk(M.map((s) => s.id).join() === 'M01,M02,M03,M04,M05,M06,M07,M08,M09,M10,M11,M12,M13', 'mūro etapai M01–M13');
  const sum = (a) => Math.round(a.reduce((x, s) => x + s.paymentShare, 0) * 1000) / 1000;
  chk(sum(K) === 100 && sum(M) === 100, `mokėjimo dalys: karkasas ${sum(K)} %, mūras ${sum(M)} %`);
  const req = ['id', 'name_i18n_key', 'durationWorkdays', 'dependsOn', 'seasonRule', 'waitAfterDays', 'paymentShare', 'source', 'checkedAt'];
  const miss = json.stages.filter((s) => req.some((k) => !(k in s)) || !(s.durationWorkdays.min <= s.durationWorkdays.mode && s.durationWorkdays.mode <= s.durationWorkdays.max));
  chk(!miss.length, 'kiekvienas etapas turi schemos laukus ir min ≤ mode ≤ max ' + miss.map((s) => s.id));
  const noSrc = json.stages.filter((s) => !s.fieldSources || !s.fieldSources.durationWorkdays || !s.fieldSources.paymentShare || (s.waitAfterDays && !s.fieldSources.waitAfterDays));
  chk(!noSrc.length, 'kiekvieno etapo trukmė, mokėjimo dalis ir laukimas turi šaltinį arba TODO-patikrinti ' + noSrc.map((s) => s.id));
  const ids = new Set(json.stages.map((s) => s.id));
  chk(json.stages.every((s) => s.dependsOn.every((d) => ids.has(d))), 'priklausomybės nurodo esamus etapus');
  chk(json.risks.map((r) => r.id).join() === 'R1,R2,R3,R4,R5,R6,R7,R8,R9,R10,R11,R12', 'rizikos R1–R12');
  const rreq = ['id', 'stagesApplicable', 'probability', 'probabilityModifiers', 'timeImpactDays', 'costImpact', 'mitigations', 'source'];
  chk(json.risks.every((r) => rreq.every((k) => k in r)), 'rizikų schemos laukai');
  chk(json.climate.monthlyMeanC.length === 12 && json.climate.monthlyMeanC[6] === 18.5 && json.climate.source, 'Vilniaus SKN 1991–2020 klimatas su šaltiniu');
  chk(json.mitigations.every((m) => m.source && m.price), 'priemonės su kaina ir šaltiniu');
  // EN vertimai: visi simui.js t('…') tekstai ir duomenų pavadinimai
  const we = {};
  new Function('window', fs.readFileSync(path.join(APP, 'js/i18n-en.js'), 'utf8'))(we);
  new Function('window', fs.readFileSync(path.join(APP, 'js/i18n-en-kainos.js'), 'utf8'))(we); // srities vertimai (K)
  const en = we.N.I18N.en || {};
  const ui = fs.readFileSync(path.join(APP, 'js/simui.js'), 'utf8');
  const keys = [...ui.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  json.stages.forEach((s) => keys.push(s.name_i18n_key)); json.risks.forEach((r) => keys.push(r.name_i18n_key)); json.mitigations.forEach((m) => keys.push(m.name_i18n_key, m.effect_i18n_key));
  const noEn = [...new Set(keys)].filter((k) => !en[k]);
  chk(!noEn.length, `EN vertimai: ${new Set(keys).size} tekstų, be vertimo ${noEn.length} ${noEn.slice(0, 5).join(' | ')}`);
  const m11 = json.stages.find((s) => s.id === 'M11'), qsd = json.mitigations.find((m) => m.id === 'quickscreed');
  chk(m11.paymentShare === 6 && m11.paymentShareCheck && m11.paymentShareCheck.status === 'TODO-patikrinti', 'M11 mokėjimo dalis 6 % palikta, pažymėta TODO-patikrinti (laukiama kainų patvirtinimo)');
  chk(qsd && !qsd.default && qsd.source === 'TODO-patikrinti' && qsd.dryDays.source === 'TODO-patikrinti' && json.seasonRules.screed.defaultCm.value === 5, 'greitai džiūstantis sluoksnis: priemonė (numatytai išjungta), kaina ir džiūvimas – prielaida; numatytasis storis 5 cm');
  const todo = JSON.stringify(json).match(/TODO-patikrinti/g).length;
  console.log(`  (prielaidų žymių TODO-patikrinti: ${todo})`);
  return { todo };
}

(async () => {
  const res = { data: dataChecks() };
  await new Promise((r) => srv.listen(PORT, () => { PORT = srv.address().port; r(); }));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { try { localStorage.clear(); if (window.N && N.LS) N.LS.set('nk-ui-version', 'builder'); } catch (e) {} });
  await pg.click('#start [data-act="templates"]'); await pg.waitForTimeout(800); // E1.3: šablonų sąrašas – per „Pradėti nuo šablono“
  await (await pg.$('[data-tpl="seimos-100"]')).click();
  await pg.waitForTimeout(1500);

  // --- 2. Savybių testai (variklis naršyklėje, tikra sąmata) ---
  console.log('2. Savybių testai');
  const P = await pg.evaluate(() => {
    const S = N.Schedule, p = N.App.p, e = N.estimate(p);
    const out = {};
    const Y = new Date().getFullYear() + 1;
    const m0 = (m) => new Date(Y, m, 1).getTime();
    // a) pridėjus kietėjimo / džiūvimo laukimą pabaiga niekada neatsiranda anksčiau
    let cases = 0, viol = [];
    for (const system of ['frame', 'masonry']) for (const winter of [false, true]) {
      const ctx = S.prepare(p, e, { system, mit: { winter } });
      const n = ctx.stages.length;
      for (let m = 0; m < 12; m++) for (let seed = 1; seed <= 12; seed++) {
        const st = m0(m), cal = S.calendar(st);
        const pick = (seed * 7 + m) % n, add = 1 + ((seed * 13 + m * 5) % 30);
        const wa = new Array(n).fill(0); wa[pick] = add;
        for (const mode of ['det', 'rnd']) {
          const mk = (w) => S.run(ctx, st, mode === 'det' ? { cal, waitAdd: w } : { cal, r: (function (s) { let a = s >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(seed * 1000 + m), noise: true, sample: true, risks: false, waitAdd: w });
          const a = mk(null).finish, bb = mk(wa).finish;
          cases++;
          if (bb < a) viol.push({ system, winter, m, seed, mode, stage: ctx.stages[pick].id, add, a, b: bb });
        }
      }
    }
    out.curing = { cases, viol: viol.slice(0, 5), nviol: viol.length };
    // storesnis lyginamasis sluoksnis – pabaiga ne anksčiau
    let sviol = 0, scases = 0;
    for (const system of ['frame', 'masonry']) for (let m = 0; m < 12; m++) {
      let prev = -1;
      for (const cm of [0, 3, 4, 5, 6, 8]) { const f = S.run(S.prepare(p, e, { system, screedCm: cm }), m0(m), {}).finish; scases++; if (f < prev) sviol++; prev = f; }
    }
    out.screed = { cases: scases, viol: sviol, d4: S.screedDays(4, N.SCHEDULE_DATA), d5: S.screedDays(5, N.SCHEDULE_DATA), d6: S.screedDays(6, N.SCHEDULE_DATA) };
    // b) mūrinis namas, pradėtas lapkritį be žiemos priemonių, visada baigiamas vėliau nei pradėtas balandį
    const rngF = (s) => { let a = s >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    let nc = 0, nviol = [], durN = 0, durA = 0;
    const DAY = 864e5;
    for (const heating of [true, false]) {
      const ctx = S.prepare(p, e, { system: 'masonry', mit: { winter: false, heating } });
      for (let seed = 0; seed <= 200; seed++) {
        const det = seed === 0;
        const o = (s) => (det ? {} : { r: rngF(s), noise: true, sample: true, risks: true });
        const apr = m0(3), nov = m0(10);
        const fa = S.run(ctx, apr, o(seed)).finish, fn = S.run(ctx, nov, o(seed)).finish;
        const endA = apr + fa * DAY, endN = nov + fn * DAY;
        nc++;
        durA += fa; durN += fn;
        if (!(fn > fa && endN > endA)) nviol.push({ heating, seed, fa, fn });
      }
    }
    out.novApr = { cases: nc, viol: nviol.slice(0, 5), nviol: nviol.length, meanApr: Math.round(durA / nc), meanNov: Math.round(durN / nc) };
    // žiemos priemonės sutrumpina lapkričio pradžią
    const cNo = S.prepare(p, e, { system: 'masonry', mit: { winter: false } }), cYes = S.prepare(p, e, { system: 'masonry', mit: { winter: true } });
    out.winter = { no: S.run(cNo, m0(10), {}).finish, yes: S.run(cYes, m0(10), {}).finish, costNo: Math.round(S.run(cNo, m0(10), {}).cost), costYes: Math.round(S.run(cYes, m0(10), {}).cost) };
    // c) Monte Karlo greitis ir d) P90 ≥ P50
    const mc = [];
    for (const system of ['frame', 'masonry']) for (const m of [0, 3, 6, 10]) {
      const ctx = S.prepare(p, e, { system });
      const times = [];
      let r;
      for (let k = 0; k < 5; k++) { r = S.monteCarlo(ctx, m0(m), 500, 11 + k); times.push(r.ms); }
      times.sort((a, b) => a - b);
      mc.push({ system, m, first: Math.round(times[0]), med: Math.round(times[2]), max: Math.round(times[4]), p50: r.p50.cal, p90: r.p90.cal, c50: Math.round(r.p50.cost), c90: Math.round(r.p90.cost), ok: r.p90.cal >= r.p50.cal && r.p90.cost >= r.p50.cost && r.p90.date >= r.p50.date });
    }
    out.mc = mc;
    // e) mokėjimai: etapų kainos iš sąmatos = 100 % sąmatos sumos
    out.pay = ['frame', 'masonry'].map((system) => {
      const ctx = S.prepare(p, e, { system });
      const mapped = ctx.stages.filter((s) => !s.notInEst).reduce((a, s) => a + s.mapped, 0);
      return { system, mapped: Math.round(mapped), total: Math.round(e.subtotal != null ? e.subtotal : e.total), pct: (mapped / (e.subtotal != null ? e.subtotal : e.total)) * 100, /* T33/V2-E1: grafikas skirsto sąmatą be priedų (etapas extras – iš grafiko) */ shares: ctx.stages.reduce((a, s) => a + s.src.paymentShare, 0) + (system === 'frame' && !ctx.mit.n50mid ? 0.5 : 0), extraNotInEst: Math.round(ctx.stages.filter((s) => s.notInEst).reduce((a, s) => a + s.mapped, 0)) };
    });
    // f) etapų rinkinys pagal sienų konstrukciją, ploto mastelis
    const p2 = JSON.parse(JSON.stringify(p)); p2.exterior.structure = 'SIE-04';
    const p3 = JSON.parse(JSON.stringify(p)); p3.exterior.structure = 'SIE-02';
    const cF = S.prepare(p2, e), cM = S.prepare(p3, e), c260 = S.prepare(p, e, { area: 260 });
    out.sys = { frame: cF.system + ':' + cF.stages[0].id, masonry: cM.system + ':' + cM.stages[0].id, scale260: c260.scale, scale130: S.prepare(p, e, { area: 130 }).scale, k10_260: c260.stages.find((s) => s.id === 'M11').dur.mode };
    // greitai džiūstantis sluoksnis: džiūvimas ≤ 14 d., pabaiga ne vėlesnė, kaina + 5 T/m² × rinka 1,1
    out.qs = ['frame', 'masonry'].map((system) => {
      const a = S.prepare(p, e, { system }), b2 = S.prepare(p, e, { system, mit: { quickscreed: true } });
      const sid = system === 'frame' ? 'K09' : 'M09';
      const res = [];
      for (let m = 0; m < 12; m++) res.push([S.run(a, m0(m), {}).finish, S.run(b2, m0(m), {}).finish]);
      return { system, cm: a.screedCm, waitA: a.stages.find((s) => s.id === sid).wait.mode, waitB: b2.stages.find((s) => s.id === sid).wait.mode, never: res.every(([x, y]) => y <= x), gain: Math.round(res.reduce((acc, [x, y]) => acc + x - y, 0) / 12), dCost: Math.round(b2.stages.reduce((acc, s) => acc + s.base, 0) - a.stages.reduce((acc, s) => acc + s.base, 0)), expect: Math.round(5 * a.area * N.Core.PriceBook.market.price) };
    });
    // xlsx „Etapai“: 2 modelis (P50 / P90), senas – atsarginis
    const sheetTxt = () => new TextDecoder().decode(N.XLSX.build(p)); // ZIP be glaudinimo – XML matomas tekste
    const x2 = sheetTxt();
    const sdx = N.SCHEDULE_DATA; N.SCHEDULE_DATA = null;
    let x1 = '';
    try { x1 = sheetTxt(); } finally { N.SCHEDULE_DATA = sdx; }
    out.xlsx = { m2: /Pabaiga \(P90\)/.test(x2) && /Monte Karlo: 500 scenarijų/.test(x2) && /M01|K01/.test(x2), old: /Darbo dienos be švenčių/.test(x1) && !/Pabaiga \(P90\)/.test(x1), stored: /Pabaiga \(P50\)/.test(x2) };
    // g) senas API nepakeistas
    const pl = S.plan(e.stages, m0(3), { events: true, seed: 'x' });
    const g = S.gantt({ startDate: m0(3), stages: pl.stages }, null), cf = S.cash({ startDate: m0(3), stages: pl.stages });
    out.legacy = { n: pl.stages.length, total: pl.total, keys: pl.stages.map((s) => s.key).join(','), shape: pl.stages.every((s) => 'key' in s && 'days' in s && 'cost' in s && 'start' in s && 'end' in s), gantt: g.startsWith('<svg'), cash: cf.svg.startsWith('<svg') && cf.max > 0, sumCost: Math.round(pl.stages.reduce((a, s) => a + s.cost, 0)), estTotal: Math.round(e.total) };
    // h) sezonų taisyklės: šlapias lauko etapas nevyksta šaltomis dienomis be priemonių
    const ctx = S.prepare(p, e, { system: 'masonry', mit: { winter: false, heating: false } });
    const x = S.run(ctx, m0(10), { detail: true });
    const cal = x.cal;
    let coldWork = 0;
    x.stages.filter((s) => s.rule === 'wet-outdoor' || s.rule === 'wet-indoor').forEach((s) => { for (let c = s.start; c < s.finish; c++) if (!cal.we[c] && cal.t[c] < 5 && c === s.start) coldWork++; });
    out.season = { coldStarts: coldWork, m02start: x.stages.find((s) => s.id === 'M02').start, m02month: new Date(cal.start + x.stages.find((s) => s.id === 'M02').start * DAY).getMonth() + 1 };
    return out;
  });
  res.P = P;
  chk(P.curing.nviol === 0, `kietėjimo laukimas: ${P.curing.cases} atvejų (karkasas/mūras × su/be žiemos priemonių × 12 mėn. × 12 sėklų × deterministinis/atsitiktinis) – pabaiga niekada ne anksčiau ${P.curing.nviol ? JSON.stringify(P.curing.viol) : ''}`);
  chk(P.screed.viol === 0 && P.screed.d4 === 28 && P.screed.d5 === 42 && P.screed.d6 === 56, `lyginamasis sluoksnis: 4 cm = ${P.screed.d4} d., 5 cm = ${P.screed.d5} d., 6 cm = ${P.screed.d6} d.; storesnis – niekada ne anksčiau (${P.screed.cases} atvejų)`);
  chk(P.novApr.nviol === 0, `mūrinis be žiemos priemonių: lapkritį pradėtas visada baigiamas vėliau nei balandį (${P.novApr.cases} scenarijų su rizikomis, ±3 °C ir PERT; vid. ${P.novApr.meanNov} vs ${P.novApr.meanApr} kal. d.) ${P.novApr.nviol ? JSON.stringify(P.novApr.viol) : ''}`);
  chk(P.winter.yes < P.winter.no && P.winter.costYes > P.winter.costNo, `žiemos priemonės (lapkritis, mūras): ${P.winter.no} → ${P.winter.yes} kal. d., kaina ${P.winter.costNo} → ${P.winter.costYes} T`);
  const mcMed = Math.max(...P.mc.map((m) => m.med)), mcMax = Math.max(...P.mc.map((m) => m.max));
  chk(mcMed < 300, `Monte Karlo 500 scenarijų: mediana ≤ ${mcMed} ms, blogiausias ${mcMax} ms (< 300 ms; 8 konfigūracijos × 5 kartai)`);
  chk(P.mc.every((m) => m.ok), 'P90 ≥ P50 (data ir kaina) visose konfigūracijose');
  P.mc.forEach((m) => console.log(`    ${m.system} ${m.m + 1} mėn.: P50 ${m.p50} d. / ${m.c50} T, P90 ${m.p90} d. / ${m.c90} T; ${m.med} ms (maks. ${m.max})`));
  chk(P.pay.every((x) => Math.abs(x.pct - 100) < 0.01 && Math.abs(x.shares - 100) < 1e-9), 'mokėjimai: sąmatos dalis etapuose = 100 % (' + P.pay.map((x) => `${x.system} ${x.pct.toFixed(3)} %, + ne sąmatoje ${x.extraNotInEst} T`).join('; ') + ')');
  chk(P.sys.frame === 'frame:K01' && P.sys.masonry === 'masonry:M01', 'etapų rinkinys pagal sienas: SIE-04 → K, SIE-02 → M');
  chk(P.qs.every((q) => q.cm === 5 && q.waitA === 42 && q.waitB === 14 && q.never && q.gain > 0 && q.dCost === q.expect), 'greitai džiūstantis sluoksnis (5 cm): ' + P.qs.map((q) => `${q.system} džiūsta ${q.waitA} → ${q.waitB} d., pabaiga vid. ${q.gain} kal. d. anksčiau, niekada ne vėliau, +${q.dCost} T`).join('; '));
  chk(P.xlsx.m2 && P.xlsx.old, `Excel „Etapai“: 2 modelis su P50 / P90 datomis; be duomenų – senas modelis`);
  chk(Math.abs(P.sys.scale130 - 1) < 1e-9 && Math.abs(P.sys.scale260 - Math.pow(2, 0.8)) < 1e-9, `ploto mastelis (260/130)^0,8 = ${P.sys.scale260.toFixed(3)}; M11 ${P.sys.k10_260.toFixed(1)} d.d.`);
  chk(P.legacy.shape && P.legacy.gantt && P.legacy.cash && P.legacy.n > 5 && P.legacy.sumCost > 0, `senas API plan/gantt/cash veikia (${P.legacy.n} etapai, ${P.legacy.total} d.d.)`);
  chk(P.season.coldStarts === 0 && P.season.m02month >= 4 && P.season.m02month <= 5, `lapkritį be priemonių pamatai pradedami tik ${P.season.m02month} mėn. (dienos vidurkis ≥ +5 °C)`);

  // --- 3. Sąsaja: šablonas → Statyba → priemonės → simuliacija ×20 → pabaiga ---
  console.log('3. Sąsaja');
  await pg.click('#steps li[data-step="build"]');
  await pg.waitForTimeout(1000);
  const ui1 = await pg.evaluate(() => ({ mc: !!document.querySelector('.simmc'), p50: (document.querySelector('.mc-p50') || {}).textContent, p90: (document.querySelector('.mc-p90') || {}).textContent, ms: +(document.querySelector('.simmc') || { dataset: {} }).dataset.mcMs, mits: document.querySelectorAll('[data-simmit]').length, prl: document.querySelectorAll('.prl').length, gantt: !!document.querySelector('svg.gantt.gantt2'), cash: !!document.querySelector('svg.cash'), screed: document.querySelectorAll('[data-simscreed]').length }));
  chk(ui1.mc && ui1.p50 && ui1.p90, `P50 ${ui1.p50}, P90 ${ui1.p90} (skydelyje MC ${ui1.ms} ms)`);
  chk(ui1.mits === 12 && ui1.prl > 5, `priemonių jungikliai su kaina: ${ui1.mits}; pilkų žymių „prielaida“: ${ui1.prl}`);
  chk(ui1.gantt && ui1.cash, 'Ganto diagrama ir mokėjimai pagal mėnesius rodomi');
  await pg.screenshot({ path: path.join(OUT, 'simuliacija.png') });
  // lapkritis be priemonių → įjungus žiemos priemones P50 ne vėlesnis
  const mon = await pg.evaluate(() => { const now = new Date(); return (10 - now.getMonth() + 12) % 12; });
  const monBtn = await pg.$(`[data-simmon="${mon}"]`);
  if (monBtn) { await monBtn.click(); await pg.waitForTimeout(400); }
  const before = await pg.evaluate(() => N.App.simModel(N.App.simStartDate()).mc.p50.cal);
  await pg.click('[data-simmit="winter"]');
  await pg.waitForTimeout(500);
  const after = await pg.evaluate(() => ({ p50: N.App.simModel(N.App.simStartDate()).mc.p50.cal, on: N.App.simOpts().mit.winter, checked: document.querySelector('[data-simmit="winter"]').checked, rev: N.App.p._rev }));
  chk(after.on && after.checked && after.p50 <= before, `„Žiemos priemonės“ (lapkritis): P50 ${before} → ${after.p50} kal. d.`);
  await pg.click('[data-simscreed="4"]');
  await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => N.App.simOpts().screedCm === 4 && document.querySelector('[data-simscreed="4"]').classList.contains('pri')), 'lyginamojo sluoksnio storis keičiamas (4 cm)');
  const w0 = await pg.evaluate(() => N.App.wallet.spent || 0);
  await pg.click('[data-act="simstart"]');
  await pg.waitForTimeout(300);
  await pg.click('[data-simspeed="20"]');
  await pg.waitForTimeout(3000);
  const run1 = await pg.evaluate(() => ({ model: N.App.p.sim.model, day: N.App.p.sim.day, speed: N.App.p.sim.speed, st: N.App.p.sim.status, locked: N.App.locked, clock: (document.querySelector('.clock') || {}).textContent }));
  chk(run1.model === 2 && run1.speed === 20 && run1.day > 0 && run1.st === 'running' && run1.locked, `simuliacija vyksta ×20: ${run1.clock}`);
  await (await pg.$('#panel')).screenshot({ path: path.join(OUT, 'simuliacija-vyksta.png') });
  // pagreitintas laikas: swiftshader lėtina setInterval, todėl likusį laiką „prasukame“ tais pačiais tick()
  const fin = await pg.evaluate(async () => {
    const A = N.App;
    let k = 0;
    while (A.p.sim.status === 'running' && k < 20000) { A._simT = performance.now() - 100; A.tick(); k++; if (k % 200 === 0) await new Promise((r) => setTimeout(r, 0)); }
    if (A.p.sim.status === 'paused') { A.p.sim.status = 'running'; while (A.p.sim.status === 'running' && k < 40000) { A._simT = performance.now() - 100; A.tick(); k++; } }
    const sim = A.p.sim;
    return { st: sim.status, ticks: k, day: sim.day, total: sim.total, spent: Math.round(sim.spent), log: sim.log.length, paid: Object.keys(sim.paid).length, n: sim.stages.length, h2: (document.querySelector('#pb h2') || {}).textContent, locked: A.locked, wallet: A.wallet.spent, cost: sim.cost };
  });
  chk(fin.st === 'done' && fin.paid === fin.n && !fin.locked && /pastatytas/.test(fin.h2 || ''), `pabaiga: ${fin.h2}, ${Math.ceil(fin.day)} d.d., apmokėti ${fin.paid}/${fin.n} etapai, išleista ${fin.spent} €, žurnale ${fin.log} įrašai`);
  chk(Math.abs(fin.wallet - w0 - fin.spent) < 2, `biudžeto režimas: išleista eurais sutampa su statybų išlaidomis (${Math.round(fin.wallet - w0)} €), statyba nestabdoma`);
  // senos (1 modelio) išsaugotos simuliacijos suderinamumas
  await pg.click('[data-act="simreset"]'); await pg.waitForTimeout(300);
  await pg.click('dialog [value="yes"]').catch(() => {}); await pg.waitForTimeout(300);
  const leg = await pg.evaluate(() => {
    const A = N.App, sd = N.SCHEDULE_DATA;
    N.SCHEDULE_DATA = null; // senas kelias
    A.simStart();
    const m = A.p.sim.model;
    N.SCHEDULE_DATA = sd;
    let k = 0;
    A.wallet.balance += 1e7;
    while (A.p.sim.status === 'running' && k < 40000) { A.tick(); k++; }
    return { model: m, st: A.p.sim.status, html: !!document.querySelector('.tl'), ticks: k };
  });
  chk(leg.model === undefined && leg.st === 'done', `sena simuliacija (be 2 modelio) veikia iki pabaigos (${leg.ticks} žingsnių)`);
  await pg.click('[data-act="simreset"]'); await pg.waitForTimeout(300);
  await pg.click('dialog [value="yes"]').catch(() => {}); await pg.waitForTimeout(300);
  // karkasinis namas sąsajoje
  const fr = await pg.evaluate(() => { const A = N.App; A.p.exterior.structure = 'SIE-04'; A.changed(); A.renderPanel(); const M = A.simModel(A.simStartDate()); return { sys: M.ctx.system, n: M.plan.stages.length, first: M.plan.stages[0].key, txt: document.getElementById('pb').textContent.includes('Karkasinis namas') }; });
  chk(fr.sys === 'frame' && fr.first === 'K01' && fr.txt, `karkasinis namas: ${fr.n} etapai nuo ${fr.first}`);
  // --- 4. Vienas trukmės šaltinis (auditas A): sąmata, „Statybos“, PDF (pilnas ir trumpas), Excel – ta pati P50 reikšmė ---
  console.log('4. Vienas trukmės šaltinis, prielaidų žymės, laukimo priežastis');
  await pg.evaluate(() => { const A = N.App; A.p.exterior.structure = 'SIE-01'; A.changed(); A.simMon = (11 - new Date().getMonth() + 12) % 12; A.simOptsSave(); });
  await pg.click('#steps li[data-step="cost"]'); await pg.waitForTimeout(800);
  const dCost = await pg.evaluate(() => (document.querySelector('#pb .kpi-dur b') || {}).textContent || '');
  await pg.click('#steps li[data-step="build"]'); await pg.waitForTimeout(800);
  const one = await pg.evaluate(async () => {
    const A = N.App, p = A.p, f = N.buildForecast(p), m50 = N.fmtMonths(f.m50);
    const fmtD = (d) => new Date(d).toLocaleDateString(N.LOCALE, { year: 'numeric', month: 'long', day: 'numeric' });
    const build = (document.querySelector('#pb .kpi-dur b') || {}).textContent || '', endTxt = (document.querySelector('#pb .simend') || {}).textContent || '';
    const pbHTML = document.getElementById('pb').innerHTML;
    const xl = new TextDecoder().decode(N.XLSX.build(p));
    // PDF tekstas: jsPDF text() perimamas
    await N._pdfLib.loadPdf();
    const J = window.jspdf.jsPDF, got = [];
    window.jspdf.jsPDF = function (...a) { const d = new J(...a), o = d.text; d.text = function (txt, ...x) { got.push([].concat(txt).join(' ')); return o.call(this, txt, ...x); }; return d; };
    let full = '', client = '';
    try {
      await N.exportPDF(p, null, { galerija: false, planai: false, apdaila: false, fasadai: false, pjuviai: false, isklotines: false, mazgai: false, samata: true, normos: false, inzinerija: false });
      full = got.splice(0).join('\n');
      await N.exportClientPDF(p, null, {});
      client = got.splice(0).join('\n');
    } catch (e) { full = full || 'KLAIDA ' + e.message; } finally { window.jspdf.jsPDF = J; }
    return { m50, m90: N.fmtMonths(f.m90), p50: fmtD(f.p50.date), build, endTxt, xl: xl.includes(N.durText(f, true)), full: full.includes(m50 + ' m'), fullN: (full.match(new RegExp(m50.replace(',', '[,.]') + ' m', 'g')) || []).length, client: client.includes(m50), old91: /≈ \d+ mėn\.\)?$/.test(full), todo: /TODO/.test(pbHTML), prl: (pbHTML.match(/prielaida – tikslinama/g) || []).length };
  });
  chk(dCost.includes(one.m50) && one.build.includes(one.m50) && one.endTxt.includes(one.p50), `trukmė vienoda: sąmata „${dCost}“, „Statybos“ „${one.build}“, pabaiga apie ${one.p50} = P50`);
  chk(one.full && one.client && one.xl, `PDF (pilnas – ${one.fullN} vietose, trumpas) ir Excel rodo tą pačią P50 trukmę ${one.m50} mėn. (P90 ${one.m90} mėn.)`);
  chk(!one.todo && one.prl > 5, `sąsajoje nėra „TODO“, prielaidos – „prielaida – tikslinama“ (${one.prl} žymės)`);
  // gruodžio pradžia be žiemos priemonių: matoma laukimo priežastis, galima įjungti žiemos priemones ir praleisti laukimą
  const wt = await pg.evaluate(async () => {
    const A = N.App, o = A.simOpts();
    o.mit = Object.assign({}, o.mit, { winter: false }); A.simOptsSave();
    A.wallet.balance += 1e7;
    A.simStart();
    const sim = A.p.sim, k0 = sim.stages.find((s) => s.key === 'M02');
    // iki leidimo pabaigos – „Laukiama leidimo“
    A._simT = performance.now() - 100; A.tick(); A.simPatch(); A.renderPanel();
    const permit = (document.querySelector('.simwait') || {}).dataset ? document.querySelector('.simwait').dataset.wait : null;
    // po paruošiamųjų – laukiama šilumos
    sim.day = sim.stages.find((s) => s.key === 'M01').end + 1; A._simSig = null; A.renderPanel();
    const cold = document.querySelector('.simwait') && document.querySelector('.simwait').dataset.wait;
    const txt = (document.querySelector('.simwait') || {}).textContent || '';
    const btn = !!document.querySelector('[data-simwinter]');
    document.querySelector('[data-simwinter]').click();
    const k1 = A.p.sim.stages.find((s) => s.key === 'M02');
    const winterOn = !!(A.p.sim.opts.mit.winter);
    // greitis: ×1 – darbo diena per ≤ 1 s (laikas pagal tikrą laiką)
    A.p.sim.speed = 1; const d0 = A.p.sim.day; A._simT = performance.now() - 1000; A.tick();
    const perSec = A.p.sim.day - d0;
    // praleisti laukimą
    let skip = null;
    A._simSig = null; A.renderPanel();
    const sb = document.querySelector('[data-simskip]');
    if (sb) { const dd = A.p.sim.day; sb.click(); skip = A.p.sim.day - dd; }
    return { permit, cold, txt, btn, before: k0.start, after: k1.start, winterOn, perSec, skip };
  });
  chk(wt.permit === 'permit' && wt.cold === 'cold' && /≥ \+5 °C/.test(wt.txt) && wt.btn, `gruodžio pradžia: „${wt.txt.split('.')[0]}“, mygtukas „Įjungti žiemos priemones“`);
  chk(wt.winterOn && wt.after < wt.before, `įjungus žiemos priemones statybų eigoje pamatai prasideda anksčiau: ${Math.round(wt.before)} → ${Math.round(wt.after)} d. d.`);
  chk(wt.perSec >= 0.99, `×1: ${wt.perSec.toFixed(2)} darbo d. per sekundę (laikas pagal tikrą laiką)`);
  chk(wt.skip == null || wt.skip > 0, `„Praleisti laukimą“ perkelia laikrodį (+${wt.skip == null ? 0 : Math.round(wt.skip)} d. d.)`);
  await pg.click('[data-act="simreset"]'); await pg.waitForTimeout(300);
  await pg.click('dialog [value="yes"]').catch(() => {}); await pg.waitForTimeout(300);
  res.one = one; res.wait = wt; res.dCost = dCost;
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 5).join(' | '));

  res.ui = { ui1, before, after, run1, fin, leg };
  fs.writeFileSync(path.join(OUT, 'simuliacija.json'), JSON.stringify(res, null, 1));
  await b.close();
  srv.close();
  console.log(`SIMULIACIJA: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
