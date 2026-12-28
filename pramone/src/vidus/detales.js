// Modelių klojyklė: dalys sulejamos pagal medžiagą, todėl vienas daiktas – 1–4 piešimo kvietimai.
// Vietinės ašys: x – ilgis, y – aukštyn, z – priekis (+z). Apačia y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export class Klojykla {
  constructor(M) { this.M = M; this.g = new Map(); }
  geom(medz, geo, x = 0, y = 0, z = 0, r) {
    let g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (r) { g.rotateX(r[0] || 0); g.rotateY(r[1] || 0); g.rotateZ(r[2] || 0); } g.translate(x, y, z);
    if (!this.g.has(medz)) this.g.set(medz, []); this.g.get(medz).push(g); return this;
  }
  // Dėžė: x, z – centras, y – apačia. r – nuožulos spindulys (minkštiems baldams)
  d(medz, w, h, d, x = 0, y = 0, z = 0, r = 0) {
    if (!(w > 0.001 && h > 0.001 && d > 0.001)) return this;
    if (!r) return this.geom(medz, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z);
    r = Math.min(r, w / 2.2, d / 2.2, h / 2.2); const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r;
    s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - r * 0.8, bevelEnabled: true, bevelThickness: r * 0.4, bevelSize: r * 0.4, bevelOffset: -r * 0.4, bevelSegments: 2, curveSegments: 3 });
    return this.geom(medz, g.rotateX(-Math.PI / 2), x, y + r * 0.4, z);
  }
  c(medz, r1, r2, h, x = 0, y = 0, z = 0, n = 16, r) { const g = new THREE.CylinderGeometry(r1, r2, h, n); if (r) { g.rotateX(r[0] || 0); g.rotateZ(r[2] || 0); } return this.geom(medz, g, x, r ? y : y + h / 2, z); }
  s(medz, r, x, y, z, sy = 1, n = 12) { return this.geom(medz, new THREE.SphereGeometry(r, n, Math.max(6, n / 2)).scale(1, sy, 1), x, y, z); }
  pagal(medz, taskai, r, n = 8) { return this.geom(medz, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(taskai.map((t) => new THREE.Vector3(...t)), false, 'centripetal'), Math.max(4, taskai.length * 5), r, n)); }
  kojos(medz, w, d, h, t = 0.04, ii = 0.05) { for (const a of [-1, 1]) for (const b of [-1, 1]) this.d(medz, t, h, t, a * (w / 2 - ii), 0, b * (d / 2 - ii)); return this; }
  baik() {
    const G = new THREE.Group();
    for (const [m, l] of this.g) { const g = l.length > 1 ? mergeGeometries(l.map((q) => { if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; })) : l[0]; G.add(new THREE.Mesh(g, this.M(m))); }
    return G;
  }
}
// Registravimas trumpai: modelis('v-stalas', (k, w, d, h, el) => k.d(…))
export const registras = (B) => (pav, fn) => B.registruokModeli(pav, (el, M) => { const k = new Klojykla(M), [w, d, h] = el.dydis; fn(k, w, d, h, el, el.meta?.vaizdui || {}); return k.baik(); });
export { THREE };
