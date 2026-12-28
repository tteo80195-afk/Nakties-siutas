// Laikinas bandymų vaizduoklis pagal SANDARA v1.1 – bus pašalintas, kai BRANDUOLIO vaizdas bus prijungtas.
import * as THREE from 'three';
import medziagos, { VAKARAS } from '../../../medziagos/vaizdas.js';
import fasadai from '../../../fasadai/vaizdas.js';

export { THREE };
export const B = { THREE, medz: {}, fas: {}, mod: {}, apl: {}, registruokMedziaga: (id, p) => { B.medz[id] = p; }, registruokFasada: (id, f) => { B.fas[id] = f; }, registruokModeli: (id, f) => { B.mod[id] = f; }, registruokAplinka: (id, a) => { B.apl[id] = a; } };
export const prijunk = (...f) => f.forEach((x) => x(B));
prijunk(medziagos, fasadai);
let vakaras = false; const kesas = {};
export function M(id) {
  if (kesas[id]) return kesas[id]; const p = B.medz[id]; if (!p) console.warn('nėra medžiagos', id);
  const { spalva = '#ccc', siurkstumas = 0.7, metalas = 0, skaidrumas, sviecia, ...kita } = p || {};
  const m = new THREE.MeshPhysicalMaterial({ color: spalva, roughness: siurkstumas, metalness: metalas, ...kita }); m.name = id;
  if (sviecia) { m.emissive = new THREE.Color(sviecia.spalva); m.emissiveIntensity = vakaras ? sviecia.stipris : 0; }
  return (kesas[id] = m);
}
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; document.body.style.margin = 0; document.body.appendChild(renderer.domElement);
renderer.setSize(innerWidth, innerHeight);
export const scena = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.3, 3000);
const saule = new THREE.DirectionalLight('#fff3e0', 3.2), dangusS = new THREE.HemisphereLight('#cfe2f5', '#8c8a80', 1.5); scena.add(saule, saule.target, dangusS);
saule.castShadow = true; saule.shadow.mapSize.set(2048, 2048); saule.shadow.bias = -0.0006; saule.shadow.normalBias = 0.05;
export function laikas(v, r = 80) {
  vakaras = v === 'vakaras'; VAKARAS.value = vakaras ? 1 : 0; for (const [id, m] of Object.entries(kesas)) if (B.medz[id]?.sviecia) m.emissiveIntensity = vakaras ? B.medz[id].sviecia.stipris : 0;
  saule.position.set(-0.55 * r * 2, (vakaras ? 0.25 : 0.95) * r * 2, 0.8 * r * 2); saule.intensity = vakaras ? 0.25 : 3.2; saule.color.set(vakaras ? '#ff9a5c' : '#fff3e0'); dangusS.intensity = vakaras ? 0.35 : 1.5; dangusS.color.set(vakaras ? '#6b7fb0' : '#cfe2f5');
  const c = saule.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 5; c.updateProjectionMatrix(); renderer.toneMappingExposure = vakaras ? 1.15 : 0.95;
}
// ── egzempliorių kaupiklis: (geometrija, medžiaga) → InstancedMesh
const DEZE = new THREE.BoxGeometry(1, 1, 1);
export class Kaupiklis {
  constructor() { this.m = new Map(); }
  dek(geom, medz, mat) { const k = geom.uuid + medz; if (!this.m.has(k)) this.m.set(k, { geom, medz, l: [] }); this.m.get(k).l.push(mat); }
  baik(tevas) { for (const { geom, medz, l } of this.m.values()) { const im = new THREE.InstancedMesh(geom, M(medz), l.length); l.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = !/^stiklas-(sk|ne|me|za|pi|br|ve)/.test(medz); im.receiveShadow = true; im.frustumCulled = false; tevas.add(im); } }
}
const mt = (p, r, d) => new THREE.Matrix4().compose(new THREE.Vector3(...p), r, new THREE.Vector3(...d)), Y = new THREE.Vector3(0, 1, 0), q0 = new THREE.Quaternion(), rad = Math.PI / 180;
export function fasadas(K, a, b, z, h, fas, info = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], ilgis = Math.hypot(dx, dy); if (ilgis < 0.02) return;
  const bazė = new THREE.Matrix4().makeRotationY(-Math.atan2(dy, dx)).setPosition(a[0], z, a[1]);
  for (const q of B.fas[fas.sistema].sukurk({ ilgis, h, i: info.i || 0, aukstas: { nr: info.nr || 1, h, paskirtis: 'biurai' }, pirmas: !!info.pirmas, paskutinis: !!info.paskutinis }, fas, M)) {
    const g = q.geom || DEZE, y = q.geom ? q.pos[1] : q.pos[1] + q.dydis[1] / 2;
    K.dek(g, q.medz, bazė.clone().multiply(mt([q.pos[0], y, q.pos[2]], new THREE.Quaternion().setFromAxisAngle(Y, -(q.kampas || 0) * rad), q.dydis)));
  }
}
const plotas = (k) => k.reduce((s, a, i) => { const b = k[(i + 1) % k.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** Kad išorė būtų dešinėje pagal krastas susitarimą (iš kairės į dešinę žiūrint iš lauko): plane y žemyn → ta pati kryptis kaip plotas < 0. */
export const isorinis = (k) => (plotas(k) > 0 ? [...k].reverse() : k);
const forma = (k, skyles = []) => { const s = new THREE.Shape(k.map((p) => new THREE.Vector2(p[0], -p[1]))); for (const h of skyles) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1])))); return s; };
const CIL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0), DEZ0 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const prof = (p) => { const r = /^(?:R|CHS|D)(\d+)/.exec(p); if (r) return { ap: true, a: r[1] / 1000, b: r[1] / 1000 }; const q = /(\d+)x(\d+)/.exec(p); if (q && !/SHS/.test(p)) return { a: q[1] / 1000, b: q[2] / 1000 }; const n = /(\d+)/.exec(p); return { a: n[1] / 1000, b: n[1] / 1000 }; };
export function elementas(K, el, tevas) {
  const kart = (el.kartoti || [[0, 0, 0]]).map((k) => mt([k[0], k[2], k[1]], new THREE.Quaternion().setFromAxisAngle(Y, -(k[3] || 0) * rad), [1, 1, 1]));
  const deda = (g, m) => { const [x, y, z] = el.pos || [0, 0, 0]; for (const k of kart) { const p = new THREE.Vector3(x + k.elements[12], z + k.elements[13], y + k.elements[14]); const r = k.clone().setPosition(0, 0, 0); K.dek(g, el.medz, new THREE.Matrix4().setPosition(p).multiply(r).multiply(m)); } };
  if (el.modelis && B.mod[el.modelis]) {
    const o = B.mod[el.modelis](el, M), [x, y, z] = el.pos || [0, 0, 0]; const obj = o.isBufferGeometry ? new THREE.Mesh(o, M(el.medz)) : o; obj.updateMatrixWorld(true);
    obj.traverse((c) => { if (!c.isMesh) return; for (const k of kart) { const r = k.clone().setPosition(0, 0, 0); const mm = new THREE.Matrix4().setPosition(x + k.elements[12], z + k.elements[13], y + k.elements[14]).multiply(r).multiply(new THREE.Matrix4().makeRotationY(-(el.kampas || 0) * rad)).multiply(c.matrixWorld); if (c.isInstancedMesh) { const t = new THREE.Matrix4(); for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, t); K.dek(c.geometry, c.material.name, mm.clone().multiply(t)); } } else K.dek(c.geometry, c.material.name, mm); } }); return;
  }
  if (el.kontura) { const g = new THREE.ExtrudeGeometry(forma(el.kontura, el.skyles), { depth: el.storis, bevelEnabled: false }).rotateX(-Math.PI / 2); for (const k of kart) K.dek(g, el.medz, new THREE.Matrix4().setPosition(k.elements[12], el.pos[2] + k.elements[13], k.elements[14])); return; }
  if (el.kelias) { const P = el.profilis ? prof(el.profilis) : { a: el.dydis[0], b: el.dydis[1] }; for (let i = 1; i < el.kelias.length; i++) { const a = new THREE.Vector3(el.kelias[i - 1][0], el.kelias[i - 1][2], el.kelias[i - 1][1]), b = new THREE.Vector3(el.kelias[i][0], el.kelias[i][2], el.kelias[i][1]), v = b.clone().sub(a), l = v.length(); if (l < 1e-4) continue; for (const k of kart) K.dek(P.ap ? CIL : DEZ0, el.medz, mt([a.x + k.elements[12], a.y + k.elements[13], a.z + k.elements[14]], new THREE.Quaternion().setFromUnitVectors(Y, v.normalize().clone()), [P.a, l, P.b])); } return; }
  deda(DEZ0, mt([0, 0, 0], new THREE.Quaternion().setFromAxisAngle(Y, -(el.kampas || 0) * rad), [el.dydis[0], el.dydis[2], el.dydis[1]]));
}
export function modelis(m, { praleisk } = {}) {
  const K = new Kaupiklis(), g = new THREE.Group();
  for (const el of m.elementai) if (!praleisk || !praleisk(el)) elementas(K, el, g);
  for (const f of m.fasadai) for (const a of m.aukstai) if (a.nr >= f.nuo && a.nr <= f.iki) { const k = isorinis(a.kontura); k.forEach((p, i) => { if (f.krastas === 'visi' || f.krastas.includes(i)) fasadas(K, p, k[(i + 1) % k.length], a.z, a.h, f, { i, nr: a.nr }); }); }
  K.baik(g); scena.add(g); return g;
}
export const ziurek = (p, t, fov = 40) => { kamera.fov = fov; kamera.position.set(...p); kamera.lookAt(...t); kamera.updateProjectionMatrix(); };
export const piesk = () => { renderer.info.reset(); renderer.render(scena, kamera); return { kvietimai: renderer.info.render.calls, trikampiai: renderer.info.render.triangles }; };
