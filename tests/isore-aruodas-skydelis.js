// X / Išorė (Aruodo kopijuotojo spragos – valdikliai): „Pridėti atskirą stogą“ matomas ir pažymėjus stogą; galų forma (frontonai / pusvalmis / valmas); kraigo kryptis skirtuke „Stogas“;
// atskiro stogo „kraigas žemesnis“, aukštis, frontono iškyša; kukulių ir priestatų (erkeris, balkonas) tikslūs laukai (vieta, plotis, gylis, aukštis). Naudojimas: node tests/isore-aruodas-skydelis.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-aruodas-skydelis');
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'dviaukstis-180');
  const pg = A.pg;
  await pg.evaluate(() => N.Isore.load());
  const vis = (sel) => pg.evaluate((s) => !!(document.querySelector(s) || {}).offsetParent, sel);
  const setVal = (sel, v) => pg.evaluate(([s, v]) => { const el = document.querySelector(s); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, v]);
  await pg.evaluate(() => { N.App.p.roof.type = 'gable'; N.App.p.roof.pitch = 40; N.App.p.roof.ridge = undefined; N.App.p._rev++; N.App.commit(); });
  await pg.click('[data-step="out"]'); await pg.waitForTimeout(900);
  await pg.click('[data-extab="roof"]'); await pg.waitForTimeout(700);

  /* 1) skirtukas „Stogas“ */
  R.chk(await vis('[data-rpadd="1"]'), 'skirtuke „Stogas“: „Pridėti atskirą stogą“ matomas', 'X');
  R.chk(await vis('[data-act="ridge-dir"][data-id="across"]'), 'skirtuke „Stogas“: kraigo krypties valdiklis', 'X');
  R.chk(await vis('[data-rends="half"]'), 'skirtuke „Stogas“: galų formos valdiklis', 'X');
  await pg.click('[data-act="ridge-dir"][data-id="across"]'); await pg.waitForTimeout(500);
  const rg = await pg.evaluate(() => N.App.p.roof.ridge);
  R.chk(rg === 'across', `kraigo kryptis „across“ nustatyta (${rg})`, 'X');
  await pg.click('[data-act="ridge-dir"][data-id="across"]'); await pg.waitForTimeout(400);
  const rg2 = await pg.evaluate(() => N.App.p.roof.ridge);
  R.chk(rg2 === 'along', `pakartotinis spustelėjimas perjungia kryptį (across → ${rg2})`, 'X');
  await pg.click('[data-act="ridge-dir"][data-id="across"]'); await pg.waitForTimeout(400);
  await pg.click('[data-rends="half"]'); await pg.waitForTimeout(500);
  const ends = await pg.evaluate(() => { const m = N.RoofGeo.model(N.App.p), e = (m.main.edges || []).filter((x) => x.isEnd); return { n: e.length, half: e.filter((x) => x.mode === 'half').length, cfg: (N.App.p.roof.edges || []).length }; });
  R.chk(ends.n >= 2 && ends.half === ends.n, `galai pusvalmiai: ${ends.half} iš ${ends.n} galų (įrašų ${ends.cfg})`, 'X');
  await pg.click('[data-rends="slope"]'); await pg.waitForTimeout(400);
  const sl = await pg.evaluate(() => (N.RoofGeo.model(N.App.p).main.edges || []).filter((x) => x.isEnd).every((x) => x.mode === 'slope'));
  R.chk(sl, 'galai – valmas (šlaitai)', 'X');
  await pg.click('[data-rends="gable"]'); await pg.waitForTimeout(400);

  /* 2) atskiro stogo dialogas */
  await pg.click('[data-rpadd="1"]'); await pg.waitForTimeout(600);
  const boxes = await pg.$$eval('dialog[open] input[name="rr"]', (els) => els.map((e) => e.value));
  R.chk(boxes.length >= 1, `atskiro stogo dialoge patalpų: ${boxes.length}`, 'X');
  const types = await pg.$$eval('dialog[open] select[name="rt"] option', (os) => os.map((o) => o.value));
  R.chk(['gable', 'hip', 'shed', 'flat', 'barn', 'mansard', 'pyramid', 'cone'].every((k) => types.includes(k)), `atskiro stogo tipai: ${types.join(', ')}`, 'X');
  await pg.click('dialog[open] button[value="no"]').catch(() => {}); await pg.waitForTimeout(300);

  /* 3) pažymėtas stogas (3D) – tie patys valdikliai */
  await pg.evaluate(() => N.App.select({ kind: 'roof', id: 'main' })); await pg.waitForTimeout(700);
  R.chk(await vis('[data-rpadd="1"]'), 'pažymėjus stogą: „Pridėti atskirą stogą“ matomas', 'X');
  R.chk(await vis('[data-act="rends"][data-id="half"]'), 'pažymėjus stogą: galų forma', 'X');
  R.chk(await vis('[data-act="ridge-dir"]'), 'pažymėjus stogą: kraigo kryptis', 'X');

  /* 4) atskiro stogo laukai */
  const part = await pg.evaluate(() => { const p = N.App.p, rm = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r))[0]; p.roofs = [{ id: 'rfT', rooms: [rm.id], type: 'gable', pitch: 30, overhang: 40 }]; p._rev++; N.App.commit(); N.App.select({ kind: 'roofpart', id: 'rfT' }); return rm.id; });
  await pg.waitForTimeout(700);
  R.chk(await vis('#f-rpdrop') && await vis('#f-rpraise') && await vis('#f-rprake') && await vis('[data-act="ridge-drop"]'), 'atskiro stogo skydelis: kraigas žemesnis, aukštis, frontono iškyša', 'X');
  await setVal('#f-rpdrop', '40'); await setVal('#f-rpraise', '60'); await setVal('#f-rprake', '15');
  const pr = await pg.evaluate(() => { const r = N.App.p.roofs[0]; return { drop: r.ridgeDrop, raise: r.raise, rake: r.ovRake }; });
  R.chk(pr.drop === 40 && pr.raise === 60 && pr.rake === 15, `laukai įrašyti: drop ${pr.drop}, raise ${pr.raise}, rake ${pr.rake}`, 'X');

  /* 5) kukulė pagal tikslius laukus, 6) priestatas pagal tikslius laukus */
  await pg.evaluate(() => { N.App.p.roofs = []; N.App.p._rev++; N.App.commit(); N.App.select({ kind: 'roof', id: 'main' }); });
  await pg.waitForTimeout(700);
  await pg.evaluate(() => document.querySelectorAll('details.mu').forEach((d) => { d.open = true; }));
  const dw = await pg.evaluate(() => { const b = N.levelGeom(N.App.p, 1).walls; const bb = N.G.bbox(N.App.p.rooms.filter((r) => r.level === 1).flatMap((r) => r.pts)); return { x: Math.round((bb.x0 + bb.x1) / 2), y: Math.round(bb.y1 - 120) }; });
  for (const [k, v] of [['x', dw.x], ['y', dw.y], ['w', 180], ['hf', 150], ['ww', 140], ['wh', 100], ['wsill', 40]]) await setVal(`[data-act="win-f"][data-k="${k}"]`, String(v));
  await pg.evaluate(() => { const sel = document.querySelector('[data-act="sky"]'); if (sel) { sel.value = 'dormer-gable-150'; sel.dispatchEvent(new Event('change', { bubbles: true })); } });
  await pg.waitForTimeout(300);
  await pg.evaluate(() => document.querySelectorAll('details.mu').forEach((d) => { d.open = true; }));
  for (const [k, v] of [['x', dw.x], ['y', dw.y], ['w', 180], ['hf', 150], ['ww', 140], ['wh', 100], ['wsill', 40]]) await setVal(`[data-act="win-f"][data-k="${k}"]`, String(v));
  await pg.click('[data-act="win-add"]'); await pg.waitForTimeout(600);
  const wn = await pg.evaluate(() => (N.App.p.roof.windows || []).map((w) => ({ preset: w.preset, w: w.w, hf: w.hf, ww: w.ww, wh: w.wh, wsill: w.wsill, x: w.x, y: w.y })));
  R.chk(wn.length === 1 && wn[0].w === 180 && wn[0].hf === 150 && wn[0].ww === 140 && wn[0].wh === 100 && wn[0].wsill === 40 && wn[0].x === dw.x, `kukulė pagal laukus: ${JSON.stringify(wn[0] || null)}`, 'X');

  await pg.evaluate(() => N.App.select({ kind: 'roof', id: 'main' })); await pg.waitForTimeout(500);
  await pg.evaluate(() => document.querySelectorAll('details.mu').forEach((d) => { d.open = true; }));
  const southMid = await pg.evaluate(() => { const bb = N.G.bbox(N.App.p.rooms.filter((r) => r.level === 0).flatMap((r) => r.pts)); return [Math.round((bb.x0 + bb.x1) / 2), bb.y1]; });
  const hasAr = await vis('[data-act="ar-add"]');
  R.chk(hasAr, 'priestatų blokas (erkeris / balkonas) skydelyje', 'X');
  if (hasAr) {
    await pg.evaluate(() => { const t = document.querySelector('[data-act="ar-type"]'); if (t) { t.value = 'bay'; t.dispatchEvent(new Event('change', { bubbles: true })); } });
    await pg.waitForTimeout(300);
    await pg.evaluate(() => document.querySelectorAll('details.mu').forEach((d) => { d.open = true; }));
    for (const [k, v] of [['x', southMid[0]], ['py', southMid[1]], ['level', 0], ['w', 320], ['d', 90], ['h', 250], ['trap', 40]]) await setVal(`[data-act="ar-n"][data-k="${k}"]`, String(v));
    await pg.click('[data-act="ar-add"]'); await pg.waitForTimeout(600);
    const ar = await pg.evaluate(() => (N.App.p.exterior.arch || []).map((a) => ({ type: a.type, w: a.w, d: a.d, h: a.h, trap: a.trap, level: a.level, a: a.a })));
    R.chk(ar.length >= 1 && ar[0].type === 'bay' && ar[0].w === 320 && ar[0].d === 90 && ar[0].h === 250 && ar[0].trap === 40, `erkeris pagal laukus: ${JSON.stringify(ar[0] || null)}`, 'X');
    R.chk(ar[0] && Math.abs(ar[0].a[0] + 160 - southMid[0]) <= 200, 'erkerio vieta – prie nurodyto taško, nepririšta prie pirmos angos', 'X');
  }
  /* 7) vienšlaitis (kryptis), mansarda (nuolydžiai), plokščias (parapetas skaičiumi), atskiro stogo kraigo kryptis */
  await pg.evaluate(() => { const p = N.App.p; p.roofs = []; p.exterior.arch = []; p.roof.windows = []; p.roof.type = 'shed'; p.roof.pitch = 12; delete p.roof.dir; p._rev++; N.App.commit(); N.App.select(null); });
  await pg.click('[data-extab="roof"]').catch(() => {}); await pg.waitForTimeout(600);
  R.chk(await vis('[data-rmdir="N"]'), 'vienšlaitis: „Šlaitas žemėja“ valdiklis pagrindiniam stogui', 'X');
  const lowOf = () => pg.evaluate(() => { const f = N.RoofGeo.model(N.App.p).main.faces[0]; return f ? f.dir.join(',') : null; });
  await pg.click('[data-rmdir="N"]'); await pg.waitForTimeout(500);
  const d1 = await lowOf(); await pg.click('[data-rmdir="S"]'); await pg.waitForTimeout(500); const d2 = await lowOf();
  R.chk(d1 && d2 && d1 !== d2 && d1 === '0,-1' && d2 === '0,1', `vienšlaičio žemoji pusė: N → ${d1}, S → ${d2}`, 'X');
  await pg.evaluate(() => { const p = N.App.p; p.roof.type = 'mansard'; p.roof.pitch = 45; p._rev++; N.App.commit(); });
  await pg.click('[data-extab="roof"]').catch(() => {}); await pg.waitForTimeout(600);
  R.chk(await vis('#f-mlow') && await vis('#f-mup'), 'mansarda: apatinio / viršutinio nuolydžio laukai', 'X');
  await setVal('#f-mlow', '70'); await setVal('#f-mup', '25');
  const ms = await pg.evaluate(() => N.App.p.roof.mansard);
  R.chk(ms && ms.low === 70 && ms.up === 25, `mansardos nuolydžiai ${JSON.stringify(ms)}`, 'X');
  await pg.evaluate(() => { const p = N.App.p; p.roof.type = 'flat'; p._rev++; N.App.commit(); });
  await pg.click('[data-extab="roof"]').catch(() => {}); await pg.waitForTimeout(600);
  R.chk(await vis('#f-rparap'), 'plokščias: parapeto aukščio laukas', 'X');
  await setVal('#f-rparap', '110');
  const pp = await pg.evaluate(() => N.App.p.roof.parapet);
  R.chk(pp === 110, `parapetas ${pp} cm`, 'X');
  await pg.evaluate(() => { const p = N.App.p, rm = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r))[0]; p.roof.type = 'gable'; p.roofs = [{ id: 'rfV', rooms: [rm.id], type: 'gable', pitch: 30, overhang: 40 }]; p._rev++; N.App.commit(); N.App.select({ kind: 'roofpart', id: 'rfV' }); });
  await pg.waitForTimeout(700);
  R.chk(await vis('[data-act="ridge-dir"][data-rt="rfV"]'), 'atskiro stogo kraigo krypties valdiklis', 'X');
  await pg.click('[data-act="ridge-dir"][data-rt="rfV"][data-id="across"]'); await pg.waitForTimeout(400);
  const rr = await pg.evaluate(() => N.App.p.roofs[0].ridge);
  R.chk(rr === 'across', `atskiro stogo kraigas ${rr}`, 'X');
  /* 8) stiklinti frontonai */
  await pg.evaluate(() => { const p = N.App.p; p.roofs = []; p.roof.type = 'gable'; p.roof.pitch = 40; p.exterior.gableWin = 'none'; delete p.exterior.gableGlass; p._rev++; N.App.commit(); N.App.select(null); });
  await pg.click('[data-extab="roof"]').catch(() => {}); await pg.waitForTimeout(600);
  R.chk(await vis('[data-rgg="1"]'), 'frontonų stiklinimo valdiklis', 'X');
  const n0 = await pg.evaluate(() => Math.round(N.estimate(N.App.p).total));
  await pg.click('[data-rgg="1"]'); await pg.waitForTimeout(900);
  const gg = await pg.evaluate(async () => { N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 1200)); for (let k = 0; k < 100 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 600)); let n = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.zone === 'gablewin') n++; }); const E = N.estimate(N.App.p); return { on: !!N.App.p.exterior.gableGlass, n, line: (E.lines || []).some((l) => /Stiklinti frontonai/.test(l.name || '')), tot: Math.round(E.total) }; });
  R.chk(gg.on && gg.n > 0 && gg.line && gg.tot > n0, `stiklinti frontonai: 3D tinkleliai ${gg.n}, sąmatoje eilutė, kaina ${n0} → ${gg.tot} €`, 'X');
  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-ARUODAS-SKYDELIS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
