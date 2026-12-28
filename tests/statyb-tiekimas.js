/* STATYB 11 ratas: medžiagų užsakymo ir pristatymo grafikas, statybvietės logistika (app/js/statyb-tiekimas.js). Tikrinama: kiekvienam etapui – ką ir kada
   užsakyti (užsakyti iki ≤ pristatyti ≤ reikia), vertė = sąmatos medžiagų suma, terminai – Kainų taisyklė arba tipiniai, VISI pažymėti „patikrinta: ne“,
   kol neįrašytas tiekėjo terminas; sandėliavimo vieta sklype (ne ant namo, ne ant privažiavimo), sunkvežimio kelias nuo gatvės, krano siekis; CSV ir PDF;
   projekto papildomai nerašo, sąmatos nekeičia; paprastoje versijoje nėra; EN išversta. listen(0). */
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
  await pg.goto(origin + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.supply && N.Statyb.siteLogistics && N.Builder && N.Orders, null, { timeout: 60000 });
  const load = async (t) => { await pg.evaluate((t) => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('builder', true); N.App.newFromTemplate(t); }, t); await pg.waitForTimeout(1800); };
  await load('seimos-100');
  const snap = () => pg.evaluate(() => { const c = JSON.parse(JSON.stringify(N.App.p)); delete c.updated; delete c._rev; return JSON.stringify(c); });
  const nums = () => pg.evaluate(() => { const p = N.App.p, e = N.Norms.energy(p); return JSON.stringify([N.estimate(p, { extras: false }).total, N.estimate(p).total, e.cls, +e.C1.toFixed(6)]); });
  await pg.evaluate(() => { if (N.App.simOpts) N.App.simOpts(); }); // e1228: numatytąjį p.schedule įrašo KAINŲ simui.js (simOpts) vos parodžius kainos skydelį – įrašoma prieš momentinę kopiją, kad testas matuotų tik STATYB modulius
  const p0 = await snap(), n0 = await nums();

  /* ---------- 1) grafikas ---------- */
  const D = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, sched0 = JSON.stringify(p.schedule), keys0 = Object.keys(p).join(), Q = S.supply(p), est = N.estimate(p), G = S.progress(p), sum = (a, f) => a.reduce((x, y) => x + f(y), 0), days = (a, c) => Math.round((new Date(c) - new Date(a)) / 864e5);
    const by = (id) => Q.rows.find((r) => r.group === id), K = N.Builder.buy({ plan: G.sim, e: G.est }), kWin = K.find((x) => /Langai/.test(x.stage)), wd = (ymd) => { let n = 0; const d = new Date(ymd); return d.getDay(); };
    const roof = G.stages.find((s) => s.kind === 'roof');
    return { keys: Object.keys(p).join() === keys0, sched: JSON.stringify(p.schedule) !== sched0, orders: 'orders' in p, statyb: 'statyb' in p, n: Q.n, total: Q.total, estM: sum(est.lines.filter((l) => l.m > 0.005 && l.tag !== 'extras'), (l) => l.m), unchecked: Q.unchecked, buf: Q.buf, kBuf: N.ORDERS_DATA.deliveryBeforeWorkdays.value,
      order: Q.rows.every((r) => r.order <= r.delivery && r.delivery <= r.need && days(r.order, r.delivery) === r.lead), sorted: Q.rows.every((r, i) => i === 0 || Q.rows[i - 1].order <= r.order), allNo: Q.rows.every((r) => r.checked === false && !r.own && /taisyklė|be šaltinio/.test(r.src)), keysU: new Set(Q.rows.map((r) => r.key)).size === Q.n,
      stagesN: new Set(Q.rows.map((r) => r.stage)).size, stWith: G.stages.filter((s) => s.matCost > 0.5).length, win: by('langai'), kWin: kWin.lead, truss: by('santvaros'), cover: by('stogo-danga'), pump: by('siurblys'), rec: by('rekuperatorius'), slab: by('perdangos'), conc: Q.rows.find((r) => r.group === 'betonas' && r.kind === 'found'), roofD0: roof.d0, roofLead: S.leadOf('roof'), foundLead: S.leadOf('found'),
      peak: Q.peak, pallets: sum(Q.rows, (r) => r.pallets), review: Q.review, note: Q.note, reviewed: Q.reviewed, items: S.SUPPLY_ITEMS.filter((x) => x.days != null).map((x) => x.id + ':' + x.days).join() }; });
  chk(D.keys && !D.sched && !D.orders && !D.statyb && (await snap()) === p0, 'grafikas tik skaito: projekte neatsiranda nei p.schedule, nei p.orders, nei p.statyb', D);
  chk(D.n >= 15 && Math.abs(D.total - D.estM) < 0.01 && D.stagesN === D.stWith && D.keysU && D.sorted, `užsakymų grafikas: ${D.n} užsakymai visiems ${D.stagesN} etapams su medžiagomis, vertė = sąmatos medžiagų suma (${Math.round(D.total)} €), surikiuota pagal „užsakyti iki“`, [D.n, D.total, D.estM, D.stagesN, D.stWith]);
  chk(D.order && D.buf === D.kBuf && D.buf >= 1, `kiekvienam užsakymui: užsakyti iki ≤ pristatyti ≤ reikia; pristatoma likus ${D.buf} darbo d. iki darbų (Kainų reikšmė), užsakyti iki = pristatymas − terminas`, [D.order, D.buf, D.kBuf]);
  chk(D.win && D.win.lead === D.kWin && D.win.src === 'Kainų pirkimų sąrašo taisyklė' && D.cover && D.cover.lead === D.roofLead && D.conc && D.conc.lead === D.foundLead && D.conc.step === 'Pamatai', `terminai iš Kainų taisyklės: langai ${D.win.lead} d., stogo danga ${D.cover.lead} d., betonas ${D.conc.lead} d. (pamatų etape)`, [D.win, D.kWin, D.cover]);
  chk(D.truss && D.truss.lead === 21 && D.truss.src === 'tipinis terminas, be šaltinio' && D.pump && D.pump.lead === 30 && D.pump.src === 'tipinis terminas, be šaltinio' && D.rec && D.slab && /santvaros:21/.test(D.items) && /siurblys:30/.test(D.items), `smulkesni gaminiai su tipiniu terminu be šaltinio: santvaros ir stogo mediena ${D.truss.lead} d., šilumos siurblys ${D.pump.lead} d., rekuperatorius ${D.rec.lead} d., perdangos plokštės ${D.slab.lead} d.`, [D.truss, D.pump]);
  chk(D.allNo && D.unchecked === D.n && D.reviewed === false && /^Neperžiūrėta specialisto/.test(D.review) && /patikrinta: ne/.test(D.note) && /tiekėjo patvirtintą terminą/.test(D.note), `visi ${D.n} terminai pažymėti „patikrinta: ne“; pastaba – gauti tiekėjo patvirtintą terminą; „neperžiūrėta specialisto“`, [D.allNo, D.unchecked, D.note]);
  chk(D.cover.need > D.truss.need && D.truss.need === D.roofD0 && D.cover.order > D.truss.order && D.peak.pallets > 0 && D.peak.pallets <= D.pallets && D.peak.area > 0, `medžiaga reikalinga savo fazėje: stogo mediena – etapo pradžioje (${D.truss.need}), danga – dengimo fazėje (${D.cover.need}); didžiausias padėklų kiekis: ${D.peak.step} – ${D.peak.pallets}`, [D.truss.need, D.cover.need, D.peak]);

  /* ---------- 2) tiekėjo terminas ---------- */
  const O = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, r0 = S.supply(p).rows.find((r) => r.group === 'langai'), days = (a, c) => Math.round((new Date(c) - new Date(a)) / 864e5);
    S.supplySet(p, r0.key, '49'); const Q1 = S.supply(p), r1 = Q1.rows.find((r) => r.key === r0.key), st = JSON.stringify(p.statyb.sup);
    const bad = S.supplySet(p, 'nera|nieko', 5); S.supplySet(p, r0.key, ''); const Q2 = S.supply(p), r2 = Q2.rows.find((r) => r.key === r0.key);
    return { l0: r0.lead, l1: r1.lead, shift: days(r1.order, r0.order), chk1: r1.checked, src1: r1.src, un1: Q1.unchecked, n: Q1.n, st, bad, l2: r2.lead, chk2: r2.checked, clean: !('statyb' in p), del0: r0.delivery, del1: r1.delivery }; });
  chk(O.l1 === 49 && O.shift === 49 - O.l0 && O.chk1 && O.src1 === 'įrašyta pagal tiekėją' && O.un1 === O.n - 1 && O.del0 === O.del1 && /"lead":\{/.test(O.st), `įrašius tiekėjo terminą (langai 49 d.): „užsakyti iki“ paankstėja ${O.shift} d., eilutė pažymima „jūsų įrašas“, pristatymo diena ta pati`, O);
  chk(O.bad === false && O.l2 === O.l0 && !O.chk2 && O.clean, 'ištrynus reikšmę grįžta tipinis terminas ir „patikrinta: ne“; projekte nieko nelieka; nežinoma eilutė nerašoma', O);

  /* ---------- 3) statybvietė ---------- */
  const G = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, L = S.siteLogistics(p), pb = L.pb, hb = L.hb, b = L.store.b, R = S.SUPPLY_SITE, Q = S.supply(p);
    const inside = b.x0 >= pb.x0 && b.x1 <= pb.x1 && b.y0 >= pb.y0 && b.y1 <= pb.y1, gapH = Math.max(b.x0 - hb.x1, hb.x0 - b.x1, b.y0 - hb.y1, hb.y0 - b.y1), dr = p.rooms.find((r) => r.type === 'driveway'), xs = dr.pts.map((q) => q[0]), ys = dr.pts.map((q) => q[1]);
    const onRoute = b.x0 < Math.max(L.gate[0], L.end[0]) + R.truckW * 50 && b.x1 > Math.min(L.gate[0], L.end[0]) - R.truckW * 50 && b.y0 < Math.max(L.gate[1], L.end[1]) + R.truckW * 50 && b.y1 > Math.min(L.gate[1], L.end[1]) - R.truckW * 50;
    const reach = Math.max(...[[hb.x0, hb.y0], [hb.x1, hb.y0], [hb.x1, hb.y1], [hb.x0, hb.y1]].map((q) => Math.hypot(q[0] - L.end[0], q[1] - L.end[1]))) / 100;
    return { side: L.street.side, edge: L.street.edge, gate: L.gate, end: L.end, gateOnEdge: Math.abs(L.gate[1] - pb.y1) < 1e-6 || Math.abs(L.gate[1] - pb.y0) < 1e-6 || Math.abs(L.gate[0] - pb.x0) < 1e-6 || Math.abs(L.gate[0] - pb.x1) < 1e-6, gateInDr: L.gate[0] >= Math.min(...xs) && L.gate[0] <= Math.max(...xs) || L.gate[1] >= Math.min(...ys) && L.gate[1] <= Math.max(...ys),
      gateW: L.gateW, route: L.routeLen, inside, gapH: gapH / 100, onRoute, area: L.store.area, ok: L.store.ok, auto: L.store.auto, need: Q.peak.area, max: R.storeMax, reach: L.crane.reach, reach2: reach, checks: L.checks.map((c) => [c.id, c.ok, c.text]), houseGap: R.houseGap, truckW: R.truckW }; });
  const ck = (id) => G.checks.find((c) => c[0] === id);
  chk(G.gateOnEdge && G.gateInDr && G.route > 2 && G.gateW > 2 && ck('gate')[1] === (G.gateW >= G.truckW) && /Įvažiavimo plotis \d/.test(ck('gate')[2]) && /prielaida – tikslinama/.test(ck('gate')[2]), `sunkvežimio privažiavimas: nuo gatvės (${G.side} pusė) įvažiavimo ašimi ${G.route.toFixed(1)} m, įvažiavimo plotis ${G.gateW} m lyginamas su ${G.truckW} m (prielaida)`, [G.gate, G.end, ck('gate')]);
  chk(G.inside && G.gapH >= G.houseGap - 1e-6 && !G.onRoute && G.ok && G.auto && G.area >= 12 && G.area <= G.max + 1 && (G.area >= Math.min(G.need, G.max) - 1 || /netelpa/.test(ck('store')[2])) && ck('store')[1] === true, `sandėliavimo vieta: ~${Math.round(G.area)} m² sklypo viduje, ${G.gapH.toFixed(1)} m nuo namo (≥ ${G.houseGap} m pastoliams), ne ant privažiavimo; poreikis ${Math.round(G.need)} m²`, [G.area, G.gapH, G.onRoute, ck('store')]);
  chk(Math.abs(G.reach - G.reach2) < 1e-6 && G.reach > 5 && ck('crane')[1] === null && /krano nuomos įmonė/.test(ck('crane')[2]) && ck('site')[1] === null && /oro linijos/.test(ck('site')[2]) && /išvažiuoja atbulas/.test(ck('route')[2]), `kranas privažiavimo gale, iki tolimiausio namo kampo ${G.reach.toFixed(1)} m; tai, ko plane nematyti (oro linijos, tinklai) – „patikrinti vietoje“`, [G.reach, ck('crane')]);
  const M = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, L0 = S.siteLogistics(p), b0 = L0.store.b, hb = L0.hb; S.storeMove(p, 100, 0); const L1 = S.siteLogistics(p); S.storeRotate(p); const L2 = S.siteLogistics(p);
    S.storeReset(p); S.storeMove(p, Math.round((hb.x0 + hb.x1) / 2 - (b0.x0 + b0.x1) / 2), Math.round((hb.y0 + hb.y1) / 2 - (b0.y0 + b0.y1) / 2)); const L3 = S.siteLogistics(p), st = JSON.stringify(p.statyb.sup); S.storeReset(p); const L4 = S.siteLogistics(p);
    return { dx: L1.store.b.x0 - b0.x0, auto1: L1.store.auto, w0: b0.x1 - b0.x0, h0: b0.y1 - b0.y0, w2: L2.store.b.x1 - L2.store.b.x0, h2: L2.store.b.y1 - L2.store.b.y0, ok3: L3.store.ok, chk3: L3.checks.find((c) => c.id === 'store'), st, same4: JSON.stringify(L4.store.b) === JSON.stringify(b0), clean: !('statyb' in p) }; });
  chk(M.dx === 100 && !M.auto1 && M.w2 === M.h0 && M.h2 === M.w0 && M.ok3 === false && M.chk3.ok === false && /kertasi su namu/.test(M.chk3.text) && M.same4 && M.clean, 'sandėliavimo vietą galima perkelti ir pasukti; perkėlus ant namo – „netinka“ su paaiškinimu; grąžinus siūlomą – projekte nieko nelieka', M);
  await load('cabin-40');
  const C = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, L = S.siteLogistics(p), Q = S.supply(p); return { has: !!L, dr: p.rooms.some((r) => r.type === 'driveway'), gate: L && L.checks.find((c) => c.id === 'gate'), store: L && L.store && L.store.ok, n: Q && Q.n }; });
  chk(C.has && C.n > 5 && (C.dr ? C.gate.ok !== null : C.gate.ok === null && /nenubraižytas/.test(C.gate.text)), `kitas šablonas (cabin-40): grafikas ir schema sudaromi${C.dr ? '' : '; be įvažiavimo – „patikrinti vietoje“'}`, C);
  await load('seimos-100');
  const p1 = await snap(), n1 = await nums();

  /* ---------- 4) langas ir eksportas ---------- */
  await pg.evaluate(() => N.Statyb.open(N.App, 'sup')); await pg.waitForTimeout(600);
  const U0 = await pg.evaluate(() => { const el = document.querySelector('.statyb'); return { tab: [...el.querySelectorAll('[role="tab"]')].some((x) => x.dataset.tab === 'sup' && x.textContent.trim() === 'Tiekimas'), rows: el.querySelectorAll('[data-sup-t] tbody tr').length, un: el.querySelectorAll('[data-sup-unchecked]').length, inputs: el.querySelectorAll('[data-sx="supLead"]').length, plan: !!el.querySelector('[data-sup-plan]'), store: !!el.querySelector('[data-sup-plan] [data-sup-store]'), route: !!el.querySelector('[data-sup-plan] [data-sup-route]'), crane: !!el.querySelector('[data-sup-plan] [data-sup-crane]'), site: el.querySelectorAll('[data-sup-site] tr').length, note: el.querySelector('[data-sup-note]').textContent, sum: el.querySelector('[data-sup-sum]').textContent, th: [...el.querySelectorAll('[data-sup-t] thead th')].map((x) => x.textContent).join('|'), todo: /TODO/.test(el.innerText), moves: el.querySelectorAll('[data-sx="supMove"]').length }; });
  chk(U0.tab && U0.rows === D.n && U0.un === D.n && U0.inputs === D.n && U0.plan && U0.store && U0.route && U0.crane && U0.site === 5 && U0.moves === 4 && !U0.todo && U0.th === 'Užsakyti iki|Pristatyti|Etapas|Ką užsakyti|Pristatymo terminas, d.|Patikrinta|Vertė', `skirtukas „Tiekimas“: ${U0.rows} užsakymų su keičiamu terminu ir žyma „patikrinta: ne“, sklypo schema (sandėliavimas, privažiavimas, kranas) ir 5 vertinimai`, U0);
  chk(/neperžiūrėta specialisto – tik pagalbinė priemonė/.test(U0.note) && /tipiniai, nepatikrinti/.test(U0.note) && /tiekėjo patvirtintą terminą/.test(U0.note) && /tikslinkite vietoje su rangovu/.test(U0.note) && new RegExp(`nepatikrintų terminų: ${D.n}`).test(U0.sum), 'lange: „neperžiūrėta specialisto“, terminai tipiniai ir nepatikrinti, vietos – siūlymas, tikslinti vietoje', [U0.note, U0.sum]);
  const key = await pg.evaluate(() => N.Statyb.supply(N.App.p).rows.find((r) => r.group === 'siurblys').key);
  await pg.fill(`.statyb [data-sx="supLead"][data-key="${key}"]`, '42'); await pg.evaluate((k) => document.querySelector(`.statyb [data-sx="supLead"][data-key="${k}"]`).blur(), key); await pg.waitForTimeout(500);
  await pg.click('.statyb [data-sx="supMove"][data-d="0,-100"]'); await pg.waitForTimeout(500);
  const U1 = await pg.evaluate((key) => { const el = document.querySelector('.statyb'), p = N.App.p, row = el.querySelector(`[data-sup="${key}"]`); return { sup: p.statyb && p.statyb.sup, flag: row.querySelector('.st-flag.ok') ? row.querySelector('.st-flag.ok').textContent : '', val: row.querySelector('[data-sx="supLead"]').value, un: el.querySelectorAll('[data-sup-unchecked]').length, reset: !!el.querySelector('[data-sx="supReset"]'), sum: el.querySelector('[data-sup-sum]').textContent }; }, key);
  chk(U1.sup && U1.sup.lead[key] === 42 && U1.flag === 'jūsų įrašas' && U1.val === '42' && U1.un === D.n - 1 && U1.sup.store && U1.sup.store[1] === -100 && U1.reset, 'lange įrašytas tiekėjo terminas (šilumos siurblys 42 d.) – „jūsų įrašas“; rodyklė perkelia sandėliavimo vietą, atsiranda „Grąžinti siūlomą“', U1);
  chk((await nums()) === n1, 'terminai ir sandėliavimo vieta nekeičia sąmatos ir energinės klasės', [n1, await nums()]);
  const X = await pg.evaluate(async () => { const S = N.Statyb, p = N.App.p, got = [], d0 = S.download; S.download = (name, data, type) => { got.push({ name, type, size: data && data.size != null ? data.size : String(data).length }); };
    const cells = S.supplyCSV(p).replace(/^\ufeff/, '').split('\r\n').map((ln) => (ln.match(/"((?:[^"]|"")*)"/g) || []).map((c) => c.slice(1, -1).replace(/""/g, '"')));
    document.querySelector('.statyb [data-sx="supCsv"]').click(); await new Promise((r) => setTimeout(r, 300)); document.querySelector('.statyb [data-sx="supPdf"]').click();
    for (let i = 0; i < 100 && got.length < 2; i++) await new Promise((r) => setTimeout(r, 200));
    S.download = d0;
    const out = [], doc = { addPage() {}, setFont() {}, setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() {}, circle() { out.push('(o)'); }, text(t) { out.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } };
    const pages = S.supplyPdfPages(doc, p, null), blob = await S.supplyPdf(p), head = new Uint8Array(await blob.slice(0, 5).arrayBuffer()), Q = S.supply(p);
    return { cells, got, out, pages, size: blob.size, magic: String.fromCharCode(...head), last: S.supplyPdf.last, n: Q.n, total: Math.round(Q.total) }; });
  const iSite = X.cells.findIndex((r) => r[0] === 'Statybvietė'), tot = X.cells.find((r) => r[4] === 'IŠ VISO'), rowsC = X.cells.slice(1, 1 + X.n);
  chk(X.cells[0].join('|') === 'Užsakyti iki|Pristatyti|Reikia nuo|Etapas|Ką užsakyti|Medžiagos|Pristatymo terminas, d.|Patikrinta|Termino šaltinis|Medžiagų vertė, €|Padėklai' && rowsC.every((r) => /^\d{4}-\d\d-\d\d$/.test(r[0]) && (r[7] === 'ne' || r[7] === 'jūsų įrašas')) && rowsC.filter((r) => r[7] === 'jūsų įrašas').length === 1 && tot && +tot[9] === X.total && iSite > X.n && X.cells.slice(iSite + 1, iSite + 6).every((r) => r.length === 3 && /tinka|netinka|patikrinti vietoje/.test(r[1])) && X.cells.some((r) => /Neperžiūrėta specialisto/.test(r[0] || '') && /patikrinta: ne/.test(r[0] || '')),
    `CSV: ${X.n} užsakymų su datomis, terminu, žyma „patikrinta“ ir šaltiniu; statybvietės vertinimai; pastabos; iš viso ${X.total} €`, [X.cells[0], tot, iSite]);
  chk(X.got.length === 2 && /tiekimo grafikas\.csv$/.test(X.got[0].name) && /tiekimo grafikas\.pdf$/.test(X.got[1].name) && X.got[1].type === 'application/pdf' && X.magic === '%PDF-' && X.size > 12000 && X.last.pages >= 2 && X.pages >= 2, `PDF ir CSV atsisiunčiami (PDF ${X.last.pages} lapai, sukurta naršyklėje)`, [X.got, X.size, X.last]);
  chk(X.out.includes('Medžiagų užsakymo ir pristatymo grafikas') && X.out.includes('Statybvietė: sandėliavimas, privažiavimas, kranas') && X.out.includes('(o)') && X.out.includes('sandėliavimas') && X.out.includes('kranas') && X.out.includes('sunkvežimis') && X.out.includes('jūsų įrašas') && X.out.filter((t) => t === 'ne').length === X.n - 1 && X.out.some((t) => /Neperžiūrėta specialisto/.test(t) && /patikrinta: ne/.test(t)) && X.out.some((t) => /^Įvažiavimo plotis [–-] /.test(t)),
    'PDF turinys: užsakymų lentelė su „patikrinta: ne / jūsų įrašas“, statybvietės schema (sandėliavimas, sunkvežimis, kranas su siekio apskritimu) ir vertinimai', X.out.slice(0, 5));

  /* ---------- 5) versijos, grąžinimas ---------- */
  const V = await pg.evaluate(async (key) => { const S = N.Statyb, A = N.App, p = A.p; document.getElementById('dlg').close('ok'); N.UIStart.setVersion('simple', true); await new Promise((r) => setTimeout(r, 500)); const hid = getComputedStyle(document.querySelector('#menu [data-m="statyb"]')).display, kept = !!(p.statyb && p.statyb.sup && p.statyb.sup.lead[key]); N.UIStart.setVersion('builder', true); await new Promise((r) => setTimeout(r, 400));
    S.supplySet(p, key, null); S.storeReset(p); A.commit(); return { hid, kept, statyb: 'statyb' in p }; }, key);
  chk(V.hid === 'none' && V.kept && !V.statyb && (await snap()) === p1 && (await nums()) === n1, 'paprastoje versijoje tiekimo nematyti, įrašai išlieka; grąžinus tipinius – projektas kaip pradžioje', V);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await pg.close();

  /* ---------- 6) EN ---------- */
  const pe = await b.newPage({ viewport: { width: 1440, height: 900 } }); const e2 = []; pe.on('pageerror', (e) => e2.push(e.message));
  await pe.addInitScript(() => { try { localStorage.setItem('nk-lang', 'en'); } catch (e) { /* testas */ } });
  await pe.goto(origin + '/'); await pe.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.supply, null, { timeout: 60000 });
  await pe.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pe.waitForTimeout(2000);
  const EN = await pe.evaluate(async () => { const S = N.Statyb; S.open(N.App, 'sup'); await new Promise((r) => setTimeout(r, 600)); const el = document.querySelector('.statyb');
    const out = [], doc = { addPage() {}, setFont() {}, setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() {}, circle() {}, text(t) { out.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } }; S.supplyPdfPages(doc, N.App.p, null);
    const texts = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const s = n.nodeValue.trim(); if (/[A-Za-zÀ-ž]{3}/.test(s)) texts.push(s); }
    return { tab: [...el.querySelectorAll('[role="tab"]')].find((x) => x.dataset.tab === 'sup').textContent.trim(), text: el.innerText, n: texts.length, left: texts.filter((s) => /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/.test(s)), attrs: [...el.querySelectorAll('[aria-label],[title]')].flatMap((x) => [x.getAttribute('aria-label') || '', x.getAttribute('title') || '']).join(' | '), csv: S.supplyCSV(N.App.p), pdf: out }; });
  chk(EN.tab === 'Supply' && /not reviewed by a specialist – an aid only/.test(EN.text) && /Lead times are typical and unverified/.test(EN.text) && /verified: no/.test(EN.text) && /When to order and when to deliver/.test(EN.text) && /Site: storage, access, crane/.test(EN.text) && /Roof timber and trusses/.test(EN.text) && /Heat pump or boiler/.test(EN.text) && /The crane stands at the end of the access route/.test(EN.text) && EN.left.length / EN.n < 0.03 && !LT.test(EN.attrs),
    `EN: skirtukas „Supply“ išverstas (liko ${EN.left.length} iš ${EN.n} tekstų – kitų sričių sąmatos eilučių pavadinimai)`, [EN.left.slice(0, 4), (EN.attrs.match(/[^|]*[ąčęėįšųūž][^|]*/i) || [])[0]]);
  const pdfLt = EN.pdf.filter((t) => LT.test(t)), csvHead = EN.csv.split('\r\n')[0];
  chk(/"Order by";"Deliver";"Needed from";"Stage";"What to order";"Materials";"Lead time, days";"Verified";"Lead time source"/.test(csvHead) && /Material ordering and delivery schedule/.test(EN.pdf.join(' | ')) && /Site: storage, access, crane/.test(EN.pdf.join(' | ')) && pdfLt.length / EN.pdf.length < 0.05 && !e2.length, `EN: CSV antraštės ir PDF tekstai angliški (PDF liko ${pdfLt.length} iš ${EN.pdf.length}); be klaidų`, [csvHead, pdfLt.slice(0, 3), e2]);
  await b.close(); srv.close();
  console.log(bad ? `STATYB TIEKIMAS: KLAIDA ${bad}` : `STATYB TIEKIMAS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
srv.listen(0, () => run().catch((e) => { console.error(e); process.exit(1); }));
