/* LOD / suliejimas iš lauko liečia TIK vidaus baldus: Aplinkos objektai (baseinas, kubilas, vanduo) lieka nesujungti, vanduo – permatomas,
   geometrija tokia pati su kamera lauke ir viduje (gylis nekinta). Paleidimas: node tests/interjeras-baseinas-lod.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(async () => {
    const A = N.App, ids = Object.keys(N.ITEMS).filter((k) => /^sk-(baseinas|kubilas)/.test(k)).slice(0, 3);
    A.newFromTemplate('seimos-100'); const p = A.p;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const r of p.rooms) for (const q of r.pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const its = ids.map((id, i) => ({ id: N.uid('i'), level: 0, cat: id, x: (x0 + x1) / 2 + i * 1000, y: y1 + 800, rot: 0 })); p.items.push(...its); A.commit();
    await new Promise((r) => setTimeout(r, 2500)); const v = A.v3;
    const look = async (x, y, yaw) => { A.setLevel(0); A.setCamType('first', [x, y]); const w = v.walk; w.x = x; w.y = y; w.level = 0; w.path = null; const f = v._floorAt(x, y, 0); w.fy = f.y; w.tfy = f.y; w.yaw = yaw; w.pitch = -0.05; v._applyWalkCam(); for (let i = 0; i < 8; i++) await new Promise((r) => requestAnimationFrame(r)); v._renderMain(); v._renderMain(); };
    const sig = (it) => { const out = []; v.scene.traverse((o) => { if (o.isMesh && o.userData && (o.userData.instIds || []).includes(it.id)) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; out.push({ tr: !!(o.material && o.material.transparent), vc: !!(o.material && o.material.vertexColors), h: +(bb.max.y - bb.min.y).toFixed(2), y0: +bb.min.y.toFixed(2) }); } }); return out; };
    await look((x0 + x1) / 2, y0 - 600, -Math.PI / 2); const outside = its.map(sig);
    await look((x0 + x1) / 2 + 300, y1 + 500, Math.PI / 2); const near = its.map(sig); // arti baseino (LOD atstumu nesujungia)
    return { ids, outside, near };
  });
  let bad = 0; const msg = [];
  R.ids.forEach((id, i) => {
    const o = R.outside[i], n = R.near[i];
    if (!o.length) { bad++; msg.push(id + ': 3D nerastas'); return; }
    if (o.some((m) => m.vc)) { bad++; msg.push(id + ': sujungtas į vieną tinklą (viršūnių spalvos)'); }
    if (id === 'sk-baseinas' && !o.some((m) => m.tr)) { bad++; msg.push(id + ': vanduo nepermatomas'); }
    const hs = (a) => a.map((m) => m.h + '/' + m.y0).sort().join(','); if (hs(o) !== hs(n)) { bad++; msg.push(id + ': geometrija / gylis skiriasi lauke ir arti'); }
  });
  console.log(`${bad ? 'FAIL' : 'OK  '} Aplinkos objektai (${R.ids.join(', ')}) iš lauko: nesujungti, vanduo permatomas, gylis nekinta${msg.length ? '\n     ' + msg.join('\n     ') : ''}`);
  if (errs.length) console.log(errs.join('\n'));
  await b.close(); srv.close();
  const n = bad + errs.length; console.log(n ? 'BASEINAS-LOD: ' + n + ' KLAIDOS' : 'OK: baseino LOD'); process.exit(n ? 1 : 0);
})();
