#!/usr/bin/env node
/* E5: 3D šablonų miniatiūros. Playwright atidaro kiekvieną šabloną (29 esami + N.TEMPLATES_PLUS), palaukia 3D vaizdo
   (vaizdas iš lauko, numatytoji kamera, be pjūvio) ir įrašo app/img/sablonai/<id>.jpg (320 × 200, JPEG ≤ ~20 kB).
   Sąrašas su dydžiais (kortelės žino, kurios miniatiūros yra; ?v= – naršyklės talpyklai) – app/js/p-sablonai-thumbs.js (N.TPL_THUMBS).
   Paleidimas: node tools/sablonu-miniatiuros.js [--only id1,id2] [--missing] [--changed] [--seed]   (ilgai: ~3 s šablonui) */
const fs = require('fs'), path = require('path');
const L = require('./sablonai-lib');
const OUT = path.join(L.ROOT, 'app', 'img', 'sablonai');
const IDX = path.join(L.ROOT, 'app', 'js', 'p-sablonai-thumbs.js');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
// Papildomų šablonų aprašų maiša (be meta): --changed perkuria tik tas miniatiūras, kurių aprašas pasikeitė (ar naujas)
const vm = require('vm'), crypto = require('crypto');
function descHashes() {
  const ctx = { window: {} }; ctx.window.N = ctx.N = {};
  ['p-sablonai-inf.js', 'p-sablonai-gen.js'].forEach((f) => { const fp = path.join(L.ROOT, 'app', 'js', f); if (fs.existsSync(fp)) vm.runInNewContext(fs.readFileSync(fp, 'utf8'), ctx); });
  const h = {};
  [].concat(ctx.N.TPL_INF || [], ctx.N.TPL_GEN || []).forEach((d) => { const x = Object.assign({}, d); delete x.meta; h[d.id] = crypto.createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 10); });
  return h;
}
function oldHashes() {
  const ctx = { window: {} }; ctx.window.N = ctx.N = {};
  try { vm.runInNewContext(fs.readFileSync(IDX, 'utf8'), ctx); } catch (e) { /* pirmas kartas */ }
  return ctx.N.TPL_THUMBS_H || {};
}
function writeIdx(map, hashes) {
  fs.writeFileSync(IDX, `/* E5: iš anksto sugeneruotos 3D šablonų miniatiūros app/img/sablonai/<id>.jpg (id → dydis baitais).\n   TPL_THUMBS_H – papildomų šablonų aprašų maiša (tools/sablonu-miniatiuros.js --changed).\n   Sugeneruota tools/sablonu-miniatiuros.js – ranka nekeisti. */\nwindow.N = window.N || {};\nN.TPL_THUMBS = ${JSON.stringify(map)};\nN.TPL_THUMBS_H = ${JSON.stringify(hashes)};\n`);
}
const H = descHashes();
if (process.argv.includes('--seed')) { // tik įrašo dabartinių aprašų maišas (miniatiūros laikomos atitinkančiomis)
  const ctx = { window: {} }; ctx.window.N = ctx.N = {}; vm.runInNewContext(fs.readFileSync(IDX, 'utf8'), ctx);
  writeIdx(ctx.N.TPL_THUMBS || {}, Object.fromEntries(Object.keys(H).filter((id) => (ctx.N.TPL_THUMBS || {})[id]).map((id) => [id, H[id]])));
  console.log('maišos įrašytos: ' + Object.keys(H).length);
  process.exit(0);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { b, pg, srv, errs } = await L.openApp();
  await pg.setViewportSize({ width: 1280, height: 800 });
  let ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id).concat(N.TEMPLATES_PLUS.map((t) => t.id)));
  const only = arg('--only');
  if (only) ids = ids.filter((id) => only.split(',').includes(id));
  const OH = oldHashes();
  if (process.argv.includes('--changed')) ids = ids.filter((id) => !fs.existsSync(path.join(OUT, id + '.jpg')) || (H[id] && OH[id] !== H[id]));
  else if (process.argv.includes('--missing')) ids = ids.filter((id) => !fs.existsSync(path.join(OUT, id + '.jpg')));
  console.log('šablonų: ' + ids.length);
  const t0 = Date.now();
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    try {
      await pg.evaluate((id) => { N.App.newFromTemplate(id, { furn: 'keep' }); }, id);
      await pg.waitForFunction(() => { const v = N.App.v3; return v && !(N.v3Preparing && N.v3Preparing(v)); }, null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(600);
      const b64 = await pg.evaluate(async () => {
        const v = N.App.v3;
        if (!v) return null;
        if (v.mode !== 'orbit' && v.setMode) v.setMode('orbit');
        // kamera – į pastatą (ne visą sklypą): pietryčių kampas, ~35° iš viršaus
        const p = N.App.p, pts = [];
        p.rooms.filter((r) => !N.isOutdoor(r)).forEach((r) => r.pts.forEach((q) => pts.push(q)));
        if (pts.length && v.orbit && v._applyOrbit) {
          const x0 = Math.min(...pts.map((q) => q[0])), x1 = Math.max(...pts.map((q) => q[0])), y0 = Math.min(...pts.map((q) => q[1])), y1 = Math.max(...pts.map((q) => q[1]));
          const top = Math.max(0, ...p.levels.map((l) => l.idx)), H = (N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) / 100 + 2;
          const o = v.orbit, fov = (v.cam.fov * Math.PI) / 180;
          o.target.set((x0 + x1) / 200, H / 3, (y0 + y1) / 200);
          o.theta = 0.7; o.phi = 0.98;
          o.radius = (Math.hypot((x1 - x0) / 100, (y1 - y0) / 100, H) / 2 / Math.sin(fov / 2)) * 0.95;
          v._applyOrbit();
        }
        const cut = v.cutaway;
        if (cut) { v.cutaway = false; v._updateVisibility && v._updateVisibility(); }
        const png = v.snapshot(640, 400);
        if (cut) { v.cutaway = true; v._updateVisibility && v._updateVisibility(); }
        const img = new Image();
        await new Promise((r) => { img.onload = r; img.src = png; });
        const c = document.createElement('canvas');
        c.width = 320; c.height = 200;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, 320, 200);
        let q = 0.72, url = c.toDataURL('image/jpeg', q);
        while (url.length * 0.75 > 20000 && q > 0.35) { q -= 0.07; url = c.toDataURL('image/jpeg', q); }
        return url.split(',')[1];
      });
      if (b64) fs.writeFileSync(path.join(OUT, id + '.jpg'), Buffer.from(b64, 'base64'));
      else console.log('  ✗ ' + id + ': nėra 3D');
    } catch (e) { console.log('  ✗ ' + id + ': ' + e.message.slice(0, 160)); }
    if ((i + 1) % 20 === 0) console.log(`  … ${i + 1}/${ids.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  // sąrašas: visos esamos miniatiūros (id → dydis baitais)
  const all = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id).concat(N.TEMPLATES_PLUS.map((t) => t.id)));
  const map = {};
  all.forEach((id) => { const f = path.join(OUT, id + '.jpg'); if (fs.existsSync(f)) map[id] = fs.statSync(f).size; });
  const hs = {};
  all.forEach((id) => { if (!map[id] || !H[id]) return; hs[id] = ids.includes(id) || OH[id] === undefined || OH[id] === H[id] ? H[id] : OH[id]; });
  writeIdx(map, hs);
  console.log(`MINIATIŪROS: ${Object.keys(map).length}/${all.length}` + (errs.length ? ' · pageerror: ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
})();
