const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = '/home/user/namas/app';
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message + '\n' + e.stack));
  // Fasadų ir pjūvių brėžiniai (drawings.js) prieš 3D modelį (parts3d) – du nepriklausomi geometrijos keliai.
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(2500);
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const rows = [];
  for (const id of ids) {
    const r = await pg.evaluate(async (id) => {
      N.App.newFromTemplate(id); await new Promise((r) => setTimeout(r, 1800));
      const p = N.App.p, v = N.App.v3, T = THREE;
      v.root.updateMatrixWorld(true);
      const PARTS = new Set(['wall', 'facade', 'roof', 'exproof', 'plinth', 'opening']);
      const bb = new T.Box3(), tmp = new T.Box3();
      let roofTop = -Infinity;
      v.root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        let u = null; for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) { u = q.userData; break; }
        if (!u || !PARTS.has(u.part)) return;
        if (!o.visible) return;
        tmp.setFromObject(o); bb.union(tmp);
        if (u.part === 'roof' || u.part === 'exproof') roofTop = Math.max(roofTop, tmp.max.y);
      });
      const out = {};
      for (const s of ['S', 'E', 'N', 'W']) {
        const pr = N.Drawings.primsFor(p, 'elev', s, 100);
        let h0 = Infinity, h1 = -Infinity, z1 = -Infinity, z0 = Infinity;
        for (const e of pr.a) {
          if (e.t !== 'pl' || e.L !== 'FASADAI' || e.st === 'gr' || e.st === 'hid' || e.pat === 'earth') continue;
          for (const q of e.pts) { h0 = Math.min(h0, q[0]); h1 = Math.max(h1, q[0]); z1 = Math.max(z1, q[1]); z0 = Math.min(z0, q[1]); }
        }
        out[s] = { w: h1 - h0, z0, z1 };
      }
      return { id, w3x: (bb.max.x - bb.min.x) * 100, w3z: (bb.max.z - bb.min.z) * 100, top3: bb.max.y * 100, roof3: roofTop * 100, el: out };
    }, id);
    rows.push(r);
  }
  // elevacijos y ašis gali būti apversta: aukščiausias taškas = max(|z0|,|z1|) pagal ženklą
  let bad = 0, maxDw = 0, maxDh = 0;
  const lines = [];
  for (const r of rows) {
    const top = Math.max(...Object.values(r.el).map((e) => Math.max(e.z1, -e.z0)));
    const wSN = Math.max(r.el.S.w, r.el.N.w), wEW = Math.max(r.el.E.w, r.el.W.w);
    const dw1 = Math.abs(wSN - r.w3x), dw2 = Math.abs(wEW - r.w3z), dh = Math.abs(top - r.top3);
    maxDw = Math.max(maxDw, dw1, dw2); maxDh = Math.max(maxDh, dh);
    const ok = dw1 <= 2 && dw2 <= 2 && dh <= 2;
    if (!ok) bad++;
    lines.push(`${r.id.padEnd(22)} plotis P–Š ${wSN.toFixed(1)} / 3D ${r.w3x.toFixed(1)}  R–V ${wEW.toFixed(1)} / 3D ${r.w3z.toFixed(1)}  aukštis ${top.toFixed(1)} / 3D ${r.top3.toFixed(1)}  ${ok ? 'OK' : 'NESUTAMPA'}`);
  }
  console.log(lines.join('\n'));
  console.log(`PJŪVIAI-3D: ${rows.length - bad}/${rows.length} sutampa ±2 cm · didžiausias skirtumas plotis ${maxDw.toFixed(1)} cm, aukštis ${maxDh.toFixed(1)} cm`);
  console.log('ERR', errs.filter((e) => !/deprecated|GPU stall/.test(e)).join('\n') || '-');
  await b.close(); srv.close();
})();
