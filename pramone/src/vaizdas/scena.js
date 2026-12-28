// 3D scena: piešiama tik kai reikia, režimai be modelio perstatymo (kirpimo plokštumos).
import { Pakopos } from './pakopos.js';
import * as THREE from 'three';
import { pedsakas } from '../aplinka/isdestymas.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { M, vakaras, bendri } from './medziagos.js';
import { statyk } from './statinys.js';
import { modelioDezute } from '../branduolys/modelis.js';
import { ismesk, elementasPagalPataikyma, rodykJuosta } from './surinktuvas.js';
import { aplinkaPagal } from './registrai.js';
import { sukurkSklypa } from './sklypas.js';
import { aukstoRaktas } from '../branduolys/modelis.js';
import { viduje, centras, plotas, sukimas } from '../branduolys/geom.js';
import { didziausiaPatalpa, ziurosTaskas } from '../branduolys/patalpos.js';

export const REZIMAI = [
  { id: 'is-lauko', pav: 'Iš lauko' }, { id: 'is-virsaus', pav: 'Iš viršaus' }, { id: 'pjuvis', pav: 'Pjūvis' },
  { id: 'aukstas', pav: 'Aukštas' }, { id: 'vidus', pav: 'Viduje' }, { id: 'konstrukcija', pav: 'Konstrukcija' },
];
const DANGUS = {
  diena: { virsus: '#6fa3d2', vid: '#bcd5e6', horiz: '#f1f3ef', zeme: '#c9c6b8', saule: '#fff0d8', sStipris: 3.4, sKrypt: [-0.62, 0.68, 0.5], eksp: 1.0, aplink: 0.95, migla: '#e4ebeb', miglaT: [0.843, 0.901, 0.901] },
  vakaras: { virsus: '#22365a', vid: '#6a7ca3', horiz: '#e3b79c', zeme: '#4a4d57', saule: '#ffc49a', sStipris: 0.7, sKrypt: [-0.85, 0.26, 0.45], eksp: 1.25, aplink: 0.8, migla: '#8d7480', miglaT: [0.27, 0.175, 0.2] },
};

const TOLI = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);

export class Vaizdas {
  constructor(kur, { kokybe = 'auto', saugotiKadra = false, pakopomis = !saugotiKadra } = {}) {
    this.kur = kur; this.rez = 'is-lauko'; this.param = {}; this.pastatai = new Map(); this.laikas = 'diena'; this.klausosi = [];
    const mob = kokybe === 'auto' ? Math.min(innerWidth, innerHeight) < 600 : kokybe === 'maza';
    this.mob = mob; this.sesiai = !mob && !/[?&]be-sesiu/.test(location.search);
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: saugotiKadra }));
    r.setPixelRatio(Math.min(devicePixelRatio || 1, mob ? 1.75 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    r.clippingPlanes = [TOLI]; const gl = r.getContext(), sm = r.state.setMaterial; r.state.setMaterial = (m, cw) => { sm(m, cw); if (m.userData.vienpuse && !bendri.uPjuvis.value) r.state.enable(gl.CULL_FACE); };
    r.toneMapping = THREE.NeutralToneMapping; r.localClippingEnabled = false; r.info.autoReset = true;
    r.domElement.setAttribute('aria-label', '3D vaizdas'); r.domElement.tabIndex = 0; kur.appendChild(r.domElement);
    const s = (this.s = new THREE.Scene());
    this.kam = new THREE.PerspectiveCamera(38, 1, 0.3, 4000);
    this.v = new OrbitControls(this.kam, r.domElement);
    Object.assign(this.v, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: Math.PI * 0.497, minDistance: 2, maxDistance: 1500, zoomToCursor: true });
    this.v.addEventListener('change', () => this.piesk());
    this.saule = new THREE.DirectionalLight('#fff', 3); this.saule.castShadow = true; this.saule.shadow.mapSize.setScalar(mob ? 2048 : 4096); this.saule.shadow.bias = -0.0004; this.saule.shadow.normalBias = 0.05;
    this.pus = new THREE.HemisphereLight('#f4f2ec', '#b8b2a2', 0.5);
    s.add(this.saule, this.saule.target, this.pus);
    this.dangus = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: true, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, d: { value: new THREE.Color() }, k: { value: new THREE.Vector3() }, sv: { value: 1 } },
      vertexShader: 'varying vec3 p; void main(){ p = position; vec4 q = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = q.xyww; }',
      fragmentShader: `varying vec3 p; uniform vec3 a,b,c,d,k; uniform float sv;
        float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fb(vec2 q){ return n(q)*.5+n(q*2.1)*.25+n(q*4.3)*.125+n(q*8.7)*.0625; }
        void main(){ vec3 v = normalize(p); float y = v.y; vec3 s = y > 0. ? mix(mix(c,b,smoothstep(0.,.22,y)),a,smoothstep(.15,.9,y)) : mix(c,d,smoothstep(0.,-.08,y));
          if (y > .02) { vec2 q = v.xz/(y+.12)*1.4; float o = smoothstep(.48,.78,fb(q+vec2(3.1,1.7))); s = mix(s, mix(c,vec3(1.),.55*sv), o*.55*smoothstep(.02,.2,y)); }
          float g = max(dot(v,normalize(k)),0.); s += vec3(1.,.85,.62)*(pow(g,420.)*2.5*sv + pow(g,14.)*.13);
          gl_FragColor = vec4(s,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    this.dangus.renderOrder = -10; this.dangus.frustumCulled = false; s.add(this.dangus);
    this.pm = new THREE.PMREMGenerator(r); this.env = {};
    this.pakopos = pakopomis ? new Pakopos(this) : null;
    this.ro = new ResizeObserver(() => this.dydis()); this.ro.observe(kur);
    this.kursorius(); this.nustatykLaika('diena', true); this.dydis();
  }
  dydis() {
    const w = this.kur.clientWidth, h = this.kur.clientHeight; if (!w || !h) return;
    this.r.setSize(w, h); this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); this.piesk(true);
  }
  piesk(iskart) {
    if (iskart) { cancelAnimationFrame(this.raf); this.raf = 0; this.kadras(); return; }
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.kadras(); });
  }
  kadras() {
    const t = performance.now();
    if (this.anim) { const k = this.anim.ms > 0 ? Math.min(1, (t - this.anim.t) / this.anim.ms) : 1, e = 1 - (1 - k) ** 3; this.kam.position.lerpVectors(this.anim.p0, this.anim.p1, e); this.v.target.lerpVectors(this.anim.t0, this.anim.t1, e); if (k === 1) this.anim = null; this.piesk(); }
    if (this.vaiksto) this.zingsnis(t); else if (this.v.enabled) this.v.update();
    this.dangus.position.copy(this.kam.position);
    const at = this.kam.position.distanceTo(this.v.target); this.kam.near = this.rez === 'vidus' ? 0.08 : Math.max(0.2, at / 400); this.kam.far = 6500; this.kam.updateProjectionMatrix();
    bendri.uRukas.value = Math.max(260, at * 1.2); this.smulkmena();
    const laik = this.pakopos?.pries(); this.r.render(this.s, this.kam); if (laik) this.pakopos.po(laik); this.kvietimai = this.r.info.render.calls; this.trikampiai = this.r.info.render.triangles;
    clearTimeout(this.ramybe); if (this.sesiai && !this.anim && !laik?.length) this.ramybe = setTimeout(() => this.grazusKadras(), 180);
  }
  // Vidaus daiktai, iš kameros mažesni nei keli taškai, nepiešiami (dangoraižyje – milijonai trikampių už stiklo)
  smulkmena() {
    const px = this.kur.clientHeight / (2 * Math.tan((this.kam.fov * Math.PI) / 360)), is = this.rez === 'is-lauko' || this.rez === 'is-virsaus', riba = (this.mob ? 6 : 4) * (this.rez === 'is-virsaus' ? 4.8 : is ? 2.4 : 1), // iš lauko stiklas toli neperšviečiamas
      p = new THREE.Vector3();
    for (const x of this.pastatai.values()) {
      const { x0, y0, x1, y1, z0, z1 } = x.d; p.copy(this.kam.position); x.g.worldToLocal(p); const at = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.y, 0, p.y - z1), Math.max(y0 - p.z, 0, p.z - y1));
      for (const o of x.g.children) if (o.userData.dydis && (o.userData.sluoksnis === 'vidus' || o.userData.sluoksnis === 'iranga')) o.layers.set(at > 30 && (o.userData.dydis / at) * px < riba ? 1 : 0);
    }
  }
  // Vaizdui nurimus – tas pats kadras su kampų užtamsinimu (GTAO). Judinant jo nėra, todėl nestringa.
  grazusKadras() {
    if (!this.kur.isConnected || !this.kur.clientWidth) return; const w = this.kur.clientWidth, h = this.kur.clientHeight, pr = this.r.getPixelRatio();
    if (!this.komp) {
      const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 }); this.komp = new EffectComposer(this.r, rt);
      const ao = (this.ao = new GTAOPass(this.s, this.kam, w, h)); ao.blendIntensity = 0.9;
      // dangus, stiklai ir šviesos dėmės AO skaičiuoti netinka
      const slepk = ao._overrideVisibility.bind(ao); ao._overrideVisibility = () => { slepk(); this.s.traverse((o) => { if (o.visible && o.isMesh && (o.material.isShaderMaterial || o.material.transparent)) { ao._visibilityCache.push(o); o.visible = false; } }); };
      this.komp.addPass(new RenderPass(this.s, this.kam)); this.komp.addPass(ao); this.komp.addPass(new OutputPass());
    }
    if (this.kompD !== `${w}x${h}`) { this.komp.setPixelRatio(pr); this.komp.setSize(w, h); this.kompD = `${w}x${h}`; }
    const m = this.rez === 'vidus' ? 0.45 : Math.min(2.2, Math.max(0.5, this.kam.position.distanceTo(this.v.target) / 45)); this.ao.updateGtaoMaterial({ radius: m, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 24, distanceFallOff: 1, screenSpaceRadius: false }); this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 4, normalPhi: 2, radius: 9, rings: 3, samples: 24 }); this.ao.blendIntensity = this.rez === 'vidus' ? 0.75 : 0.9;
    // silpnas įrenginys: du lėti kadrai iš eilės (readPixels priverčia sulaukti GPU) – užtamsinimo nebedaroma
    const t = performance.now(), gl = this.r.getContext(); const f = this.s.fog.color, f0 = f.clone(); f.setRGB(...(DANGUS[this.laikas] || DANGUS.diena).miglaT); // čia migla dedama prieš tonų keitimą
    this.komp.render(); f.copy(f0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    this.leti = performance.now() - t > 220 ? (this.leti || 0) + 1 : 0; if (this.leti > 1) this.sesiai = false;
  }
  nustatykLaika(l, tyliai) {
    this.laikas = l; const d = DANGUS[l] || DANGUS.diena, u = this.dangus.material.uniforms;
    u.a.value.set(d.virsus); u.b.value.set(d.vid); u.c.value.set(d.horiz); u.d.value.set(d.zeme); u.k.value.set(...d.sKrypt); u.sv.value = l === 'diena' ? 1 : 0.25;
    this.saule.color.set(d.saule); this.saule.intensity = d.sStipris; this.s.environmentIntensity = d.aplink; this.sviesa();
    this.s.fog = new THREE.Fog(d.migla, 900, 2250);
    if (!this.env[l]) { const s = new THREE.Scene(), k = this.dangus.clone(); k.position.set(0, 0, 0); k.scale.setScalar(0.02); k.material = k.material.clone(); for (const [q, n] of [['a', 0.5], ['b', 0.62], ['c', 0.35], ['d', 0.3]]) { const c = k.material.uniforms[q].value, g = c.r * 0.3 + c.g * 0.6 + c.b * 0.1; c.lerp(new THREE.Color(g * 1.03, g, g * 0.95), n); } s.add(k); // pilkesnis dangus šviesai – kad šešėliai nebūtų mėlyni
      const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.env[l] = this.pm.fromScene(s, 0, 0.1, 200).texture; this.r.toneMapping = tm; }
    this.s.environment = this.env[l]; vakaras(l === 'vakaras' ? 1 : 0); this.pjuvioSviesa(); this.grM?.color.set(this.gruntoSpalva()); this.saulesDezute(); if (!tyliai) { this.aplinkaNauja(); this.piesk(); }
  }
  // Viduje akis (ir kamera) prisitaiko: ilgesnis išlaikymas, šviesa nuo lubų ir sienų beveik balta
  sviesa() {
    const d = DANGUS[this.laikas] || DANGUS.diena, vid = this.rez === 'vidus', di = this.laikas === 'diena';
    this.r.toneMappingExposure = d.eksp * (vid ? (di ? 1.1 : 1.3) : 1); this.pus.intensity = vid ? (di ? 1.05 : 0.9) : di ? 0.55 : 0.32;
    this.pus.color.set(vid ? '#ffffff' : '#f4f2ec'); this.pus.groundColor.set(vid ? '#f2f0ea' : '#b8b2a2');
  }
  // pastatai: [{id, modelis, pos, kampas}]; perstatomi tik pasikeitę
  nustatyk(pastatai, aktyvus) {
    const ids = new Set(pastatai.map((p) => p.id));
    for (const [id, x] of this.pastatai) if (!ids.has(id)) { ismesk(x.g); this.pastatai.delete(id); }
    for (const p of pastatai) {
      let x = this.pastatai.get(p.id);
      if (!x || x.modelis !== p.modelis) {
        const g = statyk(p.modelis); if (x) ismesk(x.g);
        x = { g, modelis: p.modelis }; this.pastatai.set(p.id, x); this.s.add(g);
      }
      x.pos = p.pos || [0, 0]; x.kampas = p.kampas || 0; x.sklypas = p.modelis.sklypas; x.d = modelioDezute(p.modelis);
      x.g.position.set(x.pos[0], 0, x.pos[1]); x.g.rotation.y = (-x.kampas * Math.PI) / 180; x.g.updateMatrixWorld(true);
    }
    this.aktyvus = aktyvus; this.pazymek(null);
    this.aplinkaNauja(); this.saulesDezute(); this.rezimas(this.rez, this.param, false); this.piesk();
  }
  get akt() { return this.pastatai.get(this.aktyvus) || this.pastatai.values().next().value; }
  dezute() { const b = new THREE.Box3(); for (const x of this.pastatai.values()) { const { x0, y0, x1, y1, z0, z1 } = x.d; b.union(new THREE.Box3(new THREE.Vector3(x0, z0, y0), new THREE.Vector3(x1, z1, y1)).applyMatrix4(x.g.matrixWorld)); } return b; }
  saulesDezute() {
    if (!this.pastatai.size) return; const b = this.dezute(), c = b.getCenter(new THREE.Vector3()), r = Math.max(30, b.getSize(new THREE.Vector3()).length() * 0.62), k = new THREE.Vector3(...DANGUS[this.laikas].sKrypt).normalize(), sh = this.saule.shadow.camera;
    c.y = Math.max(0, c.y); this.saule.target.position.copy(c); this.saule.position.copy(c).addScaledVector(k, r * 2.2); this.saule.target.updateMatrixWorld();
    Object.assign(sh, { left: -r, right: r, top: r, bottom: -r, near: r * 0.4, far: r * 4.6 }); sh.updateProjectionMatrix(); this.saule.shadow.normalBias = r * 0.0009; this.r.shadowMap.needsUpdate = true;
  }
  aplinkaNauja() {
    if (!this.pastatai.size) return;
    const r = JSON.stringify([this.aplinka || 0, this.laikas, [...this.pastatai.values()].map((x) => [x.pos, x.kampas, x.sklypas, x.modelis.aukstai.find((a) => a.nr >= 0)?.kontura])]);
    if (r === this.aplR) return; this.aplR = r;
    if (this.apl) { ismesk(this.apl); this.apl.traverse((o) => o.userData.savas && o.geometry?.dispose()); }
    this.apl = new THREE.Group();
    const pp = [...this.pastatai.values()].map((x) => { const t = (k) => (k || []).map((p) => { const q = sukimas(p, [0, 0], x.kampas); return [q[0] + x.pos[0], q[1] + x.pos[1]]; }); return { modelis: x.modelis, kontura: t(pedsakas(x.modelis)), sklypas: t(x.sklypas?.kontura), duobes: (x.sklypas?.duobes || []).map(t), ivaziavimai: t(x.sklypas?.ivaziavimai?.filter((q) => Array.isArray(q) && q.length === 2)) }; });
    const a = aplinkaPagal(this.aplinka), visi = pp.flatMap((q) => q.sklypas.length ? q.sklypas : q.kontura), rb = visi.length ? [Math.min(...visi.map((q) => q[0])), Math.min(...visi.map((q) => q[1])), Math.max(...visi.map((q) => q[0])), Math.max(...visi.map((q) => q[1]))] : null;
    this.dangus.visible = !a;
    if (!a) try { this.apl.add(sukurkSklypa(pp, M, { laikas: this.laikas })); } catch (e) { console.warn('Sklypas:', e.message); }
    if (a && pp[0]) try { const b = this.dezute(), o = a.sukurk(pp.length > 1 ? [[rb[0], rb[1]], [rb[2], rb[1]], [rb[2], rb[3]], [rb[0], rb[3]]] : pp[0].sklypas.length ? pp[0].sklypas : pp[0].kontura, { kontura: pp[0].kontura, konturai: pp.map((q) => q.kontura), pastatai: pp, dydis: [b.max.x - b.min.x, b.max.z - b.min.z, b.max.y], laikas: this.laikas }, M); if (o) this.apl.add(o); } catch (e) { console.warn(`Aplinka „${this.aplinka}“: ${e.message}`); }
    this.auksti(); this.s.add(this.apl); this.r.shadowMap.needsUpdate = true;
  }
  auksti() { this.apl.traverse((o) => { if (o.isMesh && o.castShadow) o.visible = !this.zemai; }); }
  rezimas(rez, param = {}, kamera = true) {
    const pries = this.rez; this.rez = rez; this.param = param; const x = this.akt; if (!x) return;
    const rodo = { 'is-lauko': ['konstrukcija', 'vidus', 'iranga', 'aplinka', 'fasadas', 'stogas'], 'is-virsaus': ['konstrukcija', 'vidus', 'iranga', 'aplinka', 'fasadas', 'stogas'], pjuvis: null, aukstas: null, vidus: null, konstrukcija: ['konstrukcija'] }[rez];
    for (const [id, y] of this.pastatai) for (const o of y.g.children) {
      const s = o.userData.sluoksnis; o.visible = (!rodo || rodo.includes(s)) && !(this.pasleptiSluoksniai?.has(s));
      if (rez === 'aukstas' && ['stogas'].includes(s)) o.visible = false;
      if (rez === 'aukstas' && id !== this.aktyvus && this.pastatai.size > 1) o.visible = false;
      if (s === 'inzinerija' && !['konstrukcija'].includes(rez) && !param.inzinerija && rez !== 'pjuvis') o.visible = false;
    }
    // Viduje ir aukšto plane kitų aukštų baldų nesimato – jie nepiešiami (bokšte tai milijonai trikampių). Per atriumą matyti visi aukštai.
    const fa = rez === 'vidus' || rez === 'aukstas' ? aukstoRaktas(x.modelis, (rez === 'vidus' && x.modelis.zonos.find((q) => q.id === param.zona)?.aukstas) || param.aukstas) || x.modelis.aukstai.find((q) => q.nr >= 0) || x.modelis.aukstai[0] : null, juosta = fa && !x.modelis.zonos.some((q) => /atrium/i.test(`${q.paskirtis} ${q.pav || ''}`)) ? [fa.z - 0.6, fa.z + Math.max(fa.h, 3.5) + 0.6] : [];
    for (const y of this.pastatai.values()) for (const o of y.g.children) if (o.userData.sluoksnis === 'vidus' || o.userData.sluoksnis === 'iranga') rodykJuosta(o, ...(y === x ? juosta : []));
    const kl = [];
    if (rez === 'aukstas') { const a = aukstoRaktas(x.modelis, param.aukstas) || x.modelis.aukstai.find((q) => q.nr >= 0) || x.modelis.aukstai[0]; this.param = { ...param, aukstas: a.id }; kl.push(new THREE.Plane(new THREE.Vector3(0, -1, 0), a.z + Math.min(a.h - 0.35, param.pjovimas || 1.6))); }
    if (rez === 'pjuvis') { const b = this.dezute(), t = param.vieta ?? 0.5, iX = param.asis === 'x'; kl.push(iX ? new THREE.Plane(new THREE.Vector3(-1, 0, 0), b.min.x + (b.max.x - b.min.x) * t) : new THREE.Plane(new THREE.Vector3(0, 0, -1), b.min.z + (b.max.z - b.min.z) * t)); }
    this.gruntas(rez === 'pjuvis' ? param : null);
    if (!kl.length) kl.push(TOLI); // plokštumų skaičius pastovus – jungiant pjūvį šešėliuoklės neperkompiliuojamos
    this.r.clippingPlanes = kl; bendri.uPjuvis.value = kl[0] === TOLI ? 0 : 1; this.pjuvioSviesa(); this.pusesNaujai();
    // Aukšto vaizde nupjautų viršutinių aukštų šešėlio nebėra, o žemame pjūvyje nerodomi per pusę perkirsti medžiai ir žmonės
    this.saule.shadow.intensity = rez === 'aukstas' ? 0 : 1; this.zemai = rez === 'aukstas' && kl[0].constant < 12;
    if (this.apl) { // rūsio viduje žolės plokštė kirstų lubas
      const zf = rez === 'vidus' ? aukstoRaktas(x.modelis, x.modelis.zonos.find((q) => q.id === param.zona)?.aukstas ?? param.aukstas) : null;
      this.apl.visible = !(zf && zf.nr < 0); this.auksti(); }
    this.vaiksto = rez === 'vidus'; this.v.enabled = !this.vaiksto; this.kam.fov = this.vaiksto ? 62 : 38;
    this.sviesa(); this.r.shadowMap.needsUpdate = true;
    if (kamera || pries !== rez) this.kameraPagal(rez, this.param, kamera === 'iskart' ? 0 : 550);
    this.piesk();
  }
  gruntoSpalva() { return this.laikas === 'vakaras' ? '#3d352e' : '#8f8371'; }
  // Vakare atvertas pastatas šviečia iš vidaus: šviestuvų šviesa tik jo ribose, miestas lieka tamsus
  pjuvioSviesa() { const j = bendri.uPjuvis.value && this.laikas === 'vakaras' && this.pastatai.size; bendri.uPjSv.value = j ? 0.52 : 0; if (j) { const b = this.dezute(); bendri.uPjD0.value.copy(b.min).subScalar(0.05); bendri.uPjD1.value.copy(b.max).addScalar(0.05); } }
  // Gruntas pjūvyje: siena po žeme su angomis rūsiams, kad pastatas nekabėtų virš dangaus
  gruntas(p) {
    if (this.gr) { this.gr.geometry.dispose(); this.gr.removeFromParent(); this.gr = null; } if (!p) return;
    const b = this.dezute(), iX = p.asis === 'x', t = p.vieta ?? 0.5, c = iX ? b.min.x + (b.max.x - b.min.x) * t : b.min.z + (b.max.z - b.min.z) * t, f = new THREE.Shape([[-700, -160], [700, -160], [700, -0.42], [-700, -0.42]].map((q) => new THREE.Vector2(...q)));
    for (const x of this.pastatai.values()) {
      const po = x.modelis.aukstai.filter((a) => a.nr < 0); if (!po.length) continue; let m0 = Infinity, m1 = -Infinity, z0 = 0;
      for (const a of po) { const k = a.kontura.map((q) => { const w = sukimas(q, [0, 0], x.kampas); return iX ? [w[1] + x.pos[1], w[0] + x.pos[0]] : [w[0] + x.pos[0], w[1] + x.pos[1]]; }); k.forEach((u, i) => { const w = k[(i + 1) % k.length]; if ((u[1] - c) * (w[1] - c) <= 0 && u[1] !== w[1]) { const v = u[0] + ((w[0] - u[0]) * (c - u[1])) / (w[1] - u[1]); m0 = Math.min(m0, v); m1 = Math.max(m1, v); z0 = Math.min(z0, a.z - 0.35); } }); } // tik tie lygiai, kuriuos pjūvis kerta
      if (m1 > m0) f.holes.push(new THREE.Path([[m0, z0], [m1, z0], [m1, -0.43], [m0, -0.43]].map((q) => new THREE.Vector2(...q))));
    }
    const g = new THREE.ShapeGeometry(f); this.grM ||= new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); this.grM.color.set(this.gruntoSpalva()); this.gr = new THREE.Mesh(g, this.grM);
    if (iX) { this.gr.rotation.y = -Math.PI / 2; this.gr.position.set(c - 1.2, 0, 0); } else this.gr.position.set(0, 0, c - 1.2);
    this.s.add(this.gr);
  }
  // Kietos medžiagos visada dvipusės (viena šešėliuoklė visiems režimams), o vidines puses ne pjūvyje atmeta pats GL
  pusesNaujai() {
    for (const y of this.pastatai.values()) for (const o of y.g.children) { const m = o.material; if (m.userData.stiklas || m.side !== THREE.FrontSide) continue; m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; m.userData.vienpuse = true; m.needsUpdate = true; }
  }
  // Pastatui paaugus ar sumažėjus, vaizdas kadruojamas iš naujo, kryptis lieka vartotojo
  perkadruok() {
    if (this.vaiksto || this.rez === 'aukstas') return; const d = this.dezute().getSize(new THREE.Vector3()), s = this.kadroD; if (s && Math.abs(d.y - s.y) < 0.08 * s.y && Math.abs(Math.hypot(d.x, d.z) - Math.hypot(s.x, s.z)) < 0.12 * Math.hypot(s.x, s.z)) return;
    this.kameraPagal(this.rez, this.param, 450, this.rez === 'is-lauko' ? this.kam.position.clone().sub(this.v.target) : null);
  }
  kameraPagal(rez, p, ms = 550, kryptis = null) {
    const b = this.dezute(), a = this.akt, c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3());
    let kr = new THREE.Vector3(-0.72, 0.36, 1), t = c.clone();
    if (d.y > Math.max(d.x, d.z) * 1.4) kr.set(-0.75, 0.2, 1);
    if (kryptis) kr.copy(kryptis); this.kadroD = d.clone();
    if (rez === 'is-virsaus') kr.set(0, 1, 0.0015);
    if (rez === 'pjuvis') { const s = p.vieta ?? 0.5; if (p.asis === 'x') { t.x = b.max.x = b.min.x + d.x * s; kr.set(1, 0.14, 0.12); } else { t.z = b.max.z = b.min.z + d.z * s; kr.set(0.12, 0.14, 1); } } // kadruojama tik likusi pusė
    if (rez === 'aukstas') { const f = aukstoRaktas(a.modelis, p.aukstas); const q = new THREE.Box3(new THREE.Vector3(a.d.x0, f.z, a.d.y0), new THREE.Vector3(a.d.x1, f.z + 1.6, a.d.y1)); const k = f.kontura; q.makeEmpty(); for (const w of k) { q.expandByPoint(new THREE.Vector3(w[0], f.z, w[1])); q.expandByPoint(new THREE.Vector3(w[0], f.z + 1.6, w[1])); } q.applyMatrix4(a.g.matrixWorld); b.copy(q); b.getCenter(t); b.getSize(d); kr.set(0, 1, 0.58); }
    if (rez === 'vidus') { const { taskas, kryptis, zemyn } = this.vidausTaskas(p); this.anim = null; this.kam.position.copy(taskas); this.ziur = { h: kryptis, v: zemyn }; this.v.target.copy(taskas); this.ziurek(); return; }
    kr.normalize();
    // atstumas, kad visi 8 kampai tilptų
    const tg = Math.tan((this.kam.fov * Math.PI) / 360), fw = kr.clone().negate(), rt = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(rt, fw); let at = 5;
    for (let i = 0; i < 8; i++) { const q = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(t), z = -q.dot(fw); at = Math.max(at, Math.abs(q.dot(up)) / tg + z, Math.abs(q.dot(rt)) / (tg * this.kam.aspect) + z); }
    at *= 1.14;
    if (rez === 'pjuvis' || rez === 'aukstas') { // pastatas telpa tarp viršaus ir apatinės juostos; žemas – kiek žemiau vidurio
      const bot = Math.min(0.3, 140 / Math.max(1, this.kur.clientHeight)), virs = 0.07, yn = -1 + 2 * bot, yx = 1 - 2 * virs, V = [];
      for (let i = 0; i < 8; i++) V.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
      const riba = () => { let n = Infinity, x = -Infinity, pl = 0; for (const w of V) { const q = w.clone().sub(t), z = at + q.dot(fw), y = q.dot(up) / (tg * z); n = Math.min(n, y); x = Math.max(x, y); pl = Math.max(pl, Math.abs(q.dot(rt)) / (tg * this.kam.aspect * z)); } return { n, x, pl }; };
      for (let i = 0; i < 12; i++) { let r = riba(); at *= Math.max((r.x - r.n) / (yx - yn), r.pl / 0.9); r = riba(); t.addScaledVector(up, (r.n - yn - (rez === 'aukstas' ? 0.5 : 0.3) * Math.max(0, yx - yn - (r.x - r.n))) * at * tg); }
    }
    const pz = t.clone().addScaledVector(kr, at); if (rez !== 'aukstas') pz.y = Math.max(pz.y, 1.7);
    this.v.maxDistance = at * 6;
    if (!ms) { this.anim = null; this.kam.position.copy(pz); this.v.target.copy(t); this.v.update(); } else this.anim = { t: performance.now(), ms, p0: this.kam.position.clone(), p1: pz, t0: this.v.target.clone(), t1: t };
    this.piesk();
  }
  vidausTaskas(p) {
    const a = this.akt, m = a.modelis; let f = aukstoRaktas(m, p.aukstas) || m.aukstai.find((q) => q.nr >= 0) || m.aukstai[0]; const z = m.zonos.find((q) => q.id === p.zona) || didziausiaPatalpa(m, f.id); this.zonaId = z?.id || null;
    if (z) f = aukstoRaktas(m, z.aukstas) || f;
    const c = p.taskas || (z ? centras(z.kontura) : centras(f.kontura)), k = z?.kontura || f.kontura; let g = null, gi = 0;
    for (const w of k) { const L = Math.hypot(w[0] - c[0], w[1] - c[1]); if (L > gi) { gi = L; g = w; } }
    // stovima prie durų ar sienos ten, iš kur patalpa matosi geriausiai (branduolys/patalpos.js)
    const kz = !p.taskas && z ? ziurosTaskas(m, f, z) : null; if (kz) { c[0] = kz.i[0]; c[1] = kz.i[1]; }
    const pr = p.taskas ? c : kz ? kz.is : [c[0] + (g[0] - c[0]) * 0.72, c[1] + (g[1] - c[1]) * 0.72], v3 = new THREE.Vector3(pr[0], f.z + 1.62, pr[1]).applyMatrix4(a.g.matrixWorld), cv = new THREE.Vector3(c[0], f.z + 1.62, c[1]).applyMatrix4(a.g.matrixWorld);
    this.vZ = v3.y; return { taskas: v3, zemyn: kz?.zemyn ?? -0.06, kryptis: p.kryptis ?? Math.atan2(cv.x - v3.x, -(cv.z - v3.z)) };
  }
  ziurek() { const { h, v } = this.ziur; this.kam.lookAt(this.kam.position.x + Math.sin(h) * Math.cos(v), this.kam.position.y + Math.sin(v), this.kam.position.z - Math.cos(h) * Math.cos(v)); }
  zingsnis(t) {
    const dt = Math.min(0.05, (t - (this.vt || t)) / 1000); this.vt = t; const k = this.klav || {}, f = (k.pr ? 1 : 0) - (k.at ? 1 : 0), s = (k.de ? 1 : 0) - (k.ka ? 1 : 0);
    if (f || s) { const g = 3.2 * dt, { h } = this.ziur; this.kam.position.x += (Math.sin(h) * f + Math.cos(h) * s) * g; this.kam.position.z += (-Math.cos(h) * f + Math.sin(h) * s) * g; this.v.target.copy(this.kam.position); this.piesk(); } else this.vt = 0;
    this.ziurek();
  }
  kursorius() {
    const e = this.r.domElement; let nu = null;
    e.addEventListener('pointerdown', (q) => { nu = { x: q.clientX, y: q.clientY, h: this.ziur?.h, v: this.ziur?.v, t: performance.now() }; if (this.vaiksto) e.setPointerCapture(q.pointerId); });
    e.addEventListener('pointermove', (q) => { if (!nu || !this.vaiksto) return; this.ziur = { h: nu.h - (q.clientX - nu.x) * 0.0045, v: Math.max(-1.2, Math.min(1.2, nu.v + (q.clientY - nu.y) * 0.0035)) }; this.piesk(); });
    e.addEventListener('pointerup', (q) => { if (nu && Math.hypot(q.clientX - nu.x, q.clientY - nu.y) < 5 && performance.now() - nu.t < 450) this.spustelta(q); nu = null; });
    e.addEventListener('pointercancel', () => (nu = null));
    const kl = { KeyW: 'pr', ArrowUp: 'pr', KeyS: 'at', ArrowDown: 'at', KeyA: 'ka', ArrowLeft: 'ka', KeyD: 'de', ArrowRight: 'de' };
    e.addEventListener('keydown', (q) => { if (this.vaiksto && kl[q.code]) { this.eik(kl[q.code], true); q.preventDefault(); } });
    e.addEventListener('keyup', (q) => { if (kl[q.code]) this.eik(kl[q.code], false); }); e.addEventListener('blur', () => (this.klav = {}));
  }
  eik(k, taip) { (this.klav ||= {})[k] = taip; this.vt = performance.now(); this.piesk(); }
  pataikyk(x, y) {
    const r = this.r.domElement.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.kam);
    for (const h of rc.intersectObjects([...this.pastatai.values()].map((p) => p.g), true)) {
      if (!h.object.visible || this.r.clippingPlanes.some((p) => p.distanceToPoint(h.point) < 0)) continue;
      const el = elementasPagalPataikyma(h); for (const [id, p] of this.pastatai) if (h.object.parent === p.g) return { pastatas: id, elementas: el, sluoksnis: h.object.userData.sluoksnis, taskas: h.point };
    }
    return null;
  }
  spustelta(q) { const h = this.pataikyk(q.clientX, q.clientY); for (const f of this.klausosi) f(h); }
  pazymek(ids) {
    if (this.zyme) { ismesk(this.zyme); this.zyme = null; } const x = this.akt;
    if (ids?.length && x) {
      const s = new Set(ids), el = x.modelis.elementai.filter((e) => s.has(e.id)).map((e) => ({ ...e })), zo = x.modelis.zonos.filter((z) => s.has(z.id));
      this.zymM ||= Object.assign(new THREE.MeshBasicMaterial({ color: '#0f9d83', transparent: true, opacity: 0.55, depthTest: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { name: 'zyme' });
      this.zyme = statyk({ ...x.modelis, elementai: el, zonos: zo, fasadai: [], stogas: null });
      for (const o of this.zyme.children) { o.material = this.zymM; o.castShadow = false; o.renderOrder = 5; }
      this.zyme.position.copy(x.g.position); this.zyme.rotation.copy(x.g.rotation); this.s.add(this.zyme);
    }
    this.piesk();
  }
  /** Kadras su visomis tikromis medžiagomis – paveikslėliui ir matavimui. */
  visasKadras() { this.pakopos?.iskart(); this.piesk(true); }
  info() { this.visasKadras(); return { kvietimai: this.kvietimai, trikampiai: this.trikampiai, stat: [...this.pastatai.values()].map((x) => x.g.userData.stat) }; }
  // Vienas variklis visam puslapiui: tarp projektų perkeliamas, o ne kuriamas iš naujo (šešėliuoklės lieka sukompiliuotos)
  perkelk(kur) { this.kur = kur; kur.append(this.r.domElement); this.ro.observe(kur); this.dydis(); }
  atjunk() {
    this.pazymek(null); clearTimeout(this.ramybe); cancelAnimationFrame(this.raf); this.raf = 0; this.anim = null; this.ro.disconnect(); this.r.domElement.remove(); this.klausosi = []; this.pasleptiSluoksniai = null;
    for (const x of this.pastatai.values()) ismesk(x.g); this.pastatai.clear(); if (this.apl) { ismesk(this.apl); this.apl.traverse((o) => o.userData.savas && o.geometry?.dispose()); this.apl = null; } this.aplR = null; this.gruntas(null); this.rez = 'is-lauko'; this.param = {};
  }
  sunaikink() { clearTimeout(this.ramybe); cancelAnimationFrame(this.raf); this.sesiai = false; this.ro.disconnect(); this.ao?.dispose(); this.komp?.dispose(); this.r.dispose(); this.r.domElement.remove(); }
}
