// Kaupia (geometrija, medžiaga, matrica) ir pabaigoje paverčia kuo mažesniu piešimo kvietimų skaičiumi:
// kartojami – InstancedMesh, pavieniai – sulieti į vieną geometriją pagal sluoksnį ir medžiagą.
import * as THREE from 'three';

const RIBA = 4, MAZAI = 1800; // nuo 4 kopijų – InstancedMesh, bet smulkmena iki 1800 trikampių pigiau sulieti (mažiau piešimo kvietimų)
const v = new THREE.Vector3(), nm = new THREE.Matrix3();

export class Surinktuvas {
  constructor() { this.k = new Map(); this.g = new Map(); }
  atm(r, fn) { let g = this.g.get(r); if (!g) this.g.set(r, (g = fn())); return g; } // šio statinio geometrijos
  atmF(r, fn) { let g = (this.f ||= new Map()).get(r); if (!g) this.f.set(r, (g = fn())); return g; }
  // geom – THREE.BufferGeometry (bendra), raktas – jos vardas, el – elementas parinkimui pele
  dek(sluoksnis, raktas, geom, medz, matrica, el = null) {
    const r = `${sluoksnis}|${medz.uuid}|${raktas}`;
    let b = this.k.get(r);
    if (!b) this.k.set(r, (b = { sluoksnis, medz, geom, m: [], e: [] }));
    b.m.push(matrica); b.e.push(el);
  }
  baik() {
    const g = new THREE.Group(), lieti = new Map(), stat = { instancu: 0, tinkleliu: 0, trikampiu: 0 };
    const pridek = (mesh, s, medz) => {
      mesh.userData.sluoksnis = s;
      const st = medz.userData.stiklas;
      mesh.castShadow = !st && s !== 'zonos'; mesh.receiveShadow = !st; mesh.renderOrder = st ? 2 : 0;
      mesh.matrixAutoUpdate = false; g.add(mesh); stat.tinkleliu++;
    };
    for (const b of this.k.values()) {
      const nT = (b.geom.index ? b.geom.index.count : b.geom.attributes.position.count) / 3;
      stat.trikampiu += nT * b.m.length; stat.instancu += b.m.length;
      if (nT * b.m.length < (b.m.length < RIBA ? 60000 : MAZAI)) {
        const r = `${b.sluoksnis}|${b.medz.uuid}`;
        if (!lieti.has(r)) lieti.set(r, { sluoksnis: b.sluoksnis, medz: b.medz, d: [] });
        lieti.get(r).d.push(b); continue;
      }
      const im = new THREE.InstancedMesh(b.geom, b.medz, b.m.length);
      const arr = im.instanceMatrix.array;
      for (let i = 0; i < b.m.length; i++) arr.set(b.m[i].elements, i * 16);
      im.computeBoundingSphere(); im.userData.elementai = b.e; im.userData.dydis = didziausias(b);
      pridek(im, b.sluoksnis, b.medz);
    }
    for (const l of lieti.values()) {
      const s = suliek(l.d), mesh = new THREE.Mesh(s.geom, l.medz);
      mesh.userData.ruozai = s.ruozai; mesh.userData.savaGeom = true; pridek(mesh, l.sluoksnis, l.medz);
    }
    g.userData.stat = stat; g.userData.geom = [...this.g.values()];
    return g;
  }
}
// didžiausias kopijos matmuo m – pagal jį toli praleidžiama smulkmena
function didziausias(b) {
  if (!b.geom.boundingSphere) b.geom.computeBoundingSphere(); let k = 0;
  for (let i = 0; i < b.m.length; i++) k = Math.max(k, b.m[i].getMaxScaleOnAxis());
  return 2 * b.geom.boundingSphere.radius * k;
}
function suliek(d) {
  let nv = 0, ni = 0;
  for (const b of d) { const c = b.geom.attributes.position.count; nv += c * b.m.length; ni += (b.geom.index ? b.geom.index.count : c) * b.m.length; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), ruozai = [];
  let vo = 0, io = 0;
  for (const b of d) {
    const p = b.geom.attributes.position, n = b.geom.attributes.normal, u = b.geom.attributes.uv, ix = b.geom.index;
    for (let q = 0; q < b.m.length; q++) {
      const m = b.m[q]; nm.getNormalMatrix(m);
      const neig = m.determinant() < 0, i0 = io;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (vo + i) * 3);
        if (n) v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (vo + i) * 3);
        if (u) { U[(vo + i) * 2] = u.getX(i); U[(vo + i) * 2 + 1] = u.getY(i); }
      }
      const c = ix ? ix.count : p.count;
      for (let i = 0; i < c; i++) I[io + i] = vo + (ix ? ix.getX(i) : i);
      if (neig) for (let i = 0; i < c; i += 3) { const t = I[io + i]; I[io + i] = I[io + i + 1]; I[io + i + 1] = t; }
      vo += p.count; io += c;
      ruozai.push([i0 / 3, io / 3, b.e[q]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  return { geom: g, ruozai };
}
export function ismesk(g) {
  g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.savaGeom) o.geometry.dispose(); });
  for (const x of g.userData.geom || []) x.dispose();
  g.removeFromParent();
}
/** Iš visų kopijų palieka tik tas, kurios yra aukščių juostoje [z0, z1]; be juostos – grąžina visas. */
export function rodykJuosta(o, z0, z1) {
  const u = o.userData, r = z0 == null ? null : `${z0}|${z1}`; if (!o.isInstancedMesh || !u.elementai || (u.juosta ?? null) === r) return; u.juosta = r;
  u.visos ||= { m: o.instanceMatrix.array.slice(), e: u.elementai }; const { m, e } = u.visos, ar = o.instanceMatrix.array;
  if (!r) { ar.set(m); u.elementai = e; o.count = e.length; } else { u.elementai = []; for (let i = 0; i < e.length; i++) { const y = m[i * 16 + 13]; if (y < z0 || y > z1) continue; ar.set(m.subarray(i * 16, i * 16 + 16), u.elementai.length * 16); u.elementai.push(e[i]); } o.count = u.elementai.length; }
  o.instanceMatrix.needsUpdate = true;
}
export function elementasPagalPataikyma(h) {
  const u = h.object.userData;
  if (h.instanceId != null && u.elementai) return u.elementai[h.instanceId];
  if (u.ruozai) return u.ruozai.find((r) => h.faceIndex >= r[0] && h.faceIndex < r[1])?.[2] || null;
  return null;
}
