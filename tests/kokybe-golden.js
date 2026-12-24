/* KOKYBĖ 6: auksiniai 3D vaizdai pagrindiniais kampais – kad grafika netyčia nepablogėtų (dingę šešėliai, juodos medžiagos,
   išnykęs stogas, apversta kamera ir pan.).
   Šablonai: jaukus-80, dviaukstis-180, klasika-mansarda. Kampai: „virsus“ (iš viršaus, visas namas), „pietryciai“ ir
   „siaures-vakarai“ (3/4 iš lauko), „pirmu“ (pirmu asmeniu didžiausiame kambaryje), „treciu“ (trečiu asmeniu ten pat).
   Laikas fiksuotas (2026-06-21 12:00), vaizdas mažinamas iki 480 px pločio ir lyginamas naršyklėje (canvas):
   krenta, jei skiriasi > 4 % taškų (kanalo skirtumas > 48) arba vidutinis skirtumas > 6.
   Žinomai blogi (KNOWN_BAD, veikėjas baldo pėdsake, kolona ant baldo / laiptų) – visada KRENTA su priežastimi, kol klaida neištaisyta;
   --write jų NEPERRAŠO (auksiniai vaizdai neįtvirtina klaidų).
   Tyčinis pakeitimas: node tests/kokybe-golden.js --write (perrašo tests/kokybe/golden/*.jpg; JPEG 0,85) + įrašas docs/reports/kokybe.md.
   Nesutapus – skirtumo vaizdas $OUT/kokybe-golden-<vardas>-diff.png. */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const R = L.checker('kokybe-golden');
const WRITE = process.argv.includes('--write');
const DIR = path.join(__dirname, 'kokybe', 'golden');
const OUT = process.env.OUT || path.join(require('os').tmpdir(), 'namas-test-out');
const TPLS = ['jaukus-80', 'dviaukstis-180', 'klasika-mansarda'];
const LIM = { frac: 0.04, mean: 6 };
// Žinomai blogi auksiniai vaizdai: jie įrašyti tik kaip atskaita, bet testas juos rodo kaip KRENTA, kol klaida neištaisyta
// (auksiniai vaizdai neturi įtvirtinti klaidų). Be šio sąrašo – automatinė patikra: pirmo / trečio asmens kadre veikėjas baldo pėdsake.
const KNOWN_BAD = { 'dviaukstis-180-treciu': 'veikėjas stovi valgomojo stale / kėdėse (V4 – atsiradimo vieta ne baldo viduje)' };
// Kolonos ant baldų ar laiptuose (kokybe-kolonos taisyklė) – tokio šablono vidaus vaizdai neįtvirtinami
const COL_BAD = () => { const p = N.App.p, G = N.G; for (const c of (p.supports || []).filter((x) => x.kind === 'column' && x.x != null)) { const h = (c.w || 30) / 2, pts = [[c.x - h, c.y - h], [c.x + h, c.y - h], [c.x + h, c.y + h], [c.x - h, c.y + h]]; const it = p.items.find((i) => (i.level === c.level || (i.level === c.level - 1 && N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs)) && N.ITEMS[i.cat] && !/^(rug|ceilingLight|pendant|mirror|towel)$/.test(N.ITEMS[i.cat].model || '') && (N.ITEMS[i.cat].stairs || N.itemDims(i).h >= 40) && (() => { const ip = G.itemPts(i, N.itemDims(i).w, N.itemDims(i).d); return pts.some((q) => G.inPoly(q, ip)) || ip.some((q) => G.inPoly(q, pts)); })()); if (it) return `kolona ${c.id} per „${it.cat}“`; } return ''; };
const FIG_IN_FURN = () => { const v = N.App.v3, w = v.walk, p = N.App.p; if (v.mode !== 'walk') return ''; const it = p.items.find((i) => i.level === w.level && N.ITEMS[i.cat] && !N.ITEMS[i.cat].stairs && !/^(rug|ceilingLight|pendant|mirror|towel)$/.test(N.ITEMS[i.cat].model || '') && N.itemDims(i).h >= 40 && N.G.inPoly([w.x, w.y], N.G.itemPts(i, N.itemDims(i).w + 40, N.itemDims(i).d + 40))); return it ? it.cat : ''; };

const SHOT = async () => { // visada 960 × 540 → 480 × 270: nepriklauso nuo sąsajos išdėstymo (2D langelis, skydeliai)
  const v = N.App.v3, r = v.renderer; v.dirty = true;
  if (v.sun && v.sun.shadow) v.sun.shadow.needsUpdate = true; /* saulės šešėlis atnaujinamas kas 0,7 s (e3-grafika _shadowSched) – kadras po kameros pasukimo be pasenusio šešėlio */
  for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
  const old = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), asp = v.cam.aspect;
  r.setPixelRatio(1); r.setSize(960, 540, false); v.cam.aspect = 960 / 540; v.cam.updateProjectionMatrix(); if (v.mode === 'walk') v._applyWalkCam();
  const c0 = document.createElement('canvas'); c0.width = 480; c0.height = 270;
  const fig = v._figPre ? v._figPre() : null;
  if (v.sun && v.sun.shadow) v.sun.shadow.needsUpdate = true;
  try { (v._renderMain ? v._renderMain() : v.renderer.render(v.scene, v.cam)); /* tikras kadro kelias su apdorojimu (SSAO, bloom, ACES, FXAA – e3-grafika.js _post) */ c0.getContext('2d').drawImage(r.domElement, 0, 0, 480, 270); } finally { if (fig) v.scene.remove(fig); r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); }
  return c0.toDataURL('image/jpeg', 0.85);
};
const DIFF = async ({ a, b }) => {
  const load = (u) => new Promise((r, j) => { const im = new Image(); im.onload = () => r(im); im.onerror = j; im.src = u; });
  const [A, B] = await Promise.all([load(a), load(b)]);
  if (Math.abs(A.width - B.width) > 4 || Math.abs(A.height - B.height) > 4) return { size: `${A.width}×${A.height} ≠ ${B.width}×${B.height}` }; // ±4 px – išdėstymo smulkmena, lyginama tame pačiame mastelyje
  const cv = document.createElement('canvas'); cv.width = A.width; cv.height = A.height; const x = cv.getContext('2d');
  x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, cv.width, cv.height).data;
  x.clearRect(0, 0, cv.width, cv.height); x.drawImage(B, 0, 0, cv.width, cv.height); const db = x.getImageData(0, 0, cv.width, cv.height);
  let bad = 0, sum = 0; const n = da.length / 4, dd = db.data;
  for (let i = 0; i < da.length; i += 4) {
    const d = Math.max(Math.abs(da[i] - dd[i]), Math.abs(da[i + 1] - dd[i + 1]), Math.abs(da[i + 2] - dd[i + 2]));
    sum += d; if (d > 48) { bad++; dd[i] = 255; dd[i + 1] = 0; dd[i + 2] = 255; } else { dd[i] = dd[i + 1] = dd[i + 2] = (da[i] + da[i + 1] + da[i + 2]) / 9 + 160; }
  }
  x.putImageData(db, 0, 0);
  return { frac: bad / n, mean: sum / n, img: cv.toDataURL('image/png') };
};

(async () => {
  const t0 = Date.now();
  fs.mkdirSync(DIR, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const A = await L.open({ viewport: { width: 1280, height: 800 }, fixedTime: '2026-06-21T12:00:00+03:00' });
  const pg = A.pg;
  await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap && N.Shell.swapped && !N.Shell.swapped()) N.Shell.setSwap(true); }); // 3D – didysis langas
  let wrote = 0;
  for (const id of TPLS) {
    await L.openTpl(pg, id);
    await pg.evaluate(() => { const v = N.App.v3; if (v.setQuality) v.setQuality('med'); });
    await pg.waitForFunction(() => !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {});
    const views = {
      virsus: () => { N.App.setCamType('top'); const v = N.App.v3; v.fitView(); v.orbit.theta = 0.62; v.orbit.phi = 0.35; v._applyOrbit(); },
      pietryciai: () => { N.App.setCamType('top'); const v = N.App.v3; v.fitView(); v.orbit.theta = 0.7; v.orbit.phi = 1.15; v._applyOrbit(); },
      'siaures-vakarai': () => { N.App.setCamType('top'); const v = N.App.v3; v.fitView(); v.orbit.theta = 0.7 + Math.PI; v.orbit.phi = 1.15; v._applyOrbit(); },
      pirmu: () => { const p = N.App.p, r = p.rooms.filter((x) => x.level === 0 && !N.isOutdoor(x)).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0], c = N.G.centroid(r.pts); N.App.setCamType('first', c); const w = N.App.v3.walk; w.yaw = 0.3; w.pitch = -0.08; },
      treciu: () => { const p = N.App.p, r = p.rooms.filter((x) => x.level === 0 && !N.isOutdoor(x)).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0], c = N.G.centroid(r.pts); N.App.setCamType('third', c); const w = N.App.v3.walk; w.yaw = 0.3; w.pitch = -0.05; },
    };
    /* P 17:50: „virsus“ kartais nespėja nusistovėti → laukti, kol kamera 3 matavimus iš eilės nejuda (≤ 5 s); kritimas kartojamas iki 2 kartų (geriausias) */
    const settle = async () => { let last = '', same = 0; for (let k = 0; k < 25 && same < 3; k++) { await pg.waitForTimeout(200); const c = await pg.evaluate(() => { const v = N.App.v3; if (v.mode === 'walk') v._applyWalkCam(); const q = (v.cam || v.camera).position; return [q.x, q.y, q.z].map((x) => x.toFixed(3)).join(','); }); same = c === last ? same + 1 : 0; last = c; } };
    const shoot = async (fn) => { for (let k = 0; k < 2; k++) { /* 2 k.: pirmas vaizdas po šablono atidarymo kartais lieka su ankstesne kamera */ await pg.evaluate(`(${fn.toString()})()`); await pg.waitForFunction(() => !N.App.v3._tw, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(700); await settle(); } await pg.waitForFunction(() => !N.App.v3._busy, null, { timeout: 20000 }).catch(() => {}); /* Išorės LOD (isore-lod.js) perskaičiuojamas tik kadre be _busy; GL-8 suliejimas (i2-gl-g-nasumas.js, _glMergeAt) – tik perpiešiant → kadrai, kol suliejimas baigtas */ await pg.evaluate(async () => { const v = N.App.v3, t0 = performance.now(); for (let i = 0; i < 3 || (v._glMergeAt && performance.now() - t0 < 6000); i++) { v.dirty = true; await new Promise((r) => requestAnimationFrame(r)); } for (let i = 0; i < 3; i++) { v.dirty = true; await new Promise((r) => requestAnimationFrame(r)); } }); return pg.evaluate(SHOT); };
    for (const [vn, fn] of Object.entries(views)) {
      let img = await shoot(fn);
      const name = `${id}-${vn}`, f = path.join(DIR, name + '.jpg');
      const inF = await pg.evaluate(FIG_IN_FURN), colB = /pirmu|treciu/.test(vn) ? await pg.evaluate(COL_BAD) : '';
      const bad = KNOWN_BAD[name] || (inF ? `veikėjas baldo „${inF}“ pėdsake (V4)` : '') || (colB ? `${colB} (kokybe-kolonos)` : '');
      if (bad) R.chk(false, `${name}: ŽINOMAI BLOGAS auksinis vaizdas – ${bad}; po pataisos: --write ir išimti iš KNOWN_BAD`, 'P');
      if (!WRITE && bad && fs.existsSync(f)) continue; /* žinomai blogas – jau pažymėtas; senas auksinis nelyginamas (dydis / turinys pasenę) */
      if (WRITE && bad && fs.existsSync(f)) { console.log(`  ${name}: NEPERRAŠYTA – taisyklės nepraeina (${bad}); paliktas senas auksinis`); continue; }
      if (WRITE || !fs.existsSync(f)) { fs.writeFileSync(f, Buffer.from(img.split(',')[1], 'base64')); wrote++; if (!WRITE) R.chk(false, `${name}: auksinio vaizdo nebuvo – įrašytas, patikrinkite akimis`, 'KOKYBE'); continue; }
      const gold = 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
      let d = await pg.evaluate(DIFF, { a: gold, b: img });
      const lim0 = vn === 'treciu' ? { frac: 0.06, mean: 9 } : LIM;
      for (let k = 0; k < 2 && !d.size && !(d.frac <= lim0.frac && d.mean <= lim0.mean); k++) { await pg.waitForTimeout(3000); /* apkrautoje mašinoje modeliai / tekstūros kraunasi vėliau */ const img2 = await shoot(fn), d2 = await pg.evaluate(DIFF, { a: gold, b: img2 }); console.log(`  ${name}: pakartota ${k + 1} – ${(d2.frac * 100).toFixed(2)} % (buvo ${(d.frac * 100).toFixed(2)} %)`); if (d2.frac < d.frac) { d = d2; img = img2; } }
      if (d.size) { R.chk(false, `${name}: vaizdo dydis pasikeitė (${d.size})`, 'P'); continue; }
      const lim = vn === 'treciu' ? { frac: 0.06, mean: 9 } : LIM; // trečiu asmeniu – figūros kvėpavimo animacija
      const ok = d.frac <= lim.frac && d.mean <= lim.mean;
      if (!ok) { fs.writeFileSync(path.join(OUT, `kokybe-golden-${name}-diff.png`), Buffer.from(d.img.split(',')[1], 'base64')); fs.writeFileSync(path.join(OUT, `kokybe-golden-${name}-dabar.jpg`), Buffer.from(img.split(',')[1], 'base64')); }
      R.chk(ok, `${name}: skiriasi ${(d.frac * 100).toFixed(2)} % taškų (≤ ${lim.frac * 100} %), vidutiniškai ${d.mean.toFixed(2)} (≤ ${lim.mean})`, 'P');
    }
  }
  R.chk(!A.log.err.length, `0 konsolės klaidų (yra ${A.log.err.length})`, 'P', A.log.err.slice(0, 3).join(' | '));
  if (WRITE) console.log(`įrašyta ${wrote} auksinių vaizdų į tests/kokybe/golden/`);
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-GOLDEN: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
