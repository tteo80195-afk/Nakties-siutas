// Medžiagų registras ir bendri šešėliuoklės priedai: tekstūros mastelis metrais, vakare šviečiantys langai.
import * as THREE from 'three';

const aprasai = new Map(), gatavos = new Map(), nezinomos = new Set();
export const bendri = { uVakaras: { value: 0 }, uPjuvis: { value: 0 } };

export function registruokMedziaga(pav, a) { aprasai.set(pav, a); if (gatavos.has(pav)) { gatavos.get(pav).dispose(); gatavos.delete(pav); } }
export const medziaguSarasas = () => [...aprasai.keys()];
export const nezinomosMedziagos = () => [...nezinomos];
export const medziagosAprasas = (pav) => aprasai.get(rask(pav));

function rask(pav) {
  if (aprasai.has(pav)) return pav;
  let p = String(pav);
  while (p.includes('-')) { p = p.slice(0, p.lastIndexOf('-')); if (aprasai.has(p)) return p; }
  if (aprasai.has(p)) return p;
  for (const [re, k] of [[/stikl/, 'stiklas'], [/beton/, 'gelzbetonis'], [/plien|metal|alium/, 'plienas'], [/med|azuol|pus|bukas/, 'medis'], [/plyt|keram/, 'plytos'], [/asfalt/, 'asfaltas'], [/zol|vej/, 'zole'], [/vand/, 'vanduo'], [/gips|tink|balt/, 'gipsas']]) if (re.test(p)) return k;
  return null;
}

export function M(pav) {
  if (pav && pav.isMaterial) return pav;
  const k = rask(pav);
  if (!k) { nezinomos.add(pav); return M('gipsas'); }
  if (!aprasai.has(pav) && !['gelzbetonis', 'plienas', 'stiklas', 'medis'].includes(k)) nezinomos.add(pav);
  if (!gatavos.has(k)) gatavos.set(k, sukurk(k, aprasai.get(k)));
  return gatavos.get(k);
}

function sukurk(pav, a) {
  const { spalva = '#cccccc', siurkstumas = 0.8, metalas = 0, skaidrumas = 0, sviecia, mastelis, pav: _p, kaina: _k, stiklas, ...kiti } = a;
  const st = stiklas ?? skaidrumas > 0;
  const m = new THREE.MeshPhysicalMaterial({ color: spalva, roughness: siurkstumas, metalness: metalas });
  for (const [k, v] of Object.entries(kiti)) if (k in m) { if (m[k] && m[k].isColor) m[k].set(v); else m[k] = v; }
  if (st) { m.transparent = true; m.opacity = kiti.opacity ?? 1 - 0.8 * skaidrumas; m.depthWrite = false; m.side = kiti.side ?? THREE.FrontSide; m.transmission = 0; }
  if (sviecia) { m.emissive.set(typeof sviecia === 'string' ? sviecia : sviecia.spalva || '#ffe2b0'); m.userData.sviecia = typeof sviecia === 'number' ? sviecia : sviecia.stipris ?? 2.2; m.userData.dienaSviecia = sviecia.diena ?? 0.35; m.emissiveIntensity = m.userData.dienaSviecia; }
  m.userData.stiklas = st; m.name = pav;
  priedai(m, { mastelis: mastelis || 0, langai: st && a.langai !== false });
  return m;
}

// Pjūvyje matomos vidinės kietų kūnų pusės nudažomos vienoda spalva – atrodo kaip perpjauta medžiaga
function pjuvioSpalva(s) {
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPjuvis;')
    .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (uPjuvis > 0.5 && !gl_FrontFacing) gl_FragColor = vec4(mix(diffuse, vec3(0.05), 0.72), 1.0);');
}
function priedai(m, { mastelis, langai }) {
  const map = mastelis && (m.map || m.normalMap || m.roughnessMap || m.bumpMap);
  if (map) for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap']) if (m[k]) { m[k].wrapS = m[k].wrapT = THREE.RepeatWrapping; }
  m.onBeforeCompile = (s) => {
    s.uniforms.uVakaras = bendri.uVakaras; s.uniforms.uPjuvis = bendri.uPjuvis;
    if (!map && !langai) { pjuvioSpalva(s); return; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVieta;')
      .replace('#include <uv_vertex>', `
        vec3 mSc = vec3(1.0);
        #ifdef USE_INSTANCING
          mSc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vec3 vp = position * mSc; vec3 an = abs(normal);
        ${map ? `vec2 mUv = an.y > an.x && an.y > an.z ? vp.xz : (an.x > an.z ? vp.zy : vp.xy);
        mUv /= ${mastelis.toFixed(3)};
        #ifdef USE_MAP
          vMapUv = mUv;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = mUv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = mUv;
        #endif
        #ifdef USE_BUMPMAP
          vBumpMapUv = mUv;
        #endif` : '#include <uv_vertex>'}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vVieta = (modelMatrix * wp).xyz; }`);
    if (langai) s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vVieta; uniform float uVakaras;
        float lgH(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1379)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uVakaras > 0.001) {
          vec3 kub = floor(vVieta / vec3(3.0, 3.6, 3.0)); float r = lgH(kub);
          float dega = smoothstep(0.5, 0.52, r);
          vec3 sv = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.9, 0.76), fract(r * 7.0));
          totalEmissiveRadiance += sv * dega * uVakaras * (0.35 + 0.5 * fract(r * 13.0)) ;
        }`);
  };
  const pr = m.onBeforeCompile; m.onBeforeCompile = (s) => { pr(s); if (map || langai) if (!langai) pjuvioSpalva(s); };
  m.customProgramCacheKey = () => `pr-${mastelis}-${langai}`;
}

export function vakaras(k) { // 0 – diena, 1 – vakaras
  bendri.uVakaras.value = k;
  for (const m of gatavos.values()) if (m.userData.sviecia) m.emissiveIntensity = m.userData.dienaSviecia + (m.userData.sviecia - m.userData.dienaSviecia) * k;
}

// Numatytosios – kad viskas atrodytų tvarkingai ir be ATEITIES medžiagų
for (const [p, a] of Object.entries({
  gelzbetonis: { spalva: '#b9b7b0', siurkstumas: 0.88 }, betonas: { spalva: '#bdbbb4', siurkstumas: 0.9 },
  plienas: { spalva: '#7f8a93', siurkstumas: 0.45, metalas: 0.65 }, aliuminis: { spalva: '#c9ced2', siurkstumas: 0.35, metalas: 0.8 },
  stiklas: { spalva: '#8fb0bd', siurkstumas: 0.04, metalas: 0.1, skaidrumas: 0.72, envMapIntensity: 1.6 }, 'stiklas-pilkas': { spalva: '#6d8591', siurkstumas: 0.04, metalas: 0.25, skaidrumas: 0.5, envMapIntensity: 1.7 },
  medis: { spalva: '#b98a58', siurkstumas: 0.65 }, gipsas: { spalva: '#eeece6', siurkstumas: 0.92 }, bitumas: { spalva: '#5d6164', siurkstumas: 0.95 },
  plytos: { spalva: '#a65f45', siurkstumas: 0.9 }, asfaltas: { spalva: '#4c4f52', siurkstumas: 0.95 }, trinkeles: { spalva: '#aaa79f', siurkstumas: 0.92 }, zole: { spalva: '#7f9a5c', siurkstumas: 1 },
  vanduo: { spalva: '#4fa3b5', siurkstumas: 0.05, skaidrumas: 0.35, langai: false }, plyteles: { spalva: '#dfe2e1', siurkstumas: 0.35 }, guma: { spalva: '#26282a', siurkstumas: 0.9 },
  audinys: { spalva: '#8a97a3', siurkstumas: 1 }, juoda: { spalva: '#2b2e31', siurkstumas: 0.6 }, balta: { spalva: '#f4f3ef', siurkstumas: 0.6 }, lapija: { spalva: '#66874a', siurkstumas: 1 },
  linija: { spalva: '#f4f4f0', siurkstumas: 0.8 }, sviesa: { spalva: '#fff4dd', siurkstumas: 0.5, sviecia: { spalva: '#ffe3b3', stipris: 3, diena: 0.5 } },
})) if (!aprasai.has(p)) aprasai.set(p, a);
