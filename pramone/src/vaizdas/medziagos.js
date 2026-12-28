// Medžiagų registras ir bendri šešėliuoklės priedai: tekstūros mastelis metrais, vakare šviečiantys langai.
import * as THREE from 'three';

const aprasai = new Map(), gatavos = new Map(), nezinomos = new Set();
export const bendri = { uVakaras: { value: 0 }, uPjuvis: { value: 0 }, uRukas: { value: 260 },
  uPjSv: { value: 0 }, uPjD0: { value: new THREE.Vector3() }, uPjD1: { value: new THREE.Vector3() } }; // vakare perpjauto pastato vidus apšviestas: stipris ir pastato gretasienis
// migla prasideda už žiūrimo pastato (dangoraižis žiūrimas iš 700 m – pats neturi išblukti)
export const rukas = (s) => { if (s.fragmentShader.includes('-260.')) { s.uniforms.uRukas = bendri.uRukas; s.fragmentShader = `uniform float uRukas;\n${s.fragmentShader.replaceAll('-260.', '-uRukas')}`; } };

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

// Šviesos dėmė: vienas skritulys, švelniai gęstantis nuo centro (`deme: true`). Vieno sluoksnio užtenka –
// sudėjus daug persidengiančių, be papildomo apdorojimo (silpnesni įrenginiai) jie perdega iki geltonos dėmės.
let demesT = null;
function demesTekstura() {
  if (demesT) return demesT; const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = Math.max(0, 1 - Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2)), v = Math.round(255 * k * k * (3 - 2 * k)); d.set([v, v, v, 255], (y * n + x) * 4); }
  demesT = new THREE.DataTexture(d, n, n); demesT.magFilter = demesT.minFilter = THREE.LinearFilter; demesT.needsUpdate = true; return demesT;
}

const FIZINES = ['clearcoat', 'clearcoatRoughness', 'specularIntensity', 'specularColor', 'ior', 'reflectivity', 'sheen', 'sheenColor', 'iridescence', 'anisotropy', 'thickness', 'transmission'];
function sukurk(pav, a) {
  const { spalva = '#cccccc', siurkstumas = 0.8, metalas = 0, skaidrumas = 0, sviecia, mastelis, pav: _p, kaina: _k, stiklas, ...kiti } = a;
  const st = stiklas ?? (skaidrumas > 0 || !!kiti.transparent), sava = kiti.onBeforeCompile, savasRaktas = kiti.customProgramCacheKey;
  delete kiti.onBeforeCompile; delete kiti.customProgramCacheKey;
  if (kiti.triuksmas) { const [k, f] = kiti.triuksmas; kiti.map = triuksmoTekstura(k, f); }
  if (kiti.deme) kiti.emissiveMap = demesTekstura();
  // Physical – tik kai tikrai reikia (lakas ir pan.): Standard vaizdas be jų toks pat, o šešėliuoklė susikompiliuoja greičiau
  const m = new (FIZINES.some((k) => k in kiti) ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color: spalva, roughness: siurkstumas, metalness: metalas });
  for (const [k, v] of Object.entries(kiti)) if (k in m) { if (m[k] && m[k].isColor) m[k].set(v); else m[k] = v; }
  if (st) { m.transparent = true; m.opacity = kiti.opacity ?? 1 - 0.8 * skaidrumas; m.depthWrite = kiti.depthWrite ?? false; m.side = kiti.side ?? THREE.FrontSide; }
  if (sviecia) { m.emissive.set(typeof sviecia === 'string' ? sviecia : sviecia.spalva || '#ffe2b0'); m.userData.sviecia = typeof sviecia === 'number' ? sviecia : sviecia.stipris ?? 2.2; m.userData.dienaSviecia = sviecia.diena ?? 0; m.emissiveIntensity = m.userData.dienaSviecia + (m.userData.sviecia - m.userData.dienaSviecia) * bendri.uVakaras.value; }
  m.userData.stiklas = st; m.name = pav;
  if (sava) { // srities šešėliuoklė: paliekama jos išvaizda, pridedamas bendras vakaro stipris ir pjūvio spalva
    m.onBeforeCompile = (s, r) => { sava.call(m, s, r); s.uniforms.uVakaras = bendri.uVakaras; s.uniforms.uPjuvis = bendri.uPjuvis; if (!st) pjuvioSpalva(s, pav); rukas(s); };
    m.customProgramCacheKey = () => `sava-${savasRaktas ? savasRaktas.call(m) : pav}-${st}`;
  } else priedai(m, { mastelis: mastelis || 0, langai: st && a.langai !== false });
  return m;
}

// Pjūvyje matomos vidinės kietų kūnų pusės nudažomos vienoda spalva – atrodo kaip perpjauta medžiaga
const LAUKO = /^(zole|veja|trinkel|asfalt|plokstes-lauko|lapija|zieve|zeme|smelis|zvyr|kaimynai|figuros|slait)|lauko$/; // kiemas ir gatvė nuo vidaus šviestuvų nešviečia
function pjuvioSpalva(s, pav) {
  for (const k of ['uPjSv', 'uPjD0', 'uPjD1']) s.uniforms[k] = k === 'uPjSv' && LAUKO.test(pav) ? { value: 0 } : bendri[k];
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPjuvis; uniform float uPjSv; uniform vec3 uPjD0, uPjD1;')
    .replace('#include <opaque_fragment>', 'if (uPjSv > 0.0) { vec3 pw = transpose(mat3(viewMatrix)) * (-vViewPosition - viewMatrix[3].xyz); if (all(greaterThan(pw, uPjD0)) && all(lessThan(pw, uPjD1))) outgoingLight += diffuseColor.rgb * vec3(1.0, 0.85, 0.64) * uPjSv; }\n#include <opaque_fragment>\n if (uPjuvis > 0.5 && !gl_FrontFacing) gl_FragColor = vec4(mix(diffuse, vec3(0.05), 0.72), 1.0);');
}
function priedai(m, { mastelis, langai }) {
  const map = mastelis && (m.map || m.normalMap || m.roughnessMap || m.bumpMap);
  if (map) for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap']) if (m[k]) { m[k].wrapS = m[k].wrapT = THREE.RepeatWrapping; }
  m.onBeforeCompile = (s) => {
    s.uniforms.uVakaras = bendri.uVakaras; s.uniforms.uPjuvis = bendri.uPjuvis;
    if (!map && !langai) { pjuvioSpalva(s, m.name); return; }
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
  const pr = m.onBeforeCompile; m.onBeforeCompile = (s) => { pr(s); if (map || langai) if (!langai) pjuvioSpalva(s, m.name); };
  m.customProgramCacheKey = () => `pr-${mastelis}-${langai}`;
}

export function vakaras(k) { // 0 – diena, 1 – vakaras
  bendri.uVakaras.value = k;
  for (const m of gatavos.values()) if (m.userData.sviecia) m.emissiveIntensity = m.userData.dienaSviecia + (m.userData.sviecia - m.userData.dienaSviecia) * k;
}

// Tolydus triukšmas be siūlių (256 px) – žolei, dangoms, betonui, lapijai
export function triuksmoTekstura(kontrastas = 0.2, smulkumas = [4, 16, 64], seka = 1) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n), v = new Float32Array(n * n);
  let s = seka * 7919; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); let sv = 0;
  smulkumas.forEach((f, o) => { const g = Array.from({ length: f * f }, r), a = 1 / (o * 0.7 + 1); sv += a; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i * f) / n, w = (j * f) / n, i0 = u | 0, j0 = w | 0, q = (t) => t * t * (3 - 2 * t), fu = q(u - i0), fw = q(w - j0), e = (a_, b) => g[(b % f) * f + (a_ % f)]; v[j * n + i] += a * ((e(i0, j0) * (1 - fu) + e(i0 + 1, j0) * fu) * (1 - fw) + (e(i0, j0 + 1) * (1 - fu) + e(i0 + 1, j0 + 1) * fu) * fw); } });
  for (let i = 0; i < n * n; i++) { const k = 255 * Math.min(1, 1 - kontrastas * 1.25 + kontrastas * 2.2 * (v[i] / sv)); d.data.set([k, k, k, 255], i * 4); }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// Numatytosios – kad viskas atrodytų tvarkingai ir be ATEITIES medžiagų
for (const [p, a] of Object.entries({
  gelzbetonis: { spalva: '#c6c3bb', siurkstumas: 0.88, mastelis: 5, triuksmas: [0.12, [4, 14, 90]] }, betonas: { spalva: '#bdbbb4', siurkstumas: 0.9 },
  plienas: { spalva: '#7f8a93', siurkstumas: 0.45, metalas: 0.65 }, aliuminis: { spalva: '#c9ced2', siurkstumas: 0.35, metalas: 0.8 },
  stiklas: { spalva: '#8fb0bd', siurkstumas: 0.04, metalas: 0.1, skaidrumas: 0.72, envMapIntensity: 1.6 }, 'stiklas-pilkas': { spalva: '#6d8591', siurkstumas: 0.04, metalas: 0.25, skaidrumas: 0.5, envMapIntensity: 1.7 },
  medis: { spalva: '#b98a58', siurkstumas: 0.65 }, gipsas: { spalva: '#eeece6', siurkstumas: 0.92 }, bitumas: { spalva: '#5d6164', siurkstumas: 0.95 },
  plytos: { spalva: '#a65f45', siurkstumas: 0.9 }, asfaltas: { spalva: '#626567', siurkstumas: 0.95, mastelis: 12, triuksmas: [0.2, [5, 64, 128]] }, 'medis-kamienas': { spalva: '#6f5f50', siurkstumas: 1 }, trinkeles: { spalva: '#c6c2b8', siurkstumas: 0.92, mastelis: 9, triuksmas: [0.05, [3, 64, 128]] }, zole: { spalva: '#93a273', siurkstumas: 1, mastelis: 60, triuksmas: [0.2, [5, 13, 128]] },
  vanduo: { spalva: '#4fa3b5', siurkstumas: 0.05, skaidrumas: 0.35, langai: false }, plyteles: { spalva: '#dfe2e1', siurkstumas: 0.35 }, guma: { spalva: '#26282a', siurkstumas: 0.9 },
  audinys: { spalva: '#8a97a3', siurkstumas: 1 }, juoda: { spalva: '#2b2e31', siurkstumas: 0.6 }, balta: { spalva: '#f4f3ef', siurkstumas: 0.6 }, lapija: { spalva: '#7f9560', siurkstumas: 1, mastelis: 2.6, triuksmas: [0.75, [9, 24, 64]] },
  linija: { spalva: '#f4f4f0', siurkstumas: 0.8 }, sviesa: { spalva: '#fff4dd', siurkstumas: 0.5, sviecia: { spalva: '#ffe3b3', stipris: 3, diena: 0.5 } },
})) if (!aprasai.has(p)) aprasai.set(p, a);
