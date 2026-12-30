/* ================= GRAFIKA-L 8: našumo biudžetas lauke (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE), kitų failų logika nekeičiama – tik kameros sluoksniai (o.layers, kaip i-sklypas.js) ir šviesų matomumas.
 *  1) Kamera už namo kontūro (orbita lauke, vaikščiojimas kieme): nepiešiami
 *     – vidaus baldai / daiktai (stage 'furniture' / 'interior' item), kurie nėra prie kamerai atsuktų išorinių langų (≤ 1,6 m nuo lango),
 *       – pro sienas jų vis tiek nematyti, o pro langus matomi artimiausi;
 *     – angos (langai / durys) fasaduose, nusuktuose nuo kameros (jas užstoja pats namas).
 *     Perskaičiuojama tik pasikeitus kamerai > 0,3 m / 3°; grąžinama įėjus į namą, nuotraukoms (renderPathTraced) ir N.GL_NASUMAS_OFF.
 *  2) „Žema“: šešėlių žemėlapis išjungtas, taškinės / prožektorių šviesos nepiešiamos (savininko reikalavimas ≥ 30 FPS silpname kompiuteryje);
 *     „Vidutinė“ / „Aukšta“ – kaip buvo. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const HID = 30;
  const hide = (o, on) => { if (on) { if (!o.userData.glCull) { o.userData.glCull = o.layers.mask; o.layers.set(HID); } } else if (o.userData.glCull != null) { o.layers.mask = o.userData.glCull; delete o.userData.glCull; } };
  function restoreAll(view) { (view._glCulled || []).forEach((o) => hide(o, false)); view._glCulled = []; }
  /** Išoriniai langai su fasado normale (plano cm), kešuojama iki rebuild. */
  function extWindows(view) {
    if (view._glExtWin) return view._glExtWin;
    const p = view.p, out = [];
    if (p && p.openings && N.levelPolys) {
      const polys = {}; (p.levels || []).forEach((l) => { polys[l.idx] = N.levelPolys(p, l.idx) || []; });
      p.openings.forEach((o) => {
        let best = null;
        (polys[o.level] || []).forEach((pts) => {
          let A = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }
          const sg = A > 0 ? 1 : -1;
          for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], pr = N.G.proj(a, b, [o.x, o.y]); if (!best || pr.d < best.d) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; best = { d: pr.d, n: [dy / L * sg, -dx / L * sg] }; } }
        });
        if (best) out.push({ id: o.id, x: o.x, y: o.y, lvl: o.level, ext: best.d <= 45, n: best.n, win: o.kind === 'window' || /glass|slide/.test(o.type || '') });
      });
    }
    return (view._glExtWin = out);
  }
  function camOutside(view) {
    const p = view.p, c = view.cam.position, x = c.x * 100, y = c.z * 100;
    if (!p || !N.levelPolys) return false;
    if (view.mode === 'walk' && view.walk && view.walk.inside) return false;
    return !(p.levels || []).some((l) => (N.levelPolys(p, l.idx) || []).some((pts) => N.G.inPoly([x, y], pts)));
  }
  function cull(view) {
    const c = view.cam.position, dir = view.cam.getWorldDirection(new T.Vector3());
    const key = [c.x, c.y, c.z].map((v) => Math.round(v / 0.3)).join() + '|' + [dir.x, dir.z].map((v) => Math.round(v * 20)).join() + '|' + (view._glCullRev || 0) + '|' + (view.cutaway ? 1 : 0);
    if (key === view._glCullKey) return;
    view._glCullKey = key;
    restoreAll(view);
    if (N.GL_NASUMAS_OFF || view._glPT || !view.p || view.cutaway || !camOutside(view)) return; // cutaway – stogas nuimtas: vidus matomas iš viršaus, neslepiamas (naujokas R1)
    const W = extWindows(view), cx = c.x * 100, cz = c.z * 100;
    const facing = (w) => w.n[0] * (cx - w.x) + w.n[1] * (cz - w.y) > 0;
    const seen = W.filter((w) => w.ext && w.win && facing(w) && Math.hypot(w.x - cx, w.y - cz) < 1800); // toliau pro langą baldų nesimato
    const byId = new Map(W.map((w) => [w.id, w]));
    const hid = view._glCulled, low = view.gfxLevel === 'low';
    view.root.children.forEach((o) => {
      const u = o.userData || {};
      // Žema: lauke – jokio vidaus (daiktų, grindų / lubų / apdailos) ir dangų perdangų; langai vakare vis tiek švyti
      if (low && ((u.part === 'item' && (u.stage === 'furniture' || u.stage === 'interior')) || (u.stage === 'interior' && /^(floor|ceil|finish|trim|guard)$/.test(u.part || '')) || u.part === 'gl-dangos' || u.part === 'lampHalo' || u.part === 'contactShadow')) { hide(o, true); hid.push(o); return; }
      if (u.part === 'opening' && u.pick && u.pick.id) { const w = byId.get(u.pick.id); if (w && w.ext && !facing(w)) { hide(o, true); hid.push(o); } return; }
      if (u.part === 'item' && (u.stage === 'furniture' || u.stage === 'interior')) {
        // kopijų / objekto centrai (plano cm), kešuojama iki rebuild
        if (!u.glPts || u.glPtsRev !== view._glCullRev) {
          const pts = [];
          if (o.isInstancedMesh) { const m = new T.Matrix4(), v = new T.Vector3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld); pts.push([v.x * 100, v.z * 100]); } }
          else { const b = new T.Box3().setFromObject(o); if (!b.isEmpty()) { const v = b.getCenter(new T.Vector3()); pts.push([v.x * 100, v.z * 100]); } }
          u.glPts = pts; u.glPtsRev = view._glCullRev;
        }
        const lvl = u.level != null ? u.level : null;
        if (!u.glPts.some(([x, y]) => seen.some((w) => (lvl == null || w.lvl === lvl) && Math.hypot(w.x - x, w.y - y) < 180))) { hide(o, true); hid.push(o); }
      }
      if (u.part === 'lampHalo') { hide(o, true); hid.push(o); }
    });
  }
  /* ---------- 3) sklypo daiktų suliejimas pagal medžiagą (Aplinkos / I InstancedMesh su 1–4 kopijomis) ----------
     Originalai lieka scenoje (pasirenkami pele – three.js spindulys visible netikrina), bet nepiešiami (visible = false kas kadrą);
     suliejimas – vienas tinklas kiekvienai medžiagai (+ atributų rinkiniui). Matomumas – pagal originalų ud.viewVis (P _updateVisibility).
     Saugikliai: pasikeitusi originalo matrica / instanceMatrix versija → originalas grąžinamas, persuliejama po 1 s; pažymėtas daiktas,
     vanduo (skWater), lapai (sezonai), instanceColor, masyvinės medžiagos – nesuliejami. */
  function srcOK(o, u) {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || Array.isArray(o.material) || !o.material) return false;
    if (!(u.stage === 'landscape' || u.stage === 'openings' || (u.part && /^det-/.test(u.part)))) return false;
    if (o.isInstancedMesh && (o.count < 1 || o.count > 4 || o.instanceColor)) return false;
    const m = o.material.userData || {};
    if (o.userData.glBushRep) return false;
    if (m.skWater || o.material.transparent || o.isSkinnedMesh || o.morphTargetInfluences) return false; // lapai – leidžiama (sezonas keičia tą pačią medžiagą, augimas – persuliejama)
    return true;
  }
  /** Vidutinė tekstūros spalva (tiesinė), kešuojama – Žemos „plokščiam“ suliejimui. */
  const AVG = new Map();
  function avgTex(t) {
    if (!t) return null; if (AVG.has(t.uuid)) return AVG.get(t.uuid);
    let c = null;
    try { const im = t.image; if (im && (im.width || im.videoWidth)) { const cv = document.createElement('canvas'); cv.width = cv.height = 8; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; c = new T.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, T.SRGBColorSpace); } } catch (e) { c = null; }
    AVG.set(t.uuid, c); return c;
  }
  let FLAT = null, FLAT2 = null;
  const flatMat = () => FLAT || (FLAT = Object.assign(new T.MeshLambertMaterial({ vertexColors: true }), { userData: { cached: true } }));
  /** Medžiagos parašas: vienodų parametrų kopijos (skirtingi objektai) suliejamos su viena atstove. */
  function matSig(m) {
    const t = (x) => (x ? x.uuid : '-'), c = (x) => (x && x.getHexString ? x.getHexString() : '-'), f = (x) => (x == null ? '-' : Math.round(x * 100));
    return [m.type, c(m.color), c(m.emissive), f(m.emissiveIntensity), f(m.roughness), f(m.metalness), t(m.map), t(m.normalMap), t(m.roughnessMap), t(m.aoMap), t(m.emissiveMap), t(m.alphaMap), m.side, m.vertexColors ? 1 : 0, m.alphaTest, m.polygonOffset ? m.polygonOffsetFactor + '/' + m.polygonOffsetUnits : '', m.customProgramCacheKey ? m.customProgramCacheKey() : '', m.userData && m.userData.glTier || ''].join('|');
  }
  const attrKey = (g) => Object.keys(g.attributes).filter((k) => ['position', 'normal', 'uv', 'color'].includes(k)).sort().join(',') + (g.index ? '|i' : '');
  function selId() { try { const s = N.App && (N.App.sel || N.App.selected); return s ? String(s.id || (s.item && s.item.id) || '') : ''; } catch (e) { return ''; } }
  function idsOf(o) { const u = o.userData || {}; return (u.instIds || []).map(String).concat(u.pick && u.pick.id != null ? [String(u.pick.id)] : []); }
  function unmerge(view) {
    (view._glMerged || []).forEach((m) => { view.root.remove(m); m.geometry.dispose(); });
    (view._glMSrc || []).forEach((o) => { o.visible = o.userData.viewVis !== false && !(o.isInstancedMesh && o.count === 0); delete o.userData.glMerged; });
    view._glMerged = []; view._glMSrc = [];
  }
  function merge(view) {
    unmerge(view);
    if (N.GL_NASUMAS_OFF || N.GL_MERGE_OFF || !view.p) return;
    const sel = selId(), groups = new Map(), m4 = new T.Matrix4(), nm = new T.Matrix3();
    view.root.updateMatrixWorld(true);
    const put = (o, top) => {
      if (!srcOK(o, top.userData || {})) return;
      if (sel && (idsOf(o).includes(sel) || idsOf(top).includes(sel))) return;
      const low = view.gfxLevel === 'low', ga = o.geometry.attributes, alpha = o.material.alphaTest > 0 || !!o.material.alphaMap;
      // Kritika K10: katalogo daiktai (d-furn, part 'item') turi savo LOD (arti / toli – kiti tinklai ir matricos): suliejus kartais dingdavo dalis,
      // o kiekvienas kameros judesys keisdavo jų matricas → išsuliejama visa grupė ~1 s (Žemoje kiemas vakare 199–218 kvietimų). Nesuliejami jokiame lygyje.
      if ((o.userData && o.userData.part === 'item') || (top.userData && top.userData.part === 'item')) return;
      // Žema: neskaidrūs – „plokščiai“ (viršūnių spalvos, viena Lambert medžiaga); alfa (tvoros virbai, lapų kortelės) – savo medžiaga
      // tekstūruotos plokščios dangos (įvažiavimas, takai – „zone“): lieka su tekstūra (plokščia spalva atrodė kaip rudas lopas)
      let pave = false; if (low && o.material.map) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, sx = (bb.max.x - bb.min.x) * o.matrixWorld.getMaxScaleOnAxis(), sz = (bb.max.z - bb.min.z) * o.matrixWorld.getMaxScaleOnAxis(), sy = (bb.max.y - bb.min.y) * o.matrixWorld.getMaxScaleOnAxis(); pave = (top.userData || {}).part === 'zone' || (Math.max(sx, sz) >= 2 && sy < 0.4); }
      const k = low && ga.normal && !alpha && !pave ? 'flat|' + (o.geometry.index ? 'i' : 'n') + (o.material.side === T.DoubleSide ? 'd' : '') : matSig(o.material) + '|' + attrKey(o.geometry);
      // e1228 (naujokas R2, R42): suliejama tik tai, kas slepiama kartu – to paties etapo, aukšto ir dalies (P _updateVisibility). Anksčiau 1 aukšto langai
      // buvo suliejami su kiemo daiktais: prieš statybą kabėjo ore tuščiame sklype, o „be stogo“ rūsyje matėsi viršutinio aukšto langai ir durys
      const tu = top.userData || {}, st = tu.stage || '', kv = k + '||' + st + (/^(ground|landscape)?$/.test(st) ? '' : '|' + (tu.level == null ? '' : tu.level) + '|' + (tu.part || '')) + (tu.part === 'det-pots' ? '|det-pots' : ''); // vazonai statybos metu slepiami atskirai
      if (!groups.has(kv)) { const L = []; if (k.startsWith('flat|')) L.flat = true; groups.set(kv, L); }
      o.userData.glTop = top; groups.get(kv).push(o);
    };
    view.root.children.forEach((c) => {
      if (c.isMesh) put(c, c);
      else if (c.userData && (c.userData.part === 'opening' || c.userData.stage === 'landscape')) c.traverse((d) => { if (d !== c && d.isMesh && !d.isInstancedMesh) put(d, c); });
    });
    groups.forEach((list) => {
      if (list.length < 2) return; // vienas – nėra ką sulieti
      const flat = view.gfxLevel === 'low' && list.flat === true;
      const keys = flat ? ['position', 'normal', 'color'] : attrKey(list[0].geometry).split('|')[0].split(','), idx = list[0].geometry.index != null;
      const sizeOf = (k) => (k === 'uv' ? 2 : 3);
      const parts = []; let nv = 0, ni = 0;
      list.forEach((o) => { const g = o.geometry, n = o.isInstancedMesh ? o.count : 1; for (let i = 0; i < n; i++) { parts.push([o, i]); nv += g.attributes.position.count; ni += idx ? g.index.count : 0; } });
      if (nv > 400000) return;
      const A = {}; keys.forEach((k) => { A[k] = new Float32Array(nv * sizeOf(k)); });
      const I = idx ? new Uint32Array(ni) : null; let vo = 0, io = 0;
      const v3 = new T.Vector3();
      parts.forEach(([o, i]) => {
        const g = o.geometry, n = g.attributes.position.count;
        m4.copy(o.matrixWorld); if (o.isInstancedMesh) { const im = new T.Matrix4(); o.getMatrixAt(i, im); m4.multiply(im); }
        nm.getNormalMatrix(m4);
        // Žema: medžiagos spalva × vidutinė tekstūros spalva × (viršūnių spalva) → viršūnių spalva
        let fc = null;
        if (flat) { const mt = o.material; fc = (mt.color ? mt.color.clone() : new T.Color(1, 1, 1)); const av = avgTex(mt.map); if (av) fc.multiply(av); if (mt.emissive && mt.emissiveIntensity) fc.add(mt.emissive.clone().multiplyScalar(Math.min(1, mt.emissiveIntensity) * 0.5)); }
        keys.forEach((k) => {
          const a = g.attributes[k], s2 = sizeOf(k), dst = A[k];
          if (flat && k === 'color') { const vc = g.attributes.color && o.material.vertexColors ? g.attributes.color : null; for (let j = 0; j < n; j++) { dst[(vo + j) * 3] = fc.r * (vc ? vc.getX(j) : 1); dst[(vo + j) * 3 + 1] = fc.g * (vc ? vc.getY(j) : 1); dst[(vo + j) * 3 + 2] = fc.b * (vc ? vc.getZ(j) : 1); } return; }
          for (let j = 0; j < n; j++) {
            if (k === 'position') { v3.fromBufferAttribute(a, j).applyMatrix4(m4); dst[(vo + j) * 3] = v3.x; dst[(vo + j) * 3 + 1] = v3.y; dst[(vo + j) * 3 + 2] = v3.z; }
            else if (k === 'normal') { v3.fromBufferAttribute(a, j).applyMatrix3(nm).normalize(); dst[(vo + j) * 3] = v3.x; dst[(vo + j) * 3 + 1] = v3.y; dst[(vo + j) * 3 + 2] = v3.z; }
            else for (let c = 0; c < s2; c++) dst[(vo + j) * s2 + c] = a.getComponent(j, c);
          }
        });
        if (idx) { const ix = g.index; for (let j = 0; j < ix.count; j++) I[io + j] = ix.getX(j) + vo; io += ix.count; }
        vo += n;
      });
      const mg = new T.BufferGeometry(); keys.forEach((k) => mg.setAttribute(k, new T.BufferAttribute(A[k], sizeOf(k)))); if (I) mg.setIndex(new T.BufferAttribute(I, 1));
      mg.computeBoundingSphere();
      const flat2 = () => FLAT2 || (FLAT2 = Object.assign(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { userData: { cached: true } }));
      const mm = new T.Mesh(mg, flat ? (list[0].material.side === T.DoubleSide ? flat2() : flatMat()) : list[0].material);
      mm.castShadow = list.some((o) => o.castShadow); mm.receiveShadow = list.some((o) => o.receiveShadow); mm.matrixAutoUpdate = false; mm.raycast = () => {};
      Object.assign(mm.userData, { stage: (list[0].userData.glTop || list[0]).userData.stage || 'landscape', part: 'gl-merged', glL: 1, noPick: true, src: list.length });
      view.root.add(mm); view._glMerged.push(mm);
      list.forEach((o) => { o.userData.glMerged = mm; o.userData.glVer = o.isInstancedMesh ? o.instanceMatrix.version : 0; o.userData.glMat = o.matrixWorld.clone(); o.visible = false; view._glMSrc.push(o); });
      mm.userData.srcList = list;
    });
    view._glMergeInfo = { merged: view._glMerged.length, sources: view._glMSrc.length };
  }
  /** Kas kadrą: originalai nepiešiami, suliejimo matomumas pagal jų viewVis; pakitusios matricos ar pažymėjimas – persuliejama. */
  function mergeTick(view, now) {
    if (!view._glMerged) return;
    let dirty = false;
    const sel = selId(); if (sel !== view._glSel) { view._glSel = sel; dirty = true; }
    view._glMerged.forEach((mm) => {
      const L = mm.userData.srcList || [];
      mm.visible = L.some((o) => { const t = o.userData.glTop; return t && t !== o ? t.visible : o.userData.viewVis !== false; });
      L.forEach((o) => {
        if ((o.isInstancedMesh && o.instanceMatrix.version !== o.userData.glVer) || (o.parent && !o.matrixWorld.equals(o.userData.glMat))) dirty = true;
        o.visible = false;
      });
    });
    if (dirty) { unmerge(view); view._glMergeAt = now + 1000; }
    if (view._glMergeAt && now > view._glMergeAt) { view._glMergeAt = 0; merge(view); }
  }
  /* Kritika K10 (2026-12-23): GV „vidus iš lauko“ (e3-gv-vidus.js _gvOutList) kartais įtraukdavo LAUKO daiktus (šilumos siurblys, kepsninė prie
     fasado) – priartėjus korpusai dingdavo (liko kojelės / šešėlis). Lauko daiktai (def.outdoor arba ne vidaus patalpoje) iš sąrašo pašalinami. */
  { const gol = P._gvOutList; if (typeof gol === 'function') P._gvOutList = function () {
    const r = gol.apply(this, arguments);
    try {
      // GV sąrašą papildo vėliau (push į tą patį masyvą) – tikrinama kiekvieną kartą, kai pasikeitė ilgis; objekto sprendimas kešuojamas
      const now = performance.now();
      if (r && r.list && (r._glLen !== r.list.length || now - (r._glT || 0) > 2000)) {
        r._glT = now;
        const p = this.p, byId = new Map((p.items || []).map((i) => [String(i.id), i]));
        const outdoor = (it) => { const d = N.ITEMS && N.ITEMS[it.cat]; if (d && d.outdoor) return true; return !p.rooms.some((q) => q.level === it.level && !N.isOutdoor(q) && q.pts && N.G.inPoly([it.x, it.y], q.pts)); };
        const isOut = (o) => { const u = o.userData || {}; const ids = (u.instIds || []).concat(u.pick && u.pick.id != null ? [u.pick.id] : []).map(String); return ids.some((id) => { const it = byId.get(id); return it && outdoor(it); }); };
        for (let i = r.list.length - 1; i >= 0; i--) if (r.list[i] && r.list[i].o && isOut(r.list[i].o)) r.list.splice(i, 1);
        r._glLen = r.list.length;
      }
    } catch (e) { if (!this._glOutErr) { this._glOutErr = 1; console.warn('GRAFIKA-L K10', e); } }
    return r;
  }; }
  const al0 = P._applyLevel;
  if (al0) P._applyLevel = function () { const r = al0.apply(this, arguments); try { if (this._glMerged) { unmerge(this); this._glMergeAt = performance.now() + 300; } this._glCullKey = null; } catch (e) { /* */ } return r; };
  /** Žema: be šešėlių žemėlapio ir be taškinių / prožektorių šviesų. */
  function lowLights(view) {
    const low = view.gfxLevel === 'low' && !N.GL_NASUMAS_OFF && camOutside(view), r = view.renderer; // P (vartai 21): tik lauke – viduje Žemoje lieka saulės dėmės (šešėliai) ir šviestuvai
    if (r && r.shadowMap.enabled === low) { r.shadowMap.enabled = !low; if (view._recompile) view._recompile(); }
    view.scene.traverse((o) => { if (o.isPointLight || o.isSpotLight) { if (low) { if (o.visible) { o.visible = false; o.userData.glLowHid = true; } } else if (o.userData.glLowHid) { o.visible = true; delete o.userData.glLowHid; } } });
  }
  P._prepScene = function () { lowLights(this); }; // prieš ruošiant šešėliuokles (a-pbr.js) – šviesos jau tokios, kokios bus kadre
  const _rebuild = P.rebuild;
  P.rebuild = function (...a) {
    this._glCulled = []; this._glExtWin = null; this._glCullKey = null; this._glCullRev = (this._glCullRev || 0) + 1; this._glMerged = []; this._glMSrc = [];
    const r = _rebuild.apply(this, a);
    try { this._glMergeAt = performance.now() + 300; } catch (e) { /* */ } // suliejama po rebuild (kai kiti sluoksniai baigė)
    return r;
  };
  if (N.Site3D && N.Site3D.setTime) { const st0 = N.Site3D.setTime; N.Site3D.setTime = function (view) { try { unmerge(view); } catch (e) { /* */ } const r = st0.apply(this, arguments); if (view) view._glMergeAt = performance.now() + 500; return r; }; }
  const pt0 = P.renderPathTraced;
  if (pt0) P.renderPathTraced = async function () { restoreAll(this); unmerge(this); this._glCullKey = null; this._glPT = true; try { return await pt0.apply(this, arguments); } finally { this._glPT = false; this._glMergeAt = performance.now() + 500; } };
  N.GL = N.GL || { hooks: [] };
  N.GL.hooks = N.GL.hooks || [];
  /* Suliejimo originalai nepiešiami (visible = false), o e-view spindulys nematomus praleidžia – iš lauko spustelėjus langą buvo
     pažymima patalpa už jo. Spustelėjimo metu originalai trumpam matomi (suliejimo tinklas spindulio negaudo). */
  ['_pickAt', '_ray'].forEach((k) => {
    const f0 = P[k]; if (!f0) return;
    P[k] = function () {
      const src = (this._glMSrc || []).filter((o) => !o.visible && o.userData.viewVis !== false && !(o.isInstancedMesh && o.count === 0));
      src.forEach((o) => { o.visible = true; });
      try { return f0.apply(this, arguments); } finally { src.forEach((o) => { o.visible = false; }); }
    };
  });
  N.GL.hooks.push((view, now) => { if (!view._glCulled) view._glCulled = []; try { lowLights(view); cull(view); mergeTick(view, now); } catch (e) { console.error('GRAFIKA-L našumas', e); } });
  N.GL.nasumas = { cull, restoreAll, lowLights, merge, unmerge };
})();
