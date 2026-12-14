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
  const reA = new RegExp(`[Ss]tatybinis plotas[^\\d\\n]{0,70}?${NUM}\\s*m²(?!\\s*\\|?\\s*[a-ząčęėįšųūž])`, 'g'); // po X – mažąja raide: kitos KPI etiketės reikšmė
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
  const nj = fs.readFileSync(path.join(root, 'js/norms.js'), 'utf8');
  chk(/T32: STATYBINIS PLOTAS/.test(nj) && /TODO-patikrinti/.test(nj.slice(nj.indexOf('T32: STATYBINIS PLOTAS'), nj.indexOf('function levelGross'))), 'apibrėžimas – N.Norms (levelGross), šaltinis pažymėtas TODO-patikrinti');
  // vartotojui – be kūrėjų žymų
  const ui = await pg.evaluate(() => { const A = N.App; A.newFromTemplate('seimos-100'); return N.Norms.ui.panel(A) + A.panelCost(); });
  chk(!/TODO/.test(ui) && /prielaida – tikslinama/.test(ui), 'vartotojui rodoma „prielaida – tikslinama“, ne TODO');
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.slice(0, 3).join(' | '));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `T32 PLOTAI: OK ${out.length}/${out.length}` : `T32 PLOTAI: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
