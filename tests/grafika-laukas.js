#!/usr/bin/env node
/* GRAFIKA-L: lauko grafikos testas – dangus (debesų šešėliuoklė, migla pagal lygį), miškas su lapų kortelėmis ir impostoriais,
   tanki žolė aplink kamerą (1 piešimo kvietimas, mažėja pagal lygį, kaukė – ne ant namo / dangų), kaimynų namai su detalėmis,
   gatvės detalės (šviestuvai, automobiliai), lygių perjungimas be klaidų, piešimo kvietimų biudžetas akių aukštyje, žolė paslepiama
   kelių spindulių sekimui. Paleidimas: node tests/grafika-laukas.js  (paskutinė eilutė „GRAFIKA-L: OK n/n“) */
const L = require('./kokybe/lib.js');
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 720 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.waitForTimeout(1200);
  const st = {};
  for (const q of ['low', 'med', 'high']) {
    st[q] = await pg.evaluate(async (q) => {
      const v = N.App.v3; v.setQuality(q);
      const raf = () => new Promise((r) => requestAnimationFrame(r));
      // akių aukštis sklype, žiūrint į gatvę
      N.App.setCamType('top'); const p = N.App.p, F = N.Terrain.streetFrame(p);
      const at = (t, d) => [F.o[0] + F.u[0] * t + F.n[0] * d, F.o[1] + F.u[1] * t + F.n[1] * d];
      const C = at(F.tg + 250, -250), Q = at(F.tg + 2600, 2600), g = (N.Terrain.ground(p, C[0], C[1]) || 0) / 100;
      const cy = g + 1.7, r = Math.hypot((Q[0] - C[0]) / 100, 1.2, (Q[1] - C[1]) / 100);
      v.orbit.target.set(Q[0] / 100, cy + 1.2, Q[1] / 100); v.orbit.radius = r; v.orbit.phi = Math.acos(-1.2 / r); v.orbit.theta = Math.atan2((C[0] - Q[0]) / 100, (C[1] - Q[1]) / 100); v._applyOrbit();
      for (let i = 0; i < 6; i++) { v.dirty = true; await raf(); }
      const parts = {}; v.root.children.forEach((o) => { const k = o.userData && o.userData.part; if (k) parts[k] = (parts[k] || 0) + 1; });
      const gl = v.root.children.filter((o) => o.userData && o.userData.glL).length;
      const oldForest = v.root.children.filter((o) => o.userData.part === 'env-forest' && !o.userData.glL).length;
      const oldNb = v.root.children.filter((o) => o.userData.part === 'env-neighbors' && !o.userData.glL).length;
      const sky = v.sky.material;
      return {
        lvl: v.gfxLevel, sky: sky.userData.glL === 1 && !!sky.uniforms.uT && sky.uniforms.uQ.value === { low: 0, med: 1, high: 2 }[q], fogExp: !!v.scene.fog.isFogExp2,
        forest: v._glForest, grass: v._glGrassInfo, grassVis: !!(v._glGrass && v._glGrass.visible), nb: v._glNbInfo, gl, oldForest, oldNb,
        cars: v.root.children.filter((o) => o.userData.part === 'gl-cars').length, lamps: parts['env-lamps'] || 0, gardens: parts['gl-gardens'] || 0,
        calls: v._gfxStats ? v._gfxStats.calls : -1, tris: v._gfxStats ? v._gfxStats.tris : -1,
        shadows: v.renderer.shadowMap.enabled, ptVisible: (() => { let n = 0; v.scene.traverse((o) => { if ((o.isPointLight || o.isSpotLight) && o.visible) n++; }); return n; })(),
      };
    }, q);
  }
  for (const q of ['low', 'med', 'high']) {
    const s = st[q];
    chk(s.lvl === q && s.sky, `${q}: dangaus šešėliuoklė (debesys, uQ pagal lygį)`, JSON.stringify({ sky: s.sky }));
    chk(q === 'low' ? !s.fogExp : s.fogExp, `${q}: migla – ${q === 'low' ? 'tiesinė' : 'eksponentinė'}`);
    chk(s.forest && s.forest.near + s.forest.far > 50 && s.oldForest === 0, `${q}: miškas pakeistas (artimi + impostoriai, krūmai), senų kūgių nėra`, JSON.stringify(s.forest));
    chk(s.grass && s.grassVis && s.grass.tris > 0, `${q}: tanki žolė aplink kamerą matoma`, JSON.stringify(s.grass));
    chk(s.nb && s.nb.houses && s.oldNb === 0 && s.gardens > 0, `${q}: kaimynų namai su detalėmis ir sodais, senų dėžių nėra`, JSON.stringify({ nb: s.nb, gardens: s.gardens }));
    chk(s.cars >= (q === 'low' ? 3 : 4) && s.lamps > 0, `${q}: gatvė – automobiliai ir šviestuvai (Žema – supaprastinti)`, JSON.stringify({ cars: s.cars, lamps: s.lamps }));
    chk(q === 'low' ? !s.shadows && s.ptVisible === 0 : s.shadows, `${q}: ${q === 'low' ? 'be šešėlių ir taškinių šviesų' : 'šešėliai įjungti'}`, JSON.stringify({ shadows: s.shadows, pt: s.ptVisible }));
    chk(s.calls > 0 && s.calls <= 90, `${q}: piešimo kvietimai akių aukštyje ≤ 90`, `${s.calls} kvietimų, ${s.tris} trikampių`);
  }
  chk(st.low.grass.tris < st.med.grass.tris && st.med.grass.tris < st.high.grass.tris, 'žolės kiekis: Žema < Vidutinė < Aukšta', [st.low.grass.tris, st.med.grass.tris, st.high.grass.tris].join(' < '));
  chk(st.low.forest.cards < st.med.forest.cards && st.med.forest.cards < st.high.forest.cards, 'medžių kortelės: Žema < Vidutinė < Aukšta', [st.low.forest.cards, st.med.forest.cards, st.high.forest.cards].join(' < '));
  // žolės kaukė: ne ant namo
  const mask = await pg.evaluate(() => {
    const v = N.App.v3, M = v._glGrassMap, p = N.App.p; if (!M) return null;
    const d = M.tex.image.data, nx = M.size.x, x0 = M.rect.x * 100, y0 = M.rect.y * 100, step = 100 / (M.rect.z * nx);
    const poly = N.levelPolys(p, 0)[0], c = N.G.centroid(poly);
    const i = Math.round((c[0] - x0) / step), j = Math.round((c[1] - y0) / step);
    let ones = 0; for (let k = 1; k < d.length; k += 4) ones += d[k];
    // aukštis: 1 m nuo namo sienos (nupjauta veja) ir už sklypo (aukštesnė)
    const b = N.G.bbox(poly), ii = Math.round((b.x0 - 100 - x0) / step), out = Math.round((b.x0 - 100 - x0 - 3000) / step);
    let near = 9; for (let jj = Math.round((b.y0 - y0) / step); jj <= Math.round((b.y1 - y0) / step); jj++) { const k = (jj * nx + ii) * 4; if (d[k + 1] > 0.5) near = Math.min(near, d[k + 2]); }
    return { inHouse: d[(j * nx + i) * 4 + 1], share: ones / (d.length / 4), nearH: near, outH: out >= 0 ? d[(j * nx + out) * 4 + 2] : 1 };
  });
  chk(mask && mask.inHouse === 0 && mask.share > 0.3, 'žolės kaukė: po namu žolės nėra, sklype – yra', JSON.stringify(mask));
  chk(mask && mask.nearH <= 0.2 && mask.outH > mask.nearH, 'prie namo nupjauta veja (aukštis ≤ 0,2 × → 3–6 cm), toliau / už sklypo – aukštesnė', JSON.stringify(mask));
  // kelių spindulių sekimas: žolė paslepiama (žyma _glPT)
  const pt = await pg.evaluate(() => { const v = N.App.v3; v._glPT = true; v.dirty = true; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { const vis = v._glGrass.visible; v._glPT = false; r(vis); }))); });
  chk(pt === false, 'kelių spindulių sekime žolė nematoma');
  // naktis: šviestuvai ir langai šviečia
  const night = await pg.evaluate(async () => { const v = N.App.v3; v.setDaylight({ hour: 23.5 }); v.dirty = true; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const r = { lens: v._glLens.emissiveIntensity, lit: v._glLit.emissiveIntensity }; v.setDaylight({ hour: 13 }); return r; });
  chk(night.lens > 0.5 && night.lit > 0.3, 'naktį šviestuvų gaubtai ir dalis kaimynų langų šviečia', JSON.stringify(night));
  // sezonas: ruduo – žolė gelsva, žiemą tankios žolės ir lapuočių lapų nėra
  const sez = await pg.evaluate(async () => {
    const A = N.App, v = A.v3, p = A.p; p.site.time = Object.assign({}, p.site.time || {}, { season: 'autumn' }); N.Site3D.setTime(v);
    const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    v.dirty = true; await raf(); const aut = { grass: v._glGrass.visible, tint: v._glGrass.material.color && 1 };
    p.site.time.season = 'winter'; N.Site3D.setTime(v); v.dirty = true; await raf();
    const leaf = v.root.children.find((o) => o.userData.glL === 'gl-forest-near' && o.userData.species === 'azuolas');
    const win = { grass: v._glGrass.visible, leaves: leaf ? leaf.material[1].visible : null };
    p.site.time.season = 'summer'; N.Site3D.setTime(v); v.dirty = true; await raf();
    return { aut, win, sum: { grass: v._glGrass.visible, leaves: leaf ? leaf.material[1].visible : null } };
  });
  chk(sez.aut.grass && !sez.win.grass && sez.win.leaves === false && sez.sum.grass && sez.sum.leaves === true, 'sezonas: žiemą tankios žolės ir lapuočių lapų nėra, vasarą – yra', JSON.stringify(sez));
  // orai: lietus (dalelės Vid., šlapumas), žiema (sniegas ant stogų ir žemės), Žema – be dalelių; grąžinama giedra
  const wx = await pg.evaluate(async () => {
    const v = N.App.v3, raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), cnt = (p) => v.root.children.filter((o) => o.userData.part === p).length;
    v.setQuality('med'); N.GL.weather.set({ sky: 'lietus', snow: false }); v.dirty = true; await raf();
    const rain = { precip: cnt('gl-precip'), wet: N.GL.dangos.U.uWet.value, ovc: v.sky.material.uniforms.uOvc.value };
    v.setQuality('low'); await raf(); const rainLow = { precip: cnt('gl-precip') };
    v.setQuality('med'); N.GL.weather.set({ sky: 'debesuota', snow: true }); v.dirty = true; await raf();
    const snow = { snow: cnt('gl-snow'), lawn: N.GL.grass.UNI.uSnow.value, trees: N.GL.trees.SUN.uSnow.value, grass: v._glGrass ? v._glGrass.visible : null };
    N.GL.weather.set({ sky: 'giedra', snow: false }); v.dirty = true; await raf();
    const back = { precip: cnt('gl-precip'), snow: cnt('gl-snow'), wet: N.GL.dangos.U.uWet.value, ovc: v.sky.material.uniforms.uOvc.value };
    return { rain, rainLow, snow, back };
  });
  chk(wx.rain.precip === 1 && wx.rain.wet === 1 && wx.rain.ovc === 1 && wx.rainLow.precip === 0, 'orai: lietus – dalelės (Vid.), šlapios dangos, pilkas dangus; Žema – be dalelių', JSON.stringify(wx.rain) + JSON.stringify(wx.rainLow));
  chk(wx.snow.snow >= 4 && wx.snow.lawn === 1 && wx.snow.trees === 1 && wx.snow.grass === false, 'orai: žiema – sniegas ant stogų ir žemės, balta veja, sniegas medžiuose, be tankios žolės', JSON.stringify(wx.snow));
  chk(wx.back.precip === 0 && wx.back.snow === 0 && wx.back.wet === 0 && wx.back.ovc === 0, 'orai: grąžinus giedrą – be kritulių, sniego, šlapumo', JSON.stringify(wx.back));
  // išjungimas: p.site.env = false – kaimynų ir gatvės detalių nėra, klaidų nėra
  const off = await pg.evaluate(async () => { const A = N.App; A.p.site.env = false; A.commit(); await new Promise((r) => setTimeout(r, 400)); const n = A.v3.root.children.filter((o) => o.userData.part === 'gl-cars' || (o.userData.part === 'env-neighbors')).length; A.p.site.env = true; A.commit(); await new Promise((r) => setTimeout(r, 400)); return n; });
  chk(off === 0, 'p.site.env=false: kaimynų ir automobilių nėra');
  chk(A.log.err.length === 0, 'konsolėje klaidų nėra', A.log.err.slice(0, 3).join(' | '));
  await A.close();
  console.log(`GRAFIKA-L: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('GRAFIKA-L: lūžo – ' + e.message); process.exit(1); });
