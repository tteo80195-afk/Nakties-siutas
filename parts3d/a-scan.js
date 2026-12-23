  /* ================= Skenuotos PBR medžiagos (ambientCG, CC0 – docs/licencijos.md) – C1 =================
     Pagrindiniams paviršiams (tinkas, betonas, plytos, čerpės, skarda, dailylentės, parketas, plytelės, trinkelės) vietoje
     procedūrinių tekstūrų – nufotografuotos (skenuotos) albedo, normalių ir šiurkštumo tekstūros. Įkeliamos tik kuriant
     nuotrauką / fotorealistinį vaizdą ir 3D vaizde, kai įjungta „Aukšta kokybė“ (View3D.setHighQuality). Spalva lieka
     vartotojo pasirinkta: skenuota tekstūra paverčiama santykine (atspalvių ir šviesumo svyravimai aplink vidurkį) ir
     padauginama iš medžiagos spalvos. Mastelis – tikras (REN-04): plytelės sudedamos pagal katalogo dydį (60×120 → 600×1200 mm). */
  const SCAN_PBR = {
    // tex → [ambientCG id, pasaulio dydis X, Y (m)] arba [id, 'tiles'] (plytelės – pagal katalogo dydį, žr. scanTiles)
    // dydžiai – ambientCG nurodyti tikri matmenys (kur nurodyti): Bricks105 240×120, Concrete034 110×55, WoodFloor051 180×180,
    // PavingStones128 350×350, Grass004 140×140 cm
    plaster: ['Plaster001', 2.0, 2.0],
    concrete: ['Concrete034', 1.1, 0.55], // ambientCG: 110 × 55 cm
    brick: ['Bricks105', 2.4, 1.2],
    rooftile: ['RoofingTiles014A', 2.9, 2.9], // ambientCG: 290 × 290 cm → čerpė ~22 × 29 cm (anksčiau 1,5 m atrodė tinkamai tik dėl rastro įkėlimo klaidos)
    seam: ['CorrugatedSteel007A', 1.0, 1.0], // profiliuota skarda: 4 bangos tekstūroje → 25 cm žingsnis, bangos išilgai šlaito
    sidingH: ['WoodSiding008', 1.2, 1.2],
    sidingV: ['WoodSiding008', 1.2, 1.2, true],
    wood: ['WoodFloor051', 1.8, 1.8], // ambientCG: 180 × 180 cm
    tile: ['Tiles107', 'tiles'],
    paving: ['PavingStones128', 3.5, 3.5],
    grass: ['Grass004', 1.4, 1.4],
  };
  // Tiles107: 1024 px, 8 × 8 plytelių po 128 px, siūlės ties k·128 (−2…+1 px) – plytelių paviršius imamas iš langelių vidaus
  const SCAN_TILE_SRC = { cells: 8, pitch: 128, inset: 4, size: 120, groutRough: 133 };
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
        // siūlių spalva plytelėms (Tiles107: siūlė ties x = 127…128 px)
        let grout = null;
        if (id === SCAN_PBR.tile[0]) {
          const g = makeCanvas(4), gx = g.getContext('2d', { willReadFrequently: true });
          gx.drawImage(color, SCAN_TILE_SRC.pitch - 1, 8, 2, 100, 0, 0, 4, 4);
          const gd = gx.getImageData(0, 0, 4, 4).data;
          grout = [0, 1, 2].map((k) => { let s = 0; for (let i = k; i < gd.length; i += 4) s += gd[i]; return Math.round(s / 16); });
        }
        return { color, normal, rough, mean, grout };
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
  /** Plytelių išdėstymas tikru dydžiu (REN-04): kiekviena plytelė – skenuoto langelio vidus, ištemptas iki plytelės dydžio,
      siūlė groutMM pločio (E7: iš medžiagos rašto, numatyta 3 mm). Grąžina {color, normal, rough, mean, wx, wy} (drobės ir pasaulio dydis m). */
  function scanTiles(a, mat) {
    const td = tileDims(mat) || [60, 60], g = tileGrid(td, 4), groutMM = matHook('jointMM', mat) || 3; // E7: siūlė iš medžiagos rašto
    const wx = (g[0] * td[0]) / 100, wy = (g[1] * td[1]) / 100;
    // E7: siūlė turi būti bent 1 tekselis – plona siūlė (2 mm, medžiagos raštas) → 2K drobė (lod.render), kitaip 1K (3 mm, kaip anksčiau)
    const CW = (wx * 1000) / 1024 > groutMM ? 2048 : 1024, CH = Math.max(256, Math.min(2 * CW, Math.round((CW * wy) / wx)));
    const ppx = CW / (wx * 1000), ppy = CH / (wy * 1000); // px/mm
    const S = SCAN_TILE_SRC, R = rng(hashStr('scanTiles' + td.join('x')));
    const cells = [];
    for (let i = 0; i < g[0] * g[1]; i++) cells.push([Math.floor(R() * S.cells), Math.floor(R() * S.cells)]);
    const mk = (im, bg, bevel, jitter) => {
      const c = makeCanvas(CW);
      c.width = CW; c.height = CH;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = bg; x.fillRect(0, 0, CW, CH);
      for (let j = 0, k = 0; j < g[1]; j++) for (let i = 0; i < g[0]; i++, k++) {
        const x0 = (i * td[0] * 10 + groutMM / 2) * ppx, x1 = ((i + 1) * td[0] * 10 - groutMM / 2) * ppx;
        const y0 = (j * td[1] * 10 + groutMM / 2) * ppy, y1 = ((j + 1) * td[1] * 10 - groutMM / 2) * ppy;
        const [cx, cy] = cells[k];
        // kritika: stačiakampė plytelė (30×60, 60×120) – skenuoto langelio išpjova to paties santykio (ne ištempta kvadrato forma)
        const rt = td[0] / td[1], sw = rt >= 1 ? S.size : S.size * rt, sh = rt >= 1 ? S.size / rt : S.size;
        x.drawImage(im, cx * S.pitch + S.inset, cy * S.pitch + S.inset, sw, sh, x0, y0, x1 - x0, y1 - y0);
        if (jitter) { const jv = (R() - 0.5) * 0.07; x.fillStyle = jv > 0 ? `rgba(255,255,255,${jv})` : `rgba(0,0,0,${-jv})`; x.fillRect(x0, y0, x1 - x0, y1 - y0); } // glazūros tono skirtumai tarp plytelių (±3,5 %)
        if (bevel) {
          // nuožulnūs plytelių kraštai (~1,5 mm) normalių žemėlapyje; drobės viršus = tekstūros +v
          const bx = Math.max(1, 1.5 * ppx), by = Math.max(1, 1.5 * ppy);
          x.fillStyle = 'rgb(70,128,230)'; x.fillRect(x0, y0, bx, y1 - y0);
          x.fillStyle = 'rgb(186,128,230)'; x.fillRect(x1 - bx, y0, bx, y1 - y0);
          x.fillStyle = 'rgb(128,186,230)'; x.fillRect(x0, y0, x1 - x0, by);
          x.fillStyle = 'rgb(128,70,230)'; x.fillRect(x0, y1 - by, x1 - x0, by);
        }
      }
      return c;
    };
    // siūlės spalva – iš skenuotos tekstūros siūlių (vidutinė), kad santykinis atspalvis liktų teisingas
    const color = mk(a.color, `rgb(${a.grout.join(',')})`, false, true);
    const normal = mk(a.normal, 'rgb(128,128,255)', true);
    const rough = mk(a.rough, `rgb(${S.groutRough},${S.groutRough},${S.groutRough})`, false);
    // vidurkis – iš sudėtos tekstūros (didelėse plytelėse siūlių dalis mažesnė)
    const m64 = makeCanvas(64), mx = m64.getContext('2d', { willReadFrequently: true });
    mx.drawImage(color, 0, 0, 64, 64);
    const d = mx.getImageData(0, 0, 64, 64).data, mean = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) mean[k] += scanLin(d[i + k]);
    for (let k = 0; k < 3; k++) mean[k] /= d.length / 4;
    return { color, normal, rough, mean, wx, wy, groutMM };
  }
  /** Pakeičia visų naudojamų medžiagų procedūrines tekstūras skenuotomis. Grąžina pakeistų rinkinių skaičių.
      Procedūriniai foniniai darbai nebelaukiami: pbrSwap (a-pbr.js) praleidžia tekstūras su userData.scan. */
  async function scanApply() {
    if (typeof PBR_SETS === 'undefined') return 0;
    let n = 0;
    const jobs = [];
    for (const [key, set] of PBR_SETS) {
      if (SCAN_DONE.has(set)) continue;
      const [tex, color, tile] = key.split('|');
      const m = set.mat || { tex, color, tile: tile ? +tile : undefined };
      if (set.smooth) continue; // vidaus dažai – lygūs (a-pbr.js smooth), ne skenuotas tinkas
      // E7: rinkinys ir pakartojimas iš medžiagos įrašo (core/materials.js: lentos – lentų skaičius × plotis); be įrašo – SCAN_PBR
      const ov = matHook('scanOf', m);
      const sp = ov === undefined ? SCAN_PBR[tex] : ov && (ov.tiles ? [ov.set, 'tiles'] : [ov.set, ov.wx, ov.wy, ov.rot]);
      if (!sp) continue;
      jobs.push(scanAsset(sp[0]).then((a) => {
        let wx = sp[1], wy = sp[2], src = a, tag = sp[0];
        const rot = !!sp[3];
        if (sp[1] === 'tiles') {
          // plytelės: tekstūra sudedama pagal katalogo dydį; normalės / šiurkštumas bendri visoms to dydžio spalvoms
          const tk = tileKey(m);
          if (!a.tiles) a.tiles = new Map();
          if (!a.tiles.has(tk)) a.tiles.set(tk, scanTiles(a, m));
          const tl = a.tiles.get(tk);
          src = { color: tl.color, normal: tl.normal, rough: tl.rough, mean: tl.mean, groutMM: tl.groutMM };
          wx = tl.wx; wy = tl.wy; tag = sp[0] + '|' + tk;
        }
        if (rot) [wx, wy] = [wy, wx];
        set.map.image = scanTinted(src, color, rot);
        set.map.repeat.set(1 / wx, 1 / wy);
        set.map.userData.scan = tag;
        set.map.userData.worldMM = [wx * 1000, wy * 1000];
        if (src.groutMM != null) set.map.userData.groutMM = src.groutMM; // E7: siūlė, su kuria sudėtos plytelės (testams)
        set.map.dispose(); // kitas dydis nei pakaitalas (4 px) – GPU tekstūra kuriama iš naujo (kitaip WebGL2 texStorage – juostos)
        set.map.needsUpdate = true;
        for (const [t, im] of [[set.normalMap, src.normal], [set.roughnessMap, src.rough]]) {
          if (!t || t.userData.scan === tag + rot) continue;
          t.image = scanCanvas(im, rot);
          t.repeat.set(1 / wx, 1 / wy);
          t.userData.scan = tag + rot;
          t.dispose();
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
    if (N.View3D && N.View3D.noPBR) return Promise.resolve(0);
    const p = (scanP || Promise.resolve()).then(() => scanApply());
    scanP = p.catch(() => 0);
    return p;
  }
  N.scanPBR = scanPBR;
  N._matOf = matOf; N._pbrFlush = pbrFlush; N._pbrSpec = pbrSpec; // testams (REN-04 mastelis, E7 siūlė ir eglutė)
