/* KOKYBĖ 1: visi šablonai (N.TEMPLATES ∪ N.TplPlus.all(), 323) – atidarius be priekaištų.
   Tikrinama kiekvienam šablonui:
   (a) konsolėje nėra klaidų ir įspėjimų (pageerror, console.error, console.warn, HTTP ≥ 400) – kritika K4, A19;
   (b) normų patikra be klaidų ir įspėjimų (N.Norms.check) – kritika K3, B1;
   (c) visi kambariai, lauko zonos ir daiktai – sklype (p.site) – kritika K1;
   (d) baldai neišlenda per sienas ir neužstoja durų (plano geometrija: N.itemDims + G.itemPts prieš N.levelGeom sienas) – A9;
   (e) baldai neišlenda per stogą (3D: spindulys aukštyn nuo baldo į stogo tinklelius) – B2;
   (f) virš kiekvieno viršutinio aukšto kambario yra stogas ar perdanga (spindulys aukštyn) – L1 „pusė namo be stogo“;
   (g) nėra sutampančių plokštumų (z-fighting): du skirtingi nepermatomi tinkleliai toje pačioje plokštumoje (≤ 1,5 mm),
       persidengimas ≥ 0,02 m² – tik kas 4-tam šablonui greitoje versijoje (brangu).
   Greitai (numatyta): 36 šablonai tolygiai iš sąrašo (~1,5 min). Visi: KOKYBE_VISI=1 node tests/kokybe-sablonai.js (~8 min).
   Paskutinė eilutė: „KOKYBE-SABLONAI: OK n/n“ arba „KRENTA …“ su sritimis. Detalės – $OUT/kokybe-sablonai.json (numatyta /tmp/namas-test-out). */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-sablonai');
const QUICK = L.GREITAI ? 16 : 36, ZF_EVERY = L.VISI ? 3 : 4, MAXEX = 6;

// Naršyklės pusė: vieno šablono statinės patikros (b–g)
const PAGE_CHECK = (zf) => {
  const p = N.App.p, G = N.G, v = N.App.v3, T = window.THREE;
  const out = { norms: [], site: [], wall: [], door: [], roof: [], noRoof: [], zf: [] };
  // (b) normos
  try { (N.Norms.check(p) || []).forEach((n) => { if (n.severity === 'klaida' || n.severity === 'įspėjimas') out.norms.push(n.severity[0] + ':' + (n.code || '?') + ' ' + String(n.title || '').slice(0, 70)); }); } catch (e) { out.norms.push('EXC ' + e.message); }
  // (c) sklypas
  const s = p.site || {}, tol = 2;
  if (s.w && s.d) {
    const inS = (q) => q[0] >= s.x - tol && q[0] <= s.x + s.w + tol && q[1] >= s.y - tol && q[1] <= s.y + s.d + tol;
    p.rooms.forEach((r) => { const bad = r.pts.filter((q) => !inS(q)); if (bad.length) out.site.push(`kambarys „${r.name || r.type}“ (${r.level}) ${bad.length} tšk. už sklypo`); });
    p.items.forEach((it) => { if (it.x != null && !inS([it.x, it.y])) out.site.push(`daiktas ${it.cat} (${it.level}) už sklypo`); });
  }
  // (d) baldai per sienas / prieš duris
  const isStairs = (it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs;
  const geoms = {};
  const gl = (li) => geoms[li] || (geoms[li] = N.levelGeom(p, li));
  for (const it of p.items) {
    const def = N.ITEMS[it.cat];
    if (!def || isStairs(it) || it.x == null) continue;
    const g = gl(it.level); if (!g) continue;
    const inside = g.rooms.some((r) => !N.isOutdoor(r) && G.inPoly([it.x, it.y], r.pts));
    if (!inside) continue; // lauko daiktai (augalai ir pan.)
    const dm = N.itemDims(it); if (!dm || !(dm.w > 0) || !(dm.d > 0)) continue;
    const pts = G.itemPts(it, Math.max(1, dm.w - 6), Math.max(1, dm.d - 6)); // 3 cm leidžiama prigludti
    const smp = [[it.x, it.y]];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let k = 0; k < 4; k++) smp.push([a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4]); }
    let hit = null;
    for (const w of g.walls) {
      if (w.kind === 'fence') continue;
      const Lw = G.dist(w.a, w.b); if (Lw < 1) continue;
      for (const q of smp) {
        const pr = G.proj(w.a, w.b, q), t = pr.t * Lw;
        if (pr.d < (w.t || 10) / 2 - 0.5 && t > 1 && t < Lw - 1) {
          const door = g.openings.find((at) => at.wall === w && at.o.kind === 'door' && Math.abs(at.along - t) < (at.o.w || 90) / 2);
          hit = { door: !!door, w: w.t }; break;
        }
      }
      if (hit) break;
    }
    if (hit) (hit.door ? out.door : out.wall).push(`${it.cat} (${it.level}) [${Math.round(it.x)};${Math.round(it.y)}]`);
  }
  // (e, f) stogas
  if (v && T && v.root) {
    const roofM = [];
    // stogo plokštumos; ploni elementai (latakai, lietvamzdžiai, kraigo juostos < 0,6 m pločio) – ne stogas, jų nelaikome
    const bx = new T.Box3();
    v.root.children.forEach((o) => { if ((o.userData.stage === 'roof' || o.userData.part === 'roof' || o.userData.part === 'exproof') && o.visible !== false) o.traverse((m) => { if (!m.isMesh) return; bx.setFromObject(m); if (Math.min(bx.max.x - bx.min.x, bx.max.z - bx.min.z) >= 0.6) roofM.push(m); }); });
    const coverM = roofM.slice();
    v.root.children.forEach((o) => { const st = String(o.userData.stage || ''); if (st.startsWith('slab:') || o.userData.part === 'ceil') o.traverse((m) => { if (m.isMesh) coverM.push(m); }); });
    const rc = new T.Raycaster(), dn = new T.Vector3(0, -1, 0);
    const vis = (o) => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
    if (roofM.length) {
      // baldų dėžės: paprasti tinkleliai ir InstancedMesh egzemplioriai (userData.instIds) – sujungiami pagal daikto id
      const boxes = new Map(), tmp = new T.Box3(), M4 = new T.Matrix4();
      const add = (id, b) => { const o = boxes.get(id); if (o) o.union(b); else boxes.set(id, b.clone()); };
      v.root.traverse((o) => {
        if (!o.isMesh || !vis(o)) return;
        if (o.isInstancedMesh && o.userData.instIds) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          o.updateWorldMatrix(true, false);
          for (let i = 0; i < o.count; i++) { const id = o.userData.instIds[i]; if (id == null) continue; o.getMatrixAt(i, M4); M4.premultiply(o.matrixWorld); add(id, tmp.copy(o.geometry.boundingBox).applyMatrix4(M4)); }
        } else {
          let pk = null; for (let x = o; x && x !== v.root && !pk; x = x.parent) pk = x.userData && x.userData.pick;
          if (pk && pk.kind === 'item') add(pk.id, tmp.setFromObject(o));
        }
      });
      out.itemBoxes = boxes.size;
      for (const [id, box] of boxes) {
        const it = p.items.find((x) => x.id === id); if (!it || isStairs(it)) continue;
        const g = gl(it.level); if (!g || !g.rooms.some((r) => !N.isOutdoor(r) && G.inPoly([it.x, it.y], r.pts))) continue;
        if (box.isEmpty()) continue;
        const sx = (box.max.x - box.min.x) * 0.3, sz = (box.max.z - box.min.z) * 0.3, cx = (box.max.x + box.min.x) / 2, cz = (box.max.z + box.min.z) / 2;
        let worst = 0;
        for (const [dx, dz] of [[0, 0], [-sx, -sz], [sx, -sz], [-sx, sz], [sx, sz]]) {
          // spindulys iš viršaus žemyn: pirmas stogo paviršius (vienpusės plokštumos matomos tik iš viršaus)
          rc.set(new T.Vector3(cx + dx, box.max.y + 40, cz + dz), dn); rc.far = 80;
          const h = rc.intersectObjects(roofM, false).find((x) => x.point.y > box.min.y + 0.05 && (!x.face || x.face.normal.clone().transformDirection(x.object.matrixWorld).y > 0.2));
          if (h) worst = Math.max(worst, box.max.y - h.point.y);
        }
        if (worst > 0.03) out.roof.push(`${it.cat} (${it.level}) +${Math.round(worst * 100)} cm`);
      }
    }
    // (f) kiekvienas aukščiausio aukšto (virš to taško) kambarys turi dangą
    const top = Math.max(...p.levels.map((l) => l.idx));
    p.rooms.filter((r) => !N.isOutdoor(r) && !N.isSpace(r) && r.level >= 0 && r.pts.length >= 3).forEach((r) => {
      const higher = p.rooms.some((q) => q.level > r.level && !N.isOutdoor(q) && G.inPoly(G.centroid(r.pts), q.pts));
      if (higher) return;
      let c = G.centroid(r.pts); if (!G.inPoly(c, r.pts)) return;
      const z = N.levelZ(p, r.level) / 100 + 0.5;
      rc.set(new T.Vector3(c[0] / 100, z + 60, c[1] / 100), dn); rc.far = 60;
      if (!rc.intersectObjects(coverM, false).some((x) => x.point.y > z)) out.noRoof.push(`„${r.name || r.type}“ (${r.level}${r.level === top ? ', viršus' : ''})`);
    });
  }
  // (g) z-fighting
  if (zf && v && T) {
    const groups = new Map(); // plokštumos raktas → [{mesh, tris}]
    const vis = (o) => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
    const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), n = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
    let tri = 0;
    v.root.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || !m.geometry || !vis(m) || m.userData.fig) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      if (mats.some((x) => !x || x.transparent || x.depthWrite === false || x.polygonOffset || x.colorWrite === false || x.visible === false)) return;
      const pos = m.geometry.attributes.position; if (!pos) return;
      const idx = m.geometry.index, nt = idx ? idx.count / 3 : pos.count / 3;
      if (nt > 20000) return;
      m.updateWorldMatrix(true, false);
      const W = m.matrixWorld;
      for (let i = 0; i < nt; i++) {
        const a = idx ? idx.getX(i * 3) : i * 3, b = idx ? idx.getX(i * 3 + 1) : i * 3 + 1, c = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
        va.fromBufferAttribute(pos, a).applyMatrix4(W); vb.fromBufferAttribute(pos, b).applyMatrix4(W); vc.fromBufferAttribute(pos, c).applyMatrix4(W);
        e1.subVectors(vb, va); e2.subVectors(vc, va); n.crossVectors(e1, e2);
        const ar = n.length() / 2; if (ar < 0.002) continue; // < 20 cm² trikampiai nereikšmingi
        n.normalize();
        // tik ašinės plokštumos (grindys, lubos, sienos) – ten z-fighting dažniausias ir pigiai tikrinamas
        const ax = Math.abs(n.x) > 0.999 ? 0 : Math.abs(n.y) > 0.999 ? 1 : Math.abs(n.z) > 0.999 ? 2 : -1;
        if (ax < 0) continue;
        const sg = (ax === 0 ? n.x : ax === 1 ? n.y : n.z) > 0 ? 1 : -1;
        const d = ax === 0 ? va.x : ax === 1 ? va.y : va.z;
        const u = (P) => (ax === 0 ? [P.y, P.z] : ax === 1 ? [P.x, P.z] : [P.x, P.y]);
        const key = ax + ':' + sg + ':' + Math.round(d / 0.003);
        let L = groups.get(key); if (!L) groups.set(key, (L = []));
        L.push({ m, d, t: [u(va), u(vb), u(vc)] });
        tri++;
      }
    });
    const inTri = (q, t) => { const s = (a, b) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); const d1 = s(t[0], t[1]), d2 = s(t[1], t[2]), d3 = s(t[2], t[0]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
    const seen = new Set();
    for (const [key, L0] of groups) {
      const [ax, sg, kb] = key.split(':');
      const L = L0.concat(groups.get(ax + ':' + sg + ':' + (+kb + 1)) || []);
      const ms = [...new Set(L.map((x) => x.m))]; if (ms.length < 2) continue;
      // tinklelis 10 cm: kiek langelių dengia ≥ 2 skirtingi tinkleliai (|Δd| ≤ 1,5 mm)
      const cell = new Map();
      for (const x of L) {
        const xs = x.t.map((q) => q[0]), ys = x.t.map((q) => q[1]);
        const x0 = Math.ceil(Math.min(...xs) / 0.1), x1 = Math.floor(Math.max(...xs) / 0.1), y0 = Math.ceil(Math.min(...ys) / 0.1), y1 = Math.floor(Math.max(...ys) / 0.1);
        if ((x1 - x0) * (y1 - y0) > 40000) continue;
        for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
          const q = [i * 0.1 + 0.0137, j * 0.1 + 0.0071]; // nedidelis poslinkis – ne ant kraštinių
          if (!inTri(q, x.t)) continue;
          const k = i + ',' + j; const c = cell.get(k);
          if (!c) cell.set(k, [x]); else if (!c.some((y) => y.m === x.m)) c.push(x);
        }
      }
      const pairs = new Map();
      for (const c of cell.values()) {
        if (c.length < 2) continue;
        for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
          if (Math.abs(c[i].d - c[j].d) > 0.0015) continue;
          const a = c[i].m, b = c[j].m;
          const k = a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id;
          pairs.set(k, (pairs.get(k) || { a, b, n: 0 })); pairs.get(k).n++;
        }
      }
      for (const [k, pr] of pairs) {
        if (pr.n < 2 || seen.has(k)) continue; // ≥ 0,02 m²
        seen.add(k);
        const nm = (o) => { let s = ''; for (let x = o; x && x !== v.root; x = x.parent) { const u = x.userData || {}; if (u.stage || u.part) { s = (u.stage || '') + '/' + (u.part || ''); break; } } return s + (o.name ? ':' + o.name : '') + (o.material && o.material.name ? '[' + o.material.name + ']' : ''); };
        out.zf.push(`${'xyz'[ax]}=${L0[0].d.toFixed(3)} m ${nm(pr.a)} ↔ ${nm(pr.b)} ${(pr.n / 100).toFixed(2)} m²`);
      }
    }
    out.zfTri = tri;
  }
  return out;
};

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  A.log.ctx = 'įkėlimas';
  const loadErr = A.log.err.length, loadWarn = A.log.warn.length;
  R.chk(!loadErr, 'programos įkėlimas – be konsolės klaidų', 'P', A.log.err.slice(0, 3));
  R.chk(!loadWarn, 'programos įkėlimas – be konsolės įspėjimų', 'P', A.log.warn.slice(0, 3));
  const all = await A.pg.evaluate(() => { const s = new Set(), o = []; N.TEMPLATES.concat(N.TplPlus.all()).forEach((t) => { if (!s.has(t.id)) { s.add(t.id); o.push({ id: t.id, name: t.name || t.title || t.id }); } }); return o; });
  R.chk(all.length >= 300, `šablonų ≥ 300 (yra ${all.length})`, 'P');
  let list = all;
  if (!L.VISI) { const st = all.length / QUICK; list = []; for (let i = 0; i < QUICK; i++) list.push(all[Math.floor(i * st)]); }
  const agg = { err: [], warn: [], norms: [], site: [], wall: [], door: [], roof: [], noRoof: [], zf: [] };
  const codes = {};
  let zfN = 0, zfTri = 0;
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    const e0 = A.log.err.length, w0 = A.log.warn.length;
    A.log.ctx = t.id;
    await L.openTpl(A.pg, t.id);
    const zf = i % ZF_EVERY === 0;
    let r;
    try { r = await A.pg.evaluate(PAGE_CHECK, zf); } catch (e) { r = null; agg.err.push(`${t.id}: patikra lūžo ${e.message.slice(0, 200)}`); }
    A.log.err.slice(e0).forEach((x) => agg.err.push(x));
    A.log.warn.slice(w0).forEach((x) => agg.warn.push(x));
    if (!r) continue;
    if (zf) { zfN++; zfTri += r.zfTri || 0; }
    for (const k of ['norms', 'site', 'wall', 'door', 'roof', 'noRoof', 'zf']) if (r[k].length) agg[k].push({ id: t.id, n: r[k].length, ex: r[k].slice(0, 3) });
    r.norms.forEach((x) => { const c = x.split(' ')[0]; codes[c] = (codes[c] || 0) + 1; });
  }
  const n = list.length;
  const fmt = (L) => L.slice(0, MAXEX).map((x) => `${x.id}: ${x.ex.join('; ')}${x.n > 3 ? ' (+' + (x.n - 3) + ')' : ''}`).join(' | ');
  const uniq = (L) => [...new Set(L.map((x) => x.replace(/^\[[^\]]*\] /, '')))];
  R.chk(!agg.err.length, `(a) atidarant ${n} šablonų – 0 konsolės klaidų (yra ${agg.err.length})`, 'P', uniq(agg.err).slice(0, 4).join(' | '));
  R.chk(!agg.warn.length, `(a) atidarant ${n} šablonų – 0 konsolės įspėjimų (yra ${agg.warn.length})`, 'P', uniq(agg.warn).slice(0, 4).join(' | '));
  R.chk(!agg.norms.length, `(b) normų klaidos / įspėjimai: ${agg.norms.length} iš ${n} šablonų`, 'P', Object.entries(codes).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + '×' + v).join(', ') + ' | ' + fmt(agg.norms));
  R.chk(!agg.site.length, `(c) kambariai ir daiktai sklype: pažeista ${agg.site.length} iš ${n}`, 'P', fmt(agg.site));
  R.chk(!agg.wall.length, `(d) baldai neišlenda per sienas: pažeista ${agg.wall.length} iš ${n}`, 'I', fmt(agg.wall));
  R.chk(!agg.door.length, `(d) baldai neužstoja durų: pažeista ${agg.door.length} iš ${n}`, 'I', fmt(agg.door));
  R.chk(!agg.roof.length, `(e) baldai neišlenda per stogą: pažeista ${agg.roof.length} iš ${n}`, 'I', fmt(agg.roof));
  R.chk(!agg.noRoof.length, `(f) virš kiekvieno kambario stogas ar perdanga: pažeista ${agg.noRoof.length} iš ${n}`, 'X', fmt(agg.noRoof));
  R.chk(!agg.zf.length, `(g) z-fighting: sutampančios plokštumos ${agg.zf.length} iš ${zfN} šablonų (${zfTri} trikampių)`, 'P', fmt(agg.zf));
  console.log(`šablonų ${n}${L.VISI ? ' (visi)' : ' (greitai; visi – KOKYBE_VISI=1)'}, ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-SABLONAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
