// Rankinis (nepriklausomas) metinio energijos balanso skaičiavimas pagal norms.js metodiką (STR 2.01.02:2016 supaprastinimas).
// Geometrija – iš kambarių stačiakampių ir namo kontūro (bbox), ne iš levelGeom. Lentelės perrašytos iš metodikos.
const fs = require('fs');
const OUT = process.env.OUT || '/tmp/energija';
const D = JSON.parse(fs.readFileSync(OUT + '/inputs.json', 'utf8'));
const U_WALL = { 'SIE-01': 0.125, 'SIE-02': 0.105, 'SIE-03': 0.15, 'SIE-04': 0.09 };
const U_WIN = { pvc: 0.9, pvcl: 0.9, pvcAnt: 0.9, pvc2: 1.2, pvcA: 0.75, woodal: 0.8, alu: 1.0, wood: 0.9 };
const U_DOOR = { 'ext-steel': 1.2, 'ext-pivot': 0.85, 'ext-alu-side': 0.85, 'ext-anthracite': 0.85 };
const SOLAR = { N: 100, E: 230, S: 380, W: 230 };
const HDD = 4000, SEASON_H = 225 * 24;
const PLASTER = { 'fac-plaster-cream': 1, 'fac-plaster-grey': 1, 'fac-plaster-white': 1 }; // FAS-01 → EPS; kitaip – vata (×1,06)
const out = {};
for (const P of D) {
  const S = P.settings, ext = S.extWall, int = S.intWall;
  const lv = P.levels.slice().sort((a, b) => a.idx - b.idx);
  const bbox = (rs) => { const xs = rs.flatMap((r) => r.pts.map((q) => q[0])), ys = rs.flatMap((r) => r.pts.map((q) => q[1])); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const R = {}; const rows = [];
  let Ah = 0, V = 0, Awall = 0, UAwall = 0, Awin = 0, UAwin = 0, Adoor = 0, UAdoor = 0, Aroof = 0, UAroof = 0, Afloor = 0, UAfloor = 0, edge = 0, gSol = 0;
  lv.forEach((L, k) => {
    const rs = P.rooms.filter((r) => r.level === L.idx);
    const [x0, y0, x1, y1] = bbox(rs);
    const on = (x, y) => Math.abs(x - x0) < 1 ? 'W' : Math.abs(x - x1) < 1 ? 'E' : Math.abs(y - y0) < 1 ? 'N' : Math.abs(y - y1) < 1 ? 'S' : null;
    // grynasis plotas: kiekviena stačiakampio kraštinė mažinama puse sienos storio (išorinė 40, vidinė 12)
    rs.forEach((r) => {
      const [a0, b0, a1, b1] = bbox([r]);
      const tL = Math.abs(a0 - x0) < 1 ? ext : int, tR = Math.abs(a1 - x1) < 1 ? ext : int, tT = Math.abs(b0 - y0) < 1 ? ext : int, tB = Math.abs(b1 - y1) < 1 ? ext : int;
      const a = ((a1 - a0 - tL / 2 - tR / 2) * (b1 - b0 - tT / 2 - tB / 2)) / 1e4;
      Ah += a; V += (a * L.height) / 100;
    });
    const h = (L.height + L.slab) / 100, per = (2 * (x1 - x0 + y1 - y0)) / 100;
    const fac = L.idx >= 1 && P.exterior.upper ? P.exterior.upper : P.exterior.facade;
    const uW = (U_WALL[P.exterior.structure || 'SIE-01']) * (PLASTER[fac] ? 1 : 1.06);
    let aw = per * h, uaw = aw * uW;
    P.openings.filter((o) => o.level === L.idx && on(o.x, o.y)).forEach((o) => {
      const a = (o.w * o.h) / 1e4;
      aw -= a; uaw -= a * uW;
      if (o.kind === 'window') {
        const st = P.winStyles[o.style] || {};
        const u = (U_WIN[o.frame] || 0.9) + (st.price === 'LAN-05' ? 0.05 : 0) - (st.opens === 0 ? 0.05 : 0);
        Awin += a; UAwin += a * u;
        gSol += a * 0.5 * 0.7 * 0.8 * SOLAR[on(o.x, o.y)];
      } else { Adoor += a; UAdoor += a * (U_DOOR[o.type] || 1.0); }
    });
    Awall += aw; UAwall += uaw;
    R['uWall L' + L.idx] = uW;
    if (k === 0) {
      const fa = ((x1 - x0) * (y1 - y0)) / 1e4;
      Afloor += fa; UAfloor += fa * 0.15 * 0.6; edge += per;
    }
    // stogas: viršutinis aukštas, šaltas dvišlaitis – perdanga ×1,1, U = 0,12
    if (k === lv.length - 1) { const fa = (((x1 - x0) * (y1 - y0)) / 1e4) * 1.1; Aroof += fa; UAroof += fa * 0.12; }
  });
  const UAedge = edge * 0.1;
  const Aenv = Awall + Awin + Adoor + Aroof + Afloor;
  const Hbr = 0.02 * Aenv;
  const Htr = UAwall + UAwin + UAdoor + UAroof + UAfloor + UAedge + Hbr;
  const Hve = 0.34 * (0.5 * (1 - 0.8) + 0.6 / 20) * V;
  const H = Htr + Hve, loss = (H * HDD * 24) / 1000;
  const gInt = (2.5 * Ah * SEASON_H) / 1000, gains = gInt + gSol, gam = gains / loss;
  const util = (1 - gam ** 4) / (1 - gam ** 5);
  const Qh = loss - util * gains, qh = Qh / Ah, compact = Aenv / Ah, qRef = 60 + 40 * compact, C1 = qh / qRef;
  const persons = Math.max(2, P.rooms.filter((r) => r.type === 'bedroom' || r.type === 'kids').length + 1), Qdhw = persons * 800;
  const aux = 0.45 * V, delivered = Qh / 3.3 + Qdhw / 2.6, elec = delivered + aux, ep = (elec * 2.5) / Ah;
  const renew = Qh * (1 - 1 / 3.3) + Qdhw * (1 - 1 / 2.6), share = renew / (Qh + Qdhw + aux);
  const CL = [['A++', 0.25], ['A+', 0.375], ['A', 0.5], ['B', 0.75], ['C', 1], ['D', 1.5]];
  const cls = CL.find((c) => C1 <= c[1])[0];
  Object.assign(R, { Ah, V, Awall, UAwall, Awin, UAwin, Adoor, UAdoor, Aroof, UAroof, Afloor, UAfloor, edge, UAedge, Aenv, Hbr, Htr, Hve, H, loss, gInt, gSol, gains, util, Qh, qh, compact, qRef, C1, Qdhw, elec, ep, share, cls });
  out[P.id] = R;
}
fs.writeFileSync(OUT + '/hand.json', JSON.stringify(out, null, 1));
// palyginimas su programa
const MAP = [['Ah', 'Ah', 'Šildomas plotas Ah, m²'], ['V', 'V', 'Šildomas tūris V, m³'], ['Awall', (e) => e.el.walls.a, 'Sienų plotas (be angų), m²'], ['UAwall', (e) => e.el.walls.ua, 'Sienų H, W/K'],
  ['Awin', (e) => e.el.windows.a, 'Langų plotas, m²'], ['UAwin', (e) => e.el.windows.ua, 'Langų H, W/K'], ['Adoor', (e) => e.el.doors.a, 'Lauko durų plotas, m²'], ['UAdoor', (e) => e.el.doors.ua, 'Durų H, W/K'],
  ['Aroof', (e) => e.el.roof.a, 'Stogo (perdangos) plotas, m²'], ['UAroof', (e) => e.el.roof.ua, 'Stogo H, W/K'], ['Afloor', (e) => e.el.floor.a, 'Grindų ant grunto plotas, m²'], ['UAfloor', (e) => e.el.floor.ua, 'Grindų H, W/K'],
  ['edge', (e) => e.el.edge.len, 'Pamatų mazgo ilgis, m'], ['UAedge', (e) => e.el.edge.ua, 'Pamatų mazgo H, W/K'], ['Aenv', 'Aenv', 'Atitvarų plotas, m²'], ['Hbr', 'Hbridge', 'Šiluminiai tilteliai, W/K'],
  ['Htr', 'Htr', 'Htr, W/K'], ['Hve', 'Hve', 'Hve, W/K'], ['H', 'H', 'H iš viso, W/K'], ['loss', 'loss', 'Nuostoliai per sezoną, kWh'], ['gInt', 'gInt', 'Vidinės šilumos pritekėjimas, kWh'], ['gSol', 'gSol', 'Saulės pritekėjimas, kWh'],
  ['util', null, 'Pritekėjimo panaudojimo koef. η'], ['Qh', 'Qh', 'Šildymo poreikis Qh, kWh'], ['qh', 'qh', 'qh, kWh/m²'], ['compact', 'compact', 'Kompaktiškumas Aenv/Ah'], ['qRef', 'qRef', 'Palyginamasis poreikis, kWh/m²'], ['C1', 'C1', 'C1'],
  ['Qdhw', 'Qdhw', 'Karštas vanduo, kWh'], ['elec', 'elec', 'Elektra (šildymas, vanduo, ventiliatoriai), kWh'], ['ep', 'ep', 'Neatsinaujinanti pirminė energija, kWh/m²'], ['share', 'renewShare', 'Atsinaujinanti dalis']];
const md = [];
for (const P of D) {
  const e = P.app, R = out[P.id];
  md.push(`\n### ${P.id}\n\n| Dydis | Programa | Rankinis | Skirtumas |\n|---|---|---|---|`);
  let worst = 0;
  MAP.forEach(([k, a, lab]) => {
    const av = a == null ? (1 - Math.pow(e.gains / e.loss, 4)) / (1 - Math.pow(e.gains / e.loss, 5)) : typeof a === 'function' ? a(e) : e[a];
    const hv = R[k];
    const d = Math.abs(hv) > 1e-9 ? ((av - hv) / hv) * 100 : av - hv;
    if (Math.abs(d) > Math.abs(worst)) worst = d;
    const f = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 1 ? v.toFixed(2) : v.toFixed(3));
    md.push(`| ${lab} | ${f(av)} | ${f(hv)} | ${(d >= 0 ? '+' : '') + d.toFixed(2)} % |`);
  });
  md.push(`| Klasė | ${e.cls} | ${R.cls} | ${e.cls === R.cls ? 'sutampa' : 'NESUTAMPA'} |`);
  console.log(P.id, 'didžiausias skirtumas', worst.toFixed(2), '%', 'klasė', e.cls, R.cls);
}
fs.writeFileSync(OUT + '/table.md', md.join('\n'));
let bad = 0; for (const P of D) { const e = P.app, R = out[P.id]; MAP.forEach(([k, a]) => { if (a == null) return; const av = typeof a === 'function' ? a(e) : e[a], hv = R[k]; if (Math.abs(hv) > 1e-9 && Math.abs((av - hv) / hv) > 0.03) { bad++; console.log('NUOKRYPIS > 3 %', P.id, k, av, hv); } }); if (e.cls !== R.cls) { bad++; console.log('KLASĖ NESUTAMPA', P.id); } }
console.log(bad ? 'ENERGIJA: ' + bad + ' NUOKRYPIŲ' : 'ENERGIJA OK (programa = rankinis ±3 %)'); process.exitCode = bad ? 1 : 0;
