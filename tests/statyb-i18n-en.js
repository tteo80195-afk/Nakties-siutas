/* STATYB EN: statybininko lango, 3D pjūvio skydelio ir dokumentų vertimai (app/js/i18n-en-statyb.js – žodynas ir variklis).
   Tikrinama: lietuviškai žodynas nekraunamas ir niekas nesikeičia; angliškai – skirtukai, antraštės, mygtukai ir lentelių galvos
   be lietuviškų raidžių, tekstai su skaičiais išverčiami per šablonus (#), sudėtiniai – iš dalių, skaičiai su tašku;
   CSV ir PDF tekstai angliški; versijų perjungimas ir kaina nepakinta; be puslapio klaidų. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); });
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const LT = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/;

async function open(b, lang) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [], reqs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('request', (r) => reqs.push(r.url()));
  await pg.addInitScript((l) => { try { localStorage.setItem('nk-lang', l); } catch (e) { /* testas */ } }, lang);
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.open && N.Statyb.orderList, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1500);
  return { pg, errs, reqs };
}
/** Lango skirtuko tekstai: visi, su LT raidėmis, ir „rėmo“ (skirtukai, antraštės, lentelių galvos, mygtukai, žymos) su LT raidėmis. */
const scan = (pg, tab) => pg.evaluate(async (tab) => {
  N.Statyb.open(N.App, tab, { wall: null }); await new Promise((r) => setTimeout(r, 350));
  document.querySelectorAll('.statyb details').forEach((d) => { d.open = true; });
  const root = document.querySelector('.statyb'), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), LT = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/; let n, all = 0; const left = [];
  while ((n = w.nextNode())) { const s = n.nodeValue.trim(); if (!/[A-Za-zÀ-ž]{3}/.test(s)) continue; all++; if (LT.test(s)) left.push(s.slice(0, 80)); }
  const own = (e) => [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.nodeValue.trim()).join(' ');
  const frame = [...root.querySelectorAll('[role="tab"],h2,h3,h4,th,button,summary,label,legend,option')].map(own).filter((s) => LT.test(s));
  const attrs = [...root.querySelectorAll('[title],[placeholder],[aria-label]')].flatMap((e) => ['title', 'placeholder', 'aria-label'].map((a) => e.getAttribute(a) || '')).filter((s) => LT.test(s));
  return { all, left, frame, attrs, text: root.innerText };
}, tab);

async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });

  /* ---------- 1) lietuviškai: žodynas nekraunamas, vertėjas nieko nekeičia ---------- */
  const L = await open(b, 'lt');
  const lt = await L.pg.evaluate(async () => {
    const S = N.Statyb; S.open(N.App, 'wall'); await new Promise((r) => setTimeout(r, 400));
    const tabs = [...document.querySelectorAll('.statyb [role="tab"]')].map((x) => x.textContent.trim());
    return { lang: N.LANG, dict: !!(N.I18N && N.I18N.statyb), tr: S.tr('storis 25 cm'), dc: S.dc, tabs, title: document.querySelector('.statyb h2, #dlgf h2').textContent.trim(), u: document.querySelector('.statyb').innerText.match(/\d,\d{3}/) ? 1 : 0,
      csv: S.orderCSV(N.App.p).split('\r\n')[0], est: N.estimate(N.App.p, { extras: false }).total };
  });
  chk(lt.lang === 'lt' && !lt.dict && !L.reqs.some((u) => /i18n-en-statyb/.test(u)), 'lietuviškai: EN žodynas (i18n-en-statyb.js) nekraunamas', L.reqs.filter((u) => /i18n/.test(u)));
  chk(lt.tr === 'storis 25 cm' && lt.dc === ',' && lt.u === 1 && lt.tabs.includes('Siena') && lt.tabs.includes('Brigadai') && lt.tabs.includes('Energinė klasė'), 'lietuviškai: tekstai ir skaičiai (kablelis) nepakitę', [lt.tr, lt.dc, lt.tabs]);
  chk(!L.errs.length, 'lietuviškai: be puslapio klaidų', L.errs.slice(0, 3));
  await L.pg.close();

  /* ---------- 2) angliškai ---------- */
  const E = await open(b, 'en'); const pg = E.pg;
  const en = await pg.evaluate(() => ({ lang: N.LANG, dict: !!(N.I18N && N.I18N.statyb), n: N.I18N.statyb ? Object.keys(N.I18N.statyb.M).length : 0, dc: N.Statyb.dc, est: N.estimate(N.App.p, { extras: false }).total }));
  const ed = await pg.evaluate(() => ['2026-12-15', '2027-02-01', ''].map((d) => N.I18N.statyb.tr(N.Norms.edition({ statyb: { normDate: d } }).text)));
  chk(ed.every((x) => /^Version in force/.test(x) && !/nurodyta|Taikoma/.test(x)) && /2026-12-15/.test(ed[0]) && /2027-02-01/.test(ed[1]), 'angliškai: normų redakcijos sakinys su data', ed);
  chk(en.lang === 'en' && en.dict && en.n > 800 && E.reqs.filter((u) => /i18n-en-statyb\.js/.test(u)).length === 1, `angliškai: žodynas įkeltas vieną kartą (${en.n} įrašų)`, en);
  chk(en.est === lt.est, 'kalba kainos nekeičia (ta pati sąmata lietuviškai ir angliškai)', [lt.est, en.est]);

  // 2a) vertėjas: tikslus tekstas, šablonas su skaičiais, sudėtinis tekstas, nežinomas tekstas
  const T = await pg.evaluate(() => { const t = N.Statyb.tr; return {
    exact: t('Tipinis sprendimas'), pat: t('storis 52,3 cm'), pat2: t('Gegnės 50×200 mm kas 60 cm (pjūvyje: 12 skerspjūviai, 2 išilgai)'), semi: t('kas 60 cm; horizontalus tarpatramis iki 4,25 m'),
    dot: t('Vidaus tinkas 15 mm · Keraminiai blokeliai 250 mm'), code: t('STK-01 Gegnės 50x200 kas 60 cm - 38 vnt, 212 m'), sent: t('Sluoksniai pakeisti rankomis. Reikia konstruktoriaus skaičiavimo.'),
    unknown: t('Šito teksto žodyne nėra 12'), sp: t('  storis 5 cm '), num: t('0,104'), empty: t(''), nonstr: t(5) }; });
  chk(T.exact === 'Typical solution' && T.pat === 'thickness 52,3 cm' && /^Rafters 50×200 mm at 60 cm centres \(in section: 12 cross-sections, 2 lengthwise\)$/.test(T.pat2), 'vertėjas: tikslus tekstas ir šablonas su skaičiais (skaičiai perkeliami ta pačia tvarka)', [T.exact, T.pat, T.pat2]);
  chk(T.semi === 'at 60 cm centres; horizontal span up to 4,25 m' && T.dot === 'Interior plaster 15 mm · Ceramic blocks 250 mm' && T.code === 'STK-01 Rafters 50x200 at 60 cm centres - 38 pcs, 212 m' && T.sent === 'Layers changed manually. Structural engineer\'s calculation required.', 'vertėjas: sudėtiniai tekstai („A; B“, „A · B“, kodas + pavadinimas, sakiniai) sudedami iš dalių', [T.semi, T.dot, T.code, T.sent]);
  chk(T.unknown === 'Šito teksto žodyne nėra 12' && T.sp === '  thickness 5 cm ' && T.num === '0,104' && T.empty === '' && T.nonstr === 5, 'vertėjas: nežinomas tekstas lieka koks buvo, tarpai kraštuose išlieka, ne tekstai neliečiami', T);

  // 2b) langas: visi skirtukai
  await pg.evaluate(() => N.Statyb.open(N.App, 'wall')); await pg.waitForTimeout(400);
  const H = await pg.evaluate(() => ({ title: (document.querySelector('#dlgf h2') || {}).textContent, tabs: [...document.querySelectorAll('.statyb [role="tab"]')].map((x) => [x.dataset.tab, x.textContent.trim()]) }));
  const names = Object.fromEntries(H.tabs);
  chk(H.tabs.length === 14 && names.qc === 'Quality control' && names.pay === 'Payments' && names.sup === 'Supply' && names.wall === 'Wall' && names.roof === 'Roof' && names.energy === 'Energy class' && names.mep === 'Services' && names.bear === 'Load-bearing elements' && names.norms === 'Building rules' && names.docs === 'Documents' && names.crew === 'Site crew' && !H.tabs.some((t) => LT.test(t[1])),
    'langas: 14 skirtukų pavadinimai angliški', H);
  let all = 0, left = 0; const frame = [], attrs = [], per = {}, texts = {};
  for (const [id] of H.tabs) { const r = await scan(pg, id); all += r.all; left += r.left.length; frame.push(...r.frame); attrs.push(...r.attrs); per[id] = r.left.length + '/' + r.all; texts[id] = r.text; if (r.left.length) per[id + '!'] = [...new Set(r.left)].slice(0, 4); }
  chk(!frame.length, 'langas: skirtukuose, antraštėse, lentelių galvose, mygtukuose, žymose ir sąrašuose lietuviškų raidžių nėra', frame.slice(0, 8));
  chk(!attrs.length, 'langas: užuominose (title, placeholder, aria-label) lietuviškų raidžių nėra', attrs.slice(0, 6));
  const own = ['wall', 'roof', 'floor', 'slab', 'found', 'energy', 'docs'].map((k) => +per[k].split('/')[0]);
  chk(own.every((n) => n === 0), 'langas: konstrukcijų, energinės klasės ir dokumentų skirtukai išversti visiškai', per);
  chk(all > 2500 && left / all < 0.03, `langas: iš ${all} tekstų su lietuviškomis raidėmis liko ${left} (${(left / all * 100).toFixed(1)} % – kitų sričių sąmatos eilučių ir apdailos pavadinimai)`, per);
  // 2c) esminiai sakiniai ir skaičių formatas
  chk(/Typical solution/.test(texts.wall) && /Layer \(inside to outside\)/.test(texts.wall) && /thickness \d+(\.\d)? cm/.test(texts.wall) && /reference U\(A\+\+\) ≤ 0\.\d+/.test(texts.wall) && /U is calculated to STR 2\.01\.02:2016 \(LST EN ISO 6946\)/.test(texts.wall),
    'siena: tipinis sprendimas, sluoksnių lentelė, storis, atskaitinė U ir pastaba su STR nuoroda – angliškai', texts.wall.slice(0, 300));
  chk(/\b0\.\d{3}\b/.test(texts.wall) && !/\b0,\d{3}\b/.test(texts.wall), 'skaičiai angliškai rašomi su tašku (U, λ, R)', (texts.wall.match(/\b0[.,]\d{3}\b/g) || []).slice(0, 5));
  chk(/Rafters by roof slope/.test(texts.roof) && /Snow load/.test(texts.roof) && /at \d+ cm centres/.test(texts.roof), 'stogas: gegnių lentelė, žingsnis ir sniego apkrova – angliškai', texts.roof.slice(0, 200));
  chk(/preliminary/i.test(texts.energy) && /not (a|an) .*certificate/i.test(texts.energy) && /What is missing for A\+\+?/.test(texts.energy), 'energinė klasė: „preliminarus, ne sertifikatas“ ir „ko trūksta“ – angliškai', texts.energy.slice(0, 300));
  chk(/check (it )?with (your|the) designer/i.test(texts.norms) && /not a legal (opinion|conclusion)/i.test(texts.norms) && /Formula:/.test(texts.norms) && !/teisin/i.test(texts.norms), 'normos: formulė, „ne teisinė išvada – patikrinkite su projektuotoju“ – angliškai', texts.norms.slice(0, 300));
  chk(/structural engineer/i.test(texts.bear) && !/galutin/i.test(texts.bear), 'laikantys elementai: „reikia konstruktoriaus skaičiavimo“ – angliškai', texts.bear.slice(0, 200));
  chk(/Material order by stage/.test(texts.crew) && /Cutting list: rafters and beams/.test(texts.crew) && /Work sheet for the crew/.test(texts.crew) && /Order reserve, %/.test(texts.crew), 'brigadai: užsakymo sąrašas, pjovimo sąrašas ir darbų žiniaraštis – angliškai', texts.crew.slice(0, 200));

  // 2d) viena siena (apimties pasirinkimas) ir perpiešimas po pakeitimo
  const W = await pg.evaluate(async () => { const S = N.Statyb, w = S.walls(N.App.p).find((x) => x.ext); S.open(N.App, 'wall', { wall: w.key }); await new Promise((r) => setTimeout(r, 400)); const t1 = document.querySelector('.statyb').innerText;
    const g = S.wallGet(N.App.p, w); S.wallSet(N.App.p, w, g.layers.map((l, i) => (i === 1 ? Object.assign({}, l, { t: l.t + 50 }) : l))); N.App.commit(); S.repaint(); await new Promise((r) => setTimeout(r, 400)); const t2 = document.querySelector('.statyb').innerText; S.wallReset(N.App.p, w); N.App.commit(); S.open(N.App, 'wall', { wall: null }); return { t1, t2 }; });
  chk(/Editing one wall:/.test(W.t1) && /(1 floor|floor 1) · external \((north|south|east|west) side\)/.test(W.t1) && !LT.test(W.t1), 'vienos sienos redagavimas: sienos pavadinimas („floor 1 · external (… side)“) ir tekstai angliški', W.t1.slice(0, 400));
  chk(/Layers changed manually|own layers|Restore/.test(W.t2) && !LT.test(W.t2), 'po pakeitimo langas perpiešiamas ir vėl išverčiamas', W.t2.slice(0, 300));

  // 2e) dokumentai: CSV ir PDF tekstai
  const D = await pg.evaluate(() => { const S = N.Statyb, p = N.App.p, cells = (csv) => csv.replace(/^\ufeff/, '').split('\r\n').map((ln) => (ln.match(/"((?:[^"]|"")*)"/g) || []).map((c) => c.slice(1, -1).replace(/""/g, '"')));
    const out = [], doc = { addPage() {}, setFont() {}, fs: 8, setFontSize(z) { doc.fs = z; }, getFontSize() { return doc.fs; }, getTextWidth(t) { return String(t).length * doc.fs * 0.18; }, setTextColor() {}, setDrawColor() {}, setLineWidth() {}, setFillColor() {}, line() {}, rect() {}, text(t) { out.push(String(t)); }, splitTextToSize(t) { return [String(t)]; } };
    S.pdfPages(doc, p, null); S.crewPdfPages(doc, p, null);
    return { layers: cells(S.layersCSV(p)), order: cells(S.orderCSV(p)), cut: cells(S.cutCSV(p)), work: cells(S.workCSV(p)), mep: cells(S.mepCSV(p)), pdf: out }; });
  const head = (rows) => rows.slice(0, 3).map((r) => r.join(' | ')).join(' / ');
  const ltCells = (rows) => rows.flat().filter((c) => LT.test(c));
  chk(/Material/.test(head(D.order)) && /Reserve/.test(head(D.order)) && /Order/.test(head(D.order)) && D.order.flat().some((c) => /^Concrete C\d+\/\d+$/.test(c)) && D.order.flat().some((c) => /^\d+ (bags|buckets|pallets|rolls|packs) of /.test(c)), 'CSV „medžiagų užsakymas“: antraštės, medžiagos ir pakuotės angliškai', head(D.order));
  chk(/Layer|Construction/.test(head(D.layers)) && D.layers.flat().includes('Ceramic blocks') && D.cut.flat().some((c) => /^Rafter/.test(c)) && D.work.flat().some((c) => /Hours|Labour hours/.test(c)) && D.mep.flat().some((c) => /Quantity/.test(c)), 'CSV: sluoksniai, pjovimo sąrašas, darbų žiniaraštis ir inžinerijos kiekiai – angliškai', [head(D.layers), head(D.cut), head(D.work)]);
  const csvAll = [D.layers, D.order, D.cut, D.work, D.mep].flat(2).filter((c) => /[A-Za-zÀ-ž]{3}/.test(c)), csvLt = csvAll.filter((c) => LT.test(c));
  chk(csvAll.length > 300 && csvLt.length / csvAll.length < 0.08 && !ltCells(D.layers).length && !ltCells(D.cut).length, `CSV: iš ${csvAll.length} tekstinių langelių su lietuviškomis raidėmis – ${csvLt.length} (sąmatos eilučių apdailos pavadinimai); sluoksnių ir pjovimo sąrašai – išversti visiškai`, [...new Set(csvLt)].slice(0, 6));
  const pdfT = D.pdf.filter((s) => /[A-Za-zÀ-ž]{3}/.test(s)), pdfLt = pdfT.filter((s) => LT.test(s));
  chk(D.pdf.some((s) => /^(Construction|Structural) layers$/.test(s)) && D.pdf.includes('Building services quantities') && D.pdf.some((s) => /^Material order list by stage/.test(s)) && D.pdf.some((s) => /^Cutting list: rafters and beams/.test(s)) && D.pdf.some((s) => /^Work sheet for the crew/.test(s)), 'PDF: lapų antraštės angliškos (sluoksniai, inžinerijos kiekiai, užsakymas, pjovimas, darbai)', D.pdf.filter((s) => s.length > 12).slice(0, 6));
  chk(pdfT.length > 200 && pdfLt.length / pdfT.length < 0.08 && !D.pdf.some((s) => /€/.test(s) && /crew|Work sheet/.test(s)), `PDF: iš ${pdfT.length} tekstų su lietuviškomis raidėmis – ${pdfLt.length}`, [...new Set(pdfLt)].slice(0, 6));

  // 2f) 3D pjūvio skydelis ir įėjimai
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); const v = N.App.v3; if (v && v.statybSet) { v.rebuild(); v.statybSet({ cut: true, only: true, kind: 'roof', open: true }); } }); await pg.waitForTimeout(600);
  const V = await pg.evaluate(() => { const pop = document.querySelector('.v3statyb'), b = document.getElementById('v3statyb'), m = document.querySelector('#menu [data-m="statyb"]'); const r = { pop: pop ? pop.innerText : '', btn: b ? b.title : '', menu: m ? m.textContent + ' | ' + m.title : '' }; const v = N.App.v3; if (v && v.statybSet) v.statybSet({ cut: false, only: false, open: false }); return r; });
  chk(/Structure only/.test(V.pop) && /Section with layers/.test(V.pop) && !LT.test(V.pop), '3D skydelis: „Tik konstrukcija“, „Pjūvis su sluoksniais“ ir sluoksnių sąrašas – angliškai', V.pop.slice(0, 300));
  chk(/3D section with layers/.test(V.btn) && /Structures: layers, U-values, energy class/.test(V.menu) && !LT.test(V.btn + V.menu), '3D mygtuko užuomina ir meniu punktas – angliški', V);

  // 2g) versijos: paprastoje versijoje nieko nematyti, kaina ta pati, perjungus atgal – vėl angliškai
  const Vs = await pg.evaluate(async () => { N.UIStart.setVersion('simple', true); await new Promise((r) => setTimeout(r, 400)); const hid = getComputedStyle(document.querySelector('#menu [data-m="statyb"]')).display, est = N.estimate(N.App.p, { extras: false }).total; N.UIStart.setVersion('builder', true); await new Promise((r) => setTimeout(r, 400)); N.Statyb.open(N.App, 'energy'); await new Promise((r) => setTimeout(r, 400)); const t = document.querySelector('.statyb').innerText; document.getElementById('dlg').close('ok'); return { hid, est, t }; });
  chk(Vs.hid === 'none' && Vs.est === en.est && /Energy class/.test(Vs.t) && !LT.test(Vs.t), 'versijų perjungimas angliškai: paprastoje versijoje įėjimo nėra, kaina ta pati, grįžus – langas angliškas', [Vs.hid, Vs.est, en.est]);
  chk(!E.errs.length, 'angliškai: be puslapio klaidų', E.errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB I18N EN: KLAIDA ${bad}` : `STATYB I18N EN: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
srv.listen(0, () => run().catch((e) => { console.error(e); process.exit(1); }));
