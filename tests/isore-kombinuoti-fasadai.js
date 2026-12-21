// X / Išorė (kombinuoti fasadai): keli apdailos variantai vienam namui – zonos (pagrindinis / viršutiniai aukštai / akcentai / cokolis / atskira siena), šablonai,
// plotas ir kaina kiekvienai medžiagai, siūlės / apvadai tarp medžiagų (3D + sąmata). Naudojimas: node tests/isore-kombinuoti-fasadai.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-kombinuoti-fasadai');
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'dviaukstis-180');
  await A.pg.evaluate(() => N.Isore.load());
  await A.pg.addScriptTag({ content: require('../tools/isore-zfight.js') });
  const settle = async (ms) => { await A.pg.evaluate(() => { N.App.v3.rebuild(); }); await A.pg.waitForTimeout(400); await A.pg.waitForFunction(() => !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 20000 }).catch(() => {}); await A.pg.waitForTimeout(ms || 500); };

  /* 1) šablonai: kiekvienas keičia zonas, turi ≥ 2 medžiagas, plotai sutampa su sąmata */
  const cmb = await A.pg.evaluate(() => {
    const p = N.App.p, S = N.IsoreSkydelis, F = N.Core.facade, out = [], base = Math.round(N.estimate(p).total);
    for (const c of S.combos) {
      const q = N.clone(p); q._rev = (q._rev || 0) + 5000; const r = S.applyCombo(q, c[0]); q._rev++;
      const E = N.estimate(q), sm = F.materialSummary(q), se = F.seams(q);
      const lineA = (E.lines || []).filter((l) => /^FAS-(0[1-46-9]|10|12)$/.test(l.id) && !/apvadai|kampų lentos/i.test(l.name || '')).reduce((s, l) => s + l.qty, 0);
      const lineC = (E.lines || []).filter((l) => l.stage === 'facade' && /^(FAS-(0[1-46-9]|10|12)|FAS-05|SIL-0[1-3])$/.test(l.id) && !/apvadai|kampų lentos/i.test(l.name || '')).reduce((s, l) => s + (l.t || 0), 0);
      const d = N.Isore.delta.fn(p, (x) => S.applyCombo(x, c[0]));
      out.push({ id: c[0], ok: r.ok, n: sm.rows.length, area: sm.area, lineA, cost: sm.cost, lineC, dTot: Math.round(E.total) - base, d: d.delta, seam: se.len, items: se.items.length, seamLine: (E.lines || []).some((l) => /Fasado siūlės|Fasade seams/.test(l.name || '')) });
    }
    return { out, ncombos: S.combos.length };
  });
  R.chk(cmb.ncombos >= 10, `${cmb.ncombos} fasado kombinacijų šablonų`, 'X');
  cmb.out.forEach((c) => {
    R.chk(c.ok && c.n >= 2, `${c.id}: pritaikyta, medžiagų zonose: ${c.n}`, 'X');
    R.chk(Math.abs(c.area - c.lineA) <= Math.max(1.5, c.area * 0.015), `${c.id}: Σ medžiagų plotas ${c.area.toFixed(1)} m² = sąmatos FAS plotas ${c.lineA.toFixed(1)} m²`, 'X');
    R.chk(Math.abs(c.d - c.dTot) < 1, `${c.id}: kainos pokytis iš anksto ${Math.round(c.d)} € = faktinis ${c.dTot} €`, 'X');
    R.chk(c.cost > 0 && Math.abs(c.cost - c.lineC) <= Math.max(500, c.lineC * 0.25), `${c.id}: suvestinės kaina ~${Math.round(c.cost)} € ≈ sąmatos fasado eilutės ${Math.round(c.lineC)} €`, 'X');
  });
  const withSeam = cmb.out.filter((c) => c.items > 0);
  R.chk(withSeam.length >= 6 && withSeam.every((c) => c.seamLine && c.seam > 1), `siūlių šablonai: ${withSeam.length}, kiekvienas su sąmatos eilute (siūlės ${withSeam.map((c) => c.seam.toFixed(0) + ' m').join(', ')})`, 'X');
  R.chk(cmb.out.filter((c) => c.items === 0).every((c) => !c.seamLine), 'kur medžiagos nesikeičia – siūlių eilutės nėra', 'X');
  R.chk(new Set(cmb.out.map((c) => Math.round(c.dTot))).size >= 8, 'šablonai duoda skirtingas kainas', 'X');

  /* 2) skydelis: zonų pasirinkimai, šablonų mygtukai, suvestinė; sienos pasirinkimas plane */
  const ui = await A.pg.evaluate(() => {
    const p = N.App.p, S = N.IsoreSkydelis, F = N.Core.facade;
    S.applyCombo(p, 'tinkas-mediena-klinkeris'); N.App.commit();
    const h1 = S.facHTML(p, { kind: 'facadeZone', role: 'main', key: null });
    const key = (F.zones(p).walls.find((w) => w.li === 0 && w.key) || {}).key;
    const h2 = key ? S.facHTML(p, { kind: 'wall', key, wall: { ext: true } }) : '';
    return { key, zones: (h1.match(/data-act="czone"/g) || []).length, combos: (h1.match(/data-act="ccombo"/g) || []).length, rows: (h1.match(/<tr>/g) || []).length, seamChips: (h1.match(/data-act="cseam"/g) || []).length, wallSel: /data-act="cwall"/.test(h2), noWallSel: !/data-act="cwall"/.test(h1) };
  });
  R.chk(ui.zones === 4 && ui.combos >= 10 && ui.rows >= 3 && ui.seamChips >= 6, `fasado skydelis: ${ui.zones} zonų pasirinkimai, ${ui.combos} šablonų, ${ui.rows} suvestinės eilučių, ${ui.seamChips} siūlių mygtukai`, 'X');
  R.chk(ui.key && ui.wallSel && ui.noWallSel, 'pasirinkus sieną plane – „Ši siena“ pasirinkimas (pagrindiniame – nėra)', 'X');

  /* 3) skydelio veiksmai: zona, siena, akcentų vieta, cokolio aukštis, siūlė, šablonas */
  const act = await A.pg.evaluate(() => {
    const p = N.App.p, S = N.IsoreSkydelis, F = N.Core.facade, C = S.combined, ex = () => p.exterior, out = {};
    const clickEl = (act, id) => ({ target: { closest: (q) => (q === `[data-act="${act}"]` ? { dataset: { id } } : null) } });
    S.applyCombo(p, 'tinkas-mediena');
    C.input({ target: { dataset: { act: 'czone', z: 'upper' }, value: 'fac-fc-grey' } }, null, p); out.upper = ex().upper;
    C.input({ target: { dataset: { act: 'czone', z: 'accent' }, value: 'fac-brick-red' } }, null, p); out.accent = ex().accent; out.accentOn = ex().accentOn;
    C.click(clickEl('caccon', 'entrance'), null, p); out.accentOn2 = ex().accentOn; out.zEnt = F.zones(p).accentOn;
    C.input({ target: { dataset: { act: 'czone', z: 'plinth' }, value: 'fac-stone' } }, null, p); C.click(clickEl('cplh', '100'), null, p); out.plinth = [ex().plinthMat, ex().plinthH];
    const key = (F.zones(p).walls.find((w) => w.li === 1 && w.key) || F.zones(p).walls.find((w) => w.key) || {}).key; const n0 = F.materialSummary(p).rows.length;
    C.input({ target: { dataset: { act: 'cwall' }, value: 'fac-wood-black' } }, { kind: 'wall', key }, p); out.wallFac = ((p.wallProps || {})[key] || {}).fac; out.n1 = F.materialSummary(p).rows.length; out.n0 = n0;
    out.hasBlack = F.materialSummary(p).rows.some((r) => r.mat === 'fac-wood-black');
    C.click(clickEl('cwall-clear', ''), null, p); out.cleared = !Object.values(p.wallProps || {}).some((w) => w && w.fac);
    C.click(clickEl('cseam', 'wood'), null, p); out.seam = ex().seam && ex().seam.style; C.click(clickEl('cseam', ''), null, p); out.seamOff = !ex().seam;
    C.click(clickEl('ccombo', 'skandinaviskas'), null, p); out.combo = [ex().facade, ex().accent, ex().accentOn];
    return out;
  });
  R.chk(act.upper === 'fac-fc-grey' && act.accent === 'fac-brick-red' && act.accentOn2 === 'entrance' && act.zEnt === 'entrance', `zonų pasirinkimai: viršutiniai ${act.upper}, akcentas ${act.accent} (${act.accentOn2}→${act.zEnt})`, 'X');
  R.chk(act.plinth[0] === 'fac-stone' && act.plinth[1] === 100, `cokolis: ${act.plinth.join(' / ')}`, 'X');
  R.chk(act.wallFac === 'fac-wood-black' && act.hasBlack && act.cleared, 'atskiros sienos medžiaga pasirenkama ir šalinama; suvestinėje atsiranda nauja medžiaga', 'X');
  R.chk(act.seam === 'wood' && act.seamOff && act.combo[0] === 'fac-wood-red' && act.combo[2] === 'gables', 'siūlės ir šablono mygtukai veikia', 'X');

  /* 4) 3D: siūlės / apvadai matosi, durys nenutrauktos, z-fighting nėra, kampų profiliai */
  const d3 = [];
  for (const id of ['tinkas-mediena-klinkeris', 'akcentine-klinkerio-siena', 'frontonai-mediena']) {
    await A.pg.evaluate((id) => { const p = N.App.p; N.IsoreSkydelis.applyCombo(p, id); N.App.commit(); }, id);
    await settle(700);
    d3.push(Object.assign({ id }, await A.pg.evaluate(() => {
      let n = 0, tris = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.zone === 'seam') { n++; const g = m.geometry; tris += g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0; } });
      const S = N.Core.facade.seams(N.App.p), z = window.__isoreZF();
      return { n, tris, items: S.items.length, types: [...new Set(S.items.map((i) => i.type))].join(','), zf: z.groups.filter((g) => /seam/.test(g.k)).map((g) => g.k + ' ×' + g.n) };
    })));
  }
  d3.forEach((x) => R.chk(x.items === 0 ? x.n === 0 : x.n > 0 && x.tris > 20, `${x.id}: siūlės 3D (${x.items} dalių: ${x.types || '–'}; tinkleliai ${x.n}, trikampiai ${x.tris})`, 'X'));
  R.chk(d3.every((x) => !x.zf.length), 'siūlės: z-fighting nėra' + (d3.some((x) => x.zf.length) ? ' – ' + d3.flatMap((x) => x.zf).join('; ') : ''), 'X');
  const cut = await A.pg.evaluate(() => { const p = N.App.p, S = N.Core.facade.seams(p); N.IsoreSkydelis.applyCombo(p, 'tinkas-klinkerio-cokolis'); const S2 = N.Core.facade.seams(p); return { pl: S2.items.filter((i) => i.type === 'plinth').length, len: S2.plinth }; });
  R.chk(cut.pl >= 2, `cokolio juosta nutraukiama ties durimis / langais: ${cut.pl} atkarpos, ${cut.len.toFixed(1)} m`, 'X');

  /* 5) projekto įrašymas / atkūrimas */
  const sv = await A.pg.evaluate(() => { const p = N.App.p; N.IsoreSkydelis.applyCombo(p, 'tinkas-mediena-klinkeris'); const q = JSON.parse(JSON.stringify(p)); q._rev = (q._rev || 0) + 3; const F = N.Core.facade; return { seam: q.exterior.seam, same: F.materialSummary(q).rows.length === F.materialSummary(p).rows.length, len: Math.abs(F.seams(q).len - F.seams(p).len) < 0.01 }; });
  R.chk(sv.seam && sv.seam.style === 'metal' && sv.same && sv.len, 'kombinacija išsaugoma projekte (p.exterior) ir atkuriama', 'X');

  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-KOMBINUOTI-FASADAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
