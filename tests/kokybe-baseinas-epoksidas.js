/* KOKYBĖ 21: savininko prašytos eilutės „Lauko baseinas“ ir „Epoksidinės grindys“ (BAIGTA 31, 32; kritiko balas ≥ 8 / 10 – atskirai).
   BASEINAS (dviaukstis-180, baseinas 4 × 8 m kieme pridedamas kaip vartotojo – kambario tipas „pool“):
   (P1) vanduo permatomas (vandens medžiaga transparent / transmission, opacity < 1) ir su gyliu (baseino dugnas ≥ 0,9 m žemiau vandens);
   (P2) begalybės kraštas su lataku – baseino skydelyje yra pasirinkimas (tekstas „begalyb… / infinity / perpild…“ ir „latak…“);
   (P3) aikštelė aplink – programa uždeda kraštą / aikštelę (v3.copingCount > 0);
   (P4) figūra neina vandeniu – einant iš kranto į baseino centrą veikėjas lieka už vandens krašto;
   (P5) kaina keičiasi pridėjus baseiną (N.Shell.price).
   EPOKSIDAS (svetainės grindys fl-epoxy-grey):
   (E1) atspindžiai „Aukštoje“ kokybėje – grindų medžiaga blizgi (roughness ≤ 0,3 arba clearcoat > 0) ir yra aplinkos / zondo atspindys (envMap);
   (E2) dribsniai nemirga – du kadrai, kamera pastumta 2 mm: grindų srities vidutinis skirtumas ≤ 3 (iš 255);
   (E3) kaina m² – sąmatoje epoksido eilutė m².
   Trukmė ~1,5 min. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-baseinas-epoksidas');

(async () => {
  const A = await L.open({ viewport: { width: 1600, height: 900 } });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  // ---------- BASEINAS ----------
  const pr0 = await pg.evaluate(() => N.Shell.price().total);
  const pool = await pg.evaluate(async () => {
    const p = N.App.p, G = N.G, rooms0 = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)), bb = G.bbox(rooms0.flatMap((r) => r.pts));
    const x0 = bb.x0 + 100, y0 = bb.y1 + 450, id = N.uid('r');
    p.rooms.push({ id, level: 0, type: 'pool', name: 'Baseinas', pts: [[x0, y0], [x0 + 800, y0], [x0 + 800, y0 + 400], [x0, y0 + 400]] });
    N.App.commit(); await new Promise((r) => setTimeout(r, 3000));
    return { id, kept: N.App.p.rooms.some((r) => r.id === id), x0, y0 };
  });
  await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const pr1 = await pg.evaluate(() => N.Shell.price().total);
  R.chk(pool.kept, '(P0) baseinas priimtas plane', 'L');
  const pw = await pg.evaluate((pool) => {
    const v = N.App.v3, T = THREE, out = { water: null, depth: null };
    const meshes = []; v.root.traverse((o) => { if (!o.isMesh) return; let pk = null; for (let q = o; q && !pk; q = q.parent) pk = q.userData && q.userData.pick; const inPool = pk && pk.id === pool.id; const c = new T.Box3().setFromObject(o).getCenter(new T.Vector3()); const inside = c.x * 100 > pool.x0 - 50 && c.x * 100 < pool.x0 + 850 && c.z * 100 > pool.y0 - 50 && c.z * 100 < pool.y0 + 450; if (inPool || inside) meshes.push(o); });
    const water = meshes.filter((o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && (/water|vand/i.test((m.name || '') + (o.name || '') + JSON.stringify(o.userData || {})) || (m.transparent && m.opacity < 0.95) || m.transmission > 0); });
    if (water.length) { const m = Array.isArray(water[0].material) ? water[0].material[0] : water[0].material; out.water = { opacity: m.opacity, transparent: m.transparent, transmission: m.transmission || 0 }; const wy = new T.Box3().setFromObject(water[0]).max.y; const lows = meshes.map((o) => new T.Box3().setFromObject(o).min.y); out.depth = +(wy - Math.min(...lows)).toFixed(2); }
    out.coping = v.copingCount || 0; out.meshes = meshes.length;
    // P4: einama iš kranto (1 m į šiaurę nuo baseino) į baseino centrą
    const w = v.walk, G = N.G, pts = N.App.p.rooms.find((r) => r.id === pool.id).pts, s = [pool.x0 + 400, pool.y0 - 100], to = [pool.x0 + 400, pool.y0 + 200];
    w.x = s[0]; w.y = s[1]; w.level = 0; w.path = null; const f = v._floorAt(s[0], s[1], 0); w.fy = f.y; w.tfy = f.y;
    for (let i = 0; i < 80; i++) { const dx = to[0] - w.x, dy = to[1] - w.y, d = Math.hypot(dx, dy); if (d < 2) break; v._walkTry(w.x + (dx / d) * 5, w.y + (dy / d) * 5); w.fy = w.tfy; }
    out.inWater = G.inPoly([w.x, w.y], pts); out.walkEnd = [Math.round(w.x), Math.round(w.y)];
    return out;
  }, pool);
  R.chk(pw.water && (pw.water.transparent || pw.water.transmission > 0) && (pw.water.opacity < 1 || pw.water.transmission > 0), `(P1) vanduo permatomas (${JSON.stringify(pw.water)})`, 'L', pw);
  R.chk(pw.depth != null && pw.depth >= 0.9, `(P1) baseinas su gyliu (${pw.depth} m ≥ 0,9)`, 'L', pw);
  const ui = await pg.evaluate(async (id) => { N.App.select({ kind: 'room', id }); if (N.App.renderPanel) N.App.renderPanel(); await new Promise((r) => setTimeout(r, 500)); const t = (document.querySelector('#panel, aside, .panel') || document.body).innerText; return { inf: /begalyb|infinity|perpild|overflow/i.test(t), gut: /latak|gutter/i.test(t) }; }, pool.id);
  R.chk(ui.inf && ui.gut, `(P2) begalybės kraštas su lataku – skydelyje (begalybės ${ui.inf ? 'yra' : 'nėra'}, latakas ${ui.gut ? 'yra' : 'nėra'})`, 'L', ui);
  R.chk(pw.coping > 0, `(P3) aikštelė / kraštas aplink baseiną (copingCount ${pw.coping})`, 'L', pw);
  R.chk(!pw.inWater, `(P4) figūra neina vandeniu (sustojo ${pw.walkEnd}, ${pw.inWater ? 'VANDENYJE' : 'ant kranto'})`, 'ĖJIMAS', pw);
  R.chk(Math.round(pr1) !== Math.round(pr0), `(P5) kaina keičiasi pridėjus baseiną (${Math.round(pr0)} → ${Math.round(pr1)} €)`, 'K');
  // ---------- EPOKSIDAS ----------
  await L.openTpl(pg, 'dviaukstis-180');
  const ep = await pg.evaluate(async () => {
    const p = N.App.p, r = p.rooms.find((x) => x.level === 0 && /living/.test(x.type)); r.floor = 'fl-epoxy-grey'; N.App.commit();
    const v = N.App.v3; if (v.setHighQuality) await v.setHighQuality(true);
    await new Promise((res) => setTimeout(res, 3500));
    const G = N.G, c = G.centroid(r.pts); N.App.setCamType('first', v._collide(c[0], c[1], 0)); const w = v.walk; w.pitch = -0.7; w.yaw = 0.4; v._applyWalkCam();
    await new Promise((res) => setTimeout(res, 1500));
    // grindų medžiaga po kamera
    // grindų medžiaga: spinduliai žemyn keliuose kambario taškuose; imamas paviršius, kurio dalis – grindys (ne kilimas, ne baldas)
    const T = THREE, rc = new T.Raycaster(), bb = G.bbox(r.pts); let m = null;
    for (const [u, q] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8], [0.5, 0.15], [0.15, 0.5]]) {
      const x = bb.x0 + bb.w * u, y = bb.y0 + bb.h * q; if (!G.inPoly([x, y], r.pts)) continue;
      rc.set(new T.Vector3(x / 100, 2.0, y / 100), new T.Vector3(0, -1, 0));
      const h = rc.intersectObjects(v.root.children.filter((o) => o.visible), true).find((z) => { for (let o = z.object; o && o !== v.root; o = o.parent) { const ud = o.userData || {}; if (/floor/.test((ud.part || '') + (ud.stage || ''))) return true; if (ud.pick && ud.pick.kind === 'item') return false; } return false; });
      if (h) { m = Array.isArray(h.object.material) ? h.object.material[h.face ? h.face.materialIndex : 0] : h.object.material; break; }
    }
    const mat = m ? { name: m.name, rough: m.roughness, clearcoat: m.clearcoat || 0, env: !!(m.envMap || v.scene.environment), type: m.type } : null;
    const shot = async () => { v.dirty = true; for (let i = 0; i < 3; i++) await new Promise((res) => requestAnimationFrame(res)); v.renderer.render(v.scene, v.cam); const W = 400, H = 225, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(v.renderer.domElement, 0, 0, W, H); return cv.getContext('2d').getImageData(0, Math.round(H * 0.5), W, Math.round(H * 0.5)).data; };
    const a = await shot(); v.cam.position.x += 0.002; v.cam.updateMatrixWorld(); const b = await shot();
    let sd = 0; for (let i = 0; i < a.length; i += 4) sd += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); const flick = +(sd / (a.length / 4) / 3).toFixed(2);
    const D = N.Core.derive(N.App.p); const line = ((D.takeoff && D.takeoff.lines) || []).concat((D.cost && D.cost.lines) || []).find((l) => /epoks|epoxy/i.test((l.name || '') + ' ' + (l.code || '') + ' ' + (l.mat || '')));
    const area = G.absArea(r.pts) / 1e4;
    return { mat, flick, area: +area.toFixed(1), line: line ? { name: String(line.name).slice(0, 60), unit: line.unit || line.u || line.unitName || '', q: line.q || line.qty, eur: line.eur || line.sum || line.total || line.price } : null };
  });
  R.chk(ep.mat && (ep.mat.rough <= 0.3 || ep.mat.clearcoat > 0) && ep.mat.env, `(E1) epoksido atspindžiai „Aukštoje“: ${JSON.stringify(ep.mat)}`, 'GRAFIKA VIDUS', ep.mat);
  R.chk(ep.flick <= 3, `(E2) dribsniai nemirga: kadrų skirtumas pastūmus 2 mm – ${ep.flick} (≤ 3)`, 'GRAFIKA VIDUS', ep);
  R.chk(ep.line && (/m²|m2/.test(ep.line.unit || '') || (ep.line.q && Math.abs(ep.line.q - ep.area) / ep.area < 0.15)), `(E3) epoksido kaina m² sąmatoje (kiekis ${ep.line && ep.line.q} ≈ grindų plotas ${ep.area} m²): ${JSON.stringify(ep.line)}`, 'K', ep.line);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-BASEINAS-EPOKSIDAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
