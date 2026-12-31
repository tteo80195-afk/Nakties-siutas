/* STATYB e1228, 4 užd.: trys namai perskaičiuoti nepriklausomai nuo programos. Iš programos imama tik tai, ką meistras perskaito brėžinyje ar lape: kambarių kampai, angų
   matmenys, sienų ašys ir storiai, stogo tipas ir nuolydis, sluoksnių storiai ir λ, oro kiekiai, normų ir kainų lapo valandos vienetui. Visi plotai, ilgiai, tūriai, U, vatai ir
   valandos skaičiuojami čia iš naujo (jokio N.* skaičiavimo). Riba 2 %. Žinomi nukrypimai (KNOWN) neslepiami: jie ataskaitoje ir teste įvardijami atskirai.
   node tests/statyb-ranka.js [--write] – su --write perrašo docs/reports/statyb-ranka.md */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'app'), IDS = ['seimos-100', 'kompaktiskas-110', 'su-rusiu'], LIM = 2;
/** Žinomi nukrypimai > 2 % (priežastis ištirta, failas svetimas – prašymas būsenoje). */
const KNOWN = {};
const f2 = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const isOut = (t) => ['terrace', 'driveway', 'carport', 'balcony', 'path', 'pool', 'porch'].includes(t);

/** ---- Skaičiavimas ranka: d – tik brėžinio duomenys ---- */
function hand(d) {
  const out = [], add = (key, name, calc, v, dig = 1, unit = 'm²') => { out.push({ key, name, calc, v, dig, unit }); return v; };
  const rooms = d.rooms.filter((r) => !isOut(r.type)), lv = Object.fromEntries(d.levels.map((l) => [l.idx, l]));
  const box = (li) => { const P = rooms.filter((r) => r.level === li).flatMap((r) => r.pts), x = P.map((q) => q[0]), y = P.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const dim = (li) => { const b = box(li); return [(b[2] - b[0]) / 100, (b[3] - b[1]) / 100]; };
  const ups = d.levels.map((l) => l.idx).filter((i) => i >= 0).sort(), low = Math.min(...d.levels.map((l) => l.idx)), top = Math.max(...ups), bas = low < 0;
  // siena ties kambario kraštine: v – vertikali, c – koordinatė, m – kraštinės vidurys
  const W = {}; d.walls.forEach(([li, L]) => { W[li] = L.map((w) => ({ v: w[0][0] === w[1][0], c: w[0][0] === w[1][0] ? w[0][0] : w[0][1], a: w[0][0] === w[1][0] ? Math.min(w[0][1], w[1][1]) : Math.min(w[0][0], w[1][0]), b: w[0][0] === w[1][0] ? Math.max(w[0][1], w[1][1]) : Math.max(w[0][0], w[1][0]), t: w[2], ext: w[3] })); });
  const at = (li, v, c, m) => W[li].find((w) => w.v === v && w.c === c && w.a <= m && w.b >= m) || { t: 0 };
  const net = (r) => { const x = r.pts.map((q) => q[0]), y = r.pts.map((q) => q[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; return { w: (x1 - x0 - at(r.level, true, x0, my).t / 2 - at(r.level, true, x1, my).t / 2) / 100, h: (y1 - y0 - at(r.level, false, y0, mx).t / 2 - at(r.level, false, y1, mx).t / 2) / 100, ax: ((x1 - x0) * (y1 - y0)) / 1e4, x0, x1, y0, y1 }; };
  // laisvas vidinės sienos ilgis: ašis minus pusė sienų, į kurias remiasi galai
  const free = (li, w) => { const end = (s) => Math.max(0, ...W[li].filter((q) => q !== w && q.v !== w.v && q.c === s && q.a <= w.c && q.b >= w.c && (q.a < w.c && q.b > w.c || q.ext || q.t > w.t)).map((q) => q.t / 2)); let L = w.b - w.a - end(w.a) - end(w.b); W[li].filter((q) => q !== w && q.v !== w.v && q.c > w.a && q.c < w.b && q.a < w.c && q.b > w.c && q.t > w.t).forEach((q) => { L -= q.t; }); return L / 100; };
  const op = (li, f) => d.openings.filter((o) => o.level === li).map((o) => { const w = W[li].find((q) => (q.v ? q.c === o.x && q.a <= o.y && q.b >= o.y : q.c === o.y && q.a <= o.x && q.b >= o.x)); return { o, w, a: (o.w * o.h) / 1e4 }; }).filter((q) => f(q.w, q.o)); const sum = (L, g) => L.reduce((s, q) => s + g(q), 0);
  const per = (li, e = 0) => { const [a, b] = dim(li); return 2 * (a + b + 2 * e); }, T = 0.4, slope = Math.tan((d.roof.pitch * Math.PI) / 180), cos = Math.cos((d.roof.pitch * Math.PI) / 180);
  const bearing = (li) => W[li].filter((w) => !w.ext && w.t >= 15), part = (li) => W[li].filter((w) => !w.ext && w.t < 15);
  const [A0, B0] = dim(0);
  const foot = add('footprint', 'Statybinis plotas', `(${f2(A0)} + 0,40) × (${f2(B0)} + 0,40)`, (A0 + T) * (B0 + T));
  const R = rooms.map((r) => ({ r, n: net(r) })), sA = (f) => sum(R.filter(f), (q) => q.n.w * q.n.h);
  const hole = d.stairs.reduce((s, r) => s + r.a, 0); // laiptų anga viršutinio aukšto grindyse (plane: ilgis × 1,00 m)
  const all = add('bendr', 'Bendrasis plotas (grindys tarp sienų)', `${ups.concat(bas ? [-1] : []).sort().map((i) => `${i < 0 ? 'rūsys' : i + 1 + ' a.'} ${f2(sA((z) => z.r.level === i))}`).join(' + ')}${hole ? ` − laiptų anga ${f2(hole)}` : ''}; kambarių ${R.length}, kiekvienas (ilgis − ½ sienų) × (plotis − ½ sienų)`, sA(() => true) - hole);
  // pamatai
  const bF = bas ? box(-1) : null, onB = (w) => bF && ((w.v && (w.c === bF[0] || w.c === bF[2])) || (!w.v && (w.c === bF[1] || w.c === bF[3])) || W[-1].some((q) => q.v === w.v && q.c === w.c && q.t >= 15));
  let LE, LI, fc; if (!bas) { LE = per(0); LI = sum(bearing(0), (w) => free(0, w)); fc = `${f2(LE)} (perimetras ašimis) + ${bearing(0).map((w) => f2(free(0, w))).join(' + ')}`; } else { const x = (bF[0] - box(0)[0]) / 100; LE = 2 * x + B0; LI = sum(bearing(0).filter((w) => !onB(w)), (w) => free(0, w)); fc = `dalis be rūsio: 2 × ${f2(x)} + ${f2(B0)} (kitos sienos stovi ant rūsio sienų)`; }
  const Lf = add('found', 'Juostinių pamatų ilgis', fc, LE + LI, 1, 'm');
  const sE = 0.4 * 1.2 + 0.7 * 0.3, sI = 0.205 * 1.0 + 0.505 * 0.3; let conc = LE * sE + LI * sI, cc = `${f2(LE)} × (0,40 × 1,20 + 0,70 × 0,30)${LI ? ` + ${f2(LI)} × (0,205 × 1,00 + 0,505 × 0,30)` : ''}`;
  if (bas) { const h = (lv[-1].height + lv[-1].slab) / 100, [a, b] = dim(-1); conc += per(-1) * h * 0.25 + a * b * 0.2; cc += ` + rūsio sienos ${f2(per(-1))} × ${f2(h)} × 0,25 + plokštė ${f2(a * b)} × 0,20`; }
  let padV = 0;
  // sienos
  const hs = ups.map((i) => (lv[i].height + (i < top ? lv[i].slab : 25)) / 100), Bt = Math.min(...dim(top)) + T, gab = 2 * 0.5 * Bt * (Bt / 2) * slope, oE = (li) => sum(op(li, (w) => w && w.ext), (q) => q.a);
  const q = {}; q.ext = ups.reduce((s, i, k) => s + per(i) * hs[k] - oE(i), 0) + gab;
  add('SIE-01', 'Išorinių sienų mūras', `${ups.map((i, k) => `${f2(per(i))} × ${f2(hs[k])} − angos ${f2(oE(i))}`).join(' + ')} + frontonai 2 × ½ × ${f2(Bt)} × ${f2((Bt / 2) * slope)}`, q.ext);
  q.fac = ups.reduce((s, i, k) => s + per(i, T) * hs[k] - oE(i), 0) + gab; add('fac', 'Fasado plotas (išoriniu paviršiumi)', `${ups.map((i, k) => `${f2(per(i, T))} × ${f2(hs[k])}`).join(' + ')} − angos ${f2(sum(ups, oE))} + frontonai ${f2(gab)}`, q.fac);
  const H = (li) => lv[li].height / 100, oI = (li, bear) => sum(op(li, (w) => w && !w.ext && (w.t >= 15) === bear), (z) => z.a);
  const LB = ups.map((i) => sum(bearing(i), (w) => free(i, w))), LP = ups.map((i) => sum(part(i), (w) => free(i, w)));
  q.bear = ups.reduce((s, i, k) => s + LB[k] * H(i) - oI(i, true), 0); if (bas) { const a = sum(bearing(-1).concat(part(-1)), (w) => free(-1, w)), b = oI(-1, true) + oI(-1, false); q.bear += a * H(-1) - b; }
  add('SIE-06', 'Vidinės mūro sienos' + (bas ? ' (su rūsio)' : ''), `Σ laisvas ilgis × aukštis − angos: ${ups.map((i, k) => (LB[k] ? `${f2(LB[k])} × ${f2(H(i))} − ${f2(oI(i, true))}` : '')).filter(Boolean).join(' + ')}${bas ? ` + rūsyje ${f2(sum(bearing(-1).concat(part(-1)), (w) => free(-1, w)))} × ${f2(H(-1))} − ${f2(oI(-1, true) + oI(-1, false))}` : ''}`, q.bear);
  q.part = ups.reduce((s, i, k) => s + LP[k] * H(i) - oI(i, false), 0); add('SIE-05', 'Gipso kartono pertvaros', ups.map((i, k) => `${f2(LP[k])} × ${f2(H(i))} − ${f2(oI(i, false))}`).join(' + '), q.part);
  // perdangos: ašimis, minus laiptų anga
  const ax = (i) => { const [a, b] = dim(i); return a * b; }, nSl = (bas ? 1 : 0) + ups.length;
  q.slab = d.levels.reduce((s, l) => s + ax(l.idx), 0) - hole; add('PER-01', 'Perdangų plokštės', `${d.levels.map((l) => f2(ax(l.idx))).join(' + ')}${hole ? ` − laiptų anga ${f2(hole)}` : ''} (${nSl} perd.)`, q.slab);
  const ov = d.roof.overhang / 100, RA = add('STO-01', 'Stogo šlaitų plotas', `(${f2(A0 + T)} + 2 × ${f2(ov)}) × (${f2(B0 + T)} + 2 × ${f2(ov)}) ÷ cos ${d.roof.pitch}°`, ((A0 + T + 2 * ov) * (B0 + T + 2 * ov)) / cos);
  const big = (z) => z.o.w > 240 && (z.w.ext || z.w.t >= 15), LO = ups.flatMap((i) => op(i, (w) => w && (w.ext || w.t >= 15))).filter((z) => !big(z)); q.lin = add('SIE-07', 'Sąramos', `${LO.length} angų Σ plotis ${f2(sum(LO, (z) => z.o.w / 100))} + ${LO.length} × 0,50 atramoms (angos > 2,4 m – plieninės sijos)`, sum(LO, (z) => z.o.w / 100 + 0.5), 1, 'm');
  add('win', 'Langų plotas', `${d.openings.filter((o) => o.kind === 'window').length} langų Σ plotis × aukštis`, sum(d.openings.filter((o) => o.kind === 'window'), (o) => (o.w * o.h) / 1e4));
  // medžiagos iš sluoksnių storių
  const Lr = (k, re) => d.sum[k].rows.find((r) => re.test(r.name)).t / 1000;
  add('roofWool', 'Stogo mineralinė vata', `${f2(RA)} × ${f2(Lr('roof', /vata/))}`, RA * Lr('roof', /vata/), 1, 'm³'); add('blocks', 'Keraminiai blokeliai 25 cm', `${f2(q.ext)} × 10,7 vnt/m²`, q.ext * 10.7, 0, 'vnt');
  // e1230: grindys ant grunto – EPS, betono pagrindas (100 mm, +3 %), smėlis (200 mm, × 1,15 tankinimui); virš perdangos – 16 mm garso izoliacija ir 50 mm išlyginamasis
  const gA = bas ? sA((z) => z.r.level < 0) : 0, g0 = R.filter((z) => z.r.level === 0).reduce((s, z) => { const n = z.n; let k = 1; if (bas) { const ox = Math.max(0, Math.min(n.x1, bF[2]) - Math.max(n.x0, bF[0])) * Math.max(0, Math.min(n.y1, bF[3]) - Math.max(n.y0, bF[1])) / 1e4; k = 1 - ox / n.ax; } return s + n.w * n.h * k; }, 0), g = g0 + gA, e = Lr('floor', /EPS/), gt = `${f2(g0)}${bas ? ` + rūsys ${f2(gA)}` : ''}`;
  add('epsFloor', 'EPS grindims ant grunto', `(${gt}) × ${f2(e)}`, g * e, 1, 'm³');
  add('sand', 'Smėlis po grindimis (birus)', `(${gt}) × ${f2(Lr('floor', /mėlis/))} × 1,15`, g * Lr('floor', /mėlis/) * 1.15, 1, 'm³');
  add('baseConc', 'Betono pagrindas po grindimis', `${f2(g0)} × 0,10 × 1,03`, g0 * 0.103, 1, 'm³');
  add('screed', 'Išlyginamasis betonas', `${f2(g)} × ${f2(Lr('floor', /lyginam/))} + ${f2(all - g)} × 0,05`, g * Lr('floor', /lyginam/) + (all - g) * 0.05, 1, 'm³');
  if (bas) { const Lb = bearing(-1), pi = sum(Lb, (w) => free(-1, w) * (w.t / 100 + 0.3) * 0.3), pv = per(-1) * 0.7 * 0.3 + pi; padV = pv; add('pad', 'Rūsio sienų padas', `${f2(per(-1))} × (0,40 + 0,30) × 0,30 + laikančios vidinės ${f2(pi)}`, pv, 1, 'm³'); add('xps', 'Rūsio sienų XPS (24 cm)', `${f2(per(-1, T))} × ${f2((lv[-1].height + lv[-1].slab) / 100)} × ${f2(Lr('base', /XPS/))} × 1,05`, per(-1, T) * ((lv[-1].height + lv[-1].slab) / 100) * Lr('base', /XPS/) * 1.05, 1, 'm³'); }
  add('concrete', 'Visas pamatų' + (bas ? ', rūsio' : '') + ' ir grindų pagrindo betonas', `${cc} + pagrindas ${f2(g0 * 0.103)}${bas ? ` + padas ${f2(padV)} × 1,02` : ''}`, conc + g0 * 0.103 + padV * 1.02, 1, 'm³');
  // U vertės (LST EN ISO 6946; grindys – LST EN ISO 13370, λgr = 2)
  const Rsum = (k, stop) => { let s = 0; for (const r of d.sum[k].rows) { if (stop && r.kind === 'vent') break; if (r.lam > 0) s += r.t / 1000 / r.lam; } return s; };
  const lay = (k, v) => { const L = []; for (const r of d.sum[k].rows) { if (v && r.kind === 'vent') break; if (r.lam > 0 && r.t > 0) L.push(`${f2(r.t / 1000, 4).replace(/0+$/, '')}/${String(r.lam).replace('.', ',')}`); } return L.join(' + '); };
  const wv = d.sum.wall.rows.some((r) => r.kind === 'vent'), rW = 0.13 + Rsum('wall', true) + (wv ? 0.13 : 0.04), uW = add('u-wall', 'Sienos U', `1 ÷ (0,13 + ${lay('wall', true)} + ${wv ? '0,13' : '0,04'})`, 1 / rW, 3, 'W/(m²·K)');
  const rR = 0.1 + Rsum('roof', true) + 0.1, uR = add('u-roof', 'Stogo U', `1 ÷ (0,10 + ${lay('roof', true)} + 0,10)`, 1 / rR, 3, 'W/(m²·K)');
  const ground = (k, li, z) => { const [a, b] = dim(li), A = a * b, P = 2 * (a + b), B = A / (P / 2), dt = 0.4 + 2 * (0.17 + Rsum(k) + 0.04), dd = dt + z / 2, U = dd < B ? ((2 * 2) / (Math.PI * B + dd)) * Math.log((Math.PI * B) / dd + 1) : 2 / (0.457 * B + dd); return { U, c: `B′ = ${f2(A)} ÷ (½ × ${f2(P)}) = ${f2(B)}; dt = 0,40 + 2 × (0,17 + ${lay(k)} + 0,04) = ${f2(dt)}; 2 ÷ (0,457 × ${f2(B)} + ${f2(dd)})` }; };
  let uF = null, uB = null; if (!bas) { const g = ground('floor', 0, 0); uF = add('u-floor', 'Grindų ant grunto U', g.c, g.U, 3, 'W/(m²·K)'); }
  else { const z = (lv[-1].height + lv[-1].slab - d.plinth) / 100, g = ground('floor', -1, z), dw = 2 * (0.13 + Rsum('base', true) + 0.04), dt = 0.4 + 2 * (0.17 + Rsum('floor') + 0.04); uF = add('u-floor', 'Rūsio grindų U', g.c + ` (gylis z = ${f2(z)}, pridedama z/2)`, g.U, 3, 'W/(m²·K)');
    const m = Math.min(dt, dw); uB = add('u-base', 'Rūsio sienų U', `dw = 2 × (0,13 + ${lay('base', true)} + 0,04) = ${f2(dw)}; 2 × 2 ÷ (π × ${f2(z)}) × (1 + 0,5 × ${f2(m)} ÷ (${f2(m)} + ${f2(z)})) × ln(${f2(z)} ÷ ${f2(dw)} + 1)`, ((2 * 2) / (Math.PI * z)) * (1 + (0.5 * m) / (m + z)) * Math.log(z / dw + 1), 3, 'W/(m²·K)'); }
  // šilumos nuostoliai pagal kambarius
  const TI = { bath: 24, sauna: 24, tech: 15, storage: 15 }, ti = (r) => TI[r.type] || 20, te = -23; let P = 0; const pr = { wall: 0, win: 0, door: 0, roof: 0, floor: 0, tb: 0, adj: 0, vent: 0 };
  R.forEach(({ r, n }) => { if (r.type === 'tech' || r.type === 'storage') return; const b = box(r.level), D = ti(r) - te, h = (lv[r.level].height + lv[r.level].slab) / 100, below = r.level < 0, eL = ((n.x0 === b[0] ? n.y1 - n.y0 : 0) + (n.x1 === b[2] ? n.y1 - n.y0 : 0) + (n.y0 === b[1] ? n.x1 - n.x0 : 0) + (n.y1 === b[3] ? n.x1 - n.x0 : 0)) / 100;
    const mine = d.openings.filter((o) => o.level === r.level && ((o.x >= n.x0 && o.x <= n.x1 && ((o.y === n.y0 && o.y === b[1]) || (o.y === n.y1 && o.y === b[3]))) || (o.y >= n.y0 && o.y <= n.y1 && ((o.x === n.x0 && o.x === b[0]) || (o.x === n.x1 && o.x === b[2])))));
    const aW = sum(mine.filter((o) => o.kind === 'window'), (o) => (o.w * o.h) / 1e4), aD = sum(mine.filter((o) => o.kind !== 'window'), (o) => (o.w * o.h) / 1e4), wall = eL * h - aW - aD;
    const e = { wall: wall * (below ? uB * 0.6 : uW) * D, win: sum(mine.filter((o) => o.kind === 'window'), (o) => ((o.w * o.h) / 1e4) * o.uw) * D, door: aD * 1.0 * D };
    const up = r.level < top ? (r.level + 1 >= 0 ? (() => { const q = box(r.level + 1); return Math.max(0, Math.min(n.x1, q[2]) - Math.max(n.x0, q[0])) * Math.max(0, Math.min(n.y1, q[3]) - Math.max(n.y0, q[1])) / 1e4; })() : 0) : 0, roofA = r.level >= 0 ? (n.ax - up) * 1.1 : 0; e.roof = roofA * uR * D;
    let fl = 0, psi = 0; if (r.level === low) { fl = n.ax; e.floor = fl * uF * (below ? 0.4 : 0.6) * D; psi = eL * (below ? 0.08 : 0.1); } else { const q = box(r.level - 1), on = Math.max(0, Math.min(n.x1, q[2]) - Math.max(n.x0, q[0])) * Math.max(0, Math.min(n.y1, q[3]) - Math.max(n.y0, q[1])) / 1e4; fl = n.ax - on < 0.3 ? 0 : n.ax - on; e.floor = fl * 0.15 * D; }
    e.tb = (psi + (wall + aW + aD + roofA + fl) * 0.02) * D;
    e.adj = 0; if (ti(r) > 15) R.forEach((o) => { if (o.r === r || o.r.level !== r.level || ti(o.r) >= ti(r)) return; const m = o.n, sx = Math.min(n.x1, m.x1) - Math.max(n.x0, m.x0), sy = Math.min(n.y1, m.y1) - Math.max(n.y0, m.y0); let L = 0; if ((n.x0 === m.x1 || n.x1 === m.x0) && sy > 0) L = sy; else if ((n.y0 === m.y1 || n.y1 === m.y0) && sx > 0) L = sx; e.adj += (L / 100) * H(r.level) * d.uInt * (ti(r) - ti(o.r)); });
    const v = d.air.find((q) => q.id === r.id); e.vent = 0.34 * (v.qs * 0.2 * D + v.qe * Math.max(0, ti(r) - 20) + 0.03 * n.w * n.h * H(r.level) * D); Object.keys(e).forEach((k) => { pr[k] += e[k]; P += e[k]; }); });
  add('heat', 'Šilumos poreikis prie −23 °C', `sienos ${f2(pr.wall, 0)} + langai ${f2(pr.win, 0)} + durys ${f2(pr.door, 0)} + stogas ${f2(pr.roof, 0)} + grindys ${f2(pr.floor, 0)} + tilteliai ${f2(pr.tb, 0)} + vidinės pertvaros ${f2(pr.adj, 0)} + vėdinimas ir oro pralaidumas ${f2(pr.vent, 0)} W`, P / 1000, 2, 'kW');
  // valandos: mano kiekiai × normos vienetui
  const hr = [['PAM-01', Lf], ['SIE-01', q.ext], ['SIE-05', q.part], ['SIE-06', q.bear], ['PER-01', q.slab], ['STO-01', RA], ['SIE-07', q.lin], ['GRI-01', all]]; if (bas) { const h = (lv[-1].height + lv[-1].slab) / 100; hr.push(['PAM-05', per(-1) * h], ['PAM-06', per(-1, T) * h], ['PAM-07', ax(-1)], ['PAM-04', (dim(-1)[0] + T) * (dim(-1)[1] + T) * (h + 0.4)]); }
  const HH = hr.reduce((s, [c, v]) => s + v * d.h[c], 0); add('hoursS', 'Darbo valandos: pamatai, sienos, perdangos, stogo konstrukcija, grindų pagrindas', hr.map(([c, v]) => `${f2(v, 1)} × ${f2(d.h[c])}`).join(' + '), HH, 0, 'val.');
  add('hours', 'Visos darbo valandos', `viršuje ${f2(HH, 0)} + kitos sąmatos eilutės (jų kiekiai – iš sąmatos, sudauginta ir susumuota iš naujo) ${f2(d.rest, 0)}`, HH + d.rest, 0, 'val.');
  return out;
}

const srv = http.createServer((q, s) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, x) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(x); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(), pg = await b.newPage(); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.facts && N.Statyb.orderList, null, { timeout: 60000 });
  let bad = 0, n = 0, mx = 0; const md = [];
  for (const id of IDS) {
    const { d, prog, name } = await pg.evaluate((id) => {
      N.App.newFromTemplate(id); if (N.App.simOpts) N.App.simOpts(); const p = N.App.p, S = N.Statyb, est = N.estimate(p), HL = N.Eng.view(p).sum.heat.loss, by = (c, f) => est.lines.filter((l) => l.id === c && (!f || f(l))), Q = (c, f) => by(c, f).reduce((s, l) => s + l.qty, 0);
      const MAIN = ['PAM-01', 'PAM-04', 'PAM-05', 'PAM-06', 'PAM-07', 'SIE-01', 'SIE-05', 'SIE-06', 'SIE-07', 'PER-01', 'STO-01', 'GRI-01'], main = (l) => MAIN.includes(l.id) && !/gilinimas/.test(l.name), h = {}; est.lines.filter(main).forEach((l) => { h[l.id] = l.h / l.qty; });
      const wins = est.lines.filter((l) => l.id === 'LAN-06'), F = Object.fromEntries(S.facts(p).map((f) => [f.key, f.val])), ord = S.orderList(p).groups.flatMap((g) => g.rows), O = (re) => ord.filter((r) => re.test(r.lt || r.name)).reduce((s, r) => s + r.need, 0);
      const d = { levels: p.levels.map((l) => ({ idx: l.idx, height: l.height, slab: l.slab })), rooms: p.rooms.map((r) => ({ id: r.id, type: r.type, name: r.name, level: r.level, pts: r.pts })), openings: p.openings.map((o) => ({ level: o.level, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, uw: o.kind === 'window' ? N.Core.winU(o) : 0 })), walls: p.levels.map((l) => [l.idx, N.levelGeom(p, l.idx).walls.map((w) => [w.a, w.b, w.t, !!w.ext])]),
        roof: { pitch: p.roof.pitch, overhang: p.roof.overhang }, sum: Object.fromEntries(S.summary(p).map((c) => [c.kind, { rows: c.rows.map((r) => ({ name: r.name, t: r.t, lam: r.lam, kind: r.kind })) }])), stairs: [], plinth: 45, uInt: N.Eng.HEAT_DESIGN.uInt, air: HL.rooms.map((r) => ({ id: r.id, qs: r.qs, qe: r.qe })), h, rest: est.lines.filter((l) => !main(l)).reduce((s, l) => s + l.qty * (l.qty ? l.h / l.qty : 0), 0) };
      const st = p.items.filter((i) => /stair|laipt/i.test(i.type || i.kind || i.cat || '')); d.stairs = st.map((i) => { const c = N.CATALOG && (N.CATALOG[i.type] || N.CATALOG[i.kind]) || {}, w = i.w || c.w || 100, x = i.d || c.d || c.h; return { a: (w * x) / 1e4, w, d: x }; });
      const prog = Object.assign({}, F, { win: wins.reduce((s, l) => s + l.qty, 0), fac: Q('SIL-01') + Q('SIL-02'), roofWool: O(/^Stogo mineralinė vata/), blocks: O(/^Keraminiai blokeliai 25/), epsFloor: O(/^EPS 100 šiltinimas/), sand: O(/^Smėlis pagrindui/), baseConc: O(/^Betonas C20.25 \(pagrindas/), screed: O(/^Išlyginamasis betonas/), pad: Q('PAM-10'), xps: O(/^XPS šiltinimas 24/) * 0.24, heat: (HL.PhiT + HL.PhiV) / 1000, hoursS: est.lines.filter(main).reduce((s, l) => s + l.h, 0) }); ['SIE-01', 'SIE-05', 'SIE-06', 'SIE-07', 'PER-01', 'STO-01'].forEach((c) => { prog[c] = Q(c); });
      return { d, prog, name: (N.TEMPLATES.find((t) => t.id === id) || {}).name || p.name };
    }, id);
    const H = hand(d); if (process.argv.includes('--debug')) console.log(id, JSON.stringify(d.stairs), JSON.stringify(d.h));
    md.push(`## ${name} (\`${id}\`)`, '', '| Dydis | Skaičiavimas ranka | Ranka | Programa | Skirtumas |', '|---|---|---:|---:|---:|');
    H.forEach((r) => { const v = prog[r.key], df = ((v - r.v) / r.v) * 100, k = KNOWN[id + '|' + r.key]; n++; const okk = Math.abs(df) <= LIM; if (!okk && !k) { bad++; console.log(`  KLAIDA: ${id} ${r.name}: ranka ${f2(r.v, 3)}, programa ${f2(+v, 3)} (${f2(df)} %) = ${r.calc}`); } if (okk && k) { bad++; console.log(`  KLAIDA: ${id} ${r.name}: žinomas nukrypimas ištaisytas – pašalinti iš KNOWN`); } if (okk) mx = Math.max(mx, Math.abs(df)); md.push(`| ${r.name}, ${r.unit} | ${r.calc} | ${f2(r.v, r.dig)} | ${f2(+v, r.dig)} | ${df > 0 ? '+' : df < 0 ? '−' : ''}${f2(Math.abs(df))} %${okk ? '' : ' **> 2 %**'} |`); if (k) md.known = (md.known || []).concat(`- **${name}, ${r.name.toLowerCase()}**: ${k}`); });
    md.push('');
  }
  await b.close(); srv.close();
  if (process.argv.includes('--write')) { const f = path.join(__dirname, '..', 'docs', 'reports', 'statyb-ranka.md'), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '', M = '<!-- RANKA -->', body = [M, '', ...md, M].join('\n'); fs.writeFileSync(f, old.includes(M) ? old.slice(0, old.indexOf(M)) + body + old.slice(old.lastIndexOf(M) + M.length) : old + body + '\n'); }
  console.log(bad ? `STATYB RANKA: KLAIDA ${bad} iš ${n}` : `STATYB RANKA: OK ${n - Object.keys(KNOWN).length}/${n} dydžių ≤ ${LIM} % (didžiausias ${f2(mx)} %); žinomi nukrypimai: ${Object.keys(KNOWN).length}`); process.exit(bad ? 1 : 0);
});
