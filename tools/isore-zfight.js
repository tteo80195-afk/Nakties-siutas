// X / Išorė: Z-fighting detektorius 3D scenai (naudoja tests/isore-sluoksniai.js). Naršyklėje: window.__isoreZF() grąžina
// { tris, total, groups:[{k, n, cm2, ex}] } – koplanarūs, persidengiantys, matomi (priekis laisvas) trikampiai su SKIRTINGOMIS medžiagomis,
// kurių neišsprendžia polygonOffset. k = „žyma ⟷ žyma“ (userData.stage/part/zone). Skaitoma kaip tekstas: node tools/isore-zfight.js išveda skriptą.
module.exports = `
// naršyklėje: randa kopljanarius persidengiančius trikampius su skirtingomis medžiagomis
window.__isoreZF = function (opts) {
  opts = opts || {};
  const root = N.App.v3.root, THREE_ = N.App.v3.THREE || window.THREE;
  const tris = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || o.isInstancedMesh) return;
    const g = o.geometry; if (!g || !g.attributes.position) return;
    const pos = g.attributes.position, idx = g.index, m = o.matrixWorld.elements;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const grp = g.groups && g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
    const W = (i) => { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); return [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]]; };
    for (const gr of grp) {
      const mat = mats[gr.materialIndex] || mats[0];
      if (mat && (mat.transparent || mat.opacity < 1)) continue;
      for (let k = gr.start; k < gr.start + gr.count; k += 3) {
        const ia = idx ? idx.getX(k) : k, ib = idx ? idx.getX(k+1) : k+1, ic = idx ? idx.getX(k+2) : k+2;
        const a = W(ia), b = W(ib), c = W(ic);
        const e1 = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], e2 = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
        let n = [e1[1]*e2[2]-e1[2]*e2[1], e1[2]*e2[0]-e1[0]*e2[2], e1[0]*e2[1]-e1[1]*e2[0]];
        const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-9) continue;
        n = [n[0]/l, n[1]/l, n[2]/l];
        const area = l / 2; if (area < 1e-6) continue;
        const ud = o.userData || {};
        tris.push({ a, b, c, n, d: n[0]*a[0]+n[1]*a[1]+n[2]*a[2], mat: mat ? mat.uuid : '', po: mat && mat.polygonOffset ? mat.polygonOffsetFactor * 10 + mat.polygonOffsetUnits : 0, matName: mat ? ((mat.color ? mat.color.getHexString() : '') + (mat.map ? '+map' : '') + (mat.polygonOffset ? ' po' + mat.polygonOffsetFactor + ',' + mat.polygonOffsetUnits : '')) : '', tag: (ud.stage || '') + '/' + (ud.part || '') + (ud.zone ? '/' + ud.zone : ''), area, o: o.id });
      }
    }
  });
  // grupavimas pagal plokštumą
  const Q = 0.004; // 0,4 cm
  const bucket = new Map();
  const key = (t, dd) => [Math.round(t.n[0]*40), Math.round(t.n[1]*40), Math.round(t.n[2]*40), Math.round(t.d / Q) + dd].join(',');
  for (const t of tris) { const k = key(t, 0); (bucket.get(k) || bucket.set(k, []).get(k)).push(t); }
  const inT = (p, t, eps) => { // p taške trikampyje (barycentric, su paraštėmis -eps)
    const v0 = [t.c[0]-t.a[0], t.c[1]-t.a[1], t.c[2]-t.a[2]], v1 = [t.b[0]-t.a[0], t.b[1]-t.a[1], t.b[2]-t.a[2]], v2 = [p[0]-t.a[0], p[1]-t.a[1], p[2]-t.a[2]];
    const d00 = v0[0]*v0[0]+v0[1]*v0[1]+v0[2]*v0[2], d01 = v0[0]*v1[0]+v0[1]*v1[1]+v0[2]*v1[2], d11 = v1[0]*v1[0]+v1[1]*v1[1]+v1[2]*v1[2], d20 = v2[0]*v0[0]+v2[1]*v0[1]+v2[2]*v0[2], d21 = v2[0]*v1[0]+v2[1]*v1[1]+v2[2]*v1[2];
    const den = d00*d11-d01*d01; if (Math.abs(den) < 1e-14) return false;
    const u = (d11*d20-d01*d21)/den, v = (d00*d21-d01*d20)/den;
    return u > eps && v > eps && u + v < 1 - eps;
  };
  const sample = (t) => [[1/3,1/3],[0.6,0.2],[0.2,0.6],[0.2,0.2]].map(([u, v]) => [t.a[0]+(t.b[0]-t.a[0])*u+(t.c[0]-t.a[0])*v, t.a[1]+(t.b[1]-t.a[1])*u+(t.c[1]-t.a[1])*v, t.a[2]+(t.b[2]-t.a[2])*u+(t.c[2]-t.a[2])*v]);
  const proj = (t) => { const ax = Math.abs(t.n[0]) > Math.abs(t.n[1]) && Math.abs(t.n[0]) > Math.abs(t.n[2]) ? 0 : Math.abs(t.n[1]) > Math.abs(t.n[2]) ? 1 : 2; const k = ax === 0 ? [1, 2] : ax === 1 ? [0, 2] : [0, 1]; return [t.a, t.b, t.c].map((p) => [p[k[0]], p[k[1]]]); };
  const polyArea = (P) => { let s2 = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s2 += a[0]*b[1]-a[1]*b[0]; } return s2 / 2; };
  const clip = (S, C) => { // Sutherland–Hodgman, C išgaubtas
    const ca = polyArea(C) >= 0 ? 1 : -1; let out = S;
    for (let i = 0; i < C.length && out.length; i++) {
      const A = C[i], B = C[(i + 1) % C.length], inp = out; out = [];
      const side = (p) => ca * ((B[0]-A[0])*(p[1]-A[1]) - (B[1]-A[1])*(p[0]-A[0]));
      for (let j = 0; j < inp.length; j++) {
        const P1 = inp[j], P2 = inp[(j + 1) % inp.length], s1 = side(P1), s2 = side(P2);
        if (s1 >= 0) out.push(P1);
        if ((s1 >= 0) !== (s2 >= 0)) { const t = s1 / (s1 - s2); out.push([P1[0] + (P2[0]-P1[0])*t, P1[1] + (P2[1]-P1[1])*t]); }
      }
    }
    return out;
  };
  const overlapPoly = (ta, tb) => clip(proj(ta), proj(tb));
  const rcast = new window.THREE.Raycaster(); rcast.far = 4; const meshes = []; root.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
  const unproj = (t, P2) => { const ax = Math.abs(t.n[0]) > Math.abs(t.n[1]) && Math.abs(t.n[0]) > Math.abs(t.n[2]) ? 0 : Math.abs(t.n[1]) > Math.abs(t.n[2]) ? 1 : 2; const k = ax === 0 ? [1, 2] : ax === 1 ? [0, 2] : [0, 1]; let cx = 0, cy = 0; for (const q of P2) { cx += q[0]; cy += q[1]; } cx /= P2.length; cy /= P2.length; const p = [0, 0, 0]; p[k[0]] = cx; p[k[1]] = cy; p[ax] = (t.d - t.n[k[0]] * cx - t.n[k[1]] * cy) / t.n[ax]; return p; };
  const exposed = (t, P2) => { const p = unproj(t, P2); const o = new window.THREE.Vector3(p[0] + t.n[0] * 0.03, p[1] + t.n[1] * 0.03, p[2] + t.n[2] * 0.03); rcast.set(o, new window.THREE.Vector3(t.n[0], t.n[1], t.n[2])); const hits = rcast.intersectObjects(meshes, false).filter((h) => !h.object.material || !h.object.material.transparent); return !hits.length; };
  const overlapArea = (ta, tb) => { const P = overlapPoly(ta, tb); if (P.length < 3) return 0; const A = Math.abs(polyArea(P)); if (A < 2e-5) return 0; return exposed(ta, P) ? A : 0; };
  const res = new Map(); let total = 0;
  const seen = new Set();
  for (const [k, arr] of bucket) {
    if (arr.length < 2) continue;
    const parts = k.split(',').map(Number);
    // kaimynai: d ±1
    const cand = arr.slice();
    for (const dd of [-1, 1]) { const nk = [parts[0], parts[1], parts[2], parts[3] + dd].join(','); const b2 = bucket.get(nk); if (b2) for (const t of b2) cand.push(t); }
    // O(n²) per grupę, bet su paprasta ribų dėžute
    const bb = (t) => [Math.min(t.a[0],t.b[0],t.c[0]), Math.max(t.a[0],t.b[0],t.c[0]), Math.min(t.a[1],t.b[1],t.c[1]), Math.max(t.a[1],t.b[1],t.c[1]), Math.min(t.a[2],t.b[2],t.c[2]), Math.max(t.a[2],t.b[2],t.c[2])];
    const B = cand.map(bb);
    for (let i = 0; i < arr.length; i++) {
      const ta = arr[i], ia = cand.indexOf(ta), ba = B[ia];
      for (let j = 0; j < cand.length; j++) {
        const tb = cand[j]; if (tb === ta) continue;
        if (tb.mat === ta.mat) continue;
        if (ta.po !== tb.po && Math.abs(ta.d - tb.d) < 0.012 && (ta.po || tb.po)) continue; // išspręsta polygonOffset
        if (Math.abs(ta.n[0]*tb.n[0]+ta.n[1]*tb.n[1]+ta.n[2]*tb.n[2]) < 0.995 || ta.n[0]*tb.n[0]+ta.n[1]*tb.n[1]+ta.n[2]*tb.n[2] < 0) continue;
        const bj = B[j];
        if (ba[0] > bj[1] || bj[0] > ba[1] || ba[2] > bj[3] || bj[2] > ba[3] || ba[4] > bj[5] || bj[4] > ba[5]) continue;
        if (Math.abs(ta.d - tb.d) > 0.012) continue; // 1,2 cm
        const pid = ta.o + ':' + tb.o + ':' + Math.round(ta.a[0]*100) + Math.round(ta.a[2]*100) + ':' + Math.round(tb.a[0]*100)+ Math.round(tb.a[2]*100);
        if (seen.has(pid)) continue;
        const ar = overlapArea(ta, tb); if (ar < 2e-5) continue; // > 0,2 cm²
        const hit = 4;
        seen.add(pid); total++;
        const kk = [ta.tag, tb.tag].sort().join(' ⟷ ');
        const r = res.get(kk) || { n: 0, area: 0, ex: null };
        r.n++; r.area += ar * 1e4; if (!r.ex) r.ex = { A: [ta.a,ta.b,ta.c].map((q)=>q.map((v)=>+(v*100).toFixed(1))), B: [tb.a,tb.b,tb.c].map((q)=>q.map((v)=>+(v*100).toFixed(1))), n: ta.n.map((v)=>+v.toFixed(2)), mats: [ta.matName, tb.matName], dd: +((ta.d-tb.d)*100).toFixed(2) };
        res.set(kk, r);
      }
    }
  }
  return { tris: tris.length, total, groups: [...res].map(([k, v]) => ({ k, n: v.n, cm2: Math.round(v.area), ex: v.ex })).sort((a, b) => b.cm2 - a.cm2) };
};
`;
