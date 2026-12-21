// X / Išorė (dažniausi LT namų išorės sprendimai): saulės elektrinė ↔ inžinerija (kWp, inverteris garaže), EV įkroviklis ir lauko lizdai,
// kaminų stiliai, sniego užtvarai ant stogo, stogo lipynė, fasado šiltinimo storis su pjūviu – plane / 3D / sąmatoje; be konsolės klaidų, be z-fighting.
// Naudojimas: node tests/isore-lt-sprendimai.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-lt-sprendimai');
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'su-garazu-120');
  await A.pg.addScriptTag({ content: require('../tools/isore-zfight.js') });
  const settle = async (ms) => { await A.pg.evaluate(() => { N.App.v3.rebuild(); }); await A.pg.waitForTimeout(ms || 900); };
  const lines = (re) => A.pg.evaluate((s) => (N.estimate(N.App.p).lines || []).filter((l) => new RegExp(s).test(l.id)).map((l) => l.id + ':' + (+l.qty).toFixed(1) + ':' + Math.round(l.total || 0)), re.source);
  const price = () => A.pg.evaluate(() => Math.round(N.estimate(N.App.p).total));
  const zf = () => A.pg.evaluate(() => { const r = window.__isoreZF(); return { tris: r.tris, groups: r.groups.filter((g) => /arch|snowroof|roofladder|chimney|evchar|outlet|solar/i.test(g.k)).map((g) => g.k + ' ×' + g.n) }; });

  /* 1) saulės elektrinė */
  const p0 = await price();
  const so = await A.pg.evaluate(async () => {
    const p = N.App.p, v = N.IsoreFable.solar.variants[0].id;
    p.exterior = p.exterior || {}; p.exterior.solar = { variant: v, fable: 'saules-elektrine' }; p.utilities = p.utilities || {}; p.utilities.solar = 0; p._rev++; N.App.commit(); N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 400)); for (let k = 0; k < 80 && (N.App.v3._busy || N.App.v3._compiling); k++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 300));
    const m = N.Core.facade.solarModel(p), inv = p.items.find((i) => i.cat === 'pv-inverter'), garage = inv && p.rooms.find((r) => r.id === inv.room || (r.type === 'garage' && N.G.pointInPoly && N.G.pointInPoly([inv.x, inv.y], r.pts)));
    const g3 = new (N.App.v3.THREE || window.THREE).Group(); N.FURN_EXT.pvInverter(g3, 45, 20, 58); const in3d = g3.children.length > 2 && !!N.ITEMS['pv-inverter'].model;
    const r1 = { n: m.n, kW: m.kW, U: p.utilities.solar, orient: m.orient, yield: m.yield, inv: !!inv, invAuto: inv && inv.auto, garage: !!garage, in3d };
    p.exterior.solar.kW = 5; p._rev++; N.App.commit(); r1.U5 = p.utilities.solar; r1.n5 = N.Core.facade.solarModel(p).n;
    delete p.exterior.solar.kW; p._rev++; N.App.commit(); r1.Uall = p.utilities.solar;
    return r1;
  });
  R.chk(so.n > 0 && so.kW > 3, `saulės elektrinė: ${so.n} modulių, ${(so.kW || 0).toFixed(1)} kWp`, 'X');
  R.chk(Math.abs(so.U - +so.kW.toFixed(1)) < 0.05, `kWp perduota inžinerijai (utilities.solar = ${so.U})`, 'X');
  R.chk(so.orient && Object.keys(so.orient).length >= 1 && so.yield > 1000, `orientacijų suvestinė ${JSON.stringify(so.orient)}, metinė gamyba ~${Math.round(so.yield)} kWh`, 'X');
  R.chk(so.inv && so.invAuto === 'pv' && so.in3d, `inverteris: automatinis plano daiktas${so.garage ? ' garaže' : ''}, matosi 3D (${JSON.stringify([so.inv, so.invAuto, so.in3d])})`, 'X');
  R.chk(so.U5 > 0 && so.U5 < so.U && so.n5 < so.n, `riba 5 kW: ${so.n5} modulių, U.solar = ${so.U5}`, 'X');
  R.chk(Math.abs(so.Uall - so.U) < 0.05, 'visas tinkamas stogas grąžina kWp', 'X');
  const sl = await lines(/^(ELE-06|NAM-SAE-02)/);
  R.chk(sl.length && (await price()) > p0, `saulės elektrinė sąmatoje: ${sl.join(',')}`, 'X');
  const eng = await A.pg.evaluate(() => { const e = N.Norms.energy(N.App.p); return e ? { pv: e.pvKwh || e.pv || e.solarPV || null, keys: Object.keys(e).filter((k) => /pv|sol/i.test(k)) } : null; });
  R.chk(eng && eng.keys.length, 'inžinerija (energijos skaičiavimas) mato saulės elektrinę: ' + (eng ? eng.keys.join(',') : '–'), 'X');
  await A.pg.evaluate(() => { const p = N.App.p; const s = p.exterior.solar; delete p.exterior.solar; p._rev++; N.App.commit(); });
  const rm = await A.pg.evaluate(() => ({ inv: N.App.p.items.some((i) => i.cat === 'pv-inverter'), U: N.App.p.utilities.solar }));
  R.chk(!rm.inv && !rm.U, 'pašalinus saulės elektrinę išnyksta inverteris ir kWp', 'X');

  /* 2) EV įkroviklis ir lauko lizdai */
  const ev = await A.pg.evaluate(async () => {
    const p = N.App.p, IA = N.IsoreArch, out = [];
    for (const [ty, n0] of [["evcharger", 10], ["outlet", 10]]) {
      const vs = IA.variants(ty); out.push({ ty, n: vs.length });
      for (const v of vs.slice(0, 3)) {
        const id = N.uid('i'), pr0 = Math.round(N.estimate(p).total);
        p.items.push({ id, level: 0, cat: 'arch-' + ty + '-' + v.id, x: 300, y: 300, rot: 0 }); N.App.commit(); N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 500));
        let in3d = false; N.App.v3.root.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.id === id) in3d = true; });
        const it = p.items.find((i) => i.id === id), E = N.estimate(p), l = (E.lines || []).find((x) => /NAM-EVC-01|ELE-02|ELE-59/.test(x.id) && (ty === 'evcharger' ? /EVC/.test(x.id) : /ELE-/.test(x.id)));
        out.push({ ty, v: v.id, kept: !!it, in3d, line: l && l.id, d: Math.round(E.total) - pr0 });
        p.items = p.items.filter((i) => i.id !== id);
      }
    }
    N.App.commit();
    return out;
  });
  ev.filter((x) => x.n).forEach((x) => R.chk(x.n >= 10, `${x.ty}: ${x.n} variantų`, 'X'));
  ev.filter((x) => x.v).forEach((x) => R.chk(x.kept && x.in3d && x.line && x.d > 0, `${x.ty} „${x.v}“: plane, 3D, sąmata ${x.line} (+${x.d} €)`, 'X'));
  const evz = await (async () => { await A.pg.evaluate(() => { const p = N.App.p; for (const c of ['arch-evcharger-' + N.IsoreArch.variants('evcharger')[1].id, 'arch-outlet-' + N.IsoreArch.variants('outlet')[0].id]) p.items.push({ id: N.uid('i'), level: 0, cat: c, x: 300, y: 300, rot: 0 }); N.App.commit(); }); await settle(); return zf(); })();
  R.chk(!evz.groups.length, 'EV / lizdai: z-fighting nėra' + (evz.groups.length ? ' – ' + evz.groups.join('; ') : ''), 'X');
  await A.pg.evaluate(() => { const p = N.App.p; p.items = p.items.filter((i) => !/^arch-(evcharger|outlet)/.test(i.cat)); N.App.commit(); });

  /* 3) kaminai, sniego užtvarai, lipynė */
  const ch = await A.pg.evaluate(async () => {
    const out = [], p = N.App.p;
    for (const kind of ['clinker', 'stone', 'steel-sq', 'steel-black']) {
      p.exterior = p.exterior || {};
      p.roof = p.roof || {}; p.roof.chimneys = []; let ad = null;
      const xs = p.rooms.flatMap((r) => r.pts.map((q) => q[0])), ys = p.rooms.flatMap((r) => r.pts.map((q) => q[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      for (let k = 0; k < 40 && !(ad && ad.ok); k++) ad = N.Isore.chimneys.add(p, { kind, x: x0 + (x1 - x0) * (0.3 + 0.4 * ((k * 7) % 10) / 10), y: y0 + (y1 - y0) * (0.3 + 0.4 * ((k * 3) % 10) / 10) });
      N.App.commit(); N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 500));
      let n = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.part === 'roof') n++; });
      const E = N.estimate(p), l = (E.lines || []).find((x) => /^KAM-0/.test(x.id));
      out.push({ kind, added: !!(ad && ad.ok), line: l && l.id, tot: Math.round(E.total), n });
    }
    p.roof.chimneys = [];
    return out;
  });
  R.chk(new Set(ch.map((c) => c.tot)).size >= 3 && ch.every((c) => c.line && c.added), `kaminų stiliai: ${ch.map((c) => c.kind + ' ' + c.line + ' ' + c.tot + ' €').join('; ')}`, 'X');
  const ro = await A.pg.evaluate(async () => {
    const p = N.App.p, IA = N.IsoreArch, out = {};
    p.exterior = p.exterior || {}; delete p.exterior.snowRoof; delete p.exterior.roofLadder; p._rev++;
    out.base = Math.round(N.estimate(p).total);
    out.styles = Object.keys(IA.SNOW_STYLES).length; out.ladders = Object.keys(IA.LADDER_STYLES).length;
    p.exterior.snowRoof = { style: 'tube2' }; p._rev++; N.App.commit(); N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 700));
    out.len = IA.eaveLength(p); out.t1 = Math.round(N.estimate(p).total);
    let a = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.zone === 'snowroof') a++; }); out.snow3d = a;
    p.exterior.roofLadder = { style: 'galv' }; p._rev++; N.App.commit(); N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 700));
    out.lad = IA.roofLadder(p); out.t2 = Math.round(N.estimate(p).total);
    let b = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.zone === 'roofladder') b++; }); out.lad3d = b;
    out.codes = (N.estimate(p).lines || []).filter((l) => /STD-2[56]/.test(l.id)).map((l) => l.id + ':' + (+l.qty).toFixed(1));
    return out;
  });
  R.chk(ro.styles >= 4 && ro.ladders >= 2, `sniego užtvarų ${ro.styles}, lipynių ${ro.ladders} stiliai`, 'X');
  R.chk(ro.len > 5 && ro.t1 > ro.base && ro.snow3d > 0, `sniego užtvarai: ${ro.len.toFixed(1)} m, kaina ${ro.base} → ${ro.t1} €, ${ro.snow3d} 3D dalių`, 'X');
  R.chk(ro.lad && ro.t2 > ro.t1 && ro.lad3d > 0, `stogo lipynė: ${ro.lad ? (ro.lad.len || ro.lad.length || '').toString().slice(0, 5) : '–'}, kaina → ${ro.t2} €, ${ro.lad3d} 3D dalių, eilutės ${ro.codes.join(',')}`, 'X');
  const rz = await zf();
  R.chk(!rz.groups.length, 'stogo priedai: z-fighting nėra' + (rz.groups.length ? ' – ' + rz.groups.join('; ') : ''), 'X');

  /* 4) fasado šiltinimas */
  await A.pg.evaluate(() => N.Isore.load());
  const ins = await A.pg.evaluate(() => {
    const p = N.App.p, out = [], ex = p.exterior = p.exterior || {};
    for (const w of N.INSUL_WALL) { ex.insWall = w; p._rev++; const e = N.Norms.energy(p), W = N.Layers.wall(p, 0), l = W.find((x) => x.k === 'ins'); out.push({ w, u: e.uWall, t: l && l.t, tot: Math.round(N.estimate(p).total) }); }
    ex.insWall = 25; ex.insType = 'wool'; p._rev++; const e2 = N.Norms.energy(p);
    const html = N.IsoreSkydelis && N.IsoreSkydelis.facHTML ? N.IsoreSkydelis.facHTML(p) : '';
    return { out, wool: e2.uWall, html: html.length, svg: /class="insec"/.test(html), chips: (html.match(/data-act="insw"/g) || []).length };
  });
  const us = ins.out.map((x) => x.u);
  R.chk(ins.out.every((x, i) => x.t === x.w && (i === 0 || (x.u < us[i - 1] && x.tot > ins.out[i - 1].tot))), `šiltinimo storis ${ins.out.map((x) => x.w + ' cm: U ' + x.u.toFixed(3) + ', ' + x.tot + ' €').join(' | ')} – pjūvio sluoksnis seka storį`, 'X');
  if (ins.html) R.chk(ins.svg && ins.chips === 4, `fasado skydelyje – pjūvio SVG ir ${ins.chips} storių mygtukai`, 'X');

  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-LT-SPRENDIMAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
