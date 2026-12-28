// Numatytieji fasadai ir mastelio ženklai: veikia, kol sritys neužregistruoja savų tuo pačiu raktu.
import * as THREE from 'three';
import { registruokFasada, registruokModeli, fasadasPagal, modelisPagal } from './registrai.js';

const F = (k, a) => { if (!fasadasPagal(k)) registruokFasada(k, a); };
const O = (k, a) => { if (!modelisPagal(k)) registruokModeli(k, a); };

export function prijunkNumatytus() {
  F('stiklo-siena', { pav: 'Stiklo siena', sukurk(kr, fas) {
    const mod = fas.modulis?.[0] || 1.5, n = Math.max(1, Math.round(kr.ilgis / mod)), w = kr.ilgis / n, sp = Math.min(0.75, kr.h * 0.22), d = [];
    d.push({ dydis: [kr.ilgis, kr.h - sp, 0.03], pos: [kr.ilgis / 2, 0, 0.06], medz: fas.medz || 'stiklas-pilkas' });
    d.push({ dydis: [kr.ilgis, sp, 0.05], pos: [kr.ilgis / 2, kr.h - sp, 0.06], medz: fas.param?.juosta || 'plienas-tamsus' });
    for (let i = 0; i <= n; i++) d.push({ dydis: [0.06, kr.h, 0.16], pos: [Math.min(kr.ilgis - 0.03, Math.max(0.03, i * w)), 0, 0.1], medz: fas.param?.remas || 'aliuminis' });
    d.push({ dydis: [kr.ilgis, 0.06, 0.12], pos: [kr.ilgis / 2, kr.h - sp - 0.03, 0.1], medz: fas.param?.remas || 'aliuminis' });
    return d;
  } });
  F('siena-langai', { pav: 'Siena su langais', sukurk(kr, fas) {
    const mod = fas.modulis?.[0] || 3, n = Math.max(1, Math.floor(kr.ilgis / mod)), w = kr.ilgis / n, lw = Math.min(w * 0.55, 1.8), y0 = 0.9, lh = Math.min(1.6, kr.h - 1.4), md = fas.medz || 'gipsas-baltas', t = 0.3, d = [];
    d.push({ dydis: [kr.ilgis, y0, t], pos: [kr.ilgis / 2, 0, 0.02], medz: md }, { dydis: [kr.ilgis, kr.h - y0 - lh, t], pos: [kr.ilgis / 2, y0 + lh, 0.02], medz: md });
    for (let i = 0; i <= n; i++) { const a = i === 0 ? 0 : i * w - (w - lw) / 2, b = i === n ? kr.ilgis : i * w + (w - lw) / 2; d.push({ dydis: [b - a, lh, t], pos: [(a + b) / 2, y0, 0.02], medz: md }); }
    for (let i = 0; i < n; i++) { const c = (i + 0.5) * w; d.push({ dydis: [lw, lh, 0.03], pos: [c, y0, 0], medz: 'stiklas-pilkas' }, { dydis: [0.05, lh, 0.07], pos: [c, y0, 0.01], medz: 'aliuminis' }, { dydis: [lw, 0.05, 0.22], pos: [c, y0, 0.1], medz: 'aliuminis' }); }
    return d;
  } });
  F('plokste', { pav: 'Plokštės', sukurk(kr, fas) {
    const mod = fas.modulis?.[0] || 1, n = Math.max(1, Math.round(kr.ilgis / mod)), w = kr.ilgis / n, d = [];
    for (let i = 0; i < n; i++) d.push({ dydis: [w - 0.015, kr.h, 0.12], pos: [(i + 0.5) * w, 0, 0.06], medz: fas.medz || 'plienas' });
    return d;
  } });

  O('zmogus', (el, M) => {
    const g = new THREE.Group(), h = el.dydis?.[2] || 1.75, s = h / 1.75, dalis = (geo, x, y, z, m) => { const q = new THREE.Mesh(geo, M(m)); q.position.set(x * s, y * s, z * s); q.scale.setScalar(s); g.add(q); };
    dalis(new THREE.CapsuleGeometry(0.075, 0.68, 3, 8), -0.09, 0.42, 0.04, 'juoda'); dalis(new THREE.CapsuleGeometry(0.075, 0.68, 3, 8), 0.09, 0.42, -0.04, 'juoda');
    dalis(new THREE.CapsuleGeometry(0.17, 0.36, 4, 10), 0, 1.15, 0, el.medz || 'audinys'); dalis(new THREE.CapsuleGeometry(0.05, 0.5, 3, 6), -0.23, 1.1, 0, el.medz || 'audinys'); dalis(new THREE.CapsuleGeometry(0.05, 0.5, 3, 6), 0.23, 1.1, 0, el.medz || 'audinys');
    dalis(new THREE.SphereGeometry(0.115, 12, 10), 0, 1.62, 0, 'medis');
    return g;
  });
  O('medis', (el, M) => {
    const g = new THREE.Group(), [w = 5, , h = 8] = el.dydis || [5, 5, 8], k = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, h * 0.45, 7), M('medis-kamienas'));
    k.position.y = h * 0.225; g.add(k);
    for (const [x, y, z, r] of [[0, 0.62, 0, 0.42], [0.2, 0.55, 0.1, 0.3], [-0.2, 0.58, -0.08, 0.31], [0.02, 0.83, -0.02, 0.27], [-0.05, 0.52, 0.22, 0.28], [0.08, 0.6, -0.22, 0.28]]) {
      const geo = new THREE.IcosahedronGeometry(r * w, 3), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const q = 1 + 0.09 * Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7) + 0.07 * Math.sin(p.getZ(i) * 6.3 + p.getX(i) * 2.9); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * 0.85, p.getZ(i) * q); }
      const nn = geo.attributes.normal, w3 = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { w3.fromBufferAttribute(p, i).normalize(); nn.setXYZ(i, w3.x, w3.y, w3.z); } const s = new THREE.Mesh(geo, M('lapija')); s.position.set(x * w, y * h, z * w); g.add(s);
    }
    return g;
  });
  O('automobilis', (el, M) => {
    const g = new THREE.Group(), prof = (tsk, d, m, z0) => { const s = new THREE.Shape(tsk.map((p) => new THREE.Vector2(...p))), q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, steps: 1 }), M(m)); q.position.z = z0; g.add(q); };
    prof([[-2.15, 0.3], [2.15, 0.3], [2.2, 0.62], [2.0, 0.78], [0.95, 0.9], [-1.7, 0.92], [-2.18, 0.82]], 1.66, el.medz || 'balta', -0.83);
    prof([[-1.75, 0.9], [1.0, 0.9], [0.25, 1.38], [-1.15, 1.42]], 1.42, 'juoda', -0.71);
    prof([[-1.15, 1.36], [0.25, 1.33], [0.2, 1.42], [-1.1, 1.46]], 1.36, el.medz || 'balta', -0.68);
    for (const x of [-1.35, 1.38]) for (const z of [-0.8, 0.8]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 18).rotateX(Math.PI / 2), M('guma')); r.position.set(x, 0.33, z); g.add(r); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 10).rotateX(Math.PI / 2), M('aliuminis')); d.position.copy(r.position); g.add(d); }
    return g;
  });
}
