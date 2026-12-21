  /* ================= APDAILA (A): planarinis atspindys blizgioms (epoksidinėms) grindims =================
     a-pbr.js fabPhysical: grindų medžiagos su userData.apMirror gauna šešėliuoklės priedą, kuris maišo atspindžio tekstūrą (N.apRefl).
     Čia – atspindžio pasas prieš pagrindinį piešimą (View3D._renderMain apvyniojimas): scena piešiama iš kameros, atspindėtos per grindų plokštumą
     (kaip three.js Reflector, įstrižas artimasis pjūvis – po grindimis esanti geometrija nepatenka), pusės raiškos HDR tekstūra.
     Žema kokybė – pasas išjungtas (lieka saulės / šviestuvo specular dėmė ir aplinkos žemėlapis). Pasas vyksta tik kai matoma tokia grindų dalis. */
  (function () {
    const R = N.apRefl;
    if (!R) return;
    let rt = null, vcam = null;
    const nrm = new T.Vector3(0, 1, 0), rwp = new T.Vector3(), cwp = new T.Vector3(), rot = new T.Matrix4(), look = new T.Vector3(), view = new T.Vector3(), tgt = new T.Vector3();
    const plane = new T.Plane(), clip = new T.Vector4(), qv = new T.Vector4(), fr = new T.Frustum(), pm = new T.Matrix4();
    const visibleDeep = (o) => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
    function pass(v) {
      const lv = v.gfxLevel;
      if (lv !== 'high' || !v.renderer || !v.scene || !v.cam || v._apMirrorOff) { R.on.value = 0; return; }
      const now = performance.now();
      if (!v._apM || now - (v._apMT || 0) > 700) { // glossy grindų tinkleliai (retai perskaičiuojama)
        v._apMT = now; v._apM = [];
        v.root.traverse((m) => { if (m.isMesh && m.material && m.material.userData && m.material.userData.apMirror) { if (!m.userData.apBB) m.userData.apBB = new T.Box3().setFromObject(m); if (!m.material.onBeforeCompile.apMirror) { N.apMirrorShader(m.material); m.material.needsUpdate = true; } /* finMat / clone() nekopijuoja onBeforeCompile */ v._apM.push(m); } });
      }
      const list = v._apM;
      for (const m of list) { const u = m.material.userData.apRepU; if (u && m.material.map) u.value = m.material.map.repeat.x; }
      if (!list.length) { R.on.value = 0; return; }
      v.cam.updateMatrixWorld();
      cwp.setFromMatrixPosition(v.cam.matrixWorld);
      pm.multiplyMatrices(v.cam.projectionMatrix, v.cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
      let y = -1e9;
      for (const m of list) { const bb = m.userData.apBB, top = bb.max.y; if (top <= cwp.y - 0.05 && top > y && visibleDeep(m) && fr.intersectsBox(bb)) y = top; }
      if (y < -1e8) { R.on.value = 0; return; }
      const r = v.renderer, size = r.getDrawingBufferSize(new T.Vector2()), k = 0.45, W = Math.max(64, Math.round(size.x * k)), H = Math.max(64, Math.round(size.y * k));
      if (!rt || rt.width !== W || rt.height !== H) {
        if (rt) { rt.dispose(); if (rt.depthTexture) rt.depthTexture.dispose(); }
        const dt = new T.DepthTexture(W, H); dt.type = T.UnsignedIntType; dt.minFilter = dt.magFilter = T.NearestFilter;
        rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: true, depthTexture: dt, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
      }
      // taupymas: stovint (kamera nepasikeitė) atspindys nebeperpiešiamas (tik kas 1,5 s – judantys objektai); judant – kas antrą kadrą (atspindys vėluoja 1 kadrą)
      const me = v.cam.matrixWorld.elements; let same = !!v._apLast; if (same) for (let i = 0; i < 16; i++) if (Math.abs(me[i] - v._apLast[i]) > 1e-5) { same = false; break; }
      v._apF = (v._apF || 0) + 1;
      if (rt && R.tex.value === rt.texture && R.on.value === 1 && Math.abs(R.y.value - y) < 1e-6 && ((same && now - (v._apT || 0) < 1500) || (!same && (v._apF & 1)))) return;
      v._apLast = Array.from(me); v._apT = now;
      if (!vcam) vcam = new T.PerspectiveCamera();
      rwp.set(0, y - 0.002, 0);
      rot.extractRotation(v.cam.matrixWorld);
      view.subVectors(rwp, cwp); view.reflect(nrm).negate().add(rwp);
      look.set(0, 0, -1).applyMatrix4(rot).add(cwp);
      tgt.subVectors(rwp, look); tgt.reflect(nrm).negate().add(rwp);
      vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(nrm); vcam.lookAt(tgt);
      // platesnis matymo laukas (×1,25) – atspindys nenutrūksta ties kadro riba; tekstūros matrica skaičiuojama pagal tą pačią projekciją
      vcam.aspect = v.cam.aspect; vcam.fov = Math.min(120, v.cam.fov * 1.25); vcam.far = v.cam.far; vcam.near = v.cam.near; vcam.updateProjectionMatrix(); vcam.updateMatrixWorld();
      R.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
      plane.setFromNormalAndCoplanarPoint(nrm, rwp); plane.applyMatrix4(vcam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = vcam.projectionMatrix.elements;
      qv.x = (Math.sign(clip.x) + e[8]) / e[0]; qv.y = (Math.sign(clip.y) + e[9]) / e[5]; qv.z = -1; qv.w = (1 + e[10]) / e[14];
      clip.multiplyScalar(2 / clip.dot(qv));
      if (!window.__apNoObl) { e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w; }
      R.e10.value = e[10]; R.e14.value = e[14]; R.dep.value = rt.depthTexture;
      // piešiame: glossy grindys paslėptos (kad nematytų savęs), šešėlių žemėlapiai nebeperskaičiuojami
      const hid = []; for (const m of list) if (m.visible) { m.visible = false; hid.push(m); }
      if (window.__apHideCeilItems) v.root.traverse((m) => { if (m.userData && m.userData.ceilingItem && m.visible) { m.visible = false; hid.push(m); } });
      const dbl = [];
      const fg = v._fig, fgv = fg && fg.visible; if (fg && v.camType !== 'third') fg.visible = false; // pirmu asmeniu figūra (kamera jos viduje) atspindyje būtų tamsi dėmė po kamera
      const prev = r.getRenderTarget(), sa = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate;
      r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false;
      const cc0 = r.getClearColor(new T.Color()), ca0 = r.getClearAlpha(); r.setClearColor('#8b9095', 1); // tuštuma (tarp lubų) – neutrali, ne juoda
      try { r.setRenderTarget(rt); r.clear(); r.render(v.scene, vcam); } finally { r.setClearColor(cc0, ca0); if (fg) fg.visible = fgv; for (const [m, sd] of dbl) m.material.side = sd; r.setRenderTarget(prev); r.shadowMap.autoUpdate = sa; r.shadowMap.needsUpdate = sn; for (const m of hid) m.visible = true; }
      R.tex.value = rt.texture; R.y.value = y; R.on.value = 1; R.rt = rt; R.vcam = vcam;
    }
    window.addEventListener('load', () => {
      const P = N.View3D && N.View3D.prototype;
      if (!P || typeof P._renderMain !== 'function' || P._apRefl) return;
      const o = P._renderMain; P._apRefl = true;
      P._renderMain = function () { try { pass(this); } catch (e) { console.error('3D: atspindys', e); this._apMirrorOff = true; R.on.value = 0; } return o.apply(this, arguments); };
    });
  })();
