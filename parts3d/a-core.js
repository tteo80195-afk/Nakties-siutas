/* Namo konfigūratorius — 3D vaizdas (Three.js r158, UMD).
   Plano x → three x, plano y → three z, aukštis → three y. Three vienetai – metrai. */
(function () {
  const N = (window.N = window.N || {});
  N.WALK_OBST = N.WALK_OBST || []; // ėjimo kliūtys iš kitų sričių (e-view.js walkData)
  const T = window.THREE;
  if (!T) { console.warn('THREE nerastas'); return; }
  const G = N.G;
  const M = (v) => v / 100; // cm → m
  const TERRAIN_Y = -0.45;

  /* ================= Spalvų pagalbininkai ================= */
  function hexToRgb(h) {
    h = (h || '#888888').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, f) {
    // f > 0 šviesina, f < 0 tamsina (−1..1)
    const [r, g, b] = hexToRgb(hex);
    const m = (c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f));
    return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
  }
  function lum(hex) { const [r, g, b] = hexToRgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  // deterministinis atsitiktinumas
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ================= Procedūrinės tekstūros ================= */
  const TEX_CACHE = new Map();
  const TEX_SIZE = { wood: 1.2, woodfine: 0.8, herring: 1.2, concrete: 2, plaster: 2, sidingH: 1.2, sidingV: 1.2, rooftile: 1.2, seam: 1.0, grass: 2.2, paving: 1.0, gravel: 1.0, deck: 1.4, carpet: 1, water: 2, panel: 2.4, stone: 1.6, block: 2.0 };
  const ROUGH = { wood: 0.55, woodfine: 0.6, herring: 0.55, tile: 0.3, concrete: 0.85, plaster: 0.95, brick: 0.9, sidingH: 0.8, sidingV: 0.8, rooftile: 0.7, seam: 0.4, grass: 1, paving: 0.9, gravel: 1, deck: 0.75, marble: 0.18, carpet: 1, water: 0.05, panel: 0.85, stone: 0.9, block: 0.95 };
  const BUMP = { brick: 2, rooftile: 3, stone: 2.5, paving: 2, sidingH: 1.5, sidingV: 1.5, deck: 1.5, seam: 1.5, tile: 0.8, gravel: 2, block: 1.2, grass: 1.5 };

  /** Plytelės matmenys cm [išilgai u, išilgai v] (REN-04): iš katalogo pavadinimo („60×120“, „7,5×15“) arba mat.tileWH,
      kitaip kvadratas mat.tile. Tik plytelėms ('tile', 'marble'); kitiems – null. */
  function tileDims(mat) {
    if (!mat || (mat.tex !== 'tile' && mat.tex !== 'marble')) return null;
    if (mat.tileWH) return mat.tileWH.slice(0, 2).map(Number);
    const mm = matHook('tileMM', mat); // E7: plytelės dydis iš medžiagos rašto (core/materials.js, data/materials)
    if (mm) return [mm[0] / 10, mm[1] / 10];
    const m = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(mat.name || '');
    if (m) return [parseFloat(m[1].replace(',', '.')), parseFloat(m[2].replace(',', '.'))];
    const t = mat.tile || 60;
    return [t, t];
  }
  /** Tekstūros rakto dalis plytelės dydžiui: „60x120“ (stačiakampė) arba mat.tile. */
  function tileKey(mat) { const d = tileDims(mat); return (d ? (d[0] === d[1] ? String(d[0]) : d[0] + 'x' + d[1]) : String(mat.tile || '')) + (matHook('keyExtra', mat) || ''); }
  /** E7 kabliukas: N.Core.materials.<fn>(N.MAT objektas) – medžiagos raštas / mastelis / rinkinys; be medžiagų modulio – undefined (senas elgesys). */
  function matHook(fn, mat) { const M = N.Core && N.Core.materials; return M && M[fn] && mat ? M[fn](mat) : undefined; }
  /** Procedūrinės tekstūros pakartojimas m iš medžiagos įrašo (E7, pbr.realSize be skenuoto rinkinio) arba def. */
  function procWorld(mat, def) { const mm = matHook('procWorldMM', mat); return mm ? mm / 1000 : def; }
  /** Lentos / dailylentės plotis mm iš medžiagos rašto (E7) arba 0. */
  function boardMM(mat) { return matHook('boardMM', mat) || 0; }
  /** Plytelių skaičius tekstūroje [u, v]: n išilgai trumpesnės kraštinės, pasaulio dydis apytiksliai kvadratas. */
  function tileGrid(d, n) {
    const a = Math.min(d[0], d[1]);
    return [Math.max(1, Math.round((n * a) / d[0])), Math.max(1, Math.round((n * a) / d[1]))];
  }
  function texWorldSize(mat) {
    const tex = mat.tex;
    const td = tileDims(mat);
    if (td) { const g = tileGrid(td, tex === 'marble' ? 2 : 4); return [(g[0] * td[0]) / 100, (g[1] * td[1]) / 100]; }
    if (tex === 'brick') return mat.tile ? (4 * mat.tile) / 100 : 1.0;
    return TEX_SIZE[tex] || 1;
  }

  function makeCanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }

  function drawTex(ctx, S, mat) {
    const col = mat.color || '#999999';
    const r = rng(hashStr(mat.tex + col + (mat.id || '')));
    const fill = (c) => { ctx.fillStyle = c; };
    const noise = (n, a, sz = 2) => {
      for (let i = 0; i < n; i++) {
        const v = r();
        ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,' + a * r() + ')' : 'rgba(0,0,0,' + a * r() + ')';
        ctx.fillRect(r() * S, r() * S, sz, sz);
      }
    };
    fill(col); ctx.fillRect(0, 0, S, S);
    switch (mat.tex) {
      case 'wood': case 'deck': case 'woodfine': {
        const deck = mat.tex === 'deck', fine = mat.tex === 'woodfine';
        const rows = fine ? 1 : deck ? 10 : 6;
        const h = S / rows;
        for (let i = 0; i < rows; i++) {
          let x = -r() * S;
          while (x < S) {
            const len = fine ? S * 2 : S * (0.35 + r() * 0.5);
            fill(shade(col, (r() - 0.5) * 0.22));
            ctx.fillRect(x, i * h, len, h);
            // grain
            ctx.strokeStyle = shade(col, -0.25 - r() * 0.15);
            ctx.globalAlpha = 0.35;
            for (let g = 0; g < (fine ? 60 : 9); g++) {
              ctx.lineWidth = 0.6 + r();
              ctx.beginPath();
              const y0 = i * h + r() * h;
              ctx.moveTo(x, y0);
              for (let s = 0; s <= 8; s++) ctx.lineTo(x + (len * s) / 8, y0 + Math.sin(s * 0.9 + g) * h * 0.06 * r());
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
            if (!fine) { fill(deck ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.18)'); ctx.fillRect(x, i * h, deck ? 3 : 1.5, h); }
            x += len;
          }
          if (!fine) { fill(deck ? 'rgba(20,12,6,0.7)' : 'rgba(0,0,0,0.2)'); ctx.fillRect(0, i * h, S, deck ? 5 : 1.5); }
        }
        break;
      }
      case 'herring': {
        const L = S / 4, W = L / 4;
        ctx.save();
        for (let gx = -2; gx < 6; gx++) for (let gy = -2; gy < 14; gy++) {
          for (let k = 0; k < 2; k++) {
            ctx.save();
            const cx = gx * L * 0.7071 * 2 + (k ? L * 0.7071 : 0);
            const cy = gy * W * 1.4142 + (k ? W * 0.7071 * 0 : 0) + gx * 0;
            ctx.translate(cx + (gy % 2) * 0, cy);
            ctx.rotate(k ? -Math.PI / 4 : Math.PI / 4);
            fill(shade(col, (r() - 0.5) * 0.25));
            ctx.fillRect(0, 0, L, W);
            ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2;
            ctx.strokeRect(0, 0, L, W);
            ctx.restore();
          }
        }
        ctx.restore();
        break;
      }
      case 'tile': case 'marble': {
        const gr = tileGrid(tileDims(mat), mat.tex === 'marble' ? 2 : 4), nu = gr[0], nv = gr[1], s = S / nu, sv = S / nv;
        const grout = lum(col) > 0.45 ? shade(col, -0.18) : shade(col, 0.35);
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          fill(shade(col, (r() - 0.5) * 0.06));
          ctx.fillRect(i * s, j * sv, s, sv);
          if (mat.tex === 'marble') {
            ctx.strokeStyle = 'rgba(90,90,95,0.28)';
            for (let v = 0; v < 5; v++) {
              ctx.lineWidth = 0.5 + r() * 1.8;
              ctx.beginPath();
              let x = i * s + r() * s, y = j * sv;
              ctx.moveTo(x, y);
              for (let k = 0; k < 10; k++) { x += (r() - 0.4) * s * 0.25; y += sv * 0.1; ctx.lineTo(x, y); }
              ctx.stroke();
            }
          } else noise(80, 0.05, 3);
        }
        fill(grout);
        for (let i = 0; i <= nu; i++) ctx.fillRect(i * s - 1.5, 0, 3, S);
        for (let i = 0; i <= nv; i++) ctx.fillRect(0, i * sv - 1.5, S, 3);
        break;
      }
      case 'brick': case 'block': {
        const blk = mat.tex === 'block';
        const cols = 4, bw = S / cols, bh = blk ? bw / 2 : bw / 3.3;
        const rows = Math.round(S / bh);
        const bhh = S / rows;
        const mortar = blk ? shade(col, -0.12) : lum(col) > 0.6 ? shade(col, -0.2) : shade(col, 0.45);
        fill(mortar); ctx.fillRect(0, 0, S, S);
        for (let j = 0; j < rows; j++) {
          const off = (j % 2) * bw / 2;
          for (let i = -1; i <= cols; i++) {
            fill(shade(col, (r() - 0.5) * (blk ? 0.06 : 0.3)));
            ctx.fillRect(i * bw + off + 2, j * bhh + 2, bw - 4, bhh - 4);
          }
        }
        noise(1500, 0.08, 2);
        break;
      }
      case 'concrete': case 'plaster': {
        const a = mat.tex === 'concrete' ? 0.07 : 0.025;
        for (let i = 0; i < 40; i++) {
          const cx = r() * S, cy = r() * S, rad = S * (0.1 + r() * 0.3);
          const c0 = r() > 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')';
          for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
            const g = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rad);
            g.addColorStop(0, c0);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
          }
        }
        noise(mat.tex === 'concrete' ? 6000 : 3000, a * 1.6, 1.5);
        break;
      }
      case 'sidingH': case 'sidingV': {
        const n = 8, h = S / n;
        ctx.save();
        if (mat.tex === 'sidingV') { ctx.translate(S, 0); ctx.rotate(Math.PI / 2); }
        for (let i = 0; i < n; i++) {
          fill(shade(col, (r() - 0.5) * 0.12)); ctx.fillRect(0, i * h, S, h);
          const g = ctx.createLinearGradient(0, i * h, 0, i * h + h);
          g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.15)');
          ctx.fillStyle = g; ctx.fillRect(0, i * h, S, h);
          fill('rgba(0,0,0,0.45)'); ctx.fillRect(0, i * h + h - 3, S, 3);
          ctx.strokeStyle = 'rgba(0,0,0,0.12)';
          for (let g2 = 0; g2 < 6; g2++) { ctx.beginPath(); const y = i * h + r() * h; ctx.moveTo(0, y); ctx.lineTo(S, y + (r() - 0.5) * 4); ctx.stroke(); }
        }
        ctx.restore();
        break;
      }
      case 'rooftile': {
        const cols = 4, rows = 4, w = S / cols, h = S / rows;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const x = i * w, y = j * h;
          const g = ctx.createLinearGradient(x, 0, x + w, 0);
          const c = shade(col, (r() - 0.5) * 0.12);
          g.addColorStop(0, shade(col, -0.35)); g.addColorStop(0.35, c); g.addColorStop(0.6, shade(col, 0.12)); g.addColorStop(1, shade(col, -0.3));
          ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
          fill('rgba(0,0,0,0.45)'); ctx.fillRect(x, y + h - 6, w, 6);
          fill('rgba(255,255,255,0.08)'); ctx.fillRect(x, y, w, 3);
        }
        break;
      }
      case 'seam': {
        const n = 2, w = S / n;
        noise(800, 0.03, 2);
        for (let i = 0; i < n; i++) {
          const x = i * w;
          fill('rgba(255,255,255,0.25)'); ctx.fillRect(x, 0, 3, S);
          fill('rgba(0,0,0,0.35)'); ctx.fillRect(x + 3, 0, 5, S);
          const g = ctx.createLinearGradient(x, 0, x + w, 0);
          g.addColorStop(0, 'rgba(0,0,0,0.08)'); g.addColorStop(0.5, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.06)');
          ctx.fillStyle = g; ctx.fillRect(x + 8, 0, w - 8, S);
        }
        break;
      }
      case 'grass': {
        for (let i = 0; i < 9000; i++) {
          ctx.strokeStyle = shade(col, (r() - 0.45) * 0.5);
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 1 + r();
          const x = r() * S, y = r() * S, l = 3 + r() * 7;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - l); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'paving': {
        const w = S / 5, h = S / 10;
        const joint = shade(col, -0.35);
        fill(joint); ctx.fillRect(0, 0, S, S);
        if (mat.pat === 'herring') { // FABLE-B (Aruodo 10): trinkelių raštas „eglutė“ (90°, trinkelė 2 : 1, tinklelis 8 × 8 – tekstūra kartojasi be siūlės)
          const c = S / 8;
          for (let j = -2; j < 10; j++) for (let i = -2; i < 10; i++) {
            const k = (((i - j) % 4) + 4) % 4;
            if (k === 0) { fill(shade(col, (r() - 0.5) * 0.18)); ctx.fillRect(i * c + 2, j * c + 2, 2 * c - 4, c - 4); }
            else if (k === 3) { fill(shade(col, (r() - 0.5) * 0.18)); ctx.fillRect(i * c + 2, j * c + 2, c - 4, 2 * c - 4); }
          }
          noise(2500, 0.07, 2);
          break;
        }
        for (let j = 0; j < 10; j++) {
          const off = (j % 2) * w / 2;
          for (let i = -1; i <= 5; i++) {
            fill(shade(col, (r() - 0.5) * 0.18));
            ctx.fillRect(i * w + off + 2, j * h + 2, w - 4, h - 4);
          }
        }
        noise(2500, 0.07, 2);
        break;
      }
      case 'gravel': {
        for (let i = 0; i < 5500; i++) {
          fill(shade(col, (r() - 0.5) * 0.55));
          const s = 2 + r() * 5;
          ctx.beginPath(); ctx.ellipse(r() * S, r() * S, s, s * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'carpet': noise(20000, 0.12, 1.5); break;
      case 'water': {
        ctx.fillStyle = col; ctx.fillRect(0, 0, S, S);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineCap = 'round';
        for (let i = 0; i < 70; i++) {
          const lw = 1 + r() * 2;
          const pts = [[r() * S, r() * S]];
          for (let k = 0; k < 4; k++) { const q = pts[pts.length - 1]; pts.push([q[0] + (r() - 0.5) * 60, q[1] + (r() - 0.5) * 60]); }
          // kartojame per kraštus, kad tekstūra būtų besiūlė
          for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
            ctx.lineWidth = lw; ctx.beginPath();
            pts.forEach((q, k) => (k ? ctx.lineTo(q[0] + ox, q[1] + oy) : ctx.moveTo(q[0] + ox, q[1] + oy)));
            ctx.stroke();
          }
        }
        break;
      }
      case 'panel': {
        if (mat.group === 'wall') {
          const id = mat.id || '';
          ctx.globalAlpha = 0.18;
          if (id.includes('stripes')) { for (let i = 0; i < 24; i++) { fill(i % 2 ? shade(col, -0.25) : shade(col, 0.2)); ctx.fillRect((i * S) / 24, 0, S / 48, S); } }
          else if (id.includes('botanic')) {
            for (let i = 0; i < 60; i++) { fill(shade(col, -0.45)); ctx.beginPath(); ctx.ellipse(r() * S, r() * S, 10, 4, r() * 3, 0, 7); ctx.fill(); }
          } else if (id.includes('geo')) {
            ctx.strokeStyle = shade(col, -0.5); ctx.lineWidth = 2;
            for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * S / 8, y = j * S / 8; ctx.beginPath(); ctx.moveTo(x + S / 16, y); ctx.lineTo(x + S / 8, y + S / 16); ctx.lineTo(x + S / 16, y + S / 8); ctx.lineTo(x, y + S / 16); ctx.closePath(); ctx.stroke(); }
          } else noise(9000, 0.6, 1.5);
          ctx.globalAlpha = 1;
        } else {
          noise(2500, 0.04, 2);
          fill('rgba(0,0,0,0.35)');
          ctx.fillRect(0, 0, S, 3); ctx.fillRect(0, 0, 3, S); ctx.fillRect(S / 2, 0, 3, S);
          fill('rgba(0,0,0,0.25)');
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) ctx.fillRect(S / 8 + (i * S) / 4, S / 12 + (j * S) / 4, 3, 3);
        }
        break;
      }
      case 'stone': {
        fill(shade(col, -0.4)); ctx.fillRect(0, 0, S, S);
        let y = 0;
        while (y < S) {
          const h = 30 + r() * 50; let x = -r() * 40;
          while (x < S) {
            const w = 40 + r() * 90;
            fill(shade(col, (r() - 0.5) * 0.35));
            ctx.beginPath();
            const rr = 8;
            ctx.roundRect ? ctx.roundRect(x + 3, y + 3, w - 6, h - 6, rr) : ctx.rect(x + 3, y + 3, w - 6, h - 6);
            ctx.fill();
            x += w;
          }
          y += h;
        }
        noise(3000, 0.08, 2);
        break;
      }
      default: noise(1500, 0.05, 2);
    }
  }

  function getTexture(mat) {
    const key = mat.tex + '|' + mat.color + '|' + tileKey(mat) + '|' + (mat.group === 'wall' ? mat.id : '') + (mat.tex === 'paving' && mat.pat ? '|' + mat.pat : '') + (typeof pbrKeyExtra === 'function' ? pbrKeyExtra(mat) : ''); // FABLE-B: trinkelių raštas; APDAILA: parametrai / šešiakampiai
    if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
    const pb = typeof pbrSet === 'function' && !(mat.group === 'wall' && mat.tex === 'panel' && !matHook('scanOf', mat)) ? pbrSet(mat) : null; // a-pbr.js; tapetai – tik su skenuotu rinkiniu (E7)
    if (pb) { TEX_CACHE.set(key, pb.map); return pb.map; }
    const S = mat.tex === 'grass' || mat.tex === 'gravel' || mat.tex === 'carpet' ? 512 : 512;
    const c = makeCanvas(S);
    const ctx = c.getContext('2d');
    drawTex(ctx, S, mat);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const ws = texWorldSize(mat);
    if (Array.isArray(ws)) t.repeat.set(1 / ws[0], 1 / ws[1]); else t.repeat.set(1 / ws, 1 / ws);
    TEX_CACHE.set(key, t);
    return t;
  }

  /* ================= Medžiagos ================= */
  const MAT_CACHE = new Map();
  function cached(key, make) {
    let m = MAT_CACHE.get(key);
    if (!m) { m = make(); m.userData.cached = true; MAT_CACHE.set(key, m); }
    return m;
  }
  /** Medžiaga iš N.MAT id arba objekto. opts.overlay – su polygonOffset. */
  function matOf(m, opts = {}) {
    if (typeof m === 'string') m = N.MAT[m] || RAW[m] || { tex: 'plaster', color: '#cccccc', id: m };
    if (!m) m = { tex: 'plaster', color: '#cccccc', id: 'x' };
    const key = 'm|' + (m.id || m.tex + m.color) + '|' + (opts.overlay ? 'o' : '') + (opts.side || '') + (opts.repeat || '');
    return cached(key, () => {
      const map = getTexture(m);
      const o = {
        map,
        roughness: ROUGH[m.tex] != null ? ROUGH[m.tex] : 0.8,
        metalness: m.tex === 'seam' ? 0.45 : 0,
      };
      const pb = typeof pbrSet === 'function' ? pbrSet(m) : null; // a-pbr.js: normalės + šiurkštumas
      if (pb && pb.map === map) { o.normalMap = pb.normalMap; o.roughnessMap = pb.roughnessMap; o.roughness = 1; }
      else if (BUMP[m.tex]) { o.bumpMap = map; o.bumpScale = BUMP[m.tex]; }
      if (m.tex === 'grass' && typeof pbrGrassMacro === 'function') o.__grass = true;
      if (m.tex === 'water') { o.roughness = 0.05; o.metalness = 0.1; o.transparent = true; o.opacity = 0.88; }
      const grass = o.__grass; delete o.__grass;
      const mat = new T.MeshStandardMaterial(o);
      if (grass) pbrGrassMacro(mat);
      if (opts.overlay) { mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2; }
      if (opts.side) mat.side = opts.side;
      return mat;
    });
  }
  const RAW = {
    'raw-block': { id: 'raw-block', tex: 'block', color: '#d6d2ca' },
    'raw-gk': { id: 'raw-gk', tex: 'plaster', color: '#d9d7d1' },
    'raw-concrete': { id: 'raw-concrete', tex: 'concrete', color: '#b2afa8' },
    'raw-slab': { id: 'raw-slab', tex: 'concrete', color: '#bdbab3' },
    reveal: { id: 'reveal', tex: 'plaster', color: '#f4f2ee', group: 'wall', name: 'Angokraštis – glaistas ir dažai' }, // K32: lygus dažytas paviršius (ne pilkas šiurkštus tinkas)
    'site-grass': { id: 'site-grass', tex: 'grass', color: '#7ea35e' },
    'terrain-grass': { id: 'terrain-grass', tex: 'grass', color: '#6f9352' },
    'roof-under': { id: 'roof-under', tex: 'sidingH', color: '#d8c8ac' },
  };
  function plain(color, o = {}) {
    const key = 'p|' + color + '|' + JSON.stringify(o);
    return cached(key, () => { const pr = Object.assign({ color: color == null ? '#cccccc' : color, roughness: 0.7, metalness: 0 }, o); Object.keys(pr).forEach((k) => pr[k] === undefined && delete pr[k]); return new T.MeshStandardMaterial(pr); }); // be „parameter 'color' has value of undefined“
  }
  const MATS = {
    fabric: (c) => cached('fab|' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 0.95, map: getTexture({ tex: 'carpet', color: '#ffffff', id: 'fabtex' }) })),
    wood: (c) => cached('wd|' + c, () => new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, map: getTexture({ tex: 'woodfine', color: c, id: 'woodfine' + c }) })),
    lacq: (c) => plain(c, { roughness: 0.35 }),
    metal: (c) => plain(c, { roughness: 0.3, metalness: 0.85 }),
    chrome: () => plain('#e8eaec', { roughness: 0.12, metalness: 1 }),
    ceramic: () => plain('#fbfbfa', { roughness: 0.12 }),
    black: () => plain('#1b1c1e', { roughness: 0.4 }),
    screen: () => plain('#0c0d10', { roughness: 0.15, metalness: 0.3 }),
    glass: () => cached('glass', () => { const g = new T.MeshStandardMaterial({ color: '#cfe4f2', roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.28, depthWrite: false, envMapIntensity: 1.6 }); if (typeof pbrGlass === 'function') pbrGlass(g); return g; }),
    mirror: () => plain('#dfe5ea', { roughness: 0.02, metalness: 1 }),
    leaf: (c = '#4f7f35') => cached('leaf|' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 0.9 })),
    bark: () => plain('#5a4330', { roughness: 1 }),
    glow: (c = '#fff3d6') => cached('glow|' + c, () => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.5 })),
    soil: () => plain('#4a3a2c', { roughness: 1 }),
  };

  /* ================= Geometrijų kaupiklis (batch) ================= */
  // Kaupia trikampius pagal raktą (etapas|aukštas|dalis|medžiaga) ir sukuria po vieną tinklelį.
  class Batch {
    constructor() { this.b = new Map(); }
    bucket(meta, material) {
      const k = meta.stage + '|' + meta.level + '|' + (meta.part || '') + '|' + (meta.zone || '') + '|' + material.uuid + '|' + (meta.shadow === false ? 0 : 1) + (meta.pick && meta.pick.id != null && meta.pick.kind === 'roofwin' ? '|' + meta.pick.id : ''); // X: stogo langai (kukulės) – atskiras tinklelis kiekvienam id (kitaip visi dalijasi pirmojo pick); zone – Modulis C fasado zona (userData.zone)
      let bk = this.b.get(k);
      if (!bk) { bk = { meta, material, pos: [], nor: [], uv: [] }; this.b.set(k, bk); }
      return bk;
    }
    /** Plokščias iškilas daugiakampis (Vector3[]) su norima normale; pasaulio UV metrais. */
    poly(meta, material, pts, want, uvOrigin) {
      if (pts.length < 3) return;
      const bk = this.bucket(meta, material);
      const a = pts[0], e1 = new T.Vector3().subVectors(pts[1], a), e2 = new T.Vector3().subVectors(pts[2], a);
      let n = new T.Vector3().crossVectors(e1, e2);
      if (n.lengthSq() < 1e-12) {
        // ieškome nekolinearaus trejeto
        for (let i = 2; i < pts.length && n.lengthSq() < 1e-12; i++) n.crossVectors(e1, new T.Vector3().subVectors(pts[i], a));
      }
      n.normalize();
      if (want && n.dot(want) < 0) { pts = pts.slice().reverse(); n.negate(); }
      // UV ašys
      let ua;
      if (Math.abs(n.y) > 0.999) ua = new T.Vector3(1, 0, 0);
      else ua = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), n).normalize();
      const va = new T.Vector3().crossVectors(n, ua).normalize();
      if (Math.abs(n.y) > 0.999) { va.set(0, 0, n.y > 0 ? -1 : 1); }
      const o = uvOrigin || ZERO;
      const by = meta.baseY || 0;
      for (let i = 1; i < pts.length - 1; i++) {
        for (const p of [pts[0], pts[i], pts[i + 1]]) {
          bk.pos.push(p.x, p.y - by, p.z);
          bk.nor.push(n.x, n.y, n.z);
          bk.uv.push((p.x - o.x) * ua.x + (p.y - o.y) * ua.y + (p.z - o.z) * ua.z, (p.x - o.x) * va.x + (p.y - o.y) * va.y + (p.z - o.z) * va.z);
        }
      }
    }
    /** Orientuota dėžė plane: a (cm), u, n (vienetiniai plano vektoriai), s0..s1 (cm išilgai u),
        h0..h1 (cm išilgai n), y0..y1 (m). mats: {pn, nn, end, top, bot} – medžiagos. */
    obox(meta, a, u, n, s0, s1, h0, h1, y0, y1, mats) {
      const P = (s, h, y) => new T.Vector3(M(a[0] + u[0] * s + n[0] * h), y, M(a[1] + u[1] * s + n[1] * h));
      const U3 = new T.Vector3(u[0], 0, u[1]), N3 = new T.Vector3(n[0], 0, n[1]);
      const c = [P(s0, h0, y0), P(s1, h0, y0), P(s1, h1, y0), P(s0, h1, y0), P(s0, h0, y1), P(s1, h0, y1), P(s1, h1, y1), P(s0, h1, y1)];
      if (mats.pn) this.poly(meta, mats.pn, [c[3], c[2], c[6], c[7]], N3);
      if (mats.nn) this.poly(meta, mats.nn, [c[0], c[1], c[5], c[4]], N3.clone().negate());
      if (mats.end0) this.poly(meta, mats.end0, [c[0], c[3], c[7], c[4]], U3.clone().negate());
      if (mats.end1) this.poly(meta, mats.end1, [c[1], c[2], c[6], c[5]], U3);
      if (mats.top) this.poly(meta, mats.top, [c[4], c[5], c[6], c[7]], UP);
      if (mats.bot) this.poly(meta, mats.bot, [c[0], c[1], c[2], c[3]], DOWN);
    }
    build(group, tag) {
      for (const bk of this.b.values()) {
        if (!bk.pos.length) continue;
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(bk.pos, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(bk.nor, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(bk.uv, 2));
        g.computeBoundingSphere();
        const mesh = new T.Mesh(g, bk.material);
        mesh.position.y = bk.meta.baseY || 0;
        mesh.castShadow = bk.meta.shadow !== false;
        mesh.receiveShadow = true;
        Object.assign(mesh.userData, bk.meta, tag || {});
        mesh.userData.disposable = true;
        group.add(mesh);
      }
      this.b.clear();
    }
  }
  const ZERO = new T.Vector3();
  const UP = new T.Vector3(0, 1, 0), DOWN = new T.Vector3(0, -1, 0);

  /** Iš plano daugiakampio (cm) – THREE.Shape metrais (x, −y), kad po rotateX(−π/2) z = y. */
  function shapeOf(pts, holes) {
    const ccw = G.area(pts) > 0 ? pts : pts.slice().reverse();
    const sh = new T.Shape(ccw.map((p) => new T.Vector2(M(p[0]), -M(p[1]))));
    (holes || []).forEach((h) => sh.holes.push(new T.Path(h.map((p) => new T.Vector2(M(p[0]), -M(p[1]))))));
    return sh;
  }
  /** Horizontali plokštuma (žiūri aukštyn) aukštyje y. */
  function flatGeo(pts, y, holes) {
    const g = new T.ShapeGeometry(shapeOf(pts, holes));
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
  }
  /** Išspausta plokštė nuo y0 iki y1. */
  function slabGeo(pts, y0, y1, holes) {
    const g = new T.ExtrudeGeometry(shapeOf(pts, holes), { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  }
