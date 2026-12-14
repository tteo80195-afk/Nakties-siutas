// T32 (agentas S3): vienas „ploto su sienomis“ dydis – STATYBINIS PLOTAS (pagal išorinį sienų kontūrą) iš N.Norms.areas.
// Visuose 29 šablonuose: plano aukšto skydelis (kiekvienam aukštui), sąmatos skydelis (lentelė ir KPI patarimas), normų skydelis,
// sąmatos CSV, XLSX (Santrauka) ir kliento PDF; 3 šablonuose – ir pilnas PDF (santrauka + normų plotų lentelė).
// Kiekviena „statybinis plotas … X m²“ reikšmė = N.Norms.areas(p).gross (visam namui) arba aukšto gross ±0,05 m²;
// N.estimate(p).gross = N.Norms.areas(p).gross; niekur nebėra „Bendras plotas“ / „Plotas su sienomis“.
// Naudojimas: node tests/t32-plotai.js [šablonai pilnam PDF]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '../app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const FULL = (process.argv[2] || 'mansarda-130,su-rusiu,vila-220').split(',');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't32-'));
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
const num = (s) => +String(s).replace(/[\s  ]/g, '').replace(',', '.');
const NUM = String.raw`(\d{1,3}(?:[  ]?\d{3})*(?:[,.]\d{1,4})?)`;
// „statybinis plotas … X m²“ (tarp jų – be skaičių), „X m² | statybinis plotas“ (KPI) ir CSV „Statybinis plotas…, m²;X“
const grab = (txt) => {
  const r = [];
  const reA = new RegExp(`[Ss]tatybinis plotas[^\\d\\n]{0,70}?${NUM}\\s*m²(?![ \\t]{0,3}\\|?[ \\t]{0,3}[a-ząčęėįšųūž])`, 'g'); // po X – mažąja raide: kitos KPI etiketės reikšmė (tik greta: PDF -layout gretimo stulpelio tekstas toliau nei 3 tarpai – ne etiketė)
  const reB = new RegExp(`${NUM}\\s*m²\\s*\\|?\\s*statybinis plotas`, 'g'); // KPI etiketė – mažąja raide (lentelių eilutės – didžiąja)
  const reC = new RegExp(`statybinis plotas[^;\\n]*, m²;${NUM}`, 'gi');
  let m;
  while ((m = reA.exec(txt))) r.push({ v: num(m[1]), ctx: txt.slice(Math.max(0, m.index - 10), m.index + m[0].length).replace(/\s+/g, ' ') });
  while ((m = reB.exec(txt))) r.push({ v: num(m[1]), ctx: txt.slice(Math.max(0, m.index - 10), m.index + m[0].length).replace(/\s+/g, ' ') });
  while ((m = reC.exec(txt))) r.push({ v: num(m[1]), ctx: m[0] });
  return r;
};
const BANNED = /bendras plotas|plotas su sienomis|su sienomis ~/i;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  const ALL = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const S = { tpl: 0, vals: 0, bad: [], banned: [], est: [], xlsx: 0, csv: 0, pdf: 0, plan: 0, fullPdf: 0, perM2: [] };
  for (const id of ALL) {
    const full = FULL.includes(id);
    const R = await pg.evaluate(async ({ id, full }) => {
      const A = N.App; A.newFromTemplate(id); await new Promise((r) => setTimeout(r, 300));
      const p = A.p, ar = N.Norms.areas(p), e = N.estimate(p);
      const strip = (h) => h.replace(/<[^>]*\btitle="([^"]*)"[^>]*>/g, ' | $1 | ').replace(/(<[^>]+>)+/g, ' | ').replace(/&nbsp;/g, ' ');
      const html = [];
      // planas: kiekvieno aukšto skydelis
      A.setStep('plan');
      for (const l of ar.levels) { A.setLevel(l.li); A.sel = null; html.push(['plano aukšto skydelis ' + l.li, strip(A.panelLevel()), l.li]); }
      html.push(['sąmatos skydelis', strip(A.panelCost())]);
      try { html.push(['normų skydelis', strip(N.Norms.ui.panel(A))]); } catch (e2) { html.push(['normų skydelis', 'KLAIDA ' + e2.message]); }
      html.push(['sąmatos CSV', N.estimateCSV(p)]);
      const b64u = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
      const b64 = async (blob) => b64u(new Uint8Array(await blob.arrayBuffer()));
      const xlsx = b64u(N.XLSX.build(p));
      const pdfs = {};
      try { pdfs.client = await b64(await N.exportClientPDF(p, null, {})); } catch (e3) { pdfs.clientErr = e3.message; }
      if (full) try { const bl = await N.exportPDF(p, null, { kind: 'full', planai: false, samata: true, normos: true, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false }); if (bl && bl.arrayBuffer) pdfs.full = await b64(bl); } catch (e4) { pdfs.fullErr = e4.message; }
      return { gross: ar.gross, lv: ar.levels.map((l) => ({ li: l.li, gross: l.gross })), estGross: e.gross, html, xlsx, pdfs };
    }, { id, full });
    S.tpl++;
    const okV = (v, li) => (li != null ? R.lv.filter((l) => l.li === li).map((l) => l.gross) : [R.gross].concat(R.lv.map((l) => l.gross))).some((x) => Math.abs(x - v) < 0.051);
    if (Math.abs(R.estGross - R.gross) > 0.005) S.est.push(`${id}: estimate ${R.estGross.toFixed(2)} ≠ areas ${R.gross.toFixed(2)}`);
    const texts = R.html.map(([w, t, li]) => [w, t, li]);
    // XLSX: Santrauka – eilutė „Statybinis plotas …, m²“ ir skaičius po jos
    const fx = path.join(TMP, id + '.xlsx'); fs.writeFileSync(fx, Buffer.from(R.xlsx, 'base64'));
    const xml = execFileSync('unzip', ['-p', fx, 'xl/worksheets/sheet1.xml'], { encoding: 'utf8' });
    const xm = /Statybinis plotas[^<]*, m²<\/t><\/is><\/c><c r="B\d+"[^>]*><v>([\d.]+)<\/v>/.exec(xml);
    if (!xm) S.bad.push(`${id} XLSX: eilutės „Statybinis plotas“ nerasta`); else { S.xlsx++; S.vals++; if (!okV(+xm[1])) S.bad.push(`${id} XLSX: ${xm[1]}`); }
    if (BANNED.test(xml)) S.banned.push(id + ' XLSX');
    // PDF
    for (const kind of full ? ['client', 'full'] : ['client']) {
      if (!R.pdfs[kind]) { S.bad.push(`${id}: ${kind} PDF nesukurtas ${R.pdfs[kind + 'Err'] || ''}`); continue; }
      const f = path.join(TMP, `${id}-${kind}.pdf`); fs.writeFileSync(f, Buffer.from(R.pdfs[kind], 'base64'));
      texts.push([kind + ' PDF', execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' })]);
    }
    texts.forEach(([where, txt, li]) => {
      if (BANNED.test(txt)) S.banned.push(`${id} ${where}: „${(BANNED.exec(txt) || [''])[0]}“`);
      const gs = grab(txt);
      if (/^plano/.test(where)) { if (!gs.length) S.bad.push(`${id} ${where}: statybinio ploto nerasta`); else S.plan++; }
      if (where === 'sąmatos CSV') { if (gs.length) S.csv++; else S.bad.push(`${id} CSV: statybinio ploto nerasta`); }
      if (where === 'full PDF') { if (gs.length >= 2) S.fullPdf++; else S.bad.push(`${id} pilnas PDF: rasta ${gs.length} statybinio ploto reikšmių (laukta ≥ 2)`); }
      if (where === 'sąmatos skydelis' && gs.length < 2) S.bad.push(`${id} sąmata: rasta ${gs.length} reikšmių (laukta lentelė + KPI patarimas)`);
      if (where === 'client PDF') S.pdf++;
      gs.forEach((g) => { S.vals++; if (!okV(g.v, /^plano/.test(where) ? li : null)) S.bad.push(`${id} ${where}: ${g.ctx} (areas ${R.gross.toFixed(2)})`); });
    });
  }
  chk(S.tpl === ALL.length && ALL.length >= 29, `šablonų: ${S.tpl}`);
  chk(!S.est.length, `N.estimate(p).gross = N.Norms.areas(p).gross visuose ${S.tpl} šablonų`, S.est.slice(0, 3).join(' || '));
  chk(!S.bad.length, `visos ${S.vals} statybinio ploto reikšmės (planas ${S.plan} aukštų, sąmata, normos, CSV ${S.csv}, XLSX ${S.xlsx}, kliento PDF ${S.pdf}, pilnas PDF ${S.fullPdf}) = N.Norms.areas ±0,05`, S.bad.slice(0, 5).join(' || '));
  chk(!S.banned.length, 'niekur nebėra „Bendras plotas“ / „Plotas su sienomis“', S.banned.slice(0, 5).join(' || '));
  // šaltinio kodas: vartotojui matomuose tekstuose nebėra senų terminų, apibrėžimas – vienoje vietoje (N.Norms.areas → levelGross)
  const js = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js') && f !== 'view3d.js' && f !== 'i18n-en.js');
  const old = js.filter((f) => /['"`][^'"`\n]*(Bendras plotas|Plotas su sienomis|su sienomis ~)/.test(fs.readFileSync(path.join(root, 'js', f), 'utf8')));
  chk(!old.length, 'programos tekstuose nebėra „Bendras plotas“ / „Plotas su sienomis“', old.join(', '));
  const nj = fs.readFileSync(path.join(root, 'js/core/areas.js'), 'utf8'); // V2-E2: vienintelis plotų kodas
  chk(/T32: STATYBINIS PLOTAS/.test(nj) && /TODO-patikrinti/.test(nj.slice(nj.indexOf('T32: STATYBINIS PLOTAS'), nj.indexOf('function levelGross'))), 'apibrėžimas – core/areas.js (levelGross), šaltinis pažymėtas TODO-patikrinti');
  // ---------- Koordinatoriaus papildymas (S5 inventorius) ----------
  // 1) kiekių pagrindai: plotai iki sienų ašių (PAR-04, PAM-02, SIL-06, perdangos, ELE-01/INZ-01, APL-05) pavadinti „iki sienų ašių“;
  //    „užstatymo / bendrasis / statybinis plotas“ pagrinduose – tik su N.Norms.areas reikšme.
  // 2) patalpos plotas vienodas visur (N.Norms.roomArea – be dalies žemiau 1,6 m): plano užrašas, aukšto patalpų sąrašas, patalpos
  //    skydelis, brėžinio eksplikacija (ir jos suma = aukšto bendrasis), IFC NetFloorArea; GRI-01 (grindys) – visas grindų plotas su aiškiu užrašu.
  const Q = { bases: 0, axis: 0, bad: [], rooms: 0, attic: 0, floorKpi: 0, ifc: 0, sheet: 0, gri: 0 };
  for (const id of ALL) {
    const R = await pg.evaluate(async (id) => {
      const A = N.App; A.newFromTemplate(id); await new Promise((r) => setTimeout(r, 150));
      const p = A.p, ar = N.Norms.areas(p), e = N.estimate(p);
      const lines = e.lines.map((l) => ({ id: l.id, qty: l.qty, unit: l.unit, f: (l.b && l.b.f) || '', li: ((l.b && l.b.el) || []).filter((x) => x.k === 'level').map((x) => x.li)[0] }));
      const lvA = ar.levels.map((l) => ({ li: l.li, axis: l.axis, gross: l.gross })), axisAll = ar.axis;
      const expo = (N.RoofGeo && N.RoofGeo.exposed ? N.RoofGeo.exposed(p) : []).map((x) => ({ li: x.level, area: x.area }));
      const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3).map((r) => ({ id: r.id, li: r.level, name: r.name, a: N.Norms.roomArea(p, r), floor: N.roomNetArea(p, r) }));
      A.setStep('plan');
      const list = [], kpi = [], sheets = [], axisKpi = [];
      for (const l of ar.levels) {
        A.setLevel(l.li); A.sel = null;
        const h = A.panelLevel();
        const ax = /plotas pagal sienų ašis ([\d  ]+(?:,\d+)?) m²/.exec(h); axisKpi.push({ li: l.li, v: ax ? +ax[1].replace(/[  ]/g, '').replace(',', '.') : null, want: l.axis });
        for (const m of h.matchAll(/data-selroom="([^"]+)"><b[^>]*>[^<]*<\/b><span>([\d,]+) m²<\/span>/g)) list.push({ id: m[1], v: +m[2].replace(',', '.') });
        let svg = N.Drawings.sheetSVG(p, 'plan', l.li); svg = typeof svg === 'string' ? svg : (svg && (svg.svg || svg.outerHTML)) || '';
        const vals = [...svg.matchAll(/>(\d+,\d{2}) m²</g)].map((m) => +m[1].replace(',', '.'));
        const tot = /iš viso (\d+(?:[  ]\d{3})*,\d{2}) m²/.exec(svg);
        sheets.push({ li: l.li, vals, tot: tot ? +tot[1].replace(/[  ]/g, '').replace(',', '.') : null, bend: l.bend });
      }
      for (const r of rooms) {
        A.setLevel(r.li); A.sel = { kind: 'room', id: r.id };
        const h = A.panelRoom ? A.panelRoom(p.rooms.find((q) => q.id === r.id)) : '';
        const m = /<b>([\d,]+) m²<\/b><span>naudingasis plotas<\/span>/.exec(h), g = /<b>([\d,]+) m²<\/b><span>grindų plotas \(su dalimi žemiau 1,6 m\)<\/span>/.exec(h);
        kpi.push({ id: r.id, v: m ? +m[1].replace(',', '.') : null, g: g ? +g[1].replace(',', '.') : null, has: !!h });
      }
      A.sel = null;
      const ifc = [...N.IFC.build(p).text.matchAll(/IFCQUANTITYAREA\('NetFloorArea',\$,\$,([\d.]+),\$\)/g)].map((m) => +m[1]);
      return { lines, rooms, list, kpi, sheets, ifc, axisKpi, lvA, axisAll, expo, fp: ar.footprint, bend: ar.bend, gross: ar.gross };
    }, id);
    // 1) kiekių pagrindai – kiekvienas ploto žodis pagrinde turi savo reikšmę iš N.Core.areas (ar stogo modelio):
    //    „užstatymo / bendrasis / statybinis plotas“ (ir su patikslinimu skliaustuose, pvz. AUG-05 „užstatymo plotas (išorinis sienų kontūras)“) – N.Core.areas;
    //    „… iki sienų ašių X m²“ (PAR-04, PER-*, PAM-02 …) – aukšto ar namo axis; „išorinio kontūro plotas X m²“ (PAM-04) – aukšto statybinis;
    //    „išoriniais matmenimis X m²“ (TK-109: atviros dalies stogas STO-04/06, STD-06/08) – ne mažiau nei tos dalies plotas ašimis (N.RoofGeo.exposed);
    //    kodai, kurių kiekis skaičiuojamas iki ašių (PAR-04, PAM-02, SIL-06, ELE-01, INZ-01, APL-05), privalo turėti „iki sienų ašių“;
    //    eilutė be pagrindo – tik vienetinė (kiekis 1: PAR-01…05, ELE-05, šildymo įrenginys, INZ-06) arba skaičiuojami vienetai (vnt: stoglangiai LAN-15 / STD-10 – taip buvo ir anksčiau).
    const NUMR = String.raw`([\d  ]+(?:,\d+)?) m²`;
    R.lines.forEach((l) => {
      for (const m of l.f.matchAll(new RegExp(`(užstatymo plotas|bendrasis plotas|statybinis plotas|užstatymas)(?:\\s*\\([^)]*\\))?\\s+${NUMR}`, 'g'))) {
        Q.bases++;
        const v = num(m[2]), want = /užstatym/.test(m[1]) ? R.fp : /bendrasis/.test(m[1]) ? R.bend : R.gross;
        if (Math.abs(v - want) > 0.051) Q.bad.push(`${id} ${l.id}: „${m[0]}“ ≠ N.Core.areas ${want.toFixed(2)}`);
      }
      for (const m of l.f.matchAll(new RegExp(`iki sienų ašių\\s+${NUMR}`, 'g'))) {
        Q.axisV = (Q.axisV || 0) + 1;
        const v = num(m[1]);
        if (!R.lvA.some((x) => Math.abs(x.axis - v) < 0.051) && Math.abs(R.axisAll - v) > 0.051) Q.bad.push(`${id} ${l.id}: „${m[0]}“ – nėra tokio aukšto / namo ploto iki ašių`);
      }
      for (const m of l.f.matchAll(new RegExp(`išorinio kontūro plotas\\s+${NUMR}`, 'g'))) {
        Q.outerV = (Q.outerV || 0) + 1;
        if (!R.lvA.some((x) => Math.abs(x.gross - num(m[1])) < 0.051)) Q.bad.push(`${id} ${l.id}: „${m[0]}“ ≠ aukšto statybinis plotas`);
      }
      for (const m of l.f.matchAll(new RegExp(`išoriniais matmenimis\\s+${NUMR}`, 'g'))) {
        Q.expoV = (Q.expoV || 0) + 1;
        const e = R.expo.find((x) => x.li === l.li);
        if (!e || num(m[1]) < e.area - 0.051) Q.bad.push(`${id} ${l.id}: „${m[0]}“ < atviros dalies plotas ašimis ${e ? e.area.toFixed(2) : '—'}`);
      }
      if (['PAR-04', 'PAM-02', 'ELE-01', 'INZ-01', 'APL-05', 'SIL-06'].includes(l.id)) { Q.axis++; if (!/iki sienų ašių/.test(l.f)) Q.bad.push(`${id} ${l.id}: pagrindas be „iki sienų ašių“: ${l.f.slice(0, 80)}`); }
      if (!l.f) { Q.noBasis = (Q.noBasis || 0) + 1; if (l.qty !== 1 && l.unit !== 'vnt') Q.bad.push(`${id} ${l.id}: kiekis ${l.qty} ${l.unit || ''} be pagrindo`); else if (l.qty !== 1) Q.noBasisPcs = (Q.noBasisPcs || 0) + 1; }
    });
    R.axisKpi.forEach((x) => { Q.axisKpi = (Q.axisKpi || 0) + 1; if (x.v == null || Math.abs(x.v - x.want) > 0.051) Q.bad.push(`${id} ${x.li} a.: „plotas pagal sienų ašis“ ${x.v} ≠ N.Core.areas ${x.want.toFixed(2)}`); });
    // 2) patalpų plotai
    const byId = new Map(R.rooms.map((r) => [r.id, r]));
    const near = (a, b, d) => a != null && Math.abs(a - b) < d;
    R.rooms.forEach((r) => { Q.rooms++; if (r.floor - r.a > 0.05) Q.attic++; });
    R.list.forEach((x) => { const r = byId.get(x.id); if (!r || !near(x.v, r.a, 0.051)) Q.bad.push(`${id} aukšto sąrašas ${x.id}: ${x.v} ≠ ${r && r.a.toFixed(2)}`); });
    if (R.list.length !== R.rooms.length) Q.bad.push(`${id}: aukšto sąraše ${R.list.length} patalpų iš ${R.rooms.length}`);
    R.kpi.forEach((x) => {
      const r = byId.get(x.id);
      if (!x.has || !near(x.v, r.a, 0.051)) Q.bad.push(`${id} patalpos skydelis ${r.name}: ${x.v} ≠ ${r.a.toFixed(2)}`);
      if (r.floor - r.a > 0.05) { if (near(x.g, r.floor, 0.051)) Q.floorKpi++; else Q.bad.push(`${id} patalpos skydelis ${r.name}: grindų plotas ${x.g} ≠ ${r.floor.toFixed(2)}`); }
      else if (x.g != null) Q.bad.push(`${id} ${r.name}: grindų ploto KPI rodomas be reikalo`);
    });
    R.sheets.forEach((s) => {
      const want = R.rooms.filter((r) => r.li === s.li).map((r) => Math.round(r.a * 100) / 100);
      s.vals.forEach((v) => { const k = want.findIndex((w) => Math.abs(w - v) < 0.006); if (k >= 0) { want.splice(k, 1); Q.sheet++; } else Q.bad.push(`${id} brėžinys ${s.li} a.: ${v} m² nėra tarp patalpų plotų`); });
      if (s.tot != null && Math.abs(s.tot - s.bend) > 0.051) Q.bad.push(`${id} brėžinio eksplikacijos suma ${s.tot} ≠ aukšto bendrasis ${s.bend.toFixed(2)}`);
    });
    const left = R.rooms.map((r) => r.a);
    R.ifc.forEach((v) => { const k = left.findIndex((w) => Math.abs(w - v) < 0.001); if (k >= 0) { left.splice(k, 1); Q.ifc++; } else Q.bad.push(`${id} IFC NetFloorArea ${v} nėra tarp patalpų plotų`); });
    R.lines.filter((l) => l.id === 'GRI-01').forEach((l) => {
      Q.gri++;
      const r = R.rooms.find((q) => l.f.startsWith((q.name || '') + ':') && Math.abs(q.floor - l.qty) < 0.051);
      if (!r) Q.bad.push(`${id} GRI-01 ${l.qty}: nėra patalpos su tokiu grindų plotu`);
      else if (r.floor - r.a > 0.05 && !/žemiau 1,6 m/.test(l.f)) Q.bad.push(`${id} GRI-01 ${r.name}: be paaiškinimo apie dalį žemiau 1,6 m`);
    });
  }
  chk(!Q.bad.length && Q.axisKpi > 0 && Q.axis > 0 && Q.axisV > 0 && Q.bases > 0 && Q.attic > 0 && Q.floorKpi === Q.attic, `aukšto skydelyje „plotas pagal sienų ašis“ (${Q.axisKpi} a.) = N.Core.areas axis; kiekių pagrindai: ${Q.bases} užstatymo / bendrasis / statybinis = N.Core.areas, ${Q.axisV || 0} „iki sienų ašių“ = aukšto axis (iš jų kodų su ašių kiekiu ${Q.axis}), ${Q.outerV || 0} „išorinio kontūro“ = aukšto statybinis, ${Q.expoV || 0} „išoriniais matmenimis“ ≥ atviros dalies ašimis, ${Q.noBasis || 0} eil. be pagrindo – vienetinės ar vnt (stoglangiai ${Q.noBasisPcs || 0}), m / m² / m³ be pagrindo – 0 ir patalpų plotai: ${Q.rooms} patalpų (${Q.attic} mansardoje su dalimi < 1,6 m) – aukšto sąrašas, patalpos skydelis (grindų plotas atskirai ${Q.floorKpi}), brėžinio eksplikacija ${Q.sheet}, IFC ${Q.ifc} = N.Core.areas.roomArea; GRI-01 ${Q.gri} – grindų plotas su užrašu`, Q.bad.slice(0, 5).join(' || '));
  // vartotojui – be kūrėjų žymų
  const ui = await pg.evaluate(() => { const A = N.App; A.newFromTemplate('seimos-100'); return N.Norms.ui.panel(A) + A.panelCost(); });
  chk(!/TODO/.test(ui) && /prielaida – tikslinama/.test(ui), 'vartotojui rodoma „prielaida – tikslinama“, ne TODO');
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.slice(0, 3).join(' | '));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `T32 PLOTAI: OK ${out.length}/${out.length}` : `T32 PLOTAI: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
