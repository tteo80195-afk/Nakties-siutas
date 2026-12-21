/* STATYB: Kokybės radinys S1 – sluoksniai ir U vertės VISIEMS elementams išvesties objekte D (N.Core.derive) ir visos atitvaros energinėje klasėje.
   Tikrinama: D.walls[k].layers.u, D.slabs[i].layers / u, D.roofs[i].layers / u, D.constructions (siena, stogas, grindys ant grunto, perdanga, pamatai, rūsio siena);
   reikšmės = redaktoriaus; pakeitus bet kurios atitvaros sluoksnius keičiasi tik jos eilutė energijos skaičiavime (Σ U·A + tilteliai = Htr); be p.statyb – nieko. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.constructions && N.Core && N.Core.derive, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('mansarda-130'); }); await pg.waitForTimeout(1500);
  const D = await pg.evaluate(() => { const p = N.App.p, D = N.Core.derive(p), S = N.Statyb, W = Object.values(D.walls).filter((w) => w.kind !== 'fence'), C = D.constructions, sum = Object.fromEntries(S.summary(p).map((k) => [k.kind, k])), SW = S.walls(p);
    return { parts: D.parts.includes('constructions'), walls: W.length, wU: W.filter((w) => w.layers && w.layers.u > 0 && w.layers.thermal && w.layers.thermal.length >= 2).length, wP: W.filter((w) => w.layers && w.layers.id && Array.isArray(w.layers.layers)).length, wMatch: W.every((w) => { const x = SW.find((q) => q.keys.includes(w.key)); return x && Math.abs(x.U - w.layers.u) < 1e-12; }), wExt: W.filter((w) => w.ext).map((w) => w.layers.u),
      slabs: D.slabs.map((s) => ({ kind: s.kind, uKind: s.uKind, u: s.u, n: (s.layers || []).length, limit: s.limit, maxSpan: s.maxSpan })), roofs: D.roofs.map((r) => ({ u: r.u, n: (r.layers || []).length, type: r.type })),
      C: Object.keys(C), kinds: ['wall', 'roof', 'floor', 'slab', 'found'].map((k) => ({ k, u: C[k] && C[k].u, n: C[k] && C[k].layers.length, eq: C[k] && Math.abs(C[k].u - sum[k].U) < 1e-12 && C[k].tMm === sum[k].t, lam: C[k] && C[k].layers.some((l) => l.lam > 0 && l.R > 0) })), cw: C.walls.length, env: C.envelope, json: /"u":/.test(JSON.stringify(C.floor)) && /"u":/.test(JSON.stringify(C.found)), statyb: !!p.statyb,
      rules: D.norms.rules.filter((r) => r.formula && r.advice).length, nrules: D.norms.rules.length }; });
  chk(D.parts && ['wall', 'roof', 'floor', 'slab', 'found', 'walls', 'envelope'].every((k) => D.C.includes(k)) && !D.statyb, 'D.constructions: siena, stogas, grindys ant grunto, perdanga, pamatai, sienų sąrašas, atitvarų suvestinė (p.statyb nekuriamas)', D.C);
  chk(D.kinds.every((x) => x.u > 0 && x.n >= 3 && x.eq && x.lam) && D.json, `visi 5 elementai D turi sluoksnius (su λ ir R) ir U, tokius pat kaip redaktoriuje: ${D.kinds.map((x) => x.k + ' ' + x.u.toFixed(3)).join(', ')}`, D.kinds);
  chk(D.wU === D.walls && D.wP === D.walls && D.wMatch && D.cw === D.walls, `D.walls: visos ${D.walls} sienos turi layers.u ir layers.thermal (P rinkinio laukai išlikę)`, [D.wU, D.wP, D.walls]);
  chk(D.slabs.length >= 1 && D.slabs.every((s) => s.u > 0 && s.n >= 3 && s.limit > 0) && D.slabs.some((s) => s.kind === 'mid' && s.uKind === 'slab'), 'D.slabs: tarpaukštinė perdanga su perdangos sluoksniais ir U; tarpatramio laukai išlikę', D.slabs);
  chk(D.roofs.length >= 1 && D.roofs.every((r) => r.u > 0 && r.n >= 3 && r.type), 'D.roofs: stogo įrašai su sluoksniais ir U', D.roofs);
  const E0 = D.env, sumUa = ['walls', 'roof', 'floor', 'edge', 'windows', 'doors', 'garage'].reduce((s, k) => s + ((E0[k] && E0[k].ua) || 0), 0) + E0.bridge.ua;
  chk(Math.abs(sumUa - E0.Htr) < 1e-6 && E0.walls.a > 50 && E0.roof.a > 50 && E0.floor.a > 30 && E0.windows.a > 5, `D.constructions.envelope: visos atitvaros (sienos, stogas, grindys, sandūra, langai, durys, tilteliai), Σ U·A = Htr = ${E0.Htr.toFixed(2)} W/K`, [sumUa, E0.Htr]);
  chk(D.rules === D.nrules && D.nrules >= 30, `D.norms.rules: visoms ${D.nrules} patikroms – formulė ir „patikrinkite su projektuotoju“`);
  // kiekvienos atitvaros sluoksnių pakeitimas keičia TIK jos eilutę energijos skaičiavime ir D
  const T = await pg.evaluate(async () => { const A = N.App, S = N.Statyb, out = {}; const env = () => { const e = N.Norms.energy(A.p).el; return { walls: e.walls.ua, roof: e.roof.ua, floor: e.floor.ua, win: e.windows.ua, edge: e.edge.ua }; };
    const base = env(), est0 = N.estimate(A.p, { extras: false }).total;
    for (const [kind, mat] of [['wall', 'keram-blok'], ['roof', 'gk'], ['floor', 'islyg']]) { const g = S.get(A.p, kind), ls = g.layers.map((l) => Object.assign({}, l)); ls.find((l) => l.m === mat).lam = 0.05; S.set(A.p, kind, ls); A.commit(); await new Promise((r) => setTimeout(r, 300)); const D2 = N.Core.derive(A.p); out[kind] = { env: env(), dU: D2.constructions[kind].u, custom: D2.constructions[kind].custom, dR: S.dR(A.p, kind) }; S.reset(A.p, kind); A.commit(); await new Promise((r) => setTimeout(r, 300)); }
    const g = S.get(A.p, 'slab'), ls = g.layers.map((l) => Object.assign({}, l)); ls[1].t += 40; S.set(A.p, 'slab', ls); A.commit(); out.slab = { env: env(), u: N.Core.derive(A.p).slabs.find((s) => s.kind === 'mid').u }; S.reset(A.p, 'slab'); A.commit();
    const gf = S.get(A.p, 'found'), lf = gf.layers.map((l) => Object.assign({}, l)); lf.find((l) => l.main).t = 200; S.set(A.p, 'found', lf); A.commit(); out.found = { env: env(), u: N.Core.derive(A.p).constructions.found.u }; S.reset(A.p, 'found'); A.commit();
    out.back = env(); out.base = base; out.est = [est0, N.estimate(A.p, { extras: false }).total]; return out; });
  const same = (a, c, keys) => keys.every((k) => Math.abs(a[k] - c[k]) < 1e-9);
  chk(T.wall.env.walls < T.base.walls - 0.1 && same(T.wall.env, T.base, ['roof', 'floor', 'win', 'edge']) && T.wall.custom && T.wall.dR > 0, `siena: geresnė λ → sienų U·A ${T.base.walls.toFixed(2)} → ${T.wall.env.walls.toFixed(2)} W/K, kitos atitvaros nepakito`, T.wall);
  chk(T.roof.env.roof < T.base.roof - 0.001 && same(T.roof.env, T.base, ['walls', 'floor', 'win', 'edge']), `stogas: U·A ${T.base.roof.toFixed(3)} → ${T.roof.env.roof.toFixed(3)} W/K, kitos nepakito`, T.roof);
  chk(T.floor.env.floor < T.base.floor - 0.001 && same(T.floor.env, T.base, ['walls', 'roof', 'win', 'edge']), `grindys ant grunto: U·A ${T.base.floor.toFixed(3)} → ${T.floor.env.floor.toFixed(3)} W/K, kitos nepakito`, T.floor);
  chk(same(T.slab.env, T.base, ['walls', 'roof', 'floor', 'win', 'edge']) && T.slab.u > 0 && same(T.found.env, T.base, ['walls', 'roof', 'floor', 'win', 'edge']) && T.found.u > 0, 'perdanga tarp šildomų aukštų ir pamatų sluoksniai – D atnaujinami, bet šilumos nuostolių nekeičia (ne atitvara / vertinama per Ψ)', [T.slab, T.found]);
  chk(same(T.back, T.base, ['walls', 'roof', 'floor', 'win', 'edge']) && T.est[0] === T.est[1], 'grąžinus numatytuosius – energija ir kaina kaip pradžioje');
  // rūsys: rūsio sienos ir rūsio grindys
  await pg.evaluate(() => N.App.newFromTemplate('su-rusiu')); await pg.waitForFunction(() => N.App.p.levels.some((l) => l.idx < 0), null, { timeout: 30000 }); await pg.waitForTimeout(1200);
  const Bm = await pg.evaluate(async () => { const A = N.App, S = N.Statyb, e = () => { const x = N.Norms.energy(A.p).el; return { walls: x.walls.ua, floor: x.floor.ua, roof: x.roof.ua }; }; const b0 = e(), C = N.Core.derive(A.p).constructions;
    let g = S.get(A.p, 'base'), ls = g.layers.map((l) => Object.assign({}, l)); ls.find((l) => l.m === 'xps').t = 300; S.set(A.p, 'base', ls); A.commit(); const b1 = e(); S.reset(A.p, 'base');
    g = S.get(A.p, 'floor'); ls = g.layers.map((l) => Object.assign({}, l)); ls.find((l) => l.m === 'islyg').lam = 0.05; S.set(A.p, 'floor', ls); A.commit(); const b2 = e(); S.reset(A.p, 'floor'); A.commit(); return { b0, b1, b2, base: !!C.base && C.base.u > 0, kinds: Object.keys(C), slabs: N.Core.derive(A.p).slabs.map((x) => x.kind + ':' + x.uKind + ':' + (x.u > 0)), roofU: C.roof.u, topU: (N.Core.derive(A.p).slabs.find((x) => x.kind !== 'mid') || {}).u }; });
  chk(Bm.slabs.some((x) => /^mid:slab:true/.test(x)) && Bm.slabs.some((x) => /^(top|roof):roof:true/.test(x)) && Math.abs(Bm.topU - Bm.roofU) < 1e-12, 'D.slabs: lubų perdanga po stogu turi stogo sluoksnius ir stogo U, tarpaukštinė – perdangos', Bm.slabs);
  chk(Bm.base && Bm.b1.walls < Bm.b0.walls - 0.1 && Math.abs(Bm.b1.floor - Bm.b0.floor) < 1e-9, `namas su rūsiu: D.constructions.base yra; rūsio sienų XPS → sienų U·A ${Bm.b0.walls.toFixed(2)} → ${Bm.b1.walls.toFixed(2)} W/K`, Bm);
  chk(Bm.b2.floor < Bm.b0.floor - 0.001 && Math.abs(Bm.b2.walls - Bm.b0.walls) < 1e-9, `rūsio grindys: grindų ant grunto sluoksniai dabar keičia ir rūsio grindų nuostolius (${Bm.b0.floor.toFixed(3)} → ${Bm.b2.floor.toFixed(3)} W/K)`, Bm);
  // langas: visų atitvarų lentelė
  await pg.evaluate(() => N.Statyb.open(N.App, 'energy')); await pg.waitForTimeout(500);
  const U = await pg.evaluate(() => { const rows = [...document.querySelectorAll('.statyb [data-env-row]')].map((r) => [r.dataset.envRow, parseFloat(r.children[3].textContent.replace(',', '.'))]); return { rows, tot: parseFloat(document.querySelector('.statyb [data-env] tfoot td:nth-child(4)').textContent.replace(',', '.')), htr: N.Norms.energy(N.App.p).Htr }; });
  chk(['walls', 'roof', 'floor', 'edge', 'windows', 'doors', 'bridge'].every((k) => U.rows.some((r) => r[0] === k)) && Math.abs(U.rows.reduce((s, r) => s + r[1], 0) - U.htr) < 0.06 && Math.abs(U.tot - U.htr) < 0.006, `lange „Energinė klasė“: visų atitvarų lentelė (${U.rows.length} eilutės), Σ U·A = Htr = ${U.tot} W/K`, U);
  // paprasta versija: D tas pats (duomenys), kaina ta pati
  const eB = await pg.evaluate(() => ({ est: N.estimate(N.App.p, { extras: false }).total, u: N.Core.derive(N.App.p).constructions.wall.u }));
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('simple', true); }); await pg.waitForTimeout(500);
  const eS = await pg.evaluate(() => ({ est: N.estimate(N.App.p, { extras: false }).total, u: N.Core.derive(N.App.p).constructions.wall.u }));
  chk(eB.est === eS.est && eB.u === eS.u, 'paprastoje versijoje D ir kaina tie patys (duomenys bendri, rodymas – tik statybininko versijoje)');
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB DERIVE: KLAIDA ${bad}` : `STATYB DERIVE: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
