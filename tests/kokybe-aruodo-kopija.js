#!/usr/bin/env node
/* KOKYBĖ: ARUODO MATUOKLIS (BAIGTA „AR – Aruodo kopija ≥ 95 %“, savininkas 2026-12-23).
   Savininkas atkuria sunkiausius Aruodo namus nuo nulio: ≥ 95 % paspaudimų turi duoti tokį pat namą (±10 cm, su stogu, langais, fasadu);
   jei dalies padaryti NEĮMANOMA – 1 paspaudimas = 100 klaidų. Baldai / grafika nesvarbu.
   Specifikacijos: docs/aruodas/namai/*.json (rašo Aruodo kopijuotojas, FABLE-B); kol jų nėra – tests/kokybe/aruodas-pavyzdys/*.json.
   Formatas (cm, plano koordinatės – sienų ašys, y žemyn; žr. docs/aruodas/FORMATAS.md):
     { id, pavadinimas, saltinis,
       aukstai:   [{ lygis: 0, lubos: 270 }],                                   // lubų aukštis (aukšto aukštis), cm
       kambariai: [{ lygis: 0, tipas: 'living', pavadinimas, kontur: [[x, y], …] }], // 4 taškai ašimis – stačiakampis, kitaip – daugiakampis
       angos:     [{ lygis: 0, rusis: 'window' | 'door', x, y, plotis, aukstis }],   // (x, y) – angos vidurys ant sienos ašies
       laiptai:   [{ lygis: 0, tipas: 'stairs-straight', x, y }],                  // laiptų vidurys (N.ITEMS raktas)
       stogas:    { tipas: 'gable' | 'hip' | …, nuolydis: 35, kraigai: [{ a: [x, y], b: [x, y], z }] }, // kraigo galai su karnizu, z – nuo 0 a. grindų
       erkeriai / balkonai: [{ lygis, tipas: N.ITEMS raktas, x, y }],
       neimanoma: [{ kas: 'lenkta siena', paspaudimu: 1 }] }                       // kopijuotojo pažymėta – programoje padaryti negalima
   Matuoklis daro tai, ką darytų žmogus: tikri spustelėjimai, tempimai ir klaviatūra (kaip tests/scenarijai.js), N.* – tik būsenai skaityti
   ir ekrano koordinatėms. Kiekvienas žingsnis turi paspaudimų skaičių; žingsnio rezultatas lyginamas su specifikacija (±10 cm):
   geras → visi jo paspaudimai geri, blogas → blogi, neįmanomas (programa atmeta / nėra priemonės) → paspaudimai × 100 klaidų.
   Procentas = geri / (geri + blogi + 100 × neįmanomų paspaudimų).
   Ataskaita: docs/reports/aruodo-kopija.md (+ .json). Paleidimas: npm run test:aruodo-kopija  arba  node tests/kokybe-aruodo-kopija.js [id,…] */
const L = require('./kokybe/lib');
const fs = require('fs'), path = require('path');
const R = L.checker('kokybe-aruodo-kopija');
const TOL = 10, TOLX = TOL;
const ROOT = path.join(__dirname, '..');
const DIRS = [process.env.ARUODAS_DIR, path.join(ROOT, 'docs', 'aruodas', 'namai'), path.join(__dirname, 'kokybe', 'aruodas-pavyzdys')].filter(Boolean);
const ONLY = (process.argv[2] || '').split(',').filter(Boolean);
/* kritiko angų matomumo zondas – imamas iš jo testo, kad matas būtų tas pats (jei failo nėra – matomumas netikrinamas) */
const PROBE_SRC = (() => { try { return require('./kokybe/langai-probe.js'); } catch (e) { /* atsarginis – kritiko failas */ } try { const t = fs.readFileSync(path.join(__dirname, 'kritika-langai-matomi.js'), 'utf8'), a = t.indexOf('const PROBE = () => {'), b = t.indexOf('\n};\n', a); return a >= 0 && b > a ? t.slice(a + 'const PROBE = '.length, b + 2) : null; } catch (e) { return null; } })();

const loadSpecs = () => {
  for (const d of DIRS) {
    if (!fs.existsSync(d)) continue;
    const fsx = fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort();
    const fsy = fsx.filter((f) => f !== 'indeksas.json');
    if (fsy.length) return { dir: d, specs: fsy.map((f) => norm(Object.assign({ _f: f }, JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))))).filter((s) => !ONLY.length || ONLY.includes(s.id)) };
  }
  return { dir: null, specs: [] };
};
/** FABLE-B formatas „aruodas-namas/1“ (docs/aruodas/FORMATAS.md: levels, rooms, openings, stairs, roof, roofs, features – kaip N.App.p) → matuoklio laukai */
const norm = (j) => {
  if (!/^aruodas-namas/.test(j.format || '')) return j;
  return {
    id: j.id, pavadinimas: j.name, saltinis: j.type || '', sunku: j.hard || [], _fable: true,
    aukstai: (j.levels || []).map((l) => ({ lygis: l.idx, lubos: l.height, perdanga: l.slab })),
    kambariai: (j.rooms || []).map((r) => ({ lygis: r.level, tipas: r.type, pavadinimas: r.name, kontur: r.pts, floorZ: r.floorZ, ceilH: r.ceilH, outdoor: !!r.outdoor, void: !!r.void, dvigubas: !!r.doubleHeight })),
    angos: (j.openings || []).map((o) => ({ lygis: o.level, rusis: o.kind, x: o.x, y: o.y, plotis: o.w, aukstis: o.h, palange: o.kind === 'window' ? o.sill : undefined, tipas: o.type || o.style, kampas: o.corner || null })),
    laiptai: (j.stairs || []).map((t) => ({ lygis: t.level, tipas: t.cat, x: t.x, y: t.y, rot: t.rot, w: t.w, d: t.d })),
    stogas: j.roof ? { tipas: j.roof.type, nuolydis: j.roof.type === 'flat' ? null : j.roof.pitch, karnizas: j.roof.overhang, kraigas: j.roof.ridge, virsNuolydis: j.roof.upperPitch != null ? j.roof.upperPitch : null, parapetas: j.roof.parapet != null ? j.roof.parapet : null, danga: j.roof.cover || null, plokscDalys: (j.roofs || []).some((r) => /flat|terrace|green/.test(r.type || '')) } : null,
    stogai: j.roofs || [], ypatybes: j.features || [],
    sklypas: j.site || null, spec: { wallExt: j.wallExt, plinth: j.plinth, kita: j.neimanoma_kita || [] }, walkout: (j.features || []).some((x) => x.kind === 'walkout-basement'),
  };
};
/** ypatybės, kurių geometriją tikrina patalpų / angų / laiptų / stogo žingsniai (atskiro veiksmo nereikia) */
const PER_KITUS = new Set(['double-height', 'gallery', 'garage-floor', 'split-level', 'room-height', 'annex-levels', 'terrace-levels', 'octagon-room', 'angled-walls', 'diagonal-wall', 'chamfered-corners', 'rotated-wing', 'risalit', 'courtyard', 'enfilade', 'symmetry', 'mirror', 'passage', 'two-entrances', 'low-doors', 'corner-window', 'glass-wall', 'curved-windows', 'tower-windows', 'two-stairs', 'mixed-stairs', 'walkout-basement', 'half-hip', 'valley', 'mansard-slopes', 'a-frame', 'round-tower', 'curved-bay']);
/** ypatybės, kurių matuoklis nebando – lietuviški pavadinimai ataskaitai */
const NEB = { ramp: 'nuovaža / rampa', 'basement-garage-ramp': 'nuovaža į rūsio garažą', 'outside-stairs': 'lauko laiptai', 'high-plinth': 'aukštas cokolis', 'half-basement': 'pusrūsio aukštis virš žemės', 'wood-trim': 'medinės apdailos detalės', 'roof-to-wall-cladding': 'stogo danga ant sienų', 'gable-glazing': 'stiklintas frontonas', solar: 'saulės elektrinė', 'heat-pump': 'šilumos siurblys', 'retaining-wall': 'atraminė sienelė', 'no-windows-below-grade': 'draudimas langams po žeme', stove: 'krosnis / židinys', chimney: 'kaminas', 'roof-terrace': 'stogo terasa', 'roof-access': 'išėjimas ant stogo', cantilever: 'konsolė (ir jos apačios apdaila)', 'unfinished-attic': 'neįrengta palėpė', 'unfinished-room': 'neįrengta patalpa', 'low-attic': 'žema pastogė', 'sloped-ceiling': 'šlaitinės lubos', 'party-wall': 'bendra siena su kaimynu', 'party-wall-internal': 'vidinė bendra siena', 'neighbor-volume': 'kaimyno tūris', 'veranda-glazed': 'įstiklinta veranda', 'veranda-open': 'atvira veranda', 'skylight-strip': 'stoglangių juosta', clerestory: 'viršutinė langų juosta (clerestory)', 'thick-walls': 'storos sienos', 'garage-mezzanine': 'garažo antresolė', skylight: 'stoglangis be vietos apraše', dormer: 'stogelis be vietos apraše' };
/** Apskritimas (≥ 12 kampų, visi vienodu atstumu nuo centro ±3 %) – programoje forma „Apvalus kambarys“ (data-rsh="round") */
const circleOf = (pts) => { if (pts.length < 12) return null; const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length, d = pts.map((q) => Math.hypot(q[0] - cx, q[1] - cy)), m = d.reduce((a, b) => a + b, 0) / d.length; return d.every((x) => Math.abs(x - m) <= m * 0.03) ? { cx, cy, r: m } : null; };
const isRect = (pts) => pts.length === 4 && pts.every((a, i) => { const b = pts[(i + 1) % 4]; return a[0] === b[0] || a[1] === b[1]; });

async function build(pg, S) {
  /* aukštas cokolis: visų 1 a. kambarių floorZ vienodas ir ne 0 (FABLE-B ±0,00 – žemė) – programoje 1 a. grindys ±0,00, cokolis – „Cokolio aukštis“ (Išorė → Fasadas) */
  { const g0 = S.kambariai.filter((r) => (r.lygis || 0) === 0 && !r.outdoor && r.floorZ != null), F = g0.length ? g0[0].floorZ : 0;
    if (S._fable && F > 0 && g0.length === S.kambariai.filter((r) => (r.lygis || 0) === 0 && !r.outdoor).length && g0.every((r) => r.floorZ === F)) { S.cokolis = F; S.kambariai.forEach((r) => { if (r.floorZ != null) r.floorZ -= F; }); } }
  /* aukšta patalpa vieno aukšto name (P e37210c: aukšto aukštis iki 7 m): žmogus nustato aukšto aukštį = aukščiausios patalpos lubos, kitoms – žemesnės lubos */
  for (const A of S.aukstai || []) {
    const up = (S.aukstai || []).find((a) => a.lygis === (A.lygis || 0) + 1);
    const tall = S.kambariai.filter((r) => (r.lygis || 0) === (A.lygis || 0) && r.ceilH && r.ceilH > A.lubos && !r.dvigubas && !(up && r.ceilH >= A.lubos + (A.perdanga || 0) + up.lubos - 30));
    if (!tall.length) continue;
    const H = Math.max(...tall.map((r) => r.ceilH));
    S.kambariai.filter((r) => (r.lygis || 0) === (A.lygis || 0) && !r.outdoor && !r.void && !r.ceilH).forEach((r) => { r.ceilH = A.lubos; });
    A.lubos = H;
  }
  const st = { steps: [], good: 0, bad: 0, imp: 0, impRoom: 0, impOther: 0, clicks: 0 };
  let tool = null;
  const pause = (ms) => pg.waitForTimeout(ms);
  const scr = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
  /** žingsnis: fn() atlieka veiksmus ir grąžina paspaudimų skaičių; chk() → { ok, why, imp } */
  /* planas turi būti didelis vaizdas: kai kurie veiksmai (pvz. „Dvigubas aukštis“) perjungia 3D į didelį vaizdą – žmogus spaudžia „Apkeisti 2D ir 3D“ (#inSwap) */
  let extra = 0;
  const ensurePlan = async () => { const small = await pg.evaluate(() => { const r = N.App.plan.svg.getBoundingClientRect(); return r.width < window.innerWidth * 0.45; }); if (small && (await pg.isVisible('#inSwap'))) { await pg.click('#inSwap'); await pause(700); extra++; await fit(); } };
  const step = async (name, fn, chk) => {
    let n = 0, res;
    try { n = await fn(); n += extra; extra = 0; res = await chk(); } catch (e) {
      res = { ok: false, why: 'klaida: ' + e.message.split('\n')[0].slice(0, 120) }; n = n || 1; extra = 0;
      if (process.env.KOPIJA_SHOT && !st.shot) { st.shot = 1; await pg.screenshot({ path: path.join(process.env.KOPIJA_SHOT, `${S.id}-klaida.png`) }).catch(() => {}); }
      /* atsistatymas: dialogas / meniu uždaromas, grįžtama į planą – kitaip viena klaida sugriauna visus tolesnius žingsnius */
      try { for (let k = 0; k < 2; k++) { await pg.keyboard.press('Escape'); await pause(200); } await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d && d.open) d.close(); }); if (await pg.isVisible('#steps [data-step="plan"]')) { await pg.click('#steps [data-step="plan"]', { timeout: 4000 }); await pause(600); } tool = null; } catch (e2) { /* tęsiama */ }
    }
    st.clicks += n;
    if (res && res.impEl && !res.imp) { res.imp = true; res.notRoom = true; }
    const room = /kambarys|terasa/i.test(name) && !(res && res.notRoom); /* savininkas: „jei nepavyksta kambario pasidaryti – 1 paspaudimas kaip 100“ */
    if (res.imp) { st.imp += n; if (room) st.impRoom += n; else st.impOther += n; } else if (res.ok) st.good += n; else st.bad += n;
    st.steps.push({ name, n, ok: !!res.ok, imp: !!res.imp, room, why: res.why || '', oid: res.oid || null });
    return res;
  };
  const click = async (sel, wait = 450) => { await pg.waitForSelector(sel, { state: 'visible', timeout: 8000 }); await pg.click(sel, { timeout: 8000 }); await pause(wait); return 1; };
  const useTool = async (t) => { if (tool === t && (await pg.evaluate(() => N.App.plan.tool)) === t) return 0; await click(`#dock [data-tool="${t}"]`); tool = t; return 1; };
  /* taškas uždengtas (3D langelis, skydelis) – „Nutolinti“ (#zout), kaip žmogus; skaičiuojama */
  const visible = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(), X = r.left + pl.view.x + x * pl.view.s, Y = r.top + pl.view.y + y * pl.view.s; const e = document.elementFromPoint(X, Y); return !!e && (e === pl.svg || pl.svg.contains(e)); }, w);
  const ensureVis = async (...ws) => { for (let k = 0; k < 3; k++) { let ok = true; for (const w of ws) if (!(await visible(w))) { ok = false; break; } if (ok || !(await pg.isVisible('#zout'))) return; await pg.click('#zout'); await pause(300); extra++; } };
  const clickAt = async (w) => { await ensurePlan(); await ensureVis(w); const A = await scr(w); await pg.mouse.click(A[0], A[1]); await pause(450); return 1; };
  const drag = async (a, b) => { await ensurePlan(); await ensureVis(a, b); const A = await scr(a), B = await scr(b); await pg.mouse.move(A[0], A[1]); await pg.mouse.down(); await pg.mouse.move(B[0], B[1], { steps: 8 }); await pg.mouse.up(); await pause(500); return 1; };
  /* vaizdas: žmogus priartina tą vietą, kurioje braižo (ratukas – ne paspaudimas); kitaip toli nutolinus traukia prie kaimyninių kampų */
  let fitBB = null;
  /* programos „Talpinti“; jei specifikacijos kampai po skydeliais / už vaizdo – „Nutolinti“ (#zout), kaip žmogus (skaičiuojama) */
  const fit = async (bb) => {
    if (bb) fitBB = bb;
    await pg.evaluate(() => { const pl = N.App.plan; if (pl.fit) pl.fit(); }); await pause(200);
    for (let k = 0; k < 4 && fitBB; k++) {
      const ok = await pg.evaluate((b) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].every(([x, y]) => { const X = r.left + pl.view.x + x * pl.view.s, Y = r.top + pl.view.y + y * pl.view.s; const e = document.elementFromPoint(X, Y); return !!e && (e === pl.svg || pl.svg.contains(e)); }); }, fitBB);
      if (ok || !(await pg.isVisible('#zout'))) break;
      await pg.click('#zout'); await pause(300); extra++;
    }
  };
  const setLevel = async (l) => { if ((await pg.evaluate(() => N.App.level)) === l) return 0; await click(`#flist [data-lv="${l}"]`, 600); tool = null; return 1; };

  // 0) tuščias projektas
  await step('Naujas tuščias projektas', async () => {
    if (await pg.isVisible('#start [data-act="newblank"]')) { await click('#start [data-act="newblank"]', 900); }
    else { await pg.evaluate(() => { N.App.setProject(N.newProject(), true); N.App.showStart && N.App.showStart(false); }); }
    if (await pg.isVisible('#dlg[open]')) { await pg.keyboard.press('Escape'); await pause(300); }
    return 1;
  }, () => pg.evaluate(() => ({ ok: N.App.p.rooms.filter((r) => !N.isOutdoor(r)).length === 0 })));
  /* sklypo reljefas (šlaitas): Aplinka → „Reljefas“ → „Nuolydis“, aukščių skirtumas, kryptis */
  const DIRS = { north: 0, east: 90, south: 180, west: 270 };
  const toRelief = async () => { let n = 0; if (!(await pg.isVisible('#pb [data-extab="relief"]'))) n += await click('#steps [data-step="ext"]', 800); if (!(await pg.isVisible('[data-sslope]'))) n += await click('#pb [data-extab="relief"]', 600); tool = null; return n; };
  const toPlan = async () => { await click('#steps [data-step="plan"]', 800); tool = null; return 1; };
  /* sklypo dydis (žmogus pirma padidina sklypą – kitaip kambarys už ribos perkeliamas į sklypą) */
  if (S.sklypas && S.sklypas.w && S.sklypas.d) {
    await step(`Sklypas: ${S.sklypas.w / 100} × ${S.sklypas.d / 100} m`, async () => {
      const cur = await pg.evaluate(() => { const s = N.App.p.site || {}; return [s.w, s.d]; });
      if (Math.abs(cur[0] - S.sklypas.w) <= 1 && Math.abs(cur[1] - S.sklypas.d) <= 1) return 0;
      let n = 0; if (!(await pg.isVisible('#pb #f-sw'))) { n += await click('#steps [data-step="ext"]', 800); if (!(await pg.isVisible('#pb #f-sw')) && (await pg.isVisible('#pb [data-extab="site"]'))) n += await click('#pb [data-extab="site"]', 600); }
      for (const [id, v] of [['#pb #f-sw', S.sklypas.w], ['#pb #f-sd', S.sklypas.d]]) if (await pg.isVisible(id)) { await pg.fill(id, String(v / 100).replace('.', ',')); await pg.press(id, 'Tab'); await pause(500); n++; }
      n += await click('#steps [data-step="plan"]', 800); tool = null;
      return n;
    }, () => pg.evaluate(([w, d]) => { const s = N.App.p.site || {}; return { ok: Math.abs(s.w - w) <= 10 && Math.abs(s.d - d) <= 10, why: `sklypas ${s.w} × ${s.d} cm` }; }, [S.sklypas.w, S.sklypas.d]));
  }
  if (S.sklypas && S.sklypas.slope) {
    const sl = S.sklypas.slope;
    await step(`Sklypas: šlaitas ${sl.dz} cm į ${sl.dir}`, async () => {
      let n = await toRelief();
      n += await click('[data-sslope="slope"]', 700);
      if (await pg.isVisible('#f-rdz')) { await pg.evaluate((v) => { const e = document.querySelector('#f-rdz'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, sl.dz); await pause(600); n++; }
      if (DIRS[sl.dir] != null && (await pg.isVisible(`[data-rdir="${DIRS[sl.dir]}"]`)) && !(await pg.$(`[data-rdir="${DIRS[sl.dir]}"].on`))) n += await click(`[data-rdir="${DIRS[sl.dir]}"]`, 600);
      n += await toPlan();
      return n;
    }, () => pg.evaluate(([dz, dir]) => { const R = (N.App.p.site || {}).relief; return { ok: !!R && Math.abs(R.dz - dz) <= 10 && (dir == null || +R.dir === dir), why: R ? `reljefas ${R.key}, ${R.dz} cm, kryptis ${R.dir}` : 'reljefo nėra' }; }, [sl.dz, DIRS[sl.dir] == null ? null : DIRS[sl.dir]]));
  }
  if (S.cokolis) await step(`Cokolis ${S.cokolis} cm (1 a. grindys virš žemės)`, async () => {
    let n = 0; if (!(await pg.isVisible('#pb [data-act="czone"][data-z="plinth"]'))) { n += await click('#steps [data-step="ext"]', 800); if (await pg.isVisible('#pb [data-extab="fac"]')) n += await click('#pb [data-extab="fac"]', 600); }
    if (!(await pg.isVisible(`#pb [data-act="cplh"][data-id="${S.cokolis}"]`)) && (await pg.isVisible('#pb [data-act="czone"][data-z="plinth"]'))) { const v = await pg.evaluate(() => { const o = [...document.querySelectorAll('#pb [data-act="czone"][data-z="plinth"] option')].find((x) => x.value && x.value !== 'same'); return o ? o.value : null; }); if (v) { await pg.selectOption('#pb [data-act="czone"][data-z="plinth"]', v); await pause(600); n++; } }
    if (await pg.isVisible(`#pb [data-act="cplh"][data-id="${S.cokolis}"]`)) n += await click(`#pb [data-act="cplh"][data-id="${S.cokolis}"]`, 600);
    n += await click('#steps [data-step="plan"]', 800); tool = null;
    return n;
  }, () => pg.evaluate((F) => { const ex = N.App.p.exterior || {}; return { ok: Math.abs((+ex.plinthH || 45) - F) <= 10, why: `cokolis ${ex.plinthH || 45} cm${[45, 60, 80, 100, 120].includes(F) ? '' : ' (programoje tik 45 / 60 / 80 / 100 / 120)'}` }; }, S.cokolis));
  const all = S.kambariai.flatMap((r) => r.kontur), bb = [Math.min(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[0])), Math.max(...all.map((q) => q[1]))];
  const levels = [...new Set(S.kambariai.map((r) => r.lygis || 0).concat((S.aukstai || []).map((a) => a.lygis || 0)))].sort((a, b) => (a < 0) - (b < 0) || Math.abs(a) - Math.abs(b)); /* 1 a., aukštesni, tada rūsys (žmogus pradeda nuo 1 aukšto) */
  for (const l of levels) {
    // 1) aukštas
    if (l !== 0 && !(await pg.evaluate((l) => N.App.p.levels.some((x) => x.idx === l), l))) { /* laiptai jau galėjo sukurti aukštą (Aruodo C1) */
      await step(l > 0 ? `${l + 1} aukštas: „+ aukštas“` : 'Rūsys: „+ rūsys“', async () => {
        if (l < 0) await setLevel(Math.min(...(await pg.evaluate(() => N.App.p.levels.map((x) => x.idx)))));
        let n = await click(l > 0 ? '#addUp' : '#addDn', 900);
        if (await pg.isVisible('#dlg[open]')) { const b = (await pg.$('#dlg button[value="no"]')) || (await pg.$('#dlg button[value="blank"]')); /* „Pradėti tuščią“ – kambariai piešiami pagal specifikaciją */ if (b) { await b.click(); n++; } else { await pg.keyboard.press('Escape'); n++; } await pause(800); }
        tool = null; return n;
      }, () => pg.evaluate((l) => ({ ok: N.App.p.levels.some((x) => x.idx === l) && N.App.level === l, why: `aukštai ${N.App.p.levels.map((x) => x.idx).join(',')}, dabar ${N.App.level}` }), l));
    }
    /* aukšto sukurti negalima (pvz. > LEVEL_RANGE): žmogus jo kambarių padaryti negali – kiekvienas kambarys NEĮMANOMAS (1 tempimas × 100) */
    if (!(await pg.evaluate((l) => N.App.p.levels.some((x) => x.idx === l), l))) {
      const lim = await pg.evaluate(() => N.LEVEL_RANGE ? `${N.LEVEL_RANGE.min}…${N.LEVEL_RANGE.max}` : '?');
      for (const rm of S.kambariai.filter((r) => (r.lygis || 0) === l)) await step(`${l + 1} a.: kambarys „${rm.pavadinimas || rm.tipas}“`, async () => 1, async () => ({ ok: false, imp: true, why: `aukšto ${l + 1} sukurti negalima (aukštų ribos ${lim})` }));
      continue;
    }
    let n0 = await setLevel(l);
    { const P = S.kambariai.filter((r) => (r.lygis || 0) === l).flatMap((r) => r.kontur).concat((S.angos || []).filter((o) => (o.lygis || 0) === l).map((o) => [o.x, o.y])); await fit(P.length ? [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))] : bb); }
    /* aukštą sukūrė programa (pvz. laiptai – kopijuotas kontūras): žmogus ištrina nereikalingus kambarius (žymėti + Delete) */
    const specL = S.kambariai.filter((r) => (r.lygis || 0) === l).map((r) => r.kontur);
    const auto = await pg.evaluate(([l, specL, tol]) => { const m = (pts, sp) => Math.max(...sp.map((q) => Math.min(...pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1]))))) <= tol && pts.length === sp.length; return N.App.p.rooms.filter((r) => r.level === l && !N.isOutdoor(r) && !specL.some((sp) => m(r.pts, sp))).map((r) => ({ id: r.id, c: N.G.centroid(r.pts) })); }, [l, specL, TOL]);
    if (auto.length) await step(`${l + 1} a.: ištrinti programos sukurtą kontūrą (${auto.length} kamb.)`, async () => {
      let n = n0 + (await useTool('select')); n0 = 0;
      for (const r of auto) {
        /* taškas, kuriame plane – būtent šis kambarys (ne baldas, laiptai ar kitas kambarys); pažymėjus – Delete; patvirtinimas, jei klausia */
        const spots = await pg.evaluate((id) => { const A = N.App, pl = A.plan, rr = pl.svg.getBoundingClientRect(), q = A.p.rooms.find((x) => x.id === id), o = []; if (!q) return o; const bb = N.G.bbox(q.pts); for (let fy = 0.12; fy < 0.95; fy += 0.06) for (let fx = 0.12; fx < 0.95; fx += 0.06) { if (!N.G.inPoly([bb.x0 + bb.w * fx, bb.y0 + bb.h * fy], q.pts)) continue; const X = rr.left + pl.view.x + (bb.x0 + bb.w * fx) * pl.view.s, Y = rr.top + pl.view.y + (bb.y0 + bb.h * fy) * pl.view.s; const e = document.elementFromPoint(X, Y), g = e && e.closest('[data-k]'); if (g && g.dataset.k === 'r' && g.dataset.id === id) o.push([X, Y]); else if (!g && e && (e === pl.svg || pl.svg.contains(e))) o.push([X, Y]); } return o.slice(0, 6); }, r.id);
        let selOk = false;
        for (const sp of spots.length ? spots : [null]) { if (sp) { await pg.mouse.click(sp[0], sp[1]); await pause(400); } else await clickAt(r.c); n++; selOk = await pg.evaluate((id) => !!(N.App.sel && N.App.sel.kind === 'room' && N.App.sel.id === id), r.id); if (selOk) break; if (n > 8) break; }
        if (!selOk) continue;
        await pg.keyboard.press('Delete'); await pause(500); n++;
        if (await pg.isVisible('#dlg[open]')) { const ok = await pg.$('#dlg button[value="ok"], #dlg button[value="yes"], #dlg button[value="del"]'); if (ok) { await ok.click(); n++; await pause(400); } }
      }
      return n;
    }, () => pg.evaluate((ids) => { const L = N.App.p.rooms.filter((r) => ids.includes(r.id)); return { ok: L.length === 0, why: `liko ${L.length}${L.length ? ' (' + L.map((r) => `${r.name || r.type} ${r.type}${N.isSpace && N.isSpace(r) ? ' erdvė' : ''}`).join(', ') + ')' : ''}` }; }, auto.map((r) => r.id)));
    const A = (S.aukstai || []).find((x) => (x.lygis || 0) === l);
    if (A && A.perdanga != null) {
      await step(`${l + 1} a.: perdanga ${A.perdanga} cm`, async () => {
        const h = await pg.evaluate((l) => N.getLevel(N.App.p, l).slab, l);
        if (Math.abs((h || 0) - A.perdanga) <= 1) return 0;
        let n = n0 + (await useTool('select')); n0 = 0;
        if (!(await pg.isVisible('#pb #f-ls'))) n += await click(`#flist [data-lv="${l}"]`, 500);
        await pg.fill('#pb #f-ls', String(A.perdanga)); await pg.press('#pb #f-ls', 'Tab'); await pause(500); n++;
        return n;
      }, () => pg.evaluate(([l, h]) => { const x = N.getLevel(N.App.p, l).slab; return { ok: Math.abs((x || 0) - h) <= 1, why: `perdanga ${x} cm` }; }, [l, A.perdanga]));
    }
    if (A && A.lubos) {
      await step(`${l + 1} a.: lubų aukštis ${A.lubos} cm`, async () => {
        const h = await pg.evaluate((l) => N.getLevel(N.App.p, l).height, l);
        if (Math.abs(h - A.lubos) <= 1) return n0;
        let n = n0 + (await useTool('select'));
        if (!(await pg.isVisible('#pb #f-lh'))) n += await click(`#flist [data-lv="${l}"]`, 500);
        await pg.fill('#pb #f-lh', String(A.lubos)); await pg.press('#pb #f-lh', 'Tab'); await pause(500); n++;
        return n;
      }, () => pg.evaluate(([l, h]) => { const x = N.getLevel(N.App.p, l).height; return { ok: Math.abs(x - h) <= 1, why: `aukštis ${x} cm` }; }, [l, A.lubos]));
      n0 = 0;
    }
    // 2) kambariai
    const roomsL = S.kambariai.filter((r) => (r.lygis || 0) === l), outL = roomsL.filter((r) => r.outdoor || /^(terrace|patio|driveway|gravel|lawn|pool)$/.test(r.tipas));
    for (const rm of roomsL.filter((r) => !outL.includes(r)).concat(outL)) {
      const rect = isRect(rm.kontur), out = outL.includes(rm), circ = !out && circleOf(rm.kontur);
      if (out && l > 0) { /* stogo terasa virš žemesnio aukšto: programoje – stogo skydelis „Atvira dalis: terasa“ (data-exposed) */
        await step(`${l + 1} a.: „${rm.pavadinimas || rm.tipas}“ – atvira žemesnio aukšto stogo dalis kaip terasa`, async () => {
          let n = 0; if (!(await pg.isVisible('#pb [data-exposed]'))) { n += await click('#steps [data-step="ext"]', 800); if (await pg.isVisible('#pb [data-extab="roof"]')) n += await click('#pb [data-extab="roof"]', 600); }
          if (await pg.isVisible('#pb [data-exposed="terrace"]') && !(await pg.$('#pb [data-exposed="terrace"].on'))) n += await click('#pb [data-exposed="terrace"]', 700);
          n += await click('#steps [data-step="plan"]', 800); tool = null; await setLevel(l); await fit();
          return n;
        }, () => pg.evaluate(([l, sp]) => { const p = N.App.p, G = N.G, inner = (P) => { const b = G.bbox(P); let best = null; for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) { const q = [b.x0 + b.w * i / 20, b.y0 + b.h * j / 20]; if (!G.inPoly(q, P)) continue; const d = Math.min(...P.map((a, k) => G.proj(a, P[(k + 1) % P.length], q).d)); if (!best || d > best.d) best = { q, d }; } return best ? best.q : G.centroid(P); }, c = inner(sp) /* U / L terasa – taškas kontūro viduje, ne centras (NAUJI NAMAI 3) */, cov = p.rooms.some((r) => r.level === l && !N.isOutdoor(r) && N.G.inPoly(c, r.pts)), low = p.rooms.some((r) => r.level === l - 1 && N.G.inPoly(c, r.pts)); return { ok: p.roof.exposed === 'terrace' && !cov && low, why: `atvira dalis – ${p.roof.exposed || '?'}${cov ? ', uždengta kambariu' : ''}${low ? '' : ', po ja nėra žemesnio aukšto'}` }; }, [l, rm.kontur]));
        continue;
      }
      const have = await pg.evaluate(([l, sp, tol]) => { const r = N.App.p.rooms.find((r) => r.level === l && r.pts.length === sp.length && Math.max(...sp.map((q) => Math.min(...r.pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1]))))) <= tol); return r ? r.type : null; }, [l, rm.kontur, TOL]);
      if (have && (!rm.tipas || have === rm.tipas || rm.void)) { st.steps.push({ name: `${l + 1} a.: kambarys „${rm.pavadinimas || rm.tipas}“ – jau sukurtas programos (pvz. tuštuma virš dvigubo aukščio)`, n: 0, ok: true, why: have }); continue; }
      const before = await pg.evaluate((l) => N.App.p.rooms.filter((r) => r.level === l).map((r) => r.id), l);
      await step(`${l + 1} a.: kambarys „${rm.pavadinimas || rm.tipas}“ (${rect ? 'stačiakampis' : rm.kontur.length + ' kampų'})`, async () => {
        let n = n0; n0 = 0;
        if (out && !(await pg.isVisible('#dock [data-tool="zone"]'))) { n += await click('#steps [data-step="ext"]', 800); tool = null; }
        n += await useTool(out ? (rect ? 'zone' : 'zonepoly') : rect || circ ? 'room' : 'poly');
        const chip = out ? 'zt' : 'rt';
        if (rm.tipas && (await pg.$(`#pb [data-${chip}="${rm.tipas}"]`)) && !(await pg.$(`#pb [data-${chip}="${rm.tipas}"].on`))) n += await click(`#pb [data-${chip}="${rm.tipas}"]`, 250);
        if (circ) { /* „Apvalus kambarys“: forma + tempimas per apibrėžtą kvadratą (programa daro lygaus ploto daugiakampį) */
          if (await pg.isVisible('#pb [data-rsh="round"]')) { if (!(await pg.$('#pb [data-rsh="round"].on'))) n += await click('#pb [data-rsh="round"]', 300); }
          n += await drag([circ.cx - circ.r, circ.cy - circ.r], [circ.cx + circ.r, circ.cy + circ.r]);
          if (await pg.isVisible('#pb [data-rsh="rect"]')) n += await click('#pb [data-rsh="rect"]', 250);
        } else if (rect) { const xs = rm.kontur.map((q) => q[0]), ys = rm.kontur.map((q) => q[1]); n += await drag([Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]); }
        else { for (const q of rm.kontur) n += await clickAt(q); await pg.keyboard.press('Enter'); await pause(500); n++; }
        /* tipas: nupiešus kambarys pažymėtas – skydelyje „Kokia patalpa“ (data-settype), jei programa parinko kitą */
        if (rm.tipas) { const t = await pg.evaluate((before) => { const r = N.App.p.rooms.find((q) => !before.includes(q.id) && q.level === N.App.level); return r ? r.type : null; }, before); if (t && t !== rm.tipas && (await pg.isVisible(`#pb [data-settype="${rm.tipas}"]`))) n += await click(`#pb [data-settype="${rm.tipas}"]`, 400); }
        /* split-level / garažas: grindų lygis (patalpos skydelis „Grindų lygis, cm“), lubų aukštis („Lubų aukštis“) */
        const id = await pg.evaluate((before) => { const r = N.App.p.rooms.find((q) => !before.includes(q.id) && q.level === N.App.level); return r ? r.id : null; }, before);
        if (id && rm.floorZ != null) { const need = await pg.evaluate(([id, z]) => { const p = N.App.p, r = p.rooms.find((q) => q.id === id), lz = N.levelZ(p, r.level), cur = N.Arch ? N.Arch.floorOff(p, r) : 0; return Math.abs(lz + cur - z) > 1 ? Math.round(z - lz) : null; }, [id, rm.floorZ]); if (need != null && (await pg.isVisible('#pb #f-flooroff'))) { await pg.fill('#pb #f-flooroff', String(need)); await pg.press('#pb #f-flooroff', 'Tab'); await pause(500); n++; } }
        const dbl = id && rm.ceilH && (rm.dvigubas || (await pg.evaluate(([id, h, up]) => { const p = N.App.p, r = p.rooms.find((q) => q.id === id), L = N.getLevel(p, r.level); return up != null && h >= L.height + (L.slab || 0) + up - 30; }, [id, rm.ceilH, ((S.aukstai || []).find((a) => a.lygis === (rm.lygis || 0) + 1) || {}).lubos ?? null]))); /* dvigubas aukštis – tik kai virš yra aukštas ir lubos siekia jo perdangą */
        if (dbl) { if (await pg.isVisible('#pb [data-arch="dbl1"]')) { n += await click('#pb [data-arch="dbl1"]', 900); } }
        else if (id && rm.ceilH) { const need = await pg.evaluate(([id, h]) => { const p = N.App.p, r = p.rooms.find((q) => q.id === id); return Math.abs(N.roomCeilH(p, r) - h) > 1; }, [id, rm.ceilH]); if (need && !(await pg.isVisible('#pb #f-ceilh')) && (await pg.$('#pb #f-ceilh')) && (await pg.isVisible('#us-ver [data-usver="builder"]'))) { n += await click('#us-ver [data-usver="builder"]', 700); /* patalpos lubų aukštis – tik statybininko versijoje */ } if (need && (await pg.isVisible('#pb #f-ceilh'))) { await pg.fill('#pb #f-ceilh', String(rm.ceilH)); await pg.press('#pb #f-ceilh', 'Tab'); await pause(500); n++; } }
        return n;
      }, () => pg.evaluate(([l, before, sp, tol, tipas, fz, ch, dv]) => {
        const G = N.G, nw = N.App.p.rooms.filter((r) => r.level === l && !before.includes(r.id));
        if (!nw.length) return { ok: false, imp: true, why: 'kambarys nesukurtas (programa atmetė' + (((document.querySelector('#toast') || {}).textContent || '').trim() ? ': „' + document.querySelector('#toast').textContent.trim().replace(/Gerai$|Atšaukti$/, '').slice(0, 140) + '“' : '') + ')' };
        // tikslumas: kiekvienas specifikacijos kampas turi kambario kampą ±tol ir atvirkščiai; plotas ±2 %
        /* atstumas tarp kontūrų: stačiakampiams – kampas su kampu; lenktiems (≥ 8 kampų) – taškas iki kito kontūro kraštinės (Hausdorff), nes programa daro kitą kampų skaičių */
        const segD = (q, P) => Math.min(...P.map((a, i) => G.proj(a, P[(i + 1) % P.length], q).d));
        const best = nw.map((r) => { const curved = sp.length >= 8 || r.pts.length >= 8; const d1 = Math.max(...sp.map((q) => curved ? segD(q, r.pts) : Math.min(...r.pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1]))))), d2 = Math.max(...r.pts.map((p) => curved ? segD(p, sp) : Math.min(...sp.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))))); return { r, d: Math.max(d1, d2) }; }).sort((a, b) => a.d - b.d)[0];
        const a0 = G.absArea(sp), a1 = G.absArea(best.r.pts), okT = !tipas || best.r.type === tipas, p = N.App.p;
        const z = N.levelZ(p, best.r.level) + (N.Arch ? N.Arch.floorOff(p, best.r) : 0), okZ = fz == null || Math.abs(z - fz) <= tol;
        const L0 = N.getLevel(p, best.r.level), L1 = N.getLevel(p, best.r.level + 1), dblW = ch && ((dv) || (L1 && ch >= L0.height + (L0.slab || 0) + L1.height - 30)), c = dblW ? (N.Arch && N.Arch.isDbl(p, best.r) ? L0.height + (L0.slab || 0) + N.getLevel(p, best.r.level + 1).height : N.roomCeilH(p, best.r)) : N.roomCeilH(p, best.r), okC = !ch || Math.abs(c - ch) <= tol;
        const impC = !okC && ch && !dblW && ch > L0.height + tol; /* aukštesnės už aukštą patalpos lubos – programoje „Lubų aukštis“ ≤ aukšto aukščio */
        const needOff = fz == null ? 0 : fz - N.levelZ(p, best.r.level), impZ = !okZ && (needOff < (best.r.level > 0 ? 0 : -150) - tol || needOff > 150 + tol); /* „Grindų lygis“ leidžia −150…+150 (viršutiniuose aukštuose 0…+150) – kitokio kambario padaryti negalima */
        return { ok: best.d <= tol && Math.abs(a1 - a0) <= a0 * 0.02 && okT && okZ && okC, imp: impZ, impEl: impC, why: (impC ? `lubos ${ch} cm aukštesnės už aukštą (${L0.height}) – programoje negalima; ` : '') + (impZ ? `grindų lygis ${Math.round(needOff)} cm aukšto atžvilgiu – programoje galima tik ${best.r.level > 0 ? '0…+150' : '−150…+150'}; ` : '') + `kampų nuokrypis ${Math.round(best.d)} cm, plotas ${(a1 / 1e4).toFixed(2)} / ${(a0 / 1e4).toFixed(2)} m²${okT ? '' : `, tipas ${best.r.type} ≠ ${tipas}`}${okZ ? '' : `, grindys ${Math.round(z)} ≠ ${fz} cm`}${okC ? '' : `, lubos ${Math.round(c)} ≠ ${ch} cm`}` };
      }, [l, before, rm.kontur, TOL, rm.tipas || null, rm.floorZ == null ? null : rm.floorZ, rm.ceilH || null, !!rm.dvigubas]));
    }
    if (l < 0 && S.walkout) await step('Rūsio išėjimas į kiemą (žemoje pusėje)', async () => { let n = await toRelief(); if (await pg.isVisible('#f-swo') && !(await pg.isChecked('#f-swo'))) { await pg.click('#f-swo'); await pause(700); n++; } n += await toPlan(); await setLevel(l); return n; }, () => pg.evaluate(() => ({ ok: !!(N.App.p.site || {}).walkout, why: (N.App.p.site || {}).walkout ? '' : 'neįjungta (reikia nuolydžio)' })));
    if (outL.length && (await pg.isVisible('#steps [data-step="plan"]')) && !(await pg.isVisible('#dock [data-tool="room"]'))) { await click('#steps [data-step="plan"]', 800); tool = null; st.clicks++; st.good++; }
    // 3) laiptai
    for (const s of (S.laiptai || []).filter((x) => (x.lygis || 0) === l)) {
      await step(`${l + 1} a.: laiptai ${s.tipas}`, async () => {
        let n = await useTool('stairs');
        n += await click(`#pb [data-cat="${s.tipas}"]`, 400);
        n += await clickAt([s.x, s.y]);
        await pg.keyboard.press('Escape'); await pause(400); n++; tool = null;
        return n;
      }, () => pg.evaluate(([l, s, tol]) => {
        const it = N.App.p.items.filter((i) => i.level === l && i.cat === s.tipas).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
        if (!it) return { ok: false, imp: !N.ITEMS[s.tipas], why: N.ITEMS[s.tipas] ? 'laiptai nepadėti' : `laiptų tipo ${s.tipas} nėra` };
        const d = Math.hypot(it.x - s.x, it.y - s.y); return { ok: d <= tol, why: `nuokrypis ${Math.round(d)} cm (padėta ${Math.round(it.x)}; ${Math.round(it.y)}, pasukta ${it.rot || 0}°)` };
      }, [l, s, TOL]));
      /* matmenys (NAUJI NAMAI 3): programa ilgį parenka pagal aukšto aukštį – žmogus pažymi laiptus ir įrašo plotį / ilgį (#f-iw / #f-id) */
      if (s.w || s.d) {
        const c1 = await pg.evaluate(([l, s]) => { const i = N.App.p.items.filter((q) => q.level === l && q.cat === s.tipas).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; if (!i) return null; const dm = N.itemDims ? N.itemDims(i) : { w: i.w, d: i.d }; return { x: i.x, y: i.y, w: dm.w || i.w, d: dm.d || i.d }; }, [l, s]);
        if (c1 && ((s.w && Math.abs(c1.w - s.w) > 2) || (s.d && Math.abs(c1.d - s.d) > 2))) await step(`${l + 1} a.: laiptų matmenys ${s.w || '–'}×${s.d || '–'}`, async () => {
          let n = await useTool('select'); const A0 = await scr([c1.x, c1.y]); await pg.mouse.click(A0[0], A0[1]); await pause(400); n++;
          for (const [q, v] of [['#f-iw', s.w], ['#f-id', s.d]]) if (v && (await pg.isVisible(q))) { await pg.fill(q, String(v)); await pg.press(q, 'Tab'); await pause(500); n++; }
          await pg.keyboard.press('Escape'); await pause(300); return n;
        }, () => pg.evaluate(([l, s]) => { const i = N.App.p.items.filter((q) => q.level === l && q.cat === s.tipas).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; if (!i) return { ok: false, why: 'laiptų nėra' }; const dm = N.itemDims ? N.itemDims(i) : { w: i.w, d: i.d }; const w = dm.w || i.w, d = dm.d || i.d; return { ok: (!s.w || Math.abs(w - s.w) <= 10) && (!s.d || Math.abs(d - s.d) <= 10), why: `${Math.round(w)}×${Math.round(d)} / ${s.w || '–'}×${s.d || '–'} cm` }; }, [l, s]));
      }
      /* pataisa: programa pritraukia prie sienos / pasuka – žmogus pasuka (r), perjungia judinimo režimą (2 spustelėjimai) ir tempia; jei nepavyksta – Shift + rodyklės (10 cm) */
      const cur = () => pg.evaluate(([l, s]) => { const i = N.App.p.items.filter((q) => q.level === l && q.cat === s.tipas).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; return i ? { x: i.x, y: i.y, rot: i.rot || 0 } : null; }, [l, s]);
      const c0 = await cur(), rotBad = (c) => s.rot != null && ((((c.rot - s.rot) % 360) + 360) % 360) !== 0;
      if (c0 && (Math.hypot(c0.x - s.x, c0.y - s.y) > TOL || rotBad(c0))) {
        await step(`${l + 1} a.: laiptų pataisa (pasukti / perkelti)`, async () => {
          let n = await useTool('select');
          const A0 = await scr([c0.x, c0.y]); await pg.mouse.click(A0[0], A0[1]); await pause(100); await pg.mouse.click(A0[0], A0[1]); await pause(400); n += 2;
          for (let k = 0; k < 3 && rotBad(await cur()); k++) { await pg.keyboard.press('r'); await pause(350); n++; }
          let c = await cur();
          if (Math.hypot(c.x - s.x, c.y - s.y) > TOL) { const P = await scr([c.x, c.y]), Q = await scr([s.x, s.y]); await pg.mouse.move(P[0], P[1]); await pg.mouse.down(); await pg.mouse.move(Q[0], Q[1], { steps: 10 }); await pg.mouse.up(); await pause(500); n++; c = await cur(); }
          for (let k = 0, still = 0; k < 40 && still < 3 && Math.hypot(c.x - s.x, c.y - s.y) > TOL; k++) { const c1 = c; const dx = s.x - c.x, dy = s.y - c.y, key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp'); await pg.keyboard.press((Math.max(Math.abs(dx), Math.abs(dy)) >= 10 ? 'Shift+' : '') + key); await pause(120); n++; c = await cur(); still = c.x === c1.x && c.y === c1.y ? still + 1 : 0; }
          await pg.keyboard.press('Escape'); await pause(300);
          return n;
        }, async () => { const c = await cur(); const d = Math.hypot(c.x - s.x, c.y - s.y); return { ok: d <= TOL && !rotBad(c), why: `po pataisos (${Math.round(c.x)}; ${Math.round(c.y)}), ${c.rot}°` }; });
      }
    }
    // 4) angos
    for (const o of (S.angos || []).filter((x) => (x.lygis || 0) === l)) {
      const kind = o.rusis === 'door' ? 'door' : 'window';
      const before = await pg.evaluate((l) => N.App.p.openings.filter((x) => x.level === l).map((x) => x.id), l);
      await step(`${l + 1} a.: ${kind === 'door' ? 'durys' : 'langas'} ${o.plotis || ''}×${o.aukstis || ''} ties (${o.x}; ${o.y})`, async () => {
        let n = await useTool(kind);
        if (kind === 'door' && o.tipas && !(await pg.$('#pb [data-dt]')) && (await pg.evaluate((t) => !!N.DOOR_TYPES[t] || t === 'arka' || t === 'opening', o.tipas))) { await click('#dock [data-tool="door"]', 350); n++; } /* po padėjimo skydelis rodo padėtas duris – įrankio mygtukas grąžina tipų sąrašą */
        if (kind === 'door' && o.tipas && (await pg.$(`#pb [data-dt="${o.tipas}"]`)) && !(await pg.$(`#pb [data-dt="${o.tipas}"].on`))) n += await click(`#pb [data-dt="${o.tipas}"]`, 250);
        n += await clickAt([o.x, o.y]);
        const id = await pg.evaluate(([l, before]) => { const x = N.App.p.openings.find((q) => q.level === l && !before.includes(q.id)); return x ? x.id : null; }, [l, before]);
        if (!id) { if (process.env.KOPIJA_SHOT) { const P = await scr([o.x, o.y]); await pg.screenshot({ path: path.join(process.env.KOPIJA_SHOT, `${S.id}-${l}-${o.x}-${o.y}.png`) }); console.log('   kadras', o.x, o.y, '→ ekrane', P.map(Math.round), 'įrankis', await pg.evaluate(() => N.App.plan.tool), 'lygis', await pg.evaluate(() => N.App.level), 'toast', await pg.evaluate(() => (document.querySelector('#toast') || {}).textContent || '')); } return n; }
        const need = await pg.evaluate(([id, o]) => { const x = N.App.p.openings.find((q) => q.id === id); return { w: o.plotis && Math.abs(x.w - o.plotis) > 1, h: o.aukstis && Math.abs(x.h - o.aukstis) > 1 }; }, [id, o]);
        if (need.w || need.h) {
          if (!(await pg.isVisible('#pb #f-ow'))) { n += await useTool('select'); n += await clickAt([o.x, o.y]); }
          if (need.w && (await pg.isVisible('#pb #f-ow'))) { await pg.fill('#pb #f-ow', String(o.plotis)); await pg.press('#pb #f-ow', 'Tab'); await pause(350); n++; }
          if (need.h && (await pg.isVisible('#pb #f-oh'))) { await pg.fill('#pb #f-oh', String(o.aukstis)); await pg.press('#pb #f-oh', 'Tab'); await pause(350); n++; }
        }
        if (o.palange != null && (await pg.evaluate(([id, v]) => Math.abs(N.App.p.openings.find((q) => q.id === id).sill - v) > 1, [id, o.palange]))) {
          if (!(await pg.isVisible('#pb #f-os'))) { n += await useTool('select'); n += await clickAt([o.x, o.y]); }
          if (await pg.isVisible('#pb #f-os')) { await pg.fill('#pb #f-os', String(o.palange)); await pg.press('#pb #f-os', 'Tab'); await pause(350); n++; }
        }
        return n;
      }, () => pg.evaluate(([l, before, o, kind, tol]) => {
        const x = N.App.p.openings.filter((q) => q.level === l && !before.includes(q.id) && q.kind === kind).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
        if (!x) return { ok: false, why: 'anga nesukurta' + (((document.querySelector('#toast') || {}).textContent || '').trim() ? ' („' + document.querySelector('#toast').textContent.trim().replace(/Gerai$|Atšaukti$/, '').slice(0, 140) + '“)' : '') };
        const d = Math.hypot(x.x - o.x, x.y - o.y), dw = o.plotis ? Math.abs(x.w - o.plotis) : 0, dh = o.aukstis ? Math.abs(x.h - o.aukstis) : 0, ds = o.palange != null ? Math.abs((x.sill || 0) - o.palange) : 0;
        const tooBig = (o.plotis && N.WIN_MAX && kind === 'window' && o.plotis > N.WIN_MAX.w) || (o.aukstis && N.WIN_MAX && o.aukstis > N.WIN_MAX.h);
        const okT = o.tipas === 'arka' ? x.type === 'opening' && !!x.arch /* programa arką saugo kaip angą su arch: true (app.js) */ : !(o.tipas && /^(garage|opening)$/.test(o.tipas)) || x.type === o.tipas;
        /* kritikas 2: kampinis langas – prie specifikacijos kampo (±60 cm) turi būti kampinis stiklinimas: Išorės „cornerwin“ arba angos abiejose kampo sienose, liečiančios kampą */
        let okK = true, whyK = '';
        if (o.kampas) { const [cx, cy] = o.kampas, A = ((N.App.p.exterior || {}).arch || []).some((a) => a.type === 'cornerwin' && a.a && Math.hypot(a.a[0] - cx, a.a[1] - cy) <= 60 + (a.w || 0));
          const touch = N.App.p.openings.filter((q) => (q.level || 0) === l && q.kind === 'window' && Math.hypot(q.x - cx, q.y - cy) <= (q.w || 0) / 2 + 30);
          okK = A || touch.length >= 2; if (!okK) whyK = `, kampinio lango kampe (${cx}; ${cy}) nėra (${touch.length ? touch.length + ' anga prie kampo' : 'langas ne prie kampo'})`; } return { oid: x.id, ok: d <= tol && dw <= tol && dh <= tol && ds <= tol && okT && okK, imp: !!tooBig && (dw > tol || dh > tol), why: `vieta ±${Math.round(d)} cm, plotis ${x.w}${o.plotis ? '/' + o.plotis : ''}, aukštis ${x.h}${o.aukstis ? '/' + o.aukstis : ''}${o.palange != null ? `, palangė ${x.sill}/${o.palange}` : ''}${okT ? '' : `, tipas ${x.type} ≠ ${o.tipas}`}${whyK}` };
      }, [l, before, o, kind, TOL]));
    }
  }
  // 5) stogas
  if (S.stogas) {
    const sg = S.stogas; sg.dalys = (S.stogai || []).flatMap((rf) => S.kambariai.filter((r) => (rf.rooms || []).includes(r.pavadinimas)).map((r) => r.kontur));
    await step(`Stogas: ${sg.tipas}${sg.nuolydis ? ', ' + sg.nuolydis + '°' : ''}`, async () => {
      let n = 0;
      if (!(await pg.evaluate((t) => !!N.ROOF_TYPES[t], sg.tipas))) return 1; /* tokio stogo tipo programoje nėra – neįmanomas elementas */
      if (!(await pg.isVisible(`#pb [data-roof="${sg.tipas}"]`))) { n += await click('#steps [data-step="ext"]', 700); if (await pg.isVisible('#pb [data-extab="roof"]')) n += await click('#pb [data-extab="roof"]', 500); }
      if (!(await pg.$(`#pb [data-roof="${sg.tipas}"].on`))) n += await click(`#pb [data-roof="${sg.tipas}"]`, 900);
      if (sg.tipas === 'mansard' && sg.nuolydis && (await pg.isVisible('#pb #f-mlow'))) {
        for (const [q, v] of [['#pb #f-mlow', sg.nuolydis], ['#pb #f-mup', sg.virsNuolydis], ['#pb #f-mh1', sg.virsNuolydis != null ? 0 : null]]) { if (v == null || !(await pg.isVisible(q))) continue; const cur = +(await pg.inputValue(q)); if (Math.abs(cur - v) > 0.5) { await pg.fill(q, String(v)); await pg.press(q, 'Tab'); await pause(700); n++; } } /* mansardos šlaitai: apatinis, viršutinis, lūžis automatiškai (NAUJI NAMAI 7) */
      } /* mansarda – apatinio šlaito laukas (roofui.js), ne bendras slankiklis */
      else if (sg.nuolydis && (await pg.isVisible('#pb #f-pitch'))) { const cur = +(await pg.inputValue('#pb #f-pitch')); if (Math.abs(cur - sg.nuolydis) > 0.5) { await pg.evaluate((v) => { const e = document.querySelector('#pb #f-pitch'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, sg.nuolydis); await pause(800); n++; } }
      if (sg.karnizas != null && !/^(flat|terrace|green)$/.test(sg.tipas) && (await pg.isVisible('#pb #f-over'))) { const cur = +(await pg.inputValue('#pb #f-over')); if (Math.abs(cur - sg.karnizas) > 1) { await pg.evaluate((v) => { const e = document.querySelector('#pb #f-over'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, sg.karnizas); await pause(700); n++; } }
      if (sg.kraigas) { const dir = await pg.evaluate(() => { try { const m = N.RoofGeo.model(N.App.p), r = m.roofs.find((q) => q.id === 'main') || m.roofs[0], L = ((r && r.lines) || {}).ridge || []; const k = L.sort((a, b) => Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) - Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]))[0]; return k ? (Math.abs(k.b[0] - k.a[0]) >= Math.abs(k.b[1] - k.a[1]) ? 'x' : 'y') : null; } catch (e) { return null; } });
        if (dir && dir !== sg.kraigas) { for (const id of ['across', 'along']) { if (await pg.isVisible(`#pb [data-act="ridge-dir"][data-id="${id}"]`)) { n += await click(`#pb [data-act="ridge-dir"][data-id="${id}"]`, 700); break; } } } }
      return n;
    }, () => pg.evaluate(([sg, tol]) => {
      const p = N.App.p; let impR = false; if (!N.ROOF_TYPES[sg.tipas]) return { ok: false, imp: true, why: `stogo tipo ${sg.tipas} nėra` };
      let why = `tipas ${p.roof.type}`, ok = p.roof.type === sg.tipas;
      let m = null; try { m = N.RoofGeo.model(p); } catch (e) { /* */ }
      const faces = m ? m.roofs.flatMap((r) => r.faces || []) : [], pit = faces.length ? Math.max(...faces.map((f) => f.pitch || 0)) : null;
      let pit3 = pit;
      if (sg.tipas === 'mansard') { /* nuolydis iš 3D (tik mansarda) (mansarda – senas modelis be faces): stačiausias šlaitas spinduliais per 1 a. plotą */
        const v = N.App.v3, T = THREE, rc = new T.Raycaster(), objs = []; v.root.updateMatrixWorld(true); v.root.traverse((o) => { if (!o.isMesh) return; let ok2 = o.visible || (o.userData && o.userData.glMerged); for (let q = o.parent; ok2 && q; q = q.parent) ok2 = q.visible; if (!ok2) return; for (let q = o; q; q = q.parent) { if (/^roof/.test((q.userData || {}).stage || '')) { objs.push(o); break; } } });
        const R0 = p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r)), b0 = N.G.bbox(R0.flatMap((r) => r.pts)); const ps = [];
        for (let x = b0.x0 - 40; x < b0.x1 + 40; x += 20) for (let y = b0.y0 - 40; y < b0.y1 + 40; y += 20) { rc.set(new T.Vector3(x / 100, 60, y / 100), new T.Vector3(0, -1, 0)); rc.far = 80; const h = rc.intersectObjects(objs, false).find((q) => q.face); if (h) { /* 20 cm tinklelis su karnizu – mansardos statusis šlaitas plane siauras */ const nW = h.face.normal.clone().transformDirection(h.object.matrixWorld); ps.push(Math.acos(Math.min(1, Math.abs(nW.y))) * 180 / Math.PI); } }
        const ps2 = ps.filter((x) => x < 85); if (ps2.length) pit3 = Math.max(...ps2); } /* stačiausias šlaitas (mansardos apatinis siauras plane) */
      if (sg.nuolydis) { why += `, nuolydis ${pit3 != null ? Math.round(pit3) : '?'}° / ${sg.nuolydis}°${pit3 !== pit ? ' (3D)' : ''}`; ok = ok && pit3 != null && Math.abs(pit3 - sg.nuolydis) <= (pit3 !== pit ? 4 : 1); }
      if (sg.karnizas != null && !/^(flat|terrace|green)$/.test(sg.tipas)) { const ov = p.roof.overhang; why += `, karnizas ${ov} / ${sg.karnizas} cm`; ok = ok && Math.abs(ov - sg.karnizas) <= tol; } /* plokščiam stogui karnizo lauko sąsajoje nėra (NAUJI NAMAI 4) */
      if (sg.kraigas && m) { const r = m.roofs.find((q) => q.id === 'main') || m.roofs[0], L = ((r && r.lines) || {}).ridge || []; const k = L.slice().sort((a, b) => Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) - Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]))[0]; const d = k ? (Math.abs(k.b[0] - k.a[0]) >= Math.abs(k.b[1] - k.a[1]) ? 'x' : 'y') : '–'; why += `, kraigas ${d} / ${sg.kraigas}`; ok = ok && (d === sg.kraigas || (!k && /^(shed|mansard|pyramid)$/.test(sg.tipas))); } /* mansarda (senas modelis) / piramidė – kraigo linijų modelyje nėra */
      /* kritikas 2 (K14): matomas stogas – spinduliai žemyn kas 50 cm per 1 a. plotą; šlaitiniam stogui (be plokščių dalių specifikacijoje) plokščių taškų ≤ 15 % */
      if (sg.nuolydis && !sg.plokscDalys) {
        const v = N.App.v3, T = THREE, rc = new T.Raycaster(), objs = []; v.root.updateMatrixWorld(true);
        v.root.traverse((o) => { if (!o.isMesh) return; let ok = o.visible; for (let q = o.parent; ok && q; q = q.parent) ok = q.visible; if (!ok) return; for (let q = o; q; q = q.parent) { const u = q.userData || {}; if (/^roof/.test(u.stage || '')) { objs.push(o); break; } } });
        const R0 = p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r)), bb = N.G.bbox(R0.flatMap((r) => r.pts));
        let tot = 0, flat = 0;
        for (let x = bb.x0 + 25; x < bb.x1; x += 50) for (let y = bb.y0 + 25; y < bb.y1; y += 50) {
          if (!R0.some((r) => N.G.inPoly([x, y], r.pts))) continue;
          if ((sg.dalys || []).some((P) => N.G.inPoly([x, y], P))) continue; /* dalių stogų kambariai (roofs[]) – matuojami atskirai */
          rc.set(new T.Vector3(x / 100, 60, y / 100), new T.Vector3(0, -1, 0)); rc.far = 80;
          const h = rc.intersectObjects(objs, false).find((q) => q.face); if (!h) continue;
          tot++; const nW = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (Math.abs(nW.y) > 0.995) flat++;
        }
        const fr = tot ? flat / tot : 0; why += `, plokščiai dengta ${Math.round(fr * 100)} % 1 a. ploto`; ok = ok && fr <= 0.15;
        if (fr > 0.5) impR = true; /* NAUJI NAMAI 9: šlaitinio stogo vietoje > 50 % plokščia – stogo padaryti nepavyko (A – blogi, B – ×100) */
      }
      /* NAUJI NAMAI 10: sienos virš stogo – spinduliai iš viršaus kas 25 cm: pirmas pataikymas siena / fasadas, o po juo – stogas */
      { const v = N.App.v3, T = THREE, rc = new T.Raycaster(), objs = []; v.root.updateMatrixWorld(true);
        const stOf = (o) => { for (let q = o; q; q = q.parent) { const u = q.userData || {}; if (u.stage) return u.stage + '/' + (u.part || ''); } return ''; };
        v.root.traverse((o) => { if (!o.isMesh) return; let ok2 = o.visible || (o.userData && o.userData.glMerged); for (let q = o.parent; ok2 && q; q = q.parent) ok2 = q.visible; if (ok2 && /^(roof|shell|facade)/.test(stOf(o)) && !/chimney|kamin|vent|parapet/i.test(stOf(o))) objs.push(o); });
        const R1 = p.rooms.filter((r) => !N.isOutdoor(r)), b1 = N.G.bbox(R1.flatMap((r) => r.pts)); let wa = 0, nn = 0;
        for (let x = b1.x0 + 12; x < b1.x1; x += 25) for (let y = b1.y0 + 12; y < b1.y1; y += 25) { rc.set(new T.Vector3(x / 100, 60, y / 100), new T.Vector3(0, -1, 0)); rc.far = 80; const hs = rc.intersectObjects(objs, false).filter((q) => q.face); if (!hs.length) continue; nn++; const f0 = hs[0]; if (!/^roof/.test(stOf(f0.object)) && hs.some((q) => /^roof/.test(stOf(q.object)) && f0.point.y - q.point.y > 0.1)) wa++; }
        if (wa) { why += `, sienos virš stogo ${wa} taškų (kas 25 cm)`; ok = false; } }
      if (sg.kraigai && m) {
        const rl = m.roofs.flatMap((r) => ((r.lines || {}).ridge || []));
        const bad = sg.kraigai.filter((k) => !rl.some((x) => { const e = (P, Q) => Math.hypot(P[0] - Q[0], P[1] - Q[1]); const dd = Math.min(Math.max(e(x.a, k.a), e(x.b, k.b)), Math.max(e(x.a, k.b), e(x.b, k.a))); return dd <= tol && (k.z == null || Math.abs((x.a[2] + x.b[2]) / 2 - k.z) <= tol); }));
        why += `, kraigų ${sg.kraigai.length - bad.length}/${sg.kraigai.length} (programoje: ${rl.map((x) => `[${Math.round(x.a[0])};${Math.round(x.a[1])}]–[${Math.round(x.b[0])};${Math.round(x.b[1])}] z${Math.round(x.a[2])}`).join(', ')})`;
        ok = ok && !bad.length;
      }
      return { ok, why, impEl: impR && !ok };
    }, [sg, TOL]));
  }
  // 6) erkeriai / balkonai – plano daiktai (Išorė): kol kas tik patikra, ar toks daiktas yra (dėjimas – kitame rate)
  for (const e of [].concat(S.erkeriai || [], S.balkonai || [])) {
    await step(`${(e.lygis || 0) + 1} a.: ${e.tipas}`, async () => 1, () => pg.evaluate((e) => ({ ok: false, imp: !N.ITEMS[e.tipas], why: N.ITEMS[e.tipas] ? 'matuoklis dar nededa (kitas ratas)' : `daikto ${e.tipas} nėra` }), e));
  }
  // 5b) kritikas 2 (K12, K13): anga gera tik tada, kai ji ir plane, ir MATOMA 3D (kritiko PROBE iš tests/kritika-langai-matomi.js – tas pats matas)
  if (PROBE_SRC) {
    const vis = await pg.evaluate(`(${PROBE_SRC})()`).catch(() => null);
    if (vis) {
      const by = new Map(vis.map((q) => [q.id, q]));
      for (const sp of st.steps) {
        if (!sp.ok || !sp.oid) continue;
        const q = by.get(sp.oid); if (!q) continue;
        const bad = q.nera ? '3D nėra' : q.lauke > 24 ? `iš lauko uždengta ${q.lauke} %` : q.viduj > 24 ? `iš vidaus uždengta ${q.viduj} %` : q.virs > 24 ? `kyšo virš stogo ${q.virs} %` : (q.by && (q.by['L:found/plinth/plinth'] || 0) > 3) ? 'uždengta cokolio' : '';
        if (bad) { sp.ok = false; sp.why = `plane gerai, bet 3D: ${bad}${q.by ? ' (' + Object.entries(q.by).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => k + ' ' + v).join(', ') + ')' : ''} – ` + sp.why; st.good -= sp.n; st.bad += sp.n; }
      }
      st.visN = vis.length; st.visBad = st.steps.filter((x) => x.oid && /plane gerai, bet 3D/.test(x.why)).length;
    }
  }
  // 5c) kritikas 5 (K26): kopija be klaidų = 0 raudonų D.norms.list klaidų (kambariams, kurie apraše turi duris ir langą; namo bendros – visada)
  st.norms = await pg.evaluate(() => {
    const p = N.App.p, G = N.G; let D; try { D = N.Core.derive(p); } catch (e) { return { red: -1, ex: ['derive lūžo'] }; }
    const has = (r, kind) => p.openings.some((o) => (o.level || 0) === r.level && o.kind === kind && r.pts.some((a, i) => G.proj(a, r.pts[(i + 1) % r.pts.length], [o.x, o.y]).d < 25));
    const red = ((D.norms && D.norms.list) || []).filter((x) => x.severity === 'klaida').filter((x) => { if (!x.roomId) return true; const r = p.rooms.find((q) => q.id === x.roomId); return !r || (has(r, 'door') && has(r, 'window')); });
    return { red: red.length, ex: red.slice(0, 4).map((x) => x.title) };
  }).catch(() => ({ red: -1, ex: ['nepavyko'] }));
  // 6b) PLANAS (savininkas 24 d.): dalių stogai, architektūros bruožai, stoglangiai – matuojami (anksčiau „nematuota“)
  const roofHere = (x, y) => pg.evaluate(([x, y]) => { const v = N.App.v3, T = THREE, rc = new T.Raycaster(), objs = []; v.root.updateMatrixWorld(true); v.root.traverse((o) => { if (!o.isMesh) return; let ok = o.visible || (o.userData && o.userData.glMerged); for (let q = o.parent; ok && q; q = q.parent) ok = q.visible; if (!ok) return; for (let q = o; q; q = q.parent) { const u = q.userData || {}; if (/^roof/.test(u.stage || '')) { objs.push(o); break; } } }); rc.set(new T.Vector3(x / 100, 60, y / 100), new T.Vector3(0, -1, 0)); rc.far = 80; const h = rc.intersectObjects(objs, false).find((q) => q.face); if (!h) return null; const nW = h.face.normal.clone().transformDirection(h.object.matrixWorld); return { y: h.point.y, pitch: Math.round(Math.acos(Math.min(1, Math.abs(nW.y))) * 180 / Math.PI) }; }, [x, y]);
  /* žmogaus kelias: 3D padidinamas (#inSwap), dvigubas spustelėjimas ant pagrindinio stogo (taškas randamas spinduliu – niekas neuždengia); grąžina paspaudimų skaičių arba -1 */
  const pickMainRoof = async () => {
    let n = 0;
    if (!(await pg.$('#steps [data-step="out"].on, #steps [data-step="out"][aria-current], #steps [data-step="out"][aria-selected="true"]')) && (await pg.isVisible('#steps [data-step="out"]'))) { await pg.click('#steps [data-step="out"]'); await pause(900); n++; tool = null; } /* dvigubas spustelėjimas ant stogo veikia zonoje „Išorė“ */
    { const top = await pg.evaluate(() => { const b = [...document.querySelectorAll('#flist [data-lv]')].sort((a, c) => +c.dataset.lv - +a.dataset.lv)[0]; return b && !b.classList.contains('on') ? b.dataset.lv : null; }); if (top != null) { await pg.click(`#flist [data-lv="${top}"]`); await pause(900); n++; } } /* viršutinis aukštas – 3D matomas visas namas su stogu */
    if (await pg.evaluate(() => N.App.v3.renderer.domElement.getBoundingClientRect().width < window.innerWidth * 0.45) && (await pg.isVisible('#inSwap'))) { await pg.click('#inSwap'); await pause(1000); n++; }
    for (const an of [[0.6, 0.9], [-2.4, 0.9], [2.2, 0.9], [-0.9, 0.9]]) {
      const pts = await pg.evaluate(async (an) => { const v = N.App.v3, o = v.orbit, cv = v.renderer.domElement, ms = [], vis = (q) => { for (let z = q; z; z = z.parent) if (z.visible === false) return false; return true; }; if (v.mode === 'walk' || v.camType !== 'top') N.App.setCamType('top'); if (v.fitView) v.fitView(); o.theta = an[0]; o.phi = an[1]; v._applyOrbit(); await new Promise((z) => setTimeout(z, 1200)); v._applyOrbit && v._applyOrbit(); v.cam.updateMatrixWorld(true); const R = cv.getBoundingClientRect(), rc = new THREE.Raycaster(), out = []; v.root.traverse((q) => { if (q.isMesh && vis(q)) ms.push(q); });
        const stOf = (q) => { for (let z = q; z; z = z.parent) { const u = z.userData || {}; if (u.stage) return [u.stage, u.part, u.zone, u.roofId].join('/'); } return ''; };
        for (let i = 4; i < 45; i += 2) for (let j = 4; j < 31; j += 2) { const x = R.left + R.width * i / 48, y = R.top + R.height * j / 34; if (document.elementFromPoint(x, y) !== cv) continue; rc.setFromCamera({ x: (x - R.left) / R.width * 2 - 1, y: 1 - (y - R.top) / R.height * 2 }, v.cam); const h = rc.intersectObjects(ms, false)[0]; if (!h || !h.face) continue; const sv = stOf(h.object); if (/^roof/.test(sv) && /^roof\/roof\/roof(:main)?\//.test(sv)) out.push([x, y, h.point.y]); }
        out.sort((a, b) => b[2] - a[2]); return out.filter((_, k) => k % 3 === 0).slice(0, 8); }, an);
      if (process.env.KOPIJA_DUMP) console.log('pick', an.join(','), pts.length, await pg.evaluate(() => { const r = N.App.v3.renderer.domElement.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), (document.querySelector('#steps .on') || {}).dataset ? document.querySelector('#steps .on').dataset.step : '?', JSON.stringify(N.App.sel)].join(' '); }));
      for (const q of pts) { await pg.keyboard.press('Escape'); await pg.mouse.dblclick(q[0], q[1]); await pause(800); n += 2; if (process.env.KOPIJA_DUMP) console.log('  sel', await pg.evaluate(() => JSON.stringify(N.App.sel))); const ok = await pg.evaluate(() => !!(N.App.sel && N.App.sel.kind === 'roof' && N.App.sel.id === 'main' && document.querySelector('[data-act="ar-add"]'))); if (ok) return n; }
    }
    return -1;
  };
  /* kambario stogas: 3×3 taškų tinklelis kontūro viduje, nuolydžio mediana (centras dvišlaityje – kraigo kepurė) */
  const roofOf = async (P) => { const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), inP = (q) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < (P[j][0] - P[i][0]) * (q[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }; const H = []; for (const fx of [0.22, 0.5, 0.78]) for (const fy of [0.22, 0.5, 0.78]) { const q = [x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy]; if (!inP(q)) continue; const h = await roofHere(q[0], q[1]); if (h) H.push(h); } if (!H.length) return null; H.sort((a, b) => a.pitch - b.pitch); return H[Math.floor(H.length / 2)]; };
  const toExt = async (tab) => { let n = 0; if (!(await pg.isVisible('#pb [data-extab]'))) n += await click('#steps [data-step="ext"]', 800); if (tab && (await pg.isVisible(`#pb [data-extab="${tab}"]`)) && !(await pg.$(`#pb [data-extab="${tab}"].on`))) n += await click(`#pb [data-extab="${tab}"]`, 600); tool = null; return n; };
  const toPlan2 = async () => { if (await pg.isVisible('#steps [data-step="plan"]')) { await click('#steps [data-step="plan"]', 700); tool = null; return 1; } return 0; };
  for (const rf of S.stogai || []) {
    const rooms = S.kambariai.filter((r) => (rf.rooms || []).includes(r.pavadinimas));
    await step(`Dalies stogas: ${rf.type}${rf.pitch ? ' ' + rf.pitch + '°' : ''} (${(rf.rooms || []).join(', ').slice(0, 40)})`, async () => {
      let n = 0, ok0 = true;
      for (const r of rooms) { const h = await roofOf(r.kontur); if (!h || (/flat|terrace|green/.test(rf.type) ? h.pitch > 3 : Math.abs(h.pitch - (rf.pitch || 30)) > 3)) ok0 = false; }
      if (ok0) return 0; /* programa jau padarė */
      /* „Atskiras stogas“ (kaip kopijuotojas tools/aruodas-kopija.js): Išorė → Stogas → „Pridėti atskirą stogą“ → dialoge pažymėti patalpas, tipas → nuolydis, karnizas */
      const ids = await pg.evaluate((rooms) => rooms.map((r) => { const c = r.kontur.reduce((a, q) => [a[0] + q[0] / r.kontur.length, a[1] + q[1] / r.kontur.length], [0, 0]); const q = N.App.p.rooms.find((x) => (x.level || 0) === (r.lygis || 0) && N.G.inPoly(c, x.pts)); return q ? q.id : null; }), rooms);
      if (ids.some((x) => !x)) throw new Error('ne visi dalies kambariai nupiešti');
      const vis = (q) => pg.isVisible(q).catch(() => false);
      n += await toExt('roof');
      if (!(await vis('[data-rpadd="1"]'))) { await pg.keyboard.press('Escape'); await pause(300); }
      if (!(await vis('[data-rpadd="1"]'))) { n += await click('#steps [data-step="plan"]', 600); n += await click('#steps [data-step="out"]', 1000); tool = null; const t = pg.getByText('Stogas', { exact: true }).locator('visible=true').first(); if (await t.count()) { await t.click({ timeout: 4000 }).catch(() => {}); await pause(500); n++; } }
      const exist = await pg.evaluate((ids) => { const R = (N.App.p.roofs || []).find((r) => ids.every((i) => (r.rooms || []).includes(i))); return R ? { id: R.id, type: R.type } : null; }, ids);
      if (exist && (await vis(`[data-rpsel="${exist.id}"]`))) {
        n += await click(`[data-rpsel="${exist.id}"]`, 600);
        if (exist.type !== rf.type && (await vis(`[data-rptype="${rf.type}"]`))) n += await click(`[data-rptype="${rf.type}"]`, 600);
      } else {
        if (!(await vis('[data-rpadd="1"]'))) throw new Error('mygtuko „Pridėti atskirą stogą“ nerasta');
        n += await click('[data-rpadd="1"]', 700);
        const boxes = await pg.$$eval('dialog[open] input[name="rr"]', (els) => els.map((e) => ({ v: e.value, c: e.checked, d: e.disabled })));
        if (!boxes.length) throw new Error('atskiro stogo dialogas neatsidarė');
        for (const bx of boxes) if (!bx.d && bx.c !== ids.includes(bx.v)) { await pg.click(`dialog[open] input[name="rr"][value="${bx.v}"]`); n++; }
        if (await vis('dialog[open] select[name="rt"]')) { const opts = await pg.$$eval('dialog[open] select[name="rt"] option', (os) => os.map((o) => o.value)); if (opts.includes(rf.type)) { await pg.selectOption('dialog[open] select[name="rt"]', rf.type); n++; } }
        await pg.click('dialog[open] button[value="ok"]'); n++; await pause(900);
      }
      for (const [q, v] of [['#f-rppitch', rf.pitch], ['#f-rpov', rf.overhang]]) if (v != null && (await vis(q))) { await pg.fill(q, String(v)); await pg.press(q, 'Tab'); await pause(600); n++; }
      if (rf.ridgeDrop && (await vis('#f-rpdrop'))) { await pg.fill('#f-rpdrop', String(rf.ridgeDrop)); await pg.press('#f-rpdrop', 'Tab'); await pause(600); n++; }
      if (await vis('dialog[open] button[value="no"]')) await pg.click('dialog[open] button[value="no"]');
      n += await toPlan2();
      return n;
    }, async () => {
      const bad = [];
      for (const r of rooms) { const h = await roofOf(r.kontur); const want = /flat|terrace|green/.test(rf.type) ? 'plokščias' : (rf.pitch || 30) + '°'; if (!h) bad.push(`${r.pavadinimas}: stogo nėra`); else if (/flat|terrace|green/.test(rf.type) ? h.pitch > 3 : Math.abs(h.pitch - (rf.pitch || 30)) > 3) bad.push(`${r.pavadinimas}: ${h.pitch}° (reikia ${want})`); }
      return { ok: rooms.length > 0 && !bad.length, why: rooms.length ? bad.join('; ') || 'atitinka (3D)' : 'kambarių nerasta pagal vardus' };
    });
  }
  const measured = new Set();
  if (process.env.KOPIJA_DUMP) { fs.writeFileSync(path.join(process.env.KOPIJA_DUMP, S.id + '-p.json'), await pg.evaluate(() => JSON.stringify(N.App.p))); fs.writeFileSync(path.join(process.env.KOPIJA_DUMP, S.id + '-po-stogu.json'), await pg.evaluate(() => JSON.stringify({ roofs: N.App.p.roofs, rooms: N.App.p.rooms.map((r) => [r.id, r.name, r.level]), sel: N.App.sel, rp: !!document.querySelector('[data-rpadd]'), arch: (N.App.p.exterior || {}).arch }))); }
  /* NAUJI NAMAI (nauji-namai-ypatybes.js): parapetas, stogo danga, fasadas aukštui – per Išorės skydelio valdiklius (anksčiau kopijuotojas praleisdavo) */
  const toOut = async () => { let n = 0; if (!(await pg.isVisible('#dock [data-tool="roofwin"]'))) n += await click('#steps [data-step="out"]', 800); tool = null; return n; };
  const openDet = (sel) => pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; for (let k = e.parentElement; k; k = k.parentElement) if (k.tagName === 'DETAILS') k.open = true; e.scrollIntoView({ block: 'center' }); return true; }, sel);
  if (S.stogas && S.stogas.parapetas != null) await step(`Parapetas ${S.stogas.parapetas} cm`, async () => {
    let n = await toOut(); if (!(await pg.$('#f-rparap'))) { const t = pg.getByText('Stogas', { exact: true }).locator('visible=true').first(); if (await t.count()) { await t.click({ timeout: 4000 }); await pause(500); n++; } }
    if (await openDet('#f-rparap')) { await pg.fill('#f-rparap', String(S.stogas.parapetas)); await pg.press('#f-rparap', 'Enter'); await pause(700); n++; }
    n += await toPlan2(); return n;
  }, () => pg.evaluate((v) => { const g = N.App.p.roof.parapet; return { ok: g != null && Math.abs(g - v) <= 10, why: `parapetas ${g} / ${v} cm` }; }, S.stogas.parapetas));
  if (S.stogas && S.stogas.danga) await step(`Stogo danga ${S.stogas.danga}`, async () => {
    let n = await toOut(); const t = pg.getByText('Stogas', { exact: true }).locator('visible=true').first(); if (await t.count()) { await t.click({ timeout: 4000 }); await pause(500); n++; }
    const q = `[data-cover="${S.stogas.danga}"], [data-rcover="${S.stogas.danga}"], [data-mat="${S.stogas.danga}"]`;
    if (await openDet(q)) { await pg.click(q, { timeout: 4000 }); await pause(700); n++; }
    n += await toPlan2(); return n;
  }, () => pg.evaluate((c) => ({ ok: N.App.p.roof.cover === c, why: `danga ${N.App.p.roof.cover} / ${c}`, impEl: !N.MAT[c] }), S.stogas.danga));
  for (const F of (S.ypatybes || []).filter((x) => x.kind === 'facade-level')) {
    measured.add(F);
    await step(`Fasadas ${F.level + 1} a.: ${F.mat}`, async () => {
      let n = await toOut(); const t = pg.getByText('Fasadas', { exact: true }).locator('visible=true').first(); if (await t.count()) { await t.click({ timeout: 4000 }); await pause(500); n++; }
      await pg.evaluate(() => { const d = document.querySelector('#fac-upper'); if (d && !d.open) d.querySelector('summary').click(); }); n++; await pause(400);
      const q = `#fac-upper [data-upper="${F.mat}"]`; if (await openDet(q)) { await pg.click(q, { timeout: 4000 }); await pause(700); n++; }
      n += await toPlan2(); return n;
    }, () => pg.evaluate((F) => { const g = N.App.p.levels.map((l) => [l.idx, N.Core.facade && N.Core.facade.levelMat ? N.Core.facade.levelMat(N.App.p, l.idx) : '?']); const bad = g.filter(([i, m]) => (m === F.mat) !== (i === F.level)); return { ok: !bad.length, why: g.map(([i, m]) => `${i + 1} a. ${m}`).join('; '), impEl: !N.MAT[F.mat] }; }, F));
  }
  const ARCH = { porch: 'porch', balcony: 'balcony', bay: 'bay', carport: 'carport', conservatory: 'conservatory', 'french-balcony': 'juliet', colonnade: 'colonnade', pergola: 'pergola' };
  const L0 = S.kambariai.filter((r) => !(r.lygis || 0)).flatMap((r) => r.kontur), hb = L0.length ? [Math.min(...L0.map((q) => q[0])), Math.min(...L0.map((q) => q[1])), Math.max(...L0.map((q) => q[0])), Math.max(...L0.map((q) => q[1]))] : [0, 0, 0, 0];
  const sideOf = (x, y) => { const d = [['N', Math.abs(y - hb[1])], ['S', Math.abs(y - hb[3])], ['W', Math.abs(x - hb[0])], ['E', Math.abs(x - hb[2])]].sort((a, b) => a[1] - b[1]); return d[0][0]; };
  for (const ft of S.ypatybes || []) {
    const ty = ft.kind === 'porch' && (ft.portico || ft.columns > 2) ? 'colonnade' : ARCH[ft.kind]; /* portikas su kolonomis – kolonada (NAUJI NAMAI) */
    if (ty) {
      measured.add(ft);
      const hasPos = ft.x != null && ft.y != null, side = hasPos ? sideOf(ft.x, ft.y) : 'S', W = ft.w || null;
      await step(`${ft.kind} (${ty}) ${W ? W + ' cm ' : ''}– ${side} pusė`, async () => {
        /* Išorė → dvigubas paspaudimas ant pagrindinio stogo → „Architektūriniai priestatai“: tipas, variantas, pusė, „Tikslūs matmenys ir vieta“ (x, y, aukštas, plotis, gylis, kolonos) → Pridėti (kaip nauji-namai-ypatybes.js) */
        let n = await toExt('fac'); /* stogo skirtukas keičia stogo rodymą 3D – dvigubas spustelėjimas pataiko į sienas */
        let pk = await pickMainRoof(); if (pk < 0) { n += await toPlan2(); await ensurePlan(); pk = await pickMainRoof(); } n += Math.max(0, pk); if (process.env.KOPIJA_DUMP) console.log('pickMainRoof', S.id, ft.kind, pk);
        if (!(await pg.$('[data-act="ar-add"]'))) { /* pagrindinio stogo skydelio nėra (pvz. 44 – stogas tik virš bokštelio) – EKRANAS „Architektūra“: tipas, variantas, pusė */
          n += await toExt('fac'); const t2 = ty === 'colonnade' ? 'porch' : ty;
          if (!(await pg.isVisible(`[data-aadd="${t2}"]`)) && (await pg.isVisible('[data-aopen]'))) n += await click('[data-aopen]', 800);
          if (!(await pg.isVisible(`[data-aadd="${t2}"]`))) throw new Error('priestatų skydelis nepasiekiamas (nei stogo skydelyje, nei „Architektūra“)');
          const v2 = await pg.evaluate(([ty, W]) => { const T = N.IsoreArch.types[ty]; if (!T || !W) return null; return T.variants.slice().sort((a, c) => Math.abs(((a.p && a.p.w) || T.w || 0) - W) - Math.abs(((c.p && c.p.w) || T.w || 0) - W))[0].id; }, [t2, W]);
          if (v2 && (await pg.$(`select[data-avar="${t2}"]`))) { await pg.selectOption(`select[data-avar="${t2}"]`, v2); await pause(300); n++; }
          if (await pg.isVisible(`[data-aside="${t2}:${side}"]`)) n += await click(`[data-aside="${t2}:${side}"]`, 300);
          n += await click(`[data-aadd="${t2}"]`, 900); if (await pg.isVisible('#dlg[open]')) { await pg.keyboard.press('Escape'); await pause(300); }
          n += await toPlan2(); return n;
        }
        const setv = async (q, v) => { const tag = await pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; for (let k = e.parentElement; k; k = k.parentElement) if (k.tagName === 'DETAILS' && !k.open) k.querySelector('summary').click(); e.scrollIntoView({ block: 'center' }); return e.tagName; }, q); if (!tag) return false; if (tag === 'SELECT') await pg.selectOption(q, String(v)); else { await pg.fill(q, String(v)); await pg.press(q, 'Tab'); } n++; await pause(250); return true; }; /* tikri valdikliai: išskleisti „Tikslūs matmenys“, pasirinkti / įrašyti */
        await setv('[data-act="ar-type"]', ty);
        const vv = await pg.evaluate(([ty, W, cols, lvl]) => { const T = N.IsoreArch.types[ty]; if (!T) return null; const sc = (v) => Math.abs(((v.p && v.p.w) || 0) - (W || 0)) + (cols && v.p && v.p.cols != null ? Math.abs(v.p.cols - cols) * 50 : 0) + (ty === 'colonnade' && /balkon/.test(v.id) !== (lvl > 0) ? 500 : 0); return T.variants.slice().sort((a, c) => sc(a) - sc(c))[0].id; }, [ty, W, ft.columns || null, ft.level || 0]);
        if (vv) await setv('[data-act="ar-var"]', vv);
        await setv('[data-act="ar-side"]', side);
        const at = hasPos ? [ft.x, ft.y] : { N: [(hb[0] + hb[2]) / 2, hb[1]], S: [(hb[0] + hb[2]) / 2, hb[3]], W: [hb[0], (hb[1] + hb[3]) / 2], E: [hb[2], (hb[1] + hb[3]) / 2] }[side];
        for (const [k, v] of [['x', Math.round(at[0])], ['py', Math.round(at[1])], ['level', ft.level || 0], ['w', W], ['d', ft.depth || ft.d], ['cols', ft.columns], ['h', ft.h], ['sill', ft.sill]]) if (v != null) await setv(`[data-act="ar-n"][data-k="${k}"]`, v);
        await pg.click('[data-act="ar-add"]'); n++; await pause(900);
        if (await pg.isVisible('#dlg[open]')) { await pg.keyboard.press('Escape'); await pause(300); }
        n += await toPlan2(); await ensurePlan();
        return n;
      }, () => pg.evaluate(([ty, ft, W, side]) => {
        const L = ((N.App.p.exterior || {}).arch || []).filter((a) => a.type === ty || (ty === 'colonnade' && a.type === 'porch'));
        if (!N.IsoreArch || !(N.IsoreArch.types || N.IsoreArch.TYPES || {})[ty]) return { ok: false, imp: true, why: `tipo ${ty} programoje nėra` };
        if (!L.length) return { ok: false, why: 'nepridėtas' };
        const best = L.map((a) => { const c = [a.a[0] + (a.u ? a.u[0] : 0) * (a.w || 0) / 2, a.a[1] + (a.u ? a.u[1] : 0) * (a.w || 0) / 2]; return { a, c, d: ft.x == null ? 0 : a.u ? Math.abs((c[0] - ft.x) * a.u[0] + (c[1] - ft.y) * a.u[1]) : Math.hypot(c[0] - ft.x, c[1] - ft.y) }; }) /* vieta išilgai sienos (atstumo nuo sienos aprašas nefiksuoja) */.sort((p, q) => ((p.a.type !== ty) - (q.a.type !== ty)) || (p.d - q.d) || (W ? Math.abs((p.a.w || 0) - W) - Math.abs((q.a.w || 0) - W) : 0))[0]; /* tas pats tipas, artimiausias, artimiausio pločio (programa pati deda įėjimo prieangį) */
        const dw = W ? Math.abs((best.a.w || 0) - W) : 0, sd = best.a.n ? (Math.abs(best.a.n[0]) > Math.abs(best.a.n[1]) ? (best.a.n[0] > 0 ? 'E' : 'W') : (best.a.n[1] > 0 ? 'S' : 'N')) : '?';
        const posOk = ft.x == null || (best.d <= 10 && sd === side), dc = ft.columns && best.a.cols != null ? Math.abs(best.a.cols - ft.columns) : 0;
        return { ok: posOk && dw <= 10 && !dc && (best.a.level || 0) === (ft.level || 0),  why: `${ft.x == null ? 'vieta apraše nenurodyta' : 'pusė ' + sd + (sd === side ? '' : ' ≠ ' + side) + ', vieta ±' + Math.round(best.d) + ' cm'}, plotis ${Math.round(best.a.w || 0)}${W ? ' / ' + W : ''} cm${dc ? `, kolonų ${best.a.cols} / ${ft.columns}` : ''}, aukštas ${(best.a.level || 0) + 1} / ${(ft.level || 0) + 1}, ${best.a.type}/${best.a.variant}` };
      }, [ty, ft, W, side]));
    } else if ((ft.kind === 'skylight' || ft.kind === 'dormer') && ft.x != null) {
      measured.add(ft);
      await step(`${ft.kind === 'skylight' ? 'Stoglangis' : 'Stogelis (dormer)'} ${ft.w || ''}×${ft.h || ''} ties (${ft.x}; ${ft.y})`, async () => {
        /* „Išorė“ → įrankis „Stoglangis“ → tipas (data-rwpre: artimiausias pagal rūšį, stogelio stogą ir dydį) → spustelėti plane */
        let n = 0; if (!(await pg.isVisible('#dock [data-tool="roofwin"]'))) n += await click('#steps [data-step="out"]', 800);
        n += await click('#dock [data-tool="roofwin"]', 400); tool = 'roofwin';
        const pre = await pg.evaluate((ft) => { const R = N.ROOF_WIN || {}, ks = Object.keys(R).filter((k) => (ft.kind === 'dormer') === /^dormer/.test(k) && !/^dome/.test(k)); const sc = (k) => { const d = R[k] || {}; const w = d.w || +((/(\d+)x?(\d+)?$/.exec(k) || [])[1]) || 0; return Math.abs(w - (ft.w || w)) + (ft.kind === 'dormer' && ft.roof && !k.includes(ft.roof === 'flat' ? 'box' : ft.roof) ? 500 : 0); }; return ks.sort((a, b) => sc(a) - sc(b))[0] || null; }, ft);
        if (pre && (await pg.$(`#pb [data-rwpre="${pre}"]`)) && !(await pg.$(`#pb [data-rwpre="${pre}"].on`))) n += await click(`#pb [data-rwpre="${pre}"]`, 300);
        const cxy = ft.kind === 'dormer' ? (() => { const cx = (hb[0] + hb[2]) / 2, cy = (hb[1] + hb[3]) / 2, dx = cx - ft.x, dy = cy - ft.y, L = Math.hypot(dx, dy) || 1; return Math.abs(dy) > Math.abs(dx) ? [ft.x, ft.y + Math.sign(dy) * 60] : [ft.x + Math.sign(dx) * 60, ft.y]; })() : [ft.x, ft.y]; /* stogelio priekis ties karnizu – spustelima 60 cm šlaite */
        n += await clickAt(cxy); await pg.keyboard.press('Escape'); await pause(300); n++;
        n += await toPlan2();
        return n;
      }, () => pg.evaluate((ft) => {
        const W = ((N.App.p.roof || {}).windows || []).concat(((N.App.p.roofs || []).flatMap((r) => r.windows || [])));
        if (!W.length) return { ok: false, why: 'stoglangio nėra' };
        const b = W.map((w) => ({ w, d: Math.hypot((w.x || 0) - ft.x, (w.y || 0) - ft.y) })).sort((a, c) => a.d - c.d)[0];
        if (ft.kind === 'dormer') { const ax = Math.min(Math.abs(b.w.x - ft.x), Math.abs(b.w.y - ft.y)), ay = Math.max(Math.abs(b.w.x - ft.x), Math.abs(b.w.y - ft.y)); b.d = ax + (ay > 80 ? ay - 80 : 0); } /* stogelis: išilgai karnizo ±10, į šlaitą ±80 (priekis ties karnizu) */
        const isD = /^dormer/.test(b.w.preset || '') || /dormer/.test(b.w.kind || ''), okK = (ft.kind === 'dormer') === isD, dw = ft.w ? Math.abs((b.w.w || (N.ROOF_WIN[b.w.preset] || {}).w || 0) - ft.w) : 0;
        return { ok: b.d <= 10 && okK && dw <= 10, why: `vieta ±${Math.round(b.d)} cm, ${b.w.preset}${okK ? '' : ft.kind === 'dormer' ? ' – ne stogelis' : ' – ne stoglangis'}${ft.w ? `, plotis ${b.w.w || (N.ROOF_WIN[b.w.preset] || {}).w} / ${ft.w}` : ''}` };
      }, ft));
    }
  }
  st.nematuota = (S.ypatybes || []).filter((x) => !measured.has(x)).map((x) => x.kind);
  /* ko apraše prašoma, bet matuoklis NEBANDĖ (į % neįeina) – rodoma prie kiekvieno namo, kad 100 % nemeluotų */
  const sp = S.spec || {}, NB = st.nematuota.filter((k) => !PER_KITUS.has(k) && !(k === 'high-plinth' && S.cokolis) && !(k === 'thick-walls' && sp.wallExt)).map((k) => NEB[k] || k);
  if (sp.wallExt) NB.push(`išorės sienos ${sp.wallExt} cm storio`);
  if (sp.plinth && !S.cokolis) NB.push(`cokolis ${sp.plinth} cm`);
  for (const f of S.ypatybes || []) { if (f.kind === 'porch' && f.pediment) NB.push('portiko frontonas'); }
  for (const k of sp.kita || []) NB.push(`kopijuotojas „neįmanoma“: ${String(k.kas || k).split(':')[0]}`);
  st.nebandyta = [...new Set(NB)];
  // 7) kopijuotojo pažymėti neįmanomi dalykai
  for (const x of S.neimanoma || []) await step(`NEĮMANOMA: ${x.kas}`, async () => x.paspaudimu || 1, async () => ({ ok: false, imp: true, why: 'programoje padaryti negalima (kopijuotojo pažyma)' }));
  /* A – savininko taisyklė: ×100 tik neįmanomas kambarys, kiti neįmanomi – kaip blogi; B – griežtas: ×100 visiems neįmanomiems */
  st.pctA = st.clicks ? (100 * st.good) / (st.good + st.bad + st.impOther + 100 * st.impRoom) : 0;
  st.pctB = st.clicks ? (100 * st.good) / (st.good + st.bad + 100 * st.imp) : 0;
  st.pct = st.pctA;
  return st;
}

(async () => {
  const t0 = Date.now();
  const { dir, specs } = loadSpecs();
  /* taisyklė (savininkas 24 d.): nė vieno namo % nekrenta – lyginama su ankstesne ataskaita (docs/reports/aruodo-kopija.json) */
  let PREV = {}; try { const pj = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'reports', 'aruodo-kopija.json'), 'utf8')); (pj.namai || []).forEach((h) => { PREV[h.id] = { pct: h.pctA != null ? h.pctA : h.pct, head: pj.head }; }); } catch (e) { PREV = {}; }
  if (!specs.length) { console.log('ARUODO-KOPIJA: specifikacijų nėra (docs/aruodas/namai/*.json)'); process.exit(1); }
  const srcName = process.env.ARUODAS_SRC || path.relative(ROOT, dir);
  console.log(`specifikacijos: ${srcName} (${specs.length})`);
  const out = [];
  const one = async (S) => {
    const A = await L.open({ viewport: { width: 1600, height: 1000 } });
    let st;
    try {
      await A.pg.evaluate(() => { localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
      st = await build(A.pg, S);
    } catch (e) { st = { steps: [{ name: 'matuoklis lūžo', n: 0, ok: false, why: e.message.slice(0, 200) }], good: 0, bad: 0, imp: 0, impRoom: 0, impOther: 0, clicks: 0, pct: 0, pctA: 0, pctB: 0 }; }
    st.err = A.log.err.slice(0, 3);
    await A.close();
    out.push({ id: S.id, pavadinimas: S.pavadinimas || S.id, saltinis: S.saltinis || '', ...st });
    console.log(`${S.id}: A ${st.pctA.toFixed(1)} % / B ${st.pctB.toFixed(1)} % (paspaudimų ${st.clicks}: geri ${st.good}, blogi ${st.bad}, neįmanomi kambariai ${st.impRoom}, kiti ${st.impOther}; angų 3D patikrinta ${st.visN == null ? '–' : st.visN}, nematomų ${st.visBad || 0}; normų raudonų ${st.norms ? st.norms.red : '–'})`);
    st.steps.filter((s) => !s.ok).forEach((s) => console.log(`   ✗ ${s.imp ? 'NEĮMANOMA ' : ''}${s.name} [${s.n}] – ${s.why}`));
  };
  /* lygiagrečiai po ARUODAS_N namų (numatyta 2), ataskaitoje – specifikacijų tvarka */
  const q = specs.slice(), NW = Math.max(1, +process.env.ARUODAS_N || 2);
  await Promise.all(Array.from({ length: NW }, async () => { while (q.length) await one(q.shift()); }));
  out.sort((a, b) => specs.findIndex((x) => x.id === a.id) - specs.findIndex((x) => x.id === b.id));
  const G = out.reduce((a, x) => ({ good: a.good + x.good, bad: a.bad + x.bad, imp: a.imp + x.imp, impRoom: a.impRoom + (x.impRoom || 0), impOther: a.impOther + (x.impOther || 0) }), { good: 0, bad: 0, imp: 0, impRoom: 0, impOther: 0 });
  const totA = G.good + G.bad + G.impOther + 100 * G.impRoom, pct = totA ? (100 * G.good) / totA : 0, totB = G.good + G.bad + 100 * G.imp, pctB = totB ? (100 * G.good) / totB : 0;
  let head = '?'; try { head = require('child_process').execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch (e) { /* */ }
  const md = [`# Aruodo kopija – matuoklis (KOKYBĖ)`, ``, `commit ${head} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · specifikacijos \`${srcName}\` · \`node tests/kokybe-aruodo-kopija.js\``, ``,
    `Savininko taisyklė: ≥ 95 % paspaudimų duoda tokį pat namą (±${TOL} cm: kambariai, aukštai, lubų / grindų aukščiai, laiptai, angos, stogas, reljefas); „jei nepavyksta kambario pasidaryti – 1 paspaudimas kaip 100“.`, ``,
    `- **A (savininko taisyklė): ${pct.toFixed(1)} %** – ×100 tik neįmanomo kambario paspaudimai (${G.impRoom}); kiti neįmanomi elementai (${G.impOther}) – kaip blogi. ${pct >= 95 ? '✅' : '❌'} riba 95 %`,
    `- **B (griežtas): ${pctB.toFixed(1)} %** – ×100 visiems neįmanomiems (${G.imp}).`,
    `- **Kopija be klaidų** (kritikas 5: 0 raudonų normų klaidų): ${out.filter((x) => x.norms && x.norms.red === 0).length} iš ${out.length} namų.`,
    `- Paspaudimų ${G.good + G.bad + G.imp}: geri ${G.good}, blogi ${G.bad}, neįmanomi ${G.imp} (kambarių ${G.impRoom}, kitų ${G.impOther}).`, ``,
    `| Namas | A % | B % | Paspaudimų | Geri | Blogi | Neįm. kamb. | Neįm. kiti | Normų raudonos (kritikas 5) | Kas krenta | Nebandyta (į % neįeina) |`, `|---|---|---|---|---|---|---|---|---|---|---|`,
    ...out.map((x) => `| ${x.id} ${x.pavadinimas !== x.id ? '– ' + x.pavadinimas : ''} | **${(x.pctA || 0).toFixed(1)} %** | ${(x.pctB || 0).toFixed(1)} % | ${x.clicks} | ${x.good} | ${x.bad} | ${x.impRoom || 0} | ${x.impOther || 0} | ${x.norms ? (x.norms.red ? '**' + x.norms.red + '** – ' + x.norms.ex.join('; ').replace(/\|/g, '/').slice(0, 160) : '0 ✅') : '–'} | ${x.steps.filter((s) => !s.ok).map((s) => `${s.imp ? 'NEĮMANOMA: ' : ''}${s.name} (${s.n}) – ${s.why}`).join('; ').replace(/\|/g, '/').slice(0, 900) || '–'} | ${(x.nebandyta || []).join(', ').replace(/\|/g, '/') || '–'} |`), ``,
    `## Ko matuoklis NEBANDO (100 % ≠ „visiškai toks pat“)`, ``,
    `Procentas skaičiuojamas tik iš bandytų paspaudimų. **${out.filter((x) => (x.nebandyta || []).length).length} iš ${out.length} namų** turi bent vieną apraše nurodytą dalyką, kurio matuoklis nebandė (stulpelis „Nebandyta“); ${out.filter((x) => x.pctA >= 99.95 && (x.nebandyta || []).length).length} iš jų rodo 100 %.`, ``,
    ...Object.entries(out.reduce((a, x) => { (x.nebandyta || []).forEach((k) => (a[k] = a[k] || []).push(x.id.slice(0, 2))); return a; }, {})).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `- ${k} – ${v.length} (${v.join(', ')})`), ``,
    `Visuose namuose nelyginama: fasado, langų rėmų ir stogo spalvos / gaminiai (tik tipas ir geometrija), vidaus apdaila, baldai, lauko dangos; ypatybės be vietos apraše lyginamos tik pločiu ir puse.`, ``,
    `## Žingsniai`, ``, ...out.flatMap((x) => [`### ${x.id} – ${x.pavadinimas}`, ``, ...x.steps.map((s) => `- ${s.ok ? '✅' : s.imp ? '⛔' : '❌'} ${s.name} – ${s.n} pasp.${s.why ? ' – ' + s.why : ''}`), ...(x.nematuota && x.nematuota.length ? [`- ➖ nematuota (dar nėra matuoklio veiksmų, į % neįeina): ${x.nematuota.join(', ')}`] : []), ``])].join('\n');
  fs.mkdirSync(path.join(ROOT, 'docs', 'reports'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs', 'reports', 'aruodo-kopija.md'), md + '\n');
  fs.writeFileSync(path.join(ROOT, 'docs', 'reports', 'aruodo-kopija.json'), JSON.stringify({ head, at: new Date().toISOString(), pct, pctA: pct, pctB, ...G, namai: out }, null, 1) + '\n');
  R.chk(pct >= 95, `(AR) Aruodo kopija: A ${pct.toFixed(1)} % (savininko taisyklė, ≥ 95 %), B ${pctB.toFixed(1)} % (griežtas); geri ${G.good}, blogi ${G.bad}, neįmanomi kambariai ${G.impRoom} × 100, kiti ${G.impOther}; namų ${out.length}`, 'P', out.map((x) => `${x.id} ${x.pct.toFixed(1)} %`).join(', '));
  const drops = out.filter((x) => PREV[x.id] && x.pctA < PREV[x.id].pct - 0.5).map((x) => `${x.id} ${PREV[x.id].pct.toFixed(1)} → ${x.pctA.toFixed(1)} %`);
  R.chk(!drops.length, `(AR-) nė vieno namo % nekrenta (lyginant su ${Object.values(PREV)[0] ? Object.values(PREV)[0].head : '–'}): nukrito ${drops.length}`, 'P', drops.slice(0, 8).join(' | '));
  if (drops.length) { fs.appendFileSync(path.join(ROOT, 'docs', 'reports', 'aruodo-kopija.md'), `\n## Nukritę namai (taisyklė: nė vieno namo % nekrenta)\n\n${drops.map((d) => '- ' + d).join('\n')}\n`); }
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
})().catch((e) => { console.log('KOKYBE-ARUODO-KOPIJA: KRENTA – matuoklis lūžo: ' + e.message); process.exit(1); });
