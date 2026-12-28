// Pirmas 3D kadras iškart: kol tikroji medžiaga (raštai, stiklas) dar kompiliuojama, daiktas piešiamas paprasta tos pačios spalvos medžiaga.
// Tikrosios įjungiamos dalimis tarp kadrų, todėl puslapis nesustoja ir pastatą galima sukti nuo pat pradžių.
import * as THREE from 'three';
import { bendri } from './medziagos.js';
const DALIS = 60, KADRUI = 260; // ms: kiek ilgiausiai kompiliuojama be pertraukos ir kas kiek parodoma, kas jau paruošta

export class Pakopos {
  constructor(v) { this.v = v; this.gatavos = new Set(); this.paprastos = new Map(); this.laukia = new Map(); this.kompiliuojama = []; this.lygiagreciai = !!v.r.getContext().getExtension('KHR_parallel_shader_compile'); }
  // m.version netinka: dvipusėms skaidrioms medžiagoms three jį keičia kiekviename kadre
  raktas(o) { const m = o.material; return `${m.uuid}|${m.side}|${o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0}`; }
  paprasta(m) {
    let p = this.paprastos.get(m.uuid); const vak = bendri.uVakaras.value > 0.5, st = m.userData.stiklas;
    if (!p) { p = new THREE.MeshLambertMaterial({ transparent: m.transparent, opacity: st ? Math.max(0.35, m.opacity) : m.opacity, depthWrite: m.depthWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }); this.paprastos.set(m.uuid, p); }
    if (p.side !== m.side) { p.side = m.side; p.needsUpdate = true; } p.shadowSide = m.shadowSide; p.userData.vienpuse = m.userData.vienpuse;
    p.color.copy(m.color); if (m.emissiveIntensity > 0 && m.emissive.getHex()) p.emissive.copy(m.emissive).multiplyScalar(Math.min(1, m.emissiveIntensity)); else p.emissive.copy(m.color).multiplyScalar(vak ? 0.12 : 0.34);
    return p;
  }
  /** Prieš kadrą: neparuoštos medžiagos laikinai pakeičiamos paprastomis. Grąžina, ką atstatyti. */
  pries() {
    const k = []; this.laukia.clear();
    this.v.s.traverseVisible((o) => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; const r = this.raktas(o); if (this.gatavos.has(r)) return; if (!this.laukia.has(r)) this.laukia.set(r, o); k.push([o, o.material]); });
    for (const [o, m] of k) o.material = this.paprasta(m);
    return k;
  }
  po(k) { for (const [o, m] of k) o.material = m; if (k.length && !this.t) { this.nuoKadro = 0; this.t = setTimeout(() => this.zingsnis(), 30); } }
  zingsnis() {
    this.t = 0; const t0 = performance.now(), { r, s, kam } = this.v, sar = this.kompiliuojama; if (!this.v.kur.isConnected) return;
    const programa = (o) => r.properties.get(o.material).currentProgram; let nauju = 0;
    for (let i = sar.length - 1; i >= 0; i--) if (sar[i].p.isReady()) { this.gatavos.add(sar[i].r); sar.splice(i, 1); nauju++; }
    for (const [k, o] of this.laukia) {
      if (performance.now() - t0 > DALIS) break; if (this.gatavos.has(k) || sar.some((q) => q.r === k)) { this.laukia.delete(k); continue; }
      this.laukia.delete(k); r.compile(o, kam, s); const p = programa(o);
      if (this.lygiagreciai) sar.push({ r: k, p }); else { p?.getUniforms(); this.gatavos.add(k); nauju++; }
    }
    this.nuoKadro += performance.now() - t0; const baigta = !this.laukia.size && !sar.length; this.paruosta = (this.paruosta || 0) + nauju;
    if (baigta || (this.paruosta && this.nuoKadro > KADRUI)) { this.paruosta = 0; this.v.piesk(); } // kadras pats pratęs, jei dar liko
    if (!baigta) this.t = setTimeout(() => this.zingsnis(), sar.length ? 16 : 0);
  }
  /** Viską paruošia iš karto – paveikslėliui ar matavimui. */
  iskart() { this.v.s.traverseVisible((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) this.gatavos.add(this.raktas(o)); }); clearTimeout(this.t); this.t = 0; }
}
