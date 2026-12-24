// PDF greitis (9 sritis, agentas F): pristatymas klientui ir pilnas paketas 3 šablonams, programiniame WebGL (SwiftShader).
// 3D vaizdai daromi pagal laiko biudžetą (pdf-client.js renderBudget 18 s, export.js galerija 20 s): bandomasis vaizdas parodo
// kadro kainą, pagal ją parenkami kadrai (iki 1), raiška (iki 30 % ploto) ir šešėlių žemėlapis (2048); bandomasis vaizdas naudojamas.
// Naudojimas: node tests/pdf-greitis.js   (serveris listen(0); OUT=katalogas; reikia pdftoppm vaizdams)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const APP = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
const TPL = (process.env.TPL || 'seimos-100,kubas-160,mansarda-130').split(',');
const CPUS = os.cpus().length;

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const rows = [];
  const errs = [];
  for (const tpl of TPL) {
    const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
    pg.on('pageerror', (e) => errs.push(tpl + ' PAGEERR: ' + e.message));
    pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(tpl + ': ' + m.text()); });
    await pg.goto(`http://localhost:${port}/`, { timeout: 90000 });
    await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 });
    await pg.evaluate((t) => document.querySelector(`[data-tpl="${t}"]`).click(), tpl);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !(N.v3Preparing && N.v3Preparing(N.App.v3)), null, { timeout: 180000, polling: 250 });
    for (const kind of ['client', 'full']) {
      const load = os.loadavg()[0];
      const r = await pg.evaluate(async (kind) => {
        const t0 = performance.now();
        const blob = await N.exportPDF(N.App.p, N.App.v3, Object.assign(N.pdfOptions(), { kind }));
        const ms = performance.now() - t0;
        const buf = new Uint8Array(await blob.arrayBuffer());
        let s = ''; for (let i = 0; i < buf.length; i += 65536) s += String.fromCharCode.apply(null, buf.subarray(i, i + 65536));
        return { ms: Math.round(ms), kb: Math.round(blob.size / 1024), pages: (s.match(/\/Type \/Page[^s]/g) || []).length, images: (s.match(/\/Subtype \/Image/g) || []).length, b64: tplSave(kind) ? btoa(s) : null, last: kind === 'client' ? N.exportClientPDF.last : null };
        function tplSave() { return true; }
      }, kind);
      if (r.b64 && tpl === TPL[0]) {
        const f = path.join(os.tmpdir(), `pdfg-${kind}.pdf`);
        fs.writeFileSync(f, Buffer.from(r.b64, 'base64'));
        try {
          if (kind === 'client') execSync(`pdftoppm -png -r 40 -f 1 -l 1 "${f}" "${path.join(OUT, 'pdf-greitis-klientui')}"`);
          else execSync(`pdftoppm -png -r 40 -f 2 -l 2 "${f}" "${path.join(OUT, 'pdf-greitis-pilnas')}"`);
        } catch (e) { console.log('  (pdftoppm nepavyko)'); }
      }
      delete r.b64;
      rows.push(Object.assign({ tpl, kind, load: +load.toFixed(1) }, r));
      console.log(`  ${tpl} ${kind === 'client' ? 'pristatymas' : 'pilnas'}: ${(r.ms / 1000).toFixed(1)} s, ${r.pages} psl., ${r.images} vaizdai, ${r.kb} KB, apkrova ${load.toFixed(1)}/${CPUS}${r.last ? `, 3D ${(r.last.rendersMs / 1000).toFixed(1)} s, kadrai ${r.last.frames}` : ''}`);
    }
    await pg.close();
  }
  // ribos: laisva mašina – pristatymas < 25 s, pilnas < 45 s; perkrauta (apkrova > 2 × branduolių) – proporcingai daugiau
  const busy = (x) => Math.max(1, x.load / (2 * CPUS));
  const cl = rows.filter((x) => x.kind === 'client'), fu = rows.filter((x) => x.kind === 'full');
  chk(cl.every((x) => x.ms < 30000 * busy(x) && x.pages >= 6 && x.images >= 4), `pristatymas klientui: ${cl.map((x) => `${x.tpl} ${(x.ms / 1000).toFixed(1)} s`).join(', ')} (riba 30 s × apkrovos daugiklis; K29 – svetainė baigta, koordinatoriaus sprendimas 2026-12-24)`);
  chk(fu.every((x) => x.ms < 45000 * busy(x) && x.pages >= 15 && x.images >= 4), `pilnas paketas: ${fu.map((x) => `${x.tpl} ${(x.ms / 1000).toFixed(1)} s, ${x.pages} psl.`).join(', ')} (riba 45 s × apkrovos daugiklis)`);
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'pdf-greitis.json'), JSON.stringify(rows, null, 1));
  await b.close();
  srv.close();
  console.log(`PDF GREITIS: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''} (pristatymas ${cl.map((x) => (x.ms / 1000).toFixed(0)).join('/')} s, pilnas ${fu.map((x) => (x.ms / 1000).toFixed(0)).join('/')} s)`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
