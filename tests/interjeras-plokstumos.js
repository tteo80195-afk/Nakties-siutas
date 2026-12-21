/* 3D plokštumų patikra (be mirgėjimo ėjimo režime): kilimai, paveikslai, veidrodžiai, užuolaidos, laiptai neturi sutapti
   su grindimis / siena / kitais daiktais (priešingu atveju z-fighting – paviršius „šokinėja“ judant kamerai).
   Ieškoma lygiagrečių plokštumų, kurių atstumas < 1,5 mm, ta pačia kryptimi, kurių projekcijos persidengia ≥ 1 cm.
   Paleidimas: node tests/interjeras-plokstumos.js [šablonas ...] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const tids = process.argv.slice(2).length ? process.argv.slice(2) : ['jaukus-80', 'su-garazu-120'];
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 });
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1200);
  const fails = [];
  // mūsų kategorijos: plokščios / ant sienos kabančios / ant grindų gulinčios dalys
  const MINE = /item:(rug|rug-runner|yoga-mat|ik-rug[\w-]*|art|art-wide|art-set|mirror[\w-]*|hall-mirror|curtain[\w-]*|ik-curtain[\w-]*|ik-art[\w-]*|ik-mirror[\w-]*|stairs[\w-]*)\b/;
  for (const tid of tids) {
    await pg.evaluate(({ tid }) => { N.App.newFromTemplate(tid); N.furnishHouse(N.App.p, { userItems: 'replace', decor: true }); N.App.commit(); }, { tid });
    await pg.waitForTimeout(5000);
    try { await pg.getByText('Suskleisti').first().click(); } catch (e) {}
    const nRug = await pg.evaluate(() => N.App.p.items.filter((i) => /rug/.test(i.cat)).length);
    const res = await pg.evaluate(() => {
          const T = N.App.v3.scene.constructor && window.THREE; // may be undefined
          const V = N.App.v3, root = V.root; root.updateMatrixWorld(true);
          const tris = []; // {ax,d,s,a0,a1,b0,b1,mid,tag}
          const pa = new Float32Array(9);
          let mid = 0;
          const tagOf = (o, inst) => { let u = o; let t = ''; while (u) { const ud = u.userData || {}; if (ud.part) { t = ud.part + (ud.pick ? ':' + ud.pick.kind : '') + (ud.stage ? '/' + ud.stage : ''); break; } u = u.parent; } return t || 'obj'; };
          const v = [0,0,0,0,0,0,0,0,0];
          function proc(o, mat, id, tag, itemId) {
            const g = o.geometry; if (!g || !g.attributes.position) return;
            const P = g.attributes.position, I = g.index, e = mat.elements;
            const nT = I ? I.count / 3 : P.count / 3;
            for (let t = 0; t < nT; t++) {
              for (let k = 0; k < 3; k++) { const vi = I ? I.getX(t * 3 + k) : t * 3 + k; const x = P.getX(vi), y = P.getY(vi), z = P.getZ(vi);
                v[k*3] = e[0]*x + e[4]*y + e[8]*z + e[12]; v[k*3+1] = e[1]*x + e[5]*y + e[9]*z + e[13]; v[k*3+2] = e[2]*x + e[6]*y + e[10]*z + e[14]; }
              const ux = v[3]-v[0], uy = v[4]-v[1], uz = v[5]-v[2], wx = v[6]-v[0], wy = v[7]-v[1], wz = v[8]-v[2];
              let nx = uy*wz - uz*wy, ny = uz*wx - ux*wz, nz = ux*wy - uy*wx; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) continue; nx /= L; ny /= L; nz /= L;
              const area = L / 2; if (area < 1e-4) continue;
              let ax = -1, s = 1; if (Math.abs(nx) > 0.9995) { ax = 0; s = Math.sign(nx); } else if (Math.abs(ny) > 0.9995) { ax = 1; s = Math.sign(ny); } else if (Math.abs(nz) > 0.9995) { ax = 2; s = Math.sign(nz); } else continue;
              const o1 = ax === 0 ? 1 : 0, o2 = ax === 2 ? 1 : 2;
              const d = (v[ax] + v[3 + ax] + v[6 + ax]) / 3;
              tris.push({ ax, s, d, a0: Math.min(v[o1], v[3+o1], v[6+o1]), a1: Math.max(v[o1], v[3+o1], v[6+o1]), b0: Math.min(v[o2], v[3+o2], v[6+o2]), b1: Math.max(v[o2], v[3+o2], v[6+o2]), id, tag, itemId, area });
            }
          }
          root.traverse((o) => {
            if (!o.visible) return; let u = o, hid = false; while (u) { if (u.visible === false) { hid = true; break; } u = u.parent; } if (hid) return;
            if (!(o.isMesh)) return; if (o.material && o.material.transparent && o.material.opacity < 0.9) return;
            const tag = tagOf(o); const ud = {}; let q = o; while (q) { if (q.userData && q.userData.pick && q.userData.pick.id) { ud.id = q.userData.pick.id; break; } q = q.parent; }
            o.updateMatrixWorld(true);
            if (o.isInstancedMesh) { const m4 = new o.matrix.constructor(); const ids = o.userData.instIds || []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); proc(o, m4, ++mid, tag, ids[i]); } }
            else proc(o, o.matrixWorld, ++mid, tag, ud.id);
          });
          // bucket by axis & plane
          const B = new Map();
          for (const t of tris) { const k = t.ax + '|' + Math.round(t.d / 0.002); let a = B.get(k); if (!a) B.set(k, (a = [])); a.push(t); }
          const items = {}; for (const it of N.App.p.items) items[it.id] = it.cat;
          const pairs = {};
          for (const [k, arr] of B) {
            const [ax, kd] = k.split('|').map(Number); const cand = arr.concat(B.get(ax + '|' + (kd + 1)) || []);
            if (cand.length < 2) continue;
            const ownN = arr.length;
            for (let i = 0; i < ownN; i++) { const A = arr[i]; for (let j = 0; j < cand.length; j++) { const C = cand[j]; if (C === A || C.id === A.id || C.s !== A.s || Math.abs(C.d - A.d) > 0.0015) continue; if (j < ownN && j < i) continue;
              const ox = Math.min(A.a1, C.a1) - Math.max(A.a0, C.a0), oy = Math.min(A.b1, C.b1) - Math.max(A.b0, C.b0); if (ox < 0.01 || oy < 0.01) continue;
              if (Math.abs(C.d - A.d) < 1e-6 && A.id === C.id) continue;
              const na = A.itemId ? 'item:' + items[A.itemId] : A.tag, nc = C.itemId ? 'item:' + items[C.itemId] : C.tag; if (ax === 1 && A.s < 0 && C.s < 0) continue; const intra = A.itemId && A.itemId === C.itemId; const key = (intra ? 'INTRA ' : '') + (ax === 1 ? 'H' : 'V') + (A.s > 0 ? '+' : '-') + ' ' + [na, nc].sort().join(' ~ ');
              const e = pairs[key] || (pairs[key] = { n: 0, area: 0, ex: null }); e.n++; e.area += ox * oy; if (!e.ids) e.ids = []; if (e.ids.length < 4) e.ids.push([A.itemId, C.itemId]); if (!e.ex) e.ex = [ax, +A.d.toFixed(4), +C.d.toFixed(4), +A.a0.toFixed(2), +A.b0.toFixed(2)]; } }
          }
          return pairs;
        });

    const bad = Object.entries(res).filter(([k]) => !/^INTRA/.test(k) && MINE.test(k));
    console.log(tid + ': kilimų ' + nRug + ', sutampančių plokštumų porų (visų) ' + Object.keys(res).length + ', mūsų – ' + bad.length);
    for (const [k, v] of bad) { console.log('   ' + k + ' n=' + v.n + ' plotas=' + v.area.toFixed(2)); fails.push(tid + ': ' + k); }
  }
  console.log(errs.length ? errs.slice(0, 5).join('\n') : 'konsolės klaidų nėra');
  if (errs.length) fails.push('klaidos konsolėje');
  await b.close(); srv.close();
  if (fails.length) { console.log('FAIL: ' + fails.length); process.exit(1); }
  console.log('OK: plokštumos (be sutapimų)');
})();
