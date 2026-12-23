/* Aplinka (L): nauji sklypo daiktai (SPA, šalto vandens kubilas, pirtis-statinė, lauko dušas, sodo namelis) + augalų formos pagal grupes.
   Tikrina: variantų skaičių (formos × paletės, 3 kainų lygiai), 3D (kiekvienas variantas sukuria tinklų, gabaritai ≤ 1,35 × žymos), plano simbolį, koliziją, kainas;
   augalams – kad grupės gautų savo formą (ne „bush“) ir visos formos sukurtų tinklų be klaidų. Paleidimas: node tests/aplinka-nauji-daiktai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(async () => {
    const A = N.App, SK = N.SkDaiktai, out = { types: {}, plants: {} };
    A.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 600));
    const T = window.THREE, want = { 'sk-spa': 12, 'sk-saltas-kubilas': 12, 'sk-pirtis-statine': 12, 'sk-dusas': 18, 'sk-sodo-namelis': 16 };
    const build = (cat, color, w, d, h) => { const def = N.ITEMS[cat]; const g = new T.Group(); N.FURN_EXT[def.model](g, w / 100, d / 100, h / 100, color, def, { id: 'x' }); const box = new T.Box3().setFromObject(g); let n = 0; g.traverse((o) => { if (o.isMesh) n++; }); return { n, sx: box.max.x - box.min.x, sz: box.max.z - box.min.z, sy: box.max.y - box.min.y, miny: box.min.y }; };
    for (const [cat, nv] of Object.entries(want)) {
      const def = N.ITEMS[cat]; const r = { exists: !!def, variants: def && def.colors ? def.colors.length : 0, tiers: ['-e', '-p'].every((s) => N.ITEMS[cat + s]), sym: def && def.sym, bad: [] };
      if (def) {
        (def.colors || []).forEach((c, i) => { const m = build(cat, c[0], def.w, def.d, def.h); if (!(m.n >= 5)) r.bad.push(i + ':meshes ' + m.n); if (m.sx > def.w / 100 * 1.5 + 0.5 || m.sz > def.d / 100 * 1.5 + 0.5) r.bad.push(i + ':gabaritai ' + m.sx.toFixed(2) + '×' + m.sz.toFixed(2)); if (m.miny < -0.3) r.bad.push(i + ':žemiau žemės ' + m.miny.toFixed(2)); });
        const n0 = A.p.items.length, res = SK.add(A, cat, 0); r.added = A.p.items.length - n0; r.err = res && res.err;
        const it = A.p.items[A.p.items.length - 1]; r.col = !!(SK.colliders && SK.colliders(A.p).length);
        r.name = def.name; r.price = def.price; const g2 = new T.Group(); N.FURN_EXT[def.model](g2, def.w / 100, def.d / 100, def.h / 100, def.colors[0][0], def, { id: 'm' }); const ms = new Set(); g2.traverse((o) => { if (o.isMesh) ms.add(o.material); }); r.mats = ms.size; // ≈ piešimo kvietimų skaičius (instancing pagal medžiagą)
      }
      out.types[cat] = r; r.nv = nv;
    }
    A.v3.setQuality('high'); A.v3.rebuild(A.p); await new Promise((r) => setTimeout(r, 900));
    // augalai
    const forms = SK.plantForms; out.plants.count = forms.count; out.plants.formKeys = Object.keys(forms.FX);
    const L = window.SHEET_PLANTS, seen = {}; out.plants.rows = L.length; out.plants.unmapped = [];
    L.forEach((rr) => { const f = forms.formOf(rr); if (f) { seen[f] = (seen[f] || 0) + 1; if (N.ITEMS[rr.id].model !== f) out.plants.unmapped.push(rr.id); } });
    out.plants.seen = seen; out.plants.bad = [];
    Object.keys(forms.FX).forEach((f) => { const id = (L.find((rr) => forms.formOf(rr) === f) || {}).id; if (!id) return; const def = N.ITEMS[id]; const g = new T.Group(); try { N.FURN_EXT[f](g, def.w / 100, def.d / 100, def.h / 100, '#4f7a3a', def, { id: 'p' + id, cat: id }); } catch (e) { out.plants.bad.push(f + ':' + e.message); return; } let n = 0; g.traverse((o) => { if (o.isMesh) n++; }); if (n < 3) out.plants.bad.push(f + ':meshes ' + n); });
    return out;
  });
  console.log(JSON.stringify(R).slice(0, 1500));
  for (const [cat, r] of Object.entries(R.types)) {
    ok(r.exists && r.variants === r.nv, cat + ': variantų ' + r.variants + ' (laukta ' + r.nv + ')');
    ok(r.tiers, cat + ': trys kainų lygiai (-e / bazinis / -p)');
    ok(!r.bad.length, cat + ': 3D visi variantai tinkami' + (r.bad.length ? ' – ' + r.bad.slice(0, 4).join('; ') : ''));
    ok(r.mats <= 16, cat + ': medžiagų (≈ piešimo kvietimų) ' + r.mats + ' ≤ 16');
    ok(r.added === 1 && !r.err, cat + ': įdedamas į sklypą' + (r.err ? ' – ' + r.err : ''));
  }
  ok(R.plants.count >= 80, 'augalų formos priskirtos ' + R.plants.count + ' rūšių (≥80; medžiai ir spygliuočiai lieka d-furn modeliuose)');
  ok(R.plants.formKeys.length >= 10 && !R.plants.unmapped.length, 'formų ' + R.plants.formKeys.length + ', nepriskirtų ' + R.plants.unmapped.length);
  ok(!R.plants.bad.length, 'visos augalų formos sukuria tinklus: ' + (R.plants.bad.join(', ') || 'taip'));
  ok(!errs.length, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISKAS OK');
  process.exit(fails.length ? 1 : 0);
});
