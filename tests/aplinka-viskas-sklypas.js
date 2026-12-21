/* Aplinka (L): „Viskas namuose“ – SKLYPAS (FABLE sąrašas): baseinas, pergola, lauko virtuvė, EV stotelė, kubilas, laužavietė, šiltnamis, žaidimų aikštelė, robotas vejapjovė,
   terasinės lentos (N.MAT out-deck-fb*). 3D (3 lygiai), išdėstymas, kolizija, panelė. Paleidimas: node tests/aplinka-viskas-sklypas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  const C = await pg.evaluate(() => {
    const S = N.SkDaiktai; if (!S) return null;
    return { types: S.TYPES.map((t) => { const d = N.ITEMS[t.cat]; return { cat: t.cat, fable: d && d.fable, cols: d && d.colors && d.colors.length, hasModel: !!N.FURN_EXT[t.cat], inFable: !!S.FABLE[t.fable] }; }), deck: Array.from({ length: 16 }, (_, k) => k + 1).filter((i) => N.MAT['out-deck-fb' + i] && N.MAT['out-deck-fb' + i].tex === 'deck').length };
  });
  ok(C && C.types.length >= 9 && C.types.every((t) => t.fable && t.cols >= 10 && t.hasModel && t.inFable), 'katalogas: 9 sklypo daiktų su FABLE kodais, ≥ 10 variantų ir 3D konstruktoriais');
  ok(C && C.deck >= 12, 'terasinės lentos: ' + (C && C.deck) + ' variantų (6 FABLE + papildomi; N.MAT out-deck-fb*)');

  const P = await pg.evaluate(async () => {
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 400));
    const out = { placed: [], errs: [] };
    for (const t of N.SkDaiktai.TYPES.filter((x) => !x.isNew)) { const r = N.SkDaiktai.add(N.App, t.cat, 1); if (r.ok) out.placed.push(t.cat); else out.errs.push(t.cat + ': ' + r.err); }
    await new Promise((r) => setTimeout(r, 800));
    const p = N.App.p, it = p.items.filter((i) => /^sk-/.test(i.cat));
    let overlap = 0; for (let i = 0; i < it.length; i++) for (let j = i + 1; j < it.length; j++) { const a = N.itemDims(it[i]), b2 = N.itemDims(it[j]); if (Math.hypot(it[i].x - it[j].x, it[i].y - it[j].y) < (Math.max(a.w, a.d) + Math.max(b2.w, b2.d)) / 2 * 0.5) overlap++; }
    const poly = N.sitePolygon(p), outside = it.filter((i) => !N.G.inPoly([i.x, i.y], poly)).length;
    const houses = N.levelPolys(p, 0), inHouse = it.filter((i) => houses.some((h) => N.G.inPoly([i.x, i.y], h))).length;
    let meshes = 0; N.App.v3.root.traverse((o) => { if (o.isMesh && o.userData && o.userData.instIds && o.userData.instIds.some((id) => it.some((x) => x.id === id))) meshes++; });
    const est = N.Core.derive(p).cost.total;
    return Object.assign(out, { n: it.length, overlap, outside, inHouse, meshes, est: isFinite(est), colors: it.map((i) => i.color).filter(Boolean).length });
  });
  ok(P.placed.length === 9, 'seimos-100: visi 9 daiktų išdėstyti laisvoje vietoje' + (P.errs.length ? ' (' + P.errs.join('; ') + ')' : ''));
  ok(P.overlap === 0 && P.outside === 0 && P.inHouse === 0, `išdėstymas: be persidengimo (${P.overlap}), sklype (${P.outside} už ribų), ne namo viduje (${P.inHouse})`);
  ok(P.meshes >= 9 && P.colors === 9 && P.est, `3D: ${P.meshes} tinklų, variantų spalvos ${P.colors}, sąmata skaičiuojama`);

  // 3 kainos lygiai, NAM-* kodai (FABLE), variantai skiriasi forma
  const Tr = await pg.evaluate(async () => { await new Promise((r) => setTimeout(r, 1500)); return N.SkDaiktai.TYPES.map((t) => { const o = N.ITEMS[t.cat], e = N.ITEMS[t.cat + '-e'], pm = N.ITEMS[t.cat + '-p']; const styles = new Set((N.SkDaiktai.VAR[t.cat] || []).map((v) => v[3])); return { cat: t.cat, n: (N.SkDaiktai.VAR[t.cat] || []).length, nam: [e, o, pm].every((x) => x && (/^NAM-/.test(x.price || '') || (t.isNew && x.price && x.mult > 0 && x.fableKainos && x.fableKainos.length === 3))), styles: styles.size, uniq: new Set((N.SkDaiktai.VAR[t.cat] || []).map((v) => v[1])).size }; }); });
  ok(Tr.every((x) => x.n >= 10 && x.uniq === x.n && x.styles >= 2 && x.nam), 'kainų lygiai (-e / optimalus / -p): NAM-* kodai (FABLE tipai) arba kodas × daugiklis (nauji tipai, laukia KAINOS), ≥ 10 unikalių variantų, ≥ 2 formos: ' + Tr.filter((x) => !(x.n >= 10 && x.uniq === x.n && x.styles >= 2 && x.nam)).map((x) => x.cat + JSON.stringify(x)).join(' '));
  // trys detalumo lygiai
  const Q = await pg.evaluate(async () => {
    const v = N.App.v3, res = {};
    for (const lv of ['low', 'med', 'high']) {
      v.setQuality(lv); await new Promise((r) => setTimeout(r, 50));
      const c = { med: [0, 0], high: [0, 0] };
      v.root.traverse((o) => { const t = o.isMesh && o.material && o.material.userData && o.material.userData.glTier; if (t) { c[t][1]++; if (o.layers.test(v.cam.layers)) c[t][0]++; } });
      res[lv] = c;
    }
    return res;
  });
  ok(Q.low.med[0] === 0 && Q.low.high[0] === 0 && Q.high.med[1] > 0 && Q.high.high[1] > 0, 'Žema: tik bazė ' + JSON.stringify(Q.low));
  ok(Q.med.med[0] === Q.med.med[1] && Q.med.high[0] === 0, 'Vidutinė: + „med“ dalys ' + JSON.stringify(Q.med));
  ok(Q.high.med[0] === Q.high.med[1] && Q.high.high[0] === Q.high.high[1], 'Aukšta: visos dalys ' + JSON.stringify(Q.high));

  // kolizija
  const K = await pg.evaluate(() => {
    const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk; v.setMode('walk');
    const put = (x, y) => { w.x = x; w.y = y; w.level = 0; w.path = null; const f = v._floorAt(x, y, 0); w.fy = f.y; w.tfy = f.y; w.placed = true; };
    const walk = (to, n) => { for (let i = 0; i < n; i++) { const dx = to[0] - w.x, dy = to[1] - w.y, d = Math.hypot(dx, dy); if (d < 2) break; const s = Math.min(5, d); v._walkTry(w.x + dx / d * s, w.y + dy / d * s); } };
    const out = {};
    for (const cat of ['sk-baseinas', 'sk-virtuve', 'sk-kubilas', 'sk-siltnamis']) {
      const it = p.items.find((i) => i.cat === cat); if (!it) continue;
      const dm = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], s0 = [it.x - u[0] * (dm.w / 2 + 80), it.y - u[1] * (dm.w / 2 + 80)];
      put(s0[0], s0[1]); walk([it.x + u[0] * 20, it.y + u[1] * 20], 160);
      out[cat] = Math.hypot(w.x - it.x, w.y - it.y) > Math.min(dm.w, dm.d) * 0.3;
    }
    const pg2 = p.items.find((i) => i.cat === 'sk-pergola'); out.posts = (v.wd.get(0).boxes || []).filter((b) => String(b.id).startsWith(pg2.id)).length;
    put(pg2.x, pg2.y); const c = v._collide(pg2.x, pg2.y, 0); out.pergolaCentreFree = Math.hypot(c[0] - pg2.x, c[1] - pg2.y) < 1;
    return out;
  });
  ok(Object.entries(K).filter(([k]) => /^sk-/.test(k)).every(([, v]) => v === true), 'kolizija: baseinas, virtuvė, kubilas, šiltnamis neįeinami ' + JSON.stringify(K));
  ok(K.posts === 4 && K.pergolaCentreFree, 'pergola: 4 stulpai – kliūtys, po stogu praeinama');

  // naktį šviečia
  const Nt = await pg.evaluate(() => { const v = N.App.v3; let e0 = 0, e1 = 0; const g = () => { let e = 0; v.root.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.skGlow) e = Math.max(e, o.material.emissiveIntensity); }); return e; }; v.setQuality('high'); v._setNight(0); e0 = g(); v._setNight(1); e1 = g(); v._setNight(0); return { e0, e1 }; });
  ok(Nt.e1 > Nt.e0 * 10, `naktį šviečia (${Nt.e0.toFixed(2)} → ${Nt.e1.toFixed(2)})`);

  // panelė
  const U = await pg.evaluate(async () => { N.App.setStep('ext'); N.App.renderPanel(); await new Promise((r) => setTimeout(r, 300)); const sel = document.querySelector('#f-sktype'); const n0 = N.App.p.items.length; if (sel) { sel.value = 'sk-kompostine'; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } const btn = document.querySelector('[data-skadd]'); if (btn) btn.click(); await new Promise((r) => setTimeout(r, 300)); return { has: !!sel, opts: sel ? sel.options.length : 0, added: N.App.p.items.length - n0 }; });
  ok(U.has && U.opts >= 9 && U.added === 1, `sklypo skydelis: daiktų sąrašas (${U.opts}), „Pridėti sklype“ → +${U.added}`);

  // terasinės lentos: „Taikyti visoms terasoms“
  const Dk = await pg.evaluate(async () => { N.App.newFromTemplate('seimos-100'); N.App.setStep('ext'); N.App.renderPanel(); await new Promise((r) => setTimeout(r, 300)); const sel = document.querySelector('#f-skdeck'); sel.value = 'out-deck-fb5'; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('[data-skdeck]').click(); await new Promise((r) => setTimeout(r, 500)); const t = N.App.p.rooms.filter((r) => r.type === 'terrace'); const m = N._matOf ? N._matOf('out-deck-fb5') : null; return { n: t.length, ok: t.every((r) => r.floor === 'out-deck-fb5'), map: !!(m && m.map), col: m && '#' + m.color.getHexString() }; });
  ok(Dk.n >= 1 && Dk.ok && Dk.map, 'terasinės lentos (WPC antracitas) pritaikytos terasai: ' + JSON.stringify(Dk));
  // žolės kuokštai nedygsta baseino / virtuvės / aikštelės viduje
  const Gr = await pg.evaluate(async () => {
    N.App.newFromTemplate('seimos-100'); await new Promise((r) => setTimeout(r, 300));
    for (const c of ['sk-baseinas', 'sk-aikstele', 'sk-virtuve']) N.SkDaiktai.add(N.App, c, 0);
    await new Promise((r) => setTimeout(r, 900));
    const p = N.App.p, v = N.App.v3, items = p.items.filter((i) => /^sk-/.test(i.cat)), polys = items.map((i) => { const d = N.itemDims(i); return N.G.itemPts(i, d.w, d.d); });
    let inside = 0, total = 0; const m4 = new THREE.Matrix4();
    v.root.children.forEach((o) => { if (o.isInstancedMesh && o.userData.part === 'tufts') for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m4); const x = m4.elements[12] * 100, y = m4.elements[14] * 100; total++; if (polys.some((q) => N.G.inPoly([x, y], q))) inside++; } });
    return { inside, total };
  });
  ok(Gr.total > 50 && Gr.inside === 0, `žolės kuokštai ne daiktų viduje (${Gr.inside} iš ${Gr.total})`);
  // mažas sklypas ir kiti šablonai – be klaidų
  const O = await pg.evaluate(async () => { const r = []; for (const id of ['kompaktiskas-110', 'miesto-3', 'dviaukstis-180']) { N.App.newFromTemplate(id); await new Promise((x) => setTimeout(x, 150)); let n = 0; for (const t of N.SkDaiktai.TYPES) if (N.SkDaiktai.add(N.App, t.cat, 0).ok) n++; await new Promise((x) => setTimeout(x, 300)); r.push(id + ':' + n); } return r; });
  ok(errs.length === 0, 'be konsolės klaidų (' + O.join(', ') + ') ' + errs.slice(0, 2).join(' | '));
  console.log(fails.length ? '\n' + fails.length + ' KLAIDŲ' : '\nVISI OK');
  await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
