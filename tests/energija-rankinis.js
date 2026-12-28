// Rankinis (nepriklausomas) mėnesinio energijos balanso skaičiavimas pagal norms.js metodiką (STR 2.01.02:2016 supaprastinimas).
// Geometrija – iš kambarių stačiakampių ir namo kontūro (bbox), ne iš levelGeom. Lentelės perrašytos iš metodikos.
const fs = require('fs');
const ISO = require('./kokybe/iso13370.js');
const OUT = process.env.OUT || '/tmp/energija';
const D = JSON.parse(fs.readFileSync(OUT + '/inputs.json', 'utf8'));
const U_WALL = { 'SIE-01': 0.125, 'SIE-02': 0.105, 'SIE-03': 0.15, 'SIE-04': 0.09 };
const U_WIN = { pvc: 0.9, pvcl: 0.9, pvcAnt: 0.9, pvc2: 1.2, pvcA: 0.75, woodal: 0.8, alu: 1.0, wood: 0.9 };
const U_DOOR = { 'ext-steel': 1.2, 'ext-pivot': 0.85, 'ext-alu-side': 0.85, 'ext-anthracite': 0.85 };
// STR 2.01.02:2016 2 priedas: 2.6 lentelė (D1-209) – mėnesio temperatūros; 2.33–2.35 lentelės – saulės srauto tankis W/m² = a·γ² + b·γ + c,
// kryptys Š, ŠR, R, PR, P, PV, V, ŠV (perrašyta iš e-seimo teksto); 2.4 lentelė – vidiniai išsiskyrimai, vėdinimas, karštas vanduo
const TE = [-5.1, -4.4, -0.7, 5.5, 11.9, 15.4, 16.7, 16.2, 11.9, 7.2, 2.0, -2.4], DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const SOLC = [[[0.001,-0.163,22.3],[0.001,-0.162,22.3],[-0.0004,0.013,22.4],[-0.0022,0.299,22.4],[-0.0027,0.406,22.4],[-0.002,0.256,22.4],[-0.0002,-0.028,22.4],[0.001,-0.163,22.3]],[[0.0037,-0.533,51.4],[0.0032,-0.487,51.4],[-0.0003,-0.076,51.6],[-0.0039,0.461,51.6],[-0.0053,0.716,51.6],[-0.0041,0.488,51.6],[-0.0005,-0.005,51.6],[0.0031,-0.479,51.4]],[[0.0094,-1.36,98.1],[0.0057,-0.994,98.6],[-0.0013,-0.162,98.8],[-0.0075,0.655,98.9],[-0.0096,0.996,98.8],[-0.0073,0.631,98.9],[-0.0012,-0.185,98.8],[0.0058,-1.01,98.6]],[[0.0101,-1.95,149.0],[0.0032,-1.19,149.0],[-0.0052,-0.163,149.0],[-0.0118,0.627,149.0],[-0.0145,0.907,149.0],[-0.011,0.504,149.0],[-0.0039,-0.325,149.0],[0.0042,-1.3,149.0]],[[0.0085,-2.26,213.0],[0.0023,-1.43,212.0],[-0.0068,-0.301,212.0],[-0.0137,0.407,212.0],[-0.0167,0.594,212.0],[-0.0123,0.222,212.0],[-0.0048,-0.56,212.0],[0.0041,-1.64,212.0]],[[0.003,-1.82,230.0],[0.0,-1.25,228.0],[-0.008,-0.251,228.0],[-0.0139,0.271,228.0],[-0.0164,0.356,228.0],[-0.0127,0.12,228.0],[-0.0062,-0.481,228.0],[0.0016,-1.45,228.0]],[[0.0047,-1.87,213.0],[0.0006,-1.22,211.0],[-0.0069,-0.271,211.0],[-0.0124,0.241,211.0],[-0.0145,0.306,211.0],[-0.0107,0.013,211.0],[-0.0043,-0.603,211.0],[0.003,-1.49,211.0]],[[0.0107,-2.23,178.0],[0.0029,-1.28,177.0],[-0.0067,-0.097,177.0],[-0.0138,0.691,177.0],[-0.0165,0.889,177.0],[-0.0118,0.407,177.0],[-0.0038,-0.483,177.0],[0.0054,-1.58,177.0]],[[0.0106,-1.7,112.0],[0.0042,-1.08,113.0],[-0.0036,-0.126,113.0],[-0.0105,0.736,113.0],[-0.013,1.08,113.0],[-0.0103,0.698,113.0],[-0.0033,-0.173,113.0],[0.0045,-1.11,113.0]],[[0.0044,-0.75,56.3],[0.0032,-0.64,56.5],[-0.0013,-0.115,56.7],[-0.0057,0.493,56.7],[-0.0075,0.811,56.7],[-0.0062,0.586,56.7],[-0.002,-0.014,56.7],[0.0028,-0.6,56.5]],[[0.0011,-0.218,22.6],[0.001,-0.211,22.7],[-0.0005,-0.035,22.7],[-0.0022,0.235,22.7],[-0.0028,0.358,22.7],[-0.0022,0.235,22.7],[-0.0005,-0.034,22.7],[0.001,-0.212,22.7]],[[0.0005,-0.101,14.1],[0.0005,-0.101,14.1],[-0.0004,0.017,14.2],[-0.0017,0.242,14.2],[-0.0022,0.339,14.1],[-0.0017,0.229,14.2],[-0.0003,0.007,14.2],[0.0005,-0.101,14.1]]];
const DIRI = { N: 0, E: 2, S: 4, W: 6 };
const Isol = (m, d, g) => { const [a, b, c] = SOLC[m][d]; return a * g * g + b * g + c; };
const QINT = (70 * 12) / 24 / 60 + (20 * 0.9 * 1000) / 8760; // W/m²
const PLASTER = { 'fac-plaster-cream': 1, 'fac-plaster-grey': 1, 'fac-plaster-white': 1, 'fac-plaster-sand': 1 }; // FAS-01 → EPS; kitaip – vata (×1,06)
// Numatytasis šiltinimas – mažiausias standartinis storis, kuriam U ≤ U(A++) (STR 2.01.02:2016 6 lentelė: sienos 0,11, stogas 0,10, grindys 0,12).
// Baziniai U (sienos 20 cm, stogas 30 cm, grindys 15 cm) perskaičiuojami storiui: R = 1/U0 − t0/λ0 + t/λ.
const LAM = { eps: 0.031, wool: 0.035 }, Ut = (u0, t0, l0, t, l) => 1 / (1 / u0 - t0 / 100 / l0 + t / 100 / l);
const pickT = (list, f, lim) => list.find((t) => f(t) <= lim + 1e-9) || list[list.length - 1];
const U_ROOF = pickT([30, 35, 40].map((t) => Ut(0.12, 30, 0.037, t, 0.037)), (u) => u, 0.10);
const U_FLR = pickT([15, 20, 25, 30].map((t) => Ut(0.15, 15, 0.035, t, 0.035)), (u) => u, 0.12);
const out = {};
for (const P of D) {
  const S = P.settings, ext = S.extWall, int = S.intWall;
  const lv = P.levels.slice().sort((a, b) => a.idx - b.idx);
  const bbox = (rs) => { const xs = rs.flatMap((r) => r.pts.map((q) => q[0])), ys = rs.flatMap((r) => r.pts.map((q) => q[1])); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const R = {}; const rows = [];
  const effA = { N: 0, E: 0, S: 0, W: 0 };
  let perOp = 0, Ah = 0, V = 0, Awall = 0, UAwall = 0, Awin = 0, UAwin = 0, Adoor = 0, UAdoor = 0, Aroof = 0, UAroof = 0, Afloor = 0, UAfloor = 0, edge = 0;
  lv.forEach((L, k) => {
    const rs = P.rooms.filter((r) => r.level === L.idx);
    const [x0, y0, x1, y1] = bbox(rs);
    const on = (x, y) => Math.abs(x - x0) < 1 ? 'W' : Math.abs(x - x1) < 1 ? 'E' : Math.abs(y - y0) < 1 ? 'N' : Math.abs(y - y1) < 1 ? 'S' : null;
    // grynasis plotas: kiekviena stačiakampio kraštinė mažinama puse sienos storio (išorinė 40, vidinė 12)
    rs.forEach((r) => {
      const [a0, b0, a1, b1] = bbox([r]);
      const tL = Math.abs(a0 - x0) < 1 ? ext : int, tR = Math.abs(a1 - x1) < 1 ? ext : int, tT = Math.abs(b0 - y0) < 1 ? ext : int, tB = Math.abs(b1 - y1) < 1 ? ext : int;
      const a = ((a1 - a0 - tL / 2 - tR / 2) * (b1 - b0 - tT / 2 - tB / 2)) / 1e4;
      // laiptų anga perdangoje (laiptai iš žemesnio aukšto) – neįskaičiuojama (SCN-04)
      const inR = (x, y) => x > a0 && x < a1 && y > b0 && y < b1;
      const hole = (P.stairs || []).filter((st) => st.level === L.idx - 1 && inR(st.x, st.y)).reduce((s2, st) => s2 + (st.w * st.d) / 1e4, 0);
      const an = Math.max(0, a - hole);
      // tūris – pagal vidinius patalpų matmenis (STR 2.01.02:2016 7 priedo 4 p.): laiptų anga grindyse patalpos tūrio nemažina (TK-257)
      Ah += an; V += (a * L.height) / 100;
    });
    const h = (L.height + L.slab) / 100, per = (2 * (x1 - x0 + y1 - y0)) / 100;
    const fac = L.idx >= 1 && P.exterior.upper ? P.exterior.upper : P.exterior.facade;
    const ty = PLASTER[fac] ? 'eps' : 'wool', u0 = U_WALL[P.exterior.structure || 'SIE-01'] * (ty === 'eps' ? 1 : 1.06);
    const uW = pickT([20, 25, 30].map((t) => Ut(u0, 20, LAM[ty], t, LAM[ty])), (u) => u, 0.11);
    let aw = per * h, uaw = aw * uW;
    P.openings.filter((o) => o.level === L.idx && on(o.x, o.y)).forEach((o) => {
      const a = (o.w * o.h) / 1e4;
      aw -= a; uaw -= a * uW;
      if (o.kind === 'window') {
        const st = P.winStyles[o.style] || {};
        const u = (U_WIN[o.frame] || 0.9) + (st.price === 'LAN-05' ? 0.05 : 0) - (st.opens === 0 ? 0.05 : 0);
        Awin += a; UAwin += a * u; perOp += (2 * (o.w + o.h)) / 100;
        effA[on(o.x, o.y)] += a * 0.5 * 0.7 * 0.8;
      } else { Adoor += a; UAdoor += a * (U_DOOR[o.type] || 1.0); perOp += (2 * (o.w + o.h)) / 100; }
    });
    Awall += aw; UAwall += uaw;
    R['uWall L' + L.idx] = uW;
    if (k === 0) {
      const fa = ((x1 - x0) * (y1 - y0)) / 1e4;
      /* nuo 4aa4a425 grindų U – iš projekto sluoksnių ir grunto (B′ = A / 0,5P), ne iš lentelės; skaičiuojama nepriklausomai (tests/kokybe/iso13370.js) */
      const uG = P.floorLayers ? ISO.uFloor(P.floorLayers, fa, per, S.extWall / 100, 0) : U_FLR;
      Afloor += fa; UAfloor += fa * uG * 0.6; edge += per;
    }
    // stogas: viršutinis aukštas, šaltas dvišlaitis – perdanga ×1,1, U = U_ROOF (40 cm)
    if (k === lv.length - 1) { const fa = (((x1 - x0) * (y1 - y0)) / 1e4) * 1.1; Aroof += fa; UAroof += fa * U_ROOF; }
  });
  const UAedge = edge * 0.1;
  const Aenv = Awall + Awin + Adoor + Aroof + Afloor;
  const Hbr = 0.02 * Aenv;
  const Htr = UAwall + UAwin + UAdoor + UAroof + UAfloor + UAedge + Hbr;
  // vėdinimas 0,7 m³/(h·m²) (STR 2.01.02 2.4 lentelė), rekuperacija 80 %, infiltracija n50 0,6 / 20
  const qv = 0.7 * Ah, Hve = 0.34 * (qv * (1 - 0.8) + (0.6 / 20) * V);
  const H = Htr + Hve;
  // mėnesinis balansas: η = (1 − γ^a)/(1 − γ^(a+1)), a = 1 + τ/15, τ = 165 kJ/(m²·K)·Ah / H
  const bal = (Hx) => {
    const a = 1 + (165 * Ah) / 3.6 / Hx / 15, o = { Q: 0, L: 0, Gi: 0, Gs: 0, mon: [] };
    TE.forEach((t, m) => {
      const hrs = 24 * DAYS[m], Ql = (Hx * (20 - t) * hrs) / 1000, Qi = (QINT * Ah * hrs) / 1000;
      const Qs = (Object.keys(effA).reduce((s2, k) => s2 + effA[k] * Isol(m, DIRI[k], 90), 0) * hrs) / 1000;
      const g = (Qi + Qs) / Ql, eta = (1 - g ** a) / (1 - g ** (a + 1)), Qm = Math.max(0, Ql - eta * (Qi + Qs));
      if (Qm > 0) { o.L += Ql; o.Gi += Qi; o.Gs += Qs; }
      o.Q += Qm; o.mon.push(Qm);
    });
    return o;
  };
  const B = bal(H), Qh = B.Q, loss = B.L, gInt = B.Gi, gSol = B.Gs, gains = gInt + gSol, util = (loss - Qh) / gains;
  const qh = Qh / Ah, compact = Aenv / Ah;
  // atskaitinis pastatas: C klasės U (3 lentelė) sienos 0,20, langai ir durys 1,6, stogas 0,16, grindys 0,25 × 0,6; ΔU_tb 0,05; n50 2,0; be rekuperacijos
  const HRef = Awall * 0.2 + Awin * 1.6 + Adoor * 1.6 + Aroof * 0.16 + Afloor * 0.25 * 0.6 + Aenv * 0.05 + 0.34 * (qv + (2.0 / 20) * V);
  const BR = bal(HRef);
  const persons = Math.max(2, P.rooms.filter((r) => r.type === 'bedroom' || r.type === 'kids').length + 1), Qdhw = persons * 800;
  const aux = (0.45 * qv * 8760) / 1000, delivered = Qh / 3.3 + Qdhw / 2.6, elec = delivered + aux; // ventiliatoriai 0,45 Wh/m³
  const pv = (+(P.utilities || {}).solar || 0) * 950, pvUsed = Math.min(pv, elec), ep = ((elec - pvUsed) * 2.3) / Ah; // fPRn elektrai 2,3 (2.18 lentelė)
  // Henv ir Henv(A++): U(A++) 6 lentelė (sienos 0,11, langai 0,8, durys 1,2, stogas 0,10, grindys 0,12 × 0,6), Ψ(A++) 7 lentelė (pamatai 0,10, angos 0,05)
  const Henv = UAwall + UAwin + UAdoor + UAroof + UAfloor + UAedge + perOp * 0.05;
  const HenvA = Awall * 0.11 + Awin * 0.8 + Adoor * 1.2 + Aroof * 0.1 + Afloor * 0.12 * 0.6 + edge * 0.1 + perOp * 0.05;
  // mėnesinis saulės elektrinės balansas (P kryptis, 35°), apšvietimas 3 kWh/m², karštas vanduo ψhw 10 kWh/m²
  const light = 3 * Ah, QhwS = 10 * Ah, pvW = TE.map((_, m) => Isol(m, 4, 35) * DAYS[m]), pvWs = pvW.reduce((x, y) => x + y, 0);
  let pHVL = 0, pW = 0, gridK = 0, pvK = 0;
  TE.forEach((_, m) => {
    const f = DAYS[m] / 365, eH = B.mon[m] / 3.3, eW = (QhwS / 2.6) * f, eF = aux * f, eL = light * f, tot = eH + eW + eF + eL;
    const sh = Math.min(1, (pv * pvW[m]) / pvWs / tot), fE = 2.3 * (1 - sh) + 0.01 * sh;
    pHVL += (eH + eF + eL) * fE; pW += eW * fE; gridK += (eH + eW + eF) * (1 - sh); pvK += (eH + eW + eF) * sh;
  });
  const QNPRn = (BR.Q / 0.9) * 1.3 + light * 2.3, qRef = QNPRn / Ah, C1 = pHVL / QNPRn; // norminis faktorius 1,3 (54 eil.), ηN 0,90
  const C2 = pW / ((QhwS / 0.9) * 1.3);
  const Kers = (Qh * (1 - 1 / 3.3) + QhwS * (1 - 1 / 2.6) + gridK * 0.2 + pvK * 1) / (gridK * 2.3 + pvK * 0.01);
  const renew = Qh * (1 - 1 / 3.3) + Qdhw * (1 - 1 / 2.6) + pvUsed, share = renew / (Qh + Qdhw + aux);
  // STR 2.01.02:2016 15 p.: A++ C1 < 0,30 ir C2 ≤ 0,70; A+ C1 < 0,50 ir C2 ≤ 0,80; A++ – Kers > 1 (89 p.) ir Henv ≤ Henv(A++) (88 p.)
  const CL = [['A++', 0.30, 0.70], ['A+', 0.50, 0.80], ['A', 0.70, 0.85], ['B', 1.00, 0.99], ['C', 1.5, 9], ['D', 2.0, 9]];
  const cls = CL.find((c) => C1 < c[1] && C2 <= c[2] && (c[0] !== 'A++' || (Kers > 1 && Henv <= HenvA)))[0];
  Object.assign(R, { Ah, V, Awall, UAwall, Awin, UAwin, Adoor, UAdoor, Aroof, UAroof, Afloor, UAfloor, edge, UAedge, Aenv, Hbr, Htr, Hve, H, loss, gInt, gSol, gains, util, Qh, qh, compact, qRef, C1, C2, Qdhw, elec, ep, share, cls, Henv, HenvA, Kers, QhRef: BR.Q });
  out[P.id] = R;
}
fs.writeFileSync(OUT + '/hand.json', JSON.stringify(out, null, 1));
// palyginimas su programa
const MAP = [['Ah', 'Ah', 'Šildomas plotas Ah, m²'], ['V', 'V', 'Šildomas tūris V, m³'], ['Awall', (e) => e.el.walls.a, 'Sienų plotas (be angų), m²'], ['UAwall', (e) => e.el.walls.ua, 'Sienų H, W/K'],
  ['Awin', (e) => e.el.windows.a, 'Langų plotas, m²'], ['UAwin', (e) => e.el.windows.ua, 'Langų H, W/K'], ['Adoor', (e) => e.el.doors.a, 'Lauko durų plotas, m²'], ['UAdoor', (e) => e.el.doors.ua, 'Durų H, W/K'],
  ['Aroof', (e) => e.el.roof.a, 'Stogo (perdangos) plotas, m²'], ['UAroof', (e) => e.el.roof.ua, 'Stogo H, W/K'], ['Afloor', (e) => e.el.floor.a, 'Grindų ant grunto plotas, m²'], ['UAfloor', (e) => e.el.floor.ua, 'Grindų H, W/K'],
  ['edge', (e) => e.el.edge.len, 'Pamatų mazgo ilgis, m'], ['UAedge', (e) => e.el.edge.ua, 'Pamatų mazgo H, W/K'], ['Aenv', 'Aenv', 'Atitvarų plotas, m²'], ['Hbr', 'Hbridge', 'Šiluminiai tilteliai, W/K'],
  ['Htr', 'Htr', 'Htr, W/K'], ['Hve', 'Hve', 'Hve, W/K'], ['H', 'H', 'H iš viso, W/K'], ['loss', 'loss', 'Nuostoliai per sezoną, kWh'], ['gInt', 'gInt', 'Vidinės šilumos pritekėjimas, kWh'], ['gSol', 'gSol', 'Saulės pritekėjimas, kWh'],
  ['util', 'util', 'Pritekėjimo panaudojimo koef. η'], ['Qh', 'Qh', 'Šildymo poreikis Qh, kWh'], ['qh', 'qh', 'qh, kWh/m²'], ['compact', 'compact', 'Kompaktiškumas Aenv/Ah'], ['QhRef', 'QhRef', 'Atskaitinio pastato šildymo poreikis, kWh'], ['qRef', 'qRef', 'Norminė pirminė energija, kWh/m²'], ['C1', 'C1', 'C1'], ['C2', 'C2', 'C2'], ['Henv', 'Henv', 'Henv, W/K'], ['HenvA', 'HenvA', 'Henv(A++), W/K'], ['Kers', 'Kers', 'Kers (apytiksliai)'],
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
