// T28 / nepriklausomas auditas (agentas B): naudingasis ir bendrasis plotas visur vienodi – N.Norms.areas yra vienintelis šaltinis.
// 3 šablonai pilnai (kliento ir pilnas PDF per pdftotext, sąmata, aukštų sąrašas ir skydelis, normų skydelis), kiti 26 – be pilno PDF (ALL=0 – tik 3).
// Kiekviena „naudingasis / bendrasis plotas X m²“ reikšmė turi sutapti su N.Norms.areas (visam namui arba aukštui) ±0,05 m².
// Naudojimas: node tests/plotai-vienodi.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '../app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const TPL = (process.argv[2] || 'mansarda-130,su-garazu-120,vila-220').split(',');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'plotai-'));
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
const num = (s) => +s.replace(/\s/g, '').replace(',', '.');
// visi „naudingasis / bendrasis plotas … X m²“ tekste (tarp žodžio ir skaičiaus – ne daugiau kaip 40 simbolių be skaičių)
const NUM = String.raw`(\d{1,3}(?:[  ]?\d{3})*(?:[,.]\d{1,2})?)`; // N.fmtN be ,0 (pvz. „166 m²“)
const grab = (txt) => {
  const r = [];
  // A: „naudingasis plotas … X m²“ (tarp jų – be skaičių); atmetama, jei po X iškart eina kita etiketė (KPI: reikšmė priklauso kitai etiketei)
  const reA = new RegExp(`(naudingasis|bendrasis)( plotas)?[^\\d\\n]{0,60}?${NUM}\\s*m²(?!\\s*\\|?\\s*[a-ząčęėįšųūž])`, 'gi');
  // B: „X m² | naudingasis plotas“ (KPI kortelės: reikšmė virš etiketės)
  const reB = new RegExp(`${NUM}\\s*m²\\s*\\|?\\s*(naudingasis|bendrasis) plotas`, 'g'); // KPI etiketės – mažąja raide (lentelių eilutės – didžiąja)
  let m;
  while ((m = reA.exec(txt))) r.push({ k: m[1].toLowerCase(), v: num(m[3]), ctx: txt.slice(Math.max(0, m.index - 30), m.index + m[0].length).replace(/\s+/g, ' ') });
  while ((m = reB.exec(txt))) r.push({ k: m[2].toLowerCase(), v: num(m[1]), ctx: txt.slice(Math.max(0, m.index - 20), m.index + m[0].length + 10).replace(/\s+/g, ' ') });
  return r;
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  const ALL = process.env.ALL === '0' ? TPL : await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  let quickBad = [], quickN = 0, quickT = 0;
  for (const id of ALL) {
    const full = TPL.includes(id);
    const R = await pg.evaluate(async ({ id, full }) => {
      const A = N.App; A.newFromTemplate(id); await new Promise((r) => setTimeout(r, 400));
      const p = A.p, ar = N.Norms.areas(p);
      const lv = ar.levels.map((l) => ({ li: l.li, naud: l.naud, bend: l.bend }));
      const html = [];
      html.push(['sąmata', A.panelCost()]);
      const flist = document.querySelector('#flist'); if (A.renderFloors) A.renderFloors(); html.push(['aukštų sąrašas', (flist && flist.innerHTML) || '']);
      if (A.renderEmpty) { try { A.sel = null; A.renderEmpty(); const pe = document.querySelector('#panel'); html.push(['aukšto skydelis', (pe && pe.innerHTML) || '']); } catch (e) {} }
      try { html.push(['normų skydelis', N.Norms.ui.panel(A)]); } catch (e) {}
      const b64 = async (blob) => { const ab = await blob.arrayBuffer(); let s = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
      const pdfs = {};
      try { pdfs.client = await b64(await N.exportClientPDF(p, null, {})); } catch (e) { pdfs.clientErr = e.message; }
      if (full) try { const bl = await N.exportPDF(p, null, { kind: 'full', planai: true, samata: true, normos: true, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false }); if (bl && bl.arrayBuffer) pdfs.full = await b64(bl); } catch (e) { pdfs.fullErr = e.message; }
      const strip = (h) => h.replace(/(<[^>]+>)+/g, ' | ').replace(/&nbsp;/g, ' ');
      return { naud: ar.naud, bend: ar.bend, lv, html: html.map(([k, h]) => [k, strip(h)]), pdfs };
    }, { id, full });
    // HTML skydeliai
    const okV = (v, k) => [R[k]].concat(R.lv.map((l) => l[k])).some((x) => Math.abs(x - v) < 0.051);
    const bad = [];
    let n = 0;
    R.html.forEach(([where, txt]) => grab(txt).forEach((g) => { n++; if (!okV(g.v, g.k === 'naudingasis' ? 'naud' : 'bend')) bad.push(where + ': ' + g.ctx); }));
    // PDF tekstas
    for (const kind of full ? ['client', 'full'] : ['client']) {
      if (!R.pdfs[kind]) { chk(false, `${id}: ${kind} PDF sukurtas`, R.pdfs[kind + 'Err']); continue; }
      const f = path.join(TMP, `${id}-${kind}.pdf`); fs.writeFileSync(f, Buffer.from(R.pdfs[kind], 'base64'));
      const txt = execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' });
      const gs = grab(txt);
      gs.forEach((g) => { n++; if (!okV(g.v, g.k === 'naudingasis' ? 'naud' : 'bend')) bad.push(kind + ' PDF: ' + g.ctx); });
      if (full) chk(gs.length >= 1, `${id}: ${kind} PDF – rasta plotų reikšmių`, gs.length); else if (!gs.length) bad.push(kind + ' PDF: plotų reikšmių nerasta');
    }
    if (full) chk(!bad.length && n >= 4, `${id}: visos ${n} naudingojo / bendrojo ploto reikšmės = N.Norms.areas (naud ${R.naud.toFixed(2)}, bend ${R.bend.toFixed(2)})`, bad.slice(0, 4).join(' || '));
    else { quickT++; quickN += n; bad.forEach((x) => quickBad.push(id + ' ' + x)); }
  }
  if (quickT) chk(!quickBad.length, `visi kiti ${quickT} šablonai (sąmata, aukštų sąrašas ir skydelis, normos, kliento PDF): ${quickN} reikšmių = N.Norms.areas`, quickBad.slice(0, 5).join(' || '));
  // senasis apytikslis plotas niekur nebenaudojamas rodiniuose: N.roomNetArea = N.Norms.netArea
  const same = await pg.evaluate(() => { const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'mansarda-130').build()); return p.rooms.filter((r) => !N.isOutdoor(r)).every((r) => Math.abs(N.roomNetArea(p, r) - N.Norms.netArea(p, r)) < 1e-9); });
  chk(same, 'N.roomNetArea perduoda N.Norms.netArea (vienas šaltinis)');
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.slice(0, 3).join(' | '));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `PLOTAI VIENODI: OK ${out.length}/${out.length}` : `PLOTAI VIENODI: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
