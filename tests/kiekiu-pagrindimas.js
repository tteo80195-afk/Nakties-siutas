/* GRK-13 Kiekių pagrindimas (agentas B2): sąmatos eilutė → formulė + paryškinti elementai plane ir 3D; PDF ir XLSX lapas „Pagrindimas“.
   Tikrinama: 1) paspaudus eilutę rodoma formulė, plane – oranžinis sluoksnis, 3D – {kind: 'many'}; 2) sienų eilutė paryškina sienas;
   3) 29 šablonai: kiekviena eilutė turi formulę, ≥ 90 % eilučių – su elementais arba fiksuotu kiekiu, nuorodos į elementus galioja;
   4) PDF tekste – antraštė ir formulės; XLSX – lapas „Pagrindimas“ su visomis eilutėmis. Ekrano nuotrauka – docs/reports/kiekiu-pagrindimas.png.
   Paleidimas: node tests/kiekiu-pagrindimas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const REP = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => window.N && N.App && N.QBasis, null, { timeout: 30000 });
  await pg.evaluate(async () => { const A = N.App; A.newFromTemplate('su-garazu-120'); await new Promise((r) => setTimeout(r, 500)); A.setStep('cost'); A.normsOpen = false; A.openStage = 'interior'; A.renderPanel(); });
  await pg.waitForTimeout(400);
  // 1. grindų eilutė
  const sel = await pg.evaluate(() => { const b = [...document.querySelectorAll('#pb [data-qb]')].find((x) => /Grindų pagrindas/.test(x.textContent)); b.setAttribute('data-t', '1'); return b.textContent; });
  await pg.click('#pb [data-t="1"]'); await pg.waitForTimeout(500);
  const r1 = await pg.evaluate(() => ({ det: (document.querySelector('#pb .qbd') || {}).textContent || '', hi: document.querySelectorAll('#svg .qbhi polygon').length, v3: N.App.v3 && N.App.v3.sel ? [N.App.v3.sel.kind, (N.App.v3.sel.list || []).length] : null, rooms: N.App.p.rooms.filter((r) => r.level === N.App.level && !N.isOutdoor(r)).length }));
  chk(/grindų plotas \d/.test(r1.det) && /plane ir 3D paryškinta/.test(r1.det), `„${sel}“: formulė rodoma`, r1.det.slice(0, 160));
  chk(r1.hi >= 3 && r1.hi <= r1.rooms + 2, 'plane paryškintos patalpos (oranžinis sluoksnis)', r1.hi + ' iš ' + r1.rooms);
  chk(r1.v3 && r1.v3[0] === 'many' && r1.v3[1] >= 3, '3D – kelių elementų paryškinimas', r1.v3);
  await pg.screenshot({ path: path.join(REP, 'kiekiu-pagrindimas.png') });
  // 2. sienų eilutė (etapas „Sienos ir perdangos“)
  await pg.evaluate(() => { const A = N.App; A.qbOpen = null; N.QBasis.highlight(A, null); A.openStage = 'shell'; A.renderPanel(); });
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#pb [data-qb]')].find((x) => /blokeliai|betonas|karkasas/i.test(x.textContent)); b.setAttribute('data-t', '2'); });
  await pg.click('#pb [data-t="2"]'); await pg.waitForTimeout(500);
  const r2 = await pg.evaluate(() => ({ det: (document.querySelector('#pb .qbd') || {}).textContent || '', lines: document.querySelectorAll('#svg .qbhi line').length, v3: N.App.v3 && N.App.v3.sel ? (N.App.v3.sel.list || []).filter((x) => x.kind === 'wall').length : 0 }));
  chk(/išorinių sienų ilgis .* × aukštis .* − išorinės angos/.test(r2.det) && r2.lines >= 4 && r2.v3 >= 4, 'išorinių sienų eilutė: formulė „ilgis × aukštis − angos“, sienos paryškintos plane ir 3D', { lines: r2.lines, v3: r2.v3, f: r2.det.slice(0, 140) });
  // uždarymas nuima paryškinimą
  await pg.click('#pb .qbd [data-qb=""]'); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => !document.querySelector('#svg .qbhi') && !document.querySelector('#pb .qbd')), '„Užverti“ nuima paryškinimą');
  // 3. 29 šablonai
  const T = await pg.evaluate(() => {
    let lines = 0, noF = 0, withEl = 0, fixed = 0, badRef = 0, expl = 0; const miss = {};
    N.TEMPLATES.forEach((t) => {
      const p = N.normalize(t.build());
      N.estimate(p).lines.forEach((l) => {
        lines++;
        const b = N.QBasis.basis(p, l);
        if (!b || !b.f) noF++;
        if (l.b && l.b.el && l.b.el.length) { withEl++; const R = N.QBasis.resolve(p, l.b.el); if (!N.QBasis.count(R)) badRef++; }
        else if (l.b && l.b.f) expl++; // formulė be plano elementų (pvz., inžinerijos trasos)
        else if (/kompl|vnt/.test(l.unit) && l.qty <= 1) fixed++;
        else miss[l.id] = (miss[l.id] || 0) + 1;
      });
    });
    return { lines, noF, withEl, fixed, badRef, expl, miss };
  });
  chk(T.noF === 0 && (T.withEl + T.fixed + T.expl) / T.lines >= 0.98 && T.withEl / T.lines >= 0.75 && T.badRef === 0, `29 šablonai: ${T.lines} eilučių – formulė visoms: su plano elementais ${T.withEl}, iš inžinerijos planų ${T.expl}, fiksuoti kiekiai ${T.fixed}; nuorodos galioja`, { badRef: T.badRef, kiti: T.miss });
  // 4. PDF ir XLSX
  const ex = await pg.evaluate(async () => {
    const p = N.App.p, blob = await N.QBasis.pdfBlob(p), ab = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < ab.length; i += 8192) s += String.fromCharCode.apply(null, ab.subarray(i, i + 8192));
    const xl = new TextDecoder().decode(N.XLSX.build(p));
    const m = xl.match(/<sheet name="Pagrindimas" sheetId="(\d+)"/);
    return { pdf: btoa(s), n: N.estimate(p).lines.length, sheet: !!m, rows: m ? (xl.split('<worksheet').find((w, i) => i === +m[1]) || '').split('<row ').length - 1 : 0 };
  });
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'qb-'));
  fs.writeFileSync(path.join(TMP, 'qb.pdf'), Buffer.from(ex.pdf, 'base64'));
  const txt = execFileSync('pdftotext', ['-layout', path.join(TMP, 'qb.pdf'), '-'], { encoding: 'utf8' });
  chk(/Kiekių pagrindimas/.test(txt) && /grindų plotas/.test(txt) && /išorinių sienų ilgis/.test(txt), 'PDF „Kiekių pagrindimas“: antraštė ir formulės', (txt.match(/\f/g) || []).length + 1 + ' psl.');
  chk(ex.sheet && ex.rows >= ex.n + 1, 'XLSX lapas „Pagrindimas“ su visomis sąmatos eilutėmis', { rows: ex.rows, lines: ex.n });
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `KIEKIŲ PAGRINDIMAS: OK ${out.length}/${out.length}` : `KIEKIŲ PAGRINDIMAS: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
