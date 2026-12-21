/* ISORE (X) – išorės paviršių „gyvumas“: fasado ir stogo nevienodumas (purslų zona, lietaus dryžiai, labai švelnios spalvų dėmės),
   metalo (latakų / lietvamzdžių) šiurkštumo žemėlapis ir stiklas su dangaus + medžių atspindžiu bei tamsesniu vidumi.
   Failas dalijasi a-core … d3-pano IIFE sritimi (T, N, matOf, pbrGlass, plain); įkeliamas prieš c-roof.js, todėl čia tik funkcijų deklaracijos
   ir kabliukai į matOf / pbrGlass (naudojami vykdymo metu). Nieko nekeičia sąmatoje ar geometrijoje. */

/* ---------- GLSL pagalbinės funkcijos (value noise pagal pasaulio koordinates) ---------- */
const ISO_GLSL = `
  varying vec3 vIsoW; varying vec3 vIsoN;
  float isoH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float isoNz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(isoH(i), isoH(i + vec2(1.0, 0.0)), f.x), mix(isoH(i + vec2(0.0, 1.0)), isoH(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
/** Parametrai pagal paviršiaus rūšį: m – makro dėmių amplitudė, s – lietaus dryžių, g – purslų zonos tamsinimas, sc – dėmių mastelis. */
const ISO_WEATHER = {
  plaster: { m: 0.06, s: 0.04, g: 0.75, sc: 1.0 },
  brick: { m: 0.10, s: 0.035, g: 0.55, sc: 0.8 },
  stone: { m: 0.07, s: 0.03, g: 0.45, sc: 0.8 },
  sidingH: { m: 0.11, s: 0.07, g: 0.5, sc: 1.2, board: 'y' },
  sidingV: { m: 0.11, s: 0.07, g: 0.5, sc: 1.2, board: 'x' },
  panel: { m: 0.04, s: 0.03, g: 0.3, sc: 1.0 },
  rooftile: { m: 0.075, s: 0.05, g: 0, sc: 1.3, roof: 1 },
  seam: { m: 0.03, s: 0.05, g: 0, sc: 1.6, roof: 1 },
};
/** Prideda prie MeshStandardMaterial pasaulio koordinatėmis grįstą nevienodumą (tinko dėmės, purslų juosta, lietaus dryžiai, čerpių ‘samanos’). */
function isoWeatherize(mat, kind) {
  const w = ISO_WEATHER[kind];
  if (!w || mat.userData.isoWeather || typeof mat.onBeforeCompile !== 'function') return mat;
  mat.userData.isoWeather = true; mat.userData.isoWeatherKind = kind;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, rend) => {
    if (prev) prev.call(mat, sh, rend);
    sh.vertexShader = 'varying vec3 vIsoW; varying vec3 vIsoN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vIsoW = (modelMatrix * vec4(transformed, 1.0)).xyz; vIsoN = normalize(mat3(modelMatrix) * objectNormal);`);
    const roof = w.roof ? 1.0 : 0.0;
    sh.fragmentShader = ISO_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 W = vIsoW; float vert = 1.0 - smoothstep(0.35, 0.7, abs(vIsoN.y));
        float al = W.x + W.z;                       // koordinatė išilgai sienos (sienos – ašių lygiagrečios)
        vec2 wu = vec2(al, W.y) / ${w.sc.toFixed(2)};
        float macro = isoNz(wu * vec2(0.50, 0.34) + 3.1) - 0.5;      // ~2 m dėmės
        float mid = isoNz(wu * vec2(1.9, 1.3) + 9.7) - 0.5;          // ~50 cm
        float fine = isoNz(wu * vec2(7.0, 5.0)) - 0.5;
        float dev = macro * ${w.m.toFixed(3)} * 2.0 + mid * ${w.m.toFixed(3)} + fine * ${(w.m * 0.35).toFixed(3)};
        diffuseColor.rgb *= vec3(1.0 + dev * 1.04, 1.0 + dev, 1.0 + dev * 0.9);
        ${w.board ? `
        // lentų tonų skirtumai: kiekviena lenta (8 lentos tekstūros periode) – savas atspalvis, nevienodas išblukimas
        float bI = floor(vMapUv.${w.board} * 8.0), bh = isoH(vec2(bI, 3.7)), bg = isoH(vec2(bI, 9.1));
        diffuseColor.rgb *= vec3(1.0 + (bh - 0.5) * 0.17, 1.0 + (bh - 0.5) * 0.14, 1.0 + (bh - 0.5) * 0.10) * (1.0 - bg * bg * 0.07);
        ` : ''}
        ${roof ? `
        // čerpės: išplovimas ir ‘samanos’ šešėlinėse vietose – žalsvas atspalvis retais lopais, tamsesnės juostos pagal vandens tekėjimą
        float mo = smoothstep(0.62, 0.9, isoNz(vec2(W.x, W.z) * 0.9 + 17.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 0.92, 0.76), mo * 0.45);
        float fl = isoNz(vec2(W.x * 7.0 + W.z * 3.0, W.z * 1.2 - W.x * 0.5 + 5.0));
        diffuseColor.rgb *= 1.0 - smoothstep(0.62, 0.95, fl) * ${w.s.toFixed(3)} * 1.6;
        ` : `
        // lietaus dryžiai (vertikalūs, aukščiau – ryškesni) ir purslų juosta prie žemės
        float wob = isoNz(vec2(al * 2.5, 1.0)) * 2.2;
        float st = isoNz(vec2(al * 11.0, W.y * 0.42 + wob));
        st = smoothstep(0.58, 0.92, st) * smoothstep(0.6, 3.0, W.y);
        diffuseColor.rgb *= 1.0 - st * ${w.s.toFixed(3)} * vert;
        float edge = isoNz(vec2(al * 3.5, 4.0)) * 0.28;
        float spl = (1.0 - smoothstep(0.38, 1.0 + edge, W.y)) * vert;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.77, 0.70), spl * ${w.g.toFixed(2)});
        `}
      }`);
  };
  mat.customProgramCacheKey = () => prevKey + '|isoW|' + kind;
  mat.needsUpdate = true;
  return mat;
}

/* ---------- matOf kabliukas: fasado ir stogo dangų medžiagoms ---------- */
(function () {
  const matOf0 = matOf;
  matOf = function (m) {
    const mat = matOf0.apply(this, arguments), mm = typeof m === 'string' ? N.MAT[m] : m;
    if (mm && mat && !mat.userData.isoWeather && (mm.group === 'facade' || mm.group === 'roof') && ISO_WEATHER[mm.tex] && N.PBR_MAXS !== 256) isoWeatherize(mat, mm.tex);
    return mat;
  };
})();

/* ---------- Metalas (latakai, lietvamzdžiai, kraigo skarda): šiurkštumo žemėlapis – šepetėlio brūkšniai ir oksidacijos dėmės ---------- */
const ISO_METAL = new Map();
let ISO_METAL_TEX = null;
function isoMetalTex() {
  if (ISO_METAL_TEX) return ISO_METAL_TEX;
  const W = 128, H = 256, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d'), id = x.createImageData(W, H);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const col = Array.from({ length: W }, () => rnd()), blot = Array.from({ length: 8 * 16 }, () => rnd());
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    // šiurkštumas G kanale (three: roughnessMap.g), metališkumas B kanale (metalnessMap.b)
    const streak = col[i] * 0.5 + col[(i + 1) % W] * 0.3 + col[(i + 5) % W] * 0.2;
    const bl = blot[Math.floor(j / 16) * 8 + Math.floor(i / 16)];
    const rough = 0.30 + streak * 0.22 + (bl > 0.8 ? 0.28 : 0) * rnd() + (rnd() - 0.5) * 0.05;
    const k = (j * W + i) * 4;
    id.data[k] = 255; id.data[k + 1] = Math.max(0, Math.min(255, rough * 255)); id.data[k + 2] = bl > 0.85 ? 150 : 235; id.data[k + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.userData = { cached: true };
  ISO_METAL_TEX = t;
  return t;
}
/** Latakų / lietvamzdžių / skardos medžiaga: metalas su šiurkštumo ir metališkumo žemėlapiais (UV metrais → 1 m raštas). */
function isoMetal(color, o) {
  o = o || {};
  const key = color + '|' + (o.rough || 1) + '|' + (o.metal || 0.85);
  let m = ISO_METAL.get(key);
  if (m) return m;
  const tx = isoMetalTex();
  m = new T.MeshStandardMaterial({ color, roughness: o.rough || 1, metalness: o.metal || 0.85, roughnessMap: tx, metalnessMap: tx, envMapIntensity: 1.35 });
  m.userData.cached = true;
  ISO_METAL.set(key, m);
  return m;
}

/* ---------- Stiklas: dangaus + medžių atspindys, tamsesnis vidus ---------- */
(function () {
  if (typeof pbrGlass !== 'function') return;
  const pbrGlass0 = pbrGlass;
  pbrGlass = function (mat) {
    pbrGlass0(mat);
    mat.envMapIntensity = 1.7;
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 gV = normalize(vViewPosition), gN = normalize(normal);
        float gNV = abs(dot(gN, gV));
        float gF = 0.07 + 0.93 * pow(1.0 - gNV, 4.0);   // stilizuotas Frenelis (tikras ~4 %, čia ~7 % – atspindys matomas ir statmenai)
        vec3 gW = inverseTransformDirection(reflect(-gV, gN), viewMatrix);   // atspindžio kryptis pasaulyje
        float gAz = atan(gW.z, gW.x);
        // medžių siluetas horizonte (sin-aukštis ~ 0,10–0,30), žemiau – tamsi žemė / veja
        float gTl = 0.17 + 0.07 * sin(gAz * 5.0 + 1.0) + 0.045 * sin(gAz * 13.0 + 2.3) + 0.025 * sin(gAz * 31.0 + 0.7);
        float gTree = smoothstep(gTl + 0.02, gTl - 0.02, gW.y) * smoothstep(-0.02, 0.03, gW.y);   // medžių juosta tarp horizonto ir siluetų viršaus
        float gGnd = smoothstep(0.02, -0.04, gW.y);                                                   // žemiau horizonto – veja / takai (tamsiau ir ramiau)
        float gLeaf = 0.5 + 0.5 * sin(gAz * 83.0 + gW.y * 37.0) * sin(gAz * 47.0 - gW.y * 61.0);
        float gSkyL = 0.5;
        #if defined( USE_ENVMAP )
          vec3 gEnv = getIBLRadiance(gV, gN, 0.05);
          gSkyL = dot(gEnv, vec3(0.3, 0.59, 0.11));
          outgoingLight += gEnv * (gF - 0.04) * 0.8;   // papildomas dangaus atspindys virš PBR dalies
        #endif
        vec3 gTreeC = vec3(0.20, 0.30, 0.13) * (0.4 + 0.6 * gLeaf) * clamp(gSkyL * 0.9 + 0.06, 0.0, 1.0);
        vec3 gGndC = vec3(0.20, 0.23, 0.14) * clamp(gSkyL * 0.8 + 0.05, 0.0, 1.0);
        outgoingLight += vec3(0.015, 0.025, 0.04) * (gSkyL + 0.1) * (0.3 + gF);   // lengvas mėlsvas dangaus ‘rūkas’ ant stiklo
        vec3 gBase = outgoingLight;
        outgoingLight = mix(gBase, gBase * 0.5 + gTreeC * (gF * 3.0 + 0.2), gTree * 0.95);
        outgoingLight = mix(outgoingLight, outgoingLight * 0.7 + gGndC * (gF * 1.4 + 0.05), gGnd * 0.8);
        // praleidžiamos šviesos dalis 33 % → vidus matomas, bet tamsesnis (kaip tikras stiklas iš lauko)
        float gA = clamp(1.0 - (1.0 - gF) * 0.33, 0.0, 1.0) * clamp(opacity / 0.28, 0.0, 3.0);
        gl_FragColor = vec4(outgoingLight, clamp(gA, 0.0, 1.0));`);
    };
    mat.customProgramCacheKey = () => 'isoGlass1';
  };
})();
