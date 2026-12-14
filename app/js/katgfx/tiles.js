/* KatGfx: plytelės ('tiles') ir grindys ('floor') – procedūrinės PBR tekstūros.
   Plytelės: dydis (dims w×h mm), spalva (hex; dvi spalvos „#fff/#000“ – šachmatams), paviršius (matinė / pusiau blizgi / blizgi,
   marmuras, akmuo, betonas, terrazzo, medžio imitacija, mozaika, zellige), siūlė (plotis mm iš pavadinimo „siūlė 2 mm“, spalva)
   ir klojimo raštas (tiesus, pusplytė, trečdalio poslinkis, eglutė, šachmatai, vertikalus / horizontalus) – iš sub ar pavadinimo (lt / en).
   Grindys: laminatas, parketas / parketlentės (tiesus, eglutė, prancūziška eglutė, kvadratai), vinilas, akmuo, kiliminė danga.
   Miniatiūra rodo realų mastelį: visas kvadratas ≈ 1,2 m (mažos plytelės – daug, didelės – mažai); siūlė šiek tiek paryškinta, kad matytųsi.
   detail(): 512 px spalvos, normalių ir šiurkštumo žemėlapiai + three.js plokštumos peržiūra (jei WebGL nepasiekiamas – tik žemėlapiai).
   Paviršių tekstūros (256 px, periodinės) ir medienos juostos kuriamos vieną kartą ir laikomos talpykloje; miniatiūra – vektorinis piešimas. */
(function () {
  const N = window.N, K = N.KatGfx;
  const TEX = 256, THUMB_MM = 1200, WS = 1024 / 2400; // medienos juosta: 1024 px = 2400 mm
  const mkCanvas = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
  const rgbOf = (h) => K.hexToRgb(h) || [128, 128, 128];
  /** rgb masyvas → CSS spalva; k > 0 – šviesiau, k < 0 – tamsiau. */
  const rgbS = (c, k) => {
    let r = c[0], g = c[1], b = c[2];
    if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  };

  /* ---------- Periodinis triukšmas (tekstūros kartojasi be siūlių) ---------- */
  const pnoise = (seed, P) => {
    const H = (x, y) => { x = ((x % P) + P) % P; y = ((y % P) + P) % P; let h = (x * 374761393 + y * 668265263 + seed * 144269) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
      const a = H(xi, yi), b = H(xi + 1, yi), c = H(xi, yi + 1), d = H(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
  };
  const pfbm = (seed, P, oct) => { const ns = []; for (let o = 0; o < oct; o++) ns.push(pnoise(seed + o * 7919, P << o));
    return (u, v) => { let s = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { const f = P << o; s += a * ns[o](u * f, v * f); n += a; a *= 0.5; } return s / n; }; };
  const hpx = (x, y, s) => { let h = Math.imul(x * 73856093 ^ y * 19349663 ^ s * 83492791, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

  /* ---------- Paviršių tekstūros: ženklinis šviesumo sluoksnis (balta/juoda su alfa) – tinka bet kuriai spalvai ---------- */
  const TCACHE = new Map();
  const TEX_MM = { plain: 400, marble: 900, stone: 500, concrete: 700, terrazzo: 350, fabric: 80, zellige: 300, cork: 160 };
  function surfTex(type, inv) {
    const key = type + (inv ? '-i' : '');
    let c = TCACHE.get(key); if (c) return c;
    c = mkCanvas(TEX, TEX); const x2 = c.getContext('2d');
    if (type === 'terrazzo') {
      const r = K.rng('terrazzo'), pal = ['#f3f1ec', '#2b2b2b', '#9a9a96', '#c46f4c', '#d9c7a1', '#6f7d86', '#e8e2d6'];
      const chips = [];
      for (let i = 0; i < 230; i++) { const cx = r() * TEX, cy = r() * TEX, rad = 1.2 + r() * r() * 10, col = pal[(r() * pal.length) | 0], n = 5 + ((r() * 3) | 0), pts = [];
        for (let q = 0; q < n; q++) { const a = (q / n) * Math.PI * 2 + r() * 0.6, rr = rad * (0.6 + r() * 0.5); pts.push(Math.cos(a) * rr, Math.sin(a) * rr); } chips.push([cx, cy, rad, col, pts]); }
      for (const [cx, cy, rad, col, pts] of chips) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const X = cx + ox * TEX, Y = cy + oy * TEX; if (X < -rad || Y < -rad || X > TEX + rad || Y > TEX + rad) continue;
        x2.fillStyle = col; x2.beginPath(); for (let q = 0; q < pts.length; q += 2) (q ? x2.lineTo : x2.moveTo).call(x2, X + pts[q], Y + pts[q + 1]); x2.closePath(); x2.fill();
      }
    } else {
      const img = x2.createImageData(TEX, TEX), d = img.data, f = pfbm(11, 4, 5), g = pfbm(29, 2, 3);
      for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
        const u = x / TEX, v = y / TEX, hp = hpx(x, y, 7); let s = 0;
        if (type === 'marble') {
          const t = f(u, v), w = g(u, v);
          const v1 = Math.pow(1 - Math.abs(Math.sin((u + v + t * 1.3) * Math.PI)), 10), v2 = Math.pow(1 - Math.abs(Math.sin((2 * u - v + w * 1.6) * Math.PI * 2)), 46);
          s = -(v1 * 0.5 + v2 * 0.32) + (t - 0.5) * 0.16 + (w - 0.5) * 0.08;
        } else if (type === 'stone') { s = (f(u, v) - 0.5) * 0.55 + (g(u, v) - 0.5) * 0.2; if (hp > 0.97) s -= 0.35; else if (hp < 0.02) s += 0.3; }
        else if (type === 'concrete') { s = (g(u, v) - 0.5) * 0.45 + (f(u, v) - 0.5) * 0.15 + (hp - 0.5) * 0.14; if (hpx(x, y, 3) > 0.994) s = -0.55; }
        else if (type === 'fabric') s = (hp - 0.5) * 0.55 + Math.sin(y * Math.PI / 2) * 0.08 + (f(u, v) - 0.5) * 0.25;
        else if (type === 'zellige') s = (g(u, v) - 0.5) * 0.5 + (f(u, v) - 0.5) * 0.2;
        else if (type === 'cork') { const gr = hpx(x >> 1, y >> 1, 5), gr2 = hpx(x >> 2, y >> 2, 9); s = (gr - 0.5) * 0.5 + (gr2 - 0.5) * 0.35 + (f(u, v) - 0.5) * 0.2; if (gr > 0.93) s = -0.5; }
        else s = (f(u, v) - 0.5) * 0.1 + (hp - 0.5) * 0.04;
        if (inv) s = -s;
        const i = (y * TEX + x) * 4; d[i] = d[i + 1] = d[i + 2] = s > 0 ? 255 : 0; d[i + 3] = Math.min(255, Math.abs(s) * 255);
      }
      x2.putImageData(img, 0, 0);
    }
    TCACHE.set(key, c);
    return c;
  }
  /** Medienos juosta (1024 × 128 px ≈ 2400 × 300 mm) su rievėmis (R.wood) ir smulkiais pluoštais; talpykla pagal spalvą. */
  const WCACHE = new Map();
  function woodStrip(hex) {
    let c = WCACHE.get(hex); if (c) return c;
    c = mkCanvas(1024, 128); const x2 = c.getContext('2d'), r = K.rng('w' + hex);
    K.R.wood(x2, 0, 0, 1024, 128, hex, r, 1.6);
    x2.globalAlpha = 0.08; x2.lineWidth = 0.5;
    for (let i = 0; i < 140; i++) { const y = r() * 128, x = r() * 1024; x2.strokeStyle = r() < 0.5 ? '#000' : '#fff'; x2.beginPath(); x2.moveTo(x, y); x2.lineTo(x + 40 + r() * 160, y + (r() - 0.5) * 2); x2.stroke(); }
    x2.globalAlpha = 1;
    for (let i = 0, nk = (r() * 2.2) | 0; i < nk; i++) { const kx = 80 + r() * 860, ky = 24 + r() * 80, kr = 2 + r() * 3.5; const g = x2.createRadialGradient(kx, ky, 0, kx, ky, kr * 2.4);
      g.addColorStop(0, 'rgba(40,22,10,.42)'); g.addColorStop(0.45, 'rgba(60,35,15,.16)'); g.addColorStop(1, 'rgba(60,35,15,0)'); x2.fillStyle = g; x2.beginPath(); x2.ellipse(kx, ky, kr * 3.2, kr * 1.6, 0, 0, Math.PI * 2); x2.fill(); }
    if (WCACHE.size > 96) WCACHE.delete(WCACHE.keys().next().value);
    WCACHE.set(hex, c);
    return c;
  }

  /* ---------- Parametrai iš prekės ---------- */
  const has = (re, s) => re.test(s);
  const GROUT_NAMED = [[/balt|white/, '#efeee9'], [/antracit|anthracite|juod|black/, '#2a2a2c'], [/pilk|grey|gray/, '#9a9a97'], [/smėl|smel|beige/, '#cbbd9f']];
  function params(it) {
    const lay = (it.sub + ' ' + it.name).toLowerCase(), txt = (lay + ' ' + it.material).toLowerCase(), floor = it.cat === 'floor';
    const hexes = (String(it.color || '').match(/#[0-9a-f]{6}(?![0-9a-f])|#[0-9a-f]{3}(?![0-9a-f])/gi) || []).map((h) => K.hexToRgb(h)).filter(Boolean).map(K.rgbToHex);
    const hex = it.hex || hexes[0] || '#cccccc';
    const P = { hex, hex2: null, twoCol: hexes.length > 1, kind: 'tile', type: 'tile', pattern: 'straight', frac: 0, transpose: false, stagger: null, surface: 'plain', finish: 'matt', bevel: false, mosaic: false };
    // klojimo raštas
    let pat = 'straight', orient = '';
    if (has(/šešiakamp|sesiakamp|hexag|heksag|korys/, lay)) pat = 'hex';
    else if (has(/penny|apskrit|apvali mozaik|monetų|monetu/, lay)) pat = 'penny';
    else if (has(/prancūz|prancuz|chevron|french/, lay)) pat = 'chevron';
    else if (has(/eglut|herring/, lay)) pat = 'herring';
    else if (has(/šachmat|sachmat|checker|chess|šaškių|saskiu/, lay)) pat = 'checker';
    else if (has(/trečdal|trecdal|1\/3|⅓|third/, lay)) pat = 'third';
    else if (has(/pusplyt|½|1\/2|half|running|brick|plytų riš|plytu ris|poslink|perstum/, lay)) pat = 'half';
    else if (floor && has(/kvadrat|square|basket|pynin|olandišk|olandisk|dutch/, lay)) pat = 'squares';
    if (has(/vertikal|vertical|stačiai|staciai/, lay)) orient = 'v'; else if (has(/horizontal|gulsči|gulsc/, lay)) orient = 'h';
    // tipas (grindims) ir paviršius
    let type = 'tile';
    if (floor) {
      if (has(/kilim|carpet|ковр|kiliminė|kilimine|ковролин/, txt)) type = 'carpet';
      else if (has(/vinil|vinyl|lvt|spc|pvc/, txt)) type = 'vinyl';
      else if (has(/akmen|stone|granit|marmur|marble|travert|skalūn|skalun|slate|plytel|tile|keramik|porcelian|terrazzo|teraco|beton/, txt)) type = 'stone';
      else if (has(/mikrocement|cement|epoks|liejam|nesiūl/, txt)) type = 'seamless';
      else if (has(/kamšt|kamst|cork|korkas/, txt)) type = 'cork';
      else if (has(/laminat/, txt)) type = 'laminate';
      else if (has(/parket|parquet|lent|board|ąžuol|azuol|oak|uosis|ash|medi|wood|riešut|riesut|walnut|bamb/, txt)) type = 'parquet';
      else type = 'laminate';
    }
    P.type = type;
    let surface = 'plain';
    const stx = txt.replace(/akmens\s*mas\S*/g, ' '); // „akmens masė“ – porcelianinė keramika, ne akmens imitacija
    if (type === 'cork') surface = 'cork';
    else if (has(/zellige|zelige|rankų darb|ranku darb|handmade|hand-made/, txt)) surface = 'zellige';
    else if (type === 'seamless') surface = 'concrete';
    else if (has(/terrazzo|terazzo|teraco|terac/, stx)) surface = 'terrazzo';
    else if (has(/marmur|marble|calacatta|carrara|statuario|onyx|onik/, stx)) surface = 'marble';
    else if (has(/akmen|stone|granit|travert|skalūn|skalun|slate|kvarcit|quartzit|smiltain|limestone|kalkakmen/, stx)) surface = 'stone';
    else if (has(/beton|cement|concrete/, stx)) surface = 'concrete';
    else if (has(/medži|medzi|wood|ąžuol|azuol|oak|riešut|riesut|walnut|medien/, stx)) surface = 'wood';
    P.mosaic = has(/mozaik|mosaic/, txt);
    let fin = has(/pusiau\s*blizg|pusiau\s*matin|satin|semi|lapat|lappat|šilk|silk/, txt) ? 'satin' : has(/blizg|gloss|poliruot|polished|glancuot|veidrod/, txt) ? 'gloss' : has(/matin|matt|\bmat\b|neslyd|antislip|r1[0-3]\b/, txt) ? 'matt' : '';
    if (!fin) fin = surface === 'zellige' || (P.mosaic && has(/stikl|glass/, txt)) ? 'gloss' : type === 'parquet' ? 'satin' : 'matt';
    P.finish = fin;
    // matmenys
    let w = it.dims && it.dims.w, h = it.dims && it.dims.h;
    const kindWood = type === 'laminate' || type === 'parquet' || (type === 'vinyl' && (surface === 'wood' || (!/akmen|stone|marmur|marble|beton|concrete|plytel|tile/.test(txt) && w && h && Math.max(w, h) / Math.min(w, h) >= 3)));
    if (!w || !h) {
      if (kindWood) { if (pat === 'herring' || pat === 'chevron') { w = 600; h = 100; } else if (pat === 'squares') { w = 480; h = 80; } else if (type === 'parquet') { w = 2000; h = 180; } else if (type === 'vinyl') { w = 1220; h = 180; } else { w = 1285; h = 192; } }
      else if (type === 'carpet') { w = h = 500; }
      else if (floor) { w = 600; h = type === 'vinyl' ? 300 : 600; }
      else if (surface === 'wood') { w = 1200; h = 200; }
      else { w = 300; h = 300; }
    }
    if (P.mosaic) { const m = lay.match(/(\d{2})\s*[x×*]\s*(\d{2})/); if (m && +m[1] < 100) { w = +m[1]; h = +m[2]; } else if (Math.max(w, h) > 100) { w = h = 25; } }
    const L = Math.max(w, h), S = Math.min(w, h);
    // siūlė
    const jm = lay.match(/siūl\S*\s*(?:plotis\s*)?(\d+(?:[.,]\d+)?)\s*mm/) || lay.match(/(\d+(?:[.,]\d+)?)\s*mm\s*siūl/) || lay.match(/(?:grout|joint)\s*(\d+(?:\.\d+)?)\s*mm/);
    let joint = jm ? Math.max(0.3, Math.min(15, parseFloat(jm[1].replace(',', '.')))) : (P.mosaic || L >= 600 ? 2 : 3);
    const lum = K.lum(hex);
    let grout = null; const gm = lay.match(/(?:siūl\S*|grout|joint)\s*(?:\d+(?:[.,]\d+)?\s*mm\s*)?(#[0-9a-f]{6}|#[0-9a-f]{3}|[a-ząčęėįšųūž]+)/);
    if (gm) { const t = gm[1]; if (t[0] === '#') grout = K.hexToRgb(t) ? K.rgbToHex(K.hexToRgb(t)) : null; else { for (const [re, c] of GROUT_NAMED) if (re.test(t)) { grout = c; break; } if (!grout && /tams|dark/.test(t)) grout = K.shade(hex, -0.45); if (!grout && /švies|svies|light/.test(t)) grout = K.shade(hex, 0.5); } }
    if (!grout) grout = lum > 0.55 ? K.mix(hex, '#7d7c79', 0.4) : K.mix(hex, '#d8d6d0', 0.45);
    P.hex2 = hexes[1] || (lum > 0.25 ? K.shade(hex, -0.45) : K.shade(hex, 0.45));
    // rūšis
    if (type === 'carpet') {
      Object.assign(P, { kind: 'carpet', surface: 'fabric', finish: 'matt', joint: has(/plytel|tile|modul/, txt) ? 0.4 : 0, grout: K.shade(hex, -0.3), pattern: 'checker', L: 500, S: 500, rowL: w, rowH: h, carpetTiles: has(/plytel|tile|modul/, txt) });
      if (!P.carpetTiles) P.rowL = P.rowH = 4000;
      P.hex2 = K.shade(hex, -0.06); P.vari = 0.02;
    } else if (kindWood) {
      Object.assign(P, { kind: 'wood', surface: 'wood', bevel: true, joint: type === 'parquet' ? 0.4 : 0.6, grout: K.shade(hex, -0.5), L, S, rowL: L, rowH: S });
      if (pat === 'herring' || pat === 'chevron' || pat === 'squares') P.pattern = pat; else { P.pattern = 'straight'; P.stagger = 'random'; }
      if (P.pattern === 'squares' && L / S < 2) { P.L = Math.max(L, S * 4); }
      P.vari = type === 'parquet' ? 0.13 : type === 'vinyl' ? 0.05 : 0.07;
    } else {
      Object.assign(P, { joint, grout, surface, L, S });
      if (surface === 'wood') { P.kind = 'wood'; P.bevel = false; }
      if (pat === 'squares') pat = 'straight';
      P.pattern = pat;
      if (pat === 'herring' && P.L < P.S * 2) P.L = P.S * 2;
      const longFirst = orient === 'h' || orient === 'v';
      P.rowL = longFirst ? L : w; P.rowH = longFirst ? S : h;
      P.transpose = orient === 'v';
      P.frac = pat === 'half' ? 0.5 : pat === 'third' ? 1 / 3 : 0;
      if (P.kind === 'wood' && pat === 'straight' && !orient) { P.rowL = L; P.rowH = S; P.stagger = 'random'; }
      P.vari = { zellige: 0.13, stone: 0.06, marble: 0.04, concrete: 0.05, terrazzo: 0.03, wood: 0.08, cork: 0.05 }[surface] || (P.mosaic ? 0.07 : 0.025);
      if (type === 'seamless') Object.assign(P, { joint: 0, pattern: 'straight', frac: 0, rowL: 6000, rowH: 6000, L: 6000, S: 6000, transpose: false, vari: 0 }); // vientisa danga be siūlių
      if (type === 'cork') Object.assign(P, { joint: 0.5, grout: K.shade(hex, -0.4), pattern: 'half', frac: 0.5, rowL: L, rowH: S, transpose: false, bevel: false });
    }
    P.surfA = { plain: 1, marble: 1, stone: 0.6, concrete: 0.85, terrazzo: 1, zellige: 0.8, fabric: 1, cork: 1 }[P.surface] || 0;
    P.surfH = { plain: 0.15, marble: P.finish === 'gloss' ? 0.08 : 0.25, stone: 0.7, concrete: 0.55, terrazzo: 0.25, zellige: 0.9, fabric: 1, cork: 0.8 }[P.surface] || 0;
    P.inv = P.surface === 'marble' && lum < 0.35;
    P.rough = P.kind === 'carpet' ? 0.95 : P.finish === 'gloss' ? 0.1 : P.finish === 'satin' ? 0.35 : P.kind === 'wood' ? 0.55 : 0.72;
    return P;
  }

  /* ---------- Klojimo raštai (mm koordinatės) ---------- */
  function layout(P, A, rng) {
    const out = [];
    if (P.pattern === 'hex') { // šešiakampės (smailiu viršumi): plotis S (tarp lygiagrečių kraštinių), aukštis L (tarp viršūnių)
      const w = P.S, h = Math.max(P.L, P.S * 1.1), ox = -rng() * w, oy = -rng() * h * 0.75;
      for (let r = 0, cy = oy; cy - h / 2 < A; r++, cy += h * 0.75) for (let cx = ox + (r & 1 ? w / 2 : 0); cx - w / 2 < A; cx += w)
        out.push({ poly: [cx, cy - h / 2, cx + w / 2, cy - h / 4, cx + w / 2, cy + h / 4, cx, cy + h / 2, cx - w / 2, cy + h / 4, cx - w / 2, cy - h / 4], alt: 0 });
      return out;
    }
    if (P.pattern === 'penny') { // apskritos mozaikos plytelės (tankus išdėstymas eilėmis su poslinkiu)
      const d = P.S, rr = d * 0.47, ox = -rng() * d, oy = -rng() * d;
      for (let r = 0, cy = oy; cy - d < A; r++, cy += d * 0.87) for (let cx = ox + (r & 1 ? d / 2 : 0); cx - d < A; cx += d) {
        const pts = []; for (let q = 0; q < 16; q++) { const a = (q / 16) * Math.PI * 2; pts.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        out.push({ poly: pts, alt: 0 });
      }
      return out;
    }
    if (P.pattern === 'herring') { // vietinė sistema centre, pasukta 45°; gardelė (S,S) ir (L,−L): viena gulsčia + viena stati plytelė
      const L = P.L, S = P.S, Rr = A * 0.7072 + L, sx = rng() * 2 * S, sy = rng() * 2 * S, alt2 = P.twoCol ? 1 : 0;
      const iM = Math.ceil((2 * Rr + L) / (2 * S)) + 1, jM = Math.ceil((2 * Rr + L) / (2 * L)) + 1;
      for (let i = -iM; i <= iM; i++) for (let j = -jM; j <= jM; j++) {
        const px = i * S + j * L + sx - S, py = i * S - j * L + sy - S;
        if (px > Rr || py > Rr || px + L < -Rr || py + L + S < -Rr) continue;
        out.push({ x: px, y: py, w: L, h: S, v: false, alt: 0 }, { x: px, y: py + S, w: S, h: L, v: true, alt: alt2 });
      }
    } else if (P.pattern === 'chevron') { // prancūziška eglutė: lygiagretainiai stulpeliais, galai 45°
      const C = P.L * Math.SQRT1_2, h = P.S * Math.SQRT2, ox = -rng() * 2 * C, oy = -rng() * h;
      for (let k = 0, x0 = ox; x0 < A; k++, x0 += C) {
        const sg = k % 2 ? -1 : 1;
        for (let y0 = oy - Math.ceil(C / h + 1) * h; y0 < A; y0 += h) {
          const pts = sg > 0 ? [x0, y0, x0 + C, y0 + C, x0 + C, y0 + C + h, x0, y0 + h] : [x0, y0 + C, x0 + C, y0, x0 + C, y0 + h, x0, y0 + C + h];
          out.push({ poly: pts, ang: (sg * Math.PI) / 4, len: P.L, alt: P.twoCol ? k & 1 : 0 });
        }
      }
    } else if (P.pattern === 'squares') { // kvadratai: n lentelių blokai, kryptis kaitaliojasi
      const B = P.L, n = Math.max(2, Math.round(P.L / P.S)), pw = B / n, ox = -rng() * B, oy = -rng() * B;
      for (let bj = 0, Y = oy; Y < A; bj++, Y += B) for (let bi = 0, X = ox; X < A; bi++, X += B) {
        const hz = (bi + bj) % 2 === 0;
        for (let q = 0; q < n; q++) out.push(hz ? { x: X, y: Y + q * pw, w: B, h: pw, v: false, alt: 0 } : { x: X + q * pw, y: Y, w: pw, h: B, v: true, alt: 0 });
      }
    } else { // tiesus / pusplytė / trečdalis / šachmatai / atsitiktinis lentų poslinkis; transpose – vertikalus klojimas
      const rw = P.rowL, rh = P.rowH, ox = -rng() * rw, oy = -rng() * rh, tr = P.transpose;
      let off = 0;
      for (let r = 0, y = oy; y < A; r++, y += rh) {
        off = P.stagger === 'random' ? (off + (0.3 + 0.4 * rng()) * rw) % rw : ((r * P.frac) % 1) * rw;
        for (let c = 0, x = ox - off; x < A; c++, x += rw) {
          if (x + rw <= 0) continue;
          const alt = P.pattern === 'checker' ? (r + c) & 1 : 0;
          out.push(tr ? { x: y, y: x, w: rh, h: rw, v: true, alt } : { x, y, w: rw, h: rh, v: false, alt });
        }
      }
    }
    return out;
  }

  /* ---------- Piešimas: mode 'albedo' | 'height' | 'rough' (tas pats išdėstymas visuose žemėlapiuose) ---------- */
  function render(ctx, P, px, A, mode, rng) {
    const k = px / A, wood = P.kind === 'wood';
    ctx.save(); ctx.scale(k, k);
    const gray = (v) => { v = Math.round(v * 255); return [v, v, v]; };
    const roughC = gray(P.rough);
    const groutC = mode === 'albedo' ? P.grout : mode === 'height' ? (P.bevel ? '#3a3a3a' : '#000000') : P.kind === 'carpet' ? '#f2f2f2' : '#e8e8e8';
    ctx.fillStyle = groutC; ctx.fillRect(0, 0, A, A);
    // siūlė px (šiek tiek paryškinta: 0,3 px + 1,6 × tikras plotis, kad 2 mm ir 5 mm skirtųsi net 128 px miniatiūroje)
    const jp = P.joint > 0 ? (P.bevel ? 0.25 + P.joint * k * 1.5 : 0.3 + P.joint * k * 1.6) : 0, ins = jp / (2 * k);
    const base = mode === 'albedo' ? rgbOf(P.hex) : mode === 'height' ? gray(0.75) : roughC;
    const base2 = mode === 'albedo' ? rgbOf(P.hex2) : base;
    const varK = mode === 'albedo' ? P.vari : 0.04;
    const tex = P.surface !== 'wood' && P.surfA ? surfTex(P.surface, P.inv) : null;
    const pat = tex ? ctx.createPattern(tex, 'repeat') : null, tmm = TEX_MM[P.surface] || 400, tsc = tmm / TEX;
    const surfA = mode === 'albedo' ? P.surfA : mode === 'height' ? P.surfH : 0.35;
    const strip = wood ? woodStrip(mode === 'albedo' ? P.hex : mode === 'height' ? '#9a9a9a' : K.rgbToHex(roughC)) : null;
    const zel = P.surface === 'zellige' && mode !== 'rough';
    const tiny = Math.min(P.rowL || P.S || 99, P.rowH || P.S || 99, P.S || 99) * k < 8; // smulkios (mozaika miniatiūroje): paviršius – vienu sluoksniu
    const varFill = (sh) => (sh >= 0 ? 'rgba(255,255,255,' + sh.toFixed(3) + ')' : 'rgba(0,0,0,' + (-sh).toFixed(3) + ')');
    const surface = (x, y, w, h, r2, r3, r4) => {
      if (pat) { const q = (r4 * 4) | 0, cs = [1, 0, -1, 0][q] * tsc, sn = [0, 1, 0, -1][q] * tsc; pat.setTransform(new DOMMatrix([cs, sn, -sn, cs, x - r2 * tmm, y - r3 * tmm]));
        ctx.globalAlpha = surfA; ctx.fillStyle = pat; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; }
      if (zel) { const cx = x + w * (0.25 + r2 * 0.5), cy = y + h * (0.25 + r3 * 0.5), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
        g.addColorStop(0, mode === 'albedo' ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.35)'); g.addColorStop(1, mode === 'albedo' ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.35)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
    };
    const plank = (x, y, w, h, v, r2, r3) => { // mediena: juostos iškarpa, rievės išilgai lentos
      const len = v ? h : w, wid = v ? w : h, sw = Math.min(1024, len * WS), sh = Math.min(128, wid * WS), sx = r2 * (1024 - sw), sy = r3 * (128 - sh);
      if (!v) ctx.drawImage(strip, sx, sy, sw, sh, x, y, w, h);
      else { ctx.save(); ctx.translate(x + w, y); ctx.rotate(Math.PI / 2); ctx.drawImage(strip, sx, sy, sw, sh, 0, 0, h, w); ctx.restore(); }
    };
    if (P.pattern === 'herring') { ctx.translate(A / 2, A / 2); ctx.rotate(Math.PI / 4); }
    const tiles = layout(P, A, rng), seams = [];
    for (const t of tiles) {
      const r1 = rng(), r2 = rng(), r3 = rng(), r4 = rng(), sh = (r1 - 0.5) * 2 * varK, c = t.alt ? base2 : base;
      if (t.poly) {
        const p = t.poly; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let q = 2; q < p.length; q += 2) ctx.lineTo(p[q], p[q + 1]); ctx.closePath();
        let bx = Infinity, by = Infinity, bx2 = -Infinity, by2 = -Infinity; for (let q = 0; q < p.length; q += 2) { bx = Math.min(bx, p[q]); bx2 = Math.max(bx2, p[q]); by = Math.min(by, p[q + 1]); by2 = Math.max(by2, p[q + 1]); }
        const bw = bx2 - bx, bh = by2 - by;
        if (wood) {
          ctx.save(); ctx.clip();
          const len = t.len, wid = P.S * 3, sw = Math.min(1024, (len + wid) * WS), shh = Math.min(128, wid * WS);
          ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(t.ang); ctx.drawImage(strip, r2 * (1024 - sw), r3 * (128 - shh), sw, shh, -wid, -wid, len + 2 * wid, 2 * wid); ctx.restore();
          ctx.fillStyle = varFill(sh); ctx.fillRect(bx, by, bw, bh); ctx.restore();
        } else { ctx.fillStyle = rgbS(c, sh); ctx.fill(); ctx.save(); ctx.clip(); surface(bx, by, bw, bh, r2, r3, r4); ctx.restore(); }
        if (jp) { ctx.strokeStyle = groutC; ctx.lineWidth = Math.max(ins * 2, P.pattern === 'hex' || P.pattern === 'penny' ? 0.9 / k : 0); ctx.stroke(); }
        continue;
      }
      if (wood && P.bevel) { // grindų lentos: be tarpų, sandūros – vienodo storio linija visoms kraštinėms (kitaip dalis siūlių dingsta, o galų sandūros lieka kaip pavieniai brūkšniai)
        plank(t.x, t.y, t.w, t.h, t.v, r2, r3); ctx.fillStyle = varFill(t.alt && mode === 'albedo' ? sh - 0.25 : sh); ctx.fillRect(t.x, t.y, t.w, t.h); seams.push(t); continue;
      }
      const x = t.x + ins, y = t.y + ins, w = t.w - 2 * ins, h = t.h - 2 * ins;
      if (w <= 0 || h <= 0) continue;
      if (wood) { plank(x, y, w, h, t.v, r2, r3); ctx.fillStyle = varFill(t.alt && mode === 'albedo' ? sh - 0.25 : sh); ctx.fillRect(x, y, w, h); }
      else { ctx.fillStyle = rgbS(c, sh); ctx.fillRect(x, y, w, h); if (!tiny) surface(x, y, w, h, r2, r3, r4); }
    }
    if (seams.length) {
      ctx.strokeStyle = mode === 'albedo' ? 'rgba(0,0,0,0.26)' : mode === 'height' ? groutC : 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(0.8 / k, P.joint);
      ctx.beginPath(); for (const t of seams) ctx.rect(t.x, t.y, t.w, t.h); ctx.stroke();
    }
    if (tiny && pat) { pat.setTransform(new DOMMatrix([tsc, 0, 0, tsc, 0, 0])); ctx.globalAlpha = surfA * 0.7; ctx.fillStyle = pat; ctx.fillRect(-A, -A, 3 * A, 3 * A); ctx.globalAlpha = 1; }
    ctx.restore();
    if (P.kind === 'carpet' && pat && mode !== 'rough') { // kiliminė danga: dar švelnus didelio mastelio margumas
      const st = ctx.createPattern(surfTex('stone'), 'repeat'); st.setTransform(new DOMMatrix([2.5 * k, 0, 0, 2.5 * k, 0, 0]));
      ctx.globalAlpha = 0.25; ctx.fillStyle = st; ctx.fillRect(0, 0, px, px); ctx.globalAlpha = 1;
    }
  }
  /** Apšvietimas miniatiūrai: švelnus gradientas iš viršaus kairės, blizgioms – atspindys. */
  function light(ctx, s, fin) {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    if (fin === 'gloss' || fin === 'satin') {
      const a = fin === 'gloss' ? 0.34 : 0.14, r = ctx.createRadialGradient(s * 0.26, s * 0.2, 0, s * 0.26, s * 0.2, s * 0.5);
      r.addColorStop(0, 'rgba(255,255,255,' + a + ')'); r.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = r; ctx.fillRect(0, 0, s, s);
      const b = ctx.createLinearGradient(0, 0, s, s);
      b.addColorStop(0.28, 'rgba(255,255,255,0)'); b.addColorStop(0.34, 'rgba(255,255,255,' + a * 0.45 + ')'); b.addColorStop(0.4, 'rgba(255,255,255,0)');
      ctx.fillStyle = b; ctx.fillRect(0, 0, s, s);
    }
  }
  const PCACHE = new WeakMap();
  const paramsOf = (it) => { const key = it.hex + '|' + it.sub + '|' + it.name + '|' + it.material + '|' + it.dimsRaw + '|' + it.color + '|' + it.cat; let e = PCACHE.get(it); if (!e || e.key !== key) { e = { key, P: params(it) }; PCACHE.set(it, e); } return e.P; };

  function thumb(ctx, it, s, R) {
    const P = paramsOf(it);
    render(ctx, P, s, THUMB_MM, 'albedo', R.rng);
    light(ctx, s, P.finish);
  }

  /** Normalių žemėlapis iš aukščio (Sobelio skirtumai, kraštai apvyniojami; OpenGL konvencija – žalia į viršų). */
  function normalFromHeight(src, S, str) {
    const d = src.getContext('2d').getImageData(0, 0, S, S).data, H = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) H[i] = d[i * 4] / 255;
    const out = new ImageData(S, S), o = out.data;
    for (let y = 0; y < S; y++) { const yu = ((y - 1 + S) % S) * S, yd = ((y + 1) % S) * S, yc = y * S;
      for (let x = 0; x < S; x++) { const xl = (x - 1 + S) % S, xr = (x + 1) % S;
        const dx = (H[yc + xr] - H[yc + xl] + 0.5 * (H[yu + xr] - H[yu + xl] + H[yd + xr] - H[yd + xl])) * str, dy = (H[yd + x] - H[yu + x] + 0.5 * (H[yd + xl] - H[yu + xl] + H[yd + xr] - H[yu + xr])) * str;
        const nx = -dx, ny = dy, l = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (yc + x) * 4;
        o[i] = (nx * l * 0.5 + 0.5) * 255; o[i + 1] = (ny * l * 0.5 + 0.5) * 255; o[i + 2] = (l * 0.5 + 0.5) * 255; o[i + 3] = 255; } }
    const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(out, 0, 0); return c;
  }
  const detailArea = (P) => (P.kind === 'carpet' ? 600 : P.mosaic ? 300 : Math.max(300, Math.min(2400, 2.2 * Math.max(P.L || 600, P.rowL || 0))));

  /** Didesnė peržiūra: trys 512 px žemėlapiai + three.js plokštuma su MeshStandardMaterial ir kryptine šviesa. */
  function detail(host, it) {
    const P = paramsOf(it), S = 512, A = detailArea(P), seed = it.id + '|pbr';
    const wrap = document.createElement('div'); wrap.className = 'kg-pbr';
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;font:12px system-ui,sans-serif;color:#444';
    const fig = (title, el) => { const f = document.createElement('figure'); f.style.cssText = 'margin:0;display:flex;flex-direction:column;gap:3px'; el.style.cssText = 'width:170px;height:170px;border-radius:4px;box-shadow:0 0 0 1px rgba(0,0,0,.12)'; const cap = document.createElement('figcaption'); cap.textContent = title; f.append(el, cap); wrap.append(f); return el; };
    const cv = (role) => { const c = document.createElement('canvas'); c.width = c.height = S; c.dataset.map = role; return c; };
    const alb = cv('albedo'), hgt = cv('height'), rgh = cv('roughness');
    render(alb.getContext('2d'), P, S, A, 'albedo', K.rng(seed));
    render(hgt.getContext('2d'), P, S, A, 'height', K.rng(seed));
    render(rgh.getContext('2d'), P, S, A, 'rough', K.rng(seed));
    const nrm = normalFromHeight(hgt, S, P.kind === 'carpet' ? 2.5 : 4); nrm.dataset.map = 'normal';
    hgt.width = hgt.height = 0;
    fig('Spalva', alb); fig('Normalės (reljefas)', nrm); fig('Šiurkštumas', rgh);
    host.appendChild(wrap);
    let gl = null, raf = 0, disposed = false;
    try {
      if (!window.THREE) throw new Error('nėra three.js');
      const T = window.THREE, c3 = document.createElement('canvas'); c3.width = c3.height = 340; c3.dataset.map = 'preview';
      const ren = new T.WebGLRenderer({ canvas: c3, antialias: true, preserveDrawingBuffer: true });
      ren.setPixelRatio(1); ren.setSize(340, 340, false);
      const scene = new T.Scene(); scene.background = new T.Color(0xeeedea);
      const cam = new T.PerspectiveCamera(35, 1, 0.05, 20); cam.position.set(0, -1.15, 1.25); cam.lookAt(0, 0, 0);
      const tA = new T.CanvasTexture(alb), tN = new T.CanvasTexture(nrm), tR = new T.CanvasTexture(rgh);
      if ('colorSpace' in tA && T.SRGBColorSpace) tA.colorSpace = T.SRGBColorSpace; else if (T.sRGBEncoding) tA.encoding = T.sRGBEncoding;
      [tA, tN, tR].forEach((t) => (t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy())));
      const mat = new T.MeshStandardMaterial({ map: tA, normalMap: tN, roughnessMap: tR, roughness: 1, metalness: 0 });
      const geo = new T.PlaneGeometry(1, 1), mesh = new T.Mesh(geo, mat); scene.add(mesh);
      const dl = new T.DirectionalLight(0xffffff, 2.4); dl.position.set(-0.6, 0.7, 1); scene.add(dl);
      scene.add(new T.HemisphereLight(0xffffff, 0x8a8478, 0.9));
      ren.render(scene, cam);
      const t0 = performance.now();
      const loop = () => { if (disposed) return; const t = (performance.now() - t0) / 2400; dl.position.set(Math.cos(t) * 0.8, Math.sin(t) * 0.8 + 0.2, 1); ren.render(scene, cam); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      gl = { ren, geo, mat, tex: [tA, tN, tR], c3 };
      fig('3D peržiūra', c3).style.cssText = 'width:240px;height:240px;border-radius:4px';
    } catch (e) { gl = null; /* WebGL nepasiekiamas – rodomi tik žemėlapiai */ }
    return {
      maps: { albedo: alb, normal: nrm, roughness: rgh }, webgl: !!gl,
      dispose() {
        if (disposed) return; disposed = true; cancelAnimationFrame(raf);
        if (gl) { gl.geo.dispose(); gl.mat.dispose(); gl.tex.forEach((t) => t.dispose()); gl.ren.dispose(); if (gl.ren.forceContextLoss) gl.ren.forceContextLoss(); gl.c3.width = gl.c3.height = 0; }
        [alb, nrm, rgh].forEach((c) => (c.width = c.height = 0));
        wrap.remove();
      },
    };
  }

  K.register('tiles', { label: 'Plytelės', thumb, detail });
  K.register('floor', { label: 'Grindys', thumb, detail });
  K.TileGfx = { params, layout, render, surfTex, woodStrip, THUMB_MM };
})();
