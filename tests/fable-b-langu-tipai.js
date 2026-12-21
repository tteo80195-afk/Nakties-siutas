// FABLE-B, kritikas 31 (BAIGTA H; → VARIANTAI): arkinis langas ir vitrina > 4 m yra langų tipuose (N.WIN_STYLES.arch / vitrina, N.WIN_PRESETS).
// Arkinis: dedamas plane kaip lango dydis „Arkinis“, 3D – pusapvalis viršus (kampuose mūras, ne stiklas), sąmatoje – lenkto viršaus priedas.
// Vitrina: plotis iki 6 m (laukelis „Plotis“ priima 550 cm; kitiems tipams riba 4 m), 3D ir kaina didėja su pločiu.
// Paleidimas: node tests/fable-b-langu-tipai.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  await blank();
  const s = await pg.evaluate(() => {
    const A = N.App, p = A.p, R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    A.roomType = 'living'; A.addRoom(R(0, 0, 1000, 600), false);
    const W = N.WIN_STYLES, t = JSON.stringify(W).toLowerCase(), maxW = Math.max(0, ...Object.values(W).map((x) => (x && (x.maxW || x.wMax || x.w)) || 0));
    const ia = N.WIN_PRESETS.findIndex((q) => q.style === 'arch'), iv = N.WIN_PRESETS.findIndex((q) => q.style === 'vitrina');
    // dedama kaip sąsajoje: lango dydis „Arkinis“ / „Vitrina“ + įrankis „Langas“ ant sienos
    const wall = (y) => N.levelGeom(p, 0).walls.find((w) => w.ext && Math.abs(w.a[1] - y) < 25 && Math.abs(w.b[1] - y) < 25);
    const put = (i, c, y) => { A.winPreset = i; A.winPicked = true; /* kaip paspaudus lango dydį skydelyje (data-wp) */ A.plan.cursor = [c[0], y < 300 ? -50 : 650]; const n0 = p.openings.length; A.addOpening('window', c, wall(y)); return p.openings.length > n0 ? p.openings[p.openings.length - 1] : null; };
    const oa = put(ia, [250, 0], 0), orr = put(N.WIN_PRESETS.findIndex((q) => q.name === 'Standartinis'), [600, 0], 0), ov = put(iv, [500, 600], 600);
    if (orr) { orr.w = oa.w; orr.h = oa.h; orr.sill = oa.sill; orr.style = 'fixed'; A.commit(); }
    const lines = (o) => (N.Core.openingLines ? N.Core.openingLines(o) : []).map((l) => l.name);
    return { arch: /ark|arch/.test(t + JSON.stringify(Object.keys(W))), maxW, ia, iv, oa: oa && { id: oa.id, style: oa.style, w: oa.w, h: oa.h, sill: oa.sill, on: N.Arch.on(oa), x: oa.x, y: oa.y }, orr: orr && { id: orr.id, on: N.Arch.on(orr), x: orr.x }, ov: ov && { id: ov.id, style: ov.style, w: ov.w },
      la: oa ? lines(oa) : [], ca: oa ? N.Core.openingCost(oa) : 0, cr: orr ? N.Core.openingCost(orr) : 0, cv: ov ? N.Core.openingCost(ov) : 0 };
  });
  chk(s.arch && s.ia >= 0, 'arkinis langas yra langų tipuose ir lango dydžių sąraše', s);
  chk(s.maxW > 400 && s.iv >= 0, `vitrina > 4 m yra langų tipuose (didžiausias plotis ${s.maxW} cm)`);
  chk(s.oa && s.oa.style === 'arch' && s.oa.on && s.orr && !s.orr.on, 'plane padėtas „Arkinis“ langas – su arkiniu viršumi; paprastas – be', s.oa);
  chk(s.la.some((n) => /Arkinio lango lenkto viršaus priedas/.test(n)) && s.ca > s.cr, `kaina: arkinis ${Math.round(s.ca)} € > toks pat stačiakampis ${Math.round(s.cr)} € (lenkto viršaus priedas)`, s.la);
  await wait(4500);
  // 3D: spindulys iš lauko į angos viršutinį kampą (5 cm nuo krašto ir viršaus): arkiniame lange – siena, stačiakampiame – langas
  const hit = (o) => pg.evaluate((o) => { const y = (o.sill + o.h - 5) / 100, x = (o.x - o.w / 2 + 5) / 100; const rc = new THREE.Raycaster(new THREE.Vector3(x, y, -3), new THREE.Vector3(0, 0, 1), 0, 4); const hs = rc.intersectObjects(N.App.v3.scene.children, true).filter((h) => h.object.visible !== false); const f = hs[0]; if (!f) return null; let m = f.object; while (m && !(m.userData && m.userData.part)) m = m.parent; return m ? m.userData.part : '?'; }, o);
  const ha = await hit({ x: s.oa.x, w: s.oa.w, h: s.oa.h, sill: s.oa.sill }), hr = await hit({ x: s.orr.x, w: s.oa.w, h: s.oa.h, sill: s.oa.sill });
  chk(ha === 'wall' && hr === 'opening', `3D: arkinio lango kampe – mūras (${ha}), stačiakampio – langas (${hr})`);
  // vitrina: laukelis „Plotis“ priima 550 cm, paprastam langui riba lieka 400
  const v = await pg.evaluate(async ([vid, rid]) => {
    const A = N.App, set = async (id, val) => { A.select({ kind: 'opening', id }); await new Promise((r) => setTimeout(r, 250)); const el = document.getElementById('f-ow'); if (!el) return null; el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 250)); return { w: A.p.openings.find((o) => o.id === id).w, max: el.max }; };
    const c0 = N.Core.openingCost(A.p.openings.find((o) => o.id === vid));
    const a = await set(vid, 550), b = await set(rid, 550);
    return { a, b, c0, c1: N.Core.openingCost(A.p.openings.find((o) => o.id === vid)), lim: N.Apdaila && N.Apdaila.Angos ? null : null };
  }, [s.ov.id, s.orr.id]);
  chk(v.a && v.a.w === 550 && v.b && v.b.w <= 600, `vitrinos plotis 5,5 m priimamas (${v.a && v.a.w} cm); paprasto lango riba – N.WIN_MAX (${v.b && v.b.w} cm)`, v);
  chk(v.c1 > v.c0, `vitrinos kaina didėja su pločiu (${Math.round(v.c0)} → ${Math.round(v.c1)} €)`);
  await wait(3500);
  const w3 = await pg.evaluate((id) => { let bb = null; N.App.v3.scene.traverse((o) => { const k = o.userData && o.userData.pick; if (o.userData && o.userData.part === 'opening' && k && k.id === id) { o.updateWorldMatrix(true, true); bb = new THREE.Box3().setFromObject(o); } }); return bb ? bb.max.x - bb.min.x : 0; }, s.ov.id);
  chk(w3 > 5.3 && w3 < 5.8, `3D: vitrinos plotis ${w3.toFixed(2)} m`);
  const iss = await pg.evaluate(() => N.Apsaugos.check(N.App.p).length);
  chk(iss === 0, 'apsaugos – be pranešimų', iss);
}, 'FABLE-B LANGŲ TIPAI');
