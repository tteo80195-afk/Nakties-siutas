/* PDF peržiūra programoje (pdf-preview.js): po „Kurti PDF“ visi puslapiai atvaizduojami dialoge, nieko neatsisiunčiant;
   „Atsisiųsti PDF“ – vienas atsisiuntimas. Kliento šablonas: 2 vizualizacijos, apstatytas planas, fasadai, kaina, QR kodas
   į 3D peržiūrą (kai nuoroda įrašyta) arba vieta su paaiškinimu.
   Paleidimas: node tests/pdf-perziura.js (laisvas prievadas). Ataskaita – docs/reports/pdf-perziura.md ir pdf-perziura.png. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0);
const REP = path.join(__dirname, '..', 'docs', 'reports');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mjs': 'text/javascript' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = [], downloads = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('download', (d) => downloads.push(d.suggestedFilename()));
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('ppNoticeOk', '1'); }); // atsakomybės pranešimas (GRK-07) tikrinamas tests/leidimo-zip.js
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { const tp = N.TEMPLATES.find((x) => x.id === 'seimos-100'); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); });
  await pg.waitForTimeout(1500);
  const R = [];
  const CASES = [
    { id: 'klientas su QR', opts: { kind: 'client', format: 'a4', frames: 2, renderBudget: 6000, viewerUrl: 'https://example.lt/namas/3d' } },
    { id: 'klientas be nuorodos', opts: { kind: 'client', format: 'a4', frames: 2, renderBudget: 6000, viewerUrl: '' } },
    { id: 'PP paketas', opts: { kind: 'pp', frames: 2, renderW: 900 } },
  ];
  for (const c of CASES) {
    const d0 = downloads.length, t0 = Date.now();
    await pg.evaluate((o) => { N.PdfPreview.last = null; N.App.pdf(o); }, c.opts);
    await pg.waitForFunction(() => N.PdfPreview.last && (N.PdfPreview.last.done || N.PdfPreview.last.error), null, { timeout: 240000 });
    const r = await pg.evaluate((kind) => {
      const st = N.PdfPreview.last, cv = [...document.querySelectorAll('#pv-pages canvas.pv-page')];
      // ne tušti: kiekviename puslapyje yra ne baltų taškų
      const blank = cv.filter((c) => { const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data; let n = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] < 200 || d[i + 1] < 200 || d[i + 2] < 200) n++; return n < 20; }).length;
      const last = kind === 'client' ? N.exportClientPDF.last : N.PP.last;
      return { pages: st.pages, rendered: st.rendered, canvases: cv.length, blank, open: document.getElementById('dlg').open, expect: kind === 'client' ? last.pages : last.n, vis: last.vis, qr: last.qr || null, title: (document.querySelector('#dlgf h2') || {}).textContent };
    }, c.opts.kind);
    r.downloadsBefore = downloads.length - d0;
    if (c.id === 'klientas su QR') await pg.screenshot({ path: path.join(REP, 'pdf-perziura.png') });
    // atsisiuntimas tik paspaudus
    const dlP = pg.waitForEvent('download', { timeout: 15000 }).catch(() => null);
    await pg.click('#dlgf button[value="dl"]');
    const dl = await dlP;
    await pg.waitForTimeout(300);
    r.downloaded = !!dl; r.closed = !(await pg.evaluate(() => document.getElementById('dlg').open));
    r.ms = Date.now() - t0;
    const qrOk = c.opts.kind !== 'client' || (c.opts.viewerUrl ? r.qr && r.qr.url === c.opts.viewerUrl : r.qr && r.qr.placeholder);
    r.ok = r.pages > 0 && r.pages === r.expect && r.canvases === r.pages && r.rendered === r.pages && r.blank === 0 && r.open && r.downloadsBefore === 0 && r.downloaded && r.closed && qrOk && (c.opts.kind !== 'client' || r.vis === 2);
    R.push(Object.assign({ id: c.id }, r));
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${c.id}: peržiūroje ${r.canvases}/${r.pages} psl. (PDF ${r.expect}), tuščių ${r.blank}, atsisiuntimų iki paspaudimo ${r.downloadsBefore}, paspaudus ${r.downloaded ? 1 : 0}${c.opts.kind === 'client' ? `, vizualizacijų ${r.vis}, QR ${r.qr && r.qr.url ? r.qr.url : 'vieta su paaiškinimu'}` : ''}, ${(r.ms / 1000).toFixed(1)} s`);
  }
  await b.close(); srv.close();
  const pass = R.filter((x) => x.ok).length, fine = pass === R.length && !errs.length;
  const md = ['# PDF peržiūra programoje', '',
    `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/pdf-perziura.js\` · seimos-100.`, '',
    `**Rezultatas: ${pass}/${R.length}${errs.length ? `, konsolės klaidų ${errs.length}` : ', konsolės klaidų 0'}.**`, '',
    'Paspaudus „Kurti PDF“ (arba meniu „Statybos leidimo paketas (PP)“) dokumentas atidaromas dialoge „PDF peržiūra“: visi puslapiai atvaizduojami pdf.js (vendor/pdf.min.js) be atsisiuntimo; „Atsisiųsti PDF“ atsisiunčia failą, „Uždaryti“ – ne.', '',
    'Kliento šablonas: viršelis, 2 vizualizacijos (lauko ir vidaus), apstatyti aukštų planai su plotais, gatvės ir kiemo fasadai (spalvoti), plotų lentelė, specifikacija ir kaina; 3D peržiūros QR kodas, kai PDF lange įrašyta nuoroda (saugoma `p.viewerUrl`), kitaip – vieta su paaiškinimu. QR koduotojas – pdf-preview.js `N.QR` (ISO/IEC 18004, M lygis, 1–10 versija); patikrintas jsQR dekoderiu (5 tekstai iki 150 baitų, versijos 1–8).', '',
    '| Atvejis | Puslapių PDF | Atvaizduota peržiūroje | Tuščių | Atsisiuntimų iki paspaudimo | Atsisiųsta paspaudus | Vizualizacijų | QR | Laikas |', '|---|---|---|---|---|---|---|---|---|',
    ...R.map((x) => `| ${x.id} | ${x.expect} | ${x.canvases} | ${x.blank} | ${x.downloadsBefore} | ${x.downloaded ? 'taip' : '**ne**'} | ${x.vis ?? '—'} | ${x.qr ? (x.qr.url || 'vieta su paaiškinimu') : '—'} | ${(x.ms / 1000).toFixed(0)} s |${x.ok ? '' : ' **NE**'}`), '',
    '![PDF peržiūra](pdf-perziura.png)', '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'pdf-perziura.md'), md.join('\n') + '\n');
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  console.log(`PDF PERŽIŪRA: ${fine ? 'OK' : 'KLAIDA'} ${pass}/${R.length}`);
  process.exit(fine ? 0 : 1);
})();
