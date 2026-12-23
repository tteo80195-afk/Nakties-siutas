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
const DIRS = [path.join(ROOT, 'docs', 'aruodas', 'namai'), path.join(__dirname, 'kokybe', 'aruodas-pavyzdys')];
const ONLY = (process.argv[2] || '').split(',').filter(Boolean);

const loadSpecs = () => {
  for (const d of DIRS) {
    if (!fs.existsSync(d)) continue;
    const fsx = fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort();
    if (fsx.length) return { dir: d, specs: fsx.map((f) => Object.assign({ _f: f }, JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')))).filter((s) => !ONLY.length || ONLY.includes(s.id)) };
  }
  return { dir: null, specs: [] };
};
const isRect = (pts) => pts.length === 4 && pts.every((a, i) => { const b = pts[(i + 1) % 4]; return a[0] === b[0] || a[1] === b[1]; });

async function build(pg, S) {
  const st = { steps: [], good: 0, bad: 0, imp: 0, clicks: 0 };
  let tool = null;
  const pause = (ms) => pg.waitForTimeout(ms);
  const scr = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
  /** žingsnis: fn() atlieka veiksmus ir grąžina paspaudimų skaičių; chk() → { ok, why, imp } */
  const step = async (name, fn, chk) => {
    let n = 0, res;
    try { n = await fn(); res = await chk(); } catch (e) { res = { ok: false, why: 'klaida: ' + e.message.split('\n')[0].slice(0, 120) }; n = n || 1; }
    st.clicks += n;
    if (res.imp) st.imp += n; else if (res.ok) st.good += n; else st.bad += n;
    st.steps.push({ name, n, ok: !!res.ok, imp: !!res.imp, why: res.why || '' });
    return res;
  };
  const click = async (sel, wait = 450) => { await pg.waitForSelector(sel, { state: 'visible', timeout: 8000 }); await pg.click(sel, { timeout: 8000 }); await pause(wait); return 1; };
  const useTool = async (t) => { if (tool === t && (await pg.evaluate(() => N.App.plan.tool)) === t) return 0; await click(`#dock [data-tool="${t}"]`); tool = t; return 1; };
  const clickAt = async (w) => { const A = await scr(w); await pg.mouse.click(A[0], A[1]); await pause(450); return 1; };
  const drag = async (a, b) => { const A = await scr(a), B = await scr(b); await pg.mouse.move(A[0], A[1]); await pg.mouse.down(); await pg.mouse.move(B[0], B[1], { steps: 8 }); await pg.mouse.up(); await pause(500); return 1; };
  const fit = async (bb) => { await pg.evaluate((bb) => { const pl = N.App.plan; if (pl.fitTo) pl.fitTo(bb); else if (pl.fit) pl.fit(); }, bb); await pause(200); };
  const setLevel = async (l) => { if ((await pg.evaluate(() => N.App.level)) === l) return 0; await click(`#flist [data-lv="${l}"]`, 600); tool = null; return 1; };

  // 0) tuščias projektas
  await step('Naujas tuščias projektas', async () => {
    if (await pg.isVisible('#start [data-act="newblank"]')) { await click('#start [data-act="newblank"]', 900); }
    else { await pg.evaluate(() => { N.App.setProject(N.newProject(), true); N.App.showStart && N.App.showStart(false); }); }
    if (await pg.isVisible('#dlg[open]')) { await pg.keyboard.press('Escape'); await pause(300); }
    return 1;
  }, () => pg.evaluate(() => ({ ok: N.App.p.rooms.filter((r) => !N.isOutdoor(r)).length === 0 })));
  const all = S.kambariai.flatMap((r) => r.kontur), bb = [Math.min(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[0])), Math.max(...all.map((q) => q[1]))];
  const levels = [...new Set(S.kambariai.map((r) => r.lygis || 0))].sort((a, b) => a - b);
  for (const l of levels) {
    // 1) aukštas
    if (l > 0 && !(await pg.evaluate((l) => N.App.p.levels.some((x) => x.idx === l), l))) { /* laiptai jau galėjo sukurti aukštą (Aruodo C1) */
      await step(`${l + 1} aukštas: „+ aukštas“`, async () => {
        let n = await click('#addUp', 900);
        if (await pg.isVisible('#dlg[open]')) { const b = (await pg.$('#dlg button[value="no"]')) || (await pg.$('#dlg button[value="blank"]')); /* „Pradėti tuščią“ – kambariai piešiami pagal specifikaciją */ if (b) { await b.click(); n++; } else { await pg.keyboard.press('Escape'); n++; } await pause(800); }
        tool = null; return n;
      }, () => pg.evaluate((l) => ({ ok: N.App.p.levels.some((x) => x.idx === l) && N.App.level === l, why: `aukštai ${N.App.p.levels.map((x) => x.idx).join(',')}, dabar ${N.App.level}` }), l));
    }
    let n0 = await setLevel(l);
    await fit(bb);
    /* aukštą sukūrė programa (pvz. laiptai – kopijuotas kontūras): žmogus ištrina nereikalingus kambarius (žymėti + Delete) */
    const auto = await pg.evaluate((l) => N.App.p.rooms.filter((r) => r.level === l && !N.isOutdoor(r)).map((r) => ({ id: r.id, c: N.G.centroid(r.pts) })), l);
    if (auto.length) await step(`${l + 1} a.: ištrinti programos sukurtą kontūrą (${auto.length} kamb.)`, async () => {
      let n = n0 + (await useTool('select')); n0 = 0;
      for (const r of auto) { n += await clickAt(r.c); await pg.keyboard.press('Delete'); await pause(500); n++; }
      return n;
    }, () => pg.evaluate((l) => { const k = N.App.p.rooms.filter((r) => r.level === l && !N.isOutdoor(r)).length; return { ok: k === 0, why: `liko ${k}` }; }, l));
    const A = (S.aukstai || []).find((x) => (x.lygis || 0) === l);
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
    for (const rm of S.kambariai.filter((r) => (r.lygis || 0) === l)) {
      const rect = isRect(rm.kontur);
      const before = await pg.evaluate((l) => N.App.p.rooms.filter((r) => r.level === l).map((r) => r.id), l);
      await step(`${l + 1} a.: kambarys „${rm.pavadinimas || rm.tipas}“ (${rect ? 'stačiakampis' : rm.kontur.length + ' kampų'})`, async () => {
        let n = n0; n0 = 0;
        n += await useTool(rect ? 'room' : 'poly');
        if (rm.tipas && (await pg.$(`#pb [data-rt="${rm.tipas}"]`)) && !(await pg.$(`#pb [data-rt="${rm.tipas}"].on`))) n += await click(`#pb [data-rt="${rm.tipas}"]`, 250);
        if (rect) { const xs = rm.kontur.map((q) => q[0]), ys = rm.kontur.map((q) => q[1]); n += await drag([Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]); }
        else { for (const q of rm.kontur) n += await clickAt(q); await pg.keyboard.press('Enter'); await pause(500); n++; }
        /* tipas: nupiešus kambarys pažymėtas – skydelyje „Kokia patalpa“ (data-settype), jei programa parinko kitą */
        if (rm.tipas) { const t = await pg.evaluate((before) => { const r = N.App.p.rooms.find((q) => !before.includes(q.id) && q.level === N.App.level); return r ? r.type : null; }, before); if (t && t !== rm.tipas && (await pg.isVisible(`#pb [data-settype="${rm.tipas}"]`))) n += await click(`#pb [data-settype="${rm.tipas}"]`, 400); }
        return n;
      }, () => pg.evaluate(([l, before, sp, tol, tipas]) => {
        const G = N.G, nw = N.App.p.rooms.filter((r) => r.level === l && !before.includes(r.id));
        if (!nw.length) return { ok: false, imp: true, why: 'kambarys nesukurtas (programa atmetė)' };
        // tikslumas: kiekvienas specifikacijos kampas turi kambario kampą ±tol ir atvirkščiai; plotas ±2 %
        const best = nw.map((r) => { const d1 = Math.max(...sp.map((q) => Math.min(...r.pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1]))))), d2 = Math.max(...r.pts.map((p) => Math.min(...sp.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))))); return { r, d: Math.max(d1, d2) }; }).sort((a, b) => a.d - b.d)[0];
        const a0 = G.absArea(sp), a1 = G.absArea(best.r.pts), okT = !tipas || best.r.type === tipas;
        return { ok: best.d <= tol && Math.abs(a1 - a0) <= a0 * 0.02 && okT, why: `kampų nuokrypis ${Math.round(best.d)} cm, plotas ${(a1 / 1e4).toFixed(2)} / ${(a0 / 1e4).toFixed(2)} m²${okT ? '' : `, tipas ${best.r.type} ≠ ${tipas}`}` };
      }, [l, before, rm.kontur, TOL, rm.tipas || null]));
    }
    // 3) laiptai
    for (const s of (S.laiptai || []).filter((x) => (x.lygis || 0) === l)) {
      await step(`${l + 1} a.: laiptai ${s.tipas}`, async () => {
        let n = await useTool('stairs');
        n += await click(`#pb [data-cat="${s.tipas}"]`, 400);
        n += await clickAt([s.x, s.y]);
        await pg.keyboard.press('Escape'); await pause(400); n++; tool = null;
        /* programa pritraukia prie sienos / pasuka – žmogus nutempia į vietą (žymėti + tempti) */
        const it = await pg.evaluate(([l, s]) => { const i = N.App.p.items.filter((q) => q.level === l && q.cat === s.tipas).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; return i ? { x: i.x, y: i.y, rot: i.rot || 0 } : null; }, [l, s]);
        if (it && s.rot != null && ((it.rot - s.rot) % 360 + 360) % 360 !== 0) { n += await useTool('select'); n += await clickAt([it.x, it.y]); for (let k = 0; k < 3 && (await pg.evaluate(([l, s]) => { const i = N.App.p.items.find((q) => q.level === l && q.cat === s.tipas); return i && ((((i.rot || 0) - s.rot) % 360) + 360) % 360 !== 0; }, [l, s])); k++) { await pg.keyboard.press('r'); await pause(400); n++; } }
        const it2 = await pg.evaluate(([l, s]) => { const i = N.App.p.items.filter((q) => q.level === l && q.cat === s.tipas)[0]; return i ? { x: i.x, y: i.y } : null; }, [l, s]);
        if (it2 && Math.hypot(it2.x - s.x, it2.y - s.y) > TOLX) { n += await useTool('select'); n += await drag([it2.x, it2.y], [s.x, s.y]); }
        return n;
      }, () => pg.evaluate(([l, s, tol]) => {
        const it = N.App.p.items.filter((i) => i.level === l && i.cat === s.tipas).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
        if (!it) return { ok: false, imp: !N.ITEMS[s.tipas], why: N.ITEMS[s.tipas] ? 'laiptai nepadėti' : `laiptų tipo ${s.tipas} nėra` };
        const d = Math.hypot(it.x - s.x, it.y - s.y); return { ok: d <= tol, why: `nuokrypis ${Math.round(d)} cm (padėta ${Math.round(it.x)}; ${Math.round(it.y)}, pasukta ${it.rot || 0}°)` };
      }, [l, s, TOL]));
    }
    // 4) angos
    for (const o of (S.angos || []).filter((x) => (x.lygis || 0) === l)) {
      const kind = o.rusis === 'door' ? 'door' : 'window';
      const before = await pg.evaluate((l) => N.App.p.openings.filter((x) => x.level === l).map((x) => x.id), l);
      await step(`${l + 1} a.: ${kind === 'door' ? 'durys' : 'langas'} ${o.plotis || ''}×${o.aukstis || ''} ties (${o.x}; ${o.y})`, async () => {
        let n = await useTool(kind);
        n += await clickAt([o.x, o.y]);
        const id = await pg.evaluate(([l, before]) => { const x = N.App.p.openings.find((q) => q.level === l && !before.includes(q.id)); return x ? x.id : null; }, [l, before]);
        if (!id) return n;
        const need = await pg.evaluate(([id, o]) => { const x = N.App.p.openings.find((q) => q.id === id); return { w: o.plotis && Math.abs(x.w - o.plotis) > 1, h: o.aukstis && Math.abs(x.h - o.aukstis) > 1 }; }, [id, o]);
        if (need.w || need.h) {
          if (!(await pg.isVisible('#pb #f-ow'))) { n += await useTool('select'); n += await clickAt([o.x, o.y]); }
          if (need.w && (await pg.isVisible('#pb #f-ow'))) { await pg.fill('#pb #f-ow', String(o.plotis)); await pg.press('#pb #f-ow', 'Tab'); await pause(350); n++; }
          if (need.h && (await pg.isVisible('#pb #f-oh'))) { await pg.fill('#pb #f-oh', String(o.aukstis)); await pg.press('#pb #f-oh', 'Tab'); await pause(350); n++; }
        }
        return n;
      }, () => pg.evaluate(([l, before, o, kind, tol]) => {
        const x = N.App.p.openings.filter((q) => q.level === l && !before.includes(q.id) && q.kind === kind).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
        if (!x) return { ok: false, why: 'anga nesukurta' };
        const d = Math.hypot(x.x - o.x, x.y - o.y), dw = o.plotis ? Math.abs(x.w - o.plotis) : 0, dh = o.aukstis ? Math.abs(x.h - o.aukstis) : 0;
        const tooBig = (o.plotis && N.WIN_MAX && kind === 'window' && o.plotis > N.WIN_MAX.w) || (o.aukstis && N.WIN_MAX && o.aukstis > N.WIN_MAX.h);
        return { ok: d <= tol && dw <= tol && dh <= tol, imp: !!tooBig && (dw > tol || dh > tol), why: `vieta ±${Math.round(d)} cm, plotis ${x.w}${o.plotis ? '/' + o.plotis : ''}, aukštis ${x.h}${o.aukstis ? '/' + o.aukstis : ''}` };
      }, [l, before, o, kind, TOL]));
    }
  }
  // 5) stogas
  if (S.stogas) {
    const sg = S.stogas;
    await step(`Stogas: ${sg.tipas}${sg.nuolydis ? ', ' + sg.nuolydis + '°' : ''}`, async () => {
      let n = 0;
      if (!(await pg.isVisible(`#pb [data-roof="${sg.tipas}"]`))) { n += await click('#steps [data-step="ext"]', 700); if (await pg.isVisible('#pb [data-extab="roof"]')) n += await click('#pb [data-extab="roof"]', 500); }
      if (!(await pg.$(`#pb [data-roof="${sg.tipas}"].on`))) n += await click(`#pb [data-roof="${sg.tipas}"]`, 900);
      if (sg.nuolydis && (await pg.isVisible('#pb #f-pitch'))) { const cur = +(await pg.inputValue('#pb #f-pitch')); if (Math.abs(cur - sg.nuolydis) > 0.5) { await pg.evaluate((v) => { const e = document.querySelector('#pb #f-pitch'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, sg.nuolydis); await pause(800); n++; } }
      return n;
    }, () => pg.evaluate(([sg, tol]) => {
      const p = N.App.p; if (!N.ROOF_TYPES[sg.tipas]) return { ok: false, imp: true, why: `stogo tipo ${sg.tipas} nėra` };
      let why = `tipas ${p.roof.type}`, ok = p.roof.type === sg.tipas;
      let m = null; try { m = N.RoofGeo.model(p); } catch (e) { /* */ }
      const faces = m ? m.roofs.flatMap((r) => r.faces || []) : [], pit = faces.length ? Math.max(...faces.map((f) => f.pitch || 0)) : null;
      if (sg.nuolydis) { why += `, nuolydis ${pit != null ? Math.round(pit) : '?'}° / ${sg.nuolydis}°`; ok = ok && pit != null && Math.abs(pit - sg.nuolydis) <= 1; }
      if (sg.kraigai && m) {
        const rl = m.roofs.flatMap((r) => ((r.lines || {}).ridge || []));
        const bad = sg.kraigai.filter((k) => !rl.some((x) => { const e = (P, Q) => Math.hypot(P[0] - Q[0], P[1] - Q[1]); const dd = Math.min(Math.max(e(x.a, k.a), e(x.b, k.b)), Math.max(e(x.a, k.b), e(x.b, k.a))); return dd <= tol && (k.z == null || Math.abs((x.a[2] + x.b[2]) / 2 - k.z) <= tol); }));
        why += `, kraigų ${sg.kraigai.length - bad.length}/${sg.kraigai.length} (programoje: ${rl.map((x) => `[${Math.round(x.a[0])};${Math.round(x.a[1])}]–[${Math.round(x.b[0])};${Math.round(x.b[1])}] z${Math.round(x.a[2])}`).join(', ')})`;
        ok = ok && !bad.length;
      }
      return { ok, why };
    }, [sg, TOL]));
  }
  // 6) erkeriai / balkonai – plano daiktai (Išorė): kol kas tik patikra, ar toks daiktas yra (dėjimas – kitame rate)
  for (const e of [].concat(S.erkeriai || [], S.balkonai || [])) {
    await step(`${(e.lygis || 0) + 1} a.: ${e.tipas}`, async () => 1, () => pg.evaluate((e) => ({ ok: false, imp: !N.ITEMS[e.tipas], why: N.ITEMS[e.tipas] ? 'matuoklis dar nededa (kitas ratas)' : `daikto ${e.tipas} nėra` }), e));
  }
  // 7) kopijuotojo pažymėti neįmanomi dalykai
  for (const x of S.neimanoma || []) await step(`NEĮMANOMA: ${x.kas}`, async () => x.paspaudimu || 1, async () => ({ ok: false, imp: true, why: 'programoje padaryti negalima (kopijuotojo pažyma)' }));
  st.pct = st.clicks ? (100 * st.good) / (st.good + st.bad + 100 * st.imp) : 0;
  return st;
}

(async () => {
  const t0 = Date.now();
  const { dir, specs } = loadSpecs();
  if (!specs.length) { console.log('ARUODO-KOPIJA: specifikacijų nėra (docs/aruodas/namai/*.json)'); process.exit(1); }
  console.log(`specifikacijos: ${path.relative(ROOT, dir)} (${specs.length})`);
  const out = [];
  for (const S of specs) {
    const A = await L.open({ viewport: { width: 1600, height: 1000 } });
    let st;
    try {
      await A.pg.evaluate(() => { localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
      st = await build(A.pg, S);
    } catch (e) { st = { steps: [{ name: 'matuoklis lūžo', n: 0, ok: false, why: e.message.slice(0, 200) }], good: 0, bad: 0, imp: 0, clicks: 0, pct: 0 }; }
    st.err = A.log.err.slice(0, 3);
    await A.close();
    out.push({ id: S.id, pavadinimas: S.pavadinimas || S.id, saltinis: S.saltinis || '', ...st });
    console.log(`${S.id}: ${st.pct.toFixed(1)} % (paspaudimų ${st.clicks}: geri ${st.good}, blogi ${st.bad}, neįmanomi ${st.imp} × 100)`);
    st.steps.filter((s) => !s.ok).forEach((s) => console.log(`   ✗ ${s.imp ? 'NEĮMANOMA ' : ''}${s.name} [${s.n}] – ${s.why}`));
  }
  const G = out.reduce((a, x) => ({ good: a.good + x.good, bad: a.bad + x.bad, imp: a.imp + x.imp }), { good: 0, bad: 0, imp: 0 });
  const tot = G.good + G.bad + 100 * G.imp, pct = tot ? (100 * G.good) / tot : 0;
  let head = '?'; try { head = require('child_process').execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch (e) { /* */ }
  const md = [`# Aruodo kopija – matuoklis (KOKYBĖ)`, ``, `commit ${head} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · specifikacijos \`${path.relative(ROOT, dir)}\` · \`node tests/kokybe-aruodo-kopija.js\``, ``,
    `Savininko taisyklė: ≥ 95 % paspaudimų duoda tokį pat namą (±${TOL} cm: kambariai, aukštai, lubų aukščiai, laiptai, angos, stogas); neįmanomas dalykas – 1 paspaudimas = 100 klaidų. Procentas = geri / (geri + blogi + 100 × neįmanomi).`, ``,
    `**Iš viso: ${pct.toFixed(1)} %** (geri ${G.good}, blogi ${G.bad}, neįmanomi ${G.imp}) – ${pct >= 95 ? '✅' : '❌'} riba 95 %`, ``,
    `| Namas | % | Paspaudimų | Geri | Blogi | Neįmanomi | Kas krenta |`, `|---|---|---|---|---|---|---|`,
    ...out.map((x) => `| ${x.id} ${x.pavadinimas !== x.id ? '– ' + x.pavadinimas : ''} | **${x.pct.toFixed(1)} %** | ${x.clicks} | ${x.good} | ${x.bad} | ${x.imp} | ${x.steps.filter((s) => !s.ok).map((s) => `${s.imp ? 'NEĮMANOMA: ' : ''}${s.name} (${s.n}) – ${s.why}`).join('; ').replace(/\|/g, '/').slice(0, 900) || '–'} |`), ``,
    `## Žingsniai`, ``, ...out.flatMap((x) => [`### ${x.id}`, ``, ...x.steps.map((s) => `- ${s.ok ? '✅' : s.imp ? '⛔' : '❌'} ${s.name} – ${s.n} pasp.${s.why ? ' – ' + s.why : ''}`), ``])].join('\n');
  fs.mkdirSync(path.join(ROOT, 'docs', 'reports'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs', 'reports', 'aruodo-kopija.md'), md + '\n');
  fs.writeFileSync(path.join(ROOT, 'docs', 'reports', 'aruodo-kopija.json'), JSON.stringify({ head, at: new Date().toISOString(), pct, ...G, namai: out }, null, 1) + '\n');
  R.chk(pct >= 95, `(AR) Aruodo kopija: ${pct.toFixed(1)} % (≥ 95 %; geri ${G.good}, blogi ${G.bad}, neįmanomi ${G.imp} × 100; namų ${out.length})`, 'P', out.map((x) => `${x.id} ${x.pct.toFixed(1)} %`).join(', '));
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
})().catch((e) => { console.log('KOKYBE-ARUODO-KOPIJA: KRENTA – matuoklis lūžo: ' + e.message); process.exit(1); });
