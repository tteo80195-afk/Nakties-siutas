/* T34 (testuotojo radinys): g/b perdanga remiasi tik išorinėmis sienomis, tarpatramis 16,2 m, vidinės – GK pertvaros, įspėjimo nėra.
   Tikrinama (tarpatramis.js, structcheck.js, estimate.js, drawings.js, generator.js):
   1) testuotojo atvejis – vieno aukšto namas 16,6 × 10,0 m (ašimis), g/b lubų perdanga, tik GK pertvaros: laukas 16,2 × 9,6 m → įspėjimas
      „Tarpatramis 9,6 m > 7,2 m – reikia laikančios sienos, sijos arba kolonos (patikrinti konstruktoriui)“ (tekste – ir 16,2 m);
      kvadratinis 16,6 × 16,6 m – „Tarpatramis 16,2 m > 7,2 m“;
   2) radinys paspaudžiamas: laukas paryškinamas plane ir 3D; „Rodyti pjūvyje“ – pjūvis per lauką su paryškinimu;
   3) kiekvienas pasiūlymas (a – laikanti siena, b – sija, c – sija su kolonomis) – vienas atšaukimo žingsnis, įspėjimas dingsta,
      keičiasi sąmata (a: PAM-01 ir SIE-06, b: SIJ-01, c: SIJ-01 + KOL-01), pjūviuose ir plane matomos sijos ir kolonos; atšaukus – kaip buvo;
   4) PDF normų lape ir PP pakete (10 skyrius) – radinys;
   5) 29 šablonai (nekeičiami): kurie įspėja, kokie pasiūlymai, ar pirmas pasiūlymas pašalina įspėjimą;
   6) generatorius „Namas pagal norus“: 10 programų × 3 variantai – 0 įspėjimų „Tarpatramis > …“.
   Duomenys (ARCHITEKTURA-v2 E5): sijos ir kolonos – p.supports {id, kind, level, a, b | x, y, product, slab}, laikančios vidinės – p.wallProps[raktas].bearing (E3);
   skaičiavimai – app/js/core/structure.js (N.Core.Structure), UI – app/js/tarpatramis.js (N.Span).
   Paleidimas: node tests/t34-tarpatramis.js (OUT=katalogas – paveikslai ir JSON; numatyta docs/reports). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const REP = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
fs.mkdirSync(REP, { recursive: true });
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });

// Testuotojo atvejis: vieno aukšto namas, viršuje g/b lubų perdanga (šlaitinis stogas be pastogės), vidinės sienos – 12 cm GK pertvaros
const CASE = `(() => {
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const p = N.newProject('T34 testuotojo atvejis');
  [['r1', 'living', 'Svetainė', R(0, 0, 700, 420)], ['r2', 'bedroom', 'Miegamasis', R(700, 0, 1180, 420)], ['r3', 'kids', 'Vaikų kambarys', R(1180, 0, 1660, 420)],
   ['r4', 'corridor', 'Koridorius', R(0, 420, 1660, 570)], ['r5', 'hall', 'Prieškambaris', R(0, 570, 500, 1000)], ['r6', 'bath', 'Vonia', R(500, 570, 900, 1000)], ['r7', 'kitchen', 'Virtuvė', R(900, 570, 1660, 1000)]]
    .forEach(([id, type, name, pts]) => p.rooms.push({ id, level: 0, type, name, pts }));
  return N.normalize(p);
})()`;
const SQUARE = `(() => {
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const p = N.newProject('T34 kvadratas 16,6 m');
  [[0, 0, 550, 800], [550, 0, 1100, 800], [1100, 0, 1660, 800], [0, 800, 830, 1660], [830, 800, 1660, 1660]].forEach((r, i) => p.rooms.push({ id: 'q' + i, level: 0, type: i ? 'bedroom' : 'living', name: 'Patalpa ' + (i + 1), pts: R(...r) }));
  return N.normalize(p);
})()`;
// generatoriaus programos (iš tests/generatorius.js): 1, 1,5 ir 2 aukštai, garažai, plokščias ir barnhouse stogai
const PROGS = [
  { area: [70, 85], bed: 1, bath: 1, storeys: '1', style: 'modern' },
  { area: [90, 110], bed: 2, bath: 1, storeys: '1', style: 'scandi' },
  { area: [110, 130], bed: 3, bath: 2, storeys: 'any', style: 'modern' },
  { area: [120, 140], bed: 3, bath: 2, storeys: '1', garage: 1, style: 'classic', plot: { w: 25, d: 35 } },
  { area: [130, 150], bed: 3, bath: 2, storeys: '1.5', open: false, style: 'classic' },
  { area: [140, 170], bed: 4, bath: 2, storeys: '2', garage: 1, office: true, style: 'modern' },
  { area: [150, 180], bed: 4, bath: 3, storeys: '1', garage: 2, style: 'barn', plot: { w: 30, d: 35 } },
  { area: [160, 190], bed: 5, bath: 3, storeys: '2', garage: 2, office: true, style: 'classic' },
  { area: [90, 110], bed: 2, bath: 1, storeys: '2', style: 'modern', plot: { w: 15, d: 30 } },
  { area: [180, 220], bed: 5, bath: 3, storeys: '1', garage: 2, office: true, style: 'modern', plot: { w: 35, d: 40 } },
];

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => window.N && N.App && N.Span && N.Core && N.Core.Structure && N.Struct && N.STRUCT_RULES, null, { timeout: 30000 });

  // 0. lentelė: sijos ir kolonos su šaltiniu / TODO-patikrinti; JSON = struct-data.js
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'rules', 'structure', 'lt-konstrukcijos.json'), 'utf8'));
  const rules = await pg.evaluate(() => N.STRUCT_RULES);
  chk(JSON.stringify(json) === JSON.stringify(rules), 'data/rules/structure/lt-konstrukcijos.json = app/js/struct-data.js');
  chk(json.beam.rows.length >= 6 && json.beam.rows.every((r) => r.src && r.maxSpanCm > 0 && r.price) && json.column.rows.every((r) => r.src && r.price) && json.span && json.bearingWall.src,
    'sijų ir kolonų lentelė su šaltiniu (TODO-patikrinti) ir kaina', json.beam.rows.map((r) => r.id + ' ' + r.maxSpanCm / 100 + ' m').join(', '));
  const prices = await pg.evaluate(() => ['SIJ-01', 'SIJ-02', 'KOL-01', 'SIE-06'].map((id) => ({ id, src: (N.PRICES[id] || {}).src, t: N.PRICES[id] ? N.PRICES[id].m + N.PRICES[id].d : null })));
  chk(prices.every((x) => x.t > 0) && prices.filter((x) => x.id !== 'SIE-06').every((x) => x.src === 'est'), 'kainos: SIJ-01, SIJ-02, KOL-01 – įvertinimas (kainų lentelėje nėra, TODO-patikrinti), SIE-06 – iš lentelės', prices);

  // 1. testuotojo atvejis ir kvadratas 16,2 m
  const c1 = await pg.evaluate(([CASE, SQUARE]) => {
    const p = eval(CASE), q = eval(SQUARE);
    const F = N.Struct.check(p).filter((f) => f.code === 'str-span'), Q = N.Struct.check(q).filter((f) => f.code === 'str-span');
    const vis = N.Norms.check(p).filter((f) => f.code === 'str-span').map((f) => f.title);
    return { n: F.length, title: F[0] && F[0].title, text: F[0] && F[0].text, val: F[0] && F[0].val, lim: F[0] && F[0].lim, norms: vis, qn: Q.length, qtitle: Q[0] && Q[0].title, qprops: Q[0] ? N.Span.proposals(q, Q[0]).map((x) => x.label) : [] };
  }, [CASE, SQUARE]);
  chk(c1.n === 1 && /^Tarpatramis 9,6 m > 7,2 m – reikia laikančios sienos, sijos arba kolonos \(patikrinti konstruktoriui\)$/.test(c1.title) && /16,2 m/.test(c1.text), 'testuotojo atvejis 16,6 × 10 m: vienas laukas, įspėjimas su 16,2 m ilgesne kryptimi', c1.title + ' · ' + (c1.text || '').slice(0, 160));
  chk(c1.norms.length === 1, 'įspėjimas – normų sąraše (N.Norms.check)', c1.norms[0]);
  chk(c1.qn === 1 && /^Tarpatramis 16,2 m > 7,2 m/.test(c1.qtitle) && c1.qprops.length >= 1, 'kvadratas 16,6 × 16,6 m: „Tarpatramis 16,2 m > 7,2 m“ ir bent vienas pasiūlymas', c1.qtitle + ' · ' + c1.qprops.join(' | '));
  chk(!/TODO/.test(c1.title + c1.text), 'tekste nėra „TODO-patikrinti“ (rodoma „prielaida – tikslinama“)');

  // 2. UI: paspaudimas – laukas plane ir 3D; pasiūlymų mygtukai
  const load = async () => pg.evaluate(async (CASE) => { const A = N.App; A.setProject(eval(CASE), true); if (A.showStart) A.showStart(false); await new Promise((r) => setTimeout(r, 250)); A.setStep('cost'); A.normsOpen = true; A.renderPanel(); }, CASE);
  await load();
  const ui = await pg.evaluate(async () => {
    const A = N.App, i = A._nf.findIndex((f) => f.code === 'str-span');
    const btn = document.querySelector(`#pb [data-nf="${i}"]`);
    if (!btn) return { none: true };
    btn.scrollIntoView({ block: 'center' }); btn.click();
    await new Promise((r) => setTimeout(r, 250));
    return { txt: btn.textContent.slice(0, 110), bay: document.querySelectorAll('#svg .t34 polygon').length, qb: document.querySelectorAll('#svg .qbhi *').length, v3: A.v3 && A.v3.sel ? A.v3.sel.kind : null, props: [...document.querySelectorAll('#pb [data-nspan]')].map((x) => x.dataset.nspan.split(':')[2] + ': ' + x.textContent), sec: !!document.querySelector('#pb [data-nspansec]') };
  });
  await pg.screenshot({ path: path.join(REP, 't34-tarpatramis-1-planas.png') });
  chk(!ui.none && /^ĮspėjimasTarpatramis 9,6 m > 7,2 m/.test(ui.txt) && ui.bay >= 1 && ui.qb >= 1 && ui.v3 === 'many', 'paspaudus radinį – laukas paryškintas plane (punktyrinis stačiakampis + patalpos) ir 3D', { bay: ui.bay, qb: ui.qb, v3: ui.v3 });
  const kinds = (ui.props || []).map((s) => s.split(':')[0]);
  chk((ui.props || []).every((x) => /: Pataisyti: /.test(x)) && json.span.mode.templates === 'warn' && json.span.mode.generator === 'auto', 'šablonams – įspėjimas su „Pataisyti: …“ (lygis warn), generatoriui – auto', json.span.mode);
  chk(['bear', 'beam', 'col'].every((k) => kinds.includes(k)) && ui.sec, 'trys pasiūlymai (laikanti siena, sija, sija su kolonomis) ir „Rodyti pjūvyje“', ui.props);
  // „Rodyti pjūvyje“
  const sec = await pg.evaluate(async () => {
    document.querySelector('#pb [data-nspansec]').click();
    await new Promise((r) => setTimeout(r, 600));
    const img = document.getElementById('drw-img'), svg = img ? decodeURIComponent(img.src.split(',')[1]) : '';
    return { open: !!document.getElementById('drw') && !document.getElementById('drw').hidden, tab: N.DrawingsUI.tab, hi: /Tarpatramis 9,6 m &gt; 7,2 m|Tarpatramis 9,6 m > 7,2 m/.test(svg), fill: (svg.match(/#e8590c/g) || []).length, axis: N.Drawings.state && N.Drawings.state.A.axis };
  });
  await pg.screenshot({ path: path.join(REP, 't34-tarpatramis-2-pjuvis.png') });
  chk(sec.open && sec.tab === 'sect' && sec.hi && sec.fill >= 1, 'pjūvyje per lauką (tarpatramio kryptimi) – paryškinta perdanga ir užrašas „Tarpatramis 9,6 m > 7,2 m“', sec);
  await pg.evaluate(() => N.DrawingsUI.close());

  // 3. kiekvienas pasiūlymas: vienas atšaukimo žingsnis, įspėjimas dingsta, keičiasi kiekiai, pjūviai ir planas rodo sijas / kolonas
  const res = {};
  for (const k of ['bear', 'beam', 'col']) {
    await load();
    const r = await pg.evaluate(async (k) => {
      const A = N.App, lines = (e) => { const m = {}; e.lines.forEach((l) => { if (/^(SIE-0[56]|PAM-01|SIJ|KOL)/.test(l.id) && (!l.mult || l.mult === 1 || /^SIJ/.test(l.id))) m[l.id] = +((m[l.id] || 0) + l.qty).toFixed(2); }); return m; };
      const e0 = A.est(), t0 = e0.total, l0 = lines(e0), u0 = A.hist.u.length;
      const btn = [...document.querySelectorAll('#pb [data-nspan]')].find((x) => x.dataset.nspan.endsWith(':' + k));
      if (!btn) return { none: true };
      const label = btn.textContent;
      btn.click();
      await new Promise((r) => setTimeout(r, 250));
      const left = N.Struct.check(A.p).filter((f) => f.code === 'str-span').length, other = N.Struct.check(A.p).filter((f) => f.str && !f.unverified && f.code !== 'str-span').length; // T67: informacinė prielaida (unverified) – ne radinys
      const e1 = A.est(), t1 = e1.total, l1 = lines(e1), u1 = A.hist.u.length;
      const S = N.Drawings.sectionsFor(A.p), txt = S.map((s) => N.Drawings.sheetSVG(A.p, 'sect', s, {}).svg).join('');
      const plan = N.Drawings.sheetSVG(A.p, 'plan', 0, {}).svg;
      const found = (N.Drawings.contentSVG(A.p, 'found', 0, { S: 100 }).info || {}).len;
      const bearInt = N.levelGeom(A.p, 0).walls.filter((w) => !w.ext && N.isBearingWall(w)).length;
      const ov = (document.querySelector('#svg .t34') || {}).innerHTML || '';
      const st = { beams: (A.p.supports || []).filter((x) => x.kind === 'beam'), cols: (A.p.supports || []).filter((x) => x.kind === 'column'), bear: Object.keys(A.p.wallProps || {}).filter((k) => A.p.wallProps[k].bearing === true), legacy: A.p.bearing, abs: (A.p.supports || []).every((x) => (x.kind === 'beam' ? x.a && x.b : x.x != null && x.y != null) && x.product && !x.wallId) };
      A.undo(); await new Promise((r) => setTimeout(r, 120));
      const back = N.Struct.check(A.p).filter((f) => f.code === 'str-span').length, t2 = A.est().total;
      return { label, t0: Math.round(t0), t1: Math.round(t1), t2: Math.round(t2), l0, l1, steps: u1 - u0, left, other, back, beams: st.beams.length, cols: st.cols.length, bear: st.bear.length, abs: st.abs, legacy: st.legacy, bearInt, found,
        secBeam: /&gt;S-1 |>S-1 /.test(txt), secCol: />K-1</.test(txt), planBeam: />S-1 [^<]*L = /.test(plan), planCol: />K-1</.test(plan), ovDash: /stroke-dasharray/.test(ov), ovCol: /<rect/.test(ov) };
    }, k);
    res[k] = r;
    if (k === 'col') {
      // ekrano kopija po pasiūlymo „sija su kolonomis“: planas su punktyrine sija ir kolonomis, pjūvis su sija ir kolonomis
      await pg.evaluate(async () => { const btn = [...document.querySelectorAll('#pb [data-nspan]')].find((x) => x.dataset.nspan.endsWith(':col')); btn.click(); await new Promise((r) => setTimeout(r, 250)); });
      await pg.screenshot({ path: path.join(REP, 't34-tarpatramis-3-sija-kolonos.png') });
      await pg.evaluate(async () => { const A = N.App, D = N.Drawings; N.DrawingsUI.state(A.p).A = { axis: 'y', pos: 830 }; /* per koloną K-2 */ N.DrawingsUI.sec = 'A'; N.DrawingsUI.open(A, 'sect'); await new Promise((r) => setTimeout(r, 600)); });
      await pg.screenshot({ path: path.join(REP, 't34-tarpatramis-4-pjuvis-sija.png') });
      await pg.evaluate(async () => { N.DrawingsUI.close(); N.DrawingsUI.lvl = 0; N.DrawingsUI.open(N.App, 'plan'); await new Promise((r) => setTimeout(r, 600)); });
      await pg.screenshot({ path: path.join(REP, 't34-tarpatramis-5-planas-sija.png') });
      await pg.evaluate(() => { N.DrawingsUI.close(); N.App.undo(); });
    }
  }
  const R = (k) => res[k] || { none: true };
  chk(!R('bear').none && R('bear').steps === 1 && R('bear').left === 0 && R('bear').back === 1 && R('bear').t2 === R('bear').t0 && R('bear').bearInt >= 1
    && R('bear').bear >= 1 && R('bear').legacy === undefined && R('bear').l1['PAM-01'] > R('bear').l0['PAM-01'] && R('bear').l1['SIE-06'] > 0 && R('bear').l1['SIE-05'] < R('bear').l0['SIE-05'] && R('bear').found > 0,
    'a) laikanti siena (wallProps[raktas].bearing): 1 atšaukimo žingsnis, įspėjimas dingsta; pamatai (T26) +, pertvaros −, mūrinės laikančios +; atšaukus – kaip buvo', R('bear').label + ` · PAM-01 ${R('bear').l0['PAM-01']} → ${R('bear').l1['PAM-01']} m, SIE-05 ${R('bear').l0['SIE-05']} → ${R('bear').l1['SIE-05']} m², SIE-06 → ${R('bear').l1['SIE-06']} m², ${R('bear').t0} → ${R('bear').t1} €`);
  chk(!R('beam').none && R('beam').steps === 1 && R('beam').left === 0 && R('beam').back === 1 && R('beam').t2 === R('beam').t0 && R('beam').beams >= 1 && R('beam').l1['SIJ-01'] > 0 && R('beam').t1 > R('beam').t0 && R('beam').secBeam && R('beam').planBeam && R('beam').ovDash && R('beam').abs,
    'b) sija: 1 žingsnis, įspėjimas dingsta; p.supports (absoliučios koordinatės, product); sąmatoje SIJ-01; pjūvyje ir plane (punktyru) matoma', R('beam').label + ` · SIJ-01 ${R('beam').l1['SIJ-01']} m, ${R('beam').t0} → ${R('beam').t1} €`);
  chk(!R('col').none && R('col').steps === 1 && R('col').left === 0 && R('col').back === 1 && R('col').t2 === R('col').t0 && R('col').cols >= 1 && R('col').l1['KOL-01'] >= 1 && R('col').l1['SIJ-01'] > 0 && R('col').secBeam && R('col').secCol && R('col').planCol && R('col').ovCol && R('col').abs,
    'c) sija su kolonomis: 1 žingsnis, įspėjimas dingsta; sąmatoje SIJ-01 ir KOL-01; pjūvyje ir plane – sija ir kolonos', R('col').label + ` · SIJ-01 ${R('col').l1['SIJ-01']} m, KOL-01 ${R('col').l1['KOL-01']} vnt., ${R('col').t0} → ${R('col').t1} €`);
  chk(['bear', 'beam', 'col'].every((k) => R(k).other === 0), 'pasiūlymai neprideda kitų konstrukcijų radinių (sąramos, poslinkis)', ['bear', 'beam', 'col'].map((k) => k + ' ' + R(k).other).join(', '));

  // 4. PDF normų lapas ir PP paketas (10 skyrius)
  const pdfs = await pg.evaluate(async (CASE) => {
    const p = eval(CASE), b64 = async (blob) => { const ab = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < ab.length; i += 8192) s += String.fromCharCode.apply(null, ab.subarray(i, i + 8192)); return btoa(s); };
    N._pdfFast = true;
    const o = {};
    try { o.norms = await b64(await N.exportPDF(p, null, { kind: 'full', planai: false, samata: false, normos: true, galerija: false, apdaila: false, fasadai: false, pjuviai: false, mazgai: false, isklotines: false, inzinerija: false })); } catch (e) { o.norms = 'ERR ' + e.message; }
    try { o.pp = await b64(await N.exportPDF(p, null, { kind: 'pp', frames: 0, renderW: 600 })); } catch (e) { o.pp = 'ERR ' + e.message; }
    N._pdfFast = false;
    return o;
  }, CASE);
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't34-'));
  const txtOf = (k) => { if (/^ERR/.test(pdfs[k])) return pdfs[k]; fs.writeFileSync(path.join(TMP, k + '.pdf'), Buffer.from(pdfs[k], 'base64')); return execFileSync('pdftotext', ['-layout', path.join(TMP, k + '.pdf'), '-'], { encoding: 'utf8' }); };
  const tN = txtOf('norms').replace(/\s+/g, ' '), tP = txtOf('pp').replace(/\s+/g, ' ');
  chk(/Tarpatramis 9,6 m > 7,2 m/.test(tN), 'PDF normų lape – „Tarpatramis 9,6 m > 7,2 m …“', (tN.match(/Tarpatramis[^.]{0,110}/) || [tN.slice(0, 80)])[0]);
  chk(/Tarpatramis 9,6 m > 7,2 m/.test(tP), 'PP pakete (10 skyrius, konstrukcijos) – radinys', (tP.match(/Tarpatramis[^.]{0,110}/) || [tP.slice(0, 80)])[0]);

  // 5. 29 šablonai. K3 (tyčinis pokytis, docs/golden-changes.md „K3“): bazinių šablonų atramos (laikančios vidinės sienos, sijos,
  //    kolonos) – iš anksto apskaičiuotos ir saugomos N.TPL_BASE_FIX. Tikrinama: su pataisomis įspėjimų 0; kiekviena šablono atrama
  //    pagrįsta (be pataisų tas šablonas įspėja „Tarpatramis > …“ ar „siena be atramos“); pasiūlymų logika – ant šablonų be pataisų.
  const T = await pg.evaluate(() => N.TEMPLATES.map((tp) => {
    const fx = (N.TPL_BASE_FIX || {})[tp.id] || null, f0 = N.TPL_BASE_FIX;
    const pf = N.normalize(tp.build()); pf._rev = 1;
    const warnFix = N.Struct.check(pf).filter((f) => f.code === 'str-span' || f.code === 'str-offset').length;
    const structFix = !!(Object.values(pf.wallProps || {}).some((x) => x && x.bearing) || (pf.supports || []).length);
    N.TPL_BASE_FIX = Object.assign({}, f0); delete N.TPL_BASE_FIX[tp.id];
    let p;
    try { p = N.normalize(tp.build()); } finally { N.TPL_BASE_FIX = f0; }
    p._rev = 1;
    const need = N.Struct.check(p).filter((f) => f.code === 'str-span' || f.code === 'str-offset').length;
    const F = N.Struct.check(p).filter((f) => f.code === 'str-span');
    const rows = F.map((f) => {
      const P = N.Span.proposals(p, f);
      let cleared = null;
      if (P[0]) { const c = N.clone(p); c._rev = 5; N.Core.Structure.applyOps(c, P[0].ops); cleared = !N.Struct.check(c).some((g) => g.code === 'str-span' && g.level === f.level && g.bay.kind === f.bay.kind && g.bay.rect.x0 < f.bay.rect.x1 && g.bay.rect.x1 > f.bay.rect.x0 && g.bay.rect.y0 < f.bay.rect.y1 && g.bay.rect.y1 > f.bay.rect.y0); }
      return { lv: N.levelName(f.level), kind: f.bay.kind, val: f.val, lim: f.lim, props: P.map((x) => x.k + ': ' + x.label), cleared };
    });
    return { id: tp.id, struct: !!(Object.values(p.wallProps || {}).some((x) => x && x.bearing) || (p.supports || []).length), structFix, fixHas: !!(fx && (fx.bear || fx.sup)), warnFix, need, rows };
  }));
  const warnT = T.filter((x) => x.rows.length);
  chk(T.length === 29 && T.every((x) => !x.struct), `29 šablonų geometrija be pataisų – be laikančių vidinių sienų ir sijų; be pataisų įspėja ${warnT.length}: ${warnT.map((x) => x.id).join(', ')}`);
  chk(T.every((x) => !x.warnFix), `K3: su pataisomis (N.TPL_BASE_FIX) įspėjimų „Tarpatramis“ / „siena be atramos“ – 0`, T.filter((x) => x.warnFix).map((x) => x.id + ' ' + x.warnFix).join(', '));
  const unj = T.filter((x) => x.structFix && !(x.fixHas && x.need > 0));
  chk(!unj.length, `K3: atramos pagrįstos – ${T.filter((x) => x.structFix).length} šablonų su laikančiomis sienomis / sijomis, visi be jų įspėja`, unj.map((x) => x.id).join(', '));
  const allRows = warnT.flatMap((x) => x.rows), withP = allRows.filter((r) => r.props.length), clr = allRows.filter((r) => r.cleared);
  chk(withP.length >= allRows.length * 0.8 && clr.length === withP.length, `šablonų laukai: ${allRows.length}, su pasiūlymu ${withP.length}, pirmas pasiūlymas pašalina įspėjimą ${clr.length}/${withP.length}`);

  // 6. generatorius: 0 įspėjimų „Tarpatramis > …“
  const GV = [];
  for (const pr of PROGS) {
    const r = await pg.evaluate((pr) => {
      const t0 = performance.now(), vs = N.Gen.variants(pr), ms = Math.round(performance.now() - t0);
      return vs.map((v) => { const p = v.p; p._rev = (p._rev || 0) + 1; const F = N.Norms.check(p); return { key: v.key, ms, span: F.filter((f) => f.code === 'str-span').map((f) => f.title), other: F.filter((f) => f.str && f.code !== 'str-span').map((f) => f.code), gen: (p.gen.struct || []).join(','), err: v.errors.length, bear: Object.values(p.wallProps || {}).filter((x) => x && x.bearing === true).length, beams: (p.supports || []).filter((x) => x.kind === 'beam').length, cols: (p.supports || []).filter((x) => x.kind === 'column').length }; });
    }, pr);
    GV.push(...r.map((x) => Object.assign({ prog: PROGS.indexOf(pr) + 1 }, x)));
  }
  const spanW = GV.filter((v) => v.span.length);
  chk(GV.length === PROGS.length * 3 && !spanW.length, `generatorius: ${GV.length} variantų, įspėjimų „Tarpatramis > …“ – ${spanW.reduce((s, v) => s + v.span.length, 0)}; su laikančia siena ${GV.filter((v) => v.bear).length}, su sija ${GV.filter((v) => v.beams).length}`, spanW.map((v) => v.prog + ' ' + v.key + ': ' + v.span[0]).join('; '));
  chk(GV.every((v) => !v.err), 'generatoriaus variantai be normų klaidų', GV.filter((v) => v.err).map((v) => v.prog + ' ' + v.key).join(', '));

  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(REP, 't34-tarpatramis.json'), JSON.stringify({ case: c1, ui, sec, proposals: res, templates: T, generator: GV }, null, 1));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `T34 TARPATRAMIS: OK ${out.length}/${out.length}` : `T34 TARPATRAMIS: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
