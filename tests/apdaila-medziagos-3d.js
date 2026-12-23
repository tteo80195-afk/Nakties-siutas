// APDAILA (A): 3D medžiagos – numatytoji grindjuostė visuose vidaus kambariuose, profiliuotos grindjuostės, medienos grindjuostės PBR, šviesios lubos šviesesnės už sienas (G3).
// Paleidimas: node tests/apdaila-medziagos-3d.js  (paskutinė eilutė „APDAILA MEDŽIAGOS 3D: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const x = path.extname(p); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }[x] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 300) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 800, height: 520 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload(); await pg.waitForTimeout(1000);
  const scene = (mut) => pg.evaluate((mut) => {
    N.App.newFromTemplate('dviaukstis-180'); const p = N.App.p; new Function('p', 'N', mut || '')(p, N); p._rev = (p._rev || 0) + 1;
    if (!window.V) { const dv = document.createElement('div'); dv.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:520px;z-index:99999'; document.body.appendChild(dv); window.V = new N.View3D(dv, { onPick() {}, onWalk() {}, onExitWalk() {} }); }
    V.setProject(p); V.rebuild(); return true;
  }, mut);
  const trims = async () => { let r; for (let i = 0; i < 30; i++) { await pg.waitForTimeout(1000); r = await pg.evaluate(() => { const o = { n: 0, meshes: 0, minY: 9, maxY: -9, uvMax: 0, tex: 0, nrm: 0 }; V.root.traverse((m) => { const u = m.userData || {}; if (u.part === 'trim' && m.children && u.level === 0) { o.n++; m.children.forEach((c) => { if (!c.isMesh) return; o.meshes++; c.geometry.computeBoundingBox(); const bb = c.geometry.boundingBox; o.minY = Math.min(o.minY, bb.min.y); o.maxY = Math.max(o.maxY, bb.max.y); const uv = c.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) o.uvMax = Math.max(o.uvMax, Math.abs(uv.getX(k)), Math.abs(uv.getY(k))); if (c.material.map) o.tex++; if (c.material.normalMap) o.nrm++; }); } }); o.ok = o.n >= 1; return o; }); if (r.ok) break; } return r; };
  // 1) numatytoji grindjuostė: nenustatyta nė viename kambaryje
  await scene('p.rooms.forEach((r) => { delete r.skirting; delete r.cornice; });');
  const t1 = await trims();
  chk(t1.n >= 1 && t1.meshes >= 1, 'grindjuostė yra visuose vidaus kambariuose net nepasirinkus (numatytoji)', JSON.stringify(t1));
  chk(t1.maxY - t1.minY > 0.06 && t1.maxY - t1.minY < 0.2 && t1.minY > -0.05 && t1.uvMax > 1.5, 'grindjuostė – 6–20 cm aukščio juosta ant grindų (80 mm), UV metrais', JSON.stringify(t1));
  const ln = await pg.evaluate(() => { const L = N.Apdaila.trims.lines(N.App.p), rooms = N.App.p.rooms.filter((r) => !N.isOutdoor(r) && N.Apdaila.trims.of(r, 'skirting')).length; // šlapiose patalpose su plytelėmis grindjuostės nėra
    return { lines: L.length, rooms, id: L[0] && L[0].id, tot: L.reduce((s, l) => s + l.total, 0) }; });
  chk(ln.lines === ln.rooms && ln.id === 'tr-mdf-grindjuoste-d11-balta-15x80x2400-d11' && ln.tot > 0, 'numatytoji grindjuostė skaičiuojama sąmatoje (viena eilutė kambariui, išskyrus šlapias patalpas su plytelėmis)', JSON.stringify(ln));
  // 2) „be“ išjungia
  await scene("p.rooms.forEach((r) => { r.skirting = 'none'; delete r.cornice; });");
  await pg.waitForTimeout(3000);
  const none = await pg.evaluate(() => { let n = 0; V.root.traverse((m) => { if ((m.userData || {}).part === 'trim' && m.children && m.children.length) n++; }); return { n, lines: N.Apdaila.trims.lines(N.App.p).length }; });
  chk(none.n === 0 && none.lines === 0, 'pasirinkus „be“ grindjuostės nėra nei 3D, nei sąmatoje', JSON.stringify(none));
  // 3) mediena: PBR tekstūra su normalėmis
  await scene("const T = N.Apdaila.trims, oak = T.list('skirting').find((x) => /ąžuol|pušis/i.test((x.mat || '') + x.n) && !/balt|MDF|PVC/i.test((x.col || '') + (x.mat || '')) && x.eurM); p.rooms.forEach((r) => { r.skirting = oak.id; delete r.cornice; }); window.__oak = oak.n;");
  const t3 = await trims();
  chk(t3.n >= 1 && t3.tex >= 1 && t3.nrm >= 1, 'medinė grindjuostė: tekstūra + normalių žemėlapis (PBR)', JSON.stringify(t3));
  // 4) lubos šviesesnės už sienas
  const ce = await pg.evaluate(() => {
    const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
    const wall = lum(N.MAT['paint-white'].color); let bad = [], n = 0;
    Object.keys(N.MAT).forEach((id) => { const m = N.MAT[id]; if (m.group === 'ceil' && m.tex === 'plaster' && /^#[0-9a-f]{6}$/i.test(m.color || '') && m.apBright && lum(m.color) > 0.8) { n++; if (lum(m.color) < wall) bad.push(id); } });
    return { wall: +wall.toFixed(3), n, bad: bad.slice(0, 3), gk: N.MAT['ceil-gk-white'].color };
  });
  chk(ce.n >= 3 && ce.bad.length === 0, 'baltos / šviesios lubų medžiagos šviesesnės už numatytuosius sienų dažus (G3)', JSON.stringify(ce));
  chk(errs.length === 0, 'be klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log('APDAILA MEDŽIAGOS 3D: ' + (failN ? 'KLAIDA ' : 'OK ') + okN + '/' + (okN + failN));
  await b.close(); srv.close(); process.exit(failN ? 1 : 0);
})();
