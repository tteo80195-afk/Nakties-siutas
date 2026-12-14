
  /* ================= Skenuotos PBR medžiagos (ambientCG, CC0 – docs/licencijos.md) – C1 =================
     Pagrindiniams paviršiams (tinkas, betonas, plytos, čerpės, dailylentės, parketas, plytelės, trinkelės) vietoje procedūrinių
     tekstūrų – nufotografuotos (skenuotos) albedo, normalių ir šiurkštumo tekstūros. Įkeliamos tik kuriant nuotrauką /
     fotorealistinį vaizdą (arba N.View3D.scanPBR = true – ir 3D peržiūrai). Spalva lieka vartotojo pasirinkta: skenuota
     tekstūra paverčiama santykine (atspalvių ir šviesumo svyravimai aplink vidurkį) ir padauginama iš medžiagos spalvos. */
  const SCAN_PBR = {
    // tex → [ambientCG id, pasaulio dydis X, Y (m) arba funkcija(mat)]
    plaster: ['Plaster001', 2.0, 2.0],
    concrete: ['Concrete034', 1.1, 0.55],
    brick: ['Bricks105', 2.4, 1.2],
    rooftile: ['RoofingTiles014A', 1.5, 1.5], // ~30 cm čerpės, kaip procedūrinės (ambientCG nurodo 2,9 m, bet čerpės tada atrodė dvigubai per didelės)
    sidingH: ['WoodSiding008', 1.2, 1.2],
    sidingV: ['WoodSiding008', 1.2, 1.2, true],
    wood: ['WoodFloor051', 1.8, 1.8],
    tile: ['Tiles107', (m) => (8 * (m.tile || 30)) / 100],
    paving: ['PavingStones128', 3.5, 3.5],
    grass: ['Grass004', 1.4, 1.4],
  };
  const SCAN_IMG = new Map(); // id → Promise<{color, normal, rough}>
  const SCAN_DONE = new WeakSet();
  let scanP = null;
  function scanLoadImg(url) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(url)); im.src = url; });
  }
  function scanAsset(id) {
    if (!SCAN_IMG.has(id)) {
      const b = 'assets/pbr/' + id + '_';
      SCAN_IMG.set(id, Promise.all(['color', 'normal', 'rough'].map((k) => scanLoadImg(b + k + '.jpg'))).then(([color, normal, rough]) => {
        // vidutinė albedo spalva (tiesinė) – santykinei tekstūrai
        const c = makeCanvas(64), x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(color, 0, 0, 64, 64);
        const d = x.getImageData(0, 0, 64, 64).data;
        const mean = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) mean[k] += scanLin(d[i + k]);
        for (let k = 0; k < 3; k++) mean[k] /= d.length / 4;
        return { color, normal, rough, mean };
      }));
    }
    return SCAN_IMG.get(id);
  }
  const scanLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const scanSrgb = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  /** Vaizdas (pasuktas 90°, jei vertikalios dailylentės) į drobę. */
  function scanCanvas(im, rot) {
    const w = rot ? im.height : im.width, h = rot ? im.width : im.height;
    const c = makeCanvas(w);
    c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (rot) { x.translate(w, 0); x.rotate(Math.PI / 2); }
    x.drawImage(im, 0, 0);
    return c;
  }
  /** Spalvota (vartotojo spalva × santykinė skenuota tekstūra) albedo drobė. */
  function scanTinted(a, hex, rot) {
    const c = scanCanvas(a.color, rot), x = c.getContext('2d', { willReadFrequently: true });
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    const [r, g, b] = hexToRgb(hex || '#999999').map(scanLin);
    const t = [r, g, b];
    const lut = new Float32Array(256);
    for (let i = 0; i < 256; i++) lut[i] = scanLin(i);
    for (let i = 0; i < d.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        // santykinis svyravimas aplink vidurkį (85 % – šiek tiek švelniau nei originale)
        const rel = 1 + (lut[d[i + k]] / Math.max(1e-3, a.mean[k]) - 1) * 0.85;
        d[i + k] = scanSrgb(Math.min(1, Math.max(0, t[k] * rel)));
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  /** Pakeičia visų naudojamų medžiagų procedūrines tekstūras skenuotomis. Grąžina pakeistų rinkinių skaičių. */
  async function scanApply() {
    if (typeof PBR_SETS === 'undefined') return 0;
    if (typeof pbrFlush === 'function') pbrFlush(); // procedūriniai darbai turi baigtis dabar – kitaip vėliau perrašytų
    let n = 0;
    const jobs = [];
    for (const [key, set] of PBR_SETS) {
      if (SCAN_DONE.has(set)) continue;
      const [tex, color, tile] = key.split('|');
      const sp = SCAN_PBR[tex];
      if (!sp) continue;
      jobs.push(scanAsset(sp[0]).then((a) => {
        const m = { tex, color, tile: tile ? +tile : undefined };
        let wx = typeof sp[1] === 'function' ? sp[1](m) : sp[1], wy = typeof sp[1] === 'function' ? wx : sp[2];
        const rot = !!sp[3];
        if (rot) [wx, wy] = [wy, wx];
        set.map.image = scanTinted(a, color, rot);
        set.map.repeat.set(1 / wx, 1 / wy);
        set.map.needsUpdate = true;
        for (const [t, im] of [[set.normalMap, a.normal], [set.roughnessMap, a.rough]]) {
          if (!t || t.userData.scan === sp[0] + rot) continue;
          t.image = scanCanvas(im, rot);
          t.repeat.set(1 / wx, 1 / wy);
          t.userData.scan = sp[0] + rot;
          t.needsUpdate = true;
        }
        SCAN_DONE.add(set);
        n++;
      }).catch((e) => console.warn('Skenuota medžiaga neįkelta', sp[0], e)));
    }
    await Promise.all(jobs);
    return n;
  }
  /** Įkelia ir pritaiko skenuotas medžiagas (kartą; vėlesni kvietimai pritaiko tik naujoms medžiagoms). */
  function scanPBR() {
    if (N.View3D && N.View3D.scanPBR === false) return Promise.resolve(0);
    const p = (scanP || Promise.resolve()).then(() => scanApply());
    scanP = p.catch(() => 0);
    return p;
  }
