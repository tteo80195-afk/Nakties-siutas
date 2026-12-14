/* KatGfx 3D: grindų danga ('floor', parketas) ir stogų dangos ('roofing').
   Viskas procedūriškai (be trečiųjų šalių išteklių). Vienetai – metrai, y aukštyn, pagrindas y = 0, centras x = z = 0.
   floor: ~2×2 m plokštuma iš atskirų lentelių (InstancedMesh) – raštai eglutė, ševronas (prancūziška eglutė), kvadratai (moduliai), tiesus;
     lentelės dydis iš dims (ilgis×plotis×storis mm), medžio rūšis → procedūrinė albedo tekstūra (CanvasTexture), apdaila → roughness.
   roofing: 2D miniatiūra + 3D dvišlaičio stogo fragmentas ~3×2 m su kraigu, lietlatakiu ir lietvamzdžiu:
     čerpės (keraminės/betoninės), plieno moduliai (čerpių imitacija), klotinė skarda (stačiosios siūlės), bituminės čerpelės. */
(function () {
  const N = (window.N = window.N || {});
  const K = N.KatGfx;
  if (!K) return;
  const low = (it) => ((it.sub || '') + ' ' + (it.name || '') + ' ' + (it.material || '')).toLowerCase();
  const explicitHex = (it) => /#?[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i.test(String(it.color || ''));

  /* ================= GRINDYS (parketas) ================= */
  const SPECIES = [
    { key: 'azuolas', re: /ąžuol|azuol|oak/, name: 'ąžuolas', hex: '#b8925c', ring: 0.9 },
    { key: 'uosis', re: /uos|ash/, name: 'uosis', hex: '#d6c09a', ring: 1.1 },
    { key: 'riesutas', re: /riešut|riesut|walnut/, name: 'riešutas', hex: '#6b4a32', ring: 0.8 },
    { key: 'bukas', re: /buk|beech/, name: 'bukas', hex: '#c99a6e', ring: 0.5 },
    { key: 'berzas', re: /berž|berz|birch/, name: 'beržas', hex: '#e0c99a', ring: 0.45 },
    { key: 'tikmedis', re: /tik|teak/, name: 'tikmedis', hex: '#9a6a3c', ring: 0.7 },
  ];
  const floorParams = (it) => {
    const t = low(it);
    let pattern = 'tiesus';
    if (/ševron|sevron|chevron|prancūzišk|prancuzisk|french/.test(t)) pattern = 'sevronas';
    else if (/eglut|herring/.test(t)) pattern = 'eglute';
    else if (/kvadrat|modul|square|basket|pynin|olandišk|olandisk|dutch/.test(t)) pattern = 'kvadratai';
    const sp = SPECIES.find((s) => s.re.test(t)) || SPECIES[0];
    const d = it.dims || {};
    let L = d.w || 0, W = d.h && d.h !== d.w ? d.h : 0, T = d.d || 0;
    if (L && W && W > L) [L, W] = [W, L];
    const herr = pattern === 'eglute' || pattern === 'sevronas';
    if (!L) L = herr ? 600 : pattern === 'kvadratai' ? 400 : 1200;
    if (!W) W = herr ? 100 : pattern === 'kvadratai' ? 80 : 180;
    if (!T) T = 14;
    let finish = 'lakas matinis', rough = 0.5;
    if (/aliej|oil|vašk|vask/.test(t)) { finish = 'aliejus'; rough = 0.75; }
    else if (/blizg|gloss/.test(t)) { finish = 'lakas blizgus'; rough = 0.18; }
    else if (/pusiau|satin/.test(t)) { finish = 'lakas pusiau matinis'; rough = 0.35; }
    const hex = explicitHex(it) ? it.hex : sp.hex;
    return { pattern, species: sp.key, speciesName: sp.name, L, W, T, finish, roughness: rough, hex,
      perM2: Math.round((1e6 / (L * W)) * 10) / 10, size: 2 };
  };

  const woodTexture = (THREE, hex, ring, rng) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = hex; g.fillRect(0, 0, 512, 128);
    const n = K.R.noise2 ? K.R.noise2((rng() * 1e6) | 0) : () => 0.5;
    // rievės: banguotos išilginės linijos, retkarčiais „katedros“ lankai
    const lines = Math.round(18 + 18 * ring);
    for (let i = 0; i < lines; i++) {
      const y0 = (i + rng()) * (128 / lines), amp = 2 + rng() * 6 * ring;
      g.strokeStyle = K.shade(hex, -(0.08 + rng() * 0.22)); g.globalAlpha = 0.35 + rng() * 0.4; g.lineWidth = 0.5 + rng() * 1.6;
      g.beginPath();
      for (let x = 0; x <= 512; x += 6) { const y = y0 + (n(x / 90, i * 0.9) - 0.5) * amp * 2 + Math.sin(x / (60 + i * 3)) * amp * 0.4; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 0.18;
    for (let i = 0; i < 2; i++) { // šakelės / katedros
      const cx = rng() * 512, cy = 20 + rng() * 88;
      for (let r = 4; r < 40; r += 5) { g.strokeStyle = K.shade(hex, -0.3); g.beginPath(); g.ellipse(cx, cy, r * 3, r * 0.6, 0, 0, Math.PI * 2); g.stroke(); }
    }
    g.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  /** Lentelių išdėstymas: grąžina [{x, z, l, w, a}] (centras, ilgis, plotis, kampas apie y), m. */
  const layoutPlanks = (P, rng) => {
    const S = P.size, H = S / 2, L = P.L / 1000, W = P.W / 1000, out = [];
    const inside = (x, z, m = 0) => Math.abs(x) <= H + m && Math.abs(z) <= H + m;
    if (P.pattern === 'tiesus') {
      // eilės išilgai x, sandūros perstumtos atsitiktinai, kraštuose lentelės nupjaunamos
      const rows = Math.ceil(S / W);
      for (let r = 0; r < rows; r++) {
        const z0 = -H + r * W, w = Math.min(W, H - z0);
        let x = -H - rng() * L * 0.8;
        while (x < H) {
          const a = Math.max(x, -H), b = Math.min(x + L, H);
          if (b - a > 0.005) out.push({ x: (a + b) / 2, z: z0 + w / 2, l: b - a, w, a: 0 });
          x += L;
        }
      }
    } else if (P.pattern === 'kvadratai') {
      const n = Math.max(2, Math.round(L / W)), M = n * W;
      const cells = Math.ceil(S / M);
      for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
        const x0 = -H + i * M, z0 = -H + j * M, rot = (i + j) % 2 === 1;
        for (let k = 0; k < n; k++) {
          const cx = rot ? x0 + (k + 0.5) * W : x0 + M / 2, cz = rot ? z0 + M / 2 : z0 + (k + 0.5) * W;
          if (inside(cx, cz)) out.push({ x: cx, z: cz, l: M, w: W, a: rot ? Math.PI / 2 : 0 });
        }
      }
    } else if (P.pattern === 'eglute') {
      // klasikinė eglutė: grandinė H_k=[kW,kW+L]×[kW,kW+W], V_k=[kW,kW+W]×[kW+W,kW+W+L]; gardelė (W,W) ir (L,−L); visa pasukta 45°
      const c = Math.SQRT1_2, R = S * 0.75 + L;
      const kmax = Math.ceil((2 * R) / W) + 2, mmax = Math.ceil(R / L) + 2;
      for (let m = -mmax; m <= mmax; m++) for (let k = -kmax; k <= kmax; k++) {
        const ox = k * W + m * L, oz = k * W - m * L;
        const pieces = [{ x: ox + L / 2, z: oz + W / 2, a: 0 }, { x: ox + W / 2, z: oz + W + L / 2, a: Math.PI / 2 }];
        for (const p of pieces) {
          const X = (p.x - p.z) * c, Z = (p.x + p.z) * c; // pasukimas 45°
          if (inside(X, Z, L * 0.75)) out.push({ x: X, z: Z, l: L, w: W, a: p.a + Math.PI / 4 }); // su atsarga – kraštai nukerpami (clip), kaip ties siena
        }
      }
    } else { // ševronas: stulpeliai lentelių ±45°, sandūros vienoje linijoje
      const ang = Math.PI / 4, colW = L * Math.cos(ang), step = W / Math.sin(ang);
      const cols = Math.ceil(S / colW) + 3, rows = Math.ceil(S / step) + 6;
      for (let ci = -1; ci < cols; ci++) for (let r = -3; r < rows; r++) {
        const sgn = ci % 2 ? 1 : -1, x = -H + (ci + 0.5) * colW, z = -H + r * step;
        if (inside(x, z, colW)) out.push({ x, z, l: L, w: W, a: 0, chev: sgn, cw: colW, step });
      }
    }
    return out;
  };

  const floorBuild = (it, THREE) => {
    const P = floorParams(it), rng = K.rng(String(it.id) + '3d');
    const sp = SPECIES.find((s) => s.key === P.species);
    const planks = layoutPlanks(P, rng), T = P.T / 1000;
    const tex = woodTexture(THREE, P.hex, sp.ring, rng);
    // eglutė ir ševronas klojami su atsarga ir nukerpami ties plokštumos kraštais (kaip prie sienos) – be tarpų kampuose;
    // peržiūrai reikia renderer.localClippingEnabled = true (katalogas-3d.html), Box3 – nukirpta sritis (boundingBox)
    const H2 = P.size / 2, clip = P.pattern === 'eglute' || P.pattern === 'sevronas';
    const planes = clip ? [new THREE.Plane(new THREE.Vector3(1, 0, 0), H2), new THREE.Plane(new THREE.Vector3(-1, 0, 0), H2), new THREE.Plane(new THREE.Vector3(0, 0, 1), H2), new THREE.Plane(new THREE.Vector3(0, 0, -1), H2)] : null;
    const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: P.roughness, metalness: 0, clippingPlanes: planes, clipShadows: !!planes });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const gap = 0.0008;
    const chev = P.pattern === 'sevronas';
    const chevGeo = (sg) => { // ševrono lentelė – lygiagretainis (galai nupjauti išilgai stulpelio), nuolydis sg = ±1
      const p0 = planks[0] || { cw: 0.3, step: 0.1 }, cw = p0.cw, st = p0.step, sh = new THREE.Shape();
      sh.moveTo(-cw / 2, -sg * cw / 2 - st / 2); sh.lineTo(cw / 2, sg * cw / 2 - st / 2); sh.lineTo(cw / 2, sg * cw / 2 + st / 2); sh.lineTo(-cw / 2, -sg * cw / 2 + st / 2); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); g.rotateX(-Math.PI / 2); // forma XY → XZ, išspaudimas → y ∈ [0, 1]
      g.translate(0, -0.5, 0);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (u + sg * v) * 0.6, (v - sg * u) * 2.2); }
      return g;
    };
    const groups = chev ? [[-1, planks.filter((p) => p.chev < 0)], [1, planks.filter((p) => p.chev > 0)]] : [[0, planks]];
    const meshes = groups.map(([sg, list]) => {
      const mesh = new THREE.InstancedMesh(chev ? chevGeo(sg) : new THREE.BoxGeometry(1, 1, 1), mat, list.length);
      mesh.name = 'lentelės';
      list.forEach((p, i) => {
        q.setFromAxisAngle(up, p.a); pos.set(p.x, T / 2, p.z);
        if (p.chev) sc.set(1 - (gap * 2) / p.cw, T, 1); else sc.set(Math.max(0.004, p.l - gap), T, Math.max(0.004, p.w - gap));
        m4.compose(pos, q, sc); mesh.setMatrixAt(i, m4);
        const v = 0.86 + rng() * 0.22; col.setRGB(v, v * (0.98 + rng() * 0.03), v * (0.95 + rng() * 0.05)); mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingBox && mesh.computeBoundingBox();
      if (clip && mesh.boundingBox) mesh.boundingBox.set(new THREE.Vector3(-H2, 0, -H2), new THREE.Vector3(H2, T, H2)); // matoma (nukirpta) sritis
      return mesh;
    });
    const grp = new THREE.Group(); grp.name = 'grindys';
    // pagrindas po lentelėmis (tamsus tarpų fonas), tiksliai 2×2 m
    const base = new THREE.Mesh(new THREE.BoxGeometry(P.size, 0.001, P.size), new THREE.MeshStandardMaterial({ color: K.shade(P.hex, -0.55), roughness: 0.9 }));
    base.position.y = 0.0005; base.name = 'pagrindas';
    grp.add(base, ...meshes);
    // matomų lentelių skaičius: nukirptų dalių plotas lygiavertis – skaičiuojamos lentelės, kurių centras plote (instances – visos su atsarga)
    const vis = clip ? planks.filter((p) => Math.abs(p.x) <= H2 && Math.abs(p.z) <= H2).length : planks.length;
    grp.userData = { clipped: !!clip, pattern: P.pattern, count: vis, instances: planks.length, area: Math.round(planks.reduce((a, p) => a + p.l * p.w, 0) * 1000) / 1000, rows: Math.ceil(P.size / (P.W / 1000)), perM2: P.perM2, species: P.species, size: P.size, thickness: T };
    return grp;
  };

  K.register3d('floor', {
    label: 'Grindys (parketas)',
    params: (it) => { const P = floorParams(it); return { raštas: P.pattern, rūšis: P.species, lentelėsM2: P.perM2, ilgis: P.L, plotis: P.W, storis: P.T, apdaila: P.finish, roughness: P.roughness,
      pattern: P.pattern, species: P.species, perM2: P.perM2, L: P.L, W: P.W, T: P.T }; },
    build: floorBuild,
  });

  /* ================= STOGŲ DANGOS ================= */
  const roofParams = (it) => {
    const t = low(it), d = it.dims || {};
    let type = 'cerpes';
    if (/klotin|stačiosios|staciosios|siūl|siul|standing/.test(t)) type = 'klotine';
    else if (/bitumin|čerpel|cerpel|shingle|šindel|sindel/.test(t)) type = 'bitumines';
    else if (/modul|imitac|plien|metal|skard/.test(t)) type = 'moduliai';
    else if (/keramin|betonin|čerp|cerp|molio/.test(t)) type = 'cerpes';
    const shape = /šešiakamp|sesiakamp|hex|bebr/.test(t) ? 'sesiakampes' : 'staciakampes';
    const sub = /betonin/.test(t) ? 'betoninės' : /keramin|molio/.test(t) ? 'keraminės' : '';
    let seam = 0;
    const ms = t.match(/siūl\S*\s*(\d{3})|siul\S*\s*(\d{3})|žingsn\S*\s*(\d{3})/);
    if (ms) seam = +(ms[1] || ms[2] || ms[3]);
    else if (type === 'klotine' && d.w >= 200 && d.w <= 800) seam = d.w;
    if (type === 'klotine' && !seam) seam = 525;
    // eilės žingsnis (čerpės, moduliai, čerpelės)
    let row = 0;
    if (type === 'cerpes') row = d.h > 200 && d.h < 600 ? Math.round(d.h * 0.8) : 340;
    else if (type === 'moduliai') { const mm = t.match(/laipt\S*\s*(\d{3})/); row = mm ? +mm[1] : 350; }
    else if (type === 'bitumines') row = d.h > 200 && d.h < 500 ? Math.round(d.h * 0.45) : 143;
    const metal = type === 'moduliai' || type === 'klotine';
    const pitch = 35, w = 3, depth = 2, eave = 0.6, over = 0.12;
    const slope = (depth / 2) / Math.cos((pitch * Math.PI) / 180) + over;
    const rows = row ? Math.ceil((slope * 1000) / row) : 0;
    const seams = seam ? Math.floor((w * 1000) / seam) + 1 : 0;
    return { type, shape, sub, seam, row, rows, seams, metal, hex: it.hex || '#8a3a2a', metalness: metal ? 0.7 : 0, roughness: metal ? 0.35 : type === 'bitumines' ? 0.92 : 0.6,
      pitch, w, depth, eave, slope };
  };

  const roofBuild = (it, THREE) => {
    const P = roofParams(it), rng = K.rng(String(it.id) + '3d');
    const a = (P.pitch * Math.PI) / 180, H = P.depth / 2, rise = Math.tan(a) * H;
    const mat = new THREE.MeshStandardMaterial({ color: P.hex, roughness: P.roughness, metalness: P.metalness, side: THREE.DoubleSide });
    const dark = new THREE.MeshStandardMaterial({ color: K.shade(P.hex, -0.35), roughness: P.roughness, metalness: P.metalness });
    const tin = new THREE.MeshStandardMaterial({ color: P.metal ? P.hex : '#9aa0a6', roughness: 0.35, metalness: 0.75, side: THREE.DoubleSide });
    const deckMat = new THREE.MeshStandardMaterial({ color: '#3b3b3b', roughness: 0.95 });
    const root = new THREE.Group(); root.name = 'stogas';
    const S = P.slope, W = P.w;
    // vienas šlaitas vietinėse koordinatėse: x išilgai kraigo, u = −z (nuo karnizo į kraigą), y – virš pakloto
    const makeSlope = () => {
      const g = new THREE.Group(); g.name = 'šlaitas';
      const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.02, S), deckMat); deck.position.set(0, -0.01, -S / 2); deck.name = 'paklotas'; g.add(deck);
      const cover = new THREE.Group(); cover.name = 'danga'; g.add(cover);
      if (P.type === 'cerpes') {
        const step = P.row / 1000, tw = 0.3, len = step * 1.25, n = Math.round(W / tw), rows = P.rows;
        const geo = new THREE.CylinderGeometry(tw / 2, tw / 2, len, 12, 1, true, -Math.PI / 2, Math.PI);
        geo.rotateX(-Math.PI / 2); geo.scale(1, 0.38, 1); // išgaubta pusė aukštyn
        const im = new THREE.InstancedMesh(geo, mat, n * rows); im.name = 'čerpės';
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(P.hex), c2 = new THREE.Color();
        let i = 0;
        for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
          const u = Math.min(S - len / 2, r * step + len / 2);
          e.set(-0.06, 0, 0); q.setFromEuler(e);
          m4.compose(new THREE.Vector3(-W / 2 + (k + 0.5) * tw, 0.012 + r * 0.0005, -u), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4);
          const v = 0.9 + rng() * 0.18; c2.copy(col).multiplyScalar(v); im.setColorAt(i, c2); i++;
        }
        im.userData.rows = rows; cover.add(im);
      } else if (P.type === 'moduliai' || P.type === 'klotine') {
        const nx = P.type === 'klotine' ? 300 : 180, nu = P.type === 'klotine' ? 2 : Math.max(40, Math.round(S / 0.008));
        const geo = new THREE.PlaneGeometry(W, S, nx, nu); geo.rotateX(-Math.PI / 2); // y aukštyn, plokštuma XZ, z ∈ [−S/2, S/2]
        const pa = geo.attributes.position, step = P.row / 1000, wave = 0.185;
        for (let i = 0; i < pa.count; i++) {
          const x = pa.getX(i), z = pa.getZ(i), u = S / 2 - z; // u = 0 karnize
          let y = 0;
          if (P.type === 'moduliai') { const ph = (u % step) / step; y = 0.018 * Math.abs(Math.sin((Math.PI * (x + W / 2)) / wave)) * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, ph * 1.1))) + 0.022 * ph; }
          pa.setY(i, y + 0.004); pa.setZ(i, z - S / 2);
        }
        geo.computeVertexNormals();
        const sheet = new THREE.Mesh(geo, mat); sheet.name = P.type === 'klotine' ? 'skarda' : 'moduliai'; cover.add(sheet);
        if (P.type === 'klotine') {
          const sg = new THREE.Group(); sg.name = 'siūlės';
          const sw = P.seam / 1000;
          for (let k = 0; k < P.seams; k++) {
            const x = -W / 2 + k * sw; if (x > W / 2 + 1e-6) break;
            const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, S), mat); s.position.set(x, 0.019, -S / 2); sg.add(s);
          }
          sg.userData.count = sg.children.length; cover.add(sg);
        }
        cover.userData.rows = P.rows;
      } else { // bituminės čerpelės
        const step = P.row / 1000, tw = 0.333, rows = P.rows, n = Math.ceil(W / tw) + 1;
        // tamsios čerpelės turi būti įžiūrimos: storesnės lakštų briaunos (šešėlis eilės apačioje), 12 mm tarpai tarp liežuvėlių ir granulių tekstūra
        const geo = P.shape === 'sesiakampes' ? new THREE.CylinderGeometry(tw * 0.52, tw * 0.52, 0.01, 6) : new THREE.BoxGeometry(tw - 0.012, 0.01, step * 1.6);
        if (P.shape === 'sesiakampes') geo.rotateY(Math.PI / 6);
        const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'), gr = K.rng(String(it.id) + 'gran');
        gx.fillStyle = '#b4b4b4'; gx.fillRect(0, 0, 128, 128);
        for (let j = 0; j < 2600; j++) { const v = 70 + gr() * 185 | 0; gx.fillStyle = `rgb(${v},${v},${v})`; gx.fillRect(gr() * 128, gr() * 128, 1 + gr() * 1.5, 1 + gr() * 1.5); }
        const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(3, 3); if ('colorSpace' in gt) gt.colorSpace = THREE.SRGBColorSpace;
        const bmat = mat.clone(); bmat.map = gt; bmat.roughness = 0.78; bmat.metalness = 0.05; // granulės šiek tiek blizgina – tamsios čerpelės įžiūrimos šviesoje bmat.needsUpdate = true;
        const im = new THREE.InstancedMesh(geo, bmat, n * rows); im.name = 'čerpelės';
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(P.hex), c2 = new THREE.Color();
        let i = 0;
        for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
          let x = -W / 2 + (k + (r % 2 ? 0.5 : 0)) * tw; x = Math.max(-W / 2 + tw / 2, Math.min(W / 2 - tw / 2, x));
          const u0 = P.shape === 'sesiakampes' ? Math.max(step * 0.8, tw * 0.55) : step * 0.8, u = Math.min(S - u0, r * step + u0);
          m4.compose(new THREE.Vector3(x, 0.006 + (rows - r) * 0.0035, -u), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4);
          c2.copy(col).multiplyScalar(0.78 + rng() * 0.4 + (r % 2 ? 0.06 : 0)); im.setColorAt(i, c2); i++;
        }
        im.userData.rows = rows; cover.add(im);
      }
      // šlaitas pastatomas: karnizas ties z = H + iškyša, aukštis eave − iškyšos nuolydis
      const over = S - H / Math.cos(a);
      g.rotation.x = a; g.position.set(0, P.eave + 0.06 - over * Math.sin(a), H + over * Math.cos(a));
      return g;
    };
    const s1 = makeSlope(); root.add(s1);
    const back = new THREE.Group(); back.rotation.y = Math.PI; back.add(makeSlope()); root.add(back);
    // kraigas
    const ridgeY = P.eave + 0.06 + rise;
    const rg = new THREE.CylinderGeometry(0.12, 0.12, W + 0.04, 16, 1, true, 0, Math.PI); rg.rotateZ(Math.PI / 2);
    const ridge = new THREE.Mesh(rg, P.metal ? mat : dark); ridge.name = 'kraigas'; ridge.scale.set(1, 0.6, 1); ridge.position.set(0, ridgeY + 0.02, 0);
    root.add(ridge);
    // lietlatakiai abiejose pusėse ir lietvamzdis priekyje
    const over = S - H / Math.cos(a), eaveZ = H + over * Math.cos(a), eaveY = P.eave + 0.06 - over * Math.sin(a);
    const gutter = (side) => {
      const gg = new THREE.CylinderGeometry(0.065, 0.065, W, 16, 1, true, Math.PI / 2, Math.PI); gg.rotateZ(Math.PI / 2);
      const m = new THREE.Mesh(gg, tin); m.name = 'latakas'; m.position.set(0, eaveY - 0.02, side * (eaveZ + 0.05)); return m;
    };
    root.add(gutter(1), gutter(-1));
    const pipeH = eaveY - 0.12;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, pipeH, 14), tin); pipe.name = 'lietvamzdis';
    pipe.position.set(W / 2 - 0.15, pipeH / 2, eaveZ + 0.05); root.add(pipe);
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 14), tin); elbow.name = 'lietvamzdžio alkūnė';
    elbow.position.set(W / 2 - 0.15, eaveY - 0.08, eaveZ + 0.05); root.add(elbow);
    root.userData = { type: P.type, rows: P.rows, seams: P.seams, seam: P.seam, shape: P.shape };
    return root;
  };

  K.register3d('roofing', {
    label: 'Stogų dangos',
    params: (it) => { const P = roofParams(it); return { tipas: P.type, forma: P.shape, siūliųŽingsnis: P.seam, eilės: P.rows, siūlės: P.seams, metalness: P.metalness,
      type: P.type, shape: P.shape, seam: P.seam, rows: P.rows, seams: P.seams, row: P.row }; },
    build: roofBuild,
  });

  /* ---------- 2D miniatiūra stogų dangoms ---------- */
  if (!K.registered().includes('roofing')) K.register('roofing', {
    label: 'Stogų dangos',
    thumb(ctx, it, s, R) {
      const P = roofParams(it), hex = P.hex;
      R.studio(ctx, s, '#e9eef3', '#d9dfe5');
      // šlaitas (perspektyvinis trapecijos fragmentas)
      const x0 = s * 0.06, x1 = s * 0.94, yT = s * 0.16, yB = s * 0.8;
      ctx.save(); ctx.beginPath(); ctx.moveTo(x0 + s * 0.08, yT); ctx.lineTo(x1 - s * 0.08, yT); ctx.lineTo(x1, yB); ctx.lineTo(x0, yB); ctx.closePath(); ctx.clip();
      ctx.fillStyle = R.litFill(ctx, hex, 0, yT, s, yB - yT, 0.12); ctx.fillRect(0, yT, s, yB - yT);
      const hgt = yB - yT;
      if (P.type === 'klotine') {
        const n = Math.max(3, Math.min(14, P.seams)); ctx.lineWidth = Math.max(1, s / 90);
        for (let k = 0; k <= n; k++) { const t = k / n, xa = x0 + s * 0.08 + t * (x1 - x0 - s * 0.16), xb = x0 + t * (x1 - x0);
          ctx.strokeStyle = K.shade(hex, 0.35); ctx.beginPath(); ctx.moveTo(xa, yT); ctx.lineTo(xb, yB); ctx.stroke();
          ctx.strokeStyle = K.shade(hex, -0.3); ctx.beginPath(); ctx.moveTo(xa + s / 120, yT); ctx.lineTo(xb + s / 100, yB); ctx.stroke(); }
      } else {
        const rows = Math.max(3, Math.min(10, P.rows * 2)), rh = hgt / rows;
        for (let r = 0; r < rows; r++) {
          const y = yT + r * rh;
          if (P.type === 'cerpes' || P.type === 'moduliai') {
            const n = 9, cw = s / n;
            for (let k = 0; k < n + 1; k++) { const cx = k * cw + (P.type === 'cerpes' && r % 2 ? 0 : 0);
              const g = ctx.createLinearGradient(cx, 0, cx + cw, 0); g.addColorStop(0, K.shade(hex, -0.25)); g.addColorStop(0.45, K.shade(hex, 0.15)); g.addColorStop(1, K.shade(hex, -0.3));
              ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx + cw / 2, y + rh * 0.55, cw / 2, rh * 0.55, 0, 0, Math.PI); ctx.lineTo(cx, y); ctx.lineTo(cx + cw, y); ctx.fill(); }
            ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, y + rh - Math.max(1, rh * 0.12), s, Math.max(1, rh * 0.12));
          } else { // bituminės
            const n = 7, cw = s / n, off = r % 2 ? cw / 2 : 0;
            for (let k = -1; k < n + 1; k++) { const cx = k * cw + off;
              ctx.fillStyle = K.shade(hex, (R.rng() - 0.5) * 0.25);
              if (P.shape === 'sesiakampes') { ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + cw, y); ctx.lineTo(cx + cw, y + rh * 0.7); ctx.lineTo(cx + cw / 2, y + rh * 1.1); ctx.lineTo(cx, y + rh * 0.7); ctx.closePath(); ctx.fill(); }
              else ctx.fillRect(cx + 1, y, cw - 2, rh * 1.05); }
            ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, y, s, Math.max(1, rh * 0.08));
          }
        }
      }
      ctx.restore();
      // kraigas ir latakas
      ctx.fillStyle = K.shade(hex, -0.3); R.rrect(ctx, x0 + s * 0.06, yT - s * 0.05, x1 - x0 - s * 0.12, s * 0.06, s * 0.03); ctx.fill();
      ctx.fillStyle = P.metal ? K.shade(hex, -0.1) : '#9aa0a6'; R.rrect(ctx, x0 - s * 0.02, yB, x1 - x0 + s * 0.04, s * 0.05, s * 0.02); ctx.fill();
      ctx.fillRect(x1 - s * 0.12, yB + s * 0.04, s * 0.04, s * 0.16);
    },
  });
})();
