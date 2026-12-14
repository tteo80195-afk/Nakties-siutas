/* GRK-09: sklypo planas leidimui iš kadastro (NTR) plano PDF ar nuotraukos.
   Planai – 3 SINTETINIAI (tests/objs/ntr, sugeneruoti tests/ntr-planai.js): tikrų NTR planų repozitorijoje nėra.
   Kiekvienam planui tikrais pelės ir klaviatūros veiksmais: „Išorė ir aplinka“ → „Sklypas iš kadastro plano“ → failas →
   spustelėti sklypo viduje (riba atsekama) → mastelis 2 kampais + kraštinės ilgis iš plano → tikrinama:
     – atsektų kampų nuokrypis nuo plane nurodytų LKS-94 koordinačių ≤ 10 cm (tik poslinkis, be pasukimo ir mastelio derinimo);
     – įvedus LKS-94 koordinates riba imama iš jų (kraštinių ilgiai = koordinačių, ±0,5 cm), rodomas atsektos ribos nuokrypis;
     – atstumai iki KIEKVIENOS ribos rodomi plane (.sdist = kraštinių skaičius) ir sutampa su normų taisykle „boundary“;
     – lapas „Sklypo planas M 1:500“ PDF ir DXF: mastelis, spaudas, rodikliai, atstumai, įvažiavimas, šiaurės rodyklė.
   1-am planui – pilnas E2E su veiksmų skaičiumi (naujoko kelias nuo PDF iki lapo, tikslas ≤ 5 min).
   Paleidimas: node tests/sklypas-ntr.js → docs/reports/sklypas-ntr.md, sklypas-ntr-*.png */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const REP = path.join(ROOT, 'docs', 'reports');
const DIR = path.join(__dirname, 'objs', 'ntr');
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', pdf: 'application/pdf', ttf: 'font/ttf', woff2: 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(ROOT, 'app', decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const TR = JSON.parse(fs.readFileSync(path.join(DIR, 'ntr-tiesa.json'), 'utf8'));

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|favicon|404/.test(m.text())) errs.push('ERR ' + m.text().slice(0, 200)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.waitForTimeout(1500);
  const results = [];
  let e2e = null;
  for (const T of TR) {
    const full = T.id === 'ntr-1';
    let actions = 0; const log = [];
    const act = (w) => { actions++; log.push(w); };
    await pg.evaluate(() => { const tp = N.TEMPLATES.find((x) => x.id === 'seimos-100'); const p = N.normalize(tp.build()); N.App.setProject(p, true); N.App.showStart(false); });
    await pg.waitForTimeout(500);
    const t0 = Date.now();
    await pg.click('#steps li[data-step="ext"]'); act('Žingsnis „Išorė ir aplinka“'); await pg.waitForTimeout(400);
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-ntr="1"]')]); act('„Sklypas iš kadastro plano“');
    await fc.setFiles(path.join(DIR, T.file)); act('Pasirinkti failą ' + T.file);
    await pg.waitForFunction(() => N.App.plan.bg && N.App.plan.tool === 'ntrpick', null, { timeout: 20000 });
    await pg.waitForTimeout(300);
    const scr = (mm) => pg.evaluate((mm) => { const P = N.App.plan, bg = P.bg, r = P.svg.getBoundingClientRect(); const k = bg.w / 210; const wx = bg.x + mm[0] * k * bg.cmPerPx, wy = bg.y + mm[1] * k * bg.cmPerPx; return [r.left + P.view.x + wx * P.view.s, r.top + P.view.y + wy * P.view.s]; }, mm);
    // spustelėti sklypo viduje (atokiau nuo ploto užrašo)
    const cx = T.mm.cx + 0.35 * (T.mm.pts[1][0] - T.mm.cx), cy = T.mm.cy + 0.35 * (T.mm.pts[1][1] - T.mm.cy);
    let q = await scr([cx, cy]);
    await pg.mouse.click(q[0], q[1]); act('Spustelėti sklypo viduje');
    await pg.waitForFunction(() => N.App.ntr && (N.App.ntr.px || N.App.ntr.err), null, { timeout: 20000 });
    const tr = await pg.evaluate(() => ({ n: N.App.ntr.px ? N.App.ntr.px.length : 0, ms: N.App.ntr.ms, err: N.App.ntr.err, tool: N.App.plan.tool }));
    if (full) await pg.screenshot({ path: path.join(REP, 'sklypas-ntr-atsekta.png') });
    // mastelis: 1 ir 2 kampai (spustelima kelis px šalia – prisitraukia prie atsektų kampų), ilgis iš plano lentelės
    const a = await scr(T.mm.pts[0]), c = await scr(T.mm.pts[1]);
    await pg.mouse.click(a[0] + 3, a[1] - 2); act('Mastelis: 1 kampas'); await pg.waitForTimeout(150);
    const snap = await pg.evaluate(() => (N.App.plan.calibSnap || {}).k || 'ne');
    await pg.mouse.click(c[0] - 2, c[1] + 3); act('Mastelis: 2 kampas'); await pg.waitForTimeout(300);
    await pg.fill('#d-len', T.lens[0].toFixed(2).replace('.', ',')); act('Įvesti ilgį ' + T.lens[0].toFixed(2).replace('.', ',') + ' m');
    await pg.keyboard.press('Enter'); act('Enter'); await pg.waitForTimeout(700);
    // tikslumas: atsekti + mastelis 2 taškais vs tiesa (tik poslinkis)
    const acc = await pg.evaluate((T) => {
      const p = N.App.p, poly = N.sitePolygon(p);
      const X0 = T.lks.reduce((s, q) => s + q.X, 0) / T.lks.length, Y0 = T.lks.reduce((s, q) => s + q.Y, 0) / T.lks.length;
      const co = T.lks.map((q) => [(q.Y - Y0) * 100, -(q.X - X0) * 100]);
      const m = N.NTR.matchPolys(poly, co);
      const D = N.siteEdgeDims(p);
      const bnd = N.Norms.check(p).filter((x) => x.code === 'boundary');
      return { step: N.App.ntr.step, n: poly.length, area: N.siteArea(p), max: m ? m.max : null, rms: m ? m.rms : null, dev: m ? m.dev : null,
        edges: D.map((e) => ({ d: e.d, need: e.need, ok: e.ok })), sdist: N.App.plan.svg.querySelectorAll('.sdist').length,
        boundaryRule: bnd.length ? bnd[0].severity : null, src: p.site.ntrSrc, north: p.site.north };
    }, T);
    let drv = null;
    if (full) {
      // įvažiavimas: nuo gatvės ribos iki namo (įrankis, 2 taškai, Enter)
      const geo = await pg.evaluate(() => { const p = N.App.p, S = N.Norms.siteReg(p), poly = N.sitePolygon(p), e = S.edges.find((x) => x.street) || S.edges[0], A = poly[e.i], B = poly[(e.i + 1) % poly.length]; const r = N.Terrain.houseRect(p); return { A, B, hc: [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], r }; });
      const m = [(geo.A[0] + geo.B[0]) / 2, (geo.A[1] + geo.B[1]) / 2];
      const dir = [geo.hc[0] - m[0], geo.hc[1] - m[1]], L = Math.hypot(...dir);
      const p1 = [m[0] - (dir[0] / L) * 60, m[1] - (dir[1] / L) * 60];
      // iki namo sienos: taškas ties namo stačiakampio kraštu
      const tHouse = (() => { const r = geo.r; let t = 1; for (let k = 0; k <= 200; k++) { const tt = k / 200, x = m[0] + dir[0] * tt, y = m[1] + dir[1] * tt; if (x >= r.x0 - 30 && x <= r.x1 + 30 && y >= r.y0 - 30 && y <= r.y1 + 30) { t = tt; break; } } return t; })();
      const p2 = [m[0] + dir[0] * tHouse, m[1] + dir[1] * tHouse];
      await pg.click('#dock [data-tool="road"]'); act('Įrankis „Įvažiavimas“');
      const pw = (w) => pg.evaluate((w) => { const P = N.App.plan, r = P.svg.getBoundingClientRect(); return [r.left + P.view.x + w[0] * P.view.s, r.top + P.view.y + w[1] * P.view.s]; }, w);
      for (const w of [p1, p2]) { const sp = await pw(w); await pg.mouse.click(sp[0], sp[1]); act('Įvažiavimo taškas'); await pg.waitForTimeout(150); }
      await pg.keyboard.press('Enter'); act('Baigti įvažiavimą (Enter)'); await pg.waitForTimeout(500);
      drv = await pg.evaluate(() => N.SitePlanSheet.entrances(N.App.p).map((e) => ({ edge: e.i, w: Math.round(e.w) })));
      // grįžti į vedlį: Esc (nužymima nubrėžta zona, skydelyje vėl vedlys su lapo mygtukais)
      await pg.keyboard.press('Escape'); act('Esc – atgal į vedlį'); await pg.waitForTimeout(300);
      if (!(await pg.$('[data-ntrpdf="1"]'))) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); }
    }
    // lapas PDF
    await pg.waitForSelector('[data-ntrpdf="1"]', { timeout: 5000 });
    if (full) await pg.screenshot({ path: path.join(REP, 'sklypas-ntr-plane.png') });
    await pg.click('[data-ntrpdf="1"]'); act('„Lapas M 1:500 (PDF)“');
    await pg.waitForFunction(() => N.SitePlanSheet.lastFile && N.SitePlanSheet.lastFile.kind === 'pdf', null, { timeout: 30000 });
    const ms = Date.now() - t0;
    const pdfInfo = await pg.evaluate(() => Object.assign({}, N.SitePlanSheet.last, { file: N.SitePlanSheet.lastFile }));
    await pg.evaluate(() => { N.SitePlanSheet.lastFile = null; });
    await pg.click('[data-ntrdxf="1"]'); if (full) act('„DXF“');
    await pg.waitForFunction(() => N.SitePlanSheet.lastFile && N.SitePlanSheet.lastFile.kind === 'dxf', null, { timeout: 10000 });
    const dxf = await pg.evaluate(() => { const R = N.SitePlanSheet.dxf(N.App.p); const s = R.text; const lay = (s.match(/\r\nLAYER\r\n[\s\S]*?ENDTAB/) || [''])[0]; return { size: s.length, S: R.info.S, layers: ['SKLYPAS', 'IVAZIAVIMAS', 'MATMENYS', 'LAPAS', 'PASTATAS'].filter((l) => lay.includes('\r\n' + l + '\r\n')), title: s.includes('Sklypo planas M 1:' + R.info.S), north: /\r\n\s*1\r\nŠ\r\n/.test(s), dims: (s.match(/\r\nMATMENYS\r\n/g) || []).length, ent: s.includes('Įvažiavimas') }; });
    // LKS-94 koordinatės turi pirmumą
    const lksTxt = T.lks.map((x) => `${x.n}  ${x.X.toFixed(2)}  ${x.Y.toFixed(2)}`).join('\n');
    await pg.fill('#ntr-lks', lksTxt);
    await pg.click('[data-ntrlks="1"]'); await pg.waitForTimeout(500);
    const lks = await pg.evaluate((T) => {
      const p = N.App.p, poly = N.sitePolygon(p), W = N.App.ntr;
      const lens = poly.map((v, i) => N.G.dist(v, poly[(i + 1) % poly.length]) / 100);
      const errLen = Math.max(...T.lens.map((L, i) => Math.min(...lens.map((x) => Math.abs(x - L))))) * 100;
      const panelTxt = document.querySelector('#pb') ? document.querySelector('#pb').innerText : '';
      return { src: p.site.ntrSrc, n: poly.length, lksPts: (p.site.lks && p.site.lks.pts || []).length, errLenCm: errLen, devMax: W.dev ? W.dev.max : null, scaled: W.dev ? W.dev.scaled : null, panel: /Riba paimta iš LKS-94 koordinačių/.test(panelTxt) };
    }, T);
    if (full) {
      // lapo vaizdas: PDF 1 psl. → PNG (pdf.js)
      await pg.evaluate(() => N.App.ntrApply(true));
      const png = await pg.evaluate(async () => {
        const R = await N.SitePlanSheet.pdf(N.App.p);
        await N.App.loadScript('vendor/pdf.min.js', () => window.pdfjsLib);
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
        const doc = await window.pdfjsLib.getDocument({ data: new Uint8Array(await R.blob.arrayBuffer()) }).promise;
        const page = await doc.getPage(1), vp = page.getViewport({ scale: 1.6 });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        const txt = (await page.getTextContent()).items.map((i) => i.str).join(' ');
        return { url: c.toDataURL('image/png'), txt, pages: doc.numPages };
      });
      fs.writeFileSync(path.join(REP, 'sklypas-ntr-lapas.png'), Buffer.from(png.url.split(',')[1], 'base64'));
      pdfInfo.text = { pages: png.pages, stamp: /Sklypo planas/.test(png.txt) && /Mastelis/.test(png.txt) && /SP-1/.test(png.txt), cover: /Užstatymo tankis|užstatymo tankis/i.test(png.txt), intens: /intensyvumas/i.test(png.txt), dist: /Atstumai iki sklypo ribų/.test(png.txt), ent: /Įvažiavimas/.test(png.txt), lks: /LKS-94/.test(png.txt) };
      e2e = { actions, log, ms };
    }
    results.push({ T, tr, snap, acc, pdfInfo, dxf, lks, drv, actions, ms });
  }
  await b.close(); srv.close();

  // ---- vertinimas ----
  const checks = [];
  const ck = (name, ok, val) => checks.push({ name, ok: !!ok, val });
  results.forEach((r) => {
    const T = r.T, id = T.id;
    ck(`${id}: riba atsekta (${T.lks.length} kampai)`, r.tr.n === T.lks.length && !r.tr.err, `${r.tr.n} kampai, ${r.tr.ms} ms`);
    ck(`${id}: kampų nuokrypis nuo LKS-94 ≤ 10 cm`, r.acc.max != null && r.acc.max <= 10, r.acc.max != null ? `didž. ${r.acc.max.toFixed(1)} cm, vid. ${r.acc.rms.toFixed(1)} cm` : 'nesutapatinta');
    ck(`${id}: plotas`, Math.abs(r.acc.area - T.area) / T.area < 0.005, `${r.acc.area.toFixed(1)} m² (tiesa ${T.area.toFixed(1)} m²)`);
    ck(`${id}: atstumai iki kiekvienos ribos plane`, r.acc.sdist === T.lks.length && r.acc.edges.length === T.lks.length, `${r.acc.sdist} linijos plane, ${r.acc.edges.length} kraštinės`);
    const bad = r.acc.edges.some((e) => !e.ok);
    ck(`${id}: sutampa su normų taisykle „boundary“`, bad === (r.acc.boundaryRule === 'klaida'), `${bad ? 'yra arčiau nei ' + r.acc.edges[0].need.toFixed(1) + ' m' : 'visi ≥ ' + r.acc.edges[0].need.toFixed(1) + ' m'}; taisyklė: ${r.acc.boundaryRule || 'be pastabų'}`);
    ck(`${id}: LKS-94 pirmumas (ribos iš koordinačių)`, r.lks.src === 'lks' && r.lks.errLenCm <= 0.5 && r.lks.lksPts === T.lks.length && r.lks.panel, `kraštinių ilgių paklaida ${r.lks.errLenCm.toFixed(2)} cm; skydelyje atsektos ribos nuokrypis ${r.lks.devMax != null ? r.lks.devMax.toFixed(1) + ' cm' : '—'}`);
    ck(`${id}: lapas PDF M 1:500`, r.pdfInfo.S === 500 && r.pdfInfo.file && r.pdfInfo.file.size > 20000 && r.pdfInfo.edges.length === T.lks.length && r.pdfInfo.rows.length >= 4, `1:${r.pdfInfo.S}, ${Math.round(r.pdfInfo.file.size / 1024)} KB, ${r.pdfInfo.rows.length} rodikliai, ${r.pdfInfo.edges.length} atstumai`);
    ck(`${id}: lapas DXF`, r.dxf.S === 500 && r.dxf.title && r.dxf.layers.includes('SKLYPAS') && r.dxf.layers.includes('LAPAS') && r.dxf.north, `${Math.round(r.dxf.size / 1024)} KB, sluoksniai ${r.dxf.layers.join(', ')}, šiaurės rodyklė ${r.dxf.north ? 'yra' : 'nėra'}`);
  });
  const r1 = results[0];
  ck('ntr-1: įvažiavimas lape', r1.drv && r1.drv.length >= 1 && r1.pdfInfo.entrances.length >= 1 && r1.dxf.ent && r1.dxf.layers.includes('IVAZIAVIMAS'), r1.drv ? r1.drv.map((e) => `${(e.w / 100).toFixed(1)} m pločio, ${e.edge + 1}–${e.edge + 2} ribos pusėje`).join('; ') : '—');
  ck('ntr-1: PDF tekstas – spaudas, rodikliai, atstumai, įvažiavimas, LKS', r1.pdfInfo.text && Object.values(r1.pdfInfo.text).every((v) => v === true || typeof v === 'number'), JSON.stringify(r1.pdfInfo.text));
  // naujoko laikas: KLM (Card, Moran, Newell) – kiekvienam veiksmui M 1,35 s + P 1,1 s + K/B 0,2 s; failo pasirinkimas +8 s, ilgio radimas plane +10 s, įvedimas 5 simb. × 0,28 s
  const klm = e2e ? e2e.actions * (1.35 + 1.1 + 0.2) + 8 + 10 + 5 * 0.28 : null;
  ck('E2E: naujokas nuo PDF iki lapo ≤ 5 min', e2e && klm <= 300, e2e ? `${e2e.actions} veiksmai, automatiškai ${(e2e.ms / 1000).toFixed(1)} s, KLM įvertis naujokui ~${Math.round(klm)} s` : '—');
  ck('Klaidų konsolėje nėra', errs.length === 0, errs.slice(0, 3).join(' | ') || '0');

  const fail = checks.filter((c) => !c.ok).length;
  const L = ['# GRK-09: sklypo planas leidimui iš kadastro plano', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/sklypas-ntr.js\``, '',
    '**Planai sintetiniai.** Tikrų NTR kadastro planų repozitorijoje nėra (asmens duomenys), todėl `tests/ntr-planai.js` sugeneravo 3 planus pagal tipinį išrašo plano išdėstymą: riba su numeruotais ribos taškais (apskritimai), kraštinių ilgiai, gretimų sklypų ribos ir sąlyginiai kadastro numeriai, gatvė, ploto užrašas, specialiųjų sąlygų zonos punktyras sklype, koordinačių lentelė LKS-94, šiaurės rodyklė, mastelio liniuotė. Tiesa – `tests/objs/ntr/ntr-tiesa.json`. Su tikrais planais (kitokie šriftai, spalvos, užrašai prie pat ribos) rezultatą dar reikia patikrinti.', '',
    '| Planas | Failas | Kampai | Atsekimas | Nuokrypis nuo LKS-94 (didž. / vid.) | Plotas (tiesa) | Atstumai iki ribų, m (reikia) |', '|---|---|---|---|---|---|---|'];
  results.forEach((r) => L.push(`| ${r.T.id} | ${r.T.file} – ${{ pdf: 'vektorinis PDF, M 1:500', photo: 'telefono nuotrauka, M 1:500', scan: 'skenuotas, M 1:1000' }[r.T.kind]} | ${r.tr.n} / ${r.T.lks.length} | ${r.tr.ms} ms, prisitraukė: ${r.snap} | ${r.acc.max != null ? r.acc.max.toFixed(1) + ' / ' + r.acc.rms.toFixed(1) + ' cm' : '—'} | ${r.acc.area.toFixed(1)} m² (${r.T.area.toFixed(1)}) | ${r.acc.edges.map((e) => (e.ok ? '' : '**') + e.d.toFixed(2) + (e.ok ? '' : '**')).join(' · ')} (≥ ${r.acc.edges[0].need.toFixed(1)}) |`));
  L.push('', 'Nuokrypis matuojamas po atsekimo ir mastelio 2 taškais (1–2 kampai, ilgis iš plano lentelės): sutapdinamas tik poslinkis (be pasukimo ir be mastelio derinimo), todėl jis apima ir atsekimo, ir mastelio paklaidą. Įvedus LKS-94 koordinates jos turi pirmumą: riba imama iš jų, fonas pritaikomas prie jų, o skydelyje rodomas atsektos ribos nuokrypis.', '');
  if (e2e) {
    L.push('## Naujoko kelias (ntr-1.pdf)', '', `**${e2e.actions} veiksmai**, automatinis vykdymas ${(e2e.ms / 1000).toFixed(1)} s. KLM įvertis naujokui (kiekvienam veiksmui 1,35 s apsisprendimas + 1,1 s pelė + 0,2 s spustelėjimas; failo pasirinkimas +8 s; kraštinės ilgio radimas plano lentelėje +10 s; 5 simbolių įvedimas) – **~${Math.round(klm)} s** (tikslas ≤ 300 s). Su tikru naujoku nematuota – tam reikia žmogaus testuotojo.`, '');
    e2e.log.forEach((w, i) => L.push(`${i + 1}. ${w}`));
    L.push('');
  }
  L.push('## Patikros', '', '| Patikra | Rezultatas | Reikšmė |', '|---|---|---|');
  checks.forEach((c) => L.push(`| ${c.name} | ${c.ok ? 'taip' : '**NE**'} | ${String(c.val).replace(/\|/g, '/')} |`));
  L.push('', 'Kaip veikia atsekimas: užliejimas nuo spustelėto taško iki tamsių ar raudonų linijų (vietinis popieriaus šviesumas – nuotraukų apšvietimui) → išorinis kontūras → Douglas–Peucker → trumpos kraštinės (ribos taško apskritimas) ir beveik kolinearios kraštinės sujungiamos → kiekvienai kraštinei tiesė mažiausiųjų kvadratų metodu, perkelta į linijos vidurį (tamsumo svorio centras) → kampai – gretimų tiesių sankirtos. Mastelio taškai prisitraukia prie atsektų kampų.',
    'Ribojimai: ribos taškai, esantys arčiau nei ~2 mm plane (1 m M 1:500), sujungiami; taškai ant tiesios ribos (be lūžio) neatsekami – jie atsiranda tik įvedus LKS-94 koordinates; pasuktos nuotraukos šiaurė nenustatoma (tik su koordinatėmis).', '',
    'Ekrano nuotraukos: `sklypas-ntr-atsekta.png` (riba atsekta ant fono), `sklypas-ntr-plane.png` (atstumai iki kiekvienos ribos ir įvažiavimas), `sklypas-ntr-lapas.png` (lapas „Sklypo planas M 1:500“, PDF 1 psl.).', '',
    fail ? `**NEPAVYKO: ${fail}**` : '**Rezultatas: visos patikros tenkinamos.**');
  fs.writeFileSync(path.join(REP, 'sklypas-ntr.md'), L.join('\n') + '\n');
  checks.forEach((c) => console.log((c.ok ? 'OK  ' : 'NE  ') + c.name + ' – ' + c.val));
  console.log(fail ? `GRK-09: NEPAVYKO ${fail}` : `GRK-09: OK (${checks.length} patikros)`);
  process.exit(fail ? 1 : 0);
})();
