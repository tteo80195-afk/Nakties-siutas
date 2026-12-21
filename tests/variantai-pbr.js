/* VARIANTAI: miniatiūros = ta pati PBR 3D medžiaga (N._matOf: spalva + normalės + šiurkštumas), ne vienspalviai kvadratai; vidutinė miniatiūros spalva ≈ 3D
   medžiagos tekstūros vidurkis ≈ katalogo spalva; klinkerio / plytų fasadų ≥ 10 tikrai skirtingų spalvų (įskaitant rudai pilką); pasirinkus keičiasi fasadas.
   Paleidimas: node tests/variantai-pbr.js   (listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let bad = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) { bad++; console.log('KLAIDA: ' + m + (i == null ? '' : ' ' + JSON.stringify(i).slice(0, 400))); } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180')); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(async () => {
    for (const s of ['js/katgfx/core.js', 'js/katgfx/draw.js', 'js/variantai-vaizdai.js', 'js/variantai-katalogas.js']) await new Promise((r) => { const e = document.createElement('script'); e.src = s; e.onload = r; document.head.appendChild(e); });
    const V = N.Variantai; await V.ikelk(['fasadai', 'grindys', 'sienos', 'lubos']);
    const mean = (c) => { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data; let R = 0, G = 0, B = 0, k = 0, S = 0; for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; k++; } const m = [R / k, G / k, B / k]; for (let i = 0; i < d.length; i += 4) S += Math.abs(d[i] - m[0]); return { m, sd: S / k }; };
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const out = { kat: {}, brick: [], apply: null };
    const lists = {}; let all = [];
    for (const k of ['fasadai', 'grindys', 'sienos', 'lubos']) { lists[k] = V.filter(k, { unikalus: true, taikomas: true }).filter((r) => r.taikymas.objektas === 'medziaga' && N.MAT[r.taikymas.laukai.mat]).slice(0, k === 'fasadai' ? 30 : 6); all = all.concat(lists[k]); }
    const cv = new Map(all.map((r) => { const c = document.createElement('canvas'); c._ok = N.VariantaiVaizdai.matThumb(r, c, 96); return [r, c]; }));
    for (let w = 0; w < 100; w++) { await new Promise((r) => setTimeout(r, 500)); if (all.every((r) => { const im = N._matOf(N.MAT[r.taikymas.laukai.mat]).map; return !im || !im.image || im.image.width >= 32; })) break; }
    await new Promise((r) => setTimeout(r, 1500)); // miniatiūros perpiešiamos fone
    for (const k of Object.keys(lists)) {
      const list = lists[k]; let pbr = 0, flat = 0, far = 0, far3d = 0; const worst = [];
      for (const r of list) {
        const m = N.MAT[r.taikymas.laukai.mat], c = cv.get(r);
        if (!c._ok) continue; pbr++;
        const t = mean(c); if (t.sd < 3 && /^(brick|wood|tile|marble|stone|herring|seam|rooftile|paving|deck|block|slate)/.test(m.tex || '')) { flat++; worst.push(['sd ' + t.sd.toFixed(2), m.id]); }
        const cat = /^#[0-9a-f]{6}$/i.test(m.color) ? dist(t.m, hex(m.color)) : 0; if (cat > 75) { far++; worst.push([m.name || m.id, m.color, t.m.map(Math.round).join(',')]); }
        const mt = N._matOf(m), im = mt.map && mt.map.image; if (im && im.getContext) { const a = mean(im); if (dist(t.m, a.m) > 70) far3d++; }
      }
      out.kat[k] = { n: list.length, pbr, flat, far, far3d, worst: worst.slice(0, 3) };
    }
    // klinkerio / plytų spalvos
    V.all('fasadai').filter((r) => r.taikymas && r.taikymas.objektas === 'medziaga' && (N.MAT[r.taikymas.laukai.mat] || {}).tex === 'brick').forEach((r) => out.brick.push([r.pavadinimas, N.MAT[r.taikymas.laukai.mat].color]));
    // pritaikymas: rudai pilkas klinkeris → fasadas
    const rec = V.all('fasadai').find((r) => r.taikymas && r.taikymas.laukai.mat === 'vk-brick-rudai-pilkas');
    out.apply = { rec: !!rec };
    if (rec) { const b0 = N.App.p.exterior.facade; const ok = N.VariantaiTaikymas ? null : null; await new Promise((r) => { const e = document.createElement('script'); e.src = 'js/variantai-taikymas.js'; e.onload = r; document.head.appendChild(e); }); const res = N.VariantaiTaikymas.taikyk(rec, { app: N.App }); out.apply = { rec: true, res: res.ok, before: b0, after: N.App.p.exterior.facade, color: N.MAT[N.App.p.exterior.facade].color }; }
    return out;
  });
  Object.entries(R.kat).forEach(([k, v]) => { ok(v.pbr >= Math.min(10, v.n), k + ': PBR miniatiūrų ' + v.pbr + ' iš ' + v.n); ok(v.flat === 0, k + ': vienspalvių miniatiūrų ' + v.flat, v.worst); ok(v.far === 0, k + ': miniatiūros spalva nutolusi nuo katalogo (' + v.far + ')', v.worst); ok(v.far3d === 0, k + ': miniatiūra ≠ 3D tekstūros vidurkis (' + v.far3d + ')'); });
  const hexd = (a, b) => { const f = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = f(a), y = f(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const uniq = []; R.brick.forEach(([nm, c]) => { if (!uniq.some((u) => hexd(u[1], c) < 14)) uniq.push([nm, c]); });
  ok(uniq.length >= 10, 'klinkerio / plytų spalvų ≥ 10 skirtingų: ' + uniq.length, uniq.map((u) => u[0]));
  ok(R.brick.some(([nm]) => /rudai pilkas/i.test(nm)), 'yra „rudai pilkas“ klinkeris');
  ok(R.apply.res && /^vk-brick-rudai-pilkas$/.test(R.apply.after) && R.apply.color === '#6f5f56', 'rudai pilko klinkerio pasirinkimas keičia fasadą', R.apply);
  ok(errs.length === 0, 'naršyklės klaidos', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? 'VARIANTAI PBR: ' + bad + ' klaidų' : 'VARIANTAI PBR: OK (' + n + ' patikrų; klinkerio spalvų ' + uniq.length + '; ' + Object.entries(R.kat).map(([k, v]) => k + ' ' + v.pbr + '/' + v.n).join(', ') + ')');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('KLAIDA: ' + e.stack); process.exit(1); });
