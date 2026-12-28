// Transporto 3D formos ir bendros pramonės medžiagos (hangarai + parkingai). Vietinės koordinatės: x – į priekį, y – aukštyn, z – plano y.
import * as THREE from 'three';
import { MASINOS } from './masinos.js';

const MEDZ = {
  'plienas-dazytas': { pav: 'Dažytas plienas', spalva: '#8f999f', siurkstumas: 0.5, metalas: 0.25 }, 'plienas-begis': { spalva: '#6e7478', siurkstumas: 0.3, metalas: 0.8 },
  'dazai-geltoni': { spalva: '#e3ab1e', siurkstumas: 0.5 }, 'dazai-raudoni': { spalva: '#a8322b', siurkstumas: 0.5 }, 'dazai-melyni': { spalva: '#2c5f94', siurkstumas: 0.5 }, 'dazai-zali': { spalva: '#3d6b3a', siurkstumas: 0.45 }, 'dazai-oranziniai': { spalva: '#d9711f', siurkstumas: 0.5 }, 'dazai-kelio': { spalva: '#eceae2', siurkstumas: 0.85 },
  'orlaivio-vieta': { pav: 'Orlaivio stovėjimo vietos dažai', spalva: '#8f9599', siurkstumas: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -40 },
  'plokste-vidus': { pav: 'Plokštės vidinė skarda, šviesiai pilka', spalva: '#d9dcdb', siurkstumas: 0.6, metalas: 0.05 }, 'plokste-balta': { pav: 'Daugiasluoksnė plokštė, balta', spalva: '#e6e8e7', siurkstumas: 0.5, metalas: 0.05 }, 'plokste-sviesiai-pilka': { spalva: '#bcc2c5', siurkstumas: 0.5, metalas: 0.1 }, 'plokste-antracitas': { spalva: '#474d52', siurkstumas: 0.5, metalas: 0.1 }, 'plokste-melyna': { spalva: '#34648f', siurkstumas: 0.5, metalas: 0.05 }, 'plokste-zalia': { spalva: '#4f6853', siurkstumas: 0.55, metalas: 0.05 }, 'plokste-raudona': { spalva: '#8c3f35', siurkstumas: 0.55, metalas: 0.05 },
  'plokste-siule': { spalva: '#63696d', siurkstumas: 0.8 }, 'siule-balta': { spalva: '#c3c7c7', siurkstumas: 0.6 }, 'siule-sviesiai-pilka': { spalva: '#9da4a8', siurkstumas: 0.6 }, 'siule-antracitas': { spalva: '#373c41', siurkstumas: 0.6 }, 'siule-melyna': { spalva: '#284f73', siurkstumas: 0.6 }, 'siule-zalia': { spalva: '#3f5543', siurkstumas: 0.6 }, 'siule-raudona': { spalva: '#6f3129', siurkstumas: 0.6 }, 'vartai-pilka': { spalva: '#8b949a', siurkstumas: 0.45, metalas: 0.15 }, 'durys-pilka': { spalva: '#6d767c', siurkstumas: 0.5 }, 'durys-medis': { spalva: '#c0a07a', siurkstumas: 0.6 },
  'stogo-plokste': { pav: 'Stogo plokštė', spalva: '#a6adb1', siurkstumas: 0.5, metalas: 0.2 }, 'skarda-profiliuota': { spalva: '#9fa8ad', siurkstumas: 0.42, metalas: 0.45 }, 'stogo-danga-pilka': { spalva: '#8a8f92', siurkstumas: 0.95 },
  polikarbonatas: { pav: 'Polikarbonatas', spalva: '#e4eef0', siurkstumas: 0.35, skaidrumas: 0.55, langai: false, sviecia: { spalva: '#ffe9c8', stipris: 0.6, diena: 0 } }, 'stiklas-hangaro': { pav: 'Langų stiklas', spalva: '#dbe8ea', siurkstumas: 0.05, skaidrumas: 0.8, sviecia: { spalva: '#ffdca6', stipris: 0.65, diena: 0 } }, 'sviesos-deme': { deme: true, pav: 'Prožektoriaus šviesa', spalva: '#000000', siurkstumas: 1, transparent: true, opacity: 1, blending: 2, depthWrite: false, specularIntensity: 0, langai: false, sviecia: { spalva: '#ffc98a', stipris: 0.42, diena: 0 } }, 'grindys-betonas': { pav: 'Šlifuotas betonas', spalva: '#b4b3ae', siurkstumas: 0.42 },
  kartonas: { spalva: '#b98f62', siurkstumas: 0.95 }, 'kartonas-sviesus': { spalva: '#d3b48a', siurkstumas: 0.95 }, plevele: { spalva: '#dfe5e6', siurkstumas: 0.3 }, 'medis-palete': { spalva: '#b0905f', siurkstumas: 0.95 }, siaudai: { spalva: '#cdb06a', siurkstumas: 1 }, gruntas: { spalva: '#8c7a62', siurkstumas: 1 }, 'guma-juoda': { spalva: '#1e2123', siurkstumas: 0.95 },
  'irenginys-baltas': { spalva: '#e3e5e4', siurkstumas: 0.4 }, 'irenginys-tamsus': { spalva: '#3d444a', siurkstumas: 0.5 }, 'baldas-balta': { spalva: '#eceae5', siurkstumas: 0.6 }, 'baldas-pilkas': { spalva: '#8d9599', siurkstumas: 0.6 }, 'baldas-medis': { spalva: '#c6a478', siurkstumas: 0.6 }, 'baldas-tamsus': { spalva: '#34393d', siurkstumas: 0.7 }, keramika: { spalva: '#f3f4f2', siurkstumas: 0.15 },
  'sporto-raudona': { spalva: '#b3312c', siurkstumas: 0.85 }, 'sporto-balta': { spalva: '#eceeef', siurkstumas: 0.85 }, 'sporto-danga': { spalva: '#b98a5a', siurkstumas: 0.4 }, 'sviestuvas-led': { spalva: '#fdfbf3', siurkstumas: 0.4, sviecia: { spalva: '#fff1d6', stipris: 3, diena: 0.9 } },
  'lektuvas-baltas': { spalva: '#eef0f0', siurkstumas: 0.28, metalas: 0.05, clearcoat: 0.6 }, 'lektuvas-pilkas': { spalva: '#b3babf', siurkstumas: 0.4, metalas: 0.3 }, 'lektuvas-melynas': { spalva: '#1f4f7f', siurkstumas: 0.3 },
  'auto-balta': { spalva: '#eceeed', siurkstumas: 0.3, clearcoat: 1 }, 'auto-pilka': { spalva: '#70787e', siurkstumas: 0.3, metalas: 0.45, clearcoat: 1 }, 'auto-juoda': { spalva: '#1d2023', siurkstumas: 0.25, metalas: 0.3, clearcoat: 1 }, 'auto-melyna': { spalva: '#28507a', siurkstumas: 0.3, metalas: 0.35, clearcoat: 1 }, 'auto-raudona': { spalva: '#96281f', siurkstumas: 0.3, metalas: 0.2, clearcoat: 1 }, 'auto-sidabro': { spalva: '#b9bfc3', siurkstumas: 0.3, metalas: 0.55, clearcoat: 1 },
  'auto-stiklas': { spalva: '#1a2329', siurkstumas: 0.06, metalas: 0.2, clearcoat: 1 }, 'auto-zibintas': { spalva: '#f2f5f7', siurkstumas: 0.1, sviecia: { spalva: '#fff4dc', stipris: 1.6, diena: 0.1 } }, 'auto-galinis': { spalva: '#8f1712', siurkstumas: 0.2, sviecia: { spalva: '#c8201a', stipris: 1.2, diena: 0.12 } }, ratlankis: { spalva: '#a7adb1', siurkstumas: 0.35, metalas: 0.7 },
  'zenklas-zalias': { spalva: '#1c8a4b', siurkstumas: 0.6, sviecia: { spalva: '#1fae5c', stipris: 1.8, diena: 0.45 } }, 'zenklas-melynas': { spalva: '#1d5fae', siurkstumas: 0.6 }, 'zenklas-raudonas': { spalva: '#c0281f', siurkstumas: 0.6 }, 'dazai-zali-kelio': { spalva: '#3f8f5c', siurkstumas: 0.85 }, 'dazai-melyni-kelio': { spalva: '#2f6fb3', siurkstumas: 0.85 }, 'dazai-rozine': { spalva: '#c77f9e', siurkstumas: 0.85 },
};
/* Šviestuvo šviesa ant grindų ir lubų – viena plokštė su minkšta dėme (tekstūra), matoma tik vakare. */
function demesTekstura() { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const r = Math.min(1, Math.hypot(i - (n - 1) / 2, j - (n - 1) / 2) / (n / 2 - 1)), v = Math.round(255 * (0.5 + 0.5 * Math.cos(Math.PI * r)) ** 1.25), k = (i * n + j) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
// Telefone ir judant vaizdas piešiamas tiesiai į ekraną: ten dėmė dedama jau ant ekrano spalvų ir paprasta sudėtis grindis perdegina iki baltumo.
// Todėl tiesiai – „screen“ maišymas (rezultatas niekada neviršija baltos), o į tarpinį vaizdą su papildomu apdorojimu – sudėtis, kaip buvo.
export function sviesosMaisymas(r) { const tiesiai = r.getRenderTarget() === null; this.blending = tiesiai ? THREE.CustomBlending : THREE.AdditiveBlending; this.blendSrc = THREE.OneMinusDstColorFactor; this.blendDst = THREE.OneFactor; }
const sviesosMedz = (stipris) => ({ onBeforeRender: sviesosMaisymas, spalva: '#000000', siurkstumas: 1, transparent: true, opacity: 1, blending: 2, depthWrite: false, specularIntensity: 0, langai: false, emissiveMap: demesTekstura(), sviecia: { spalva: '#ffd9ac', stipris, diena: 0 } });
/** Dėmė plano plokštumoje; aukstyn = false – žiūri žemyn (luboms). */
export const sviesosDeme = (F, w, d, y, medz, aukstyn = true) => F.pr(new THREE.PlaneGeometry(w, d).rotateX(aukstyn ? -Math.PI / 2 : Math.PI / 2), medz, 0, y, 0);
/* Plokščių siūlės ir skardos bangos – tekstūra su mipmap: iš toli išblunka tolygiai, o ne virsta ratilais (muaru). plotis × aukštis m, f(u, v) – ryškumas 0…1. */
function siuliuTekstura(pw, ph, nx, ny, f) { const d = new Uint8Array(nx * ny * 4); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4; d[k] = d[k + 1] = d[k + 2] = Math.round(255 * f((i + 0.5) / nx * pw, (j + 0.5) / ny * ph)); d[k + 3] = 255; } const t = new THREE.DataTexture(d, nx, ny); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.repeat.set(1 / pw, 1 / ph); t.needsUpdate = true; return t; }
const siule = (a, m, w = 0.022) => { const q = Math.min(a, m - a); return q < w / 2 ? 0.6 : q < w ? 0.86 : 1; }, banga = (a) => { const q = (a % 0.25) / 0.25; return q < 0.3 ? 1 : q < 0.42 ? 0.7 : q < 0.86 ? 0.88 : 0.96; };
const RASTAI = { h: () => siuliuTekstura(6, 1, 512, 128, (u, v) => Math.min(siule(u, 6, 0.024), siule(v, 1))), v: () => siuliuTekstura(1, 1, 128, 4, (u) => siule(u, 1)), b: () => siuliuTekstura(1, 1, 128, 4, banga), s: () => siuliuTekstura(1, 1, 64, 4, (u) => (u < 0.04 ? 0.62 : u < 0.1 ? 1 : 0.93)) };
let atlikta = null;
export function registruokMedziagas(B) { if (atlikta === B) return; atlikta = B; for (const [k, v] of Object.entries(MEDZ)) B.registruokMedziaga(k, v); for (const [q, f] of Object.entries(RASTAI)) { const map = f(); for (const k of Object.keys(MEDZ)) if (q === 's' ? /^(stogo-plokste|skarda-profiliuota)$/.test(k) : /^plokste-(?!siule)/.test(k)) B.registruokMedziaga(`${k}:${q}`, { ...MEDZ[k], map }); } B.registruokMedziaga('grindu-sviesa', sviesosMedz(0.3)); B.registruokMedziaga('lubu-sviesa', sviesosMedz(0.5)); B.registruokMedziaga('sienos-sviesa', sviesosMedz(0.26)); }

/** Mažas formų rinkiklis: gretasieniai, cilindrai, loftai, profiliai – viskas į vieną grupę pagal medžiagas. */
export class Forma {
  constructor(M) { this.M = M; this.g = new THREE.Group(); }
  pr(geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const q = new THREE.Mesh(geo, this.M(m)); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); this.g.add(q); return q; }
  /** Gretasienis: plotis x, aukštis y, gylis z; (x, y apačia, z) centras plane. */
  d(w, h, t, x, y, z, m, rz = 0, ry = 0, rx = 0) { return this.pr(new THREE.BoxGeometry(w, h, t), m, x, y + h / 2, z, rx, ry, rz); }
  /** Cilindras; asis 'x' | 'y' | 'z'; (x,y,z) – centras. */
  c(r, l, x, y, z, m, asis = 'y', n = 16, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, l, n); if (asis === 'x') g.rotateZ(-Math.PI / 2); if (asis === 'z') g.rotateX(Math.PI / 2); return this.pr(g, m, x, y, z); }
  s(r, x, y, z, m, n = 12) { return this.pr(new THREE.SphereGeometry(r, n, Math.max(6, n - 4)), m, x, y, z); }
  /** Strypas tarp dviejų taškų. */
  t(a, b, r, m, n = 8) { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, D.length(), n), q = new THREE.Mesh(g, this.M(m)); q.position.copy(A).addScaledVector(D, 0.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); this.g.add(q); return q; }
  /** Plokščias kontūras [[a,b]…] išspaustas gyliu; plokstuma 'xy' (gylis z, centruotas). */
  e(tsk, gylis, m, x = 0, y = 0, z = 0, sk = []) { const s = new THREE.Shape(tsk.map((p) => new THREE.Vector2(...p))); for (const k of sk) s.holes.push(new THREE.Path(k.map((p) => new THREE.Vector2(...p)))); return this.pr(new THREE.ExtrudeGeometry(s, { depth: gylis, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -gylis / 2), m, x, y, z); }
  l(ziedai, m, galai = true) { return this.pr(loftas(ziedai, galai), m); }
}
/** Lygus paviršius per žiedus [[x,y,z]…]; visi žiedai to paties taškų skaičiaus. */
export function loftas(Z, galai = true) {
  const n = Z[0].length, P = [], I = [];
  for (const z of Z) for (const p of z) P.push(...p);
  for (let i = 0; i + 1 < Z.length; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  if (galai) for (const [i, f] of [[0, 1], [Z.length - 1, 0]]) { const c = P.length / 3, z = Z[i]; P.push(...[0, 1, 2].map((k) => z.reduce((s, p) => s + p[k], 0) / n)); const b0 = P.length / 3; for (const p of z) P.push(...p); for (let j = 0; j < n; j++) { const a = b0 + j, b = b0 + (j + 1) % n; I.push(...(f ? [c, a, b] : [c, b, a])); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  // orientacija į lauką
  const c = new THREE.Vector3(); g.computeBoundingBox(); g.boundingBox.getCenter(c); let s = 0; const p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < Z.length * n; i++) s += (p.getX(i) - c.x) * nn.getX(i) * 0.05 + (p.getY(i) - c.y) * nn.getY(i) + (p.getZ(i) - c.z) * nn.getZ(i);
  if (s < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
  return g;
}
const sup = (x, w, y0, y1, e = 4, n = 24, siaur = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), y = (y0 + y1) / 2 + (y1 - y0) / 2 * Math.sign(s) * Math.abs(s) ** (2 / e), t = (y - y0) / Math.max(1e-6, y1 - y0); return [x, y, w * (1 - siaur * t) * Math.sign(c) * Math.abs(c) ** (2 / e)]; });

/** Lopas ant lofto paviršiaus: žiedai [x, puspl., apačia, viršus, laipsnis, siaurėjimas], ruožas pagal x (nuo–iki) ir kampą laipsniais (0 – šonas, 90 – viršus); s = ±1 pusė. */
function lopas(F, Z, x0, x1, a0, a1, s, m, nx = 3, na = 3, isk = 0.008) {
  const tsk = (q, a) => { const c = Math.cos(a), n = Math.sin(a), e = q[4], y = (q[2] + q[3]) / 2 + (q[3] - q[2]) / 2 * Math.sign(n) * Math.abs(n) ** (2 / e); return [q[0], y, q[1] * (1 - (q[5] || 0) * (y - q[2]) / (q[3] - q[2])) * Math.abs(c) ** (2 / e)]; };
  const P = [], I = [], xs = [...new Set([...Array.from({ length: nx + 1 }, (_, i) => x0 + (x1 - x0) * i / nx), ...Z.map((q) => q[0]).filter((x) => x < x0 - 1e-4 && x > x1 + 1e-4)])].sort((a, b) => b - a);
  for (const x of xs) { let i = 0; while (i < Z.length - 2 && Z[i + 1][0] > x) i++; const u = Math.min(1, Math.max(0, (Z[i][0] - x) / (Z[i][0] - Z[i + 1][0]))); for (let j = 0; j <= na; j++) { const a = (a0 + (a1 - a0) * j / na) * Math.PI / 180, p = tsk(Z[i], a), q = tsk(Z[i + 1], a), v = p.map((k, l) => k + (q[l] - k) * u); P.push(v[0] + (x > 0 ? isk : -isk) * 0.5, v[1] + isk * Math.sin(a), s * (v[2] + isk * Math.cos(a))); } }
  const n = na + 1; for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j < na; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; I.push(...(s > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return F.pr(g, m);
}
function ratas(F, x, z, r, pl, stip = 0) {
  const s = Math.sign(z), o = z + s * pl / 2; F.c(r, pl, x, r, z, 'guma-juoda', 'z', 28); F.c(r * 0.66, pl + 0.012, x, r, z, 'ratlankis', 'z', 24);
  if (stip) { F.c(r * 0.57, pl + 0.018, x, r, z, 'irenginys-tamsus', 'z', 20); for (let i = 0; i < stip; i++) { const a = i / stip * Math.PI * 2 + 0.3; F.pr(new THREE.BoxGeometry(r * 0.5, r * 0.15, 0.02), 'ratlankis', x + Math.cos(a) * r * 0.36, r + Math.sin(a) * r * 0.36, o + s * 0.008, 0, 0, a); } F.c(r * 0.15, pl + 0.04, x, r, z, 'ratlankis', 'z', 10); }
  else { F.c(r * 0.5, pl + 0.018, x, r, z, 'irenginys-tamsus', 'z', 20); F.c(r * 0.42, pl + 0.024, x, r, z, 'ratlankis', 'z', 20); F.c(r * 0.2, pl + 0.07, x, r, z, 'irenginys-tamsus', 'z', 12); }
}
function automobilis(el, M, r) {
  const F = new Forma(M), [L, W, H] = el.dydis, w = W / 2, h = H, m = el.medz || 'auto-pilka', suv = r === 'suv', bus = r === 'busas', maz = r === 'mazas', kl = suv ? 0.24 : 0.17, bel = bus ? H * 0.52 : suv ? H * 0.6 : H * 0.62, f = L / 2;
  const kap = bus ? 0.12 : maz ? 0.2 : 0.27, gal = bus ? 0.985 : maz || suv ? 0.96 : 0.8;      // variklio dangčio ir galinio stiklo vietos ilgio dalimis nuo priekio
  const S = (t) => f - L * t;                                         // t: 0 – priekis, 1 – galas
  const kun = [[0, 0.7, kl + 0.12, bel * 0.68], [0.012, 0.82, kl + 0.04, bel * 0.75], [0.05, 0.93, kl, bel * 0.83], [kap * 0.6, 0.98, kl, bel * 0.92], [kap + 0.03, 1, kl, bel * 0.985], [0.5, 1, kl, bel], [0.8, 1, kl, bel * 1.02], [0.95, 0.95, kl, bel * 1.01], [0.988, 0.86, kl + 0.06, bel * 0.96], [1, 0.78, kl + 0.14, bel * 0.86]];
  F.l(kun.map(([t, k, a, b]) => sup(S(t), w * k, a, b, 5)), m);
  // stiklas – tamsus viršutinis tūris, stogas – kėbulo spalvos
  const st = [[kap, 0.86, bel + 0.02], [kap + (bus ? 0.12 : 0.15), 0.84, h - 0.045], [0.5, 0.86, h - 0.015], [gal - (maz || suv || bus ? 0.06 : 0.16), 0.84, h - 0.04], [gal, 0.84, bel + 0.03]];
  F.l(st.map(([t, k, b]) => sup(S(t), w * k, bel - 0.1, b, 5, 24, 0.16)), 'auto-stiklas');
  const ZK = kun.map(([t, k, a, b]) => [S(t), w * k, a, b, 5]), ZS = st.map(([t, k, b]) => [S(t), w * k, bel - 0.1, b, 5, 0.16]), t2 = kap + (bus ? 0.12 : 0.15), t3 = gal - (maz || suv || bus ? 0.06 : 0.16), vid = Math.max(t2 + 0.06, (t2 + t3) / 2);
  for (const z of [-1, 1]) {
    lopas(F, ZS, S(kap + 0.002), S(t2 + 0.012), 24, 50, z, m, 2, 4, 0.012); lopas(F, ZS, S(t3 - 0.012), S(gal - 0.002), 16, 52, z, m, 2, 4, 0.012); lopas(F, ZS, S(t2 - 0.012), S(t3 + 0.012), 30, 90, z, m, 3, 6, 0.014); for (const [t, d] of [[vid, 0.011], ...(suv || bus ? [[t3 - 0.02, 0.02]] : [])]) lopas(F, ZS, S(t - d), S(t + d), -8, 40, z, m, 1, 4, 0.01);
    for (const t of [kap + 0.045, vid, Math.min(0.74, t3 + 0.02)]) lopas(F, ZK, S(t), S(t) - 0.012, -58, 52, z, 'guma-juoda', 1, 6, 0.004);
    for (const t of [vid - 0.035, Math.min(0.74, t3 + 0.02) - 0.035]) F.d(0.16, 0.025, 0.03, S(t), bel * 0.83, z * w * 0.995, 'ratlankis');
    F.pr(new THREE.SphereGeometry(0.1, 10, 7).scale(0.75, 0.75, 1), m, S(kap + 0.075), bel + 0.08, z * (w + 0.06)); F.d(0.05, 0.03, 0.16, S(kap + 0.075), bel + 0.02, z * (w - 0.04), 'guma-juoda');
  }
  const rr = suv ? 0.37 : bus ? 0.35 : 0.33, xa = S(bus ? 0.17 : 0.185), xb = S(0.79);
  for (const x of [xa, xb]) for (const z of [-1, 1]) { F.c(rr + 0.05, 0.06, x, rr + 0.01, z * (w - 0.024), 'guma-juoda', 'z', 32); ratas(F, x, z * (w - 0.09), rr, 0.2, 5); }
  for (const z of [-1, 1]) { lopas(F, ZK, S(0.001), S(0.06), 9, 40, z, 'auto-zibintas', 3, 3); lopas(F, ZK, S(0.945), S(0.999), 6, bus ? 44 : 38, z, 'auto-galinis', 3, 3); }
  F.d(0.02, 0.12, w * 0.72, S(0) + 0.004, bel * 0.5, 0, 'irenginys-tamsus');
  F.d(0.06, 0.14, w * 1.05, S(0.008), kl + 0.12, 0, 'guma-juoda'); F.d(0.03, 0.11, 0.5, S(1) - 0.01, bel * 0.52, 0, 'dazai-kelio'); F.d(L * 0.86, 0.1, W * 0.8, 0, kl - 0.05, 0, 'guma-juoda');
  return F.g;
}
/** Tas pats automobilis ~3 kartus mažiau trikampių – dideliems parkingams (> 400 vietų). */
function lengvas(el, M, r) {
  const F = new Forma(M), [L, W, H] = el.dydis, w = W / 2, m = el.medz || 'auto-pilka', suv = r === 'suv', bus = r === 'busas', maz = r === 'mazas', kl = suv ? 0.24 : 0.17, bel = bus ? H * 0.52 : suv ? H * 0.6 : H * 0.62, f = L / 2, S = (t) => f - L * t, N = 12;
  const kap = bus ? 0.12 : maz ? 0.2 : 0.27, gal = bus ? 0.985 : maz || suv ? 0.96 : 0.8;
  F.l([[0, 0.76, kl + 0.1, bel * 0.7], [0.05, 0.94, kl, bel * 0.84], [kap + 0.03, 1, kl, bel * 0.985], [0.8, 1, kl, bel * 1.02], [1, 0.82, kl + 0.12, bel * 0.9]].map(([t, k, a, b]) => sup(S(t), w * k, a, b, 5, N)), m);
  const t2 = kap + (bus ? 0.12 : 0.15), t3 = gal - (maz || suv || bus ? 0.06 : 0.16), st = [[kap, 0.86, bel + 0.02], [t2, 0.84, H - 0.02], [t3, 0.84, H - 0.02], [gal, 0.84, bel + 0.03]]; F.l(st.map(([t, k, b]) => sup(S(t), w * k, bel - 0.1, b, 5, N, 0.16)), 'auto-stiklas');
  const ZS = st.map(([t, k, b]) => [S(t), w * k, bel - 0.1, b, 5, 0.16]); for (const z of [-1, 1]) { lopas(F, ZS, S(t2 - 0.012), S(t3 + 0.012), 30, 90, z, m, 1, 2, 0.03); lopas(F, ZS, S(kap + 0.002), S(t2), 26, 50, z, m, 1, 1, 0.03); lopas(F, ZS, S(t3), S(gal - 0.002), 18, 52, z, m, 1, 1, 0.03); }
  const rr = suv ? 0.37 : bus ? 0.35 : 0.33, pusk = (R, x, y, z, s, k, n) => F.pr(new THREE.CircleGeometry(R, n).rotateY(s > 0 ? 0 : Math.PI), k, x, y, z);
  for (const x of [S(bus ? 0.17 : 0.185), S(0.79)]) for (const z of [-1, 1]) { pusk(rr + 0.05, x, rr + 0.01, z * (w + 0.006), z, 'guma-juoda', 12); pusk(rr * 0.62, x, rr, z * (w + 0.014), z, 'ratlankis', 10); F.d(rr * 1.5, 0.3, 0.2, x, 0, z * (w - 0.12), 'guma-juoda'); }
  for (const z of [-1, 1]) { F.d(0.1, 0.1, 0.34, S(0.03), bel * 0.6, z * w * 0.58, 'auto-zibintas', 0, z * 0.28); F.d(0.1, 0.12, 0.3, S(0.985), bel * 0.7, z * w * 0.6, 'auto-galinis', 0, -z * 0.2); }
  return F.g;
}
function vilkikas(el, M) {
  const F = new Forma(M), sp = { balta: 'auto-balta', pilka: 'auto-pilka', melyna: 'auto-melyna' }[el.meta?.vaizdui?.spalva] || 'auto-balta', L = 16.5, f = L / 2, w = 1.25;
  const kab = [[0, 0.95, 0.62, 3.0], [0.05, 0.985, 0.58, 3.2], [0.45, 1, 0.55, 3.62], [1.3, 1, 0.55, 3.78], [2.05, 0.98, 0.6, 3.78]].map(([x, k, a, b]) => sup(f - 0.12 - x, w * k, a, b, 9)); F.l(kab, sp);
  F.d(0.03, 0.95, 2.16, f - 0.115, 1.85, 0, 'auto-stiklas'); F.d(0.04, 0.98, 1.75, f - 0.11, 0.72, 0, 'irenginys-tamsus'); for (const y of [0.98, 1.16, 1.34, 1.52]) F.d(0.03, 0.025, 1.6, f - 0.09, y, 0, 'plienas-cinkuotas'); F.d(0.16, 0.1, 2.2, f - 0.08, 2.84, 0, 'auto-stiklas', -0.25); F.d(0.06, 0.2, 2.3, f - 0.09, 0.42, 0, sp); F.d(0.02, 0.11, 0.5, f - 0.055, 0.46, 0, 'dazai-kelio');
  for (const z of [-0.45, 0.45]) F.t([f - 0.09, 1.87, z], [f - 0.09, 1.95, z * 0.2 - 0.3], 0.012, 'guma-juoda', 5);
  for (const z of [-1, 1]) { F.d(0.86, 0.74, 0.03, f - 0.82, 1.94, z * 1.24, 'auto-stiklas'); F.d(0.02, 2.2, 0.02, f - 1.32, 0.72, z * 1.246, 'guma-juoda'); F.d(0.02, 1.2, 0.02, f - 0.34, 1.6, z * 1.24, 'guma-juoda'); F.d(0.2, 0.035, 0.04, f - 1.15, 1.72, z * 1.255, 'guma-juoda'); for (const y of [0.42, 0.72]) F.d(0.5, 0.05, 0.12, f - 0.62, y, z * 1.19, 'irenginys-tamsus');
    F.d(0.04, 0.2, 0.4, f - 0.105, 0.72, z * 0.98, 'auto-zibintas'); F.d(0.05, 0.04, 0.12, f - 0.3, 3.3, z * 0.85, 'auto-zibintas'); F.d(0.12, 0.62, 0.2, f - 0.3, 1.98, z * 1.42, 'guma-juoda'); F.d(0.05, 0.04, 0.24, f - 0.32, 2.6, z * 1.3, 'guma-juoda'); F.c(0.32, 1.25, f - 3.15, 0.75, z * 0.9, 'plienas-cinkuotas', 'x', 18); }
  F.d(6.2, 0.28, 0.9, f - 3.3, 0.72, 0, 'irenginys-tamsus');
  const x1 = f - 2.75, l = L - 2.77; F.d(l, 2.72, 2.55, x1 - l / 2, 1.26, 0, 'auto-balta'); F.d(l, 0.12, 2.5, x1 - l / 2, 1.14, 0, 'irenginys-tamsus'); F.d(l - 0.1, 0.05, 2.45, x1 - l / 2, 3.965, 0, 'auto-sidabro');
  for (const z of [-1, 1]) { F.d(l * 0.62, 0.62, 0.05, x1 - l * 0.62, 0.5, z * 1.22, 'auto-pilka'); F.d(l * 0.55, 0.9, 0.012, x1 - l * 0.5, 2.05, z * 1.279, sp); F.d(0.08, 0.7, 0.1, x1 - 2.6, 0.4, z * 0.9, 'irenginys-tamsus'); F.d(0.05, 0.16, 0.5, -f + 0.03, 0.95, z * 0.95, 'auto-galinis'); }
  F.d(0.02, 2.6, 0.03, -f - 0.005, 1.3, 0, 'guma-juoda'); for (const z of [-0.35, 0.35, -0.95, 0.95]) F.c(0.02, 2.5, -f - 0.02, 2.6, z, 'plienas-cinkuotas', 'y', 6);
  for (const x of [f - 1.45, f - 5.2, -f + 2.2, -f + 3.52, -f + 4.84]) for (const z of [-1, 1]) ratas(F, x, z * (x > f - 2 ? 1.05 : 0.93), 0.5, x > f - 2 ? 0.32 : 0.6);
  return F.g;
}
function sunkvezimis(el, M) {
  const F = new Forma(M), [L] = el.dydis, f = L / 2, w = 1.22;
  const m = el.medz || 'auto-balta'; F.l([[0, 0.95, 0.55, 2.5], [0.05, 0.985, 0.5, 2.65], [0.4, 1, 0.48, 2.95], [1.87, 1, 0.5, 3.0]].map(([x, k, a, b]) => sup(f - 0.1 - x, w * k, a, b, 9)), m); F.d(0.03, 0.82, 2.1, f - 0.095, 1.55, 0, 'auto-stiklas'); F.d(0.04, 0.62, 1.6, f - 0.09, 0.78, 0, 'irenginys-tamsus'); for (const y of [0.95, 1.12, 1.28]) F.d(0.03, 0.025, 1.45, f - 0.07, y, 0, 'plienas-cinkuotas'); F.d(0.06, 0.18, 2.25, f - 0.07, 0.46, 0, 'irenginys-tamsus'); F.d(0.02, 0.11, 0.5, f - 0.035, 0.5, 0, 'dazai-kelio');
  for (const z of [-1, 1]) { F.d(0.8, 0.7, 0.03, f - 0.78, 1.62, z * 1.21, 'auto-stiklas'); F.d(0.02, 1.75, 0.02, f - 1.26, 0.7, z * 1.217, 'guma-juoda'); F.d(0.18, 0.03, 0.04, f - 1.1, 1.45, z * 1.225, 'guma-juoda'); F.d(0.04, 0.18, 0.36, f - 0.085, 0.72, z * 0.95, 'auto-zibintas'); F.d(0.1, 0.5, 0.18, f - 0.26, 1.7, z * 1.38, 'guma-juoda'); F.d(0.04, 0.04, 0.2, f - 0.28, 2.2, z * 1.26, 'guma-juoda'); F.d(0.05, 0.15, 0.4, -f + 0.02, 0.8, z * 0.9, 'auto-galinis'); }
  F.d(L - 0.6, 0.26, 0.85, -0.1, 0.62, 0, 'irenginys-tamsus'); F.d(L - 2.25, 2.5, 2.5, -1.1, 1.08, 0, 'auto-sidabro'); F.d(L - 2.25, 0.1, 2.46, -1.1, 0.98, 0, 'irenginys-tamsus');
  for (const x of [f - 1.4, -f + 2.1]) for (const z of [-1, 1]) ratas(F, x, z * (x > 0 ? 1.02 : 0.92), 0.48, x > 0 ? 0.3 : 0.58);
  return F.g;
}
function krautuvas(el, M) {
  const F = new Forma(M), m = el.medz || 'dazai-geltoni';
  F.d(1.7, 0.55, 1.1, -0.45, 0.28, 0, m); F.d(0.6, 0.75, 1.05, -1.15, 0.4, 0, 'irenginys-tamsus'); F.d(0.55, 0.12, 0.5, -0.55, 0.92, 0, 'baldas-tamsus'); F.d(0.12, 0.5, 0.48, -0.85, 1.0, 0, 'baldas-tamsus', 0.12);
  for (const z of [-0.48, 0.48]) { F.t([0.35, 0.8, z], [0.02, 2.1, z], 0.035, 'irenginys-tamsus'); F.t([-1.2, 1.1, z], [-1.0, 2.1, z], 0.035, 'irenginys-tamsus'); F.d(0.12, 2.1, 0.1, 0.62, 0.1, z * 0.7, 'irenginys-tamsus'); F.d(1.1, 0.045, 0.12, 1.25, 0.08, z * 0.6, 'plienas-begis'); F.c(0.3, 0.2, 0.25, 0.3, z, 'guma-juoda', 'z', 16); F.c(0.22, 0.18, -1.15, 0.22, z * 0.95, 'guma-juoda', 'z', 14); }
  F.d(1.15, 0.05, 1.02, -0.48, 2.1, 0, 'irenginys-tamsus'); F.d(0.05, 0.5, 0.95, 0.7, 0.1, 0, 'irenginys-tamsus'); F.d(0.03, 0.3, 0.03, 0.05, 1.0, 0, 'irenginys-tamsus', -0.4);
  F.d(1.2, 0.14, 0.8, 1.27, 0.13, 0, 'medis-palete'); F.d(1.15, 0.75, 0.76, 1.27, 0.27, 0, 'kartonas');
  return F.g;
}
function traktorius(el, M) {
  const F = new Forma(M), m = el.medz || 'dazai-zali';
  F.l([[2.3, 0.3, 0.95, 1.55], [2.2, 0.42, 0.85, 1.7], [1.2, 0.46, 0.85, 1.85], [0.2, 0.5, 0.85, 1.95]].map(([x, k, a, b]) => sup(x, k, a, b, 5)), m); F.d(3.6, 0.4, 0.6, 0.2, 0.7, 0, 'irenginys-tamsus');
  F.l([[0.35, 0.72, 1.2, 2.75], [0.1, 0.8, 1.15, 2.95], [-1.3, 0.8, 1.2, 2.95], [-1.45, 0.76, 1.3, 2.8]].map(([x, k, a, b]) => sup(x, k, a, b, 8)), 'auto-stiklas'); F.d(1.95, 0.1, 1.7, -0.58, 2.95, 0, m);
  for (const z of [-1, 1]) { F.c(0.92, 0.55, -1.35, 0.92, z * 0.95, 'guma-juoda', 'z', 26); F.c(0.5, 0.57, -1.35, 0.92, z * 0.95, 'dazai-geltoni', 'z', 16); F.c(0.62, 0.45, 1.5, 0.62, z * 0.9, 'guma-juoda', 'z', 22); F.c(0.33, 0.47, 1.5, 0.62, z * 0.9, 'dazai-geltoni', 'z', 14); F.d(1.5, 0.06, 0.6, -1.3, 1.9, z * 0.95, m); }
  F.c(0.05, 1.1, 0.75, 2.35, 0.42, 'irenginys-tamsus'); return F.g;
}
/* ── Orlaiviai ── */
const sparnas = (F, st, m) => F.l(st.map(([x, y, z, c, t]) => { const p = [[0, 0], [0.04, 0.55], [0.18, 0.95], [0.38, 1], [0.7, 0.55], [1, 0.03], [0.7, -0.22], [0.38, -0.45], [0.16, -0.45], [0.04, -0.3]]; return p.map(([u, v]) => (st.vert ? [x - u * c, y, z + v * t * 0.6] : [x - u * c, y + v * t, z])); }), m);
function lektuvas(el, M, rusis) {
  const F = new Forma(M), [L, SP, H] = el.dydis, f = L / 2, b = SP / 2, bal = 'lektuvas-baltas', K = { a320: { r: 1.98, y: 3.75 }, atr72: { r: 1.38, y: 2.35 }, verslo: { r: 1.17, y: 2.1 }, c172: { r: 0.6, y: 1.35 } }[rusis], { r, y } = K;
  const ap = (x, rr, dy = 0, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x, y + dy + rr * Math.sin(a), rr * Math.cos(a)]; });
  if (rusis === 'c172') {
    F.l([[0, 0.2, -0.05], [0.12, 0.42, -0.03], [1.1, 0.5, 0.02], [1.7, 0.6, 0.1], [3.2, 0.6, 0.12], [4.6, 0.36, 0.08], [7.8, 0.1, 0.22]].map(([x, k, d]) => ap(f - 0.25 - x, k, d, 20)), bal);
    F.l([[1.55, 0.2, -0.05], [2.05, 0.55, 0.3], [3.3, 0.56, 0.3], [4.0, 0.3, 0.1]].map(([x, k, d]) => ap(f - 0.25 - x, k, d + 0.15, 20)), 'auto-stiklas');
    for (const z of [-1, 1]) { sparnas(F, [[f - 1.85, 2.12, 0, 1.63, 0.12], [f - 1.85, 2.16, z * b * 0.5, 1.63, 0.12], [f - 2.05, 2.24, z * b, 1.12, 0.08]], bal); F.t([f - 2.5, 0.95, z * 0.5], [f - 2.5, 2.1, z * b * 0.45], 0.035, bal); sparnas(F, [[-f + 1.25, 1.55, 0, 1.0, 0.06], [-f + 1.1, 1.55, z * 1.72, 0.65, 0.05]], bal); F.t([f - 3.1, 0.95, z * 0.4], [f - 3.0, 0.25, z * 1.25], 0.04, bal); F.c(0.2, 0.14, f - 3.0, 0.2, z * 1.28, 'guma-juoda', 'z', 14); }
    const st = [[-f + 1.7, 1.5, 0, 1.5, 0.12], [-f + 0.95, H, 0, 0.75, 0.08]]; st.vert = true; sparnas(F, st, bal); F.t([f - 0.6, 0.9, 0], [f - 0.6, 0.2, 0], 0.035, bal); F.c(0.17, 0.12, f - 0.6, 0.17, 0, 'guma-juoda', 'z', 12); F.c(0.12, 0.25, f - 0.12, y - 0.05, 0, 'lektuvas-melynas', 'x', 12, 0.02); F.d(0.03, 1.9, 0.13, f - 0.2, y - 1.0, 0, 'irenginys-tamsus'); F.d(4.2, 0.08, 1.215, -0.6, y + 0.02, 0, 'lektuvas-melynas'); return F.g;
  }
  const tel = rusis === 'a320' ? [[0, 0.05, -0.55], [0.25, 0.42, -0.5], [0.8, 0.82, -0.38], [1.8, 1.32, -0.22], [3.2, 1.75, -0.08], [5, 1.98, 0], [23.5, 1.98, 0], [27.5, 1.72, 0.22], [31.5, 1.15, 0.72], [35, 0.6, 1.15], [37.5, 0.18, 1.4]] : rusis === 'atr72' ? [[0, 0.05, -0.35], [0.25, 0.38, -0.32], [1, 0.8, -0.2], [2.4, 1.2, -0.05], [3.8, 1.38, 0], [17.5, 1.38, 0], [21.5, 0.98, 0.35], [25, 0.45, 0.8], [27, 0.12, 1.0]] : [[0, 0.04, -0.35], [0.3, 0.32, -0.32], [1.2, 0.68, -0.2], [2.6, 1.02, -0.05], [4.2, 1.17, 0], [13, 1.17, 0], [16, 0.88, 0.25], [18.5, 0.45, 0.5], [20.2, 0.12, 0.65]];
  F.l(tel.map(([x, k, d]) => ap(f - x, k, d)), bal);
  // kabinos ir salono langai
  const kx = { a320: 2.0, atr72: 1.5, verslo: 1.9 }[rusis]; for (const z of [-1, 1]) for (const [dx, dz, a] of [[0, 0.32, 0.5], [0.42, 0.78, 1.0]]) F.d(rusis === 'a320' ? 0.12 : 0.09, r * 0.24, r * 0.32, f - kx - dx, y + r * 0.34, z * r * dz * 0.86, 'auto-stiklas', 0.5, z * a);
  const nl = { a320: 42, atr72: 22, verslo: 7 }[rusis], l0 = { a320: 5.6, atr72: 5, verslo: 5 }[rusis], zl = { a320: 0.53, atr72: 0.62, verslo: 0.95 }[rusis]; for (let i = 0; i < nl; i++) for (const z of [-1, 1]) F.d(rusis === 'verslo' ? 0.42 : 0.24, rusis === 'verslo' ? 0.32 : 0.34, 0.06, f - l0 - i * zl, y + r * 0.18, z * Math.sqrt(r * r - (r * 0.28) ** 2) * 0.995, 'auto-stiklas');
  F.d(l0 + nl * zl, 0.12, 2 * r * 0.992, f - l0 - nl * zl / 2 + 0.5, y - r * 0.12, 0, 'lektuvas-melynas');
  if (rusis === 'a320') {
    F.l([[11.2, 0.4, -1.5], [13, 1.5, -1.05], [19, 1.6, -1.05], [21.5, 0.5, -1.4]].map(([x, k, d]) => ap(f - x, k, d + 0.1, 20)), 'lektuvas-pilkas');
    for (const z of [-1, 1]) {
      sparnas(F, [[f - 11.6, 2.75, 0, 7.4, 0.55], [f - 12.6, 2.9, z * 1.9, 6.4, 0.5], [f - 15.2, 3.35, z * 6.4, 3.85, 0.3], [f - 20.4, 4.15, z * (b - 0.6), 1.6, 0.13]], 'lektuvas-pilkas'); const wl = [[f - 20.4, 4.15, z * (b - 0.6), 1.6, 0.14], [f - 20.9, 4.6, z * (b - 0.2), 1.35, 0.12], [f - 21.9, 6.4, z * b, 0.6, 0.06]]; wl.vert = false; F.l(wl.map(([x, yy, zz, c, t]) => [[x, yy, zz - t], [x - c * 0.3, yy, zz + t], [x - c, yy, zz], [x - c * 0.3, yy, zz - t]]), 'lektuvas-melynas');
      const ex = f - 11.0, ez = z * 5.75, ey = 1.85; F.l([[0, 1.0], [0.18, 1.18], [1.3, 1.24], [2.8, 1.02], [3.5, 0.78]].map(([x, k]) => ap(ex - x, k, ey - y, 24).map((p) => [p[0], p[1], p[2] + ez])), bal, false); F.c(0.98, 0.1, ex - 0.35, ey, ez, 'irenginys-tamsus', 'x', 24); F.c(0.3, 0.6, ex - 0.12, ey, ez, 'lektuvas-pilkas', 'x', 14, 0.03); F.c(0.62, 0.9, ex - 3.7, ey, ez, 'irenginys-tamsus', 'x', 18, 0.74); F.d(3.2, 1.0, 0.3, ex - 2.6, ey + 0.8, ez, 'lektuvas-pilkas', -0.12);
      sparnas(F, [[-f + 5.9, y + 0.9, 0, 3.6, 0.28], [-f + 2.6, y + 1.45, z * 6.2, 1.4, 0.12]], 'lektuvas-pilkas'); F.t([f - 17.7, 2.6, z * 3.6], [f - 17.7, 0.6, z * 3.8], 0.16, 'lektuvas-pilkas'); for (const q of [-0.32, 0.32]) F.c(0.58, 0.4, f - 17.7, 0.58, z * 3.8 + q, 'guma-juoda', 'z', 20);
    }
    const st = [[-f + 7.6, y + 1.6, 0, 6.6, 0.6], [-f + 2.4, H, 0, 2.3, 0.25]]; st.vert = true; sparnas(F, st, 'lektuvas-melynas'); F.t([f - 5.1, 2.2, 0], [f - 5.0, 0.4, 0], 0.11, 'lektuvas-pilkas'); for (const q of [-0.22, 0.22]) F.c(0.38, 0.22, f - 5, 0.38, q, 'guma-juoda', 'z', 18);
  } else if (rusis === 'atr72') {
    for (const z of [-1, 1]) {
      sparnas(F, [[f - 11.4, y + r + 0.12, 0, 2.6, 0.24], [f - 11.4, y + r + 0.14, z * 4.4, 2.6, 0.22], [f - 11.8, y + r + 0.35, z * b, 1.4, 0.11]], bal); F.l([[0, 0.2], [0.2, 0.42], [1.6, 0.6], [4.6, 0.5], [5.8, 0.15]].map(([x, k]) => ap(f - 8.9 - x, k, r - 0.12, 18).map((p) => [p[0], p[1], p[2] + z * 4.05])), bal); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; F.t([f - 8.85, y + r - 0.12, z * 4.05], [f - 8.85, y + r - 0.12 + Math.sin(a) * 1.96, z * 4.05 + Math.cos(a) * 1.96], 0.07, 'irenginys-tamsus', 6); } F.c(0.2, 0.5, f - 8.65, y + r - 0.12, z * 4.05, 'lektuvas-melynas', 'x', 14, 0.03);
      F.d(3.4, 0.75, 0.75, f - 13, 0.75, z * 1.35, bal); F.t([f - 13, 1.0, z * 1.6], [f - 13, 0.45, z * 2.05], 0.1, 'lektuvas-pilkas'); for (const q of [-0.2, 0.2]) F.c(0.45, 0.25, f - 13, 0.45, z * 2.05 + q, 'guma-juoda', 'z', 18); sparnas(F, [[-f + 1.75, H - 0.25, 0, 1.9, 0.16], [-f + 1.3, H - 0.25, z * 3.65, 1.0, 0.09]], bal);
    }
    const st = [[-f + 6.4, y + 1.2, 0, 5.2, 0.45], [-f + 2.2, H - 0.2, 0, 2.2, 0.25]]; st.vert = true; sparnas(F, st, 'lektuvas-melynas'); F.t([f - 2.6, 1.3, 0], [f - 2.6, 0.3, 0], 0.08, 'lektuvas-pilkas'); F.c(0.3, 0.3, f - 2.6, 0.3, 0, 'guma-juoda', 'z', 16);
  } else {
    for (const z of [-1, 1]) {
      sparnas(F, [[f - 8.2, y - 0.75, 0, 4.2, 0.3], [f - 9, y - 0.7, z * 1.3, 3.4, 0.26], [f - 12.9, y - 0.2, z * (b - 0.3), 1.2, 0.09]], bal); F.l([[f - 12.9, y - 0.2, z * (b - 0.3), 1.2, 0.09], [f - 13.8, y + 1.0, z * b, 0.55, 0.05]].map(([x, yy, zz, c, t]) => [[x, yy, zz - t], [x - c * 0.3, yy, zz + t], [x - c, yy, zz], [x - c * 0.3, yy, zz - t]]), 'lektuvas-melynas');
      F.l([[0, 0.5], [0.15, 0.6], [1.6, 0.62], [3, 0.42]].map(([x, k]) => ap(f - 13.2 - x, k, 0.5, 20).map((p) => [p[0], p[1], p[2] + z * 1.85])), bal, false); F.c(0.5, 0.08, f - 13.5, y + 0.5, z * 1.85, 'irenginys-tamsus', 'x', 18); F.d(1.6, 0.16, 0.9, f - 14.6, y + 0.42, z * 1.2, bal); sparnas(F, [[-f + 2.3, H - 0.2, 0, 2.0, 0.15], [-f + 1.4, H - 0.2, z * 3.3, 0.9, 0.08]], bal); F.t([f - 11.4, 1.3, z * 1.4], [f - 11.4, 0.35, z * 1.5], 0.07, 'lektuvas-pilkas'); for (const q of [-0.14, 0.14]) F.c(0.33, 0.2, f - 11.4, 0.33, z * 1.5 + q, 'guma-juoda', 'z', 16);
    }
    const st = [[-f + 5.6, y + 0.8, 0, 3.8, 0.35], [-f + 2.4, H - 0.15, 0, 2.2, 0.2]]; st.vert = true; sparnas(F, st, 'lektuvas-melynas'); F.t([f - 3.2, 1.1, 0], [f - 3.2, 0.25, 0], 0.06, 'lektuvas-pilkas'); F.c(0.25, 0.22, f - 3.2, 0.25, 0, 'guma-juoda', 'z', 14);
  }
  return F.g;
}
let reg = null;
export function registruokMasinas(B) {
  registruokMedziagas(B); if (reg === B) return; reg = B; const R = B.registruokModeli, d = (k, fn) => R(k, (el, M) => fn({ ...el, dydis: el.dydis || MASINOS[k].d }, M));
  for (const [k, r] of [['automobilis', ''], ['automobilis-suv', 'suv'], ['automobilis-mazas', 'mazas'], ['automobilis-busas', 'busas']]) R(k + '-l', (el, M) => lengvas({ ...el, dydis: el.dydis || MASINOS[k].d }, M, r));
  d('automobilis', (e, M) => automobilis(e, M, '')); d('automobilis-suv', (e, M) => automobilis(e, M, 'suv')); d('automobilis-mazas', (e, M) => automobilis(e, M, 'mazas')); d('automobilis-busas', (e, M) => automobilis(e, M, 'busas'));
  d('vilkikas', vilkikas); d('sunkvezimis', sunkvezimis); d('krautuvas', krautuvas); d('traktorius', traktorius);
  for (const k of ['a320', 'atr72', 'verslo', 'c172']) d('lektuvas-' + k, (e, M) => lektuvas(e, M, k));
}
