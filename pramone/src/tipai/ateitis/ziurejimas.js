// Žiūrėjimo taškai: iš kurios vietos ir į kurią pusę patalpa gražiausia. zona.kamera = { is: [x, y], i: [x, y], zemyn } (zemyn – žvilgsnio kampas, rad.: + aukštyn, − žemyn); m.vaizdoTaskai – 3–4 gražiausi pastato taškai.
const ap = (v) => Math.round(v * 100) / 100, DEG = Math.PI / 180;
const viduj = ([x, y], k) => { let r = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if (k[i][1] > y !== k[j][1] > y && x < (k[j][0] - k[i][0]) * (y - k[i][1]) / (k[j][1] - k[i][1]) + k[i][0]) r = !r; return r; };
const ikiAtk = ([x, y], a, b) => { const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(x - a[0] - t * ex, y - a[1] - t * ey); };

/** Viskas, kas užstoja vaizdą ar kelią aukšte: kolonos ir strypai, nepermatomos sienos, branduoliai, baldai. */
function kliutys(K, a) {
  const z = a.z + 1.5, kol = [], atk = [], bal = []; for (const b of K.branduoliai) b.kontura.forEach((q, i) => atk.push([q, b.kontura[(i + 1) % b.kontura.length]]));
  for (const e of K.elementai) {
    if ((e.rusis === 'kolona' || e.rusis === 'santvara' || e.rusis === 'rysys') && e.kelias) { const r = (+(/\d+/.exec(e.profilis) || [400])[0]) / 2000; for (let i = 1; i < e.kelias.length; i++) { const p = e.kelias[i - 1], q = e.kelias[i], lo = Math.min(p[2], q[2]), hi = Math.max(p[2], q[2]); if (lo > z + 0.6 || hi < z - 0.9) continue; if (hi - lo < 0.5) continue; const n = Math.hypot(q[0] - p[0], q[1] - p[1]) > 1 ? 6 : 0; if (!n) { const t = (z - p[2]) / (q[2] - p[2]); kol.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, r]); } else for (let j = 0; j <= n; j++) { const t = j / n, zz = p[2] + (q[2] - p[2]) * t; if (Math.abs(zz - z) < 1.1) kol.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, r]); } } }
    else if (e.aukstas === a.id && e.rusis === 'pertvara' && e.medz === 'balta') { if (e.kelias) for (let i = 1; i < e.kelias.length; i++) atk.push([e.kelias[i - 1], e.kelias[i]]); else if (e.pos) { const c = Math.cos((e.kampas || 0) * DEG) * e.dydis[0] / 2, s = Math.sin((e.kampas || 0) * DEG) * e.dydis[0] / 2; atk.push([[e.pos[0] - c, e.pos[1] - s], [e.pos[0] + c, e.pos[1] + s]]); } }
    else if (e.pos && Math.abs(e.pos[2] - a.z) < 0.6 && ((e.aukstas === a.id && e.rusis === 'baldas') || e.rusis === 'medis' || e.rusis === 'zmogus' || (e.rusis === 'iranga' && e.sluoksnis === 'vidus' && e.dydis))) for (const [dx, dy] of e.kartoti || [[0, 0]]) bal.push([e.pos[0] + dx, e.pos[1] + dy, e.rusis === 'medis' ? 0.7 : Math.hypot(e.dydis[0], e.dydis[1]) / 2, e.rusis === 'baldas', /skaitykla|prekes/.test(e.modelis || '')]);
  }
  return { kol, atk, bal };
}
/** Laisvas nuotolis iš taško p kryptimi (c, s) iki kolonos, sienos ar aukšto krašto. */
function nuotolis(p, c, s, { kol, atk }, riba) {
  let d = riba; for (const [x, y, r] of kol) { const u = (x - p[0]) * c + (y - p[1]) * s; if (u > 0 && u < d && Math.abs(-(x - p[0]) * s + (y - p[1]) * c) < r) d = u; }
  for (const [a, b] of atk) { const ax = a[0] - p[0], ay = a[1] - p[1], ex = b[0] - a[0], ey = b[1] - a[1], v = c * ey - s * ex; if (Math.abs(v) < 1e-9) continue; const t = (ax * ey - ay * ex) / v, u = (ax * s - ay * c) / v; if (t > 0 && t < d && u >= 0 && u <= 1) d = t; } return d;
}
const SAULE = [-0.78, 0.63]; // saulės pusė plane
const VEJ = [-28, -14, 0, 14, 28];
/** Geriausias taškas patalpoje: vertinamas laisvas vaizdas 56° kampu, baldai vidutiniame nuotolyje ir laisva vieta aplink. Zona per maža – null. */
export function geriausias(zona, a, kl) {
  const k = zona.kontura, xs = k.map((q) => q[0]), ys = k.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), zn = Math.max(1.1, Math.sqrt((x1 - x0) * (y1 - y0) / 28)), art = { kol: kl.kol.filter((q) => q[0] > x0 - 16 && q[0] < x1 + 16 && q[1] > y0 - 16 && q[1] < y1 + 16), atk: kl.atk.filter(([q, w]) => Math.max(q[0], w[0]) > x0 - 16 && Math.min(q[0], w[0]) < x1 + 16 && Math.max(q[1], w[1]) > y0 - 16 && Math.min(q[1], w[1]) < y1 + 16) }, baldai = kl.bal.filter((q) => q[0] > x0 - 13 && q[0] < x1 + 13 && q[1] > y0 - 13 && q[1] < y1 + 13); let g = null, gi = -1e9;
  for (let x = x0 + 0.8; x < x1 - 0.5; x += zn) for (let y = y0 + 0.8; y < y1 - 0.5; y += zn) { const p = [x, y]; if (!viduj(p, k) || k.some((q, i) => ikiAtk(p, q, k[(i + 1) % k.length]) < 0.55) || art.atk.some(([q, w]) => ikiAtk(p, q, w) < 0.8) || art.kol.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + 0.8) || baldai.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + 0.35)) continue;
    const bal = baldai.filter((q) => { const d = Math.hypot(q[0] - x, q[1] - y); return d > 1.5 && d < 13; });
    for (let j = 0; j < 12; j++) { const f = j * Math.PI / 6, c = Math.cos(f), s = Math.sin(f); let v = 0, arti = 99; for (const e of VEJ) { const w = f + e * DEG, d = nuotolis(p, Math.cos(w), Math.sin(w), art, 22); v += Math.min(d, 18) / 18 * (e ? 0.8 : 1); arti = Math.min(arti, d); } if (arti < 2.6) v -= 1.6 - arti * 0.4;
      let b = 0; for (const q of bal) { const u = (q[0] - x) * c + (q[1] - y) * s, h = Math.abs(-(q[0] - x) * s + (q[1] - y) * c); if (q[4] && u > 0 && u < 4.6 && h < 2.4) b -= 1.2; else if (u > 2.2 && h < u * 0.55) b += q[3] ? Math.min(1, 4 / u) : 0.15; else if (u > 0.4 && u <= 2.2 && h < u * 0.6) b -= 0.5; } v += Math.min(2.4, b * 0.7); if (!viduj([x + c * 3.5, y + s * 3.5], k)) v -= 0.8; if (v > gi) { gi = v; g = { is: [ap(x), ap(y)], i: [ap(x + c * 6), ap(y + s * 6)] }; } } }
  return g;
}
const vid = (k) => k.reduce((s, q) => [s[0] + q[0] / k.length, s[1] + q[1] / k.length], [0, 0]);
/** Pirmo aukšto, vieno tipinio ir viršutinio aukšto patalpoms – kameros; grąžina 3–4 gražiausius pastato taškus. */
export function ziurejimoTaskai(K, p, r) {
  const auk = new Map(K.aukstai.map((a) => [a.id, a])), kes = new Map(), kl = (a) => { if (!kes.has(a.id)) kes.set(a.id, kliutys(K, a)); return kes.get(a.id); }, T = [], dek = (z, pav, kam) => { if (!z) return; const a = auk.get(z.aukstas); z.kamera ||= kam || geriausias(z, a, kl(a)) || undefined; if (!z.kamera) { delete z.kamera; return; } if (pav && !T.some((q) => q.zona === z.id)) T.push({ pav, zona: z.id, aukstas: z.aukstas }); };
  const rask = (re, nr) => K.zonos.find((z) => re.test(z.pav) && (nr == null || auk.get(z.aukstas)?.nr === nr)), n = p.aukstai, vid_ = Math.max(2, Math.round(n / 2));
  if (p.forma === 'kupolas') { const R = r.R, ter = K.zonos.filter((z) => z.pav === 'Orchidėjų terasa').at(-1), a = ter && auk.get(ter.aukstas); if (a) { const rt = Math.max(...a.kontura.map((q) => q[0])); const q = vid(ter.kontura), f = Math.atan2(q[1], q[0]); dek(ter, 'Viršutinė terasa po kupolu', { is: [ap(Math.cos(f) * (rt - 1.7)), ap(Math.sin(f) * (rt - 1.7))], i: [ap(Math.cos(f + 0.9) * R), ap(Math.sin(f + 0.9) * R)], zemyn: 0.1 }); }
    dek(rask(/^Vandens sodas/), 'Vandens sodas', { is: [ap(R * 0.6), ap(R * 0.42)], i: [ap(R * 0.82), ap(-R * 0.2)], zemyn: 0.14 }); dek(rask(/^Tropinis sodas/), 'Tropinis sodas'); dek(rask(/^Skaitykla/, 2), 'Skaitykla terasoje'); return T; }
  if (r.atriumas) { const A = r.atriumas.ilgis / 2, B = r.atriumas.plotis / 2, k = Math.max(2, Math.min(n - 1, 4)), b = K.zonos.find((z) => z.pav === 'Atriumo balkonas' && auk.get(z.aukstas).nr === k && vid(z.kontura)[1] > B * 0.5);
    dek(rask(/^Atriumas/), 'Atriumo sodas', { is: [ap(A * 0.86), ap(B * 0.55)], i: [ap(-A * 0.5), ap(-B * 0.35)], zemyn: 0.16 }); if (b) { const y = Math.min(...b.kontura.map((q) => q[1])); dek(b, 'Atriumo balkonas', { is: [ap(A * 0.6), ap(y + 0.36)], i: [ap(-A * 0.3), ap(-B * 0.8)], zemyn: -0.12 }); } }
  const tl = (K.tiltai || []).at(-1); if (tl) dek(K.zonos.filter((z) => z.aukstas === tl.aukstas && z.pav === 'Oro tilto holas').sort((x, y) => Math.hypot(vid(x.kontura)[0] - tl.is[0], vid(x.kontura)[1] - tl.is[1]) - Math.hypot(vid(y.kontura)[0] - tl.is[0], vid(y.kontura)[1] - tl.is[1]))[0], 'Oro tiltas', { is: tl.is, i: tl.i });
  // dangaus sodas – pavėsyje: tiesioginėje saulėje akis, pripratusi prie vidaus, apaktų
  const sod = (K.sodai || []).map((q) => { const dx = q.kr[0] - q.c[0], dy = q.kr[1] - q.c[1], L = Math.hypot(dx, dy) || 1; return [(dx * SAULE[0] + dy * SAULE[1]) / L, q]; }).sort((x, y) => x[0] - y[0])[0]?.[1]; if (sod) dek(K.zonos.find((z) => z.aukstas === sod.aukstas && z.pav === 'Dangaus sodas' && viduj(sod.is, z.kontura)) || K.zonos.find((z) => z.aukstas === sod.aukstas && z.pav === 'Dangaus sodas'), 'Dangaus sodas', { is: sod.is.map(ap), i: sod.i.map(ap), zemyn: 0.03 });
  dek(rask(/^Apžvalgos salė/, n), 'Apžvalgos salė'); if (p.forma === 'konsoles') dek(rask(/^Bendradarbių svetainė/), 'Svetainė tarp santvarų'); dek(rask(/^(Kavos ir|Aukšto svetainė|Poilsio erdvė)/, vid_), 'Kavos ir susitikimų zona'); dek(rask(/^Laboratorija/, vid_), 'Laboratorija'); dek(rask(/^Skaitykla$/, 1), 'Skaitykla'); for (const v of ['Kavinė', 'Parodų erdvė', 'Priimamasis']) if (T.length < 4) dek(rask(new RegExp(`^${v}$`), 1), v);
  for (const z of K.zonos) if (!z.kamera && auk.get(z.aukstas)?.nr === 1 && /^(Priimamasis|Kavinė|Laukiamasis|Parodų|Bendradarb|Konferenc|Parduotuvė|Sporto|Restoranas|Mokymų|Kūrybinė|Poilsio)/.test(z.pav)) dek(z); // pirmas aukštas, pro kurį įeinama
  // žmogus nestovi prieš pat akis
  const Z = new Map(K.zonos.map((z) => [z.id, z])), kam = T.slice(0, 4).map((q) => { const z = Z.get(q.zona), k = z.kamera, L = Math.hypot(k.i[0] - k.is[0], k.i[1] - k.is[1]) || 1; return [k.is, (k.i[0] - k.is[0]) / L, (k.i[1] - k.is[1]) / L, auk.get(z.aukstas).z]; });
  K.elementai = K.elementai.filter((e) => e.rusis !== 'zmogus' || e.kartoti || !kam.some(([s, c, d, z]) => { const x = e.pos[0] - s[0], y = e.pos[1] - s[1], u = x * c + y * d; return Math.abs(e.pos[2] - z) < 1 && u > -0.6 && u < 5 && Math.abs(-x * d + y * c) < 0.6 + u * 0.35; }));
  return T.slice(0, 4);
}
