// Elementų geometrija. Planas (x, y), aukštis z → three (x, z, y).
import * as THREE from 'three';
import { profilis } from '../branduolys/profiliai.js';
import { modelisPagal } from './registrai.js';

const G = new Map(); // bendros geometrijos, nešalinamos
const bendra = (k, fn) => { if (!G.has(k)) G.set(k, fn()); return G.get(k); };
export const DEZE = bendra('deze', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
const TAU = Math.PI * 2, rad = Math.PI / 180;

export function forma(kontura, skyles) {
  const s = new THREE.Shape(kontura.map((p) => new THREE.Vector2(p[0], p[1])));
  for (const h of skyles || []) if (h.length > 2) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
  return s;
}
export function plokstesGeom(kontura, storis, skyles) { // apačia y = 0
  return new THREE.ExtrudeGeometry(forma(kontura, skyles), { depth: storis, bevelEnabled: false, curveSegments: 1 }).rotateX(Math.PI / 2).translate(0, storis, 0);
}

// Vienetinio ilgio strypas palei +y; h – palei x, b – palei z
function profilioGeom(pav) {
  const p = profilis(pav) || { forma: 'staciakampis', h: 0.2, b: 0.2 };
  if (p.forma === 'staciakampis' || p.forma === 'dezute') return { geom: DEZE, sx: p.h, sz: p.b, raktas: 'deze' };
  if (p.forma === 'apvalus' || p.forma === 'vamzdis') { const n = p.h > 0.12 ? 24 : 8; return { geom: bendra(`cil${n}`, () => new THREE.CylinderGeometry(0.5, 0.5, 1, n).translate(0, 0.5, 0)), sx: p.h, sz: p.b, raktas: `cil${n}` }; }
  return { sx: 1, sz: 1, raktas: `prof-${pav}`, geom: bendra(`prof-${pav}`, () => {
    const h = p.h / 2, b = p.b / 2, w = p.tw / 2, f = p.tf;
    const k = p.forma === 'I' ? [[-h, -b], [-h + f, -b], [-h + f, -w], [h - f, -w], [h - f, -b], [h, -b], [h, b], [h - f, b], [h - f, w], [-h + f, w], [-h + f, b], [-h, b]]
      : p.forma === 'U' ? [[-h, -b], [h, -b], [h, b], [h - f, b], [h - f, -b + p.tw], [-h + f, -b + p.tw], [-h + f, b], [-h, b]]
        : [[-h, -b], [h, -b], [h, -b + p.tw], [-h + p.tw, -b + p.tw], [-h + p.tw, b], [-h, b]];
    return plokstesGeom(k, 1);
  }) };
}

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
function strypoMatrica(a, b, sx, sz, kampas) {
  Y.set(b[0] - a[0], b[2] - a[2], b[1] - a[1]);
  const L = Y.length() || 1e-6; Y.divideScalar(L);
  if (Math.abs(Y.y) > 0.999) X.set(Math.cos(kampas * rad), 0, Math.sin(kampas * rad)); // kolona: h pagal plano x, pasukta kampu
  else X.set(0, 1, 0).addScaledVector(Y, -Y.y).normalize(); // sija: h – statmenai aukštyn
  Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z);
  return new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(sx), Y.clone().multiplyScalar(L), Z.clone().multiplyScalar(sz)).setPosition(a[0], a[2], a[1]);
}

// Juosta, kurios viršus eina keliu (rampa); sandūros – pusiaukampinės
export function juostosGeom(kelias, plotis, storis) {
  const n = kelias.length, P = [], I = [];
  for (let i = 0; i < n; i++) {
    const p = kelias[i], a = kelias[Math.max(0, i - 1)], b = kelias[Math.min(n - 1, i + 1)];
    let u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - p[0], b[1] - p[1]];
    const lu = Math.hypot(...u), lw = Math.hypot(...w);
    u = lu ? [u[0] / lu, u[1] / lu] : null; w = lw ? [w[0] / lw, w[1] / lw] : null;
    u ||= w || [1, 0]; w ||= u;
    let nx = -(u[1] + w[1]), ny = u[0] + w[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const c = Math.max(0.35, nx * -u[1] + ny * u[0]), o = plotis / 2 / c;
    P.push([p[0] + nx * o, p[2], p[1] + ny * o], [p[0] - nx * o, p[2], p[1] - ny * o], [p[0] + nx * o, p[2] - storis, p[1] + ny * o], [p[0] - nx * o, p[2] - storis, p[1] - ny * o]);
  }
  const q = (a, b, c, d) => I.push(a, b, c, a, c, d);
  for (let i = 0; i + 1 < n; i++) { const a = i * 4, b = a + 4; q(a, b, b + 1, a + 1); q(a + 2, a + 3, b + 3, b + 2); q(a, a + 2, b + 2, b); q(a + 1, b + 1, b + 3, a + 3); }
  q(0, 1, 3, 2); { const e = (n - 1) * 4; q(e, e + 2, e + 3, e + 1); }
  return isTrikampiu(P, I);
}
// Bet kaip pakreipta plokštuma [[x,y,z]…] su storiu (stogo šlaitas, lenktas skydas)
export function plokstumosGeom(tsk, storis) {
  const t = tsk.map((p) => new THREE.Vector3(p[0], p[2], p[1])), n = new THREE.Vector3();
  for (let i = 0; i < t.length; i++) { const a = t[i], b = t[(i + 1) % t.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); }
  n.normalize(); if (n.y < -1e-6) { n.negate(); t.reverse(); }
  const u = new THREE.Vector3().subVectors(t[1], t[0]).normalize(), w = new THREE.Vector3().crossVectors(n, u);
  const tr = THREE.ShapeUtils.triangulateShape(t.map((p) => new THREE.Vector2(p.dot(u), p.dot(w))), []);
  const N = t.length, P = [], I = [], g = n.clone().multiplyScalar(-storis);
  for (const p of t) P.push(p.toArray()); for (const p of t) P.push(p.clone().add(g).toArray());
  for (const [a, b, c] of tr) { I.push(a, b, c); I.push(N + a, N + c, N + b); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(i, N + i, N + j, i, N + j, j); }
  return isTrikampiu(P, I);
}
function isTrikampiu(P, I) { // plokščios normalės
  const A = new Float32Array(I.length * 3); I.forEach((i, j) => A.set(P[i], j * 3));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(I.length * 2), 2));
  return g;
}

// Registruoto modelio dalys: [{geom, medz}] – pagal medžiagą sulieta
const modeliuAtm = new Map();
export function modelioDalys(raktas, objektas, M, medzNum) {
  if (modeliuAtm.has(raktas)) return modeliuAtm.get(raktas);
  let o = objektas(), r = [];
  if (o) {
    if (o.isBufferGeometry) o = new THREE.Mesh(o, M(medzNum || 'gipsas'));
    o.updateMatrixWorld(true);
    const pag = new Map();
    o.traverse((x) => {
      if (!x.isMesh || !x.visible) return;
      const mats = Array.isArray(x.material) ? x.material : [x.material], g0 = x.geometry;
      const grupes = mats.length > 1 && g0.groups.length ? g0.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
      for (const gr of grupes) {
        let g = (g0.index ? g0.toNonIndexed() : g0.clone());
        if (gr.count !== Infinity) { const h = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) if (g.attributes[k]) { const at = g.attributes[k]; h.setAttribute(k, new THREE.BufferAttribute(at.array.slice(gr.start * at.itemSize, (gr.start + gr.count) * at.itemSize), at.itemSize)); } g = h; }
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        const kopijos = x.isInstancedMesh ? Array.from({ length: x.count }, (_, i) => { const m = new THREE.Matrix4(); x.getMatrixAt(i, m); return m.premultiply(x.matrixWorld); }) : [x.matrixWorld];
        const md = mats[gr.materialIndex || 0]; if (!pag.has(md)) pag.set(md, []);
        for (const m of kopijos) pag.get(md).push(g.clone().applyMatrix4(m));
      }
    });
    for (const [medz, gg] of pag) r.push({ medz, geom: gg.length === 1 ? gg[0] : jungk(gg) });
  }
  modeliuAtm.set(raktas, r);
  return r;
}
function jungk(gg) {
  const g = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const A = new Float32Array(gg.reduce((s, x) => s + x.attributes[k].array.length, 0)); let o = 0;
    for (const x of gg) { A.set(x.attributes[k].array, o); o += x.attributes[k].array.length; }
    g.setAttribute(k, new THREE.BufferAttribute(A, n));
  }
  return g;
}

const S = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), OY = new THREE.Vector3(0, 1, 0);
export const matrica = (x, y, z, kampas, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V.set(x, z, y), Q.setFromAxisAngle(OY, -kampas * rad), S.set(sx, sz, sy));
const ap = (v) => Math.round(v * 1000);

export function dekElementa(S_, el, M, { medz: perras, sluoksnis: ps } = {}) {
  const sl = ps || el.sluoksnis || 'konstrukcija', kart = el.kartoti || [[0, 0, 0, 0]], fn = el.modelis && modelisPagal(el.modelis);
  if (fn && el.pos) {
    const r = `m|${el.modelis}|${(el.dydis || []).map(ap)}|${el.medz}|${el.meta?.vaizdui ? JSON.stringify(el.meta.vaizdui) : ''}`;
    let dalys;
    try { dalys = modelioDalys(r, () => fn(el, M), M, el.medz); } catch (e) { console.warn(`Modelis „${el.modelis}“: ${e.message}`); modeliuAtm.set(r, null); }
    if (dalys && dalys.length) {
      for (const [dx = 0, dy = 0, dz = 0, dk = 0] of kart) {
        const m = matrica(el.pos[0] + dx, el.pos[1] + dy, el.pos[2] + dz, (el.kampas || 0) + dk);
        dalys.forEach((d, i) => S_.dek(sl, `${r}#${i}`, d.geom, perras || d.medz, m, el));
      }
      return;
    }
  }
  const md = perras || M(el.medz || 'gipsas');
  if (el.kelias) {
    if (el.profilis) {
      const p = profilioGeom(el.profilis);
      for (let i = 0; i + 1 < el.kelias.length; i++) {
        const m0 = strypoMatrica(el.kelias[i], el.kelias[i + 1], p.sx, p.sz, el.kampas || 0);
        for (const [dx = 0, dy = 0, dz = 0] of kart) { const m = m0.clone(); m.elements[12] += dx; m.elements[13] += dz; m.elements[14] += dy; S_.dek(sl, p.raktas, p.geom, md, m, el); }
      }
    } else {
      const o = el.kelias[0], k = el.kelias.map((p) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]), r = `j|${k.map((p) => p.map(ap))}|${el.dydis.map(ap)}`;
      const g = S_.atm(r, () => juostosGeom(k, el.dydis[0], el.dydis[1]));
      for (const [dx = 0, dy = 0, dz = 0, dk = 0] of kart) S_.dek(sl, r, g, md, matrica(o[0] + dx, o[1] + dy, o[2] + dz, dk), el);
    }
    return;
  }
  if (el.plokstuma) {
    const o = el.plokstuma[0], k = el.plokstuma.map((p) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]), st = el.storis || 0.1, r = `n|${k.map((p) => p.map(ap))}|${ap(st)}`;
    const g = S_.atm(r, () => plokstumosGeom(k, st));
    for (const [dx = 0, dy = 0, dz = 0] of kart) S_.dek(sl, r, g, md, matrica(o[0] + dx, o[1] + dy, o[2] + dz, 0), el);
    return;
  }
  if (el.kontura) {
    const o = el.kampas || kart.some((q) => q[3]) ? el.pos : el.kontura[0], z = el.pos?.[2] ?? 0, k = el.kontura.map((p) => [p[0] - o[0], p[1] - o[1]]), h = (el.skyles || []).map((s) => s.map((p) => [p[0] - o[0], p[1] - o[1]]));
    const r = `k|${k.map((p) => p.map(ap))}|${h.map((s) => s.map((p) => p.map(ap)).join(';')).join('/')}|${ap(el.storis)}`;
    const g = S_.atm(r, () => plokstesGeom(k, el.storis, h));
    for (const [dx = 0, dy = 0, dz = 0, dk = 0] of kart) S_.dek(sl, r, g, md, matrica(o[0] + dx, o[1] + dy, z + dz, (el.kampas || 0) + dk), el);
    return;
  }
  if (!el.pos || !el.dydis) return;
  const [w, d, h] = el.dydis;
  for (const [dx = 0, dy = 0, dz = 0, dk = 0] of kart) S_.dek(sl, 'deze', DEZE, md, matrica(el.pos[0] + dx, el.pos[1] + dy, el.pos[2] + dz, (el.kampas || 0) + dk, w, d, h), el);
}
export { TAU };
