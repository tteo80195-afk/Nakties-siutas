/* TIKSLUMAS: invariantų testas – tas pats skaičius visuose rodiniuose ir eksportuose.
   Tikrinama 29 šablonuose (N.TEMPLATES) ir visuose tests/golden/projects/*.json (be failų, prasidedančių „_“).
   Invariantai:
     I-KAINA     du skaičiai visur (ARCHITEKTURA-v2 E1): tarpinė suma = Σ ne-„extras“ eilučių = E.base.total (= E.subtotal) ir
                 statybos kaina = E.total = tarpinė + Σ priedų eilučių (etapas „extras“, N.Core.extrasLines: pavadinimas, kiekis × vieneto
                 kaina, pagrindimas); tie patys skaičiai – sąmatos skydelyje (DOM), PDF tekste (jsPDF text kvietimai), XLSX (N.XLSX.build →
                 ZIP → lapų XML), CSV (N.estimateCSV), simuliacijoje (N.Price.summary, „Statybos“ skydelis, N.Schedule paskirstymas);
                 statybininko režimas (antkainis) – tie patys du skaičiai × antkainis, priedai įvardyti (T53).
     I-PLOTAS    vienas plotas: naudingasis / bendrasis / statybinis ir kiekvienos patalpos plotas = N.Core.areas(p):
                 sąmatos skydelis ir plotų lentelė (DOM), plano užrašai (N.drawLevel), PDF, XLSX, CSV, IFC (IfcSpace NetFloorArea),
                 DXF (plano užrašai) ir brėžinio lapo eksplikacija.
     I-KIEKIS    kiekiai plane = sąmatoje: poliai (pamatų planas – PAM-03, žinomas T56), rozetės, jungikliai, šviestuvai,
                 dūmų detektoriai (inžinerinis planas – ELE eilutės), langai ir durys (angų žiniaraštis – sąmatos eilutės), laiptai.
     I-BEKAINOS  joks elementas be kainos nedingsta tyliai: kodas be kainos lieka eilute su žyma „Trūksta kainos“ (src 'missing') ir
                 perspėjimu skydelyje; projekto kodai (add() eilutės, daiktai, apdaila) turi kainą N.Core.PriceBook; „extras“ (GRF-*) –
                 ne kainyno prekės: turi vieneto kainą ir pagrindimą; statinė patikra – estimate.js kodai.
     I-NORMOS    kiekvienos normų taisyklės būsena ∈ {Atitinka, Neatitinka, Nepatikrinta, Netaikoma}; klaida patikroje → Nepatikrinta.
     I-BALANSAS  Σ etapų = total = Σ eilučių t; Σ m + Σ d = total; rodomų suapvalintų sumų skirtumas ≤ eilučių sk. × 0,5 €.
     I-DETERM    N.estimate du kartus – tas pats; sumaišius p.rooms ir p.items – tos pačios sumos ir plotai (±0,01).
   Kiekvienam invariantui – bent viena TYČINĖ mutacija (programos funkcija laikinai sugadinama naršyklėje), kurią testas turi pagauti.
   Būsenos: ok; known (žinomas radinys iš KNOWN sąrašo – taiso kiti agentai; T43/T49/T56 jau ištaisyti); radinys TK-3xx (šio testo rastas, aprašytas ataskaitoje);
   KLAIDA – naujas neužregistruotas pažeidimas.
   Paleidimas: node tests/tikslumas-invariantai.js [--only=šablonas1,šablonas2] [--tk-known]
     --tk-known – TK-3xx radinius laikyti žinomais (exit 0, jei nėra kitų pažeidimų); numatytai TK-3xx = nauji pažeidimai → exit 1.
   Ataskaita: docs/reports/tikslumas-invariantai.md (+ .json). HTTP serveris – listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..', 'app');
const PDIR = path.join(__dirname, 'golden', 'projects');
const REP = process.env.REP || path.join(__dirname, '..', 'docs', 'reports');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const TK_KNOWN = process.argv.includes('--tk-known');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);

const INVS = ['I-KAINA', 'I-PLOTAS', 'I-KIEKIS', 'I-BEKAINOS', 'I-NORMOS', 'I-BALANSAS', 'I-DETERM'];

/* Žinomi radiniai (taiso kiti agentai): tikrinimo ID šablonas → bilietas. */
const KNOWN = [
  // Ištaisyta ir žalia ant tikslumas (po naktis-cedreo suliejimo): T56 (poliai – viena funkcija sąmatai ir planui), T49 (eilutė be kainos lieka su žyma
  // „Trūksta kainos“, src 'missing'), T43 (normų būsenos atitinka / neatitinka / nepatikrinta / netaikoma; išimtis → nepatikrinta).
  // Formatas: { re: /^patikrinimo\.id$/, t: 'T00', why: 'kas ir kas taiso' }
];
/* Šio testo radiniai (TK-3xx). Užpildyta po pirmo paleidimo; hipotezės – failas:eilutė. */
const TK = [
  { id: 'TK-301', re: /^kaina\.csv\.baze$/, title: 'CSV sąmata nerodo tarpinės sumos (sąmatos be priedų) – rodo tik „Iš viso, €“ (statybos kaina)',
    hyp: 'app/js/quantities.js:206 (N.estimateCSV) santraukoje rašo tik Math.round(est.total); priedų eilutės CSV yra (etapas „Priedai pagal statybų grafiką“), bet antrasis skaičius – tarpinė suma est.base.total, kurią rodo sąmatos ir „Statybos“ skydeliai, PDF ir XLSX („Tarpinė suma (sąmata be priedų)“), – CSV neįvardytas. Taisymas: prieš „Iš viso, €“ pridėti eilutę „Tarpinė suma (sąmata be priedų), €“ = est.base.total (arba N.Price.xlsxRows(PS), kaip xlsx.js:134). Ankstesnė TK-301 versija (CSV be priedų) išspręsta V2-E1 modeliu. Nepataisyta – kainos santrauka yra S2 (T33 / V2-E1) tema.' },
  { id: 'TK-302', re: /^plotas\.pdf\.normu-lapas$/, title: 'PDF normų lape naudingasis / bendrasis plotas apvalinamas dukart (103,548 → 103,55 → „103,6 m²“), santraukoje – „103,5 m²“',
    hyp: 'app/js/norms.js:2336–2337 (pdfPage): plotai imami iš areaRows(p).rows[kind=total].area, kurie jau suapvalinti iki 0,01 (core/areas.js:312 r2), ir dar kartą formatuojami N.fmtN(v, 1). Taisymas: ar.forEach – imti nesuapvalintus A.naud / A.bend / A.gross (arba areaRows grąžinti ir nesuapvalintą reikšmę). Nepataisyta – norms.js šiuo metu keičia N1.' },
  { id: 'TK-303', re: /^determ\.tvarka$/, title: 'Sąmata priklauso nuo p.rooms ir p.items tvarkos: inžinerinių sistemų kiekiai (kabeliai ELE-40/41/42, vamzdžiai INZ-60…63, ortakiai INZ-72, tranšėjos PAM-04/PAR-06/INZ-81/84) keičiasi sumaišius masyvus',
    hyp: 'app/js/engineering.js:150–151 pickRoom() grąžina PIRMĄ tinkamo tipo patalpą pagal p.rooms tvarką (elektros skydo – engineering.js:1031, šilumos šaltinio ir kolektoriaus – :1268, rekuperatoriaus – :1485 vieta), todėl kai name dvi tokio paties tipo patalpos (du koridoriai, dvi vonios), sumaišius patalpas keičiasi trasų pradžia ir ilgiai; daiktų tvarka keičia p.items.find() pasirinkimus (pvz. rekuperatorius – engineering.js:1480) ir godžiai jungiamų taškų (prietaisų, stovų – engineering.js:1395–1440) eilę. Ištaisyta: N.Eng.generate ir tranšėjų skaičiavimas dirba su N.Eng.canon(p) – patalpos surikiuotos (aukštas, plotas ↓, centroidas y, x), daiktai (aukštas, x, y, kodas), ne pagal id; pickRoom tarp to paties tipo patalpų – arčiau įvadų (gatvės) pusės; fasado kiekiai apvalinami be slankiojo kablelio triukšmo. Kontrolė – tests/tikslumas-determinizmas.js (29 šablonai × 3 permutacijos).' },
];
/* Patikrinta, ne defektas (aprašoma ataskaitoje). */
const NOTES = [
  { id: 'TK-304', title: 'GRF-* priedų kodai (GRF-NIE, GRF-MIT, GRF-BRA, GRF-SIL, GRF-ZIE, GRF-GEO, GRF-KIT) neturi N.Core.PriceBook įrašo – patikrinta, ne defektas',
    text: 'Priedų eilutes kuria core/price-summary.js extrasLines (ne estimate.js add()), jų kaina – grafiko vieneto kaina (l.unitPrice) su pagrindimu (l.b.f), kiekis × vieneto kaina = suma, src „est“. Kainyno (PriceBook) įrašas jiems nereikalingas: N.PriceUnc.status() juos laiko preliminariomis („est“, ne „missing“ – „Trūksta kainos“ neperspėja), užsakymai tiekėjams (grk.js) juos praleidžia (m = 0), statybininko įkainiai (pro.js) jų neperrašo – teisinga, nes kaina išvestinė iš grafiko. Ankstesnis „bekainos.projekto-kodai“ pažeidimas buvo testo taisyklės klaida: dabar kainyno patikra taikoma tik add() eilutėms ir projekto daiktų / apdailos kodams, o „extras“ eilutėms – atskira taisyklė „bekainos.priedai“ (pavadinimas, kiekis > 0, baigtinė vieneto kaina, kiekis × vieneto kaina = suma ±0,01 €, pagrindimas, ne „missing“). Liekamoji rizika: jei kas nors GRF-* eilutę pridėtų per add(), ji taptų „Trūksta kainos“ (0 €) – tai pagautų bekainos.perspejimas / kaina.modelis.' },
];

/* ======================= Naršyklės pusė ======================= */
function pageLib() {
  const INV = (window.INV = {});
  const A = N.App;
  const norm = (s) => String(s == null ? '' : s).replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
  const money = (s) => { s = norm(s); const neg = /^[−-]/.test(s); const d = s.replace(/[^\d,.]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'); const v = parseFloat(d); return isFinite(v) ? (neg ? -v : v) : NaN; };
  const num = (s) => { s = norm(s).replace(/ /g, ''); const m = s.match(/[−-]?\d+(?:,\d+)?/); return m ? parseFloat(m[0].replace('−', '-').replace(',', '.')) : NaN; };
  const r2 = (v) => Math.round(v * 100) / 100;
  const f2 = (v) => (v == null || !isFinite(v) ? String(v) : (Math.round(v * 100) / 100).toFixed(2));
  INV.norm = norm; INV.money = money; INV.num = num;
  const msMatch = (got, exp, tol) => { const e = exp.slice(); const miss = []; got.forEach((g) => { const i = e.findIndex((x) => Math.abs(x - g) <= tol); if (i < 0) miss.push(g); else e.splice(i, 1); }); return { miss, left: e }; };
  const clone = (p) => N.normalize(JSON.parse(JSON.stringify(p)));
  INV.clone = clone;

  INV.load = (src) => {
    if (src.tpl) A.newFromTemplate(src.tpl); else A.setProject(N.normalize(JSON.parse(JSON.stringify(src.json))), true);
    A._est = null;
    return A.p;
  };
  INV.refresh = () => { A._est = null; A._simModel = null; if (A.p) A.p._rev = (A.p._rev || 0) + 1; };

  /* ---------- šaltiniai ---------- */
  INV.pdfTexts = async (p, opts) => {
    await N._pdfLib.loadPdf();
    const Orig = window.jspdf.jsPDF;
    if (!Orig.__inv) {
      const W = function (...a) { const d = new Orig(...a); const ot = d.text; d.text = function (t, ...r) { if (INV._tx) INV._tx.push(Array.isArray(t) ? t.join(' ') : String(t)); return ot.call(this, t, ...r); }; return d; };
      Object.assign(W, Orig); W.API = Orig.API; W.__inv = true; window.jspdf.jsPDF = W;
    }
    INV._tx = [];
    N._pdfFast = true;
    try {
      await N.exportPDF(p, null, Object.assign({ format: 'a4', kind: 'full', galerija: false, planai: false, apdaila: true, fasadai: false, pjuviai: false, isklotines: false, mazgai: false, spalvoti: false, samata: true, normos: true, inzinerija: false }, opts || {}));
    } finally { N._pdfFast = false; }
    const t = INV._tx.map(norm); INV._tx = null;
    return t;
  };
  INV.xlsx = (p) => {
    const u8 = N.XLSX.build(p);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), dec = new TextDecoder();
    const files = {}; let i = 0;
    while (i + 30 <= u8.length && dv.getUint32(i, true) === 0x04034b50) {
      const sz = dv.getUint32(i + 18, true), n = dv.getUint16(i + 26, true), x = dv.getUint16(i + 28, true);
      files[dec.decode(u8.subarray(i + 30, i + 30 + n))] = dec.decode(u8.subarray(i + 30 + n + x, i + 30 + n + x + sz));
      i += 30 + n + x + sz;
    }
    const dp = new DOMParser();
    const wb = dp.parseFromString(files['xl/workbook.xml'], 'application/xml');
    const names = [...wb.getElementsByTagName('sheet')].map((s) => s.getAttribute('name'));
    const out = {};
    names.forEach((nm, k) => {
      const doc = dp.parseFromString(files['xl/worksheets/sheet' + (k + 1) + '.xml'], 'application/xml');
      const rows = [];
      [...doc.getElementsByTagName('row')].forEach((r) => {
        const ri = +r.getAttribute('r') - 1; const row = (rows[ri] = []);
        [...r.getElementsByTagName('c')].forEach((c) => {
          const ref = c.getAttribute('r'); const col = ref.replace(/\d+/g, '').split('').reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1;
          const v = c.getElementsByTagName('v')[0], tt = c.getElementsByTagName('t')[0], f = c.getElementsByTagName('f')[0];
          row[col] = { v: v ? +v.textContent : tt ? tt.textContent : null, f: f ? f.textContent : null };
        });
      });
      out[nm] = rows;
    });
    return out;
  };
  const csvParse = (s) => s.replace(/^﻿/, '').split(/\r\n/).map((ln) => { const out = []; let cur = '', q = false; for (let i = 0; i < ln.length; i++) { const c = ln[i]; if (q) { if (c === '"' && ln[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ';') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; });
  const csvNum = (s) => parseFloat(String(s).replace(',', '.'));
  INV.renderPanel = (step, normsOpen) => {
    const st = A.step, no = A.normsOpen;
    A.step = step; A.normsOpen = !!normsOpen;
    try { A.renderPanel(); const pb = document.querySelector('#pb'); const box = document.createElement('div'); box.innerHTML = pb.innerHTML; return box; }
    finally { A.step = st; A.normsOpen = no; }
  };

  /* ---------- tikrinimai ---------- */
  INV.run = async (p, o = {}) => {
    const only = o.only ? new Set(o.only) : null;
    const want = (inv) => !only || only.has(inv);
    const R = [];
    const put = (inv, id, ok, msg, extra) => R.push(Object.assign({ inv, id, st: ok === null ? 'na' : ok ? 'ok' : 'bad', msg: ok ? '' : msg }, extra || {}));
    const near = (a, b, tol) => isFinite(a) && isFinite(b) && Math.abs(a - b) <= tol + 1e-9;
    const E = N.estimate(p);
    const PS = N.Price ? N.Price.summary(p, { est: E }) : null;
    const Ar = N.Core.areas(p);
    const roomsA = Ar.levels.flatMap((l) => l.rooms.map((r) => Object.assign({ li: l.li }, r)));
    const needPdf = want('I-KAINA') || want('I-PLOTAS') || want('I-KIEKIS') || want('I-BALANSAS');
    const T = needPdf ? await INV.pdfTexts(p) : [];
    const idx = (s, from = 0) => { for (let i = from; i < T.length; i++) if (T[i] === s) return i; return -1; };
    const ui = want('I-KAINA') || want('I-PLOTAS') || want('I-BALANSAS') || want('I-BEKAINOS') ? INV.renderPanel('cost') : null;
    const X = want('I-KAINA') || want('I-PLOTAS') ? INV.xlsx(p) : null;
    const xFind = (sheet, label) => { const rows = (X && X[sheet]) || []; for (const r of rows) if (r && r[0] && typeof r[0].v === 'string' && norm(r[0].v) === norm(label)) return r; return null; };
    const csv = want('I-KAINA') || want('I-PLOTAS') ? csvParse(N.estimateCSV(p)) : null;
    const cFind = (label, col = 0) => (csv || []).find((r) => norm(r[col]) === label || norm(r[col]).replace(/ \(su PVM\)$/, '') === label); // TK-401: etiketės „… (su PVM)“

    /* ===== I-KAINA ===== */
    // ARCHITEKTURA-v2 E1: priedai pagal grafiką – sąmatos etapo „extras“ eilutės; bazė (tarpinė suma) = Σ ne-extras = E.base.total; statybos kaina = E.total
    const XL = E.lines.filter((l) => l.stage === 'extras');
    const base = E.base && E.base.total != null ? E.base.total : E.subtotal != null ? E.subtotal : E.total - XL.reduce((a, l) => a + l.t, 0);
    if (want('I-KAINA')) {
      const sNon = E.lines.filter((l) => l.stage !== 'extras').reduce((a, l) => a + l.t, 0), sX = XL.reduce((a, l) => a + l.t, 0);
      put('I-KAINA', 'kaina.modelis', near(base, sNon, 0.01) && near(E.total, base + sX, 0.01) && (E.subtotal == null || near(E.subtotal, base, 0.01)), `bazė (E.base.total) ${f2(base)}, Σ ne-extras eilučių ${f2(sNon)}, E.subtotal ${f2(E.subtotal)}; E.total ${f2(E.total)} ≠ bazė + Σ extras ${f2(base + sX)}`);
      { const bad = XL.filter((l) => !norm(l.name) || !(l.qty > 0) || !isFinite(l.unitPrice) || !near(l.qty * l.unitPrice, l.t, 0.01) || !(l.b && norm(l.b.f)) || (l.sub === 'other' && Math.abs(l.t) > 1));
        put('I-KAINA', 'kaina.priedai.eilutes', !bad.length, 'priedų eilutės be pavadinimo, kiekio × vieneto kainos ar pagrindimo (arba neįvardyti „kiti pokyčiai“ > 1 €): ' + bad.map((l) => `${l.id} „${l.name}“ ${f2(l.t)} €`).join('; ')); }
      put('I-KAINA', 'kaina.suvestine', PS && near(PS.base, base, 0.01) && near(PS.total, E.total, 0.01), `N.Price.summary bazė ${PS && f2(PS.base)} / iš viso ${PS && f2(PS.total)} ≠ sąmata be priedų ${f2(base)} / E.total ${f2(E.total)}`);
      if (PS) {
        const bad = PS.adds.filter((a) => !norm(a.name) || (a.key === 'other' && Math.abs(a.amount) > 1));
        put('I-KAINA', 'kaina.priedai.ivardyti', !bad.length, 'neįvardyti priedai: ' + bad.map((a) => `„${a.name}“ ${f2(a.amount)} €`).join('; '));
        const s = PS.base + PS.adds.reduce((a, x) => a + x.amount, 0);
        put('I-KAINA', 'kaina.baze+priedai', near(s, PS.total, 0.01), `bazė ${f2(PS.base)} + priedai = ${f2(s)} ≠ statybos kaina ${f2(PS.total)}`);
      }
      // sąmatos skydelis (DOM)
      { const pr = ui.querySelector('.price1');
        const db = pr ? +pr.dataset.base : NaN, dt = pr ? +pr.dataset.total : NaN;
        put('I-KAINA', 'kaina.ui.baze', near(db, base, 0.5), `skydelio tarpinė suma ${db} ≠ sąmata be priedų ${f2(base)}`);
        put('I-KAINA', 'kaina.ui.statybos', near(dt, E.total, 0.5), `skydelio statybos kaina ${dt} ≠ E.total ${f2(E.total)}`);
        const big = money((ui.querySelector('.big b') || {}).textContent);
        put('I-KAINA', 'kaina.ui.antraste', near(big, E.total, 0.5), `antraštė „Namo kaina“ ${big} ≠ ${f2(E.total)}`);
        const bars = [...ui.querySelectorAll('button.bar[data-ost]')];
        const bs = bars.map((b) => { const st = E.stages.find((s) => s.key === b.dataset.ost); const v = money(b.querySelector('em').textContent); return { k: b.dataset.ost, v, c: st ? st.cost : NaN }; });
        const bb = bs.filter((x) => !near(x.v, x.c, 0.5));
        put('I-KAINA', 'kaina.ui.etapai', bars.length === E.stages.length && !bb.length, `etapų juostos (${bars.length}/${E.stages.length}): ` + bb.map((x) => `${x.k} rodoma ${x.v} ≠ ${f2(x.c)}`).join('; '));
        if (PS) { const rows = [...ui.querySelectorAll('.price1 .pr-a span')].map((s) => norm(s.textContent));
          const miss = PS.adds.filter((a) => !rows.some((r) => r.includes(norm(a.name))));
          put('I-KAINA', 'kaina.ui.priedai', rows.length === PS.adds.length && !miss.length, `skydelyje priedų ${rows.length}, suvestinėje ${PS.adds.length}; trūksta: ${miss.map((a) => a.name).join('; ')}`); }
      }
      // PDF
      { const iS = (() => { for (let i = 0; i < T.length - 1; i++) if (T[i] === 'Sąmata' && /^(Darbai ir medžiagos|Savikaina)/.test(T[i + 1])) return i; return -1; })();
        let cur = iS; const bad = [], pst = [];
        if (iS < 0) bad.push('PDF nerastas skyrius „Sąmata“');
        else E.stages.forEach((st) => { const j = idx(st.name, cur + 1); if (j < 0) { bad.push(`etapas „${st.name}“ nerastas`); return; } const v = money(T[j + 2]); pst.push({ st, v, j }); if (!near(v, st.cost, 0.5)) bad.push(`${st.name}: PDF ${T[j + 2]} ≠ ${f2(st.cost)}`); cur = j; });
        put('I-KAINA', 'kaina.pdf.etapai', iS >= 0 && !bad.length, bad.join('; '));
        INV._pdfStages = pst;
        const it = T.findIndex((t, i) => i > cur && (t === 'Iš viso' || t === 'Iš viso (su PVM)'));
        INV._pdfTotal = it >= 0 ? money(T[it + 2]) : NaN;
        put('I-KAINA', 'kaina.pdf.suma', near(INV._pdfTotal, E.total, 0.5), `PDF sąmatos „Iš viso“ ${it >= 0 ? T[it + 2] : 'nerasta'} ≠ E.total ${f2(E.total)}`);
        const tb = []; T.forEach((t, i) => { if (t === 'Tarpinė suma (sąmata be priedų)') tb.push(money(T[i + 1])); });
        put('I-KAINA', 'kaina.pdf.baze', XL.length ? tb.length >= 2 && tb.every((v) => near(v, base, 0.5)) : null, `PDF „Tarpinė suma (sąmata be priedų)“ ${tb.join(' / ') || 'nerasta'} (laukta santraukoje ir sąmatoje) ≠ ${f2(base)}`);
        const is = idx('Statybos kaina'), sv = is >= 0 ? money(T[is + 1]) : NaN;
        put('I-KAINA', 'kaina.pdf.statybos', near(sv, E.total, 0.5), `PDF santraukos „Statybos kaina“ ${is >= 0 ? T[is + 1] : 'nerasta'} ≠ ${f2(E.total)}`);
        const ik = idx('STATYBOS KAINA'), kv = ik >= 0 ? money(T[ik + 1]) : NaN;
        put('I-KAINA', 'kaina.pdf.virselis', near(kv, E.total, 0.5), `PDF viršelio KPI ${ik >= 0 ? T[ik + 1] : 'nerasta'} ≠ ${f2(E.total)}`);
        if (PS) { const miss = PS.adds.filter((a) => !T.some((t, i) => i > iS && t.includes(norm(a.name))));
          put('I-KAINA', 'kaina.pdf.priedai', !miss.length, 'PDF sąmatoje neįvardyti priedai: ' + miss.map((a) => `${a.name} ${f2(a.amount)} €`).join('; ')); }
      }
      // XLSX
      { const b5 = X['Santrauka'] && X['Santrauka'][4] && X['Santrauka'][4][1];
        put('I-KAINA', 'kaina.xlsx.santrauka', b5 && near(b5.v, E.total, 0.01), `XLSX Santrauka B5 ${b5 && b5.v} ≠ ${f2(E.total)}`);
        const S = X['Sąmata'] || []; const tot = S.find((r) => r && r[2] && r[2].v === 'IŠ VISO');
        const body = S.slice(1).filter((r) => r && r[1] && r !== tot);
        const sumH = body.reduce((a, r) => a + (r[7] && typeof r[7].v === 'number' ? r[7].v : 0), 0);
        const nX = body.filter((r) => r[0] && r[0].v === (E.stages.find((s) => s.key === 'extras') || {}).name).length;
        put('I-KAINA', 'kaina.xlsx.samata', tot && near(tot[7].v, E.total, 0.01) && near(sumH, E.total, 0.01) && nX === XL.length, `XLSX Sąmata IŠ VISO ${tot && tot[7] && tot[7].v}, Σ eilučių H ${f2(sumH)} ≠ ${f2(E.total)}; priedų eilučių ${nX}/${XL.length}`);
        const R0 = X['Santrauka'] || []; const hi = R0.findIndex((r) => r && r[0] && r[0].v === 'Etapas');
        const bad = [];
        E.stages.forEach((st) => { const r = R0.slice(hi + 1).find((x) => x && x[0] && x[0].v === st.name); if (!r) bad.push(st.name + ' nerastas'); else if (!near(r[1].v, st.cost, 0.01)) bad.push(`${st.name}: ${r[1].v} ≠ ${f2(st.cost)}`); });
        put('I-KAINA', 'kaina.xlsx.etapai', hi >= 0 && !bad.length, bad.join('; '));
        if (PS) {
          const rb = xFind('Santrauka', 'Tarpinė suma (sąmata be priedų), €'), rt = xFind('Santrauka', 'Iš viso (statybos kaina), €');
          const nAdd = R0.filter((r) => r && r[0] && typeof r[0].v === 'string' && /^[+−] .+, €$/.test(r[0].v)).length;
          put('I-KAINA', 'kaina.xlsx.priedai', rb && rt && near(rb[1].v, base, 0.01) && near(rt[1].v, E.total, 0.01) && nAdd === PS.adds.length, `XLSX tarpinė suma ${rb && rb[1].v} (laukta ${f2(base)}), iš viso ${rt && rt[1].v} (laukta ${f2(E.total)}), priedų eilučių ${nAdd}/${PS.adds.length}`);
          const Et = X['Etapai'] || []; const tr = Et.find((r) => r && r[2] && /^Statybos kaina/.test(String(r[2].v)));
          const nE = Et.filter((r) => r && typeof (r[0] || {}).v === 'number').length;
          put('I-KAINA', 'kaina.xlsx.grafikas', tr && tr[7] && near(tr[7].v, E.total, nE * 0.5), `XLSX Etapai „${tr && tr[2].v}“ ${tr && tr[7] && tr[7].v} ≠ E.total ${f2(E.total)} (leistina ±${nE * 0.5} – ${nE} etapų sumos suapvalintos)`);
        }
      }
      // CSV
      { const r = cFind('Iš viso, €'); const tr = (csv || []).find((x) => x[2] === 'IŠ VISO');
        put('I-KAINA', 'kaina.csv.suma', r && Math.abs(csvNum(r[1]) - E.total) <= 0.5 && tr && near(csvNum(tr[7]), E.total, 0.006), `CSV „Iš viso, €“ ${r && r[1]}, IŠ VISO ${tr && tr[7]} ≠ ${f2(E.total)}`);
        const h0 = (csv || []).findIndex((x) => x[0] === 'Etapas');
        const lines = (csv || []).slice(h0 + 1, (csv || []).indexOf(tr));
        const s = lines.reduce((a, x) => a + csvNum(x[7]), 0);
        const xName = (E.stages.find((st) => st.key === 'extras') || {}).name;
        const nX = lines.filter((x) => x[0] === xName && norm(x[2])).length;
        put('I-KAINA', 'kaina.csv.eilutes', lines.length === E.lines.length && near(s, E.total, 0.005 * lines.length + 0.01) && nX === XL.length, `CSV eilučių ${lines.length}/${E.lines.length}, Σ ${f2(s)} ≠ ${f2(E.total)}; priedų eilučių su pavadinimu ${nX}/${XL.length}`);
        if (XL.length) { const rb = (csv || []).find((x) => /tarpinė suma|be priedų/i.test(x[0] || ''));
          put('I-KAINA', 'kaina.csv.baze', rb && Math.abs(csvNum(rb[1]) - base) <= 0.5, `CSV nerodo tarpinės sumos (sąmatos be priedų) ${Math.round(base)} €${rb ? ': rodoma ' + rb[1] : ''}; rodoma tik „Iš viso, €“ ${Math.round(E.total)} €`); }
      }
      // simuliacija („Statybos“ skydelis ir grafikas)
      if (PS && A.simModel && A.p === p) {
        const sb = INV.renderPanel('build');
        const pr = sb.querySelector('.price1');
        put('I-KAINA', 'kaina.sim.ui', pr && near(+pr.dataset.base, base, 0.5) && near(+pr.dataset.total, E.total, 0.5), `„Statybos“ skydelio tarpinė suma ${pr && pr.dataset.base} / statybos ${pr && pr.dataset.total} ≠ ${f2(base)} / ${f2(E.total)}`);
        const kv = money((sb.querySelector('.kpi .hi b') || {}).textContent);
        put('I-KAINA', 'kaina.sim.kpi', near(kv, E.total, 0.5), `„Statybos“ KPI ${kv} ≠ ${f2(E.total)}`);
        const M = A.simModel(A.simStartDate());
        const ss = M.plan.stages.reduce((a, s) => a + s.cost, 0);
        put('I-KAINA', 'kaina.sim.grafikas', near(ss, E.total, M.plan.stages.length * 0.5), `Σ grafiko etapų ${f2(ss)} ≠ statybos kaina ${f2(E.total)} (leistina ±${M.plan.stages.length * 0.5} – etapų sumos suapvalintos)`);
        const ctx = M.ctx, geo = ctx.mit.geology ? 0 : ctx.geologyCost || 0;
        const mapped = ctx.stages.filter((s) => !s.notInEst).reduce((a, s) => a + s.mapped, 0);
        put('I-KAINA', 'kaina.sim.bazinis', near(mapped, base - geo, 0.01), `grafiko etapams paskirstyta ${f2(mapped)} ≠ sąmata be priedų ${f2(base)} − geologija ${f2(geo)}`);
      }
      // statybininko režimas (antkainis): tie patys du skaičiai × antkainis, priedai įvardyti
      if (N.Pro && N.Price) {
        const was = N.Pro.s.on; N.Pro.s.on = true;
        try {
          const cp = (v) => N.Pro.client(v);
          const P2 = N.Price.summary(p, { est: E, cp });
          const s = P2.base + P2.adds.reduce((a, x) => a + x.amount, 0);
          const bad = P2.adds.filter((a) => !norm(a.name));
          put('I-KAINA', 'kaina.pro.baze', near(P2.base, cp(base), 0.01) && near(P2.total, cp(E.total), 0.01) && near(s, P2.total, 0.01) && !bad.length, `antkainio režime tarpinė ${f2(P2.base)} (laukta ${f2(cp(base))}), iš viso ${f2(P2.total)} (laukta ${f2(cp(E.total))}), bazė + priedai ${f2(s)}, neįvardytų priedų ${bad.length}`);
          const c2 = csvParse(N.estimateCSV(p)); const rc = c2.find((r) => /^Kaina užsakovui, €/.test(r[0] || '')); // TK-401/403: „… (su PVM)“, centais
          const X2 = INV.xlsx(p); const rx = (X2['Santrauka'] || []).find((r) => r && r[0] && r[0].v === 'Statybos kaina užsakovui (su antkainiu), €');
          put('I-KAINA', 'kaina.pro.eksportai', rc && Math.abs(csvNum(rc[1]) - cp(E.total)) <= 0.5 && rx && near(rx[1].v, P2.total, 0.5), `antkainio režime CSV „Kaina užsakovui“ ${rc && rc[1]} (laukta ${Math.round(cp(E.total))}), XLSX statybos kaina užsakovui ${rx && rx[1].v} (laukta ${f2(P2.total)})`);
        } finally { N.Pro.s.on = was; }
      }
    }

    /* ===== I-PLOTAS ===== */
    if (want('I-PLOTAS')) {
      const ref = { naud: Ar.naud, bend: Ar.bend, build: Ar.build };
      // skydelis
      { const k = ui.querySelectorAll('.kpi > div');
        const vN = num(k[0] && k[0].querySelector('b').textContent), vB = num(k[1] && k[1].querySelector('b').textContent), vS = num(k[1] && (k[1].getAttribute('title') || '').replace(/^\D+/, ''));
        put('I-PLOTAS', 'plotas.ui.kpi', near(vN, ref.naud, 0.05 + 1e-6) && near(vB, ref.bend, 0.05 + 1e-6) && near(vS, ref.build, 0.05 + 1e-6), `skydelio KPI naud. ${vN} / bendr. ${vB} / statyb. ${vS} ≠ ${f2(ref.naud)} / ${f2(ref.bend)} / ${f2(ref.build)}`);
        const tab = ui.querySelector('table.atab:not(.sm)'); const got = {};
        if (tab) [...tab.querySelectorAll('tr')].forEach((tr) => { const td = tr.querySelectorAll('td'); if (td.length >= 2) got[norm(td[0].childNodes[0].textContent)] = num(td[1].textContent); });
        put('I-PLOTAS', 'plotas.ui.lentele', tab && near(got['Naudingasis plotas'], ref.naud, 0.05 + 1e-6) && near(got['Bendrasis plotas'], ref.bend, 0.05 + 1e-6) && near(got['Statybinis plotas'], ref.build, 0.05 + 1e-6), `plotų lentelė: ${JSON.stringify(got)} ≠ naud. ${f2(ref.naud)}, bendr. ${f2(ref.bend)}, statyb. ${f2(ref.build)}`);
        const rr = [...ui.querySelectorAll('.arooms tr.ar-room')].map((tr) => num(tr.querySelectorAll('td')[2].textContent));
        const m = msMatch(rr, roomsA.map((r) => r2(r.area)), 0.006);
        put('I-PLOTAS', 'plotas.ui.patalpos', rr.length === roomsA.length && !m.miss.length, `plotų lentelės patalpos (${rr.length}/${roomsA.length}): nesutampa ${m.miss.join(', ')}; neparodyta ${m.left.join(', ')}`);
      }
      // planas (N.drawLevel – tas pats piešinys kaip programos plane)
      { const bad = [];
        Ar.levels.forEach((l) => {
          const div = document.createElement('div'); div.innerHTML = `<svg>${N.drawLevel(p, l.li, { scale: 1 })}</svg>`;
          const got = [...div.querySelectorAll('text.lb tspan.mu2')].map((t) => num(t.textContent));
          const exp = l.rooms.map((r) => r.area).concat(p.rooms.filter((r) => r.level === l.li && N.isOutdoor(r)).map((r) => N.Core.areas.roomNetArea(p, r)));
          const m = msMatch(got, exp.map((v) => Math.round(v * 10) / 10), 0.051);
          if (m.miss.length) bad.push(`${l.name}: plane ${m.miss.join(', ')} m² neatitinka jokios patalpos`);
        });
        put('I-PLOTAS', 'plotas.planas', !bad.length, bad.join('; '));
      }
      // PDF
      { const bad = [], badN = [];
        const iN = idx('Plotai, energija ir normų patikra'); // normų lapas (norms.js pdfPage) – atskirai nuo santraukos (export.js)
        const D1 = 0.05 + 1e-6; // rodoma 1 skaitmens tikslumu
        const chk = (label, v) => T.forEach((t, i) => { if (t === label && /m²$/.test(T[i + 1] || '')) { const g = num(T[i + 1]); if (!near(g, v, D1)) (iN >= 0 && i > iN ? badN : bad).push(`„${label}“ ${T[i + 1]} ≠ ${f2(v)} (${v.toFixed(3)})`); } });
        chk('Naudingasis plotas', ref.naud); chk('Bendrasis plotas', ref.bend); chk('Statybinis plotas', ref.build); chk('Statybinis plotas (pagal išorinį sienų kontūrą)', ref.build);
        const iz = idx('Patalpų žiniaraštis'), iv = idx('Iš viso', iz);
        const got = [];
        if (iz >= 0) for (let i = iz; i < (iv > 0 ? iv : T.length); i++) if (/^R?\d+\.\d{2}$/.test(T[i])) got.push(num(T[i + 3]));
        const m = msMatch(got, roomsA.map((r) => r2(r.area)), 0.006);
        if (got.length !== roomsA.length || m.miss.length) bad.push(`patalpų žiniaraštis (${got.length}/${roomsA.length}): nesutampa ${m.miss.join(', ')}; trūksta ${m.left.join(', ')}`);
        if (iv > 0 && !near(num(T[iv + 1]), ref.bend, 0.006)) bad.push(`žiniaraščio „Iš viso“ ${T[iv + 1]} ≠ bendrasis ${f2(ref.bend)}`);
        const ip = idx('Plotai pagal aukštus');
        if (ip >= 0) Ar.levels.forEach((l) => { const j = idx(l.name, ip); if (j < 0) return; const [b, n] = [num(T[j + 1]), num(T[j + 2])]; if (!near(b, l.bend, D1) || !near(n, l.naud, D1)) bad.push(`${l.name}: PDF bendr. ${T[j + 1]}, naud. ${T[j + 2]} ≠ ${f2(l.bend)}, ${f2(l.naud)}`); });
        put('I-PLOTAS', 'plotas.pdf', iz >= 0 && !bad.length, bad.join('; ') || 'nerastas patalpų žiniaraštis');
        put('I-PLOTAS', 'plotas.pdf.normu-lapas', iN >= 0 ? !badN.length : null, 'PDF normų lape: ' + badN.join('; '));
      }
      // XLSX ir CSV
      { const S = X['Santrauka'] || []; const b3 = S[2] && S[2][1], b4 = S[3] && S[3][1];
        put('I-PLOTAS', 'plotas.xlsx', b3 && b4 && near(b3.v, ref.naud, 0.01) && near(b4.v, ref.build, 0.01), `XLSX naud. ${b3 && b3.v}, statyb. ${b4 && b4.v} ≠ ${f2(ref.naud)}, ${f2(ref.build)}`);
        const cn = cFind('Naudingasis plotas, m²'), cs = cFind('Statybinis plotas (pagal išorinį sienų kontūrą), m²');
        put('I-PLOTAS', 'plotas.csv', cn && cs && near(csvNum(cn[1]), ref.naud, 0.006) && near(csvNum(cs[1]), ref.build, 0.006), `CSV naud. ${cn && cn[1]}, statyb. ${cs && cs[1]} ≠ ${f2(ref.naud)}, ${f2(ref.build)}`);
      }
      // IFC
      { const txt = N.IFC.build(p).text; const L = {};
        txt.split('\n').forEach((ln) => { const m = ln.match(/^#(\d+)=(\w+)\((.*)\);$/); if (m) L[m[1]] = { t: m[2], a: m[3] }; });
        const spaces = Object.keys(L).filter((k) => L[k].t === 'IFCSPACE');
        const area = {};
        Object.values(L).filter((x) => x.t === 'IFCRELDEFINESBYPROPERTIES').forEach((x) => {
          const m = x.a.match(/\(([^()]*)\),#(\d+)$/); if (!m) return;
          const q = L[m[2]]; if (!q || q.t !== 'IFCELEMENTQUANTITY' || !/Qto_SpaceBaseQuantities/.test(q.a)) return;
          const refs = (q.a.match(/\(([^()]*)\)$/) || [])[1] || '';
          refs.split(',').forEach((r) => { const qa = L[r.replace('#', '').trim()]; if (qa && qa.t === 'IFCQUANTITYAREA' && /'NetFloorArea'/.test(qa.a)) m[1].split(',').forEach((s) => (area[s.replace('#', '').trim()] = parseFloat(qa.a.split(',')[3]))); });
        });
        const got = spaces.map((s) => area[s]).filter((v) => v != null);
        const m = msMatch(got, roomsA.map((r) => r.area), 0.0001);
        const sum = got.reduce((a, v) => a + v, 0);
        put('I-PLOTAS', 'plotas.ifc', spaces.length === roomsA.length && got.length === spaces.length && !m.miss.length && near(sum, ref.bend, 0.01), `IFC IfcSpace ${spaces.length} (su NetFloorArea ${got.length}) / patalpų ${roomsA.length}; nesutampa ${m.miss.map(f2).join(', ')}; Σ ${f2(sum)} ≠ bendrasis ${f2(ref.bend)}`);
      }
      // DXF (plano lapai) ir brėžinio lapo eksplikacija
      { const sheets = N.Drawings.sheetList(p).filter((s) => s.kind === 'plan');
        const dxf = N.DXF.fromProject(p, { sheets });
        const got = []; const re = /\n\s*1\r?\n(\d+,\d{2}) m²\r?\n/g; let m;
        while ((m = re.exec(dxf))) got.push(num(m[1]));
        const mm = msMatch(got, roomsA.map((r) => r2(r.area)), 0.006);
        const bad = [];
        if (!got.length) bad.push('DXF nėra patalpų plotų užrašų');
        if (mm.miss.length) bad.push(`DXF plotai ${mm.miss.join(', ')} m² neatitinka jokios patalpos`);
        sheets.forEach((s) => { const sv = N.Drawings.sheetSVG(p, 'plan', s.arg).svg; const t = (sv.match(/iš viso ([\d,]+) m²/) || [])[1]; const l = Ar.levels.find((x) => x.li === s.arg);
          if (t && l && !near(num(t), l.bend, 0.006)) bad.push(`${l.name} lapo eksplikacija ${t} ≠ ${f2(l.bend)}`); });
        put('I-PLOTAS', 'plotas.dxf', !bad.length, bad.join('; '));
      }
    }

    /* ===== I-KIEKIS ===== */
    if (want('I-KIEKIS')) {
      const sumQ = (ids, lines = E.lines) => lines.filter((l) => ids.includes(l.id)).reduce((a, l) => a + l.qty, 0);
      // poliai: ta pati geometrija su poliniais pamatais
      { const q = clone(p); q.exterior.foundation = 'PAM-03';
        const E3 = N.estimate(q); const nE = sumQ(['PAM-03'], E3.lines);
        const out = N.Drawings.primsFor(q, 'found', 0, 100);
        const nP = out.a.filter((e) => e.t === 'pl' && e.pts.length === 20 && e.f === '#ffffff' && e.st === 'view').length;
        put('I-KIEKIS', 'kiekis.poliai', nE === nP, `poliai: sąmatoje PAM-03 ${nE} vnt., pamatų plane ${nP} vnt.`, { a: nE, b: nP });
      }
      // elektra: inžinerinis planas → ELE eilutės
      { let d = null, EQ = null; try { EQ = N.Eng && N.Eng.quantities(p); d = EQ && EQ.data; } catch (e) { d = null; }
        if (!d) { put('I-KIEKIS', 'kiekis.elektra', null, ''); }
        else {
          const E0 = d.elec || [];
          const usr = (pr) => p.items.filter((it) => (N.ITEMS[it.cat] || {}).price === pr).length;
          const G = [
            ['rozetės', (q) => q.t === 'socket', ['ELE-02', 'ELE-57', 'ELE-58'], usr('ELE-02')],
            ['jungikliai', (q) => ['switch', 'switchd', 'switch2'].includes(q.t), ['ELE-03'], usr('ELE-03')],
            ['šviestuvai', (q) => ['light', 'pendant', 'spot', 'lwall', 'light-out', 'bollard'].includes(q.t), ['ELE-04', 'ELE-50', 'ELE-52', 'ELE-53', 'ELE-54'], usr('ELE-04')],
            ['dūmų detektoriai', (q) => q.t === 'smoke' || q.t === 'smokeco', ['ELE-23', 'ELE-65'], 0],
          ];
          G.forEach(([nm, f, ids, u]) => { const plan = E0.filter(f).length + u, est = sumQ(ids);
            put('I-KIEKIS', 'kiekis.' + nm.split(' ')[0], near(plan, est, 0.01), `${nm}: plane ${plan} vnt. (iš jų baldų sąraše ${u}), sąmatoje (${ids.join(', ')}) ${r2(est)} vnt.`, { a: plan, b: est }); });
        }
      }
      // langai ir durys: angų žiniaraštis ↔ sąmatos eilutės
      { const OS = N.OpenSched.marks(p);
        const ol = E.lines.filter((l) => l.id !== 'SIE-07' && l.b && l.b.el && l.b.el.length === 1 && l.b.el[0].k === 'opening');
        const doorIds = new Set(Object.values(N.DOOR_TYPES).map((d) => d.price).filter(Boolean));
        const nWin = ol.filter((l) => l.id === 'LAN-06').length, nDoor = ol.filter((l) => doorIds.has(l.id)).length;
        const sumT = ol.reduce((a, l) => a + l.t, 0);
        const winA = OS.types.filter((t) => t.kind === 'window').reduce((a, t) => a + t.area * t.qty, 0);
        const lanA = sumQ(['LAN-06']);
        put('I-KIEKIS', 'kiekis.langai', nWin === OS.win && near(lanA, winA, 0.005 * nWin + 0.01), `langai: žiniaraštyje ${OS.win} vnt. ${f2(winA)} m², sąmatoje ${nWin} vnt. (LAN-06 ${f2(lanA)} m²)`, { a: OS.win, b: nWin });
        put('I-KIEKIS', 'kiekis.durys', nDoor === OS.door, `durys: žiniaraštyje ${OS.door} vnt., sąmatoje ${nDoor} vnt.`, { a: OS.door, b: nDoor });
        put('I-KIEKIS', 'kiekis.angu-suma', near(sumT, OS.total, 0.01), `angų žiniaraščio suma ${f2(OS.total)} € ≠ sąmatos langų ir durų eilučių ${f2(sumT)} €`);
        const ik = idx('Kiekis ir plotas');
        if (ik >= 0) { const m = T[ik + 1].match(/^(\d+) vnt\., ([\d ,]+) m²/); put('I-KIEKIS', 'kiekis.langai.pdf', m && +m[1] === OS.win && near(num(m[2]), winA, 0.051), `PDF langai „${T[ik + 1]}“ ≠ ${OS.win} vnt., ${f2(winA)} m²`); }
      }
      // laiptai
      { const st = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs);
        const sl = E.lines.filter((l) => l.b && l.b.el && l.b.el.length === 1 && l.b.el[0].k === 'item' && st.some((it) => it.id === l.b.el[0].id));
        const n = sl.filter((l) => l.id !== 'LAI-04').length, rail = sl.filter((l) => l.id === 'LAI-04').length;
        put('I-KIEKIS', 'kiekis.laiptai', n === st.length && rail === st.length, `laiptai: plane ${st.length}, sąmatoje ${n} laiptų ir ${rail} turėklų eilučių`, { a: st.length, b: n });
      }
    }

    /* ===== I-BEKAINOS ===== */
    if (want('I-BEKAINOS')) {
      const PB = N.Core.PriceBook, og = PB.get; const asked = new Map();
      PB.get = function (id) { const r = og.apply(this, arguments); if (!asked.has(id)) asked.set(id, !!r); return r; };
      let E2; try { E2 = N.estimate(clone(p)); } finally { PB.get = og; }
      // kodas be kainos turi likti eilute (kiekis, 0 €, src 'missing' – perspėjimas „Trūksta kainos“), ne dingti tyliai
      const lost = [...asked].filter(([id, ok]) => !ok).map(([id]) => id).filter((id) => !E2.lines.some((l) => l.id === id && l.src === 'missing'));
      put('I-BEKAINOS', 'bekainos.add', !lost.length, 'kodai be kainos, eilutė tyliai dingo (nėra eilutės su žyma „Trūksta kainos“): ' + lost.join(', '));
      const miss0 = E.lines.filter((l) => l.src === 'missing');
      const warn = ui ? [...ui.querySelectorAll('.pmiss')].map((w) => norm(w.textContent)) : null;
      put('I-BEKAINOS', 'bekainos.perspejimas', !miss0.length ? true : warn ? miss0.every((l) => warn.some((w) => /Trūksta kainos/.test(w) && w.includes(norm(l.name || l.id)))) : null, 'sąmatoje eilutės be kainos, bet skydelyje nėra perspėjimo „Trūksta kainos“: ' + miss0.map((l) => l.id).join(', '));
      // kainyno kodai: sąmatos eilutės iš add() (ne „extras“) ir projekto daiktų bei apdailos kainos
      const ids = new Set(E.lines.filter((l) => l.stage !== 'extras').map((l) => l.id));
      p.items.forEach((it) => { const c = N.ITEMS[it.cat]; if (c && c.price) ids.add(c.price); });
      p.rooms.forEach((r) => ['floor', 'wall', 'ceil'].forEach((k) => { const m = N.MAT[r[k]]; if (m && m.price) ids.add(m.price); }));
      const miss = [...ids].filter((id) => !og.call(PB, id));
      put('I-BEKAINOS', 'bekainos.projekto-kodai', !miss.length, 'projekte naudojami kodai be kainos: ' + miss.join(', '));
      // „extras“ (GRF-*) – ne kainyno prekės: kaina = grafiko vieneto kaina; reikia kiekio, vieneto kainos ir pagrindimo
      const xb = E.lines.filter((l) => l.stage === 'extras' && !(isFinite(l.unitPrice) && l.qty > 0 && near(l.qty * l.unitPrice, l.t, 0.01) && l.b && norm(l.b.f) && l.src !== 'missing'));
      put('I-BEKAINOS', 'bekainos.priedai', !xb.length, 'priedų eilutės be vieneto kainos ar pagrindimo: ' + xb.map((l) => l.id + ' „' + l.name + '“').join('; '));
    }

    /* ===== I-NORMOS ===== */
    if (want('I-NORMOS')) {
      const OK = ['atitinka', 'neatitinka', 'nepatikrinta', 'netaikoma'];
      let cl = null, err = null;
      try { cl = N.Norms.checklist(p); } catch (e) { err = e; }
      const st = (c) => String(c.state || c.status3 || c.status || '').toLowerCase();
      const bad = cl ? cl.filter((c) => !OK.includes(st(c))) : [];
      const dist = {}; bad.forEach((c) => (dist[st(c)] = (dist[st(c)] || 0) + 1));
      put('I-NORMOS', 'normos.busenos', cl && !bad.length, err ? 'N.Norms.checklist klaida: ' + err.message : `${bad.length} iš ${cl.length} taisyklių būsena ne iš {${OK.join(', ')}}: ` + Object.entries(dist).map(([k, v]) => `${k} ×${v}`).join(', '));
      // rodoma etiketė (status) turi atitikti būseną: „Atitinka“ – tik kai state = atitinka
      const lie = cl ? cl.filter((c) => /^atitinka$/i.test(String(c.status || '')) && st(c) !== 'atitinka') : [];
      put('I-NORMOS', 'normos.etikete', cl ? !lie.length : null, 'taisyklės rodomos „Atitinka“, nors būsena kita: ' + lie.map((c) => `${c.name} (${st(c)})`).join('; '));
    }

    /* ===== I-BALANSAS ===== */
    if (want('I-BALANSAS')) {
      const sL = E.lines.reduce((a, l) => a + l.t, 0), sS = E.stages.reduce((a, s) => a + s.cost, 0);
      const sM = E.lines.reduce((a, l) => a + l.m, 0), sD = E.lines.reduce((a, l) => a + l.d, 0);
      put('I-BALANSAS', 'balansas.sumos', near(sL, E.total, 0.01) && near(sS, E.total, 0.01) && near(sM + sD, E.total, 0.01) && near(E.totalM + E.totalD, E.total, 0.01), `Σ eilučių ${f2(sL)}, Σ etapų ${f2(sS)}, Σ m + Σ d ${f2(sM + sD)}, total ${f2(E.total)}`);
      const sB = E.stages.filter((s) => s.key !== 'extras').reduce((a, s) => a + s.cost, 0);
      put('I-BALANSAS', 'balansas.baze', near(sB, base, 0.01) && (!E.base || near(E.base.totalM + E.base.totalD, base, 0.01)), `Σ ne-extras etapų ${f2(sB)}, bazės m + d ${E.base ? f2(E.base.totalM + E.base.totalD) : '–'} ≠ bazė ${f2(base)}`);
      const badL = E.lines.filter((l) => !isFinite(l.t) || !near(l.m + l.d, l.t, 1e-6));
      put('I-BALANSAS', 'balansas.eilutes', !badL.length, 'eilutės, kur m + d ≠ t: ' + badL.slice(0, 5).map((l) => l.id).join(', '));
      // rodomos suapvalintos sumos: skydelio etapai ir rodoma statybos kaina
      { const bars = [...ui.querySelectorAll('button.bar[data-ost] em')].map((e) => money(e.textContent));
        const pt = ui.querySelector('.price1 .pr-t b') || ui.querySelector('.big b'); /* K (kritikas 4 a): „Iš viso“ eilutės nebėra – suma didžiuoju skaičiumi */ const tot = pt ? money(pt.textContent) : NaN;
        const d = bars.reduce((a, v) => a + v, 0) - tot;
        put('I-BALANSAS', 'balansas.ui', Math.abs(d) <= bars.length * 0.5 + 1e-9, `skydelyje Σ rodomų etapų − rodoma „Iš viso (statybos kaina)“ = ${f2(d)} € (leistina ±${bars.length * 0.5})`);
      }
      // PDF sąmata: etapo eilučių suma − etapo suma; etapų suma − „Iš viso“
      { const pst = INV._pdfStages || []; const bad = [];
        const iEnd = T.findIndex((t, i) => pst.length && i > pst[pst.length - 1].j && (t === 'Iš viso' || t === 'Iš viso (su PVM)'));
        pst.forEach((x, k) => { const end = k + 1 < pst.length ? pst[k + 1].j : iEnd;
          // eilutė: pavadinimas, kiekis („44,4 m“), suma („7 459 €“); puslapio lūžyje įsiterpia „Sąmata (tęsinys)“
          let s = 0, n = 0; for (let i = x.j + 3; i < end - 2; i++) if (/€$/.test(T[i + 2]) && !/€$/.test(T[i + 1]) && !/€$/.test(T[i]) && /^[\d−-]/.test(T[i + 1]) && T[i] !== 'Sąmata (tęsinys)') { s += money(T[i + 2]); n++; i += 2; }
          if (!n) bad.push(`${x.st.name}: PDF eilučių nerasta`); else if (Math.abs(s - x.v) > n * 0.5 + 1e-9) bad.push(`${x.st.name}: Σ ${n} eilučių ${s} − etapas ${x.v} = ${f2(s - x.v)}`); });
        const d = pst.reduce((a, x) => a + x.v, 0) - INV._pdfTotal;
        if (pst.length && !(Math.abs(d) <= pst.length * 0.5 + 1e-9)) bad.push(`Σ PDF etapų − „Iš viso“ = ${f2(d)}`);
        put('I-BALANSAS', 'balansas.pdf', pst.length > 0 && !bad.length, bad.join('; ') || 'PDF etapai nerasti');
      }
    }

    /* ===== I-DETERM ===== */
    if (want('I-DETERM')) {
      const E2 = N.estimate(p);
      const sig = (e) => JSON.stringify(e.lines.map((l) => [l.stage, l.id, r2(l.qty), r2(l.t)]));
      put('I-DETERM', 'determ.kartojimas', sig(E) === sig(E2) && E.total === E2.total, `du N.estimate kvietimai: ${f2(E.total)} ≠ ${f2(E2.total)} arba skiriasi eilutės`);
      let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const sh = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const js = JSON.parse(JSON.stringify(p)); sh(js.rooms); sh(js.items);
      const q = N.normalize(js); const E3 = N.estimate(q); const A3 = N.Core.areas(q);
      const byId = (e) => { const o = {}; e.lines.forEach((l) => (o[l.stage + ':' + l.id] = (o[l.stage + ':' + l.id] || 0) + l.qty)); return o; };
      const a = byId(E), b = byId(E3); const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      const dq = [...keys].filter((k) => !near(a[k] || 0, b[k] || 0, 0.01)).map((k) => `${k} ${r2(a[k] || 0)} → ${r2(b[k] || 0)}`);
      const ds = E.stages.filter((s) => { const s3 = E3.stages.find((x) => x.key === s.key); return !s3 || !near(s.cost, s3.cost, 0.01); }).map((s) => s.key);
      put('I-DETERM', 'determ.tvarka', near(E.total, E3.total, 0.01) && !dq.length && !ds.length, `sumaišius patalpas ir daiktus: suma ${f2(E.total)} → ${f2(E3.total)}; etapai ${ds.join(', ')}; kiekiai ${dq.slice(0, 6).join('; ')}${dq.length > 6 ? ' …' : ''}`, { a: E.total, b: E3.total });
      put('I-DETERM', 'determ.plotai', near(Ar.naud, A3.naud, 0.01) && near(Ar.bend, A3.bend, 0.01) && near(Ar.build, A3.build, 0.01), `sumaišius: naud. ${f2(Ar.naud)} → ${f2(A3.naud)}, bendr. ${f2(Ar.bend)} → ${f2(A3.bend)}, statyb. ${f2(Ar.build)} → ${f2(A3.build)}`);
    }
    return R;
  };

  /* Statinė patikra: estimate.js kodai ir katalogų kainos */
  INV.staticCodes = (codes) => {
    const g = (id) => N.Core.PriceBook.get(id);
    const est = codes.filter((c) => !g(c));
    const cat = [];
    const scan = (obj, nm, key = 'price') => Object.entries(obj || {}).forEach(([k, v]) => { const id = v && v[key]; if (id && typeof id === 'string' && !g(id)) cat.push(`${nm}.${k} → ${id}`); });
    scan(N.ITEMS, 'ITEMS'); scan(N.MAT, 'MAT'); scan(N.DOOR_TYPES, 'DOOR_TYPES'); scan(N.WIN_STYLES, 'WIN_STYLES'); scan(N.WIN_FRAMES, 'WIN_FRAMES'); scan(N.ROOF_WIN, 'ROOF_WIN'); scan(N.INSUL_TYPES, 'INSUL_TYPES');
    Object.keys(N.HEATING || {}).forEach((k) => { if (!g(k)) cat.push('HEATING.' + k); const x = N.HEATING[k].extra; if (x && !g(x)) cat.push(`HEATING.${k}.extra → ${x}`); });
    return { est, cat };
  };

  /* Mutacijos: programos funkcija laikinai sugadinama, tikrinamas tik atitinkamas invariantas, tada atstatoma. */
  INV.mutate = async (name, src) => {
    const restore = [];
    const patch = (obj, key, fn) => { const o = obj[key]; restore.push(() => (obj[key] = o)); obj[key] = fn(o); };
    const p = INV.load(src);
    let only, extra = [];
    try {
      if (name === 'kaina') { // dokumentų suvestinė „paslenka“ bazę 100 € nuo sąmatos
        patch(N.Price, 'summary', (o) => function (...a) { const S = o.apply(this, a); return Object.assign({}, S, { base: S.base + 100, total: S.total + 100 }); }); only = ['I-KAINA'];
      } else if (name === 'kaina-priedas') { // neįvardytas priedas
        patch(N.Price, 'summary', (o) => function (...a) { const S = o.apply(this, a); return Object.assign({}, S, { adds: S.adds.concat([{ key: 'other', name: '', amount: 250 }]), addSum: S.addSum + 250, total: S.total + 250 }); }); only = ['I-KAINA'];
      } else if (name === 'plotas') { // vienos patalpos rodomas plotas +0,5 m²
        const id0 = p.rooms.find((r) => !N.isOutdoor(r)).id;
        patch(N.Core.areas, 'roomArea', (o) => function (pp, r) { const v = o.apply(this, arguments); return r && r.id === id0 ? v + 0.5 : v; }); only = ['I-PLOTAS'];
      } else if (name === 'kiekis') { // inžinerinio plano kiekiuose dingsta vienas jungiklis
        patch(N.Eng, 'quantities', (o) => function (...a) { const Q = o.apply(this, a); if (Q) { const l = Q.lines.find((x) => x.id === 'ELE-03' && x.qty >= 1); if (l) l.qty -= 1; } return Q; }); only = ['I-KIEKIS'];
      } else if (name === 'bekainos') { // PAR-01 kaina pašalinama; programa turi palikti eilutę su žyma „Trūksta kainos“ (T49)
        patch(N.Core.PriceBook, 'get', (o) => function (id) { return id === 'PAR-01' ? null : o.apply(this, arguments); }); only = ['I-BEKAINOS'];
        const E = N.estimate(INV.clone(p));
        const l = E.lines.find((x) => x.id === 'PAR-01');
        const flagged = !!(l && (l.src === 'missing' || l.missing || /trūksta kainos|be kainos/i.test([l.name, l.tag, l.note, l.flag].filter(Boolean).join(' '))));
        extra.push({ inv: 'I-BEKAINOS', id: 'bekainos.mutacija.programa', st: flagged ? 'ok' : 'bad', msg: flagged ? '' : l ? 'PAR-01 eilutė yra, bet be žymos „Trūksta kainos“' : 'PAR-01 be kainos: sąmatoje eilutės nėra (dingo tyliai)' });
        // tyčinis T49 regresas: sąmata išmeta eilutes be kainos – testas turi tai pagauti
        patch(N, 'estimate', (o) => function () { const E = o.apply(this, arguments); return Object.assign({}, E, { lines: E.lines.filter((x) => x.src !== 'missing') }); });
      } else if (name === 'normos') { // priverstinė išimtis konstrukcijų patikroje
        patch(N.Struct, 'check', () => function () { throw new Error('tyčinė mutacija'); }); only = ['I-NORMOS'];
        const ruleState = () => { const q = INV.clone(p); let cl = null, err = null; try { cl = N.Norms.checklist(q); } catch (e) { err = e; } const rule = cl && cl.find((c) => (c.codes || []).includes('str-span')); return { err, rule, s: rule && String(rule.state || rule.status3 || rule.status || '').toLowerCase() }; };
        const msgOf = (r) => (r.err ? 'patikros klaida nutraukė visą normų patikrą: ' + r.err.message : `N.Struct.check išimtis → taisyklės „${r.rule && r.rule.name}“ būsena „${r.s}“ (turi būti „nepatikrinta“)`);
        const r1 = ruleState(); // programos elgesys (N1)
        extra.push({ inv: 'I-NORMOS', id: 'normos.mutacija.programa', st: r1.s === 'nepatikrinta' ? 'ok' : 'bad', msg: r1.s === 'nepatikrinta' ? '' : msgOf(r1) });
        // tyčinis N1 regresas: „nepatikrinta“ rodoma kaip „atitinka“ – testas turi tai pagauti
        patch(N.Norms, 'checklist', (o) => function () { return o.apply(this, arguments).map((c) => (String(c.state).toLowerCase() === 'nepatikrinta' ? Object.assign({}, c, { state: 'atitinka', status: 'Atitinka' }) : c)); });
        const r2 = ruleState();
        extra.push({ inv: 'I-NORMOS', id: 'normos.mutacija', st: r2.s === 'nepatikrinta' ? 'ok' : 'bad', msg: r2.s === 'nepatikrinta' ? '' : msgOf(r2) });
      } else if (name === 'balansas') { // etapo suma nebesutampa su eilutėmis
        patch(N, 'estimate', (o) => function (...a) { const E = o.apply(this, a); if (E.stages[0]) E.stages[0] = Object.assign({}, E.stages[0], { cost: E.stages[0].cost + 5 }); return E; }); only = ['I-BALANSAS'];
      } else if (name === 'determ') { // N.estimate nedeterministinis: kiekvienas kvietimas – kita suma
        let k = 0;
        patch(N, 'estimate', (o) => function () { const E = o.apply(this, arguments); return Object.assign({}, E, { total: E.total + ++k * 0.05 }); }); only = ['I-DETERM'];
      } else if (name === 'determ-tvarka') { // plotai priklauso nuo p.rooms tvarkos (patalpų id eilės maiša)
        const hash = (pp) => [...pp.rooms.map((r) => r.id).join(',')].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7) % 97 + 1;
        patch(N.Core, 'areas', (o) => Object.assign(function (pp) { const R = o.apply(this, arguments); return Object.assign({}, R, { naud: R.naud + hash(pp) / 100 }); }, o)); only = ['I-DETERM'];
      }
      INV.refresh();
      const R = only ? await INV.run(A.p, { only }) : [];
      return R.concat(extra);
    } finally { restore.reverse().forEach((f) => f()); INV.refresh(); }
  };
  return true;
}

/* ======================= Node pusė ======================= */
const fmt = (v) => (typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v));
function classify(r) {
  if (r.st !== 'bad') return r;
  const k = KNOWN.find((x) => x.re.test(r.id));
  if (k) return Object.assign(r, { st: 'known', known: k.t });
  const t = TK.find((x) => x.re.test(r.id));
  if (t) return Object.assign(r, { st: TK_KNOWN ? 'known' : 'tk', known: t.id });
  return r;
}
const MUTS = [
  ['kaina', 'I-KAINA', 'N.Price.summary bazė ir statybos kaina +100 € (dokumentai nebeatitinka sąmatos)', /^kaina\./],
  ['kaina-priedas', 'I-KAINA', 'N.Price.summary pridedamas priedas be pavadinimo (+250 €)', /^kaina\.(priedai|ui\.priedai|pdf\.priedai|xlsx\.priedai)/],
  ['plotas', 'I-PLOTAS', 'N.Core.areas.roomArea vienai patalpai +0,5 m²', /^plotas\./],
  ['kiekis', 'I-KIEKIS', 'N.Eng.quantities ELE-03 kiekis −1 (dingsta jungiklis)', /^kiekis\.jungikliai$/],
  ['bekainos', 'I-BEKAINOS', 'N.Core.PriceBook.get(„PAR-01“) → nėra kainos, o N.estimate išmeta eilutes be kainos (tyčinis T49 regresas)', /^bekainos\.add$/],
  ['normos', 'I-NORMOS', 'N.Struct.check meta išimtį, o N.Norms.checklist „nepatikrinta“ rodo kaip „atitinka“ (tyčinis N1 regresas)', /^normos\.mutacija$/],
  ['balansas', 'I-BALANSAS', 'N.estimate: pirmo etapo suma +5 € (eilutės nepakeistos)', /^balansas\.sumos$/],
  ['determ', 'I-DETERM', 'N.estimate: kiekvienas kvietimas grąžina vis kitą sumą (+0,05 €)', /^determ\.kartojimas$/],
  ['determ-tvarka', 'I-DETERM', 'N.Core.areas: naudingasis plotas priklauso nuo p.rooms tvarkos (+0,01…0,97 m²)', /^determ\.plotai$/],
];

(async () => {
  const t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('dialog', (d) => d.dismiss().catch(() => {}));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  await pg.evaluate(pageLib);
  // projektai
  const tpl = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const gp = fs.existsSync(PDIR) ? fs.readdirSync(PDIR).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort() : [];
  const projects = tpl.map((id) => ({ name: id, src: { tpl: id } })).concat(gp.map((f) => ({ name: 'projektas:' + f.replace(/\.json$/, ''), src: { json: JSON.parse(fs.readFileSync(path.join(PDIR, f), 'utf8')) } })))
    .filter((x) => !ONLY.length || ONLY.includes(x.name) || ONLY.includes(x.name.replace(/^projektas:/, '')));
  const all = [];
  for (const P of projects) {
    let res;
    try {
      res = await pg.evaluate(async (src) => { const p = INV.load(src); return INV.run(p); }, P.src);
    } catch (e) { res = [{ inv: 'I-KAINA', id: 'vykdymas', st: 'bad', msg: 'testo vykdymo klaida: ' + String(e.message || e).slice(0, 300) }]; }
    res.forEach(classify);
    all.push({ name: P.name, res });
    const nb = res.filter((r) => r.st === 'bad' || r.st === 'tk').length, nk = res.filter((r) => r.st === 'known').length;
    process.stdout.write(`${P.name}: ${res.filter((r) => r.st === 'ok').length} ok, ${nk} žinomi, ${nb} nauji\n`);
  }
  // statinė patikra
  const src = fs.readFileSync(path.join(ROOT, 'js', 'estimate.js'), 'utf8');
  const codes = [...new Set([...src.matchAll(/add\(\s*'[a-z]+'\s*,\s*'([A-Z]{3}-\d{2,3})'/g)].map((m) => m[1]))];
  const stat = await pg.evaluate((c) => INV.staticCodes(c), codes);
  const statRes = [classify({ inv: 'I-BEKAINOS', id: 'bekainos.estimate-js', st: stat.est.length ? 'bad' : 'ok', msg: 'estimate.js add() kodai be kainos: ' + stat.est.join(', ') })];
  // mutacijos (pirmas šablonas)
  const mSrc = projects.length ? projects[0].src : { tpl: tpl[0] };
  const mName = projects.length ? projects[0].name : tpl[0];
  const muts = [];
  const base0 = new Map(((all.find((P) => P.name === mName) || { res: [] }).res).map((r) => [r.id, r.st]));
  for (const [nm, inv, desc, re] of MUTS) {
    let R = [];
    try { R = await pg.evaluate(({ nm, src }) => INV.mutate(nm, src), { nm, src: mSrc }); } catch (e) { R = [{ inv, id: 'vykdymas', st: 'bad', msg: String(e.message || e) }]; }
    // pagauta – tik tie patikrinimai, kurie be mutacijos tame pačiame projekte buvo ok (arba yra tik mutacijos patikrinimai)
    const caught = R.filter((r) => r.st === 'bad' && re.test(r.id) && (!base0.has(r.id) || base0.get(r.id) === 'ok'));
    const prog = R.filter((r) => /mutacija\.programa$/.test(r.id)).map((r) => classify(Object.assign({}, r)));
    muts.push({ nm, inv, desc, caught: caught.length > 0, ids: caught.map((r) => r.id), msg: caught.length ? caught[0].msg : '', prog });
  }
  await b.close(); srv.close();

  // suvestinė
  const cell = (rs) => { if (!rs.length) return '–'; if (rs.some((r) => r.st === 'bad')) return 'KLAIDA'; if (rs.some((r) => r.st === 'tk')) return 'TK'; if (rs.some((r) => r.st === 'known')) return 'žinomas'; if (rs.every((r) => r.st === 'na')) return '–'; return 'ok'; };
  const table = all.map((P) => [P.name, ...INVS.map((iv) => cell(P.res.filter((r) => r.inv === iv)))]);
  const flat = all.flatMap((P) => P.res.map((r) => Object.assign({ proj: P.name }, r))).concat(statRes.map((r) => Object.assign({ proj: '(statinė)' }, r)));
  const mutProg = muts.flatMap((m) => m.prog.map((r) => Object.assign({ proj: '(mutacija ' + m.nm + ')' }, r)));
  const bad = flat.concat(mutProg).filter((r) => r.st === 'bad'), tk = flat.filter((r) => r.st === 'tk'), known = flat.concat(mutProg).filter((r) => r.st === 'known');
  const mutMiss = muts.filter((m) => !m.caught);
  const W = Math.max(...table.map((r) => r[0].length), 10);
  const line = (r) => r[0].padEnd(W) + ' | ' + r.slice(1).map((c, i) => c.padEnd(Math.max(INVS[i].length, 7))).join(' | ');
  console.log('\n' + line(['Projektas', ...INVS]));
  table.forEach((r) => console.log(line(r)));
  console.log('\nMutacijos (' + mName + '):');
  muts.forEach((m) => console.log(`  ${m.caught ? 'PAGAUTA ' : 'NEPAGAUTA'} ${m.inv} – ${m.desc}${m.caught ? ' → ' + [...new Set(m.ids)].join(', ') : ''}${m.prog.map((r) => ` [programa: ${r.st === 'ok' ? 'ok' : r.st === 'known' ? 'žinomas ' + r.known : 'KLAIDA'}]`).join('')}`));
  const groups = (arr) => { const g = {}; arr.forEach((r) => { (g[r.id] = g[r.id] || []).push(r); }); return g; };
  if (bad.length) { console.log('\nNauji pažeidimai:'); Object.entries(groups(bad)).forEach(([id, rs]) => console.log(`  ${id} (${rs.length}): ${rs[0].proj} – ${rs[0].msg}`)); }
  if (tk.length) { console.log('\nRadiniai TK-3xx:'); Object.entries(groups(tk)).forEach(([id, rs]) => console.log(`  ${rs[0].known} ${id} (${rs.length} proj.): ${rs[0].proj} – ${rs[0].msg}`)); }

  // ataskaita
  const esc = (s) => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
  const md = ['# Tikslumo invariantai: tas pats skaičius visur', '',
    `Sugeneruota ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC (\`node tests/tikslumas-invariantai.js\`), ${((Date.now() - t0) / 1000).toFixed(0)} s. Projektai: ${all.length} (${tpl.filter((id) => all.some((P) => P.name === id)).length} šablonai${gp.length ? ', ' + gp.length + ' auksiniai projektai' : '; tests/golden/projects/ – tik _bandymas, praleistas'}).`, '',
    `**Suvestinė:** patikrinimų ${flat.length}: ${flat.filter((r) => r.st === 'ok').length} ok, ${flat.filter((r) => r.st === 'na').length} netaikoma, ${known.length} žinomi radiniai, ${tk.length} radiniai TK-3xx, ${bad.length} nauji neužregistruoti pažeidimai. Mutacijų pagauta ${muts.length - mutMiss.length}/${muts.length}.`, '',
    'Tolerancijos: sumos ±0,01 €, rodomos (suapvalintos iki euro) – ±0,5 €; plotai ±0,01 m² (rodomi 1 skaitmens tikslumu – ±0,05 m², 2 skaitmenų – ±0,005 m²).', '',
    '## Invariantai × projektai', '', '| Projektas | ' + INVS.join(' | ') + ' |', '|---|' + INVS.map(() => '---').join('|') + '|',
    ...table.map((r) => '| ' + r.map(esc).join(' | ') + ' |'), '',
    'Žymėjimas: ok – visi patikrinimai sutampa; žinomas – tik žinomi radiniai (KNOWN sąrašas); TK – šio testo radinys (žr. žemiau); KLAIDA – naujas neužregistruotas pažeidimas; – – netaikoma.', '',
    '## Kas tikrinama', '',
    '- **I-KAINA:** du skaičiai (ARCHITEKTURA-v2 E1): tarpinė suma = Σ ne-„extras“ eilučių = `E.base.total` (= `E.subtotal`), statybos kaina = `E.total` = tarpinė + Σ „extras“ eilučių; kiekviena priedo eilutė – pavadinimas, kiekis × vieneto kaina = suma, pagrindimas („kiti grafiko pokyčiai“ > 1 € – neįvardytas priedas); `N.Price.summary` (tarpinė, priedai, iš viso); sąmatos skydelis (DOM `.price1` data-base/data-total, antraštė, etapų juostos su „Priedai pagal statybų grafiką“, priedų eilutės); PDF (jsPDF `text` kvietimai: etapai sąmatos skyriuje, „Tarpinė suma (sąmata be priedų)“ santraukoje ir sąmatoje, sąmatos „Iš viso“, santraukos ir viršelio statybos kaina, priedų pavadinimai); XLSX (Santrauka B5, Sąmata IŠ VISO, Σ eilučių ir priedų eilučių sk., etapų SUMIF, tarpinė / priedai / iš viso, Etapai lapo suma ±n × 0,5 €); CSV („Iš viso, €“, IŠ VISO, Σ eilučių, priedų eilutės, tarpinė suma); simuliacija („Statybos“ skydelio `.price1` ir KPI, Σ grafiko etapų ±n × 0,5 €, sąmata be priedų paskirstyta grafiko etapams); statybininko režimas (antkainis 15 %): tie patys du skaičiai × antkainis, CSV ir XLSX kaina užsakovui.',
    '- **I-PLOTAS:** etalonas `N.Core.areas(p)` (naud, bend, build ir `levels[].rooms[].area`); skydelio KPI, plotų lentelė ir patalpų lentelė (DOM), plano užrašai (`N.drawLevel`), PDF (santrauka, normų lapas, patalpų žiniaraštis ir „Iš viso“, plotai pagal aukštus), XLSX Santrauka B3/B4, CSV, IFC `IfcSpace` `NetFloorArea` (kiekis, reikšmės, Σ = bendrasis), DXF plano užrašai ir brėžinio lapo eksplikacijos „iš viso“.',
    '- **I-KIEKIS:** poliai – projektas su `PAM-03`: sąmatos kiekis vs apskritimai `N.Drawings.primsFor(p, \'found\')`; elektra – `N.Eng.forEstimate(p).elec` simboliai + baldų sąrašo elektros taškai vs ELE eilutės (rozetės ELE-02/57/58, jungikliai ELE-03, šviestuvai ELE-04/50/52/53/54, dūmų detektoriai ELE-23/65); langai ir durys – `N.OpenSched.marks` vs sąmatos angų eilutės (vnt., m², €) ir PDF „Kiekis ir plotas“; laiptai – plane vs sąmatoje (laiptai ir turėklai).',
    '- **I-BEKAINOS:** `N.Core.PriceBook.get` įrašomas per `N.estimate` – kodas be kainos turi likti eilute su `src: \'missing\'` (0 €) ir perspėjimu „Trūksta kainos“ skydelyje, kitaip – tylus dingimas; projekto kodai (add() eilutės, daiktų ir apdailos kainos) turi kainyno įrašą; „extras“ (GRF-*) eilutės – vieneto kaina ir pagrindimas (žr. TK-304); statinė patikra – visi `estimate.js` `add()` kodai.',
    '- **I-NORMOS:** `N.Norms.checklist(p)` kiekvienos taisyklės būsena ∈ {atitinka, neatitinka, nepatikrinta, netaikoma}; rodoma etiketė „Atitinka“ – tik kai būsena atitinka.',
    '- **I-BALANSAS:** Σ eilučių t = Σ etapų = total; Σ m + Σ d = total; Σ ne-extras etapų = bazė; kiekvienos eilutės m + d = t; skydelyje ir PDF Σ rodomų suapvalintų etapų sumų − rodoma „Iš viso“ ≤ n × 0,5 €, PDF etapo eilučių suma − etapo suma ≤ n × 0,5 €.',
    '- **I-DETERM:** du `N.estimate` kvietimai sutampa; sumaišius `p.rooms` ir `p.items` (fiksuota sėkla) – ta pati suma, etapai, kiekiai pagal kodą ir plotai.', '',
    `## Mutacijos (projektas \`${mName}\`)`, '', '| Invariantas | Tyčinis gedimas | Pagauta | Kuo | Programos elgesys |', '|---|---|---|---|---|',
    ...muts.map((m) => `| ${m.inv} | ${esc(m.desc)} | ${m.caught ? 'taip' : '**NE**'} | ${esc([...new Set(m.ids)].join(', '))}${m.msg ? ': ' + esc(m.msg).slice(0, 160) : ''} | ${m.prog.map((r) => (r.st === 'ok' ? 'teisingas' : r.st === 'known' ? 'žinomas radinys ' + r.known + ': ' + esc(r.msg) : '**KLAIDA**: ' + esc(r.msg))).join('; ') || '–'} |`), '',
    '## Radiniai TK-3xx', ''];
  if (!TK.length) md.push('Nėra.', '');
  TK.forEach((t) => {
    const rs = flat.filter((r) => r.known === t.id && (r.st === 'tk' || r.st === 'known'));
    md.push(`### ${t.id}. ${t.title}`, '', `- Paveikti projektai: ${rs.length ? rs.length + ' (' + rs.slice(0, 8).map((r) => r.proj).join(', ') + (rs.length > 8 ? ', …' : '') + ')' : 'šiame paleidime nepasikartojo'}.`);
    if (rs[0]) md.push(`- Pavyzdys (${rs[0].proj}): ${rs[0].msg}`);
    md.push(`- Hipotezė: ${t.hyp}`, '');
  });
  md.push('## Patikrinta, ne defektas', '');
  NOTES.forEach((x) => md.push(`### ${x.id}. ${x.title}`, '', x.text, ''));
  md.push('## Žinomi radiniai (taiso kiti agentai)', '');
  if (!KNOWN.length) md.push('Nėra. Anksčiau žinomi T43 (normų 3 būsenos), T49 (eilutė be kainos nedingsta) ir T56 (poliai sąmatoje = pamatų plane) ištaisyti – atitinkami patikrinimai žali visuose projektuose ir mutacijose (programos elgesys „teisingas“).', '');
  KNOWN.forEach((k) => { const rs = known.filter((r) => r.known === k.t); md.push(`- **${k.t}** – ${k.why}. Pasikartoja: ${rs.length}${rs[0] ? `; pvz. ${rs[0].proj}: ${esc(rs[0].msg)}` : ''}.`); });
  md.push('');
  const pol = flat.filter((r) => r.id === 'kiekis.poliai');
  if (pol.length) { md.push('### Poliai: sąmata vs pamatų planas (projektas perjungtas į PAM-03; buvęs T56)', '', '| Projektas | Sąmata PAM-03, vnt. | Pamatų planas, vnt. |', '|---|---:|---:|'); pol.forEach((r) => md.push(`| ${r.proj} | ${r.a} | ${r.b} |`)); md.push(''); }
  const det = flat.filter((r) => r.id === 'determ.tvarka' && r.a != null);
  if (det.length) { md.push('### TK-303: sąmatos suma prieš ir po p.rooms / p.items sumaišymo', '', '| Projektas | Suma, € | Sumaišius, € | Skirtumas, € | % |', '|---|---:|---:|---:|---:|');
    det.forEach((r) => md.push(`| ${r.proj} | ${fmt(r.a)} | ${fmt(r.b)} | ${fmt(r.b - r.a)} | ${fmt(((r.b - r.a) / r.a) * 100)} |`)); md.push(''); }
  md.push('## Nauji neužregistruoti pažeidimai', '');
  if (!bad.length) md.push('Nėra.', '');
  Object.entries(groups(bad)).forEach(([id, rs]) => { md.push(`- **${id}** (${rs.length} proj.)`); rs.slice(0, 6).forEach((r) => md.push(`  - ${r.proj}: ${esc(r.msg)}`)); });
  md.push('', '## Statinė kodų patikra', '', `- \`estimate.js\` \`add()\` kodų: ${codes.length}, be kainos: ${stat.est.length ? stat.est.join(', ') : 'nėra'}.`,
    `- Katalogų (N.ITEMS, N.MAT, N.DOOR_TYPES, N.WIN_STYLES, N.WIN_FRAMES, N.ROOF_WIN, N.INSUL_TYPES, N.HEATING) kodai be kainos (informacija; šablonuose naudojami kodai tikrinami kiekviename projekte): ${stat.cat.length ? stat.cat.slice(0, 30).join(', ') + (stat.cat.length > 30 ? ` … (iš viso ${stat.cat.length})` : '') : 'nėra'}.`, '');
  if (errs.length) md.push(`Puslapio klaidų: ${errs.length} (pirma: ${esc(errs[0])}).`, '');
  fs.mkdirSync(REP, { recursive: true });
  fs.writeFileSync(path.join(REP, 'tikslumas-invariantai.md'), md.join('\n'));
  fs.writeFileSync(path.join(REP, 'tikslumas-invariantai.json'), JSON.stringify({ table, muts, stat, results: all }, null, 1));
  console.log(`\nINVARIANTAI: ${all.length} projektai, ${flat.filter((r) => r.st === 'ok').length} ok, ${known.length} žinomi, ${tk.length} TK-3xx, ${bad.length} nauji; mutacijos ${muts.length - mutMiss.length}/${muts.length}${errs.length ? ` · puslapio klaidų ${errs.length}: ${errs[0]}` : ''}`);
  const code = bad.length || tk.length || mutMiss.length ? 1 : 0; // nauji (ne KNOWN) pažeidimai ir nepagautos mutacijos – visada 1; TK – 1, nebent --tk-known
  console.log(`exit ${code}: nauji ${bad.length}, TK ${tk.length}${TK_KNOWN ? ' (laikomi žinomais)' : ''}, nepagautų mutacijų ${mutMiss.length}`);
  process.exit(code);
})().catch((e) => { console.error(e); process.exit(2); });
