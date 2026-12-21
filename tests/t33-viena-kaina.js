/* T33 / T41 / € dokumentuose – vienas kainos šaltinis (agentas S2).
   1) N.Price.summary(p): bazinė kaina = sąmatos suma, priedai pavadinti ir su suma, bazinė + priedai = statybos kaina TIKSLIAI,
      statybos kaina = „Statybos“ grafiko etapų kainų suma (tiek mokama statybų žaidime be netikėtumų); P50 / P90 – Monte Karlo;
   2) 3 šablonai: kiekviena rodoma kaina (sąmatos ir „Statybos“ skydelių DOM, kliento PDF, pilnas PDF – pdftotext, XLSX) lygi
      summary bazinei, statybos kainai, P50 ar P90; skydeliuose ir dokumentuose eilutė „Bazinė kaina X + priedai Y = Z“;
   3) savininko sprendimas: sąmata, PDF ir XLSX – eurais, be „ T“ valiutos ir „1 T = 1 €“; žaidimo piniginė – tereriais (T);
   4) statybininko pasiūlymas (kaina užsakovui ir vidinė kalkuliacija) – ta pati funkcija su antkainiu, bazinė + priedai = kaina;
   5) T41: mėnesiai visur su 1 skaitmeniu po kablelio (N.fmtMonths), skydeliuose ir PDF nėra „14 mėn.“ be dešimtųjų.
   Paleidimas: node tests/t33-viena-kaina.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const TPL = (process.env.TPL || 'seimos-100,su-garazu-120,kubas-160').split(',');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't33-'));
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
const norm = (s) => String(s || '').replace(/[   ]/g, ' ');
const money = (v) => Math.round(v).toLocaleString('lt-LT').replace(/[  ]/g, ' ') + ' €';
const pdfText = (b64, name) => { const f = path.join(TMP, name + '.pdf'); fs.writeFileSync(f, Buffer.from(b64, 'base64')); return norm(execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' })); };
const flat = (s) => s.replace(/\s+/g, ' ');
// „ T“ valiuta: skaičius, tarpas ir T (ne žodžio pradžia), arba „1 T = 1 €“, arba tereriai
const BAD_T = /\d[ ]?T(?![\wĄČĘĖĮŠŲŪŽąčęėįšųūž])|1 T = 1 €|tereri/;
// € sumos tekste: „180 689 €“
const sums = (s) => [...norm(s).matchAll(/(?<![\w,.])(\d{1,3}(?: \d{3})+|\d{4,}) €(?!\/| už)/g)].map((m) => +m[1].replace(/ /g, ''));
const monthsBad = (s) => (flat(s).match(/(?<![\d,])\d+ mėn\./g) || []);

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1200);
  await pg.waitForFunction(() => window.N && N.App && N.Price && N.PriceUnc, null, { timeout: 30000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

  // T41: viena apvalinimo taisyklė
  const fm = await pg.evaluate(() => ({ a: N.fmtMonths(14), b: N.fmtMonths(14.04), c: N.fmtMonths(15.25), d: N.durText({ m50: 14, m90: 15 }, true), money: N.fmtMoney(1234567), ter: N.fmtTer(1234567), t: N.fmtT(5) }));
  chk(fm.a === '14,0' && fm.b === '14,0' && fm.c === '15,3' && /14,0 mėn\. \(P50\), iki 15,0 mėn\./.test(fm.d), 'T41: N.fmtMonths – visada 1 skaitmuo po kablelio (14 → „14,0“)', fm);
  chk(/€$/.test(fm.money) && / T$/.test(fm.ter) && /€$/.test(fm.t), 'pinigai dokumentams – N.fmtMoney (€), žaidimo balansas – N.fmtTer (T); N.fmtT = €', [fm.money, fm.ter, fm.t]);

  const report = [];
  for (const id of TPL) {
    const r = await pg.evaluate(async (id) => {
      const A = N.App;
      A.newFromTemplate(id); A.p.ui = Object.assign({}, A.p.ui, { version: 'builder' }); A.p._rev = (A.p._rev || 0) + 1; await new Promise((r) => setTimeout(r, 600));
      A.setStep('cost'); A.normsOpen = false; A.renderPanel();
      const S = N.Price.summary(A.p), e = N.estimate(A.p), M = A.simModel(A.simStartDate());
      const pb = document.querySelector('#pb'), pr = pb.querySelector('.price1');
      const cost = { big: pb.querySelector('.big b').textContent, eq: (pr && pr.querySelector('.pr-eq') || {}).textContent, rows: pr ? [...pr.querySelectorAll('.pr-l > div')].map((d) => [d.className, d.querySelector('span').textContent, d.querySelector('b').textContent]) : [], range: (pr && pr.querySelector('.pr-r') || {}).textContent || '', bars: [...pb.querySelectorAll('.bar em')].map((x) => x.textContent), hasExtras: [...pb.querySelectorAll('.bar span')].some((x) => x.textContent === 'Priedai pagal statybų grafiką'), dur: (pb.querySelector('.kpi-dur') || {}).textContent || '', txt: pb.innerText, top: (() => { const pu = pb.querySelector('.punc'); if (!pu) return null; const r = document.createRange(); r.setStart(pb, 0); r.setEndBefore(pu); return r.toString(); })() /* E1.3: paprastoje versijoje kainų patikimumo blokas paslėptas – viršus iki jo pagal DOM */, eqText: N.Price.eqText(S) };
      A.setStep('build'); A.renderPanel();
      const bb = document.querySelector('#pb'), bp = bb.querySelector('.price1');
      const build = { kpi: (bb.querySelector('.kpi .hi b') || {}).textContent, p50: (bb.querySelectorAll('.simmc em')[0] || {}).textContent, p90: (bb.querySelectorAll('.simmc em')[1] || {}).textContent, eq: (bp && bp.querySelector('.pr-eq') || {}).textContent, total: bp && +bp.dataset.total, wallet: [...bb.querySelectorAll('.kpi > div')].map((d) => d.textContent).find((x) => /tereri/.test(x)) || '', dur: (bb.querySelector('.kpi-dur') || {}).textContent || '', txt: bb.innerText };
      const b64 = async (blob) => { const ab = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < ab.length; i += 8192) s += String.fromCharCode.apply(null, ab.subarray(i, i + 8192)); return btoa(s); };
      let cli = null, full = null;
      try { cli = await b64(await N.exportClientPDF(A.p, null, {})); } catch (er) { cli = 'ERR ' + er.message; }
      N._pdfFast = true;
      try { full = await b64(await N.exportPDF(A.p, null, { kind: 'full', planai: false, samata: true, normos: false, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false })); } catch (er) { full = 'ERR ' + er.message; } finally { N._pdfFast = false; }
      const xl = new TextDecoder().decode(N.XLSX.build(A.p));
      const xl0 = e.lines.filter((l) => l.stage === 'extras');
      return { S, estTotal: e.total, sub: e.subtotal, xN: xl0.length, xSum: xl0.reduce((a, l) => a + l.t, 0), xOk: xl0.every((l) => l.qty > 0 && l.unit && l.b && l.b.f && Math.abs(l.t - l.qty * l.unitPrice) < 1e-6), nStages: M.plan.stages.length, mcRaw50: M.mc.p50.cost, mcRaw90: M.mc.p90.cost, totM: e.totalM, totD: e.totalD, estSh: e.estShare, uncEst: e.lines.filter((l) => N.PriceUnc.status(l) === 'est').reduce((a, l) => a + l.t, 0) / e.total, stagesSum: M.plan.stages.reduce((a, s) => a + s.cost, 0), mcP50: Math.round(M.mc.p50.cost), mcP90: Math.round(M.mc.p90.cost), cost, build, cli, full, xl, bal: document.querySelector('#bal').textContent };
    }, id);
    const S0 = r.S, R0 = Math.round;
    // N.Core.Price.summary – pilnu tikslumu; rodoma – suapvalinta tik per N.Core.money
    const S = Object.assign({}, S0, { base: R0(S0.base), total: R0(S0.total), p50: R0(S0.p50), p90: R0(S0.p90), addSum: R0(S0.addSum), adds: S0.adds.map((a) => Object.assign({}, a, { amount: R0(a.amount) })) });
    const allowed = new Set([R0(r.totM), R0(r.totD), S.base, S.total, S.p50, S.p90, Math.abs(S.addSum), ...S.adds.map((a) => Math.abs(a.amount))].concat(S0.unc ? [R0(S0.unc.lo), R0(S0.unc.hi)] : []));
    const sumAdds = S0.adds.reduce((a, x) => a + x.amount, 0);
    chk(Math.abs(S0.total - r.estTotal) < 1e-9 && Math.abs(S0.base - r.sub) < 1e-9 && Math.abs(S0.base + sumAdds - S0.total) < 1e-6 && Math.abs(r.xSum - sumAdds) < 1e-6 && r.xN > 0 && r.xOk, `${id}: viena suma – sąmata ${S0.total.toFixed(2)} = tarpinė suma ${S0.base.toFixed(2)} + ${r.xN} priedų eilučių etape „extras“ (kiekis × vieneto kaina, pagrindimas) ${sumAdds.toFixed(2)}`, S.adds.map((a) => a.key + ' ' + a.amount).join(', '));
    chk(Math.abs(r.estSh - r.uncEst) < 1e-9, `${id}: preliminarių kainų dalis – viena taisyklė (estimate.estShare = GRK-06 būsena „įvertinimas“: ${(r.estSh * 100).toFixed(1)} %); fiksuoto „±10 %“ nebėra`);
    chk(Math.abs(S0.total - r.stagesSum) <= r.nStages * 0.5 && S0.p50 === r.mcRaw50 && S0.p90 === r.mcRaw90 && S.p50 > 0 && S.p90 >= S.p50, `${id}: sąmatos suma = „Statybos“ etapų kainų suma ${r.stagesSum} (žaidime apvalinama etapais, ≤ ${r.nStages} × 0,5 €); P50 ${S.p50} / P90 ${S.p90} – Monte Karlo`);
    // sąmatos skydelis
    const C = r.cost, rowNum = (x) => +x.replace(/\D/g, '');
    // K (kritikas 4 a): sąmatos skydelyje „Iš viso“ eilutės nebėra (N.Price.html total:false) – suma rodoma didžiuoju skaičiumi viršuje (C.big)
    const tot = C.rows.length === S.adds.length + 2, R = tot ? C.rows.slice(0, -1) : C.rows;
    const rowsOk = (tot || C.rows.length === S.adds.length + 1) && rowNum(C.rows[0][2]) === S.base && (!tot || rowNum(C.rows[C.rows.length - 1][2]) === S.total) && S.adds.every((a, i) => rowNum(C.rows[i + 1][2]) === Math.abs(a.amount))
      && Math.abs(R.reduce((a, x) => a + (/^\s*−/.test(x[1]) ? -1 : 1) * rowNum(x[2]), 0) - S.total) <= R.length * 0.5;
    chk(norm(C.big) === money(S.total) && norm(C.eq) === norm(C.eqText) && /^Sąmata be priedų [\d ]+ € [+−] priedai pagal grafiką [\d ]+ € = [\d ]+ €$/.test(norm(C.eq)) && rowsOk && norm(C.range).includes('P50 ' + money(S.p50)) && norm(C.range).includes('P90 ' + money(S.p90)), `${id}: sąmatos skydelis – ${norm(C.big)}, „${norm(C.eq)}“, ${C.rows.length} eil., P50/P90`);
    // viršutinėje dalyje (iki „Pagal etapus“) kitos sumos – tik medžiagos/darbai ir kaina už m² (ne kainos variantai)
    const topTxt = flat(norm(C.top != null ? C.top : C.txt.split('Patikrintos kainos')[0]));
    const topSums = sums(topTxt), topOther = topSums.filter((v) => !allowed.has(v));
    chk(!topOther.length && topSums.length >= 6, `${id}: sąmatos viršuje visos € sumos – iš N.Price (ir medžiagos / darbai – bazinės kainos dalys), ${topSums.length} sumų`, topOther);
    // apvalinama tik rodant: Σ rodomų etapų sumų (su „Priedai pagal statybų grafiką“) ir rodoma suma skiriasi ≤ eilučių skaičius × 0,5 €
    const barSum = C.bars.reduce((a, x) => a + rowNum(x), 0);
    chk(C.bars.length > 3 && C.hasExtras && Math.abs(barSum - S.total) <= C.bars.length * 0.5, `${id}: Σ rodomų etapų (${C.bars.length}, su priedų etapu) ${barSum} vs suma ${S.total} – skirtumas ${Math.abs(barSum - S.total)} € ≤ ${C.bars.length} × 0,5 €`);
    const wl = norm(C.txt).replace(/Jūsų tererių: [\d ]+ T/, '');
    chk(!BAD_T.test(wl) && /Jūsų tererių: [\d ]+ T/.test(norm(C.txt)), `${id}: sąmatos skydelis – be „ T“ valiutos (piniginė – T)`, (wl.match(BAD_T) || [])[0]);
    // „Statybos“ skydelis
    const B = r.build;
    chk(norm(B.kpi) === money(S.total) && norm(B.p50) === money(S.p50) && norm(B.p90) === money(S.p90) && Math.round(B.total) === S.total && norm(B.eq) === norm(C.eq), `${id}: „Statybos“ skydelis – statybos kaina ${norm(B.kpi)}, P50 ${norm(B.p50)}, P90 ${norm(B.p90)}, ta pati eilutė „bazinė + priedai“`);
    const bt = norm(B.txt).replace(/[\d ]+ T\s*jūsų tereriai/, '');
    chk(/[\d ]+ T/.test(norm(B.wallet)) && !BAD_T.test(bt.replace(/sumokama tereriais/, '')), `${id}: „Statybos“ – kainos eurais, piniginė „${norm(B.wallet).replace(/\s+/g, ' ').trim()}“`, (bt.match(BAD_T) || [])[0]);
    chk(/ T$/.test(norm(r.bal)), `${id}: žaidimo piniginė viršuje – tereriais (${norm(r.bal)})`);
    const durs = flat(norm(C.dur + ' ' + B.dur));
    chk(/≈ \d+,\d mėn\./.test(durs) && /P90 – \d+,\d mėn\./.test(durs) && !monthsBad(C.txt + B.txt).length, `${id}: T41 trukmė skydeliuose su 1 skaitmeniu po kablelio (${flat(norm(C.dur)).trim()})`, monthsBad(C.txt + B.txt));
    // kliento PDF
    if (/^ERR/.test(r.cli)) chk(false, `${id}: kliento PDF`, r.cli);
    else {
      const tx = pdfText(r.cli, id + '-client'), ft = flat(tx), ss = sums(tx);
      const has = (v) => ft.includes(money(v));
      chk(has(S.total) && has(S.base) && has(S.p50) && has(S.p90) && ft.includes(flat(norm(C.eq))) && !/±10 %|tūkst\. €|Kaina nuo–iki/.test(ft), `${id}: kliento PDF – statybos kaina, „bazinė + priedai“, P50/P90; be „±10 %“ ir „tūkst. €“`);
      const other = ss.filter((v) => !allowed.has(v));
      chk(!other.length, `${id}: kliento PDF – visos € sumos iš N.Price (${ss.length} sumų)`, other);
      chk(!BAD_T.test(ft) && !monthsBad(tx).length && /\d+,\d mėn\. \(P50\)/.test(ft), `${id}: kliento PDF – be „ T“, trukmė su 1 skaitmeniu po kablelio`, (ft.match(BAD_T) || monthsBad(tx))[0]);
    }
    // pilnas PDF (viršelis, suvestinė, sąmata)
    if (/^ERR/.test(r.full)) chk(false, `${id}: pilnas PDF`, r.full);
    else {
      const tx = pdfText(r.full, id + '-full'), ft = flat(tx);
      const cover = ft, sam = ft;
      chk(cover.includes('STATYBOS KAINA') && cover.includes(money(S.total)) && cover.includes(flat(norm(C.eq))) && sam.includes('Tarpinė suma (sąmata be priedų) ' + money(S.base)) && sam.includes('Priedai pagal statybų grafiką') && new RegExp('Iš viso (≈ [\\d,]+ mėn\\. )?' + money(S.total)).test(sam) && sam.includes('P50 ' + money(S.p50)), `${id}: pilnas PDF – viršelis ${money(S.total)}; sąmatoje etapas „Priedai pagal statybų grafiką“, tarpinė suma ${money(S.base)}, iš viso ${money(S.total)}, P50`);
      chk(!BAD_T.test(ft) && !monthsBad(tx).length, `${id}: pilnas PDF – be „ T“ valiutos ir „1 T = 1 €“, mėnesiai su 1 skaitmeniu po kablelio`, (ft.match(BAD_T) || monthsBad(tx))[0]);
    }
    // XLSX
    const xl = norm(r.xl), vs = [...xl.matchAll(/<v>(-?[\d.]+)<\/v>/g)].map((m) => +m[1]), cellNum = (v) => vs.some((x) => Math.abs(x - v) < 0.01);
    chk(cellNum(S0.base) && cellNum(S0.total) && cellNum(S0.p50) && cellNum(S0.p90) && S0.adds.every((a) => cellNum(a.amount)) && /GRF-/.test(xl) && xl.includes(flat(norm(C.eq)).replace(/&/g, '&amp;')) && !BAD_T.test(xl.replace(/<[^>]+>/g, ' ')), `${id}: XLSX – tarpinė suma, priedai (ir eilutės GRF-*), suma, P50/P90 tos pačios; be „ T“`);
    report.push({ id, S });
  }

  // B7: sąmata deterministinė – grafiko pradžia ir priemonės yra projekto duomenys (p.schedule), ne UI būsena ar šiandienos data
  const det = await pg.evaluate(async () => {
    const A = N.App;
    A.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 400));
    const fresh = () => N.normalize(JSON.parse(JSON.stringify(A.p))); // nauja kopija – be talpyklų
    const t0 = N.estimate(fresh()).total, hadSched = !!A.p.schedule;
    A.setStep('build'); A.renderPanel(); A.simOpts(); // atidarytas „Statybos“ skydelis
    const t1 = N.estimate(fresh()).total, tA = A.est().total;
    const RD = Date, off = 200 * 864e5;
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } }
    window.Date = FD;
    let t2; try { t2 = N.estimate(fresh()).total; } finally { window.Date = RD; }
    const tpl = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build()), def = N.Core.Price.startOf(tpl);
    A.simMon = 4; // pradžios mygtukas – rašo p.schedule.start
    const st = A.p.schedule && A.p.schedule.start, t3 = N.estimate(fresh()).total, saved = JSON.parse(JSON.stringify(A.p)).schedule;
    A.simMon = 0; A.setStep('cost'); A.renderPanel();
    return { t0, t1, tA, t2, t3, st, saved: saved && saved.start, hadSched, def: new Date(def).toISOString().slice(0, 10), chk: N.SCHEDULE_DATA.checkedAt };
  });
  chk(det.t0 === det.t1 && det.t1 === det.tA && det.t0 === det.t2, `B7: ta pati suma prieš ir po „Statybos“ skydelio (${det.t0.toFixed(2)}) ir „po 200 dienų“ (${det.t2.toFixed(2)}); pradžia nenurodyta → grafiko duomenų data ${det.chk}`, det);
  chk(det.st && det.saved === det.st && det.t3 !== det.t0, `B7: pradžios mygtukas rašo p.schedule.start (${det.st}), išsaugoma su projektu, suma pasikeičia (${det.t0.toFixed(0)} → ${det.t3.toFixed(0)})`);

  // statybininko pasiūlymas: ta pati funkcija su antkainiu
  const pro = await pg.evaluate(async () => {
    const A = N.App, P = N.Pro;
    const save = JSON.stringify(P.s);
    P.s.on = true; P.s.markup = 15; P.s.company = 'UAB Bandymas';
    A.p._rev++; A.setStep('cost'); A.normsOpen = false; A.renderPanel();
    const S = N.Price.summary(A.p), Sc = N.Price.summary(A.p, { cp: (v) => P.client(v) });
    const blk = [...document.querySelectorAll('#pb h2')].find((h) => h.textContent === 'Statybininkui');
    const box = blk ? blk.parentElement : null;
    const hi = box ? box.querySelector('.kpi .hi b').textContent : '', eq = box ? (box.querySelector('.pro-eq') || {}).textContent : '';
    const b64 = async (blob) => { const ab = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < ab.length; i += 8192) s += String.fromCharCode.apply(null, ab.subarray(i, i + 8192)); return btoa(s); };
    const opt = { kind: 'full', planai: false, samata: true, normos: false, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false };
    const fT0 = N.fmtT, fM0 = N.fmtMoney, uncMid = N.fmtMoney(N.PriceUnc.summary(N.estimate(A.p)).total, { markup: 15 });
    N._pdfFast = true;
    let cl = null, co = null;
    try { cl = await b64(await N.exportPDF(A.p, null, Object.assign({ offer: 'client' }, opt))); co = await b64(await N.exportPDF(A.p, null, Object.assign({ offer: 'cost' }, opt))); } catch (e) { cl = cl || 'ERR ' + e.message; co = co || 'ERR ' + e.message; } finally { N._pdfFast = false; }
    const fmtSame = N.fmtT === fT0 && N.fmtMoney === fM0;
    const xl = new TextDecoder().decode(N.XLSX.build(A.p));
    P.s = JSON.parse(save); A.p._rev++; A.renderPanel();
    return { S, Sc, hi, eq, eqC: N.Price.eqText(Sc), cl, co, xl, fmtSame, uncMid, mk: N.fmtMoney(100, { markup: 15 }) };
  });
  const Sc = pro.Sc, S0 = pro.S;
  chk(Math.abs(Sc.base + Sc.adds.reduce((a, x) => a + x.amount, 0) - Sc.total) < 1e-6 && Math.abs(Sc.total - S0.total * 1.15) < 1e-6 && norm(pro.hi) === money(Sc.total) && norm(pro.eq).includes(norm(pro.eqC)), `statybininkas: kaina užsakovui ${Sc.base} + priedai ${Sc.addSum} = ${Sc.total} (antkainis 15 %), skydelyje ta pati`);
  if (!/^ERR/.test(pro.cl) && !/^ERR/.test(pro.co)) {
    const cl = flat(pdfText(pro.cl, 'pro-client')), co = flat(pdfText(pro.co, 'pro-cost'));
    chk(cl.includes(money(Sc.total)) && cl.includes(money(Sc.base)) && cl.includes(flat(norm(pro.eqC))) && !cl.includes('Savikaina') && !BAD_T.test(cl), `komercinis pasiūlymas PDF – užsakovui: bazinė ${money(Sc.base)} + priedai = ${money(Sc.total)}, be savikainos ir „ T“`);
    chk(pro.fmtSame && pro.mk === '115 €' && cl.includes('Intervalas') && cl.includes(norm(pro.uncMid)), `antkainis – aiškiu parametru N.fmtMoney(v, {markup}) (100 → ${pro.mk}); globalus N.fmtT nekeičiamas, GRK-06 lapas užsakovui su antkainiu (${norm(pro.uncMid)})`);
    chk(co.includes(money(S0.total)) && co.includes(money(S0.base)) && co.includes(money(Sc.total)) && !BAD_T.test(co), `vidinė kalkuliacija PDF – savikaina ${money(S0.base)} → ${money(S0.total)}, užsakovui ${money(Sc.total)}`);
  } else chk(false, 'statybininko PDF', [pro.cl.slice(0, 80), pro.co.slice(0, 80)]);
  chk([...pro.xl.matchAll(/<v>(-?[\d.]+)<\/v>/g)].some((m) => Math.abs(+m[1] - Sc.total) < 0.01), 'statybininko XLSX – statybos kaina užsakovui', Sc.total);
  // žiemos pradžia su žiemos priemonėmis: priedas „Žiemos priemonės“, tapatybė vis tiek tiksli; „Statybos“ skydelis rodo tą pačią sumą
  const wi = await pg.evaluate(() => {
    const A = N.App, o = A.simOpts(), now = new Date(), k = [0, 1, 2, 3, 4, 5, 6, 7, 8].find((j) => new Date(now.getFullYear(), now.getMonth() + j, 1).getMonth() === 10);
    const save = { mit: Object.assign({}, o.mit), start: o.start };
    o.mit.winter = true; A.simMon = k; A.simOptsSave();
    const S = N.Price.summary(A.p), st = A.simModel(A.simStartDate()).plan.stages.reduce((a, s) => a + s.cost, 0);
    A.setStep('build'); A.renderPanel();
    const kpi = (document.querySelector('#pb .kpi .hi b') || {}).textContent;
    o.mit = save.mit; o.start = save.start; A.simOptsSave(); A.setStep('cost'); A.renderPanel();
    return { S, st, kpi };
  });
  const W0 = wi.S, wAdd = W0.adds.find((a) => a.key === 'winter');
  chk(wAdd && wAdd.amount > 0 && Math.abs(W0.base + W0.adds.reduce((a, x) => a + x.amount, 0) - W0.total) < 1e-6 && Math.abs(W0.total - wi.st) <= 13 * 0.5 && norm(wi.kpi) === money(W0.total), `pradžia lapkritį su žiemos priemonėmis: ${W0.adds.map((a) => a.key + ' ' + Math.round(a.amount)).join(', ')} → ${W0.total} („Statybos“: ${norm(wi.kpi)})`);
  // Pro.apply keičia N.PRICES vietoje be _rev++ → sąmata ir kainos santrauka vis tiek perskaičiuojamos (N.PRICES_REV)
  const ap = await pg.evaluate(() => {
    const A = N.App, P = N.Pro, save = JSON.stringify(P.s);
    const S0 = N.Price.summary(A.p), l = A.est().lines.find((x) => x.src === 'sheet' && x.t > 1000), pr = N.PRICES[l.id];
    P.s.on = true; P.s.markup = 0; P.s.overrides = { [l.id]: { m: (pr.m || 0) * 2 + 10, d: pr.d } }; P.apply();
    const S1 = N.Price.summary(A.p), fresh = N.estimate(A.p).subtotal, st1 = A.simModel(A.simStartDate()).plan.stages.reduce((a, s) => a + s.cost, 0);
    P.s = JSON.parse(save); P.apply();
    const S2 = N.Price.summary(A.p);
    return { id: l.id, b0: S0.base, b1: S1.base, fresh, b2: S2.base, t1: S1.total, st1 };
  });
  chk(Math.abs(ap.b1 - ap.fresh) < 1e-6 && Math.abs(ap.b1 - ap.b0) > 1 && Math.abs(ap.b2 - ap.b0) < 1e-6 && Math.abs(ap.t1 - ap.st1) <= 13 * 0.5, `savi įkainiai (Pro.apply be _rev) – kaina perskaičiuota: ${ap.id} ${ap.b0} → ${ap.b1} → atstatyta ${ap.b2}`, ap);
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));

  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  report.forEach(({ id, S }) => console.log(`  ${id}: bazinė ${S.base} | ${S.adds.map((a) => a.name + ' ' + a.amount).join(' | ')} | = ${S.total} | P50 ${S.p50} P90 ${S.p90}`));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `T33 VIENA KAINA: OK ${out.length}/${out.length}` : `T33 VIENA KAINA: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
