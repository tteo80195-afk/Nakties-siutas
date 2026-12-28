/* KOKYBĖ 21: savininko prašytos eilutės „Lauko baseinas“ ir „Epoksidinės grindys“ (BAIGTA 31, 32; kritiko balas ≥ 8 / 10 – atskirai).
   BASEINAS – naujasis Aplinkos baseinas: sklypo daiktas `sk-baseinas` (N.SkDaiktai, parts3d/i-sklypas-vanduo2.js), variantas
   „Begalybės kraštas, žydras“ (spalva #4db5dc, stilius 2), dedamas kieme kaip vartotojo (p.items + N.App.commit). Tikrinama:
   (P1) vanduo permatomas (vandens medžiaga transparent / transmission / Frenelio šeideris) ir su gyliu (vandens paviršius ≥ 0,9 m virš dugno);
   (P2) begalybės kraštas su lataku – variantas su stiliumi 2 yra ir pritaikytas (SK.variantOf → stilius 2);
   (P3) aikštelė aplink – baseino 3D grupė platesnė už vandens plotą ≥ 0,3 m iš visų pusių;
   (P4) figūra neina vandeniu – einant iš kranto į baseino centrą veikėjas lieka už vandens ploto;
   (P5) kaina keičiasi pridėjus baseiną.
   EPOKSIDAS – „high“ grafikos lygis (v3.setQuality('high'), ne setHighQuality), svetainės grindys – FABLE epoksidas su dribsniais
   (jei yra, kitaip vienspalvis), palyginimui – senas fl-epoxy-grey:
   (E1) atspindžiai: grindų medžiaga blizgi (roughness ≤ 0,3 arba clearcoat > 0) ir įtraukta į GV atspindžio zondą (userData.gvBox / atspindys / envMap);
   (E2) dribsniai nemirga – du kadrai (per _renderMain), kamera pastumta 2 mm: grindų srities vidutinis skirtumas ≤ 3;
   (E3) kaina m² – sąmatoje epoksido eilutė, kiekis ≈ grindų plotas. Trukmė ~2 min. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-baseinas-epoksidas');

(async () => {
  const A = await L.open({ viewport: { width: 1600, height: 900 } });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => { const v = N.App.v3; if (v.setQuality) v.setQuality('high'); });
  // ---------- BASEINAS (sk-baseinas, begalybės kraštas) ----------
  const pr0 = await pg.evaluate(() => N.Shell.price().total);
  const pool = await pg.evaluate(async () => {
    const p = N.App.p, G = N.G, SK = N.SkDaiktai || {}, V = (SK.VAR || {})['sk-baseinas'] || [], inf = V.find((x) => x[3] === 2);
    const rooms0 = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)), bb = G.bbox(rooms0.flatMap((r) => r.pts));
    const it = { id: N.uid('i'), level: 0, cat: 'sk-baseinas', x: Math.round(bb.x0 + 500), y: Math.round(bb.y1 + 650), rot: 0, color: inf ? inf[1] : undefined };
    p.items.push(it); N.App.commit(); await new Promise((r) => setTimeout(r, 3500));
    const kept = N.App.p.items.find((x) => x.id === it.id);
    const vv = kept && SK.variantOf ? SK.variantOf('sk-baseinas', kept.color) : null;
    return { id: it.id, kept: !!kept, x: it.x, y: it.y, variant: vv ? vv[0] : null, style: vv ? vv[3] : null, hasInf: !!inf };
  });
  await pg.waitForFunction(() => N.App.v3 && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const pr1 = await pg.evaluate(() => N.Shell.price().total);
  R.chk(pool.kept, '(P0) naujas baseinas (sk-baseinas) priimtas', 'APLINKA', pool);
  const pw = await pg.evaluate((pool) => {
    const v = N.App.v3, T = THREE, G = N.G, out = {};
    const meshes = []; v.root.traverse((o) => { if (!o.isMesh) return; let ok = false; for (let q = o; q && !ok; q = q.parent) { const pk = q.userData && q.userData.pick; if (pk && pk.id === pool.id) ok = true; } if (!ok && o.isInstancedMesh && o.userData.instIds && o.userData.instIds.includes(pool.id)) ok = true; if (ok) meshes.push(o); });
    /* ff7d048: baseinas – Fable modelis (`baseinas-lauko`), jo tinklai ne po daikto `pick` grupe, LOD iš toli – vienas tinklas → imami ir visi matomi tinklai baseino plote */
    { const it = N.App.p.items.find((x) => x.id === pool.id), dm = it ? N.itemDims(it) : null;
      if (it) v.scene.traverse((o) => { if (!o.isMesh || meshes.includes(o)) return; let vis = o.visible; for (let q = o.parent; vis && q; q = q.parent) vis = q.visible; if (!vis) return; const b = new T.Box3().setFromObject(o); if (b.isEmpty() || b.max.y - b.min.y > 4) return; const c = b.getCenter(new T.Vector3()), sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (Math.abs(c.x * 100 - it.x) < dm.w / 2 + 60 && Math.abs(c.z * 100 - it.y) < dm.d / 2 + 60 && sx < (dm.w + 200) / 100 && sz < (dm.d + 200) / 100) meshes.push(o); }); }
    out.meshes = meshes.length;
    const isW = (o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && (/water|vand/i.test((m.name || '') + (o.name || '') + Object.entries(o.userData || {}).map(([k, x]) => k + ':' + (typeof x === 'string' || typeof x === 'number' ? x : '')).join(' ').slice(0, 200) /* userData gali turėti ciklų (glTop.object) */) || m.transmission > 0 || (m.transparent && m.opacity < 0.98) || (m.isShaderMaterial && /fresnel|frenel|water/i.test(m.fragmentShader || ''))); };
    const water = meshes.filter(isW);
    const all = new T.Box3(); meshes.forEach((o) => all.union(new T.Box3().setFromObject(o)));
    if (water.length) {
      const wb = new T.Box3(); water.forEach((o) => wb.union(new T.Box3().setFromObject(o)));
      const m = Array.isArray(water[0].material) ? water[0].material[0] : water[0].material;
      out.water = { type: m.type, opacity: m.opacity, transparent: m.transparent, transmission: m.transmission || 0 };
      // gylis: vandens paviršius – dugnas (žemiausias baseino tinklelis po vandeniu)
      const lows = meshes.filter((o) => !isW(o)).map((o) => new T.Box3().setFromObject(o)).filter((b) => b.max.x > wb.min.x && b.min.x < wb.max.x && b.max.z > wb.min.z && b.min.z < wb.max.z).map((b) => b.min.y);
      out.depth = lows.length ? +(wb.max.y - Math.min(...lows)).toFixed(2) : null;
      out.apron = +Math.min(wb.min.x - all.min.x, all.max.x - wb.max.x, wb.min.z - all.min.z, all.max.z - wb.max.z).toFixed(2);
      out.waterBox = [wb.min.x * 100, wb.min.z * 100, wb.max.x * 100, wb.max.z * 100].map(Math.round);
    }
    /* ff7d048 (INTERJERAS LOD, d-furn.js): baseinas sujungtas į vieną tinklą (vandens tinklo nėra) → gylis spinduliu žemyn pagal baseino tinklus (ir paslėptus – LOD piešia kitaip) */
    if (!water.length && meshes.length) {
      const it = N.App.p.items.find((x) => x.id === pool.id), rc = new T.Raycaster(new T.Vector3(it.x / 100 + 0.37, 20, it.y / 100 + 0.23), new T.Vector3(0, -1, 0)); rc.layers.enableAll();
      const ys = []; meshes.forEach((o) => { const vis = o.visible; o.visible = true; rc.intersectObject(o, false).forEach((h) => ys.push(h.point.y)); o.visible = vis; });
      const mt = (o) => (Array.isArray(o.material) ? o.material[0] : o.material) || {};
      out.water = { type: 'vienas sujungtas tinklas (LOD) – ' + (mt(meshes[0]).type || '?'), opacity: mt(meshes[0]).opacity, transparent: !!mt(meshes[0]).transparent, transmission: mt(meshes[0]).transmission || 0, merged: meshes.length };
      if (ys.length >= 2) { ys.sort((a, b) => b - a); out.depth = +(ys[0] - ys[ys.length - 1]).toFixed(2); out.rayY = ys.map((y) => +y.toFixed(2)); }
      const dm = N.itemDims(it); out.waterBox = [it.x - dm.w / 2 + 60, it.y - dm.d / 2 + 60, it.x + dm.w / 2 - 60, it.y + dm.d / 2 - 60].map(Math.round);
    }
    // P4: iš kranto (1 m prieš vandenį) į vandens centrą
    if (out.waterBox) {
      const [x0, y0, x1, y1] = out.waterBox, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = v.walk, s = [cx, y0 - 120];
      w.x = s[0]; w.y = s[1]; w.level = 0; w.path = null; w.vx = 0; w.vy = 0; const f = v._floorAt(s[0], s[1], 0); w.fy = f.y; w.tfy = f.y;
      for (let i = 0; i < 100; i++) { const dx = cx - w.x, dy = cy - w.y, d = Math.hypot(dx, dy); if (d < 2) break; v._walkTry(w.x + (dx / d) * 5, w.y + (dy / d) * 5, w.fy); w.fy = w.tfy; }
      out.inWater = w.x > x0 + 5 && w.x < x1 - 5 && w.y > y0 + 5 && w.y < y1 - 5; out.walkEnd = [Math.round(w.x), Math.round(w.y)];
    }
    return out;
  }, pool);
  console.log('baseinas:', JSON.stringify(Object.assign({}, pool, pw)));
  R.chk(pw.water && (pw.water.transparent || pw.water.transmission > 0 || /Shader/.test(pw.water.type)), `(P1) vanduo permatomas (${JSON.stringify(pw.water)})`, 'APLINKA', pw);
  R.chk(pw.depth != null && pw.depth >= 0.9, `(P1) baseinas su gyliu (${pw.depth} m ≥ 0,9)`, 'APLINKA', pw);
  R.chk(pool.hasInf && pool.style === 2, `(P2) begalybės kraštas su lataku – variantas „${pool.variant}“ (stilius ${pool.style})`, 'APLINKA', pool);
  R.chk(pw.apron != null && pw.apron >= 0.3, `(P3) aikštelė aplink baseiną – plotis ${pw.apron} m (≥ 0,3)`, 'APLINKA', pw);
  R.chk(pw.inWater === false, `(P4) figūra neina vandeniu (sustojo ${pw.walkEnd}, ${pw.inWater ? 'VANDENYJE' : 'ant kranto'})`, 'ĖJIMAS', pw);
  R.chk(Math.round(pr1) !== Math.round(pr0), `(P5) kaina keičiasi pridėjus baseiną (${Math.round(pr0)} → ${Math.round(pr1)} €)`, 'K');
  // ---------- EPOKSIDAS ----------
  const epIds = await pg.evaluate(() => { const ks = Object.keys(N.MAT).filter((k) => /epox|epoks/i.test(k)); return [ks.find((k) => /dribs|flake|chip/i.test(k + ' ' + (N.MAT[k].name || ''))) || ks.find((k) => /^fb-grindys-epoksidas/.test(k)) || ks.find((k) => /^fa-ep/.test(k)), 'fl-epoxy-grey'].filter(Boolean); });
  for (const mid of epIds) {
    await L.openTpl(pg, 'dviaukstis-180');
    const ep = await pg.evaluate(async (mid) => {
      const v = N.App.v3; if (v.setQuality) v.setQuality('high');
      const p = N.App.p, G = N.G, r = p.rooms.find((x) => x.level === 0 && /living/.test(x.type)); r.floor = mid; N.App.commit();
      await new Promise((res) => setTimeout(res, 3500));
      const c = G.centroid(r.pts); N.App.setCamType('first', v._collide(c[0], c[1], 0)); const w = v.walk; w.pitch = -0.7; w.yaw = 0.4; v._applyWalkCam();
      await new Promise((res) => setTimeout(res, 2000));
      const T = THREE, rc = new T.Raycaster(), bb = G.bbox(r.pts); let m = null;
      for (const [u, q] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8], [0.5, 0.15], [0.15, 0.5]]) {
        const x = bb.x0 + bb.w * u, y = bb.y0 + bb.h * q; if (!G.inPoly([x, y], r.pts)) continue;
        rc.set(new T.Vector3(x / 100, 2.0, y / 100), new T.Vector3(0, -1, 0));
        const h = rc.intersectObjects(v.root.children.filter((o) => o.visible), true).find((z) => { for (let o = z.object; o && o !== v.root; o = o.parent) { const ud = o.userData || {}; if (/floor/.test((ud.part || '') + (ud.stage || ''))) return true; if (ud.pick && ud.pick.kind === 'item') return false; } return false; });
        if (h) { m = Array.isArray(h.object.material) ? h.object.material[h.face ? h.face.materialIndex : 0] : h.object.material; break; }
      }
      const mat = m ? { type: m.type, rough: m.roughness, roughMap: !!m.roughnessMap, clearcoat: m.clearcoat || 0, probe: !!(m.userData && (m.userData.gvBox || m.userData.atspindys)), env: !!(m.envMap || v.scene.environment), lvl: v.gfxLevel } : null;
      const shot = async () => { v.dirty = true; for (let i = 0; i < 3; i++) await new Promise((res) => requestAnimationFrame(res)); if (v._renderMain) v._renderMain(); else v.renderer.render(v.scene, v.cam); const W = 400, H = 225, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(v.renderer.domElement, 0, 0, W, H); return cv.getContext('2d').getImageData(0, Math.round(H * 0.5), W, Math.round(H * 0.5)).data; };
      /* pirma vaizdas turi nusistovėti NEJUDINANT kameros (kraunantis kadrai skiriasi 14–54, tai ne mirgėjimas): 3 kadrai iš eilės ≤ 0,5, ne ilgiau kaip 60 s */
      const df = (p, q) => { let t = 0; for (let i = 0; i < p.length; i += 4) t += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); return t / (p.length / 4) / 3; };
      let prev = await shot(), ramu = 0; const t0 = performance.now();
      while (ramu < 3 && performance.now() - t0 < 60000) { await new Promise((res) => setTimeout(res, 500)); const cur = await shot(); ramu = !v._busy && df(prev, cur) <= 0.5 ? ramu + 1 : 0; prev = cur; }
      const nusistovejo = ramu >= 3;
      const a = await shot(); v.cam.position.x += 0.002; v.cam.updateMatrixWorld(); const b = await shot();
      let sd = 0; for (let i = 0; i < a.length; i += 4) sd += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); const flick = +(sd / (a.length / 4) / 3).toFixed(2);
      const D = N.Core.derive(N.App.p); const line = ((D.takeoff && D.takeoff.lines) || []).find((l) => /epoks|epoxy/i.test((l.name || '') + ' ' + (l.code || '') + ' ' + (l.mat || '')));
      return { nusistovejo, mid, name: (N.MAT[mid] || {}).name, mat, flick, area: +(G.absArea(r.pts) / 1e4).toFixed(1), line: line ? { name: String(line.name).slice(0, 60), unit: line.unit || line.u || '', q: line.q || line.qty } : null };
    }, mid);
    console.log('epoksidas:', JSON.stringify(ep));
    const tag = `${ep.mid} („${ep.name}“)`;
    if (ep.mid === 'fl-epoxy-grey') { console.log(`(informacija) senas ${tag}: šiurkštumas ${ep.mat && ep.mat.rough}, clearcoat ${ep.mat && ep.mat.clearcoat} – BAIGTA tikrina FABLE epoksidą`); continue; }
    R.chk(ep.mat && (ep.mat.rough <= 0.3 || ep.mat.clearcoat > 0) && (ep.mat.probe || ep.mat.env), `(E1) ${tag}: atspindžiai „high“ lygyje – šiurkštumas ${ep.mat && ep.mat.rough}, clearcoat ${ep.mat && ep.mat.clearcoat}, zondas ${ep.mat && ep.mat.probe}`, 'GRAFIKA VIDUS', ep.mat);
    R.chk(ep.nusistovejo && ep.flick <= 3, `(E2) ${tag}: dribsniai nemirga (${ep.flick} ≤ 3${ep.nusistovejo ? '' : '; vaizdas nenusistovėjo per 60 s'})`, 'GRAFIKA VIDUS', ep);
    R.chk(ep.line && (/m²|m2/.test(ep.line.unit || '') || (ep.line.q && Math.abs(ep.line.q - ep.area) / ep.area < 0.15)), `(E3) ${tag}: kaina m² (kiekis ${ep.line && ep.line.q} ≈ ${ep.area} m²)`, 'K', ep.line);
  }
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-BASEINAS-EPOKSIDAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
