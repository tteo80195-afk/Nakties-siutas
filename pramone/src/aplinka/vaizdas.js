import { medzioGeometrija } from './augalai.js';
import { zmogausGeometrija, gatvesAutoGeometrija } from './figuros.js';
import { isdestyk, RUSYS, praplesk, rezis, viduj, modelioKliutys, duobes } from './isdestymas.js';
import { BENDRAS } from '../medziagos/rastai.js';

const AUTO = ['hecbekas', 'sedanas', 'visureigis', 'furgonas'], DAZAI = ['#f2f2f0', '#1b1d20', '#7d858b', '#b9bec2', '#23405f', '#7a1f22', '#4a5a4c'], MEDZIAI = ['liepa', 'berzas', 'pusis', 'kolona', 'krumas'];

/** Pastato koordinatės → scenos: posūkis ir poslinkis atpažįstami iš to paties aukšto kontūro abiejose sistemose. */
function perkelk(p) {
  const a = (p.modelis?.aukstai || []).filter((x) => x.nr >= 0)[0]?.kontura || p.modelis?.aukstai?.[0]?.kontura, b = p.kontura; if (!a?.length || !b?.length || a.length !== b.length) return (k) => k;
  let j = 1; for (let i = 1; i < a.length; i++) if (Math.hypot(a[i][0] - a[0][0], a[i][1] - a[0][1]) > Math.hypot(a[j][0] - a[0][0], a[j][1] - a[0][1])) j = i;
  const t = Math.atan2(b[j][1] - b[0][1], b[j][0] - b[0][0]) - Math.atan2(a[j][1] - a[0][1], a[j][0] - a[0][0]), c = Math.cos(t), s = Math.sin(t);
  return (k) => k.map((q) => { const x = q[0] - a[0][0], y = q[1] - a[0][1]; return [b[0][0] + x * c - y * s, b[0][1] + x * s + y * c]; });
}

/** Pastato dėmės plane: pirmas aukštas ir visi, kurie iš jo išsikiša (konsolės, tiltai). */
function demes(p) {
  const a = (p.modelis?.aukstai || []).filter((x) => x.nr >= 0 && x.kontura?.length > 2), o = p.kontura?.length > 2 ? [p.kontura] : [];
  if (!o.length || !a.length) return o; const t = perkelk(p);
  const ras = new Set([rezis(a[0].kontura).map(Math.round).join()]);
  for (const x of a.slice(1)) { const r = rezis(x.kontura).map(Math.round).join(); if (ras.has(r)) continue; ras.add(r); const k2 = t(x.kontura); if (k2.some((q) => o.every((k) => !viduj(q, k)))) o.push(k2); if (o.length > 14) break; }
  return o;
}

export default (B) => {
  const T = B.THREE, kes = {}, imk = (k, f) => (kes[k] ||= f()), Y = new T.Vector3(0, 1, 0), DEZ = imk('dez', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const SLAIT = imk('slait', () => new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2));
  const MAZE = Math.min(globalThis.innerWidth || 1e4, globalThis.innerHeight || 1e4) < 600, medis = (r, s, toli) => imk('m' + r + s + (toli ? 't' : ''), () => medzioGeometrija(T, r, s, toli)), zmogus = (n) => imk('z' + n, () => zmogausGeometrija(T, n, n >= 8 ? 'stovi' : 'eina', MAZE)), autom = (r) => imk('a' + r, () => gatvesAutoGeometrija(T, r));

  /** Dangaus kupolas: visada už visko, nepriklauso nuo kameros far. */
  function dangus(laikas) {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { mg: { value: new T.Color(0.235, 0.147, 0.13) }, v: { value: laikas === 'vakaras' ? 1 : 0 }, s: { value: new T.Vector3(-0.45, 0.62, 0.64).normalize() } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: 'uniform float v; uniform vec3 s; uniform vec3 mg; varying vec3 d;\n' + BENDRAS + 'void main(){ vec3 n=normalize(d); vec3 c=dangus(n,v,false); c=mix(c,mg,n.y<0.?1.:exp(-n.y*mix(24.,42.,v))); float k=max(dot(n,s),0.); c+=(1.-v)*(vec3(1.,.93,.8)*(pow(k,700.)*6.+pow(k,24.)*.16)); vec2 z=floor(n.xz/(n.y+.3)*260.); c+=v*step(.9985,hB(z))*smoothstep(.2,.7,n.y)*.5; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const o = new T.Mesh(imk('sf', () => new T.SphereGeometry(10, 48, 24)), m); o.renderOrder = -9; o.frustumCulled = false; o.name = 'dangus'; o.raycast = () => {}; o.onBeforeRender = (_, sc) => { if (sc.fog) m.uniforms.mg.value.copy(sc.fog.color); }; return o; // horizontas – scenos miglos spalvos, kad žemė ir dangus susilietų
  }

  function sukurk(rusis, sklypas, { kontura, pastatai, laikas } = {}, M) {
    // branduolys perduoda sklypą kaip kontūrą, pastatus – su modeliais; kliūtis – visų antžeminių aukštų dėmės
    const pp = pastatai || [], sk = Array.isArray(sklypas) ? { kontura: sklypas, ivaziavimai: pp.flatMap((p) => p.ivaziavimai || []) } : sklypas, kont = pp.length ? pp.flatMap((p) => demes(p)) : kontura ? [kontura] : [];
    kontura ||= kont[0]; const kliutys = pp.flatMap((p) => { const t = perkelk(p); return modelioKliutys(p.modelis).map(t); }), angos = pp.flatMap((p) => { const t = perkelk(p); return duobes(p.modelis).map(t); });
    // telefone medžiai paprastesni ir tolumoje retesni: iš tokio atstumo mažame ekrane skirtumo nematyti, o trikampių perpus mažiau
    const tel = Math.min(globalThis.innerWidth || 1e4, globalThis.innerHeight || 1e4) < 600, D = isdestyk(rusis, sk, kont, 1, kliutys); if (tel) { D.medziai = D.medziai.filter((m, i) => !m.toli || i % 2 === 0).map((m) => ({ ...m, paprastas: true })); D.zmones = D.zmones.filter((_, i) => i % 2 === 0); }
    const g = new T.Group(), G = new Map(); g.name = 'aplinka-' + rusis;
    const dek = (geom, medz, x, y, z, k, d, sp, sesel = true) => { const r = geom.uuid + medz + sesel; if (!G.has(r)) G.set(r, { geom, medz, l: [], sesel }); G.get(r).l.push([x, y, z, k, d, sp]); };
    const deze = (medz, x, y, z, dx, dy, dz, k = 0, sp, sesel) => dek(DEZ, medz, x, z, y, k, [dx, dz, dy], sp, sesel);
    const Q = D.kvartalas, S = D.sklypas, W = D.gatve;
    // plokštė su angomis baseinams ir rūsiui; be angų – paprasta dėžė
    const plokste = (medz, x0, y0, x1, y1, z, h) => { const vid = angos.filter((k) => { const r = rezis(k); return r[0] > x0 && r[1] > y0 && r[2] < x1 && r[3] < y1; });
      if (!vid.length) return deze(medz, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, h, 0, null, false);
      const sh = new T.Shape([[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]].map((q) => new T.Vector2(...q))); for (const k of vid) sh.holes.push(new T.Path(k.map((q) => new T.Vector2(q[0], -q[1]))));
      const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, z, 0), M(medz)); m.receiveShadow = true; m.name = 'sklypo-plokste'; m.userData.aplinka = m.userData.savas = true; g.add(m); };
    // pagrindas – asfaltas; kvartalai pakelti bortu 14 cm. Sklypo danga 6 cm žemiau ±0,00, kad pastatų plokštės su ja nesutaptų
    const vr = D.kvartalai.reduce((r, k) => [Math.min(r[0], k.r[0]), Math.min(r[1], k.r[1]), Math.max(r[2], k.r[2]), Math.max(r[3], k.r[3])], Q), wA = D.gatve;
    plokste('asfaltas', vr[0] - wA, vr[1] - wA, vr[2] + wA, vr[3] + wA, -0.7, 0.5); { const cx = (Q[0] + Q[2]) / 2, cy = (Q[1] + Q[3]) / 2; plokste('zole', cx - 4500, cy - 4500, cx + 4500, cy + 4500, -1.2, 0.7); }
    const kv = (r, medz, bortas = 0.25) => { plokste('bortas', r[0], r[1], r[2], r[3], -0.5, 0.41); plokste(medz, r[0] + bortas, r[1] + bortas, r[2] - bortas, r[3] - bortas, -0.4, 0.34); };
    plokste('bortas', ...Q, -0.5, 0.41); for (const r of [[Q[0] + 0.25, Q[1] + 0.25, Q[2] - 0.25, S[1]], [Q[0] + 0.25, S[3], Q[2] - 0.25, Q[3] - 0.25], [Q[0] + 0.25, S[1], S[0], S[3]], [S[2], S[1], Q[2] - 0.25, S[3]]]) plokste('trinkeles', ...r, -0.4, 0.34); // šaligatvis – tik aplink sklypą, kad neuždengtų jo dangos
    for (const k of D.kvartalai) kv(k.r, k.medz);
    plokste(D.danga, S[0], S[1], S[2], S[3], -0.4, 0.335);
    if (kontura?.length > 2) { const ap = praplesk(kontura, 4.5), sh = new T.Shape(ap.map((p) => new T.Vector2(p[0], -p[1]))); for (const k of angos) if (k.every((q) => viduj(q, ap))) sh.holes.push(new T.Path(k.map((q) => new T.Vector2(q[0], -q[1])))); const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.4, 0), M('plokstes-lauko')); m.receiveShadow = true; m.name = 'nuogrinda'; g.add(m);
      if (D.danga === 'zole') { const r = rezis(kontura), cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; deze('plokstes-lauko', cx, (cy + S[3]) / 2, -0.4, 6, S[3] - cy, 0.345, 0, null, false); deze('plokstes-lauko', (cx + S[2]) / 2, cy, -0.4, S[2] - cx, 4, 0.345, 0, null, false); } }
    for (const v of D.vejos) { const x = (v[0] + v[2]) / 2, y = (v[1] + v[3]) / 2, w = v[2] - v[0], h = v[3] - v[1]; deze('bortas', x, y, -0.4, w + 0.3, h + 0.3, 0.36, 0, null, false); deze('zole', x, y, -0.4, w, h, 0.41, 0, null, false); }
    for (const t of D.takai) deze('plokstes-lauko', (t[0][0] + t[1][0]) / 2, (t[0][1] + t[2][1]) / 2, -0.4, t[1][0] - t[0][0] - 0.5, t[2][1] - t[0][1], 0.37, 0, null, false);
    // ženklinimas aplink sklypo kvartalą: ašis ir perėjos
    const br = (x, y, dx, dy) => deze('zenklinimas', x, y, -0.2, dx, dy, 0.008, 0, null, false);
    for (let x = Q[0] + 7; x < Q[2] - 7; x += 6) { br(x, Q[3] + W / 2, 3, 0.14); br(x, Q[1] - W / 2, 3, 0.14); } for (let y = Q[1] + 7; y < Q[3] - 7; y += 6) { br(Q[2] + W / 2, y, 0.14, 3); br(Q[0] - W / 2, y, 0.14, 3); }
    for (let i = 0.6; i < W - 0.5; i += 1.1) for (const y of [Q[3], Q[1] - W]) for (const x of [Q[0] + 3, Q[2] - 3]) br(x, y + i, 3, 0.5);
    for (const k of D.kaimynai) deze('kaimynai', k.x, k.y, -0.1, k.w, k.g, k.h + 0.1, 0, k.spalva, k.ziedas <= 2);
    for (const k of D.kaimynai) if (k.slaitinis) { const il = k.w >= k.g, pl = il ? k.g : k.w, s = 0.5 + 0.5 * ((k.x * 13.7 + 1e4) % 1); dek(SLAIT, 'kaimynai', k.x, k.h, k.y, il ? 0 : 90, [Math.max(k.w, k.g) + 0.5, pl * 0.36, pl + 0.7], k.spalva[2] < k.spalva[0] * 0.8 || s < 0.7 ? [0.62 * s + 0.12, 0.27 * s + 0.08, 0.2 * s + 0.06] : [0.3, 0.32, 0.35], k.ziedas <= 2); } // dvišlaičiai stogai
    for (const k of D.vaga) deze('aliuminis', k.x, k.y, k.z, k.w, k.g, k.h, 0, null, false);
    D.medziai.forEach((m, i) => { const q = medis(m.rusis, m.toli || m.rusis !== 'liepa' ? 1 : i % 2 + 1, m.toli || m.paprastas), d = [m.h, m.h, m.h]; dek(q.laja, m.rusis === 'pusis' ? 'lapija-tamsi' : m.rusis === 'berzas' ? 'lapija-sviesi' : 'lapija', m.x, -0.06, m.y, m.kampas, d, null, !m.toli); if (q.kamienas) dek(q.kamienas, 'zieve', m.x, -0.06, m.y, m.kampas, d, null, !m.toli); });
    if (D.zmones.length) { // visi žmonės – viena geometrija: 12 skirtingų figūrų už vieną piešimo kvietimą
      const l = D.zmones.map((z) => [zmogus(z.r), z]), n = l.reduce((s, [q]) => s + q.attributes.position.count, 0), at = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3) }, uv = new Float32Array(n * 2); let i = 0; // spalva užkoduota uv
      for (const [q, z] of l) { const a = z.kampas * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), h = 0.94 + ((z.r * 37) % 11) / 90, P = q.attributes.position.array, N = q.attributes.normal.array; uv.set(q.attributes.uv.array, i / 3 * 2);
        for (let k = 0; k < P.length; k += 3, i += 3) { at.position[i] = z.x + (P[k] * c - P[k + 2] * s) * h; at.position[i + 1] = P[k + 1] * h - 0.05; at.position[i + 2] = z.y + (P[k] * s + P[k + 2] * c) * h; at.normal[i] = N[k] * c - N[k + 2] * s; at.normal[i + 1] = N[k + 1]; at.normal[i + 2] = N[k] * s + N[k + 2] * c; } }
      const geo = new T.BufferGeometry(); for (const k in at) geo.setAttribute(k, new T.BufferAttribute(at[k], 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); const m = new T.Mesh(geo, M('figuros')); m.castShadow = m.receiveShadow = true; m.name = 'zmones'; m.userData.aplinka = m.userData.savas = true; g.add(m); }
    for (const a of D.auto) dek(autom(AUTO[a.r]), 'figuros', a.x, -0.2, a.y, a.kampas, [1, 1, 1], new T.Color(DAZAI[a.sp]).toArray());
    for (const z of D.zibintai) { deze('aliuminis-tamsus', z.x, z.y, -0.05, 0.13, 0.13, 5.6); const c = Math.cos(z.kampas * Math.PI / 180), s = Math.sin(z.kampas * Math.PI / 180); deze('aliuminis-tamsus', z.x + c * 0.7, z.y + s * 0.7, 5.55, 1.6, 0.16, 0.09, z.kampas); deze('sviesa-silta', z.x + c * 1.0, z.y + s * 1.0, 5.51, 0.8, 0.12, 0.035, z.kampas, null, false); }
    if (laikas === 'vakaras') { // šviesos dėmės po žibintais
      const im = new T.InstancedMesh(imk('disk', () => new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2)), imk('demes', () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, clipping: true, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 u; void main(){ u=position.xz; vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <clipping_planes_pars_fragment>\nvarying vec2 u; void main(){\n#include <clipping_planes_fragment>\n float k=max(0.,1.-length(u)); gl_FragColor=vec4(vec3(1.,.72,.42)*k*k*.5,1.); }' })), D.zibintai.length);
      D.zibintai.forEach((z, i) => im.setMatrixAt(i, new T.Matrix4().makeScale(8.5, 1, 8.5).setPosition(z.x + Math.cos(z.kampas * Math.PI / 180), 0.02, z.y + Math.sin(z.kampas * Math.PI / 180)))); im.frustumCulled = false; im.name = 'sviesos-demes'; g.add(im); }
    for (const z of D.suolai) { deze('medis-maumedis', z.x, z.y, 0.36, 2.2, 0.5, 0.07, z.kampas); deze('betonas-sviesus', z.x, z.y, -0.05, 1.7, 0.34, 0.41, z.kampas); }
    const q = new T.Quaternion(), p = new T.Vector3(), d = new T.Vector3(), mt = new T.Matrix4(), c = new T.Color();
    for (const { geom, medz, l, sesel } of G.values()) { const im = new T.InstancedMesh(geom, M(medz), l.length), sp = l.some((x) => x[5]); l.forEach((x, i) => { im.setMatrixAt(i, mt.compose(p.set(x[0], x[1], x[2]), q.setFromAxisAngle(Y, -x[3] * Math.PI / 180), d.set(...x[4]))); if (sp) im.setColorAt(i, c.fromArray(x[5] || [1, 1, 1])); }); im.castShadow = sesel; im.receiveShadow = true; im.frustumCulled = false; im.userData.aplinka = true; g.add(im); }
    g.add(dangus(laikas)); g.userData = { isdestymas: D, bendriIstekliai: true }; return g;
  }
  for (const [id, r] of Object.entries(RUSYS)) B.registruokAplinka(id, { pav: r.pav, sukurk: (sk, info, M) => sukurk(id, sk, info, M) });
  B.registruokAplinka('dangus', { pav: 'Tik dangus', sukurk: (sk, info = {}) => { const g = new T.Group(); g.add(dangus(info.laikas)); return g; } });
  // bendri modeliai kitoms sritims
  const mod = (id, f, medz) => B.registruokModeli(id, (el, M) => { const o = new T.Group(); for (const [geom, md, s] of f(el)) { const m = new T.Mesh(geom, M(md || medz)); m.scale.setScalar(s); m.castShadow = true; o.add(m); } return o; });
  mod('zmogus', (el) => [[zmogus((el.meta?.vaizdui?.nr ?? [...String(el.id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7)) % 12), 'figuros', (el.dydis?.[2] || 1.75) / 1.75]]);
  mod('zmogus-sedi', (el) => [[imk('zs' + (el.meta?.vaizdui?.nr || 0) % 4, () => zmogausGeometrija(T, 20 + (el.meta?.vaizdui?.nr || 0) % 4, 'sedi', MAZE)), 'figuros', 1]]);
  for (const r of MEDZIAI) mod('medis-' + r, (el) => { const nr = (el.meta?.vaizdui?.nr || 0) % 3, m = medis(r, nr + 1), h = el.dydis?.[2] || 7; return [[m.laja, el.medz?.startsWith('lapija') ? el.medz : 'lapija', h], ...(m.kamienas ? [[m.kamienas, 'zieve', h]] : [])]; });
  for (const r of AUTO) mod('gatves-' + r, () => [[autom(r), 'figuros', 1]]);
};
