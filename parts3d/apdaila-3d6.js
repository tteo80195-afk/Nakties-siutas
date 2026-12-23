  /* ================= APDAILA (A): dušo kabina – šlapias stiklas ir latakas su grotelėmis =================
     runModel apvyniojimas (d-furn.js modelio nekeičiu): dušo (model 'shower') stiklas keičiamas šlapiu (lašai, nuvarvėjimai – a-pbr.js N.apWetGlass),
     ant padėklo užklojamas nerūdijančio plieno nuolydžio latakas su grotelėmis (plyšių tekstūra, skersai padėklo). Žema kokybė – be lašų šešėliuoklės (tas pats stiklas). */
  (function () {
    let slotTex = null;
    const grateMat = () => {
      if (!slotTex && typeof document !== 'undefined') {
        const c = makeCanvas(256, 32), x = c.getContext('2d');
        x.fillStyle = '#c9ccce'; x.fillRect(0, 0, 256, 32);
        x.fillStyle = '#1c1d1f'; for (let i = 0; i < 16; i++) x.fillRect(i * 16 + 4, 8, 8, 16);
        x.fillStyle = '#9fa3a6'; x.fillRect(0, 0, 256, 3); x.fillRect(0, 29, 256, 3);
        slotTex = new T.CanvasTexture(c); slotTex.colorSpace = T.SRGBColorSpace; slotTex.anisotropy = 8; slotTex.wrapS = T.RepeatWrapping;
      }
      return cachedMat('apGrate', () => new T.MeshStandardMaterial({ map: slotTex, color: '#ffffff', roughness: 0.28, metalness: 0.9, envMapIntensity: 1.3 }));
    };
    const cachedMat = (k, f) => { const C = (N._apMatCache = N._apMatCache || {}); return C[k] || (C[k] = f()); };
    const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    function finish(g, w, d) { // w, d – metrai (modelio matmenys)
      const glass = MATS.glass(), wg = N.apWetGlass && N.apWetGlass();
      if (glass && wg) g.traverse((m) => { if (m.isMesh && m.material === glass) m.material = wg; });
      // grotelės – skersai padėklo, kur senasis mažas sklendės dangtelis (z ≈ (d/2 − 0.3)·0.4)
      const L = Math.max(0.4, Math.min(w, d) * 0.82), zc = (d / 2 - 0.3) * 0.4;
      const geo = new T.BoxGeometry(L, 0.012, 0.07);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (L / 0.2));
      const gr = new T.Mesh(geo, grateMat()); gr.position.set(0, 0.056, zc); g.add(gr);
      const fr = new T.Mesh(new T.BoxGeometry(L + 0.02, 0.008, 0.09), cachedMat('apGrateFrame', () => new T.MeshStandardMaterial({ color: '#b4b8bb', roughness: 0.25, metalness: 0.95 }))); fr.position.set(0, 0.053, zc); g.add(fr);
    }
    if (typeof runModel === 'function') {
      const rm = runModel;
      runModel = function (def, g, w, d) {
        const r = rm.apply(this, arguments);
        try { if (def && def.model === 'shower') finish(g, w, d); } catch (e) { console.error('3D: dušas', e); }
        return r;
      };
    }
  })();
