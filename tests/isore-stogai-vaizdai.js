// X / Išorė: stogų kokybė visiems šablonams – be skylių ir be persidengimų.
//  1. Geometrija (RoofGeo.model): kiekvienas šablonas × kiekviena tinkama forma – stogo šlaitai dengia visą sienų kontūrą (skylių nėra);
//     (stogų sankirtos – priestatas ir pagrindinis stogas – yra apvalkalas max(z): slėnis susidaro pats, tikrinama tik 3D spinduliu).
//  2. 3D (spindulys iš viršaus): kiekvienas šablonas (numatytas stogas + viena kita forma) – pirmas paviršius visuose taškuose yra stogas, ne vidus ar žemė.
//  3. Ekrano nuotraukos: node tests/isore-stogai-vaizdai.js --png  → docs/reports/isore-stogai-<šablonas>.png (be --png failai neperrašomi).
// Naudojimas: node tests/isore-stogai-vaizdai.js [--png] [--only=šablonas,...]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app'), OUT = path.join(__dirname, '..', 'docs', 'reports');
const PNG = process.argv.includes('--png');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: PNG ? { width: 1700, height: 1000 } : { width: 1100, height: 760 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.Isore.roofs, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());

  console.log('1. Geometrija: skylės ir persidengimai (šablonai × formos)');
  const G = await pg.evaluate((ONLY) => {
    const pip = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const wrsOf = (R) => [...new Set((R.faces || []).map((f) => f.wr && f.wr.join(',')))].filter(Boolean).map((s) => s.split(',').map(Number));
        const check = (p) => {
      const m = N.RoofGeo.model(p), r = { n: 0, holes: 0, ex: '' };
      for (const R of m.roofs) {
        if (!R.faces || !R.faces.length) continue;
        const wrs = wrsOf(R); if (!wrs.length) continue;
        const x0 = Math.min(...wrs.map((w) => w[0])), y0 = Math.min(...wrs.map((w) => w[1])), x1 = Math.max(...wrs.map((w) => w[2])), y1 = Math.max(...wrs.map((w) => w[3]));
        for (let x = x0 + 5.37; x < x1; x += 10) for (let y = y0 + 5.91; y < y1; y += 10) {
          if (!wrs.some((w) => x > w[0] && x < w[2] && y > w[1] && y < w[3])) continue;
          r.n++;
          if (!R.faces.some((f) => f.P2 && pip(x, y, f.P2))) { r.holes++; if (!r.ex) r.ex = `skylė ${R.id} (${Math.round(x)}; ${Math.round(y)})`; }
        }
      }
      return r;
    };
    const out = [];
    for (const t of N.TEMPLATES) {
      if (ONLY.length && !ONLY.includes(t.id)) continue;
      N.App.newFromTemplate(t.id);
      out.push(Object.assign({ label: t.id + ' [šablono stogas]' }, check(N.App.p)));
      for (const f of N.Isore.roofs.forms()) {
        N.App.newFromTemplate(t.id);
        let res; try { res = N.Isore.roofs.applyForm(N.App.p, f.id); } catch (e) { out.push({ label: t.id + ' ' + f.id, err: e.message }); continue; }
        if (res && res.ok === false) continue;
        out.push(Object.assign({ label: t.id + ' ' + f.id }, check(N.App.p)));
      }
    }
    return out;
  }, ONLY);
  const nTpl = ONLY.length || (await pg.evaluate(() => N.TEMPLATES.length));
  chk(G.length >= nTpl * 2 && (ONLY.length || (await pg.evaluate(() => N.TEMPLATES.length)) >= 29), `patikrinta ${G.length} stogų variantų`);
  const GB = G.filter((r) => r.err || r.holes > 0);
  console.log(`  patikrinta ${G.length} variantų, ${G.reduce((s, r) => s + (r.n || 0), 0)} taškų`);
  chk(GB.length === 0, 'skylių nėra: ' + GB.slice(0, 5).map((r) => r.label + ' – ' + (r.err || r.ex + ' ' + r.holes + '/' + r.n)).join('; '));

  console.log('2. 3D: spindulys iš viršaus' + (PNG ? ' + ekrano nuotraukos' : ''));
  const ids = await pg.evaluate((ONLY) => N.TEMPLATES.map((t) => t.id).filter((i) => !ONLY.length || ONLY.includes(i)), ONLY);
  let n3 = 0; const holes3 = [];
  for (let ti = 0; ti < ids.length; ti++) {
    const id = ids[ti];
    const r = await pg.evaluate(async ([id, alt]) => {
      N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 400));
      const ray = () => {
        const T = window.THREE, v = N.App.v3, rc = new T.Raycaster(), m = N.RoofGeo.model(N.App.p), bad = []; let n = 0;
        const objs = v.root.children.filter((o) => o.visible);
        const wins = ((N.App.p.roof || {}).windows || []).concat((N.App.p.roofs || []).reduce((a, q) => a.concat(q.windows || []), [])).map((q) => { const mm = /(\d+)x(\d+)/.exec(q.preset || ''); return { x: q.x, y: q.y, r: (mm ? Math.max(+mm[1], +mm[2]) : 160) / 2 + 40 }; });
        const pip = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
        for (const R of m.roofs) {
          if (!R.pitched || !R.faces) continue;
          const wrs = [...new Set(R.faces.map((f) => f.wr && f.wr.join(',')))].filter(Boolean).map((s) => s.split(',').map(Number));
          for (const w of wrs) for (let x = w[0] + 17; x < w[2]; x += 61) for (let y = w[1] + 19; y < w[3]; y += 59) {
            let z = -1e9; for (const f of R.faces) if (f.P2 && pip(x, y, f.P2)) z = Math.max(z, f.pl.a * x + f.pl.b * y + f.pl.c);
            if (z < -1e8) continue;
            // stoglangių ir kukulių angos – tyčinės skylės (pro stiklą matosi vidus)
            if (wins.some((q) => Math.abs(x - q.x) < q.r && Math.abs(y - q.y) < q.r)) continue;
            rc.set(new T.Vector3(x / 100, 60, y / 100), new T.Vector3(0, -1, 0));
            const hit = rc.intersectObjects(objs, true).find((h) => h.object.visible && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5));
            n++;
            if (!hit || hit.point.y * 100 < z - 25) bad.push(`${R.id} (${Math.round(x)}; ${Math.round(y)}) stogas ${Math.round(z)} cm, pirmas paviršius ${hit ? Math.round(hit.point.y * 100) : 'nieko'}`);
          }
        }
        return { n, bad };
      };
      const res = [];
      const rebuild = async () => { N.App.p._rev = (N.App.p._rev || 0) + 1; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 500)); };
      await rebuild(); res.push(Object.assign({ f: 'šablono' }, ray()));
      const forms = N.Isore.roofs.forms().filter((f) => f.kind === 'pitched');
      const f = forms[(alt) % forms.length];
      N.App.newFromTemplate(id); const ap = N.Isore.roofs.applyForm(N.App.p, f.id);
      if (!ap || ap.ok !== false) { await rebuild(); res.push(Object.assign({ f: f.id }, ray())); }
      return res;
    }, [id, ti]);
    for (const q of r) { n3 += q.n; if (q.bad.length) holes3.push(`${id} ${q.f}: ${q.bad.length}/${q.n} (${q.bad[0]})`); }
    if (PNG) {
      await pg.evaluate(async (id) => {
        N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 600));
        N.App.p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 800));
        if (N.App.v3.fitView) N.App.v3.fitView();
        const rs = N.App.p.rooms.filter((r) => !N.isOutdoor(r) && r.level >= 0 && r.pts), xs = [].concat(...rs.map((r) => r.pts.map((q) => q[0]))), ys = [].concat(...rs.map((r) => r.pts.map((q) => q[1])));
        const bx = [Math.min(...xs), Math.max(...xs)], by = [Math.min(...ys), Math.max(...ys)];
        const o = N.App.v3.orbit; o.theta = 0.62; o.phi = 0.95; o.radius = Math.max(bx[1] - bx[0], by[1] - by[0]) / 100 * 1.9 + 8;
        o.target.set((bx[0] + bx[1]) / 200, 1.6, (by[0] + by[1]) / 200); N.App.v3._applyOrbit();
        await new Promise((r) => setTimeout(r, 2500));
        for (let i = 0; i < 60; i++) { if (!/Ruošiamas|kraunasi/.test(document.body.innerText)) break; await new Promise((r) => setTimeout(r, 500)); }
        await new Promise((r) => setTimeout(r, 1500));
        document.querySelectorAll('#v3c > *:not(canvas), .v3bar').forEach((e) => { e.style.display = 'none'; });
      }, id);
      await pg.evaluate(() => { const c = document.getElementById('cv'); if (c) c.style.visibility = 'hidden'; });
      fs.mkdirSync(OUT, { recursive: true });
      const fp = path.join(OUT, `isore-stogai-${id}.png`);
      await pg.locator('#v3c').screenshot({ path: fp });
      // sumažinam (ekrano nuotraukos saugomos repozitorijoje): 60 %, 160 spalvų; be PIL lieka originalas
      require('child_process').spawnSync('python3', ['-c', "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nim=im.resize((im.width*6//10,im.height*6//10),Image.LANCZOS).quantize(160,dither=Image.NONE)\nim.save(sys.argv[1],optimize=True)", fp]);
    }
  }
  console.log(`  ${ids.length} šablonų, ${n3} spindulių`);
  chk(holes3.length === 0, '3D stogas be skylių: ' + holes3.slice(0, 4).join('; '));
  chk(errs.length === 0, 'puslapio klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(bad ? `\nISORE-STOGAI-VAIZDAI: ${bad} KLAIDŲ (${ok} ✓)` : `\nISORE-STOGAI-VAIZDAI: OK (${ok} ✓)`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
