/* STATYB 9 ratas: kokybės kontrolė statyboje (app/js/statyb-kontrole.js). Tikrinama: kiekvienam grafiko etapui yra patikros punktai (ką, kada, kas tikrina,
   kokie dokumentai ar nuotraukos), punktai taikomi pagal projektą (rūsys, plokščias stogas, karkasas, rekuperacija), žymėjimas „atlikta“ su data ir pastaba
   saugomas projekte ir nekeičia sąmatos nei energinės klasės, eksportas į CSV ir PDF veikia naršyklėje, tekstuose nėra teisinių išvadų – tik
   „pasitarkite su technine priežiūra“; paprastoje versijoje nematoma; statybos eigoje rodoma etapo patikrų būsena; EN – išversta. listen(0). */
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
  await pg.goto(origin + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.qc && N.Statyb.progress && N.Schedule, null, { timeout: 60000 });
  const load = async (t) => { await pg.evaluate((t) => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('builder', true); N.App.newFromTemplate(t); }, t); await pg.waitForTimeout(1800); };
  await load('seimos-100');
  const snap = () => pg.evaluate(() => { const c = JSON.parse(JSON.stringify(N.App.p)); delete c.updated; delete c._rev; return JSON.stringify(c); });
  const nums = () => pg.evaluate(() => { const p = N.App.p, e = N.Norms.energy(p); return JSON.stringify([N.estimate(p, { extras: false }).total, e.cls, +e.C1.toFixed(6), +e.uWall.toFixed(6), N.Statyb.uAdj(p, 'wall', 0.2)]); });
  let p0 = await snap(), n0 = await nums();

  /* ---------- 1) sąrašas: etapai iš grafiko, punktų turinys ---------- */
  const D = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, Q = S.qc(p), P = S.progress(p), W = S.workSheet(p), all = Object.values(S.QC_ITEMS).flat(), items = Q.stages.flatMap((s) => s.items.map((i) => Object.assign({ st: s.kind }, i)));
    const f = (id) => items.find((i) => i.id === id);
    return { n: Q.n, done: Q.done, stages: Q.stages.map((s) => [s.key, s.kind, s.step, s.n, s.d0]), keys: Q.stages.map((s) => s.key).join(), pkeys: P.stages.slice().sort((a, b) => a.t0 - b.t0).map((s) => s.key).join(), dates: Q.stages.every((s) => { const w = W.steps.find((x) => x.key === s.key); return w && w.start === s.d0 && w.end === s.d1; }),
      ids: all.length, uniq: new Set(all.map((i) => i.id)).size, full: all.every((i) => i.text.length > 12 && i.when.length > 3 && i.who.length && i.who.every((k) => S.QC_ROLES[k]) && i.ev.length > 3), min: Math.min(...Q.stages.map((s) => s.n)),
      arm: f('found-armatura'), garas: f('roof-garas'), sand: f('int-sandarumas'), slegis: f('mep-slegis'), rusys: !!f('found-rusys'), plokscias: !!f('roof-plokscias'), gegnes: !!f('roof-gegnes'), rekup: !!f('mep-rekup'), frame: items.some((i) => i.st === 'frame'),
      text: all.map((i) => i.text + ' | ' + i.when + ' | ' + i.ev).join(' || '), advice: Q.advice, sched: Q.scheduled }; });
  chk(D.sched && D.keys === D.pkeys && D.dates && D.stages.length === 13 && D.min >= 4, `sąrašas pagal grafiką: ${D.stages.length} etapų ta pačia tvarka ir datomis kaip darbų žiniaraštis, kiekvienam ≥ ${D.min} patikrų (iš viso ${D.n})`, D.stages);
  chk(D.ids === D.uniq && D.ids >= 90 && D.full && D.done === 0, `punktų biblioteka: ${D.ids} punktai, kiekvienas su tekstu, laiku („prieš …“), tikrintoju ir dokumentais ar nuotraukomis; naujame projekte nieko nepažymėta`, [D.ids, D.uniq, D.full]);
  chk(D.arm && /apsauginis betono sluoksnis/.test(D.arm.text) && D.arm.when === 'prieš betonavimą' && D.arm.who.includes('techninė priežiūra') && /paslėptų darbų aktas/.test(D.arm.ev) && /nuotraukos/.test(D.arm.ev), 'prieš betonavimą – armatūra ir apsauginis betono sluoksnis; tikrina techninė priežiūra; aktas ir nuotraukos', D.arm);
  chk(D.garas && /Garo izoliacija ištisinė/.test(D.garas.text) && /prieš uždarant/.test(D.garas.when) && D.sand && /sandarumo bandymas/.test(D.sand.text) && D.sand.when === 'prieš vidaus apdailą' && /protokolas/.test(D.sand.ev) && D.slegis && /prieš uždarant/.test(D.slegis.when),
    'prieš uždarant – garo izoliacijos sandarumas ir vamzdynų slėgio bandymas; prieš vidaus apdailą – tarpinis sandarumo bandymas su protokolu', [D.garas, D.sand]);
  chk(!/privalo|teisėt|neteisėt|atitinka STR|pažeid(ž|imas) |baud|įstatym|pagal STR/i.test(D.text) && !/TODO/.test(D.text) && /ne teisinė išvada/.test(D.advice) && /pasitarkite su technine priežiūra/.test(D.advice), 'punktuose nėra teisinių išvadų ir kūrėjų žymų; patarimas – „pasitarkite su technine priežiūra“', D.advice);
  chk(!D.rusys && !D.plokscias && D.gegnes && !D.frame, 'mūrinis namas be rūsio su šlaitiniu stogu: rūsio, plokščio stogo ir karkaso punktų nėra', [D.rusys, D.plokscias, D.gegnes, D.frame]);

  /* ---------- 2) punktai pagal projektą ---------- */
  const ids = () => pg.evaluate(() => { const Q = N.Statyb.qc(N.App.p); return { ids: Q.stages.flatMap((s) => s.items.map((i) => i.id)), kinds: Q.stages.map((s) => s.kind), n: Q.n }; });
  await load('su-rusiu'); const B = await ids();
  await load('kubas-160'); const F = await ids(); const flat = await pg.evaluate(() => !!(N.Statyb.roofStruct(N.App.p) || {}).flat);
  await load('seimos-100');
  const R = await pg.evaluate(async () => { const A = N.App, p = A.p; p.utilities = Object.assign({}, p.utilities, { recup: true }); A.commit(); await new Promise((r) => setTimeout(r, 500)); const a = N.Statyb.qc(p).stages.flatMap((s) => s.items.map((i) => i.id)), rec = N.Norms.energy(p).recup;
    p.exterior = Object.assign({}, p.exterior, { structure: 'SIE-04' }); A.commit(); await new Promise((r) => setTimeout(r, 900)); const Q = N.Statyb.qc(p); return { a, rec, kinds: Q.stages.map((s) => s.kind), ids: Q.stages.flatMap((s) => s.items.map((i) => i.id)), n: Q.n }; });
  chk(B.ids.includes('found-rusys') && (!flat || (F.ids.includes('roof-plokscias') && F.ids.includes('roof-bandymas') && !F.ids.includes('roof-gegnes'))), 'namas su rūsiu – rūsio hidroizoliacijos ir drenažo punktas; plokščias stogas – įlajų ir sandarumo punktai vietoje gegnių', [B.ids.includes('found-rusys'), flat, F.ids.filter((i) => /^roof/.test(i))]);
  chk((!R.rec || R.a.includes('mep-rekup')) && R.kinds.includes('frame') && R.kinds.includes('insul') && R.kinds.includes('test') && !R.kinds.includes('walls') && R.ids.includes('insul-garas') && R.ids.includes('test-tarpinis') && !R.ids.includes('int-sandarumas') && R.ids.includes('frame-mediena'),
    'rekuperacija – balansavimo punktas; karkasinis namas – karkaso, šiltinimo (garo izoliacija prieš uždarant sienas) ir sandarumo bandymo etapai', [R.rec, R.kinds]);
  await load('seimos-100');
  p0 = await snap(); n0 = await nums(); // naujas projektas iš to paties šablono (kitas id)

  /* ---------- 3) žymėjimas lange ---------- */
  await pg.evaluate(() => N.Statyb.open(N.App, 'qc')); await pg.waitForTimeout(600);
  const U0 = await pg.evaluate(() => ({ tab: [...document.querySelectorAll('.statyb [role="tab"]')].some((x) => x.dataset.tab === 'qc' && x.textContent.trim() === 'Kontrolė'), det: document.querySelectorAll('.statyb details[data-qc]').length, boxes: document.querySelectorAll('.statyb [data-sx="qc"]').length, open: [...document.querySelectorAll('.statyb details[data-qc][open]')].map((d) => d.dataset.qc), sum: document.querySelector('[data-qc-sum]').textContent,
    th: [...document.querySelector('.statyb [data-qc-t] thead').querySelectorAll('th')].map((x) => x.textContent), pre: document.querySelector('.statyb .st-pre').textContent, btn: document.querySelectorAll('.statyb .st-act [data-sx]').length }));
  chk(U0.tab && U0.det === 13 && U0.boxes === D.n && U0.open.length === 1 && U0.sum === `Atlikta 0 iš ${D.n} patikrų` && U0.th.join('|') === 'Patikros punktas|Kada|Kas tikrina (siūloma)|Dokumentai ir nuotraukos|Atlikta' && U0.btn === 2, `skirtukas „Kontrolė“: 13 etapų, ${U0.boxes} žymimų punktų, PDF ir CSV mygtukai`, U0);
  chk(/neperžiūrėta specialisto – tik pagalbinė priemonė/.test(U0.pre) && /ne teisinė išvada/.test(U0.pre) && /pasitarkite su technine priežiūra/.test(U0.pre) && /^Neperžiūrėta specialisto – tik pagalbinė priemonė\./.test(D.advice), 'lange, PDF ir CSV – „neperžiūrėta specialisto – tik pagalbinė priemonė“; kontrolinis sąrašas, ne teisinė išvada; pasitarkite su technine priežiūra', U0.pre);
  const today = await pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  await pg.evaluate(() => { document.querySelector('.statyb details[data-qc="M02"]').open = true; });
  await pg.click('.statyb [data-sx="qc"][data-id="found-armatura"]'); await pg.waitForTimeout(500);
  await pg.click('.statyb [data-sx="qc"][data-id="found-klojiniai"]'); await pg.waitForTimeout(500);
  await pg.fill('.statyb [data-sx="qcNote"][data-id="found-armatura"]', 'Tikrino techninė priežiūra, 12 nuotraukų'); await pg.evaluate(() => document.querySelector('.statyb [data-sx="qcNote"][data-id="found-armatura"]').blur()); await pg.waitForTimeout(500);
  const U1 = await pg.evaluate(() => { const p = N.App.p, row = document.querySelector('.statyb [data-qc-i="found-armatura"]'); return { qc: p.statyb && p.statyb.qc, sum: document.querySelector('[data-qc-sum]').textContent, open: [...document.querySelectorAll('.statyb details[data-qc][open]')].map((d) => d.dataset.qc), n: document.querySelector('.statyb details[data-qc="M02"] [data-qc-n]').textContent,
    checked: row.querySelector('input[type=checkbox]').checked, date: row.querySelector('td:last-child b') ? row.querySelector('td:last-child b').textContent : '', note: row.querySelector('[data-sx="qcNote"]').value, cls: row.className, Q: N.Statyb.qc(p).done }; });
  chk(U1.qc && U1.qc['found-armatura'].d === today && U1.qc['found-armatura'].n === 'Tikrino techninė priežiūra, 12 nuotraukų' && U1.qc['found-klojiniai'].d === today && U1.Q === 2, 'pažymėjus „atlikta“ – projekte įrašoma data (šiandien) ir pastaba (p.statyb.qc)', U1.qc);
  chk(U1.sum === `Atlikta 2 iš ${D.n} patikrų` && /atlikta 2 iš 9/.test(U1.n) && U1.open.includes('M02') && U1.checked && U1.date === today && U1.note && /qc-done/.test(U1.cls), 'langas po žymėjimo: suvestinė „Atlikta 2 iš …“, etapas lieka atvertas, eilutėje – data ir pastaba', U1);
  chk((await nums()) === n0, 'žymėjimas nekeičia sąmatos, energinės klasės ir U verčių', [n0, await nums()]);

  /* ---------- 4) eksportas: CSV ir PDF ---------- */
  const X = await pg.evaluate(async () => { const S = N.Statyb, p = N.App.p, got = [], d0 = S.download; S.download = (name, data, type) => { got.push({ name, type, size: data && data.size != null ? data.size : String(data).length }); };
    const cells = S.qcCSV(p).replace(/^\ufeff/, '').split('\r\n').map((ln) => (ln.match(/"((?:[^"]|"")*)"/g) || []).map((c) => c.slice(1, -1).replace(/""/g, '"')));
    document.querySelector('.statyb [data-sx="qcCsv"]').click(); await new Promise((r) => setTimeout(r, 300)); document.querySelector('.statyb [data-sx="qcPdf"]').click();
    for (let i = 0; i < 100 && got.length < 2; i++) await new Promise((r) => setTimeout(r, 200));
    S.download = d0;
    const out = [], doc = { addPage() {}, setFont() {}, setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() { out.push('[]'); }, text(t) { out.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } };
    const pages = S.qcPdfPages(doc, p, null), blob = await S.qcPdf(p), head = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
    return { cells, got, out, pages, size: blob.size, type: blob.type, magic: String.fromCharCode(...head), last: S.qcPdf.last, btn: document.querySelector('.statyb [data-sx="qcPdf"]').textContent }; });
  const rowA = X.cells.find((r) => /^Armatūra:/.test(r[1] || '')), rowsI = X.cells.filter((r) => r.length === 8 && (r[5] === 'taip' || r[5] === 'ne'));
  chk(X.cells[0].join('|') === 'Etapas|Patikros punktas|Kada|Kas tikrina (siūloma)|Dokumentai ir nuotraukos|Atlikta|Data|Pastaba' && rowsI.length === D.n && rowA && rowA[0] === 'Pamatai' && rowA[5] === 'taip' && rowA[6] === today && /12 nuotraukų/.test(rowA[7]) && rowsI.filter((r) => r[5] === 'taip').length === 2 && X.cells.some((r) => /Neperžiūrėta specialisto/.test(r[0] || '') && /pasitarkite su technine priežiūra/.test(r[0] || '')),
    `CSV: ${rowsI.length} punktų su etapu, laiku, tikrintoju, dokumentais; atlikti – „taip“ su data ir pastaba; pabaigoje – patarimas`, [X.cells[0], rowA]);
  chk(X.got.length === 2 && /kokybės kontrolė\.csv$/.test(X.got[0].name) && /kokybės kontrolė\.pdf$/.test(X.got[1].name) && X.got[1].type === 'application/pdf' && X.got[1].size > 15000 && X.btn === 'Atsisiųsti PDF', 'mygtukai „Kontrolės sąrašas (CSV)“ ir „Atsisiųsti PDF“ atsisiunčia failus (sukurta naršyklėje)', X.got);
  chk(X.magic === '%PDF-' && X.size > 15000 && X.last.pages >= 3 && X.last.pages >= X.pages && X.pages >= 3 && X.out.includes('Kokybės kontrolės lapas') && X.out.filter((t) => t === '[]').length === D.n && X.out.some((t) => /^Armatūra: skersmenys/.test(t)) && X.out.includes(today) && X.out.some((t) => /Neperžiūrėta specialisto [–-] tik pagalbinė priemonė/.test(t) && /pasitarkite su technine priežiūra/.test(t)) && X.out.includes('Parašas') && !X.out.some((t) => /€/.test(t)),
    `PDF: ${X.last.pages} lapai, ${D.n} langelių, pažymėtiems – data, stulpelis parašui, patarimas kiekviename lape; be kainų`, [X.size, X.last, X.pages]);

  /* ---------- 5) statybos eiga rodo etapo patikras ---------- */
  const G = await pg.evaluate(async () => { const S = N.Statyb, P = S.progress(N.App.p), f = P.stages.find((s) => s.kind === 'found'); document.getElementById('dlg').close('ok'); S.eiga.open(N.App, f.rep); await new Promise((r) => setTimeout(r, 900)); const q = document.querySelector('.ve-card [data-ve-qc]'), t = q ? q.innerText : '';
    const bt = document.querySelector('.ve-card [data-ve="qc"]'); if (bt) bt.click(); await new Promise((r) => setTimeout(r, 600)); const tab = (document.querySelector('.statyb [role="tab"][aria-selected="true"]') || {}).dataset; const dlg = document.getElementById('dlg').open; document.getElementById('dlg').close('ok'); S.eiga.close(); return { t, tab: tab && tab.tab, dlg }; });
  chk(/Kokybės kontrolė/.test(G.t) && /Pamatai: atlikta 2 iš 9 patikrų/.test(G.t) && G.dlg && G.tab === 'qc', 'statybos eigoje (pamatų etapas): „Pamatai: atlikta 2 iš 9 patikrų“, mygtukas atidaro kontrolės sąrašą', G);

  /* ---------- 6) versijos, atžymėjimas ---------- */
  const V = await pg.evaluate(async () => { const S = N.Statyb; N.UIStart.setVersion('simple', true); await new Promise((r) => setTimeout(r, 500)); const hid = getComputedStyle(document.querySelector('#menu [data-m="statyb"]')).display, kept = S.qc(N.App.p).done;
    N.UIStart.setVersion('builder', true); await new Promise((r) => setTimeout(r, 500)); S.open(N.App, 'qc'); await new Promise((r) => setTimeout(r, 500)); const sum = document.querySelector('[data-qc-sum]').textContent; return { hid, kept, sum }; });
  chk(V.hid === 'none' && V.kept === 2 && V.sum === `Atlikta 2 iš ${D.n} patikrų`, 'paprastoje versijoje kontrolės nematyti; perjungus atgal – žymėjimai išlikę', V);
  await pg.evaluate(() => { document.querySelector('.statyb details[data-qc="M02"]').open = true; });
  await pg.click('.statyb [data-sx="qc"][data-id="found-armatura"]'); await pg.waitForTimeout(400);
  await pg.click('.statyb [data-sx="qc"][data-id="found-klojiniai"]'); await pg.waitForTimeout(400);
  await pg.fill('.statyb [data-sx="qcNote"][data-id="found-armatura"]', ''); await pg.evaluate(() => document.querySelector('.statyb [data-sx="qcNote"][data-id="found-armatura"]').blur()); await pg.waitForTimeout(500);
  const Z = await pg.evaluate(() => ({ statyb: 'statyb' in N.App.p, done: N.Statyb.qc(N.App.p).done, bad: N.Statyb.qcSet(N.App.p, 'nera-tokio', true), statyb2: 'statyb' in N.App.p }));
  chk(!Z.statyb && Z.done === 0 && Z.bad === false && !Z.statyb2 && (await snap()) === p0 && (await nums()) === n0, 'atžymėjus viską ir ištrynus pastabą projektas grįžta į pradinę būseną (p.statyb nelieka); nežinomas punktas nerašomas', Z);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await pg.close();

  /* ---------- 7) EN ---------- */
  const pe = await b.newPage({ viewport: { width: 1440, height: 900 } }); const e2 = []; pe.on('pageerror', (e) => e2.push(e.message));
  await pe.addInitScript(() => { try { localStorage.setItem('nk-lang', 'en'); } catch (e) { /* testas */ } });
  await pe.goto(origin + '/'); await pe.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.qc, null, { timeout: 60000 });
  await pe.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pe.waitForTimeout(2000);
  const EN = await pe.evaluate(async () => { const S = N.Statyb; S.qcSet(N.App.p, 'found-armatura', true, '2027-04-12'); S.open(N.App, 'qc'); await new Promise((r) => setTimeout(r, 600)); document.querySelectorAll('.statyb details').forEach((d) => { d.open = true; }); const el = document.querySelector('.statyb');
    const out = [], doc = { addPage() {}, setFont() {}, setFontSize() {}, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() {}, text(t) { out.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } }; S.qcPdfPages(doc, N.App.p, null);
    const r = { tab: [...el.querySelectorAll('[role="tab"]')].find((x) => x.dataset.tab === 'qc').textContent.trim(), text: el.innerText, attrs: [...el.querySelectorAll('[placeholder],[aria-label],[title]')].flatMap((x) => [x.getAttribute('placeholder') || '', x.getAttribute('aria-label') || '', x.getAttribute('title') || '']).join(' | '), csv: S.qcCSV(N.App.p), pdf: out.join(' | ') }; S.qcSet(N.App.p, 'found-armatura', false); return r; });
  chk(EN.tab === 'Quality control' && /A checklist, not a legal opinion/.test(EN.text) && /not reviewed by a specialist – an aid only/.test(EN.text) && /consult your technical supervisor/.test(EN.text) && /Reinforcement: diameters, spacing, laps and concrete cover/.test(EN.text) && /before concreting/.test(EN.text) && /technical supervisor, structural engineer/.test(EN.text) && /hidden works record, photos with a ruler/.test(EN.text) && /1 of \d+ checks done/.test(EN.text) && !LT.test(EN.text) && !LT.test(EN.attrs),
    'EN: skirtukas „Quality control“ išverstas visas (punktai, laikas, tikrintojai, dokumentai, įspėjimas)', EN.text.slice(0, 300));
  chk(/"Stage";"Check";"When";"Who checks \(suggested\)";"Documents and photos";"Done";"Date";"Note"/.test(EN.csv) && /"yes";"2027-04-12"/.test(EN.csv) && !LT.test(EN.csv) && /Quality control sheet/.test(EN.pdf) && /Signature/.test(EN.pdf) && !LT.test(EN.pdf) && !e2.length, 'EN: CSV ir PDF tekstai angliški; be klaidų', [EN.csv.slice(0, 200), e2]);
  await b.close(); srv.close();
  console.log(bad ? `STATYB KONTROLĖ: KLAIDA ${bad}` : `STATYB KONTROLĖ: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
srv.listen(0, () => run().catch((e) => { console.error(e); process.exit(1); }));
