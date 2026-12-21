/* STATYB 10 ratas: mokėjimų grafikas (app/js/statyb-mokejimai.js). Tikrinama: mokėjimų suma = sąmatos suma (etapų vertės iš KAINŲ grafiko), kiekvieno etapo
   avansas + mokėjimas už darbus + sulaikyta suma = etapo vertė; avansas medžiagoms mokamas „užsakyti iki“ dieną (pristatymo terminai – KAINŲ taisyklė),
   už darbus – tik po patikros (9 rato punktai); taisyklės keičiamos; žymėjimas „apmokėta“; mėnesių srautas; CSV ir PDF; projekto papildomai nerašo
   (nei p.schedule, nei p.orders), sąmatos nekeičia; paprastoje versijoje nėra; EN išversta. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); });
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const LT = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/;

async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  const origin = 'http://localhost:' + srv.address().port;
  await pg.goto(origin + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.payPlan && N.Statyb.qc && N.Builder && N.Schedule, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(2000);
  const snap = () => pg.evaluate(() => { const c = JSON.parse(JSON.stringify(N.App.p)); delete c.updated; delete c._rev; return JSON.stringify(c); });
  const nums = () => pg.evaluate(() => { const p = N.App.p, e = N.Norms.energy(p); return JSON.stringify([N.estimate(p, { extras: false }).total, N.estimate(p).total, e.cls, +e.C1.toFixed(6)]); });
  const p0 = await snap(), n0 = await nums();

  /* ---------- 1) planas: sumos, šaltiniai, projektas nerašomas ---------- */
  const D = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, keys0 = Object.keys(p).join(), P = S.payPlan(p), est = N.estimate(p), G = S.progress(p), sum = (a, f) => a.reduce((x, y) => x + f(y), 0);
    const K = N.Builder.buy({ plan: G.sim, e: G.est }), kWin = K.find((x) => /Langai/.test(x.stage)), kRoof = K.find((x) => /Stogas/.test(x.stage));
    const st = (k) => P.stages.find((s) => s.kind === k), days = (a, c) => Math.round((new Date(c) - new Date(a)) / 864e5);
    return { keys: Object.keys(p).join() === keys0, sched: 'schedule' in p, orders: 'orders' in p, statyb: 'statyb' in p, total: P.total, est: est.total, cost: G.cost, pays: sum(P.pays, (x) => x.amount), months: sum(P.months, (m) => m.total), parts: P.adv + P.work + P.ret, ret: P.ret,
      stageOk: P.stages.every((s) => Math.abs(s.adv + s.work + s.ret - s.cost) < 0.01 && s.adv >= 0 && s.work >= 0), nSt: P.stages.length, nG: G.stages.length, sorted: P.pays.every((x, i) => i === 0 || P.pays[i - 1].date <= x.date), ids: new Set(P.pays.map((x) => x.id)).size === P.pays.length,
      mat: P.mat, estM: sum(est.lines.filter((l) => l.m > 0.005 && l.tag !== 'extras'), (l) => l.m), matUn: G.matUn, found: st('found'), win: st('openings'), roof: st('roof'), prep: st('prep'), kWin: kWin && kWin.lead, kRoof: kRoof && kRoof.lead,
      winLead: days(st('openings').order, st('openings').d0), roofLead: days(st('roof').order, st('roof').d0), foundLead: days(st('found').order, st('found').d0), advPays: P.pays.filter((x) => x.kind === 'adv').every((x) => x.date === P.stages.find((s) => s.key === x.stage).order),
      workF: P.pays.find((x) => x.id === st('found').key + ':work'), retP: P.pays.find((x) => x.id === 'ret'), term: days(st('found').d1, P.pays.find((x) => x.id === st('found').key + ':work').date), end: P.end, opts: P.opts, advice: P.advice,
      mFirst: P.months[0].ym, mN: P.months.length, mSpan: (() => { const [a, c] = [P.months[0].ym, P.months[P.months.length - 1].ym].map((s) => s.split('-').map(Number)); return (c[0] - a[0]) * 12 + c[1] - a[1] + 1; })(), cum: P.months[P.months.length - 1].cum, vcum: P.months[P.months.length - 1].valueCum, ahead: P.months.some((m) => m.cum > m.valueCum + 1) }; });
  chk(D.keys && !D.sched && !D.orders && !D.statyb && (await snap()) === p0, 'planas tik skaito: projekte neatsiranda nei p.schedule, nei p.orders, nei p.statyb', D);
  chk(Math.abs(D.total - D.est) < 1 && Math.abs(D.total - D.cost) < 0.01 && Math.abs(D.pays - D.total) < 0.01 && Math.abs(D.months - D.total) < 0.01 && Math.abs(D.parts - D.total) < 0.01 && D.stageOk && D.nSt === D.nG && D.sorted && D.ids,
    `mokėjimų suma = sąmatos suma (${Math.round(D.total)} €); kiekviename iš ${D.nSt} etapų avansas + už darbus + sulaikyta = etapo vertė; mokėjimai surikiuoti pagal datą`, [D.total, D.est, D.pays, D.months]);
  chk(Math.abs(D.ret - D.total * 0.05) < 0.01 && D.retP && Math.abs(D.retP.amount - D.ret) < 0.01 && D.retP.date >= D.end && D.opts.adv === 100 && D.opts.ret === 5 && D.opts.term === 7 && D.term === 7, `numatytos taisyklės: sulaikoma 5 % (${Math.round(D.ret)} €) iki statybų pabaigos, terminas 7 d. po etapo, avansas – 100 % medžiagų vertės`, [D.ret, D.retP, D.term]);
  chk(Math.abs(D.mat - D.estM) < 0.01 && D.matUn === 0 && D.found.mat > 1000 && D.found.adv > 1000 && D.prep.mat < D.found.mat && D.advPays, `medžiagų vertė = sąmatos medžiagų suma (${Math.round(D.mat)} €), priskirta etapui, kuriame naudojama (pamatų medžiagos – pamatų etape); avansas mokamas „užsakyti iki“ dieną`, [D.mat, D.estM, D.found.mat, D.prep.mat]);
  chk(D.winLead === D.kWin && D.roofLead === D.kRoof && D.winLead > D.roofLead && D.roofLead > D.foundLead && D.foundLead >= 3, `pristatymo terminai – iš KAINŲ pirkimų sąrašo taisyklės: langai ${D.winLead} d., stogas ${D.roofLead} d., pamatai ${D.foundLead} d. iki etapo pradžios`, [D.winLead, D.kWin, D.roofLead, D.kRoof]);
  chk(D.workF && D.workF.ready === false && /po patikros \(atlikta 0 iš \d+\)/.test(D.workF.cond) && D.retP.ready === false && /po baigiamųjų patikrų/.test(D.retP.cond), 'mokėjimas už darbus – tik po patikros: kol etapo patikros nepažymėtos, „mokėti po patikros (atlikta 0 iš …)“', [D.workF, D.retP]);
  chk(D.mN === D.mSpan && D.mN >= 6 && Math.abs(D.cum - D.total) < 0.01 && Math.abs(D.vcum - D.total) < 1 && D.ahead, `mėnesių srautas: ${D.mN} mėnesių be tarpų nuo ${D.mFirst}, kaupiamai = visa suma; šalia – atliktų darbų vertė (yra mėnesių, kai sumokėta daugiau nei padaryta – avansai)`, [D.mN, D.mSpan, D.cum, D.vcum]);
  chk(/ne sutarties sąlygos/.test(D.advice) && /ne teisinė ar finansinė konsultacija/.test(D.advice) && /pasitarkite su technine priežiūra/.test(D.advice), 'patarimas: ne sutarties sąlygos, ne teisinė ar finansinė konsultacija – pasitarkite su technine priežiūra', D.advice);

  /* ---------- 2) taisyklių keitimas ---------- */
  const O = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, P0 = S.payPlan(p), f0 = P0.pays.find((x) => /:work$/.test(x.id) && P0.stages.find((s) => s.key === x.stage).kind === 'found');
    S.paySet(p, { ret: '10', adv: 50, term: 14 }); const P1 = S.payPlan(p), f1 = P1.pays.find((x) => x.id === f0.id), st = JSON.stringify(p.statyb.pay);
    S.paySet(p, { ret: 50, adv: 250, term: -5 }); const P2 = S.payPlan(p).opts;
    S.paySet(p, { ret: 5, adv: 100, term: 7 }); return { ret1: P1.ret, tot: P1.total, adv0: P0.adv, adv1: P1.adv, work0: P0.work, work1: P1.work, sum1: P1.adv + P1.work + P1.ret, d0: f0.date, d1: f1.date, st, P2, clean: !('statyb' in p), mat: P1.mat }; });
  chk(Math.abs(O.ret1 - O.tot * 0.1) < 0.01 && O.adv1 < O.adv0 && Math.abs(O.adv1 - O.mat * 0.5) < 1 && O.work1 > O.work0 - (O.ret1 - O.tot * 0.05) - 1 && Math.abs(O.sum1 - O.tot) < 0.01 && Math.round((new Date(O.d1) - new Date(O.d0)) / 864e5) === 7 && O.st === '{"adv":50,"ret":10,"term":14}',
    'taisyklės keičiamos: sulaikoma 10 %, avansas 50 % medžiagų, terminas 14 d. – sumos ir datos perskaičiuojamos, bendra suma ta pati', O);
  chk(O.P2.ret === 20 && O.P2.adv === 100 && O.P2.term === 0 && O.clean, 'ribos: sulaikoma ≤ 20 %, avansas ≤ 100 %, terminas ≥ 0; grąžinus numatytas reikšmes projekte nieko nelieka', O.P2);

  /* ---------- 3) langas: žymėjimas, patikros, eksportas ---------- */
  await pg.evaluate(() => N.Statyb.open(N.App, 'pay')); await pg.waitForTimeout(600);
  const U0 = await pg.evaluate(() => { const el = document.querySelector('.statyb'); return { tab: [...el.querySelectorAll('[role="tab"]')].some((x) => x.dataset.tab === 'pay' && x.textContent.trim() === 'Mokėjimai'), rows: el.querySelectorAll('[data-pay-t] tbody tr').length, buy: el.querySelectorAll('[data-pay-buy] tbody tr').length, months: el.querySelectorAll('[data-pay-m] tbody tr').length, chart: !!el.querySelector('[data-pay-chart] rect'), note: el.querySelector('[data-pay-note]').textContent,
    flags: el.querySelectorAll('[data-pay-t] .st-flag').length, okFlags: el.querySelectorAll('[data-pay-t] .st-flag.ok').length, h3: [...el.querySelectorAll('h3')].map((x) => x.textContent), inputs: ['payAdv', 'payRet', 'payTerm'].map((k) => el.querySelector(`[data-sx="${k}"]`).value).join('|'), left: el.querySelector('[data-pay-left]').textContent, todo: /TODO/.test(el.innerText) }; });
  chk(U0.tab && U0.rows >= 20 && U0.buy >= 8 && U0.months === D.mN && U0.chart && U0.inputs === '100|5|7' && U0.h3.length === 3 && U0.flags >= 12 && U0.okFlags === 0 && !U0.todo && /ne sutarties sąlygos/.test(U0.note) && /pasitarkite su technine priežiūra/.test(U0.note),
    `skirtukas „Mokėjimai“: ${U0.rows} mokėjimų, medžiagų pirkimas (${U0.buy} etapai), mėnesių lentelė ir diagrama; įspėjimas „ne sutarties sąlygos“`, U0);
  const today = await pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  const fk = await pg.evaluate(() => N.Statyb.payPlan(N.App.p).stages.find((s) => s.kind === 'found').key);
  await pg.click(`.statyb [data-sx="payPaid"][data-id="${fk}:adv"]`); await pg.waitForTimeout(500);
  await pg.click(`.statyb [data-sx="payPaid"][data-id="${fk}:work"]`); await pg.waitForTimeout(500);
  const U1 = await pg.evaluate((fk) => { const el = document.querySelector('.statyb'), p = N.App.p, P = N.Statyb.payPlan(p), r = (id) => el.querySelector(`[data-pay="${id}"]`); return { pay: p.statyb && p.statyb.pay, paid: P.paid, exp: P.pays.filter((x) => x.stage === fk && x.kind !== 'ret').reduce((a, x) => a + x.amount, 0), left: P.left, total: P.total, warnW: !!r(fk + ':work').querySelector('[data-pay-warn]'), warnA: !!r(fk + ':adv').querySelector('[data-pay-warn]'), date: r(fk + ':adv').querySelector('label span').textContent, paidTxt: el.querySelector('[data-pay-paid]').textContent }; }, fk);
  chk(U1.pay && U1.pay.paid[fk + ':adv'] === today && U1.pay.paid[fk + ':work'] === today && Math.abs(U1.paid - U1.exp) < 0.01 && Math.abs(U1.left - (U1.total - U1.paid)) < 0.01 && U1.date === today, 'pažymėjus „apmokėta“ – projekte įrašoma data, suvestinėje „Apmokėta“ ir „Liko mokėti“ perskaičiuojama', U1);
  chk(U1.warnW && !U1.warnA, 'apmokėjus už darbus be atliktų patikrų rodoma „apmokėta be patikros“ (avansui – ne)', U1);
  // visos pamatų patikros atliktos → „galima mokėti“
  const U2 = await pg.evaluate(async (fk) => { const S = N.Statyb, A = N.App, p = A.p; S.qc(p).stages.find((s) => s.key === fk).items.forEach((i) => S.qcSet(p, i.id, true, '2027-04-20')); A.commit(); S.repaint(); await new Promise((r) => setTimeout(r, 500)); const el = document.querySelector('.statyb'), row = el.querySelector(`[data-pay="${fk}:work"]`), P = S.payPlan(p), w = P.pays.find((x) => x.id === fk + ':work');
    const lk = el.querySelector('[data-st="tab"][data-tab="qc"].lnk'); lk.click(); await new Promise((r) => setTimeout(r, 500)); const tab = document.querySelector('.statyb [role="tab"][aria-selected="true"]').dataset.tab; S.open(A, 'pay'); await new Promise((r) => setTimeout(r, 400));
    return { ready: w.ready, cond: w.cond, ok: !!row.querySelector('.st-flag.ok'), warn: !!row.querySelector('[data-pay-warn]'), ret: P.pays.find((x) => x.id === 'ret').ready, tab }; }, fk);
  chk(U2.ready && U2.cond === 'patikros atliktos' && U2.ok && !U2.warn && !U2.ret && U2.tab === 'qc', 'pažymėjus visas etapo patikras (skirtukas „Kontrolė“) – „patikros atliktos – galima mokėti“, įspėjimas dingsta; sulaikyta suma – tik po visų patikrų', U2);
  chk((await nums()) === n0, 'mokėjimų žymėjimas ir taisyklės nekeičia sąmatos ir energinės klasės', [n0, await nums()]);
  const X = await pg.evaluate(async () => { const S = N.Statyb, p = N.App.p, got = [], d0 = S.download; S.download = (name, data, type) => { got.push({ name, type, size: data && data.size != null ? data.size : String(data).length }); };
    const cells = S.payCSV(p).replace(/^\ufeff/, '').split('\r\n').map((ln) => (ln.match(/"((?:[^"]|"")*)"/g) || []).map((c) => c.slice(1, -1).replace(/""/g, '"')));
    document.querySelector('.statyb [data-sx="payCsv"]').click(); await new Promise((r) => setTimeout(r, 300)); document.querySelector('.statyb [data-sx="payPdf"]').click();
    for (let i = 0; i < 100 && got.length < 2; i++) await new Promise((r) => setTimeout(r, 200));
    S.download = d0;
    const out = [], doc = { addPage() {}, setFont() {}, setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() {}, text(t) { out.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } };
    const pages = S.payPdfPages(doc, p, null), blob = await S.payPdf(p), head = new Uint8Array(await blob.slice(0, 5).arrayBuffer()), P = S.payPlan(p);
    return { cells, got, out, pages, size: blob.size, magic: String.fromCharCode(...head), last: S.payPdf.last, n: P.pays.length, nb: P.buy.length, nm: P.months.length, total: Math.round(P.total), paid: Math.round(P.paid) }; });
  const hd = (t) => X.cells.findIndex((r) => r[0] === t), iPay = hd('Data'), iBuy = hd('Etapas'), iMon = hd('Mėnuo'), tot = X.cells.find((r) => r[2] === 'IŠ VISO');
  chk(iPay === 0 && iBuy > X.n && iMon > iBuy && X.cells[0].join('|') === 'Data|Etapas|Mokėjimas|Suma, €|Sąlyga|Apmokėta' && iBuy - iPay - 3 === X.n && iMon - iBuy - 2 === X.nb && tot && +tot[3] === X.total && +tot[5] === X.paid && X.cells.filter((r) => r[5] && /^\d{4}-\d\d-\d\d$/.test(r[5])).length === 2 && X.cells.some((r) => /^Taisyklės: avansas 100 %/.test(r[0] || '')) && X.cells.some((r) => /pasitarkite su technine priežiūra/.test(r[0] || '')),
    `CSV: ${X.n} mokėjimų su sąlyga ir apmokėjimo data, medžiagų pirkimas (${X.nb}), mėnesių srautas (${X.nm}); iš viso ${X.total} €, apmokėta ${X.paid} €`, [iPay, iBuy, iMon, tot]);
  chk(X.got.length === 2 && /mokėjimų grafikas\.csv$/.test(X.got[0].name) && /mokėjimų grafikas\.pdf$/.test(X.got[1].name) && X.got[1].type === 'application/pdf' && X.magic === '%PDF-' && X.size > 12000 && X.last.pages >= 3 && X.pages >= 3,
    `PDF ir CSV atsisiunčiami (PDF ${X.last.pages} lapai, sukurta naršyklėje)`, [X.got, X.size, X.last]);
  chk(X.out.includes('Mokėjimų grafikas') && X.out.includes('Medžiagų pirkimas pagal pristatymo terminus') && X.out.includes('Grynųjų srautas per mėnesius') && X.out.includes('Parašas') && X.out.includes('Užsakyti iki') && X.out.some((t) => /patikros atliktos - galima mokėti/.test(t)) && X.out.some((t) => /mokėti po patikros \(atlikta 0 iš/.test(t)) && X.out.some((t) => /pasitarkite su technine priežiūra/.test(t)),
    'PDF turinys: mokėjimų grafikas su sąlygomis ir vieta parašui, medžiagų pirkimas, mėnesių srautas, patarimas', X.out.slice(0, 6));

  /* ---------- 4) versijos, atžymėjimas ---------- */
  const V = await pg.evaluate(async (fk) => { const S = N.Statyb, A = N.App, p = A.p; document.getElementById('dlg').close('ok'); N.UIStart.setVersion('simple', true); await new Promise((r) => setTimeout(r, 500)); const hid = getComputedStyle(document.querySelector('#menu [data-m="statyb"]')).display, kept = Object.keys(p.statyb.pay.paid).length; N.UIStart.setVersion('builder', true); await new Promise((r) => setTimeout(r, 400));
    S.payMark(p, fk + ':adv', false); S.payMark(p, fk + ':work', false); const bad = S.payMark(p, 'nera:work', true); S.qc(p).stages.find((s) => s.key === fk).items.forEach((i) => S.qcSet(p, i.id, false)); A.commit(); return { hid, kept, bad, statyb: 'statyb' in p }; }, fk);
  chk(V.hid === 'none' && V.kept === 2 && V.bad === false && !V.statyb && (await snap()) === p0 && (await nums()) === n0, 'paprastoje versijoje mokėjimų nematyti, žymėjimai išlieka; atžymėjus viską projektas grįžta į pradinę būseną; nežinomas mokėjimas nerašomas', V);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await pg.close();

  /* ---------- 5) EN ---------- */
  const pe = await b.newPage({ viewport: { width: 1440, height: 900 } }); const e2 = []; pe.on('pageerror', (e) => e2.push(e.message));
  await pe.addInitScript(() => { try { localStorage.setItem('nk-lang', 'en'); } catch (e) { /* testas */ } });
  await pe.goto(origin + '/'); await pe.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.payPlan, null, { timeout: 60000 });
  await pe.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pe.waitForTimeout(2000);
  const EN = await pe.evaluate(async () => { const S = N.Statyb; S.open(N.App, 'pay'); await new Promise((r) => setTimeout(r, 600)); const el = document.querySelector('.statyb');
    const out = [], doc = { addPage() {}, setFont() {}, setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() {}, text(t) { out.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } }; S.payPdfPages(doc, N.App.p, null);
    return { tab: [...el.querySelectorAll('[role="tab"]')].find((x) => x.dataset.tab === 'pay').textContent.trim(), text: el.innerText, attrs: [...el.querySelectorAll('[aria-label],[title]')].flatMap((x) => [x.getAttribute('aria-label') || '', x.getAttribute('title') || '']).join(' | ') + [...el.querySelectorAll('svg title')].map((x) => x.textContent).join(' | '), csv: S.payCSV(N.App.p), pdf: out.join(' | ') }; });
  chk(EN.tab === 'Payments' && /A proposed schedule, not contract terms/.test(EN.text) && /Consult your technical supervisor before paying/.test(EN.text) && /Advance for materials/.test(EN.text) && /pay after the checks \(0 of \d+ done\)/.test(EN.text) && /Order by/.test(EN.text) && /Monthly cash flow/.test(EN.text) && /Release of retentions/.test(EN.text) && !LT.test(EN.text) && !LT.test(EN.attrs),
    'EN: skirtukas „Payments“ išverstas visas (mokėjimai, sąlygos, pirkimas, mėnesių srautas, įspėjimas)', [EN.text.slice(0, 300), (EN.attrs.match(/[^|]*[ąčęėįšųūž][^|]*/i) || [])[0]]);
  chk(/"Date";"Stage";"Payment";"(Amount|Sum), €";"Condition";"Paid"/.test(EN.csv) && /"Month";"Advances for materials, €"/.test(EN.csv) && !LT.test(EN.csv) && /Payment schedule/.test(EN.pdf) && /Monthly cash flow/.test(EN.pdf) && !LT.test(EN.pdf) && !e2.length, 'EN: CSV ir PDF tekstai angliški; be klaidų', [(EN.csv.match(/[^"]*[ąčęėįšųūž][^"]*/i) || [])[0], (EN.pdf.match(/[^|]*[ąčęėįšųūž][^|]*/i) || [])[0], e2]);
  await b.close(); srv.close();
  console.log(bad ? `STATYB MOKĖJIMAI: KLAIDA ${bad}` : `STATYB MOKĖJIMAI: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
srv.listen(0, () => run().catch((e) => { console.error(e); process.exit(1); }));
