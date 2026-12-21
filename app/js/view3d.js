/* Namo konfigūratorius — 3D vaizdas (Three.js r158, UMD).
   Plano x → three x, plano y → three z, aukštis → three y. Three vienetai – metrai. */
(function () {
  const N = (window.N = window.N || {});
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
    const key = mat.tex + '|' + mat.color + '|' + tileKey(mat) + '|' + (mat.group === 'wall' ? mat.id : '');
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
    reveal: { id: 'reveal', tex: 'plaster', color: '#f1f0ec' },
    'site-grass': { id: 'site-grass', tex: 'grass', color: '#7ea35e' },
    'terrain-grass': { id: 'terrain-grass', tex: 'grass', color: '#6f9352' },
    'roof-under': { id: 'roof-under', tex: 'sidingH', color: '#d8c8ac' },
  };
  function plain(color, o = {}) {
    const key = 'p|' + color + '|' + JSON.stringify(o);
    return cached(key, () => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0 }, o)));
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
      const k = meta.stage + '|' + meta.level + '|' + (meta.part || '') + '|' + (meta.zone || '') + '|' + material.uuid + '|' + (meta.shadow === false ? 0 : 1); // zone – Modulis C fasado zona (userData.zone)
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

  /* ================= PBR procedūrinės tekstūros: spalva + normalės + šiurkštumas =================
     Kiekvienam paviršiaus tipui sugeneruojamas besiūlis „detalių“ laukas (šviesumo daugiklis, siūlių kaukė,
     atspalvio poslinkis, aukštis, šiurkštumas). Normalių ir šiurkštumo žemėlapiai bendri visoms spalvoms,
     spalvos žemėlapis perskaičiuojamas pigiai pagal medžiagos spalvą. Visa tai kešuojama. */
  const PBR_FIELDS = new Map();
  const PBR_SETS = new Map();
  function ph2(x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1440662683)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // besiūlis vertės triukšmas: periodas Px × Py gardelės langelių
  function pn(x, y, Px, Py, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % Px) + Px) % Px, x1 = (x0 + 1) % Px, y0 = ((yi % Py) + Py) % Py, y1 = (y0 + 1) % Py;
    const a = ph2(x0, y0, s), b = ph2(x1, y0, s), c = ph2(x0, y1, s), d = ph2(x1, y1, s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  // fbm u,v ∈ [0,1): bazinis dažnis Px × Py (sveikieji – kad tekstūra būtų besiūlė)
  function pf(u, v, Px, Py, oct, s) {
    let a = 0.5, f = 1, t = 0, n = 0;
    for (let i = 0; i < oct; i++) { t += a * pn(u * Px * f, v * Py * f, Px * f, Py * f, s + i * 31); n += a; a *= 0.5; f *= 2; }
    return t / n;
  }
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fract = (x) => x - Math.floor(x);

  /* Lentos (grindys, terasa): eilės išilgai u, kiekvienoje 1–2 sandūros; atspalvis ir rievės skiriasi kiekvienai lentai. */
  function plankRows(rows, seed, minParts, maxParts) {
    const r = rng(seed), out = [];
    for (let i = 0; i < rows; i++) {
      const n = minParts + Math.floor(r() * (maxParts - minParts + 1));
      const off = r();
      const cuts = [];
      for (let k = 0; k < n; k++) cuts.push(fract(off + k / n + (k ? (r() - 0.5) * 0.18 / n : 0)));
      cuts.sort((a, b) => a - b);
      out.push(cuts);
    }
    return out;
  }
  function woodGrain(o, along, across, seed, strength) {
    // rievės: banguojančios linijos išilgai lentos + smulkūs pluoštai
    const w = pf(along * 0.3, across * 0.6, 2, 1, 3, seed);
    const f = across * 11 + w * 2.4 + (seed % 13);
    const ring = 0.5 + 0.5 * Math.sin(f * Math.PI * 2);
    const late = Math.pow(ring, 8) * (0.6 + 0.4 * pn(along * 3, across * 4, 3, 4, seed + 2));
    const fib = pn(along * 260, across * 34, 260, 34, seed + 7) - 0.5;
    const knot = 0;
    o.m *= 1 - late * 0.13 * strength + fib * 0.07 * strength + knot;
    o.h += -late * 0.25 + fib * 0.35;
    o.r += late * 0.06 + fib * 0.05;
  }
  const PBR_GEN = {
    planks(spec) {
      const { rows, minParts, maxParts, gapPx, seed, groove, strength } = spec;
      const R = plankRows(rows, seed, minParts, maxParts);
      return (u, v, o, S) => {
        const rv = v * rows, row = Math.floor(rv), lv = rv - row;
        const cuts = R[row % rows];
        let idx = 0;
        while (idx < cuts.length && u >= cuts[idx]) idx++;
        const start = idx === 0 ? cuts[cuts.length - 1] - 1 : cuts[idx - 1];
        const end = idx === cuts.length ? cuts[0] + 1 : cuts[idx];
        const pid = ph2(row, Math.round(fract(start) * 997), seed);
        const along = (u - start) * 3.1 + pid * 17;
        o.m = 1 + (pid - 0.5) * 0.17;
        o.hs = (ph2(row, Math.round(fract(start) * 997), seed + 1) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, along, lv + pid * 3, (pid * 1e4) | 0, strength);
        // siūlės
        const ph = S / rows;
        const dEdge = Math.min(lv, 1 - lv) * ph;
        const dEnd = Math.min(u - start, end - u) * S;
        const d = Math.min(dEdge, dEnd);
        const g = gapPx * 0.5;
        const e = sstep(g, g + 1.6, d);
        o.h = o.h * e + (1 - e) * (groove ? -1.2 : 0.1);
        o.m *= groove ? 0.18 + 0.82 * e : 0.62 + 0.38 * e;
        o.r += (1 - e) * 0.25;
      };
    },
    herring(spec) {
      // eglutė: lentos L×W (L = spec.L·W, numatyta 4; E7 – iš medžiagos rašto, pvz. 110×660 → L = 6), tinklelio vektoriai (1,1) ir (L,−L);
      // tekstūra = P·W, P = 2L (mažiausias periodas išilgai u ir v)
      const L = spec.L || 4, P = 2 * L, seed = spec.seed;
      return (u, v, o, S) => {
        const x = u * P, y = v * P;
        const m0 = Math.floor((x - y) / (2 * L));
        let found = null;
        for (let dm = -1; dm <= 2 && !found; dm++) {
          const m = m0 + dm, xp = x - m * L, yp = y + m * L;
          let k = Math.floor(yp);
          if (xp >= k && xp < k + L) { found = { hz: true, a: xp - k, b: yp - k, cx: k + L / 2 + m * L, cy: k + 0.5 - m * L }; break; }
          k = Math.floor(xp - L);
          if (yp >= k - L + 1 && yp < k + 1) { found = { hz: false, a: yp - (k - L + 1), b: xp - (k + L), cx: k + L + 0.5 + m * L, cy: k - L / 2 + 1 - m * L }; break; }
        }
        if (!found) { o.m = 1; o.h = 0.8; o.r = 0; o.hs = 0; return; }
        const cx = ((found.cx % P) + P) % P, cy = ((found.cy % P) + P) % P;
        const pid = ph2(Math.round(cx * 2), Math.round(cy * 2), seed);
        o.m = 1 + (pid - 0.5) * 0.18;
        o.hs = (ph2(Math.round(cx * 2), Math.round(cy * 2), seed + 3) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, found.a * 0.8 + pid * 9, found.b + pid * 5, (pid * 1e4) | 0, 1);
        const wpx = S / P;
        const d = Math.min(found.b, 1 - found.b, found.a, L - found.a) * wpx;
        const e = sstep(0.4, 1.8, d);
        o.h = o.h * e;
        o.m *= 0.6 + 0.4 * e;
        o.r += (1 - e) * 0.2;
      };
    },
    chevron(spec) {
      // prancūziška eglutė (APDAILA): lentos pjautos 45° kampu, galai sueina į vertikalią ašį (V formos), kitaip nei eglutėje.
      // Vienetas – lentos plotis W. Lentos ilgis L·W; stulpelio plotis A = L/√2; tekstūra = 2A × 2A (L lentų pločių per y), besiūlė.
      const L = spec.L || 6, seed = spec.seed, A = L / Math.SQRT2, P2 = 2 * A, R2 = Math.SQRT2;
      return (u, v, o, S) => {
        const x = u * P2, y = v * P2;
        const k = Math.floor(x / A), xl = x - k * A, odd = k % 2;
        const s = odd ? y + xl - A : y - xl; // koordinata skersai lentų (45°)
        const sj = s / R2, j = Math.floor(sj), across = sj - j;
        const along = ((odd ? -xl : xl) + y) / R2;
        const jj = ((j % L) + L) % L;
        const pid = ph2(jj, odd, seed);
        o.m = 1 + (pid - 0.5) * 0.18;
        o.hs = (ph2(jj, odd + 7, seed + 3) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, along * 0.8 + pid * 9, across + pid * 5, (pid * 1e4) | 0, 1);
        const wpx = S / P2;
        const d = Math.min(across, 1 - across, xl, A - xl) * wpx;
        const e = sstep(0.4, 1.8, d);
        o.h = o.h * e;
        o.m *= 0.6 + 0.4 * e;
        o.r += (1 - e) * 0.2;
      };
    },
    squares(spec) {
      // kvadratų parketas (APDAILA): kvadratinės plokštės iš n juostelių, kaimyninių plokščių juostelės statmenos (šachmatų tvarka).
      // Vienetas – juostelės plotis W; plokštė n × n; tekstūra 2 × 2 plokštės, besiūlė.
      const n = spec.n || 4, seed = spec.seed, P = 2 * n;
      return (u, v, o, S) => {
        const x = u * P, y = v * P;
        const pi = Math.floor(x / n), pj = Math.floor(y / n), xl = x - pi * n, yl = y - pj * n;
        const hz = (pi + pj) % 2 === 0, pos = hz ? yl : xl, along = hz ? xl : yl;
        const si = Math.floor(pos), across = pos - si;
        const pid = ph2(si + (pi % 2) * 16, (hz ? 0 : 40) + (pj % 2) * 9, seed);
        o.m = 1 + (pid - 0.5) * 0.18;
        o.hs = (ph2(si, pi % 2 + 2 * (pj % 2), seed + 3) - 0.5) * 1.6;
        o.h = 0.8; o.r = 0;
        woodGrain(o, along * 0.7 + pid * 9, across + pid * 5, (pid * 1e4) | 0, 1);
        const wpx = S / P;
        const d = Math.min(across, 1 - across, along, n - along) * wpx;
        const e = sstep(0.4, 1.8, d);
        o.h = o.h * e;
        o.m *= 0.6 + 0.4 * e;
        o.r += (1 - e) * 0.2;
      };
    },
    woodfine(spec) {
      const seed = spec.seed;
      return (u, v, o) => {
        o.m = 1; o.hs = (pf(u, v, 2, 2, 2, seed + 5) - 0.5) * 0.8; o.h = 0.5; o.r = 0;
        woodGrain(o, u * 2.2, v * 3, seed, 0.85);
      };
    },
    tiles(spec) {
      // n, tileMM – skaičius arba [u, v] (stačiakampės plytelės, pvz. 60×120 – REN-04)
      // APDAILA – išdėstymas (spec.layout): offset (perstumtos per pusę), third (per trečdalį), diag (įstrižai 45°; tik kvadratinės, periodas P = 2·s·√2)
      const { groutMM, marble, seed, layout } = spec;
      const [nu, nv] = [].concat(spec.n, spec.n), [tw, th] = [].concat(spec.tileMM, spec.tileMM);
      const R2 = Math.SQRT2, DK = 2, mod = (a, m) => ((a % m) + m) % m;
      return (u, v, o, S) => {
        let fu, fv, tid, W = tw, H = th, pxmm = Math.max(tw * nu, th * nv) / S;
        if (layout === 'diag') {
          const P = tw * R2 * DK, x = u * P, y = v * P, a = (x + y) / R2 / tw, b = (y - x) / R2 / tw, ia = Math.floor(a), ib = Math.floor(b);
          fu = a - ia; fv = b - ib; W = H = tw; pxmm = P / S;
          tid = ph2(mod(ia, DK), mod(ib, DK), seed);
        } else {
          let cu = u * nu; const cv = v * nv, iv = Math.floor(cv);
          if (layout === 'offset') cu += mod(iv, 2) * 0.5; else if (layout === 'third') cu += mod(iv, 3) / 3;
          const iu = Math.floor(cu);
          fu = cu - iu; fv = cv - iv;
          tid = ph2(mod(iu, nu), mod(iv, nv), seed);
        }
        const d = Math.min(Math.min(fu, 1 - fu) * W, Math.min(fv, 1 - fv) * H); // mm iki plytelės krašto
        const g = groutMM / 2;
        const body = sstep(g, g + Math.max(0.8, pxmm * 1.2), d);
        const bev = sstep(g, g + 1.5 + pxmm, d);
        o.m = 1 + (tid - 0.5) * (marble ? 0.04 : 0.05) + (pn(u * 96, v * 96, 96, 96, seed + 2) - 0.5) * 0.025;
        o.hs = 0; o.r = 0;
        if (marble) {
          const t = pf(u, v, 3, 3, 5, seed + 9) * 7;
          const vein = Math.pow(1 - Math.abs(Math.sin((u * 2 + v * 1.3 + tid) * Math.PI * 2 + t)), 10);
          const vein2 = Math.pow(1 - Math.abs(Math.sin((u * 5 - v * 3.1) * Math.PI * 2 + t * 1.7)), 24);
          o.m *= 1 - vein * 0.28 - vein2 * 0.12;
          o.m += (pf(u, v, 6, 6, 3, seed + 4) - 0.5) * 0.06;
        }
        o.k = 1 - body;
        o.h = bev * (0.85 + 0.15 * pn(u * 40, v * 40, 40, 40, seed + 5)) - (1 - body) * 0.3;
        o.r = (1 - body) * 0.65;
      };
    },
    tileHerring(spec) {
      // plytelių eglutė (APDAILA): stačiakampės plytelės L × W (L = spec.L·W), geometrija kaip herring (tinklelio vektoriai (1,1) ir (L,−L)), siūlė – skiedinys
      const L = spec.L || 3, P = 2 * L, seed = spec.seed, W = spec.Wmm, groutMM = spec.groutMM;
      return (u, v, o, S) => {
        const x = u * P, y = v * P;
        const m0 = Math.floor((x - y) / (2 * L));
        let f = null;
        for (let dm = -1; dm <= 2 && !f; dm++) {
          const m = m0 + dm, xp = x - m * L, yp = y + m * L;
          let k = Math.floor(yp);
          if (xp >= k && xp < k + L) { f = { a: xp - k, b: yp - k, cx: k + L / 2 + m * L, cy: k + 0.5 - m * L, hz: 1 }; break; }
          k = Math.floor(xp - L);
          if (yp >= k - L + 1 && yp < k + 1) { f = { a: yp - (k - L + 1), b: xp - (k + L), cx: k + L + 0.5 + m * L, cy: k - L / 2 + 1 - m * L, hz: 0 }; break; }
        }
        if (!f) { o.m = 1; o.k = 1; o.h = -0.3; o.r = 0.65; o.hs = 0; return; }
        const cx = ((f.cx % P) + P) % P, cy = ((f.cy % P) + P) % P, tid = ph2(Math.round(cx * 2), Math.round(cy * 2), seed);
        const pxmm = (P * W) / S, d = Math.min(f.b, 1 - f.b, f.a, L - f.a) * W, g = groutMM / 2;
        const body = sstep(g, g + Math.max(0.8, pxmm * 1.2), d), bev = sstep(g, g + 1.5 + pxmm, d);
        o.m = 1 + (tid - 0.5) * 0.05 + (pn(u * 96, v * 96, 96, 96, seed + 2) - 0.5) * 0.025;
        o.hs = 0;
        o.k = 1 - body;
        o.h = bev * (0.85 + 0.15 * pn(u * 40, v * 40, 40, 40, seed + 5)) - (1 - body) * 0.3;
        o.r = (1 - body) * 0.65;
      };
    },
    wallpat(spec) {
      // sienų raštai (APDAILA), tikras mastelis: stripes (vertikalūs dryžiai, plotis U), slats (medinės lamelės U su tarpu gapF), diamond (3D rombai, pusįstrižainė U),
      // waves (3D bangos, bangos ilgis U). Visi besiūliai (sveikas pakartojimų skaičius).
      const { kind, nU, gapF, seed } = spec, TAU = Math.PI * 2;
      return (u, v, o, S) => {
        o.m = 1; o.hs = 0; o.h = 0; o.r = 0; o.k = 0;
        if (kind === 'stripes') {
          const x = u * nU * 2, i = Math.floor(x), f = x - i;
          o.m = (i & 1 ? 0.92 : 1.04) + (pn(u * 64, v * 64, 64, 64, seed) - 0.5) * 0.03;
          o.h = 0.15 * sstep(0, 0.04, Math.min(f, 1 - f)); o.r = (i & 1 ? 0.08 : 0);
        } else if (kind === 'slats') {
          const x = u * nU, i = Math.floor(x), f = x - i, lam = f < 1 - gapF;
          if (!lam) { o.k = 0.85; o.m = 0.55; o.h = -0.5; o.r = 0.2; return; }
          const pid = ph2(i % nU, 3, seed);
          o.m = 1 + (pid - 0.5) * 0.16; o.hs = (pid - 0.5) * 1.2; o.h = 0.8;
          woodGrain(o, v * 6 + pid * 9, (f / (1 - gapF)) + pid * 5, (pid * 1e4) | 0, 1);
          const e = sstep(0, 0.06, Math.min(f, 1 - gapF - f));
          o.h *= 0.5 + 0.5 * e; o.m *= 0.8 + 0.2 * e;
        } else if (kind === 'diamond') {
          const x = u * nU, y = v * nU, a = (x + y) / 2, b = (y - x) / 2, fa = a - Math.floor(a), fb = b - Math.floor(b);
          const h = 1 - Math.max(Math.abs(fa - 0.5), Math.abs(fb - 0.5)) * 2;
          o.h = h; o.m = [1.06, 0.98, 0.93, 1.01][(fa > 0.5 ? 1 : 0) + (fb > 0.5 ? 2 : 0)];
        } else { // waves
          const x = u * nU, ph = (x + 0.12 * Math.sin(v * TAU * 2)) * TAU, h = 0.5 + 0.5 * Math.sin(ph);
          o.h = h; o.m = 0.9 + 0.2 * h;
        }
      };
    },
    bricks(spec) {
      const { block, seed, mortarPx } = spec;
      const cols = 4, bw = 1 / cols, bh0 = block ? bw / 2 : bw / 3.3;
      const rows = Math.round(1 / bh0), bh = 1 / rows;
      return (u, v, o, S) => {
        const row = Math.floor(v / bh), lv = v / bh - row;
        const off = (row % 2) * 0.5;
        const cu = u / bw + off, col = Math.floor(cu), lu = cu - col;
        const dpx = Math.min(lu * bw * S, (1 - lu) * bw * S, lv * bh * S, (1 - lv) * bh * S);
        const g = mortarPx / 2;
        const body = sstep(g, g + 1.5, dpx);
        const bid = ph2(((col % cols) + cols) % cols, row % rows, seed);
        const sp = pn(u * 180, v * 180, 180, 180, seed + 3);
        o.m = 1 + (bid - 0.5) * (block ? 0.06 : 0.3) + (sp - 0.5) * (block ? 0.06 : 0.12);
        o.hs = block ? 0 : (ph2(col, row, seed + 1) - 0.5) * 1.2;
        // kraštai šiek tiek tamsesni (degimas), paviršius su įdubimais
        o.m *= block ? 1 : 0.92 + 0.08 * sstep(0, 6, dpx - g);
        const rough = pf(u, v, 24, 24, 3, seed + 11);
        o.h = body * (0.75 + 0.25 * sstep(g, g + 3, dpx)) + body * (rough - 0.5) * 0.35 + (1 - body) * (sp - 0.5) * 0.2;
        o.k = 1 - body;
        o.r = (1 - body) * 0.08 + (sp - 0.5) * 0.05;
      };
    },
    plaster(spec) {
      const { concrete, seed } = spec;
      return (u, v, o) => {
        const lo = pf(u, v, 3, 3, 3, seed);
        const mid = pf(u, v, 16, 16, 2, seed + 4);
        const gr = pn(u * 220, v * 220, 220, 220, seed + 8);
        const gr2 = pn(u * 110, v * 110, 110, 110, seed + 9);
        o.hs = 0;
        if (concrete) {
          o.m = 1 + (lo - 0.5) * 0.12 + (mid - 0.5) * 0.06 + (gr - 0.5) * 0.06;
          const cell = ph2(Math.floor(u * 256), Math.floor(v * 256), seed + 12);
          const pore = cell < 0.025 ? 0.6 + 8 * (0.025 - cell) : 0;
          o.m *= 1 - pore * 0.2;
          o.h = (mid - 0.5) * 0.3 + (gr - 0.5) * 0.4 - pore * 0.8;
          o.r = (gr - 0.5) * 0.08 + pore * 0.1;
        } else {
          // smulkus tinko grūdėtumas
          // smulkus grūdėtumas + švelnūs dideli atspalvių netolygumai (tikras fasadas nėra vienspalvis)
          o.m = 1 + (lo - 0.5) * 0.05 + (mid - 0.5) * 0.025 + (gr - 0.5) * 0.04;
          o.h = (gr - 0.5) * 0.7 + (gr2 - 0.5) * 0.5 + (mid - 0.5) * 0.25;
          o.r = (gr - 0.5) * 0.06;
        }
      };
    },
    siding(spec) {
      const { vertical, seed } = spec;
      const n = 8;
      return (u0, v0, o, S) => {
        const u = vertical ? v0 : u0, v = vertical ? 1 - u0 : v0;
        const row = Math.floor(v * n), lv = v * n - row;
        const bid = ph2(row, 3, seed);
        o.m = 1 + (bid - 0.5) * 0.1;
        o.hs = (bid - 0.5) * 0.6;
        o.h = 0; o.r = 0;
        woodGrain(o, u * 3 + bid * 7, lv * 0.9 + bid, (bid * 1e4) | 0, 0.5);
        // perdengimas: lenta storėja žemyn, apačioje – šešėlio pakopa
        const hpx = S / n;
        const step = sstep(1 - 2.5 / hpx, 1, lv);
        o.h += lv * 2.2 * (1 - step) + 0.0;
        o.m *= (0.82 + 0.18 * sstep(0, 0.3, lv)) * (1 - step * 0.55);
        o.r += step * 0.1;
      };
    },
    rooftile(spec) {
      const { seed } = spec;
      const cols = 4, rows = 4;
      return (u, v, o, S) => {
        const cu = u * cols, cv = v * rows, ic = Math.floor(cu), ir = Math.floor(cv);
        const lx = cu - ic, ly = cv - ir;
        const tid = ph2(ic % cols, ir % rows, seed);
        const wave = Math.pow(Math.sin(Math.PI * lx), 0.8);
        const hpx = S / rows;
        const drop = sstep(1 - 3 / hpx, 1, ly);
        o.h = (wave * 1.4 + ly * 1.6) * (1 - drop);
        o.m = (1 + (tid - 0.5) * 0.12) * (0.78 + 0.22 * wave) * (1 - drop * 0.5) * (0.93 + 0.07 * sstep(0, 0.2, ly));
        o.m *= 1 + (pf(u, v, 8, 8, 3, seed + 3) - 0.5) * 0.1;
        o.hs = (tid - 0.5) * 0.8;
        o.r = (1 - wave) * 0.08 + (pn(u * 120, v * 120, 120, 120, seed + 5) - 0.5) * 0.06;
      };
    },
    seam(spec) {
      const { seed } = spec;
      const n = 2;
      return (u, v, o, S) => {
        const cu = u * n, lx = cu - Math.floor(cu);
        const wpx = S / n;
        const xpx = lx * wpx;
        const rib = Math.max(0, 1 - Math.abs(xpx - 5) / 5);
        const minor = Math.max(0, 1 - Math.abs(lx - 0.33) * wpx / 2) + Math.max(0, 1 - Math.abs(lx - 0.66) * wpx / 2);
        const streak = pn(u * 64, v * 3, 64, 3, seed);
        o.h = Math.sqrt(rib) * 3 + minor * 0.12;
        o.m = 1 + (streak - 0.5) * 0.05 - rib * 0.06;
        o.hs = 0;
        o.r = (streak - 0.5) * 0.12;
      };
    },
    grass(spec) {
      const { seed } = spec;
      return (u, v, o) => {
        const lo = pf(u, v, 3, 3, 4, seed);
        const mid = pf(u, v, 14, 14, 2, seed + 3);
        const bl = pn(u * 300, v * 300, 300, 300, seed + 6);
        const bl2 = pn(u * 520, v * 170, 520, 170, seed + 7);
        const dry = sstep(0.6, 0.8, mid) * 0.5;
        o.m = 1 + (mid - 0.5) * 0.14 + (bl - 0.5) * 0.2 + (bl2 - 0.5) * 0.1 + (lo - 0.5) * 0.03;
        o.hs = dry * 1.2 - 0.1;
        o.h = bl * 0.8 + bl2 * 0.4;
        o.r = 0;
      };
    },
    paving(spec) {
      const { seed } = spec;
      const w = 1 / 5, h = 1 / 10;
      return (u, v, o, S) => {
        const row = Math.floor(v / h), lv = v / h - row;
        const cu = u / w + (row % 2) * 0.5, col = Math.floor(cu), lu = cu - col;
        const dpx = Math.min(lu * w * S, (1 - lu) * w * S, lv * h * S, (1 - lv) * h * S);
        const body = sstep(1.5, 3, dpx), bev = sstep(1.5, 6, dpx);
        const pid = ph2(((col % 5) + 5) % 5, row % 10, seed);
        const sp = pn(u * 200, v * 200, 200, 200, seed + 2);
        o.m = (1 + (pid - 0.5) * 0.18 + (sp - 0.5) * 0.14) * (0.45 + 0.55 * body);
        o.hs = (pid - 0.5) * 0.5;
        o.h = bev + body * (sp - 0.5) * 0.2;
        o.k = 0;
        o.r = (1 - body) * 0.1;
      };
    },
    gravel(spec) {
      const { seed } = spec;
      const P = 36;
      return (u, v, o) => {
        const x = u * P, y = v * P, ix = Math.floor(x), iy = Math.floor(y);
        let d1 = 9, d2 = 9, id = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const cx = ix + i, cy = iy + j, wx = ((cx % P) + P) % P, wy = ((cy % P) + P) % P;
          const px = cx + ph2(wx, wy, seed), py = cy + ph2(wx, wy, seed + 1);
          const d = Math.hypot(px - x, py - y);
          if (d < d1) { d2 = d1; d1 = d; id = ph2(wx, wy, seed + 2); } else if (d < d2) d2 = d;
        }
        const edge = d2 - d1;
        const stone = sstep(0.02, 0.18, edge);
        o.h = stone * (0.6 + 0.4 * Math.sqrt(Math.max(0, 1 - d1 * d1)));
        o.m = (1 + (id - 0.5) * 0.55) * (0.35 + 0.65 * stone);
        o.hs = (ph2(ix, iy, seed + 5) - 0.5) * 0.8;
        o.r = (1 - stone) * 0.05;
      };
    },
  };

  // tipas → generatorius, pasaulio dydis (m), raiška, reljefo gylis (mm), bazinis šiurkštumas
  /** APDAILA: blizgesys – mat.gloss ('matt' | 'semi' | 'gloss') arba iš pavadinimo žodžių (blizgi / poliruota → blizgus; matinė → matinis); perrašo šiurkštumą. */
  function glossOf(mat) {
    if (mat.gloss) return mat.gloss;
    const n = String(mat.name || '');
    if (/blizg|poliruot|lakuot|glossy|\bgloss/i.test(n)) return 'gloss';
    if (/pusiau\s*mat|satin|semi/i.test(n)) return 'semi';
    if (/\bmat(in|t)|matin/i.test(n)) return 'matt';
    return null;
  }
  const GLOSS_R = { matt: 0.78, semi: 0.4, gloss: 0.1 };
  function pbrSpec(mat) {
    const sp = pbrSpec0(mat);
    if (sp && ['tile', 'marble', 'brick', 'herring', 'plaster', 'stone', 'wood'].includes(mat.tex)) { const g = glossOf(mat); if (g) sp.rough = GLOSS_R[g]; }
    return sp;
  }
  function pbrSpec0(mat) {
    const t = mat.tex;
    const tileCm = mat.tile || 60;
    switch (t) {
      // lentos: tikras plotis iš medžiagos rašto (E7, 180 mm → 12 eilių = 2,16 m), kitaip 200 mm
      case 'wood': {
        // APDAILA: kvadratų parketas (mat.pat === 'squares'; patN juostelių plokštėje, patW juostelės plotis mm)
        if (mat.pat === 'squares') { const n = mat.patN || 4, W = mat.patW || 75; return { gen: 'squares', world: (2 * n * W) / 1000, S: 1024, depth: 0.5, rough: 0.5, n }; }
        return { gen: 'planks', world: boardMM(mat) ? (12 * boardMM(mat)) / 1000 : 2.4, S: 1024, depth: 0.5, rough: 0.5, rows: 12, minParts: 1, maxParts: 2, gapPx: 1.2, strength: 1 };
      }
      case 'deck': return { gen: 'planks', world: boardMM(mat) ? (10 * boardMM(mat)) / 1000 : 1.4, S: 512, depth: 2.2, rough: 0.72, rows: 10, minParts: 1, maxParts: 1, gapPx: 3, groove: true, strength: 1.4 };
      case 'woodfine': return { gen: 'woodfine', world: 0.8, S: 512, depth: 0.25, rough: 0.5 };
      case 'herring': {
        if (mat.pat === 'chevron') { const L = mat.patL || 6, W = mat.patW || 110; return { gen: 'chevron', world: (L * Math.SQRT2 * W) / 1000, S: 1024, depth: 0.5, rough: 0.5, L }; } // APDAILA: prancūziška eglutė
        const hb = matHook('herringMM', mat); // E7: lentos plotis × ilgis mm iš medžiagos rašto, kitaip 150 × 600
        const L = hb ? Math.max(2, Math.round(hb[1] / hb[0])) : 4;
        return { gen: 'herring', world: hb ? (2 * L * hb[0]) / 1000 : 1.2, S: 1024, depth: 0.5, rough: 0.5, L };
      }
      case 'tile': case 'marble': {
        // tikras plytelės dydis (REN-04): 60×120 → 4×2 plytelių tekstūroje, 2,4 × 2,4 m
        const td = tileDims(mat), mb = t === 'marble', g = tileGrid(td, mb ? 2 : 4), lay = mat.lay;
        const grout = matHook('jointMM', mat) || (mb ? 2 : 3);
        if (lay === 'herring') { // APDAILA: plytelių eglutė – plytelė L × W (L = ilgis ÷ plotis, ≥ 2)
          const Wc = Math.min(td[0], td[1]), Lc = Math.max(td[0], td[1]), L = Math.max(2, Math.round(Lc / Wc));
          return { gen: 'tileHerring', world: (2 * L * Wc) / 100, S: 1024, depth: 1.6, rough: 0.28, L, Wmm: Wc * 10, groutMM: grout };
        }
        if (lay === 'diag') { // įstrižai: kvadratinė plytelė (min kraštinė), periodas 2·s·√2
          const sc = Math.min(td[0], td[1]), P = (sc * 2 * Math.SQRT2) / 100;
          return { gen: 'tiles', world: P, worldV: P, S: 512, depth: 1.6, rough: 0.28, n: 1, groutMM: grout, tileMM: [sc * 10, sc * 10], marble: mb, layout: 'diag' };
        }
        const gg = g.slice();
        if (lay === 'offset' && gg[1] % 2) gg[1] *= 2;
        if (lay === 'third' && gg[1] % 3) gg[1] *= 3;
        return { gen: 'tiles', world: (gg[0] * td[0]) / 100, worldV: (gg[1] * td[1]) / 100, S: mb ? 1024 : 512, depth: mb ? 1.2 : 1.6, rough: mb ? 0.14 : 0.28, n: gg, groutMM: grout, tileMM: [td[0] * 10, td[1] * 10], marble: mb, layout: lay };
      }
      case 'brick': return { gen: 'bricks', world: mat.tile ? (4 * mat.tile) / 100 : 1.0, S: 512, depth: 6, rough: 0.88, mortarPx: 5 };
      case 'block': return { gen: 'bricks', world: 2.0, S: 512, depth: 2, rough: 0.92, block: true, mortarPx: 2.5 };
      // E7: procedūrinės tekstūros pakartojimas iš medžiagos įrašo (pbr.realSize, kai skenuoto rinkinio nėra), kitaip numatytasis
      case 'plaster': {
        // APDAILA: sienų raštai (mat.pat: stripes | slats | diamond | waves; patW – modulis mm)
        const WP = { stripes: [50, 8, 0.6, 0.15], slats: [40, 10, 0.9, 6], diamond: [62.5, 8, 0.75, 8], waves: [125, 4, 0.7, 6] };
        if (WP[mat.pat]) { const [U0, nU, rough, depth] = WP[mat.pat], U = mat.patW || U0; return { gen: 'wallpat', kind: mat.pat, nU, gapF: mat.patGap || 0.3, world: (nU * U * (mat.pat === 'stripes' ? 2 : 1)) / 1000, S: 512, depth, rough }; }
        return { gen: 'plaster', world: procWorld(mat, 1.0), S: 512, depth: 0.7, rough: 0.92 };
      }
      case 'concrete': return { gen: 'plaster', world: procWorld(mat, 2.0), S: 512, depth: 0.8, rough: 0.82, concrete: true };
      case 'carpet': return { gen: 'plaster', world: procWorld(mat, 0.5), S: 512, depth: 0.35, rough: 0.98 }; // E7: kilimas – smulkus pūkas (anksčiau be PBR)
      case 'stone': case 'panel': {
        // E7: skalūnas, fibrocemento plokštės – plytelių generatorius su tikru rašto dydžiu ir siūle (tik medžiagoms su raštu; kitaip be PBR)
        const P = matHook('patternOf', mat);
        if (P && (P.type === 'tiles' || P.type === 'panels') && P.w && P.h) {
          const td = [P.w / 10, P.h / 10], g = tileGrid(td, P.type === 'panels' ? 1 : 4);
          return { gen: 'tiles', world: (g[0] * td[0]) / 100, worldV: (g[1] * td[1]) / 100, S: 512, depth: t === 'stone' ? 2.5 : 1.2, rough: t === 'stone' ? 0.8 : 0.7, n: g, groutMM: P.joint != null ? P.joint : 3, tileMM: [P.w, P.h] };
        }
        // tapetai su skenuotu rinkiniu (Wallpaper001A): procedūrinis pagrindas, kol skenuotas neįkeltas
        if (t === 'panel' && matHook('scanOf', mat)) return { gen: 'plaster', world: 1.0, S: 512, depth: 0.4, rough: 0.9 };
        return null;
      }
      case 'sidingH': return { gen: 'siding', world: boardMM(mat) ? (8 * boardMM(mat)) / 1000 : 1.2, S: 512, depth: 6, rough: 0.72 };
      case 'sidingV': return { gen: 'siding', world: boardMM(mat) ? (8 * boardMM(mat)) / 1000 : 1.2, S: 512, depth: 6, rough: 0.72, vertical: true };
      case 'rooftile': return { gen: 'rooftile', world: 1.2, S: 512, depth: 14, rough: 0.62 };
      case 'seam': { const P = matHook('patternOf', mat); return { gen: 'seam', world: P && P.type === 'seam' && P.w ? (2 * P.w) / 1000 : 1.0, S: 512, depth: 9, rough: 0.38 }; } // 2 falcai tekstūroje
      case 'grass': return { gen: 'grass', world: 3.0, S: 1024, depth: 3, rough: 0.96 };
      case 'paving': return { gen: 'paving', world: 1.0, S: 512, depth: 5, rough: 0.86 };
      case 'gravel': return { gen: 'gravel', world: procWorld(mat, 1.0), S: 512, depth: 9, rough: 0.95 };
      default: return null;
    }
  }
  /* ---- Generavimas dalimis (agentas F, docs/reports/greitis-sablonas.md) ----
     Tekstūros sukuriamos iš karto su mažu vienspalviu pakaitalu (tie patys Texture objektai – medžiagų keisti nereikia),
     o tikras vaizdas skaičiuojamas fone ~12 ms gabalais. Baigus vaizdas pakeičiamas ir PBR_V padidinamas – View3D perpiešia.
     Ne pagrindinio ciklo atvaizdavimas (nuotrauka, PDF, vaizdo įrašas, spindulių sekimas, miniatiūros) prieš piešdamas
     užbaigia visus darbus (pbrFlush), todėl eksportuojama visada su pilnomis tekstūromis. N.View3D.pbrSync = true – senas būdas. */
  // programinė 2D drobė: įkeliant į WebGL nereikia laukti GPU (su GPU drobe texImage2D lauktų visų GPU darbų)
  const PBR_2D = { willReadFrequently: true };
  let PBR_V = 0, PBR_LOOP = false, PBR_MAIN = null, pbrTimer = 0;
  const PBR_Q = [];
  const pbrNow = () => performance.now();
  const pbrLazy = () => !(N.View3D && N.View3D.pbrSync);
  const PBR_LOG = (N.v3PrepLog = []);
  function pbrLog(e) { if (PBR_LOG.length < 300) PBR_LOG.push(Object.assign({ t: Math.round(pbrNow()) }, e)); }
  function pbrPump() {
    pbrTimer = 0;
    const t0 = pbrNow(), end = t0 + 12;
    while (PBR_Q.length && pbrNow() < end) { if (PBR_Q[0].step(end)) PBR_Q.shift(); }
    if (pbrNow() - t0 > 50) pbrLog({ k: 'tex', ms: Math.round(pbrNow() - t0) });
    if (PBR_Q.length) pbrTimer = setTimeout(pbrPump, 0);
  }
  function pbrQueue(job) { PBR_Q.push(job); if (!pbrTimer) pbrTimer = setTimeout(pbrPump, 0); }
  function pbrFlush() { while (PBR_Q.length) { const j = PBR_Q.shift(); while (!j.step(Infinity)); } }
  function pbrSwap(t, canvas) {
    if (t.userData.scan) return; // jau pakeista skenuota tekstūra (a-scan.js) – procedūrinė nebereikalinga
    t.image = canvas;
    t.dispose(); // kitas dydis – GPU tekstūra kuriama iš naujo
    t.needsUpdate = true;
    PBR_UP.push(t);
    pbrUpload();
  }
  // Baigtos tekstūros įkeliamos į GPU atskirame žingsnyje ir palaukiama (be blokavimo), kol GPU baigs (su mipmap'ais);
  // tik tada vaizdas perpiešiamas – kitaip kadras lauktų visų įkėlimų (programiniame GPU – sekundės).
  const PBR_UP = [];
  let pbrUpBusy = false;
  function pbrUpload() {
    if (pbrUpBusy || !PBR_UP.length) return;
    const r = PBR_MAIN;
    if (!r || PBR_LOOP) { PBR_UP.length = 0; PBR_V++; return; }
    pbrUpBusy = true;
    setTimeout(() => {
      const list = PBR_UP.splice(0);
      try { list.forEach((t) => r.initTexture(t)); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
      pbrFence(r, () => { pbrUpBusy = false; PBR_V++; pbrUpload(); });
    }, 0);
  }
  /** GPU laukiama be blokavimo: WebGL2 fenceSync + getSyncParameter (tikrinama kas 16 ms); WebGL1 – iškart. */
  function pbrFence(r, next, alive) {
    const gl = r.getContext();
    if (!gl.fenceSync) return setTimeout(next, 0);
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const t0 = pbrNow();
    const poll = () => {
      if (alive && !alive()) { gl.deleteSync(f); return; }
      if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED || pbrNow() - t0 > 20000) { gl.deleteSync(f); next(); } else setTimeout(poll, 16);
    };
    setTimeout(poll, 16);
  }
  /** Ar 3D vaizdas dar ruošiamas (foninės tekstūros ar šešėliuoklės) – kad miniatiūros ir pan. palauktų. */
  N.v3Preparing = (v) => PBR_Q.length > 0 || !!(v && v._compiling);
  function pbrPlaceholder(css) { const c = makeCanvas(4), x = c.getContext('2d', PBR_2D); x.fillStyle = css; x.fillRect(0, 0, 4, 4); return c; }
  /** Atvaizduoklio apgaubimas: ne pagrindinio ciklo render() prieš piešdamas užbaigia tekstūras. main – pagrindinis vaizdas. */
  function pbrHookRenderer(r, main) {
    if (!r || r._pbrHook) return r;
    r._pbrHook = true;
    if (main) PBR_MAIN = r;
    try { r.capabilities.getMaxAnisotropy(); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ } // sinchroninė užklausa dabar, kol GPU laisvas (vėliau ji lauktų visų GPU darbų)
    const orig = r.render;
    r.render = function (scene, cam) {
      const t0 = pbrNow();
      if (!PBR_LOOP && PBR_Q.length) pbrFlush();
      const t1 = pbrNow();
      const res = orig.call(this, scene, cam);
      const t2 = pbrNow();
      if (t2 - t0 > 50) pbrLog({ k: 'render', ms: Math.round(t2 - t0), flush: Math.round(t1 - t0), loop: PBR_LOOP, main: !!main, rt: !!this.getRenderTarget() });
      return res;
    };
    return r;
  }
  /** Po scenos sukūrimo: naujų medžiagų šešėliuoklės kompiliuojamos po vieną (~30 ms gabalais), kol jos ruošiamos,
      pagrindinis ciklas nepiešia (lieka ankstesnis kadras) ir rodoma eiga. Su KHR_parallel_shader_compile (tikra GPU) –
      renderer.compileAsync. N.View3D.syncCompile = true – senas būdas. */
  const PBR_WARM = new WeakSet();
  function pbrAfterBuild(v) {
    if ((N.View3D && N.View3D.syncCompile) || !v || !v.renderer || !v.renderer.compile) return;
    const r = v.renderer, props = r.properties;
    const reps = [], seen = new Set();
    v.scene.traverse((o) => {
      const ms = o.material;
      if (!ms) return;
      const one = Array.isArray(ms) ? ms : [ms];
      const k = one.map((m) => m.uuid).join(',') + (o.isInstancedMesh ? 'i' : '') + (o.isPoints ? 'p' : o.isLine ? 'l' : o.isSprite ? 's' : '');
      if (seen.has(k)) return;
      seen.add(k);
      if (one.every((m) => PBR_WARM.has(m))) return; // jau paruošta (ir GPU „apšildyta“) – taip pat ir nutraukto paruošimo likutis
      reps.push(o);
    });
    if (!reps.length) return;
    // paprastesnės medžiagos pirma – programinio GPU paruošimo darbai pasiskirsto po kelis žingsnius
    const cx = (o) => [].concat(o.material).reduce((a, m) => a + (m.map ? 1 : 0) + (m.normalMap ? 2 : 0) + (m.roughnessMap ? 1 : 0) + (m.transparent ? 1 : 0), 0);
    reps.sort((a, b) => cx(a) - cx(b));
    const tok = (v._pbrTok = (v._pbrTok || 0) + 1);
    const t0 = pbrNow();
    v._compiling = true;
    const finish = () => { if (v._pbrTok !== tok) return; if (par || (N.View3D && N.View3D.noWarm)) reps.forEach((o) => [].concat(o.material).forEach((m) => PBR_WARM.add(m))); v._compiling = false; v.dirty = true; v.compileMs = pbrNow() - t0; pbrProgress(v, 1); };
    const par = r.extensions && r.extensions.has && r.extensions.has('KHR_parallel_shader_compile'); // has() – be įspėjimo konsolėje
    if (par && r.compileAsync) {
      pbrProgress(v, 0);
      r.compileAsync(v.scene, v.cam).then(finish, finish);
      setTimeout(finish, 15000);
      return;
    }
    const tmp = new T.Object3D();
    let i = 0;
    // 2 etapas – „apšilimas“: kiekvienas objektas nupiešiamas į 1 taško (scissor) sritį ir palaukiama GPU (readPixels),
    // nes programinis GPU (SwiftShader) tikrąjį šešėliuoklės kompiliavimą atlieka per pirmą piešimą – kitaip visa tai
    // susikauptų į vieną pirmą kadrą (kelios sekundės).
    const warm = new T.Scene();
    warm.matrixWorldAutoUpdate = true;
    const lights = [];
    let w = 0;
    const px = new Uint8Array(4);
    // GPU laukiama be blokavimo: WebGL2 fenceSync + getSyncParameter (tikrinama kas 16 ms); WebGL1 – readPixels iš mažo buferio
    let syncRT = null;
    // Sinchronizuojama nuskaitant 1 tašką iš mažo atskiro buferio: tik taip programinis GPU (ANGLE/SwiftShader) iš tikrųjų
    // įvykdo (ir sukompiliuoja) šį piešimą dabar, šiame trumpame žingsnyje; „fence“ jo neprivertė – darbas susikaupdavo į pirmą kadrą.
    const gpuWait = (next) => {
      try {
        if (!syncRT) { syncRT = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }); r.setRenderTarget(syncRT); r.clear(); r.setRenderTarget(null); }
        const ts = pbrNow();
        r.readRenderTargetPixels(syncRT, 0, 0, 1, 1, px);
        if (pbrNow() - ts > 50) pbrLog({ k: 'sync', ms: Math.round(pbrNow() - ts), w });
      } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
      setTimeout(next, 0);
    };
    // vienas objektas į 1 taško (scissor) sritį, be šešėlių žemėlapio atnaujinimo (jį nupieš galutinis kadras)
    const drawOne = (o, shadow) => {
      const sm = r.shadowMap, smNeeds = sm.needsUpdate, smAuto = sm.autoUpdate;
      const sc = new T.Vector4(), vp = new T.Vector4();
      r.getScissor(sc); r.getViewport(vp);
      const scT = r.getScissorTest(), fc = o.frustumCulled;
      try {
        warm.fog = v.scene.fog; warm.environment = v.scene.environment; warm.background = null;
        r.setScissorTest(true); r.setScissor(0, 0, 1, 1);
        o.frustumCulled = false;
        warm.children = lights.concat([o]);
        sm.autoUpdate = false; sm.needsUpdate = shadow !== false; // šešėlių pasas tik šiam objektui – jo „gylio“ šešėliuoklė irgi paruošiama
        PBR_LOOP = true; // ne eksportas – tekstūrų neužbaiginėti
        r.render(warm, v.cam);
      } finally {
        PBR_LOOP = false; o.frustumCulled = fc; warm.children = [];
        r.setScissorTest(scT); r.setScissor(sc); r.setViewport(vp);
        sm.autoUpdate = smAuto; sm.needsUpdate = smNeeds;
      }
    };
    const warmStep = () => {
      if (v._pbrTok !== tok) return;
      // kol kuriamas vaizdas (spindulių sekimas, nuotrauka, video) – palaukti: medžiagos tuo metu laikinai pakeistos
      // (pvz. stiklas su „transmission“ rastrui nesikompiliuoja), be to, neatimame procesoriaus laiko (C1)
      if (v._busy) { setTimeout(warmStep, 250); return; }
      if (w >= reps.length) { if (syncRT) syncRT.dispose(); r.shadowMap.needsUpdate = true; return finish(); }
      const o = reps[w++], ts = pbrNow();
      try { drawOne(o); [].concat(o.material).forEach((m) => PBR_WARM.add(m)); } catch (e) { w = reps.length; }
      const dt = pbrNow() - ts;
      if (dt > 50) pbrLog({ k: 'warm', ms: Math.round(dt), o: o.name || o.type });
      pbrProgress(v, 0.5 + (0.5 * w) / reps.length);
      gpuWait(warmStep);
    };
    // paskutinis žingsnis: visa scena su šešėlių žemėlapiu į 1 tašką – šešėlių šešėliuoklės ir viršūnių darbas atskirai nuo pirmo kadro
    const fullWarm = () => {
      if (v._pbrTok !== tok) return;
      if (v._busy) { setTimeout(fullWarm, 250); return; }
      const ts = pbrNow(), sc = new T.Vector4(), vp = new T.Vector4(), scT = r.getScissorTest();
      r.getScissor(sc); r.getViewport(vp);
      try {
        r.setScissorTest(true); r.setScissor(0, 0, 1, 1);
        r.shadowMap.needsUpdate = true;
        PBR_LOOP = true;
        r.render(v.scene, v.cam);
      } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ } finally { PBR_LOOP = false; r.setScissorTest(scT); r.setScissor(sc); r.setViewport(vp); }
      pbrLog({ k: 'full', ms: Math.round(pbrNow() - ts) });
      gpuWait(() => { r.shadowMap.needsUpdate = true; finish(); });
    };
    const startWarm = () => {
      v.scene.updateMatrixWorld();
      v.scene.traverse((o) => { if (o.isLight) lights.push(o); });
      if (r._pbrPrimed) return warmStep();
      // pradžia: paprasčiausias objektas – GPU paruošimas (kadro buferiai, JIT) neužsikrauna ant pirmos medžiagos
      r._pbrPrimed = true;
      const pm = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), new T.MeshBasicMaterial());
      try { drawOne(pm, false); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
      gpuWait(() => {
        pm.material.dispose();
        pm.material = new T.MeshStandardMaterial();
        try { drawOne(pm, false); } catch (e) { /* GPU išankstinis paruošimas neprivalomas – nepavykus tai atliks pirmas kadras */ }
        gpuWait(() => { pm.geometry.dispose(); pm.material.dispose(); warmStep(); });
      });
    };
    const step = () => {
      if (v._pbrTok !== tok) return;
      const end = pbrNow() + 30;
      try {
        while (i < reps.length && pbrNow() < end) {
          const o = reps[i++], ts = pbrNow();
          tmp.children = [o];
          r.compile(tmp, v.cam, v.scene).forEach((m) => { const pr = props.get(m).currentProgram; if (pr) pr.getUniforms(); });
          const dt = pbrNow() - ts;
          if (dt > 50) pbrLog({ k: 'compile', ms: Math.round(dt), o: o.name || o.type, m: [].concat(o.material).map((m) => m.type + (m.name ? ':' + m.name : '')).join(',') });
        }
      } catch (e) { i = reps.length; }
      tmp.children = [];
      if (i < reps.length) { pbrProgress(v, (0.5 * i) / reps.length); setTimeout(step, 0); } else if (N.View3D && N.View3D.noWarm) finish(); else startWarm();
    };
    pbrProgress(v, 0);
    setTimeout(step, 0);
  }
  function pbrProgress(v, x) {
    if (!v.el) return;
    let el = v._prepEl;
    if (x >= 1) { if (el) { el.remove(); v._prepEl = null; } return; }
    if (!el) {
      el = v._prepEl = document.createElement('div');
      el.className = 'v3prep';
      el.style.cssText = 'position:absolute;left:12px;bottom:12px;z-index:6;font:600 12px Inter,sans-serif;background:rgba(17,19,23,.72);color:#fff;border-radius:8px;padding:5px 9px;pointer-events:none';
      if (getComputedStyle(v.el).position === 'static') v.el.style.position = 'relative';
      v.el.appendChild(el);
    }
    const tr = N.t ? N.t('Ruošiamas 3D vaizdas…') : 'Ruošiamas 3D vaizdas…';
    el.textContent = tr + ' ' + Math.round(x * 100) + ' %';
  }
  function pbrField(mat, sp) {
    const key = mat.tex + '|' + tileKey(mat) + (mat.pat ? '|' + mat.pat + (mat.patN || mat.patL || '') + (mat.patW || '') : '') + (mat.joint ? '|j' + mat.joint : '') + (glossOf(mat) ? '|g' + glossOf(mat) : '') + (mat.lay ? '|' + mat.lay : '');
    if (PBR_FIELDS.has(key)) return PBR_FIELDS.get(key);
    const S = sp.S, n = S * S;
    const spec = Object.assign({ seed: hashStr('pbr' + key) % 100000 }, sp);
    const fn = PBR_GEN[sp.gen](spec);
    const m = new Float32Array(n), k = new Float32Array(n), hs = new Float32Array(n), h = new Float32Array(n), ro = new Float32Array(n);
    const o = { m: 1, k: 0, hs: 0, h: 0, r: 0 };
    const mk = (c) => {
      const t = new T.CanvasTexture(c);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.colorSpace = T.NoColorSpace;
      t.anisotropy = 8;
      t.repeat.set(1 / sp.world, 1 / (sp.worldV || sp.world));
      return t;
    };
    const r0 = Math.round(Math.min(1, Math.max(0.03, sp.rough)) * 255);
    const f = { S, m, k, hs, normal: mk(pbrPlaceholder('rgb(128,128,255)')), rough: mk(pbrPlaceholder(`rgb(${r0},${r0},${r0})`)), world: sp.world, worldV: sp.worldV || sp.world, ready: false };
    let phase = 0, y = 0, nc, nctx, nimg, nd, rc, rctx, rimg, rd;
    const pxmm = (sp.world * 1000) / S;
    const kk = sp.depth / pxmm / 2;
    f.job = {
      step(end) {
        if (f.ready) return true;
        // 1) detalių laukas
        while (phase === 0 && y < S) {
          const v = (y + 0.5) / S;
          for (let x = 0; x < S; x++) {
            o.m = 1; o.k = 0; o.hs = 0; o.h = 0; o.r = 0;
            fn((x + 0.5) / S, v, o, S);
            const i = y * S + x;
            m[i] = o.m; k[i] = o.k; hs[i] = o.hs; h[i] = o.h; ro[i] = o.r;
          }
          y++;
          if (pbrNow() > end) return false;
        }
        if (phase === 0) {
          phase = 1; y = 0;
          nc = makeCanvas(S); nctx = nc.getContext('2d', PBR_2D); nimg = nctx.createImageData(S, S); nd = nimg.data;
          rc = makeCanvas(S); rctx = rc.getContext('2d', PBR_2D); rimg = rctx.createImageData(S, S); rd = rimg.data;
        }
        // 2) normalės (drobės y žemyn = tekstūros v žemyn) ir šiurkštumas
        while (y < S) {
          const yu = ((y - 1 + S) % S) * S, yd = ((y + 1) % S) * S, yr = y * S;
          for (let x = 0; x < S; x++) {
            const xl = (x - 1 + S) % S, xr = (x + 1) % S;
            const dx = (h[yr + xr] - h[yr + xl]) * kk;
            const dy = (h[yd + x] - h[yu + x]) * kk;
            const nx = -dx, ny = dy, inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
            const j = (yr + x) * 4;
            nd[j] = (nx * inv * 0.5 + 0.5) * 255; nd[j + 1] = (ny * inv * 0.5 + 0.5) * 255; nd[j + 2] = (inv * 0.5 + 0.5) * 255; nd[j + 3] = 255;
            const r = Math.min(1, Math.max(0.03, sp.rough + ro[yr + x])) * 255;
            rd[j] = r; rd[j + 1] = r; rd[j + 2] = r; rd[j + 3] = 255;
          }
          y++;
          if (y < S && pbrNow() > end) return false;
        }
        nctx.putImageData(nimg, 0, 0);
        rctx.putImageData(rimg, 0, 0);
        f.ready = true;
        pbrSwap(f.normal, nc);
        pbrSwap(f.rough, rc);
        return true;
      },
    };
    PBR_FIELDS.set(key, f);
    if (pbrLazy()) pbrQueue(f.job); else f.job.step(Infinity);
    return f;
  }
  function jointColor(mat) {
    if (mat.joint) return mat.joint; // APDAILA: pasirinkta siūlių spalva
    const col = mat.color || '#999999';
    switch (mat.tex) {
      case 'tile': case 'marble': return lum(col) > 0.45 ? shade(col, -0.18) : shade(col, 0.35);
      case 'brick': return lum(col) > 0.6 ? shade(col, -0.2) : shade(col, 0.45);
      case 'block': return shade(col, -0.12);
      default: return shade(col, -0.35);
    }
  }
  function rgbOf(css) {
    if (css[0] === '#') return hexToRgb(css);
    const m = css.match(/\d+/g);
    return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
  }
  /** Grąžina {map, normalMap, roughnessMap} arba null (tada naudojama paprasta tekstūra). Tekstūros iš karto – su pakaitalu, žr. pbrField. */
  function pbrSet(mat) {
    if (N.View3D && N.View3D.noPBR) return null;
    const sp = pbrSpec(mat);
    if (!sp) return null;
    const key = mat.tex + '|' + mat.color + '|' + tileKey(mat) + (mat.pat ? '|' + mat.pat + (mat.patN || mat.patL || '') + (mat.patW || '') : '') + (mat.joint ? '|j' + mat.joint : '') + (glossOf(mat) ? '|g' + glossOf(mat) : '') + (mat.lay ? '|' + mat.lay : '');
    if (PBR_SETS.has(key)) return PBR_SETS.get(key);
    const f = pbrField(mat, sp);
    const map = new T.CanvasTexture(pbrPlaceholder(mat.color || '#999999'));
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    map.repeat.set(1 / f.world, 1 / f.worldV);
    const set = { map, normalMap: f.normal, roughnessMap: f.rough, mat };
    PBR_SETS.set(key, set);
    const job = {
      done: false,
      step(end) {
        if (job.done) return true;
        if (!f.ready && !f.job.step(end)) return false;
        const S = f.S, c = makeCanvas(S), ctx = c.getContext('2d', PBR_2D), img = ctx.createImageData(S, S), d = img.data;
        const [br, bg, bb] = hexToRgb(mat.color || '#999999');
        const [jr, jg, jb] = rgbOf(jointColor(mat));
        for (let i = 0, n = S * S; i < n; i++) {
          const m = f.m[i], hs = f.hs[i], k = f.k[i];
          let r = br * m * (1 + hs * 0.05), g = bg * m * (1 + hs * 0.012), b = bb * m * (1 - hs * 0.07);
          if (k > 0) { const jm = 0.9 + 0.2 * (m - 1) + 0.1; r = r * (1 - k) + jr * jm * k; g = g * (1 - k) + jg * jm * k; b = b * (1 - k) + jb * jm * k; }
          const j = i * 4;
          d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
        job.done = true;
        pbrSwap(map, c);
        return true;
      },
    };
    if (pbrLazy()) pbrQueue(job); else job.step(Infinity);
    return set;
  }
  /** Žolė: didelio mastelio dėmės be pasikartojančio raštelio (ta pati tekstūra, dvigubai atrinkta kitu masteliu). */
  function pbrGrassMacro(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          vec3 gm1 = texture2D(map, vMapUv * 0.093 + vec2(0.31, 0.17)).rgb;
          vec3 gm2 = texture2D(map, vMapUv * 0.027 + vec2(0.71, 0.43)).rgb;
          float gv = (gm1.g - gm2.g) / max(0.02, gm2.g);
          diffuseColor.rgb *= 1.0 + clamp(gv, -0.5, 0.5) * 0.55;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.06, 0.62), smoothstep(0.03, 0.12, (gm2.g - gm1.g) / max(0.02, gm2.g)) * 0.22);
        #endif`);
    };
    mat.customProgramCacheKey = () => 'grassMacro';
  }
  /** Stiklas su Frenelio atspindžiu: dangus atsispindi stipriau žiūrint įstrižai, pro stiklą matosi vidus.
      Spalva = atspindys + praleista šviesa · (1 − α); maišymas ONE / ONE_MINUS_SRC_ALPHA. */
  function pbrGlass(mat) {
    mat.color.set('#1e262c');
    mat.metalness = 0;
    mat.roughness = 0.03;
    mat.envMapIntensity = 1.25;
    mat.blending = T.CustomBlending;
    mat.blendSrc = T.OneFactor;
    mat.blendDst = T.OneMinusSrcAlphaFactor;
    mat.blendEquation = T.AddEquation;
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float gNV = abs(dot(normalize(normal), normalize(vViewPosition)));
        float gF = 0.04 + 0.96 * pow(1.0 - gNV, 5.0);
        float gA = clamp(1.0 - (1.0 - gF) * 0.8, 0.0, 1.0) * clamp(opacity / 0.28, 0.0, 3.0);
        gl_FragColor = vec4(outgoingLight, clamp(gA, 0.0, 1.0));`);
    };
    mat.customProgramCacheKey = () => 'fresnelGlass';
  }
  N.pbrSet = pbrSet;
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
    const mk = (im, bg, bevel) => {
      const c = makeCanvas(CW);
      c.width = CW; c.height = CH;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = bg; x.fillRect(0, 0, CW, CH);
      for (let j = 0, k = 0; j < g[1]; j++) for (let i = 0; i < g[0]; i++, k++) {
        const x0 = (i * td[0] * 10 + groutMM / 2) * ppx, x1 = ((i + 1) * td[0] * 10 - groutMM / 2) * ppx;
        const y0 = (j * td[1] * 10 + groutMM / 2) * ppy, y1 = ((j + 1) * td[1] * 10 - groutMM / 2) * ppy;
        const [cx, cy] = cells[k];
        x.drawImage(im, cx * S.pitch + S.inset, cy * S.pitch + S.inset, S.size, S.size, x0, y0, x1 - x0, y1 - y0);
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
    const color = mk(a.color, `rgb(${a.grout.join(',')})`, false);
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

  /* ================= Tonų atvaizdavimas ir ekspozicija (REN-01, REN-02) – C1 =================
     Trys režimai: „neutral“ – Khronos PBR Neutral (numatytasis: katalogo spalvos lieka beveik nepakitusios),
     „agx“ – AgX (kinematografinis), „aces“ – ACES Filmic. three.js r158 dar neturi Neutral ir AgX, todėl jie įrašomi į
     tonemapping_pars_fragment: Neutral – kaip CustomToneMapping, AgX – vietoje ReinhardToneMapping (Reinhard programoje
     nenaudojamas). Kadangi kiekvienas režimas turi atskirą renderer.toneMapping reikšmę, three.js pats perkompiliuoja
     šešėliuokles, o kelio sekimo vaizdui keičiasi tik baigiamasis apdorojimas (FINAL_FS) – perrenderinti nereikia.
     Spalvų tekstūros – sRGB, normalių / šiurkštumo – tiesinės (a-pbr.js, a-scan.js), išvestis – sRGB. */
  const TM_GLSL = `
vec3 NamasNeutral( vec3 color ) {
	// Khronos PBR Neutral – formulė pagal Khronos aprašą (kaip three.js r162 realizacijoje, MIT)
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 namasAgxContrast( vec3 x ) {
	vec3 x2 = x * x; vec3 x4 = x2 * x2;
	return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
vec3 NamasAgX( vec3 color ) {
	// AgX (Troy Sobotka; minimali realizacija kaip three.js r160)
	const mat3 S2R = mat3( vec3( 0.6274, 0.0691, 0.0164 ), vec3( 0.3293, 0.9195, 0.0880 ), vec3( 0.0433, 0.0113, 0.8956 ) );
	const mat3 R2S = mat3( vec3( 1.6605, - 0.1246, - 0.0182 ), vec3( - 0.5876, 1.1329, - 0.1006 ), vec3( - 0.0728, - 0.0083, 1.1187 ) );
	const mat3 Inset = mat3( vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ), vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ), vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 ) );
	const mat3 Outset = mat3( vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ), vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ), vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 ) );
	const float MinEv = - 12.47393, MaxEv = 4.026069;
	color *= toneMappingExposure;
	color = Inset * ( S2R * color );
	color = clamp( ( log2( max( color, 1e-10 ) ) - MinEv ) / ( MaxEv - MinEv ), 0.0, 1.0 );
	color = Outset * namasAgxContrast( color );
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	return clamp( R2S * color, 0.0, 1.0 );
}
`;
  (function patchToneMapping() {
    const S = T.ShaderChunk;
    let c = S && S.tonemapping_pars_fragment;
    if (!c || c.includes('NamasNeutral')) return;
    const r0 = c;
    c = c.replace(/vec3 ReinhardToneMapping\( vec3 color \) \{[\s\S]*?\n\}/, 'vec3 ReinhardToneMapping( vec3 color ) { return NamasAgX( color ); }');
    c = c.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { return NamasNeutral( color ); }');
    if (c === r0 || !c.includes('return NamasAgX') || !c.includes('return NamasNeutral')) { console.warn('Tonų atvaizdavimo šešėliuoklė nepakeista'); return; }
    S.tonemapping_pars_fragment = c.replace('vec3 ReinhardToneMapping( vec3 color ) { return NamasAgX', TM_GLSL + '\nvec3 ReinhardToneMapping( vec3 color ) { return NamasAgX');
  })();
  const TONE_MODES = { neutral: T.CustomToneMapping, agx: T.ReinhardToneMapping, aces: T.ACESFilmicToneMapping };
  // pagrindinė ekspozicija pagal režimą: scenos šviesos suderintos su ACES (jis ~0,6 karto „šviesina“), Neutral ir AgX –
  // kad bendras šviesumas būtų panašus. Vartotojo EV pridedamas prie šios.
  const TONE_BASE = { neutral: 1.3, agx: 1.25, aces: 1.0 }; // AgX 1,6 → 1,25: su 1,6 vaizdas buvo išblukęs (C1b)
  N.TONE_MODES = Object.keys(TONE_MODES);
  function toneModeOf(name) { return TONE_MODES[name] != null ? TONE_MODES[name] : TONE_MODES.neutral; }
  function toneBase(name) { return TONE_BASE[name] || 1; }

  /* ================= APDAILA (A): grindjuostės, karnizai, vidaus / išorės palangės, lubų šablonai, slaptų durų dekoras =================
     Kviečiama iš buildScene (e-view.js: safe(() => buildApdaila(ctx, li), 'apdaila ' + li)) po buildFloors / buildOpenings.
     Duomenys: r.skirting / r.cornice (N.Apdaila.trims), o.sillMat (N.APDAILA.sills), lubų medžiagos m.tpl + r.ceilP (N.Apdaila.ceilTpl),
     durų tipo `secret` (N.DOOR_TYPES). Visa geometrija – paprastos dėžės (sujungiamos pagal medžiagą), be išorinių išteklių. cm → m per M(). */
  const ap3Hash = (s) => { let h = 2166136261; for (let i = 0; i < String(s).length; i++) { h ^= String(s).charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const ap3Rand = (seed) => { let a = Math.floor(seed * 4294967296) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /** Spalva iš pavadinimo žodžių (prielaida – tikslinama): balta pagal nutylėjimą. */
  function ap3Col(name, def) {
    const s = String(name || '').toLowerCase();
    if (/baltic brown/.test(s)) return '#6e4a38';
    if (/nero|assoluto/.test(s)) return '#1e1f20';
    if (/carrara|calacatta|marmur/.test(s)) return '#e9e7e2';
    if (/travertin|kalkakmen/.test(s)) return '#d9cbb0';
    if (/g603|granit|star galaxy/.test(s)) return '#8d8f91';
    if (/8017|ruda skarda|ruda 1/.test(s)) return '#45322e';
    if (/7016/.test(s)) return '#383e42';
    if (/cinkuot/.test(s)) return '#b7babc';
    if (/juod|antracit|grafit/.test(s)) return '#2b2b2c';
    if (/pilk|sidabr|inox|nerūd|nerud|aliuminio/.test(s)) return '#a4a6a8';
    if (/riešut|riesut|tamsus|wenge|venge/.test(s)) return '#5b3d28';
    if (/ąžuol|azuol|medžio|medzio|ruda|riešut|uosio|medin|masyv|bukas|pušies|pusies/.test(s)) return '#b08a5c';
    if (/bež|bez|kremin|smėl|smel/.test(s)) return '#e3d8c3';
    return def || '#f3f3ef';
  }
  const ap3Mat = (hex, o) => plain(hex, Object.assign({ roughness: 0.55 }, o || {}));
  const ap3Led = () => cached('ap3led', () => new T.MeshBasicMaterial({ color: '#fff1cf' }));
  const ap3Dark = () => plain('#1c1d1f', { roughness: 0.9 });
  function ap3Box(g, mat, x0, y0, z0, x1, y1, z1) {
    const m = new T.Mesh(new T.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    g.add(m);
    return m;
  }
  /** Gabalas išilgai kraštinės a→b (plano cm): s0..s1 (cm nuo a), nuo sienos į vidų d0..d1 (cm), aukštis y0..y1 (m). */
  function ap3Seg(g, mat, a, u, nIn, s0, s1, d0, d1, y0, y1) {
    const len = M(s1 - s0), th = M(d1 - d0);
    if (len <= 0.002 || th <= 0.0005) return;
    const hy = y1 - y0, geo = new T.BoxGeometry(len, hy, th), uv = geo.attributes.uv, jit = (ap3Hash(Math.round(a[0] * 7 + s0) + '|' + Math.round(a[1] * 5 + y0 * 100)) % 997) / 100;
    // UV metrais (kad medienos / dažų tekstūra neišsitemptų): ±x sienelės – gylis × aukštis, ±y – ilgis × gylis, ±z – ilgis × aukštis
    for (let f = 0; f < 6; f++) { const su = f < 2 ? th : len, sv = f < 2 ? hy : f < 4 ? th : hy; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su + jit, uv.getY(i) * sv); } }
    const m = new T.Mesh(geo, mat);
    const mid = (s0 + s1) / 2, dm = (d0 + d1) / 2;
    m.position.set(M(a[0] + u[0] * mid + nIn[0] * dm), (y0 + y1) / 2, M(a[1] + u[1] * mid + nIn[1] * dm));
    m.rotation.y = Math.atan2(-u[1], u[0]);
    g.add(m);
  }
  function ap3Flush(ctx, g, li, part) {
    if (!g.children.length) return;
    try {
      const parts = mergeByMaterial(g);
      g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
      g.clear();
      for (const pt of parts) g.add(new T.Mesh(pt.geo, pt.mat));
    } catch (e) { console.error('Apdailos sujungimas', e); }
    g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.userData.disposable = true; } });
    Object.assign(g.userData, { stage: 'interior', level: li, part, disposable: true });
    ctx.root.add(g);
  }
  const ap3Area = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

  /** Pusė sienos storio prie kambario kraštinės i (kambario daugiakampis eina sienos ašimi – apdaila turi būti sienos paviršiuje). */
  function ap3Half(ctx, li, r, i) {
    const g = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(ctx.p, li));
    const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], d = (pt, w) => { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L = Math.hypot(dx, dy) || 1; return Math.abs((pt[0] - w.a[0]) * dy - (pt[1] - w.a[1]) * dx) / L; };
    let t = 0;
    for (const w of g.walls) if (w.t && d(a, w) < 3 && d(b, w) < 3) t = Math.max(t, w.t);
    return (t || 12) / 2;
  }

  /* ---------- grindjuostės ir karnizai ---------- */
  /** Grindjuostės / karnizo medžiaga: mediena (nedažyta) – smulkių rievių PBR (woodfine + normalės); dažyta MDF / PVC – lygi pusiau blizgi. */
  function ap3TrimMat(pr) {
    const txt = (pr.n || '') + ' ' + (pr.mat || '') + ' ' + (pr.col || ''), hex = ap3Col(txt, '#f3f3ef');
    const wood = /pušis|pusis|ąžuol|azuol|uosis|uosi|medien|riešut|bukas|beržas|maumedis|wood|oak|pine/i.test(txt) && !/balt|(?<!ne)dažyt|white|MDF|PVC|MPP|CPL/i.test(txt);
    if (wood && typeof matOf === 'function') { try { return matOf({ id: 'ap3tw|' + hex, tex: 'woodfine', color: hex }); } catch (e) { /* paprasta medžiaga */ } }
    return ap3Mat(hex, { roughness: 0.42 });
  }
  function ap3Trims(ctx, li, rooms, z0, H) {
    const p = ctx.p, TR = N.Apdaila && N.Apdaila.trims;
    if (!TR) return;
    const g = new T.Group();
    for (const r of rooms) for (const kind of ['skirting', 'cornice']) {
      const c = TR.of(r, kind);
      if (!c) continue;
      const pr = c.pr, big = Math.max(pr.w || 60, pr.h || 20) / 10, small = Math.min(pr.w || 60, pr.h || 20) / 10;
      const hh = c.h && c.h !== pr.h ? c.h / 10 : big, th = kind === 'skirting' ? Math.max(1, small) : Math.max(2, Math.min(hh, 12));
      const col = ap3TrimMat(pr);
      const sgn = ap3Area(r.pts) >= 0 ? 1 : -1;
      const gaps = kind === 'skirting' ? TR.doorGaps(p, r) : [];
      const yb = kind === 'skirting' ? M(z0) + 0.012 : M(z0 + H) - M(hh) - 0.004, hm = M(hh);
      // profilis laiptais (nuo pagrindo): grindjuostė – storas pagrindas, siaurėjantis viršus; karnizas – siaurėja žemyn nuo lubų
      const steps = kind === 'skirting' ? [[0, 0.72, 1], [0.72, 0.9, 0.78], [0.9, 1, 0.5]] : [[0, 0.34, 0.34], [0.34, 0.67, 0.67], [0.67, 1, 1]];
      for (let i = 0; i < r.pts.length; i++) {
        const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], L = G.dist(a, b);
        if (L < 5) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nIn = [-u[1] * sgn, u[0] * sgn];
        const hw = ap3Half(ctx, li, r, i), cuts = gaps.filter((q) => q.edge === i).map((q) => { const s = (q.o.x - a[0]) * u[0] + (q.o.y - a[1]) * u[1]; return [s - q.w / 2, s + q.w / 2]; }).sort((m, n) => m[0] - n[0]);
        let s = 0;
        for (const [c0, c1] of cuts.concat([[L, L]])) { if (c0 > s) for (const [f0, f1, dp] of steps) ap3Seg(g, col, a, u, nIn, s, Math.min(c0, L), hw, hw + th * dp, yb + hm * f0, yb + hm * f1); s = Math.max(s, c1); }
      }
    }
    ap3Flush(ctx, g, li, 'trim');
  }


  /* ---------- sienų plytelių zonos (r.tileZones): prijuostė, dušas, vonios sienos – su listeliais; angos išpjautos ---------- */
  function ap3Quad(u0, u1, y0, y1, a, u, nIn, off, flip) { // plokštuma sienoje: u0..u1 (cm išilgai), y0..y1 (cm aukštyje), UV – metrai
    const P = (s, y) => [M(a[0] + u[0] * s + nIn[0] * off), M(y), M(a[1] + u[1] * s + nIn[1] * off)];
    const v = [P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)], uv = [[M(u0), M(y0)], [M(u1), M(y0)], [M(u1), M(y1)], [M(u0), M(y1)]];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv.flat(), 2));
    g.setAttribute('normal', new T.Float32BufferAttribute([nIn[0], 0, nIn[1], nIn[0], 0, nIn[1], nIn[0], 0, nIn[1], nIn[0], 0, nIn[1]], 3));
    g.setIndex(flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
    return g;
  }
  function ap3Zones(ctx, li, rooms, z0) {
    const p = ctx.p, Z = N.Apdaila && N.Apdaila.zones;
    if (!Z) return;
    const g = new T.Group();
    for (const r of rooms) {
      if (!r.tileZones || !r.tileZones.length) continue;
      const sgn = ap3Area(r.pts) >= 0 ? 1 : -1;
      for (const z of r.tileZones) {
        if (!N.MAT[z.mat] || z.edge == null || !r.pts[z.edge]) continue;
        const a = r.pts[z.edge], b = r.pts[(z.edge + 1) % r.pts.length], L = G.dist(a, b);
        if (L < 5) continue;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nIn = [-u[1] * sgn, u[0] * sgn], mat = finMat(z.mat), hw = ap3Half(ctx, li, r, z.edge);
        for (const q of Z.rects(p, r, z)) {
          const geo = ap3Quad(q.s0, q.s1, z0 + q.y0 + 1.2, z0 + q.y1, a, u, nIn, hw + 0.6, sgn < 0);
          g.add(new T.Mesh(geo, mat));
        }
        if (z.border && z.border.col) {
          const bm = ap3Mat(z.border.col, { roughness: 0.2, metalness: z.border.col === '#c9a227' || z.border.col === '#8f9296' ? 0.6 : 0 });
          const b0 = z.border.y, b1 = z.border.y + (z.border.h || 6);
          for (const q of Z.rects(p, r, Object.assign({}, z, { y0: b0, y1: b1 }))) ap3Seg(g, bm, a, u, nIn, q.s0, q.s1, hw + 0.6, hw + 1.5, M(z0) + M(q.y0), M(z0) + M(q.y1));
        }
      }
    }
    ap3Flush(ctx, g, li, 'tilezone');
  }

  /* ---------- palangės ---------- */
  function ap3Sills(ctx, li, z0) {
    const p = ctx.p, g = N.levelGeom(p, li), G3 = new T.Group();
    const SL = (N.APDAILA && N.APDAILA.sills) || [];
    for (const at of g.openings) {
      const o = at.o, w = at.wall;
      if (!w || o.kind !== 'window' || !o.sillMat) continue;
      const sm = typeof o.sillMat === 'string' ? { in: o.sillMat, out: null } : o.sillMat;
      const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      const off = w.t / 2 + 15, rp = roomAt(g.rooms, [c[0] + n[0] * off, c[1] + n[1] * off]), rn = roomAt(g.rooms, [c[0] - n[0] * off, c[1] - n[1] * off]);
      const ext = !rp && rn ? 1 : !rn && rp ? -1 : 0, sIn = ext ? -ext : 1;
      const grp = new T.Group();
      const yb = M(z0 + (o.sill || 0));
      const prod = (id) => SL.find((x) => x.id === id) || null;
      // vidaus palangė – į kambarį (sIn pusėje), išorės – priešingoje pusėje
      if (sm.in) { const pr = prod(sm.in), d = pr && pr.d ? pr.d / 10 : 20, th = 3, col = ap3Mat(ap3Col(pr ? pr.n + ' ' + (pr.col || '') + ' ' + (pr.mat || '') : sm.in, '#f3f3ef'), { roughness: 0.4 });
        const mm = new T.Mesh(new T.BoxGeometry(M(o.w + 8), M(th), M(d)), col); mm.position.set(0, M(th) / 2, M(sIn * (w.t / 2 + d / 2 - 5))); grp.add(mm); }
      if (sm.out) { const pr = prod(sm.out), d = pr && pr.d ? pr.d / 10 : 10, th = 1.5, col = ap3Mat(ap3Col(pr ? pr.n + ' ' + (pr.col || '') + ' ' + (pr.mat || '') : sm.out, '#8f9296'), { roughness: 0.35, metalness: pr && /akmen|granit|marmur|kalkakmen|travert/i.test(pr.mat + pr.n) ? 0 : 0.5 });
        const mm = new T.Mesh(new T.BoxGeometry(M(o.w + 6), M(th), M(d)), col); mm.position.set(0, -M(th) / 2, M(-sIn * (w.t / 2 + d / 2 - 3))); grp.add(mm); }
      grp.position.set(M(c[0]), yb, M(c[1]));
      grp.rotation.y = Math.atan2(-u[1], u[0]);
      grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.disposable = true; } });
      Object.assign(grp.userData, { stage: 'openings', level: li, part: 'sill', disposable: true, pick: { kind: 'opening', id: o.id } });
      ctx.root.add(grp);
    }
  }

  /* ---------- slaptos durys: knygų lentyna, veidrodis ---------- */
  /* ---------- lubų šablonai ---------- */
  function ap3ClipAxis(poly, ax, lo, hi) {
    const clip = (pts, keep, v) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const A = pts[i], B = pts[(i + 1) % pts.length], ia = keep(A[ax]), ib = keep(B[ax]);
        if (ia) out.push(A);
        if (ia !== ib) { const k = (v - A[ax]) / (B[ax] - A[ax]), q = [0, 0]; q[ax] = v; q[1 - ax] = A[1 - ax] + (B[1 - ax] - A[1 - ax]) * k; out.push(q); }
      }
      return out;
    };
    let r = clip(poly, (v) => v >= lo - 1e-6, lo);
    if (r.length >= 3) r = clip(r, (v) => v <= hi + 1e-6, hi);
    return r.length >= 3 ? r : null;
  }
  /** Nuožulni / dviejų nuolydžių / skliautinė lubų plokštuma: lubų tinklelis perkuriamas dalimis, aukštis kinta išilgai trumpesnės ašies. */
  function ap3SlopeCeil(ce, r, tpl, yTop) {
    const bb = G.bbox(r.pts), ax = bb.w >= bb.h ? 1 : 0; // kinta išilgai trumpesnės ašies (ax = kintanti koordinatė: 1 → y)
    const lo = ax === 1 ? bb.y0 : bb.x0, span = ax === 1 ? bb.h : bb.w, rise = M(tpl.rise || 40);
    const f = (t) => (tpl.kind === 'slope1' ? t : tpl.kind === 'slope2' ? 1 - Math.abs(2 * t - 1) : 1 - Math.pow(2 * t - 1, 2)); // 0..1 → kiek pakilusi
    const drop = (t) => rise * (1 - f(t)); // kiek žemiau yTop
    const n = tpl.kind === 'slope1' ? 1 : tpl.kind === 'slope2' ? 2 : 14, pos = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) {
      const piece = ap3ClipAxis(r.pts, ax, lo + (span * i) / n, lo + (span * (i + 1)) / n);
      if (!piece) continue;
      const gg = flatGeo(piece, 0, []), pa = gg.attributes.position, ua = gg.attributes.uv, ix = gg.index ? Array.from(gg.index.array) : null, base = pos.length / 3;
      for (let k = 0; k < pa.count; k++) {
        const x = pa.getX(k), z = pa.getZ(k), plan = ax === 1 ? z * 100 : x * 100, t = Math.min(1, Math.max(0, (plan - lo) / span));
        pos.push(x, yTop - drop(t), z); uv.push(ua ? ua.getX(k) : 0, ua ? ua.getY(k) : 0);
      }
      if (ix) ix.forEach((v) => idx.push(base + v)); else for (let k = 0; k < pa.count; k++) idx.push(base + k);
      gg.dispose();
    }
    if (!pos.length) return false;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    ce.geometry.dispose(); ce.geometry = geo;
    return true;
  }
  function ap3CeilTpl(ctx, li, rooms, z0, H) {
    const C = N.Apdaila && N.Apdaila.ceilTpl;
    if (!C) return;
    const yTop = M(z0 + H) - 0.003, ceils = ctx.ceils || [];
    const g = new T.Group();
    for (const r of rooms) {
      const tpl = C.of(r);
      if (!tpl) continue;
      const bb0 = G.bbox(r.pts), hw = Math.max(...r.pts.map((_, i) => ap3Half(ctx, li, r, i))), bb = { x0: bb0.x0 + hw, y0: bb0.y0 + hw, w: bb0.w - 2 * hw, h: bb0.h - 2 * hw }, ent = ceils.find((e) => e.room === r && e.level === li);
      if (ent && ent.yAt) continue; // mansarda: lubos eina stogo nuolydžiu – šablono dėžių / nišų nededame (lieka tik lubų medžiaga)
      const wh = ap3Mat('#efede8', { roughness: 0.9 }), wood = ap3Mat('#b98f5e', { roughness: 0.6 }), led = ap3Led();
      const cx = bb.x0 + bb.w / 2, cy = bb.y0 + bb.h / 2, long = bb.w >= bb.h;
      const inside = (x0, y0, x1, y1) => [[x0 + 1, y0 + 1], [x1 - 1, y0 + 1], [x1 - 1, y1 - 1], [x0 + 1, y1 - 1]].every((q) => G.inPoly(q, r.pts));
      const ring = (ins, wd, drop, ledOn) => { // dėžių žiedas: išorė = bbox sutraukta ins, plotis wd
        const x0 = bb.x0 + ins, y0 = bb.y0 + ins, x1 = bb.x0 + bb.w - ins, y1 = bb.y0 + bb.h - ins;
        if (x1 - x0 < 2 * wd + 20 || y1 - y0 < 2 * wd + 20 || !inside(x0, y0, x1, y1)) return;
        const yb = yTop - M(drop), P = (a, b, c, d) => ap3Box(g, wh, M(a), yb, M(b), M(c), yTop, M(d));
        P(x0, y0, x1, y0 + wd); P(x0, y1 - wd, x1, y1); P(x0, y0 + wd, x0 + wd, y1 - wd); P(x1 - wd, y0 + wd, x1, y1 - wd);
        if (ledOn) { const e = 0.004, yl = yb - 0.002, Q = (a, b, c, d) => ap3Box(g, led, M(a), yl - e, M(b), M(c), yl, M(d));
          Q(x0 + wd, y0 + wd - 3, x1 - wd, y0 + wd); Q(x0 + wd, y1 - wd, x1 - wd, y1 - wd + 3); Q(x0 + wd - 3, y0 + wd, x0 + wd, y1 - wd); Q(x1 - wd, y0 + wd, x1 - wd + 3, y1 - wd); }
      };
      const ok = (x0, y0, x1, y1) => x1 > x0 && y1 > y0 && inside(x0, y0, x1, y1);
      switch (tpl.kind) {
        case 'slope1': case 'slope2': case 'vault': if (ent && !ent.geo && !(ent.holes && ent.holes.length)) ap3SlopeCeil(ent.mesh, r, tpl, yTop); break;
        case 'ledPerim': ring(0, tpl.inset || 25, tpl.drop || 12, true); break;
        case 'border': ring(0, tpl.w || 30, tpl.drop || 8, false); break;
        case 'tray1': ring(0, tpl.inset || 45, tpl.drop || 10, false); break;
        case 'tray2': ring(0, tpl.inset || 40, (tpl.drop || 10) * 2, false); ring(tpl.inset || 40, 35, tpl.drop || 10, true); break;
        case 'cove': ring(0, tpl.inset || 20, tpl.drop || 22, true); break;
        case 'floating': { const gp = tpl.gap || 3, d = tpl.drop || 4, x0 = bb.x0 + 15, y0 = bb.y0 + 15, x1 = bb.x0 + bb.w - 15, y1 = bb.y0 + bb.h - 15;
          if (ok(x0, y0, x1, y1)) { ap3Box(g, ap3Dark(), M(x0 - gp), yTop - 0.004, M(y0 - gp), M(x1 + gp), yTop - 0.002, M(y1 + gp)); ap3Box(g, wh, M(x0), yTop - M(d), M(y0), M(x1), yTop - 0.004, M(y1)); } break; }
        case 'ledCentre': { const wd = tpl.w || 18, len = (long ? bb.w : bb.h) * (tpl.len || 0.6);
          const a = long ? [cx - len / 2, cy - wd / 2, cx + len / 2, cy + wd / 2] : [cx - wd / 2, cy - len / 2, cx + wd / 2, cy + len / 2];
          if (ok(...a)) { ap3Box(g, ap3Dark(), M(a[0] - 3), yTop - 0.012, M(a[1] - 3), M(a[2] + 3), yTop - 0.004, M(a[3] + 3)); ap3Box(g, led, M(a[0]), yTop - 0.015, M(a[1]), M(a[2]), yTop - 0.012, M(a[3])); } break; }
        case 'ledParallel': { const wd = tpl.w || 14, gp = (tpl.gap || 90) / 2, len = (long ? bb.w : bb.h) * 0.7;
          for (const sgn of [-1, 1]) { const a = long ? [cx - len / 2, cy + sgn * gp - wd / 2, cx + len / 2, cy + sgn * gp + wd / 2] : [cx + sgn * gp - wd / 2, cy - len / 2, cx + sgn * gp + wd / 2, cy + len / 2];
            if (ok(...a)) { ap3Box(g, ap3Dark(), M(a[0] - 3), yTop - 0.012, M(a[1] - 3), M(a[2] + 3), yTop - 0.004, M(a[3] + 3)); ap3Box(g, led, M(a[0]), yTop - 0.015, M(a[1]), M(a[2]), yTop - 0.012, M(a[3])); } } break; }
        case 'coffer': { const nn = tpl.n || 3, rb = tpl.rib || 12, d = tpl.drop || 10, x0 = bb.x0 + 10, y0 = bb.y0 + 10, x1 = bb.x0 + bb.w - 10, y1 = bb.y0 + bb.h - 10;
          if (!ok(x0, y0, x1, y1)) break;
          for (let i = 0; i <= nn; i++) { const x = x0 + ((x1 - x0 - rb) * i) / nn, y = y0 + ((y1 - y0 - rb) * i) / nn;
            ap3Box(g, wh, M(x), yTop - M(d), M(y0), M(x + rb), yTop, M(y1)); ap3Box(g, wh, M(x0), yTop - M(d), M(y), M(x1), yTop, M(y + rb)); } break; }
        case 'beams': { const bw = tpl.w || 12, bh = tpl.h || 15, st = tpl.step || 80, span = long ? bb.h : bb.w, nn = Math.max(1, Math.floor(span / st));
          for (let i = 1; i <= nn; i++) { const q = (long ? bb.y0 : bb.x0) + (span * i) / (nn + 1); const a = long ? [bb.x0 + 5, q - bw / 2, bb.x0 + bb.w - 5, q + bw / 2] : [q - bw / 2, bb.y0 + 5, q + bw / 2, bb.y0 + bb.h - 5];
            if (ok(...a)) ap3Box(g, wood, M(a[0]), yTop - M(bh), M(a[1]), M(a[2]), yTop, M(a[3])); } break; }
        case 'slats': { const sw = tpl.w || 4, gp = tpl.gap || 3, h = tpl.h || 3, span = long ? bb.h - 20 : bb.w - 20, nn = Math.min(120, Math.floor(span / (sw + gp)));
          for (let i = 0; i < nn; i++) { const q = (long ? bb.y0 : bb.x0) + 10 + i * (sw + gp); const a = long ? [bb.x0 + 10, q, bb.x0 + bb.w - 10, q + sw] : [q, bb.y0 + 10, q + sw, bb.y0 + bb.h - 10];
            if (ok(...a)) ap3Box(g, wood, M(a[0]), yTop - M(h), M(a[1]), M(a[2]), yTop, M(a[3])); } break; }
        case 'roundNiche': { const rr = M(tpl.r || 60), d = M(tpl.drop || 10);
          if (!G.inPoly([cx + (tpl.r || 60), cy], r.pts) || !G.inPoly([cx - (tpl.r || 60), cy], r.pts)) break;
          const cyl = new T.Mesh(new T.CylinderGeometry(rr + 0.08, rr + 0.08, d, 40, 1, true), wh); cyl.position.set(M(cx), yTop - d / 2, M(cy)); g.add(cyl);
          const ds = new T.Mesh(new T.CylinderGeometry(rr + 0.08, rr + 0.08, 0.004, 40), wh); ds.position.set(M(cx), yTop - d, M(cy)); g.add(ds);
          const tr = new T.Mesh(new T.TorusGeometry(rr + 0.07, 0.008, 6, 48), led); tr.rotation.x = Math.PI / 2; tr.position.set(M(cx), yTop - d - 0.004, M(cy)); g.add(tr); break; }
        default: break;
      }
    }
    if (!g.children.length) return;
    // dėžės jau pasuktos į pasaulio ašis; sujungiame pagal medžiagą
    ap3Flush(ctx, g, li, 'ceil');
  }

  function buildApdaila(ctx, li) {
    const p = ctx.p, L = LVL(p, li), z0 = zOf(p, li), rooms = (p.rooms || []).filter((r) => (r.level || 0) === li && r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
    if (!rooms.length) return;
    ap3Trims(ctx, li, rooms, z0, L.height);
    ap3Zones(ctx, li, rooms, z0);
    ap3CeilTpl(ctx, li, rooms, z0, L.height);
    ap3Sills(ctx, li, z0);
    ap3Leaves(ctx, li, z0);
  }

  /* Prijungimas be P failo keitimo: buildOpenings apvyniojamas (function deklaracija – perrašoma nestriktiniame IIFE). Jei P pridės tiesioginį kvietimą
     buildScene, `ctx.ap3Done` apsaugo nuo dubliavimo. */
  (function () {
    const orig = buildOpenings;
    buildOpenings = function (ctx, li) {
      orig.apply(this, arguments);
      const k = (ctx.ap3Done = ctx.ap3Done || {});
      if (k[li]) return;
      k[li] = true;
      try { buildApdaila(ctx, li); } catch (e) { console.error('3D: apdaila ' + li, e); }
    };
  })();
  /* ================= APDAILA (A) 2: sukamos slaptos knygų lentynos, laiptų apdaila 3D, antresolių / laiptinės aptvarai =================
     Prijungimas be kitų savininkų failų keitimo – funkcijų deklaracijų perrašymas (visi parts3d/a-core … e-view yra viename IIFE):
       buildSecretDoor (b4-slaptas.js, P) – knygų lentynai statinis tik staktos rėmas; pati lentyna – `ap3Leaf` (apsisukanti apie vyrių ašį, kampas o.open °, animuota);
       buildItems (d-furn.js, I) – po jo: laiptų dangos (it.finish → pakopos / dangos / turėklo medžiagos) ir aptvarai (`ap3Guards`).
     Pastabos: plano cm → three m per M(); sieninė vietinė sistema: x – išilgai sienos, z – normalė (+z = rp pusė), y – aukštyn. */
  const AP_SW = new Map(); // o.id → paskutinis nupieštas kampas (laipsniai) – animacijos pradžia po persikūrimo
  const AP_ANIM = new Set();
  function apHookTick() {
    const V = N.View3D;
    if (!V || !V.prototype || V.prototype._apTick) return;
    const t0 = V.prototype._tick;
    V.prototype._apTick = true;
    V.prototype._tick = function () {
      if (AP_ANIM.size) {
        const now = performance.now();
        for (const a of Array.from(AP_ANIM)) {
          if (!a.pv.parent) { AP_ANIM.delete(a); continue; }
          const k = Math.min(1, (now - a.t0) / a.ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const ang = a.from + (a.to - a.from) * e;
          a.pv.rotation.y = a.sign * ang * Math.PI / 180;
          a.pv.userData.angle = ang;
          AP_SW.set(a.id, ang);
          if (k >= 1) AP_ANIM.delete(a);
        }
        this.dirty = true;
      }
      return t0.apply(this, arguments);
    };
  }

  /** Slaptos durys: ps – viešoji pusė (+1 → +z), ss – slaptoji. */
  function ap3SecretSides(rp, rn) { const ss = rp && rp.secret ? 1 : rn && rn.secret ? -1 : 1; return { ss, ps: -ss }; }

  /** Knygų lentynos durys: sukama lentyna (vyrių ašis prie krašto), angoje lieka tik staktos rėmas. */
  (function () {
    if (typeof buildSecretDoor !== 'function') return;
    const orig = buildSecretDoor;
    buildSecretDoor = function (grp, o, D, p, dt) {
      if (!dt || dt.secret !== 'bookcase') return orig.apply(this, arguments);
      const w = D.w, h = D.h, t = D.t, fr = ap3Mat('#3b2a1c', { roughness: 0.7 }), dk = ap3Dark();
      ap3Box(grp, fr, -w / 2, 0, -t / 2, -w / 2 + 0.03, h, t / 2); ap3Box(grp, fr, w / 2 - 0.03, 0, -t / 2, w / 2, h, t / 2);
      ap3Box(grp, fr, -w / 2, h - 0.03, -t / 2, w / 2, h, t / 2);
      ap3Box(grp, dk, -w / 2 + 0.03, 0, -t / 2, w / 2 - 0.03, 0.012, t / 2); // slenkstis
      return true;
    };
  })();

  /** Vienos slaptos knygų lentynos sukamoji dalis: grupė su userData.secretLeaf, vaikas pv sukasi apie vyrių ašį. */
  function ap3Leaf(ctx, li, at, z0) {
    const o = at.o, w = at.wall, p = ctx.p, g = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(p, li));
    const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
    const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], off = w.t / 2 + 15;
    const rp = roomAt(g.rooms, [c[0] + n[0] * off, c[1] + n[1] * off]), rn = roomAt(g.rooms, [c[0] - n[0] * off, c[1] - n[1] * off]);
    const { ps } = ap3SecretSides(rp, rn), W = M(o.w), Hh = M(o.h), t = M(w.t), dep = 0.3;
    const hingeL = (o.hinge || 'l') === 'l', hx = hingeL ? -W / 2 + 0.03 : W / 2 - 0.03;
    const body = new T.Group(), wood = MATS.wood('#7a5636'), back = ap3Mat('#6b4a2e', { roughness: 0.8 }), bt = 0.025;
    const f0 = ps * (t / 2), f1 = ps * (t / 2 + dep), zb = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const box = (m, x0, y0, x1, y1, za, zc) => { const [z0_, z1_] = zb(za, zc); return ap3Box(body, m, x0, y0, z0_, x1, y1, z1_); };
    const iw = W - 0.06; // šiek tiek siauresnė už angą (tarpas vyriams)
    const xa = -W / 2 + 0.03, xb = W / 2 - 0.03;
    box(back, xa, 0.012, xb, Hh - 0.03, -ps * t / 2, f0 + ps * 0.01);
    box(wood, xa, 0.012, xa + bt, Hh - 0.03, f0, f1); box(wood, xb - bt, 0.012, xb, Hh - 0.03, f0, f1);
    box(wood, xa, Hh - 0.03 - bt, xb, Hh - 0.03, f0, f1); box(wood, xa, 0.012, xb, 0.08, f0, f1);
    const nS = Math.max(3, Math.round((Hh - 0.1) / 0.36)), y0 = 0.08, step = (Hh - 0.03 - bt - y0) / nS, rnd = ap3Rand(ap3Hash(o.id));
    const COLS = ['#8c2f2f', '#2f4f7a', '#3f6b45', '#c9a35a', '#5b3b6b', '#d8d2c4', '#1f2a33'].map((cc) => ap3Mat(cc, { roughness: 0.7 }));
    for (let k = 0; k < nS; k++) {
      const yb = y0 + k * step;
      if (k > 0) box(wood, xa + bt, yb - 0.011, xb - bt, yb + 0.011, f0, f1);
      const H = step - 0.03;
      for (let x = xa + bt + 0.01; x < xb - bt - 0.03;) {
        const bw = 0.018 + rnd() * 0.03, bh = Math.min(0.33, H) * (0.62 + rnd() * 0.33), bd = 0.15 + rnd() * 0.08;
        if (rnd() < 0.06) { x += bw * 2; continue; }
        if (x + bw > xb - bt - 0.005) break;
        box(COLS[Math.floor(rnd() * COLS.length)], x, yb + 0.011, x + bw, yb + 0.011 + bh, f0 + ps * 0.012, f0 + ps * (0.012 + bd));
        x += bw + 0.002;
      }
    }
    void iw;
    // sujungiame pagal medžiagą; kūnas pastumiamas, kad pv ašis būtų vyrių vietoje
    const parts = mergeByMaterial(body);
    body.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
    const inner = new T.Group();
    for (const pt of parts) { const m = new T.Mesh(pt.geo, pt.mat); m.castShadow = true; m.receiveShadow = true; m.userData.disposable = true; inner.add(m); }
    inner.position.set(-hx, 0, 0);
    const pv = new T.Group();
    pv.position.set(hx, 0, 0);
    pv.add(inner);
    const sign = ps * (hingeL ? 1 : -1), target = Math.max(0, Math.min(100, o.open != null ? +o.open : 0));
    const prev = AP_SW.has(o.id) ? AP_SW.get(o.id) : target;
    pv.rotation.y = sign * prev * Math.PI / 180;
    pv.userData.angle = prev; pv.userData.sign = sign;
    const leaf = new T.Group();
    leaf.add(pv);
    const og = ctx.pick && ctx.pick.get(o.id); // angos grupė (tos pačios transformacijos) – lentyna tampa jos vaiku, kad rinkimas / matomumas / testai matytų vieną grupę
    if (!og) { leaf.position.set(M(c[0]), M(z0), M(c[1])); leaf.rotation.y = Math.atan2(-u[1], u[0]); }
    Object.assign(leaf.userData, { stage: 'openings', level: li, part: 'secretleaf', disposable: true, secretLeaf: { id: o.id, target, hinge: hingeL ? 'l' : 'r' }, pick: { kind: 'opening', id: o.id } });
    (og || ctx.root).add(leaf);
    if (Math.abs(prev - target) > 0.5) {
      apHookTick();
      AP_ANIM.add({ pv, id: o.id, from: prev, to: target, sign, t0: performance.now(), ms: 900 });
    } else AP_SW.set(o.id, target);
  }
  function ap3Leaves(ctx, li, z0) {
    const g = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(ctx.p, li));
    for (const at of g.openings) {
      const dt = at.o && at.o.kind === 'door' && N.DOOR_TYPES && N.DOOR_TYPES[at.o.cat] || N.DOOR_TYPES && N.DOOR_TYPES[at.o.type];
      if (!at.wall || at.o.kind !== 'door' || !dt || dt.secret !== 'bookcase') continue;
      try { ap3Leaf(ctx, li, at, z0); } catch (e) { console.error('Slapta lentyna', e); }
    }
  }

  /* ---------- laiptų apdaila: it.finish { tread, riser, rail } → medžiagos ---------- */
  const AP_WOODS = [[/ąžuol|azuol/i, '#b08a5c'], [/pušis|pusis|pušies|pusies/i, '#d3b078'], [/uosi/i, '#c9a982'], [/riešut|riesut/i, '#6b4a2f'], [/bukas|buko/i, '#cfa874'], [/wenge|venge|tamsi/i, '#3d2a1e']];
  function ap3FinishMat(pr, kind) {
    const s = [pr.n, pr.mat, pr.col].join(' ');
    if (/stikl/i.test(s) && kind === 'rail') return MATS.glass ? MATS.glass() : ap3Mat('#cfe4ee', { roughness: 0.05 });
    if (/nerūd|nerud|inox|plien|aliumin|metal/i.test(s)) return /juod|antracit|grafit/i.test(s) ? plain('#2b2b2c', { roughness: 0.4, metalness: 0.8 }) : plain('#b5b8bb', { roughness: 0.3, metalness: 0.85 });
    for (const [re, hex] of AP_WOODS) if (re.test(s)) return MATS.wood(hex);
    if (/medien|mdf|fan[eė]r/i.test(s)) return MATS.wood('#b08a5c');
    if (/betoninė|betono|akmen|granit|marmur|keramik|plyt/i.test(s)) return plain(/juod|antracit|tamsi/i.test(s) ? '#3a3b3d' : '#b9b6ae', { roughness: 0.7 });
    if (/juod|antracit|grafit/i.test(s)) return plain('#2b2b2c', { roughness: 0.6 });
    if (/balt/i.test(s)) return plain('#f2f2ef', { roughness: 0.5 });
    return kind === 'rail' ? plain('#2f3338', { roughness: 0.4, metalness: 0.6 }) : MATS.wood('#b08a5c');
  }
  /** Ploto, nukreipto į viršų, suma geometrijoje (pakopų viršus = didžiausia). */
  function ap3UpArea(geo) {
    const pos = geo.attributes.position, ix = geo.index; let s = 0;
    const tri = (a, b, c) => { const ux = pos.getX(b) - pos.getX(a), uy = pos.getY(b) - pos.getY(a), uz = pos.getZ(b) - pos.getZ(a), vx = pos.getX(c) - pos.getX(a), vy = pos.getY(c) - pos.getY(a), vz = pos.getZ(c) - pos.getZ(a);
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1; if (ny / L > 0.9) s += L / 2; };
    if (ix) for (let i = 0; i < ix.count; i += 3) tri(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); else for (let i = 0; i < pos.count; i += 3) tri(i, i + 1, i + 2);
    return s;
  }
  function ap3StairFinish(ctx) {
    const p = ctx.p, ST = N.Apdaila && N.Apdaila.stairs;
    if (!ST) return;
    for (const it of p.items || []) {
      if (!ST.isStairs(it)) continue;
      const f = ST.of(it);
      if (!f.tread && !f.riser && !f.rail && !f.post && !f.baluster && !f.stringer) continue;
      const grp = ctx.pick && ctx.pick.get(it.id);
      if (!grp) continue;
      const meshes = []; grp.traverse((m) => { if (m.isMesh && m.material && m.geometry && m.visible !== false) meshes.push(m); });
      if (!meshes.length) { // instancijuotas daiktas: išskiriame jo egzempliorių į atskirus tinklelius (kad medžiagos būtų jo)
        const alone = new T.Group();
        ctx.root.traverse((im) => {
          if (!im.isInstancedMesh || !im.userData.instIds) return;
          const k = im.userData.instIds.indexOf(it.id);
          if (k < 0) return;
          const mx = new T.Matrix4().fromArray(im.instanceMatrix.array, k * 16);
          const m = new T.Mesh(im.geometry, im.material);
          m.matrixAutoUpdate = false; m.matrix.copy(mx); m.castShadow = im.castShadow; m.receiveShadow = true;
          m.userData.shared = true; // geometrija bendra su kitais egzemplioriais – nenaikinti
          alone.add(m); meshes.push(m);
          const z = new T.Matrix4().makeScale(0, 0, 0); im.setMatrixAt(k, z); im.instanceMatrix.needsUpdate = true;
        });
        if (!meshes.length) continue;
        Object.assign(alone.userData, { stage: 'interior', level: it.level || 0, part: 'item', pick: { kind: 'item', id: it.id } });
        ctx.root.add(alone);
      }
      const ud = (m) => m.material.userData || {}, keep = (m) => !!ud(m).apKeep, isRail = (m) => (m.material.metalness || 0) >= 0.6 || !!ud(m).apRail;
      const solid = meshes.filter((m) => !keep(m) && !isRail(m)), metal = meshes.filter((m) => !keep(m) && isRail(m));
      let treadM = null, riserM = [];
      if (solid.length) {
        const by = new Map(); solid.forEach((m) => by.set(m.material, (by.get(m.material) || []).concat(m)));
        let best = null, bestA = -1;
        for (const [mat, ms] of by) { const a = ms.reduce((s, m) => s + ap3UpArea(m.geometry), 0); if (a > bestA) { bestA = a; best = mat; } }
        treadM = by.get(best); for (const [mat, ms] of by) if (mat !== best) riserM = riserM.concat(ms);
      }
      const apply = (list, id, kind) => { const pr = id && ST.product(id); if (!pr || !list || !list.length) return 0; const mat = ap3FinishMat(pr, kind); list.forEach((m) => { m.material = mat; m.userData.apFinish = kind; }); return list.length; };
      apply(treadM, f.tread, 'tread'); apply(riserM, f.riser || f.stringer, 'riser'); apply(metal, f.rail || f.post || f.baluster, 'rail');
      if (f.rail && !metal.length) grp.userData.apRailNote = 'no-rail-meshes';
    }
  }

  /* ---------- aptvarai: laiptų angos ir atviri antresolės / galerijos kraštai viršutiniuose aukštuose ---------- */
  const AP_GH = 1.0;
  function ap3RailStyle(p, it) {
    const ST = N.Apdaila && N.Apdaila.stairs, f = it && ST ? ST.of(it) : {}, pr = (f.rail || f.baluster) && ST.product(f.rail || f.baluster);
    const gs = (p.interior || {}).guard || (p.apdaila || {}).guard;
    const s = pr ? [pr.n, pr.mat, pr.col].join(' ') : gs || '';
    if (/stikl|glass/i.test(s)) return { kind: 'glass', mat: plain('#2b2b2c', { roughness: 0.4, metalness: 0.8 }), name: pr ? pr.n : 'glass' };
    if (/mediena|ąžuol|azuol|pušis|pusis|uosi|wood|medin/i.test(s)) return { kind: 'bars', mat: MATS.wood('#b08a5c'), name: pr ? pr.n : 'wood' };
    if (/nerūd|nerud|inox|aliumin/i.test(s)) return { kind: 'bars', mat: plain('#b5b8bb', { roughness: 0.3, metalness: 0.85 }), name: pr ? pr.n : 'inox' };
    if (/tros|cable/i.test(s)) return { kind: 'cable', mat: plain('#b5b8bb', { roughness: 0.3, metalness: 0.85 }), name: 'cable' };
    return { kind: 'bars', mat: plain('#2b2b2c', { roughness: 0.4, metalness: 0.8 }), name: pr ? pr.n : 'steel' };
  }
  /** Vienas aptvaro ruožas a→b (plano cm) ant grindų y0 (m). */
  function ap3GuardRun(g, st, a, b, y0) {
    const L = G.dist(a, b); if (L < 8) return 0;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1], u[0]], Ls = M(L);
    const nP = Math.max(1, Math.ceil(Ls / 1.1)), top = y0 + AP_GH;
    for (let i = 0; i <= nP; i++) { const s = (L * i) / nP; ap3Seg(g, st.mat, a, u, nn, Math.max(0, s - 2), Math.min(L, s + 2), -2, 2, y0, top); }
    ap3Seg(g, st.mat, a, u, nn, 0, L, -2.5, 2.5, top - 0.04, top);
    if (st.kind === 'glass') {
      const gm = MATS.glass ? MATS.glass() : ap3Mat('#cfe4ee', { roughness: 0.05 });
      ap3Seg(g, gm, a, u, nn, 3, L - 3, -0.6, 0.6, y0 + 0.1, top - 0.05);
      ap3Seg(g, st.mat, a, u, nn, 0, L, -2, 2, y0 + 0.07, y0 + 0.1);
    } else if (st.kind === 'cable') {
      for (let k = 1; k <= 6; k++) ap3Seg(g, st.mat, a, u, nn, 0, L, -0.3, 0.3, y0 + 0.1 + k * 0.13, y0 + 0.1 + k * 0.13 + 0.006);
    } else {
      const nB = Math.max(2, Math.floor(L / 11));
      for (let i = 1; i < nB; i++) { const s = (L * i) / nB; ap3Seg(g, st.mat, a, u, nn, s - 0.6, s + 0.6, -0.6, 0.6, y0 + 0.07, top - 0.04); }
      ap3Seg(g, st.mat, a, u, nn, 0, L, -1.5, 1.5, y0 + 0.05, y0 + 0.09);
    }
    return 1;
  }
  const ap3DistSeg = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)); return Math.hypot(q[0] - (a[0] + dx * t), q[1] - (a[1] + dy * t)); };
  /** Kritimo aukštis (m) nuo viršutinio aukšto grindų iki laiptų pakopos po tašku q (plano cm): aptvaras angos krašte reikalingas, kai > 0,5 m. */
  function ap3StairDrop(p, it, li) {
    const path = N.stairWorldPath ? N.stairWorldPath(it) : null;
    if (!path || path.length < 2) return () => 9;
    let sg = null; try { sg = N.stairGeom(it, p); } catch (e) { sg = null; }
    const rise = M(zOf(p, li) - zOf(p, li - 1)), n = sg && sg.n ? sg.n : Math.max(3, Math.round(rise / 0.175)), r = rise / n;
    let tot = 0; const segs = [];
    for (let i = 0; i + 1 < path.length; i++) { const L = G.dist(path[i], path[i + 1]); segs.push({ a: path[i], b: path[i + 1], s0: tot, L }); tot += L; }
    const go = M(tot) / n;
    return (q) => {
      let best = null;
      for (const sg2 of segs) { const pr = G.proj(sg2.a, sg2.b, q); if (!best || pr.d < best.d) best = { d: pr.d, s: sg2.s0 + pr.tc * sg2.L }; }
      const s = M(best.s);
      return rise - Math.min(rise, r + (s * r) / go);
    };
  }
  /** Angos kontūro kraštai (foot, plano cm) → aptvaro ruožai: ne prie sienų ir tik ten, kur kritimas (drop(q), m) > 0,5; skip – kraštinė be aptvaro. */
  function ap3HoleEdges(g, st, foot, skip, drop, nearWall, y0) {
    let n = 0;
        for (let i = 0; i < foot.length; i++) {
          if (i === skip) continue;
          const a = foot[i], b = foot[(i + 1) % foot.length], L = G.dist(a, b), step = 25, k = Math.max(1, Math.ceil(L / step));
          let run = null;
          for (let j = 0; j <= k; j++) {
            const q = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], free = !nearWall(q, 14) && drop(q) > 0.5;
            if (free && !run) run = j; if ((!free || j === k) && run != null) { const j1 = free ? j : j - 1; if (j1 > run) { const qa = [a[0] + (b[0] - a[0]) * run / k, a[1] + (b[1] - a[1]) * run / k], qb = [a[0] + (b[0] - a[0]) * j1 / k, a[1] + (b[1] - a[1]) * j1 / k]; n += ap3GuardRun(g, st, qa, qb, y0); } run = null; }
          }
        }
    return n;
  }
  function ap3Guards(ctx) {
    const p = ctx.p, out = { holes: 0, edges: 0 };
    const top = N.topLevel ? N.topLevel(p) : 0;
    for (const lv of p.levels || []) {
      const li = lv.idx;
      if (!N.getLevel(p, li - 1)) continue; // aptvarai – tik aukštuose, po kuriais yra žemesnis aukštas (laiptų angos; antresolės kraštai – tik li ≥ 1)
      const geom = ctx.ap3Geom && ctx.ap3Geom[li] ? ctx.ap3Geom[li] : ((ctx.ap3Geom = ctx.ap3Geom || {})[li] = N.levelGeom(p, li));
      const nearWall = (q, tol) => geom.walls.some((w) => w.kind !== 'fence' && w.a && w.b && ap3DistSeg(q, w.a, w.b) <= (w.t || 12) / 2 + (tol == null ? 8 : tol));
      const rooms = (p.rooms || []).filter((r) => (r.level || 0) === li && r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
      const y0 = M(zOf(p, li)) + 0.012, g = new T.Group();
      let n = 0;
      // 1) laiptinės angos (laiptai žemesniame aukšte), be pakilimo pusės ir be ruožų prie sienų
      for (const it of stairsItems(p, li - 1)) {
        const drop = ap3StairDrop(p, it, li), foot = itemFoot(it), st = ap3RailStyle(p, it), path = N.stairWorldPath ? N.stairWorldPath(it) : null, end = path && path.length ? path[path.length - 1] : null;
        if (!rooms.some((r) => G.inPoly(G.centroid(foot), r.pts))) continue;
        let skip = -1;
        if (end) { let bd = Infinity; for (let i = 0; i < foot.length; i++) { const a = foot[i], b = foot[(i + 1) % foot.length], d = ap3DistSeg(end, a, b); if (d < bd) { bd = d; skip = i; } } }
        n += ap3HoleEdges(g, st, foot, skip, drop, nearWall, y0);
        out.holes++;
      }
      // 1b) vidinių nuovažų angos (N.Nuovaza.holeOf): aptvaras kraštuose, kur iki nuovažos paviršiaus > 0,5 m
      for (const rp of p.ramps || []) {
        if (!rp.inside || rp.fromLevel !== li - 1 || !N.Nuovaza || !N.Nuovaza.holeOf) continue;
        const hole = N.Nuovaza.holeOf(p, rp), pr = N.Nuovaza.profile(p, rp);
        if (!hole || !(pr.L > 0) || !rooms.some((r2) => G.inPoly(G.centroid(hole), r2.pts))) continue;
        const A = pr.pts[0], B = pr.pts[pr.pts.length - 1], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1;
        const drop = (q) => { const t = Math.max(0, Math.min(1, ((q[0] - A[0]) * dx + (q[1] - A[1]) * dy) / L2)); return M(pr.drop * (1 - t)); };
        n += ap3HoleEdges(g, ap3RailStyle(p, null), hole, -1, drop, nearWall, y0);
        out.holes++;
      }
      // 2) atviri kambario kraštai (antresolė, galerija): kraštas ne prie sienos ir už jo – ne kito vidaus kambario
      for (const r of rooms) {
        const sgn = ap3Area(r.pts) >= 0 ? 1 : -1, st = ap3RailStyle(p, null);
        for (let i = 0; i < r.pts.length; i++) {
          const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], L = G.dist(a, b); if (L < 60) continue;
          const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nOut = [u[1] * sgn, -u[0] * sgn], k = Math.max(2, Math.ceil(L / 25));
          let run = null;
          for (let j = 0; j <= k; j++) {
            const q = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], po = [q[0] + nOut[0] * 25, q[1] + nOut[1] * 25];
            const free = !nearWall(q, 14) && !rooms.some((o) => o !== r && G.inPoly(po, o.pts)) && li >= 1;
            if (free && run == null) run = j;
            if ((!free || j === k) && run != null) {
              const j1 = free ? j : j - 1;
              if (j1 > run && (j1 - run) * L / k >= 50) { const qa = [a[0] + (b[0] - a[0]) * run / k, a[1] + (b[1] - a[1]) * run / k], qb = [a[0] + (b[0] - a[0]) * j1 / k, a[1] + (b[1] - a[1]) * j1 / k]; n += ap3GuardRun(g, st, qa, qb, y0); out.edges++; }
              run = null;
            }
          }
        }
      }
      if (n) { ap3Flush(ctx, g, li, 'guard'); (ctx.ap3Guards = ctx.ap3Guards || []).push({ li, runs: n }); }
    }
    void top;
    return out;
  }

  (function () {
    if (typeof buildItems !== 'function') return;
    const orig = buildItems;
    buildItems = function (ctx) {
      for (const k of Array.from(ITEM_CACHE.keys())) if (/^stairs-/.test(k)) ITEM_CACHE.delete(k); // aukštis priklauso nuo stogo – talpyklos raktas jo neįtraukia
      const r = orig.apply(this, arguments);
      try { ap3StairFinish(ctx); } catch (e) { console.error('3D: laiptų apdaila', e); }
      try { ap3Guards(ctx); } catch (e) { console.error('3D: aptvarai', e); }
      try { ap3RoofSpirals(ctx); } catch (e) { console.error('3D: stogo laiptai', e); }
      return r;
    };
  })();

  /* ---------- stoglangių / frontonėlių angokraščiai ir šviesos šachta: spalva = r.rwLining (arba kambario sienos), ne fiksuota balta ---------- */
  function ap3RoofWinRoom(ctx, job, top) {
    const B = job.B, plan = job.hole.map(([u, v]) => { const Q = B.at(u, v); return [Q.x * 100, Q.z * 100]; });
    let x = 0, y = 0; plan.forEach((q) => { x += q[0]; y += q[1]; });
    const cen = [x / plan.length, y / plan.length], ce = (ctx.ceils || []).find((e) => e.level === top && G.inPoly(cen, e.room.pts));
    return ce ? ce.room : null;
  }
  function ap3LiningColour(r) {
    if (!r) return null;
    const id = r.rwLining || (typeof wallMatId === 'function' ? wallMatId(r) : null), m = id && N.MAT && N.MAT[id];
    return m && /^#[0-9a-f]{6}$/i.test(m.color || '') ? { hex: m.color, explicit: !!r.rwLining } : null;
  }
  (function () {
    for (const nm of ['buildSkylight', 'buildDormer']) {
      const orig = nm === 'buildSkylight' ? (typeof buildSkylight === 'function' ? buildSkylight : null) : (typeof buildDormer === 'function' ? buildDormer : null);
      if (!orig) continue;
      const wrapped = function (ctx, job, top) {
        let c = null;
        try { c = ap3LiningColour(ap3RoofWinRoom(ctx, job, top)); } catch (e) { c = null; }
        if (!c) return orig.apply(this, arguments);
        const op = plain, mat = op(c.hex, { roughness: 0.9 });
        plain = function (col) { return col === '#f3f2ee' ? mat : op.apply(this, arguments); };
        try { return orig.apply(this, arguments); } finally { plain = op; }
      };
      if (nm === 'buildSkylight') buildSkylight = wrapped; else buildDormer = wrapped;
    }
  })();

  /* ---------- lauko sraigtiniai laiptai į stogo terasą (def.toRoof): aukštis iki terasos, aikštelė viršuje ---------- */
  function ap3RoofRise(p, it) {
    const top = N.topLevel(p), Lt = LVL(p, top), z0 = zOf(p, it.level || 0);
    return M(roofBaseCm(p, top, Lt) - z0) + 0.25; // + stogo plokštės storis (terasos grindys)
  }
  (function () {
    if (typeof buildStairs !== 'function') return;
    const orig = buildStairs;
    buildStairs = function (g, it, def, w, d, rise, col) {
      if (def && def.toRoof && N.App && N.App.p) { try { rise = ap3RoofRise(N.App.p, it); } catch (e) { /* paliekame įprastą aukštį */ } }
      return orig.call(this, g, it, def, w, d, rise, col);
    };
  })();
  function ap3RoofSpirals(ctx) {
    const p = ctx.p;
    for (const it of p.items || []) {
      const def = N.ITEMS[it.cat];
      if (!def || !def.toRoof) continue;
      const grp = ctx.pick && ctx.pick.get(it.id);
      if (grp) grp.userData.stage = 'landscape';
      ctx.root.traverse((m) => { if (m.isInstancedMesh && m.userData.instIds && m.userData.instIds.length === 1 && m.userData.instIds[0] === it.id) m.userData.stage = 'landscape'; });
      // viršutinė aikštelė (grotelės) ir stulpelis terasos aukštyje
      const rise = ap3RoofRise(p, it), R = Math.min(M(N.itemDims(it).w), M(N.itemDims(it).d)) / 2, y = M(zOf(p, it.level || 0)) + rise;
      const g = new T.Group(), mt = plain('#3b3f45', { roughness: 0.5, metalness: 0.6 });
      const pl = new T.Mesh(new T.CylinderGeometry(R * 0.98, R * 0.98, 0.04, 28), mt); pl.position.set(M(it.x), y - 0.02, M(it.y)); g.add(pl);
      const post = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.0, 8), mt); post.position.set(M(it.x), y + 0.5, M(it.y)); g.add(post);
      g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.userData.disposable = true; } });
      Object.assign(g.userData, { stage: 'landscape', level: it.level || 0, part: 'roofspiral', disposable: true, pick: { kind: 'item', id: it.id } });
      ctx.root.add(g);
    }
  }
  /* ================= APDAILA (A): laiptų turėklai – tik atvirose kritimo pusėse =================
     d-furn.js piešia paprastus turėklus (tiesiems – stovai + rankena, L / U / sraigtiniams – tik stovai ir dažnai prie sienos).
     Čia jie išjungiami (N.stairGeom(...).rail.rails laikinai tuščias) ir pieš­iami iš naujo visų tipų laiptams
     (tiesūs, L, U, sraigtiniai, lauko sraigtiniai į stogą):
       • atvira pusė (ne prie sienos) – stovai + balustrai (arba stiklas / trosai) + rankena; stovai baigiasi ties rankena,
         rankena – ties paskutiniu stovu (pradžioje ir pabaigoje – galiniai stulpai), niekas nekybo ore;
       • pusė prie sienos – aptvaro nėra; tik rankena ant sienos laikiklių (kai tai leidžia it.rail.sides: 'both' –
         visose sienos pusėse, 'open' – tik jei laiptai neturi nė vienos atviros pusės, tada vienoje; 'none' – nieko);
       • stilius ir medžiaga – pagal laiptų apdailos gaminį (it.finish.rail / baluster), kaip ir aptvarams. */

  function ap3Bar(g, mat, P, Q, tw, th) { // sijelė iš P į Q (m): ilgis x, storis (vertikalus) th, plotis tw
    const dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2], L = Math.hypot(dx, dy, dz);
    if (L < 1e-4) return;
    const m = new T.Mesh(new T.BoxGeometry(L, th, tw), mat);
    m.position.set((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2);
    m.rotation.order = 'YZX'; m.rotation.y = Math.atan2(-dz, dx); m.rotation.z = Math.atan2(dy, Math.hypot(dx, dz));
    g.add(m);
  }
  function ap3Post(g, mat, x, z, y0, y1, tw) { // vertikalus stulpas / balustras
    if (y1 - y0 < 0.01) return;
    const m = new T.Mesh(new T.BoxGeometry(tw, y1 - y0, tw), mat);
    m.position.set(x, (y0 + y1) / 2, z); g.add(m);
  }
  function ap3RailMats(p, it) {
    const st = ap3RailStyle(p, it), mk = (m, keep) => { const c = m.clone(); c.userData = Object.assign({}, m.userData, keep ? { apKeep: true } : { apRail: true }); return c; };
    const out = { kind: st.kind, mat: mk(st.mat) };
    if (st.kind === 'glass') out.glass = mk(MATS.glass ? MATS.glass() : plain('#cfe4ee', { roughness: 0.05, transparent: true, opacity: 0.3 }), true);
    out.wood = st.kind === 'bars' && /mediena|ąžuol|azuol|pušis|pusis|uosi|wood|medin/i.test(st.name || '') || (st.mat.metalness || 0) < 0.3;
    return out;
  }
  const ap3W = (it, q, nOut) => { const a = ((it.rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), x = q[0] * 100 + (nOut ? nOut[0] * 6 : 0), y = q[1] * 100 + (nOut ? nOut[1] * 6 : 0); return [it.x + x * ca - y * sa, it.y + x * sa + y * ca]; };

  /** Eilutė aptvaro (stovai, balustrai / stiklas / trosai, rankena) pagal taškus pts [{x,z,s,vtx}] ir aukščio funkcijas. */
  function ap3GuardPoly(g, S, pts, F) {
    if (pts.length < 2) return;
    const hy = (q) => F.yl(q.s) + F.RH, wood = S.wood, tw = wood ? 0.05 : 0.035;
    // stovai: pradžia, pabaiga, kampai ir kas ~0,95 m
    let acc = 0; const post = new Set([0, pts.length - 1]);
    for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (pts[i].vtx && i < pts.length - 1) { post.add(i); acc = 0; } else if (acc >= 0.95) { post.add(i); acc = 0; } }
    post.forEach((i) => { const q = pts[i], end = i === 0 || i === pts.length - 1; ap3Post(g, S.mat, q.x, q.z, F.yt(q.s) - 0.02, hy(q), end ? tw * 1.3 : tw); });
    // rankena: nuo stovo iki stovo (sklandžiai per visus taškus)
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; ap3Bar(g, S.mat, [a.x, hy(a) - 0.02, a.z], [b.x, hy(b) - 0.02, b.z], wood ? 0.06 : 0.045, 0.04); }
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
      if (L < 0.02) continue;
      if (S.kind === 'glass') {
        const h = F.RH - 0.2, ya = F.yl(a.s) + 0.09 + h / 2, yb = F.yl(b.s) + 0.09 + h / 2;
        ap3Bar(g, S.glass, [a.x, ya, a.z], [b.x, yb, b.z], 0.012, h);
        ap3Bar(g, S.mat, [a.x, F.yl(a.s) + 0.06, a.z], [b.x, F.yl(b.s) + 0.06, b.z], 0.03, 0.04); // apatinis profilis
      } else if (S.kind === 'cable') {
        for (let k = 1; k <= 5; k++) { const f = 0.09 + k * (F.RH - 0.22) / 5; ap3Bar(g, S.mat, [a.x, F.yl(a.s) + f, a.z], [b.x, F.yl(b.s) + f, b.z], 0.008, 0.008); }
      } else {
        const nB = Math.max(1, Math.ceil(L / 0.11));
        for (let k = 1; k < nB; k++) { const f = k / nB, s = a.s + (b.s - a.s) * f; ap3Post(g, S.mat, a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f, F.yt(s), F.yl(s) + F.RH - 0.04, wood ? 0.026 : 0.014); }
      }
    }
  }
  /** Rankena ant sienos laikiklių: rankena + laikikliai į sieną (nOut – į sieną žiūrinti kryptis). */
  function ap3WallRail(g, S, pts, F, nOut) {
    if (pts.length < 2) return;
    const hy = (q) => F.yl(q.s) + F.RH, wood = S.wood;
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; ap3Bar(g, S.mat, [a.x, hy(a) - 0.02, a.z], [b.x, hy(b) - 0.02, b.z], wood ? 0.055 : 0.04, 0.04); }
    let acc = 1e9; const br = new Set([0, pts.length - 1]);
    for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (acc >= 1.2) { br.add(i); acc = 0; } }
    br.forEach((i) => { const q = pts[i], n = Array.isArray(nOut) ? nOut : nOut(q); ap3Bar(g, S.mat, [q.x, hy(q) - 0.03, q.z], [q.x + n[0] * 0.07, hy(q) - 0.03, q.z + n[1] * 0.07], 0.025, 0.025); });
  }

  /** Šoninės linijos (metrais, vietinės laiptų koordinatės) su išorės normale kiekvienam segmentui. */
  function ap3FlightSides(def, w, d) {
    const k = def.stairs, path = stairLocalPath(def, w * 100, d * 100).map((q) => [q[0] / 100, q[1] / 100]);
    let hw;
    if (k === 'L') { const fw = Math.min(1.1, w / 2); hw = [fw / 2, fw / 2]; }
    else if (k === 'U') { const fw = (w - 0.1) / 2, ld = Math.min(1.0, d * 0.35); hw = [fw / 2, ld / 2, fw / 2]; }
    else hw = [w / 2];
    const nSeg = path.length - 1, u = [], len = [], cum = [0];
    for (let i = 0; i < nSeg; i++) { const L = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]) || 1e-6; u.push([(path[i + 1][0] - path[i][0]) / L, (path[i + 1][1] - path[i][1]) / L]); len.push(L); cum.push(cum[i] + L); }
    const sides = [];
    for (const sgn of [1, -1]) {
      const nrm = u.map((v) => [-v[1] * sgn, v[0] * sgn]), V = [];
      const off = (i, P) => [P[0] + nrm[i][0] * hw[i], P[1] + nrm[i][1] * hw[i]];
      V.push({ p: off(0, path[0]), s: 0 });
      for (let i = 1; i < nSeg; i++) {
        const A = off(i - 1, path[i]), B = off(i, path[i]), cr = u[i - 1][0] * u[i][1] - u[i - 1][1] * u[i][0];
        let q;
        if (Math.abs(cr) < 1e-6) q = B; else { const t = ((B[0] - A[0]) * u[i][1] - (B[1] - A[1]) * u[i][0]) / cr; q = [A[0] + u[i - 1][0] * t, A[1] + u[i - 1][1] * t]; }
        V.push({ p: q, s: cum[i] });
      }
      V.push({ p: off(nSeg - 1, path[nSeg]), s: cum[nSeg] });
      sides.push({ sgn, V, nrm });
    }
    return { sides, tot: cum[nSeg] };
  }

  function ap3StairRails(g, it, def, w, d, rise, sgm, p) {
    const R = sgm && sgm.rail; if (!R) return 0;
    const stat = (N.Apdaila = N.Apdaila || {}).railStats = (N.Apdaila.railStats || {}); // testams: it.id → {open, wall}
    stat[it.id] = { open: 0, wall: 0, mode: R.mode, h: R.h };
    if (R.mode === 'none') return 0;
    if (!R.need && R.mode !== 'both') return 0;
    const RH = (R.h || 90) / 100, n = sgm && Math.abs(sgm.H - rise * 100) < 1 ? sgm.n : Math.max(3, Math.round(rise / 0.175)), r = rise / n;
    const S = ap3RailMats(p, it);
    const walls = (N.levelGeom(p, it.level || 0).walls || []).filter((wl) => wl.kind !== 'fence' && wl.a && wl.b);
    const atWall = (q, nOut) => { const W = ap3W(it, q, nOut); return walls.some((wl) => G.proj(wl.a, wl.b, W).d < (wl.t || 20) / 2 + 15); };
    let cnt = 0, cw = 0;
    if (def.stairs === 'spiral') {
      const Rr = Math.min(w, d) / 2 - 0.04, tot = Math.PI * 2 * 0.85, pts = [];
      const F = { RH, yl: (t) => Math.min(rise, (t + 1) * r), yt: (t) => Math.min(rise, (Math.floor(t + 1e-6) + 1) * r) }; // s = pakopos numeris (trupmeninis)
      for (let i = 0; i < n; i++) { const a = Math.PI / 2 + ((i + 0.5) / n) * tot, q = [Math.cos(a) * Rr, Math.sin(a) * Rr]; pts.push({ x: q[0], z: q[1], s: i, vtx: false, open: !atWall(q, [Math.cos(a), Math.sin(a)]) }); }
      // rankena: tarp gretimų pakopų; stovai – kas 4 pakopa; balustras kiekvienai pakopai
      let run = [];
      const flush = () => { if (run.length >= 2) { ap3GuardPoly(g, S, run.map((q, j) => ({ x: q.x, z: q.z, s: q.s, vtx: false })), F); cnt++; stat[it.id].open++; } run = []; };
      for (const q of pts) { if (q.open) run.push(q); else flush(); }
      flush();
      return cnt;
    }
    const FS = ap3FlightSides(def, w, d), go = FS.tot / n;
    const F = { RH, yl: (s) => Math.min(rise, r + (s * r) / go), yt: (s) => Math.min(rise, (Math.floor(Math.max(0, s) / go + 1e-6) + 1) * r) };
    // mėginiai kiekvienoje pusėje: atvira / prie sienos
    const info = FS.sides.map((sd) => {
      const samples = [];
      for (let k = 0; k + 1 < sd.V.length; k++) {
        const a = sd.V[k], b = sd.V[k + 1], L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), m = Math.max(1, Math.ceil(L / 0.25));
        for (let j = k === 0 ? 0 : 1; j <= m; j++) {
          const f = j / m, q = [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f], nOut = sd.nrm[k];
          samples.push({ x: q[0] - nOut[0] * 0.03, z: q[1] - nOut[1] * 0.03, s: a.s + (b.s - a.s) * f, vtx: j === m && k + 1 < sd.V.length - 1 || (j === 0 && k === 0), open: !atWall(q, nOut), seg: k, nOut });
        }
      }
      const len = (open) => { let t = 0; for (let i = 1; i < samples.length; i++) if (samples[i].open === open && samples[i - 1].open === open) t += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].z - samples[i - 1].z); return t; };
      return { sd, samples, open: len(true), wall: len(false) };
    });
    const anyOpen = info.some((q) => q.open > 0.3);
    // sienos rankenai: 'both' – visos sienos pusės; 'open' – tik jei atvirų pusių nėra, ir tik viena (ilgesnė sienos pusė)
    let wallSide = -1;
    if (R.mode === 'both') wallSide = -2; else if (!anyOpen) wallSide = info.reduce((bi, q, i) => (q.wall > (bi < 0 ? -1 : info[bi].wall) ? i : bi), -1);
    info.forEach((q, si) => {
      let run = [];
      const flush = (open) => {
        if (run.length >= 2 && Math.hypot(run[run.length - 1].x - run[0].x, run[run.length - 1].z - run[0].z) > 0.2) {
          if (open) { ap3GuardPoly(g, S, run, F); cnt++; stat[it.id].open++; }
          else if (wallSide === -2 || wallSide === si) { ap3WallRail(g, S, run.map((s0) => Object.assign({}, s0, { x: s0.x - s0.nOut[0] * 0.04, z: s0.z - s0.nOut[1] * 0.04 })), F, (s0) => run[0].nOut); cnt++; stat[it.id].wall++; }
        }
        run = [];
      };
      let cur = null;
      for (const s0 of q.samples) {
        if (cur !== null && s0.open !== cur) { const last = run[run.length - 1]; flush(cur); if (last) run.push(Object.assign({}, last)); }
        cur = s0.open; run.push(s0);
      }
      if (cur !== null) flush(cur);
    });
    return cnt;
  }

  (function () {
    if (typeof buildStairs !== 'function') return;
    const orig = buildStairs;
    buildStairs = function (g, it, def, w, d, rise, col) {
      const p = N.App && N.App.p, sg0 = N.stairGeom;
      if (!p || !sg0) return orig.apply(this, arguments);
      let sgm = null;
      try { sgm = sg0(it, p); } catch (e) { sgm = null; }
      let r = rise;
      if (def && def.toRoof) { try { r = ap3RoofRise(p, it); } catch (e) { r = rise; } }
      // d-furn turėklų nepiešia (rails = [])
      N.stairGeom = function () { const o = sg0.apply(this, arguments); return o && o.rail ? Object.assign({}, o, { rail: Object.assign({}, o.rail, { rails: [] }) }) : o; };
      try { orig.apply(this, arguments); } finally { N.stairGeom = sg0; }
      try { ap3StairRails(g, it, def, w, d, r, sgm, p); } catch (e) { console.error('3D: laiptų turėklai', e); }
    };
  })();

  /* ---------- vidinė nuovaža (tarp aukštų): aptvarai abiejuose plokštės šonuose, kur paviršius > 0,5 m virš apatinių grindų ---------- */
  function ap3RampRails(ctx) {
    const p = ctx.p, R = N.Nuovaza;
    if (!R || !Array.isArray(p.ramps)) return 0;
    let cnt = 0;
    for (const r of p.ramps) {
      if (!r.inside) continue;
      const pr = R.profile(p, r);
      if (!(pr.L > 0) || !(pr.drop > 0.5 * 100)) continue;
      const hole = R.holeOf ? R.holeOf(p, r) : null;
      if (hole && !(p.rooms || []).some((q) => (q.level || 0) === r.toLevel && !(N.isOutdoor && N.isOutdoor(q)) && G.inPoly(G.centroid(hole), q.pts))) continue; // tik pastato viduje (garaže)
      const S = ap3RailMats(p, null), g = new T.Group(), h = r.width / 2 - 3;
      const F = { RH: 1.0, yl: (s) => M(pr.zBot + (pr.drop * s * 100) / pr.L), yt: (s) => M(pr.zBot + (pr.drop * s * 100) / pr.L) };
      const A = pr.pts[0], B = pr.pts[pr.pts.length - 1], dx = B[0] - A[0], dy = B[1] - A[1], Lm = Math.hypot(dx, dy) || 1, nn = [-dy / Lm, dx / Lm];
      for (const sgn of [1, -1]) {
        const k = Math.max(1, Math.ceil(pr.L / 25)), pts = [];
        for (let j = 0; j <= k; j++) {
          const f = j / k, s = (pr.L * f) / 100, zRel = (pr.drop * f) / 100; // m virš apatinių grindų
          if (zRel < 0.5 && j < k) continue;
          if (!pts.length && j > 0 && zRel > 0.5) { // pradžia – ten, kur kritimas pasiekia 0,5 m (tiksliai)
            const f0 = 0.5 / (pr.drop / 100), s0 = (pr.L * f0) / 100;
            pts.push({ x: M(A[0] + dx * f0 + nn[0] * h * sgn), z: M(A[1] + dy * f0 + nn[1] * h * sgn), s: s0, vtx: false });
          }
          pts.push({ x: M(A[0] + dx * f + nn[0] * h * sgn), z: M(A[1] + dy * f + nn[1] * h * sgn), s, vtx: false });
        }
        if (pts.length >= 2) { ap3GuardPoly(g, S, pts, F); cnt++; }
      }
      if (g.children.length) ap3Flush(ctx, g, r.fromLevel, 'guard');
    }
    return cnt;
  }
  (function () {
    if (typeof buildItems !== 'function') return;
    const orig = buildItems;
    buildItems = function (ctx) {
      const r = orig.apply(this, arguments);
      try { ap3RampRails(ctx); } catch (e) { console.error('3D: nuovažos aptvarai', e); }
      return r;
    };
  })();

  /* ================= Pastato statyba iš modelio ================= */
  const LVL = (p, idx) => N.getLevel(p, idx) || { idx, height: 280, slab: 30 };
  const zOf = (p, idx) => N.levelZ(p, idx); // cm

  function roomAt(rooms, pt) {
    for (const r of rooms) if (G.inPoly(pt, r.pts)) return r;
    return null;
  }
  function defaultTile(r) {
    const t = N.ROOM_TYPES[r.type] || {};
    if (!t.wet || r.type === 'sauna') return null;
    if (r.type === 'bath') return { mat: 'tile-white-big', h: 'full' };
    return { mat: 'tile-white-big', h: 120 };
  }
  /** Sienos pusės atkarpos [s0, s1] padalijimas pagal gretimą kambarį (žingsnis 20 cm, ribos tikslinamos iki 0,5 cm). */
  function finishSegs(rooms, w, u, n, sg, t, s0, s1, room0) {
    const off = t / 2 + 15;
    const at = (s) => roomAt(rooms, [w.a[0] + u[0] * s + n[0] * sg * off, w.a[1] + u[1] * s + n[1] * sg * off]);
    const a = s0 + 1, b = s1 - 1;
    if (b - a < 40) return [{ s0, s1, room: room0 }];
    const out = [];
    let cs = s0, cr = at(a), prevS = a;
    const step = 20;
    for (let s = a + step; ; s += step) {
      const ss = Math.min(s, b);
      const r = at(ss);
      if (r !== cr) {
        let lo = prevS, hi = ss;
        while (hi - lo > 0.5) { const m = (lo + hi) / 2; if (at(m) === cr) lo = m; else hi = m; }
        out.push({ s0: cs, s1: (lo + hi) / 2, room: cr });
        cs = (lo + hi) / 2; cr = r;
      }
      prevS = ss;
      if (ss >= b) break;
    }
    out.push({ s0: cs, s1, room: cr });
    return out;
  }
  function wallMatId(r) {
    if (r.wall) return r.wall;
    if (r.type === 'sauna') return 'ceil-wood-light';
    return (N.ROOM_TYPES[r.type] || {}).wall || 'paint-white';
  }
  function floorMatId(r) { return r.floor || (N.ROOM_TYPES[r.type] || {}).floor || 'fl-oak-natural'; }

  function stairsItems(p, li) {
    return p.items.filter((it) => it.level === li && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs);
  }
  function itemFoot(it) { const d = N.itemDims(it); return G.itemPts(it, d.w, d.d); }

  /* ---------- Reljefas (terrain.js) ---------- */
  const groundCm = (p, x, y) => (N.Terrain ? N.Terrain.ground(p, x, y) : TERRAIN_Y * 100);
  const GY = (p, x, y) => M(groundCm(p, x, y));
  /** Terasos viršus (cm): aukščiausias žemės taškas po ja + 16 cm. */
  function terraceTopCm(p, r) {
    let z = -Infinity;
    r.pts.forEach((q) => (z = Math.max(z, groundCm(p, q[0], q[1]))));
    const c = G.centroid(r.pts);
    return Math.max(z, groundCm(p, c[0], c[1])) + 16;
  }
  /** Daugiakampis, uždėtas ant reljefo (trikampiai smulkinami iki ~1,2 m). */
  function drapeGeo(p, pts, lift) {
    const faces = T.ShapeUtils.triangulateShape(pts.map((q) => new T.Vector2(q[0], q[1])), []);
    const tris = [];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const sub = (a, b, c, k) => {
      const l = Math.max(G.dist(a, b), G.dist(b, c), G.dist(c, a));
      if (l > 120 && k < 7) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); sub(a, ab, ca, k + 1); sub(ab, b, bc, k + 1); sub(ca, bc, c, k + 1); sub(ab, bc, ca, k + 1); }
      else tris.push(a, b, c);
    };
    faces.forEach((f) => sub(pts[f[0]], pts[f[1]], pts[f[2]], 0));
    const hc = new Map();
    const h = (q) => { const k = q[0].toFixed(1) + ',' + q[1].toFixed(1); if (!hc.has(k)) hc.set(k, GY(p, q[0], q[1]) + lift); return hc.get(k); };
    const pos = [], uv = [];
    for (let i = 0; i < tris.length; i += 3) {
      let a = tris[i], b = tris[i + 1], c = tris[i + 2];
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) { const t = b; b = c; c = t; }
      for (const q of [a, b, c]) { pos.push(M(q[0]), h(q), M(q[1])); uv.push(M(q[0]), -M(q[1])); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  /* ---------- Sienos ---------- */
  function buildWalls(ctx, li) {
    const { p, batch } = ctx;
    const L = LVL(p, li);
    const g = N.levelGeom(p, li);
    const z0 = zOf(p, li);
    const rooms = g.rooms;
    const byWall = new Map();
    for (const at of g.openings) {
      if (!at.wall) continue;
      if (!byWall.has(at.wall)) byWall.set(at.wall, []);
      byWall.get(at.wall).push(at);
    }
    const walls = g.walls.filter((w) => w.kind !== 'fence');
    const basement = li < 0;
    let pileCtx = null; // S5: poliai (PAM-03)
    const facadeId = N.Core && N.Core.facade ? N.Core.facade.levelMat(p, li) : li >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade;
    const facM0 = matOf(facadeId, { overlay: true });
    const reveal = matOf('reveal');

    const touches = (w, end) => {
      const u = [(w.b[0] - w.a[0]), (w.b[1] - w.a[1])];
      const lu = Math.hypot(u[0], u[1]) || 1;
      for (const o of walls) {
        if (o === w) continue;
        for (const q of [o.a, o.b]) {
          if (G.dist(q, end) < 1.5) {
            const v = [o.b[0] - o.a[0], o.b[1] - o.a[1]];
            const lv = Math.hypot(v[0], v[1]) || 1;
            if (Math.abs((u[0] * v[0] + u[1] * v[1]) / (lu * lv)) < 0.995) return true;
          }
        }
      }
      return false;
    };

    // akcentinė siena (r.accent): ilgiausia kambario siena, pirmenybė be angų
    const accentW = new Map();
    if (rooms.some((r) => r.accent)) for (const w of walls) {
      const Lw = G.dist(w.a, w.b);
      if (Lw < 2) continue;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
      const mid = [w.a[0] + u[0] * Lw / 2, w.a[1] + u[1] * Lw / 2], off = w.t / 2 + 15;
      const sc = Lw * ((byWall.get(w) || []).length ? 0.3 : 1);
      for (const rm of [roomAt(rooms, [mid[0] + n[0] * off, mid[1] + n[1] * off]), roomAt(rooms, [mid[0] - n[0] * off, mid[1] - n[1] * off])]) {
        if (rm && rm.accent && N.MAT[rm.accent] && (!accentW.has(rm) || accentW.get(rm).s < sc)) accentW.set(rm, { w, s: sc });
      }
    }
    const wallMatFor = (room, w) => (room.sideMat && N.roomSideMat && N.roomSideMat(room, w.a, w.b)) || (room.accent && accentW.has(room) && accentW.get(room).w === w ? room.accent : wallMatId(room)); // r.sideMat – atskirai nudažyta pusė

    for (const w of walls) {
      const Lw = G.dist(w.a, w.b);
      if (Lw < 2) continue;
      // Modulis C: sienos fasado zona (N.Core.facade.wallMat – akcentai, wallProps.fac, 3D dažymas ex.wallFac); be modulio – kaip anksčiau
      const FZ = N.Core && N.Core.facade;
      const fz = w.ext && FZ ? FZ.wallMat(p, li, w) : null;
      const facW = fz ? (fz.mat !== facadeId ? fz.mat : null) : w.ext && N.wallFacade ? N.wallFacade(p, li, w.a, w.b) : null; // atskirai nudažyta išorinė siena (3D dažymas)
      const facM = facW ? matOf(facW, { overlay: true }) : facM0;
      const zRole = fz ? fz.role : 'main';
      const fSpan = w.ext && FZ && li >= 0 ? FZ.faceSpan(p, li, w) : null;
      const PZ = FZ && li === 0 && w.ext ? FZ.plinthInfo(p, fz ? fz.mat : facadeId) : null;
      const plExt = PZ && PZ.ext > 0 ? PZ.ext : 0; // cokolis virš grindų (cm)
      const plM = PZ ? (PZ.mat ? matOf(PZ.mat, { overlay: true }) : plain(PZ.color, { roughness: 0.85 })) : null;
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
      const n = [-u[1], u[0]];
      const oN = fSpan ? FZ.outward(p, li, w) : null, sgOut = oN ? (oN[0] * n[0] + oN[1] * n[1] > 0 ? 1 : -1) : 0; // išorinė pusė
      const t = w.t;
      const hcm = w.ext ? L.height + L.slab : L.height;
      const mid = [w.a[0] + u[0] * Lw / 2, w.a[1] + u[1] * Lw / 2];
      const off = t / 2 + 15;
      const rPos = roomAt(rooms, [mid[0] + n[0] * off, mid[1] + n[1] * off]);
      const rNeg = roomAt(rooms, [mid[0] - n[0] * off, mid[1] - n[1] * off]);
      const e0 = touches(w, w.a) ? t / 2 : 0, e1 = touches(w, w.b) ? t / 2 : 0;
      const stage = basement ? 'found' : 'shell:' + li;
      const meta = { stage, level: li, part: 'wall', baseY: M(z0), pick: { kind: 'wallbatch', level: li } };
      const rawId = basement ? 'raw-concrete' : w.ext ? 'raw-block' : 'raw-gk';
      const raw = matOf(rawId);

      // angos
      const ops = (byWall.get(w) || []).map((at) => {
        const o = at.o;
        return { s0: at.along - o.w / 2, s1: at.along + o.w / 2, y0: Math.max(0, o.sill || 0), y1: Math.min(hcm, (o.sill || 0) + o.h), o };
      }).sort((a, b) => a.s0 - b.s0);

      const pieces = [];
      let cur = -e0;
      for (const op of ops) {
        if (op.s0 > cur + 0.5) pieces.push({ s0: cur, s1: op.s0, y0: 0, y1: hcm, kind: 'solid' });
        if (op.y0 > 0.5) pieces.push({ s0: Math.max(cur, op.s0), s1: op.s1, y0: 0, y1: op.y0, kind: 'below' });
        if (op.y1 < hcm - 0.5) pieces.push({ s0: Math.max(cur, op.s0), s1: op.s1, y0: op.y1, y1: hcm, kind: 'above' });
        cur = Math.max(cur, op.s1);
      }
      if (Lw + e1 > cur + 0.5) pieces.push({ s0: cur, s1: Lw + e1, y0: 0, y1: hcm, kind: 'solid' });
      const ATI = N.Attic && N.Attic.info(p);
      if (ATI && ATI.li === li) { atticWall(ctx, li, { w, u, n, t, Lw, e0, e1, pieces, rPos, rNeg, meta, raw, reveal, facM, z0, L, wallMatFor }); continue; }

      for (const pc of pieces) {
        const y0 = M(z0 + pc.y0), y1 = M(z0 + pc.y1);
        const in0 = pc.s0 > -e0 + 0.5, in1 = pc.s1 < Lw + e1 - 0.5; // galas ne sienos gale (prie angos) – vidinis, nematomas
        const j0 = pc.kind === 'solid' && in0, j1 = pc.kind === 'solid' && in1;
        batch.obox(meta, w.a, u, n, pc.s0, pc.s1, -t / 2, t / 2, y0, y1, {
          pn: raw, nn: raw,
          end0: in0 ? null : raw,
          end1: in1 ? null : raw,
          top: pc.kind === 'below' ? reveal : raw,
          bot: pc.kind === 'above' ? reveal : null,
        });
        // angokraštis tik angos aukštyje – kitaip iš toli fasade matosi plona balta linija per visą sienos aukštį
        for (const [on, sAt, sg] of [[j0, pc.s0, 1], [j1, pc.s1, -1]]) {
          if (!on) continue;
          const op = ops.find((q) => Math.abs((sg > 0 ? q.s1 : q.s0) - sAt) < 0.6) || { y0: 0, y1: pc.y1 };
          const ya = M(z0 + op.y0), yb = M(z0 + op.y1);
          const Q = (k, y) => new T.Vector3(M(w.a[0] + u[0] * sAt + n[0] * k), y, M(w.a[1] + u[1] * sAt + n[1] * k));
          const k0 = -t / 2 - 0.25, k1 = t / 2 + 0.25; // iki apdailos plokštumų – be plyšių kampuose
          batch.poly(meta, reveal, [Q(k0, ya), Q(k1, ya), Q(k1, yb), Q(k0, yb)], new T.Vector3(-u[0] * sg, 0, -u[1] * sg));
        }
        // apdailos sluoksniai (abi pusės)
        for (const sg of [1, -1]) {
          const room = sg > 0 ? rPos : rNeg;
          const hh = sg * (t / 2 + 0.25);
          const quad = (yy0, yy1, mat, m2) => {
            if (yy1 - yy0 < 0.3) return;
            const P = (s, y) => new T.Vector3(M(w.a[0] + u[0] * s + n[0] * hh), M(z0 + y), M(w.a[1] + u[1] * s + n[1] * hh));
            // fasado gabalai šiek tiek užeina vienas ant kito – kitaip T formos sandūrose prasišviečia balta mūro plona linija
            const g = m2.part === 'facade' ? 0.6 : 0;
            batch.poly(m2, mat, [P(pc.s0 - g, yy0), P(pc.s1 + g, yy0), P(pc.s1 + g, yy1), P(pc.s0 - g, yy1)], new T.Vector3(n[0] * sg, 0, n[1] * sg)); // G4 (X): užlaida tik horizontaliai – aukštų sandūroje koplanarūs sluoksniai nemirga
          };
          // Modulis C: fasado zona; pirmame aukšte cokolis gali užeiti ant sienos (plinthH > 45 cm)
          const facQ = (qf, y0, y1, sa, sb) => {
            // matoma fasado dalis (N.Core.facade.faceSpan): zona neužeina ant gretimos sienos ir į vidinius kampus
            const s0 = pc.s0, s1 = pc.s1;
            if (sa != null) { pc.s0 = sa; pc.s1 = sb; }
            const sp = fSpan && (sg === sgOut ? fSpan : { s0: 0, s1: Lw }); // vidinė pusė be patalpos (niša, terasa) – tik iki sienos galų
            if (sp) { pc.s0 = Math.max(pc.s0, sp.s0); pc.s1 = Math.min(pc.s1, sp.s1); }
            if (pc.s1 - pc.s0 > 0.3) {
              if (plExt > 0) { qf(y0, Math.min(y1, plExt), plM, { stage: 'found', level: 0, part: 'plinth', baseY: M(z0), zone: 'plinth' }); y0 = Math.max(y0, plExt); }
              if (y1 > y0) qf(y0, y1, facM, { stage: 'facade', level: li, part: 'facade', baseY: M(z0), zone: zRole });
            }
            pc.s0 = s0; pc.s1 = s1;
          };
          if (room) {
            const top = Math.min(pc.y1, L.height);
            const m2 = { stage: 'interior', level: li, part: 'finish', baseY: M(z0), shadow: false };
            // ilga siena gali ribotis su keliais kambariais – apdaila dalijama pagal kambarį kiekvienoje atkarpoje
            for (const sgm of finishSegs(rooms, w, u, n, sg, t, pc.s0, pc.s1, room)) {
              const rm = sgm.room;
              const qd = (yy0, yy1, mat, mm) => { const s0 = pc.s0, s1 = pc.s1; pc.s0 = sgm.s0; pc.s1 = sgm.s1; quad(yy0, yy1, mat, mm || m2); pc.s0 = s0; pc.s1 = s1; };
              if (!rm) { if (w.ext && !basement) facQ(quad, pc.y0, pc.y1, sgm.s0, sgm.s1); continue; }
              const tile = r_tile(rm);
              if (tile) {
                const th = tile.h === 'full' ? L.height : Math.min(L.height, +tile.h || 120);
                qd(pc.y0, Math.min(top, th), finMat(tile.mat));
                qd(Math.max(pc.y0, th), top, finMat(wallMatFor(rm, w)));
              } else qd(pc.y0, top, finMat(wallMatFor(rm, w)));
            }
          } else if (w.ext && !basement) {
            facQ(quad, pc.y0, pc.y1);
          } else if (w.ext && basement) {
            // cokolinis aukštas: atidengta rūsio siena šlaite
            const bm = p.site && p.site.walkout ? facM : plain(p.exterior.plinth || '#55595f', { roughness: 0.85 });
            quad(pc.y0, pc.y1 + (pc.y1 >= L.height - 1 ? (L.slab || 0) : 0), bm, { stage: 'facade', level: li, part: 'facade', baseY: M(z0) });
          }
        }
      }
      // cokolis (iki žemės – šlaite žemoje pusėje matosi aukštesnis)
      if (li === 0 && w.ext) {
        const outSg = rPos ? -1 : 1;
        const pm = { stage: 'found', level: 0, part: 'plinth', baseY: 0, zone: 'plinth' };
        const pl = plM || plain(p.exterior.plinth || '#55595f', { roughness: 0.85 }); // Modulis C: cokolio medžiaga (N.Core.facade.plinthInfo)
        const hasBase = p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length);
        let gmin = TERRAIN_Y;
        const samples = [];
        for (let sx = -e0; sx <= Lw + e1 + 0.1; sx += Math.max(20, (Lw + e0 + e1) / 12)) {
          const q = [w.a[0] + u[0] * sx + n[0] * outSg * (t / 2 + 8), w.a[1] + u[1] * sx + n[1] * outSg * (t / 2 + 8)];
          const gy = GY(p, q[0], q[1]);
          samples.push([sx, gy]);
          gmin = Math.min(gmin, gy);
        }
        const piles = !hasBase && p.exterior.foundation === 'PAM-03';
        const yBot = hasBase ? TERRAIN_Y - 0.05 : piles ? -0.3 : Math.min(TERRAIN_Y, gmin) - 0.05;
        batch.obox(pm, w.a, u, n, -e0, Lw + e1, -t / 2, t / 2, yBot, -0.0, {
          pn: outSg > 0 ? pl : raw, nn: outSg < 0 ? pl : raw, end0: pl, end1: pl, bot: piles ? raw : null,
        });
        if (piles && !pileCtx) pileCtx = { pm }; // poliai – po ciklo, pagal N.Core.piles (S5)
      }
    }
    // S5: poliai (PAM-03) – tas pats išdėstymas kaip sąmatoje ir pamatų plane (core/foundation.js N.Core.piles); matosi ten, kur žemė žemiau rostverko
    if (pileCtx) {
      const pr = matOf('raw-concrete'), PL = N.Core.piles(p).list.filter((q) => q.li === li);
      PL.forEach((q) => {
        const gy = GY(p, q.x, q.y);
        batch.obox(pileCtx.pm, [q.x, q.y], [1, 0], [0, 1], -13, 13, -13, 13, Math.min(gy, -0.3) - 0.3, -0.3, { pn: pr, nn: pr, end0: pr, end1: pr });
      });
      N.Core.piles.last3d = PL.length;
    }
  }
  const FIN_CACHE = new Map();
  /** Vidaus apdailos medžiaga: polygonOffset tik pastoviu dydžiu (be nuolydžio daugiklio). Su daugikliu į sieną briauna
   *  žiūrinti apdailos plokštuma (vidinė siena prie išorinės) prasišviečia per fasadą plona balta vertikalia linija. */
  function finMat(id) {
    const base = matOf(id, { overlay: true });
    let m = FIN_CACHE.get(base);
    if (!m) { m = base.clone(); m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -4; m.userData.cached = true; FIN_CACHE.set(base, m); }
    return m;
  }
  const FLOOR_CACHE = new Map();
  /** Grindų apdailos medžiaga su polygonOffset +4 (tik pastoviu dydžiu): ant jos gulintys daiktai (kilimai, slenksčiai) nemirga. */
  function floorMat(id) {
    const base = matOf(id);
    let m = FLOOR_CACHE.get(base);
    if (!m) { m = base.clone(); m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = 4; m.userData.cached = true; FLOOR_CACHE.set(base, m); }
    return m;
  }
  function r_tile(r) { return r.tile === null ? null : r.tile || defaultTile(r); }

  /* ---------- Pastogė: sienos ir lubos po stogo nuožulna (N.Attic) ---------- */
  /** Daugiakampio (s, y) apkarpymas juosta lo ≤ y ≤ hi. */
  function clipYBand(poly, lo, hi) {
    const clip = (pts, keep, yv) => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const A = pts[i], B = pts[(i + 1) % pts.length], ia = keep(A[1]), ib = keep(B[1]);
        if (ia) out.push(A);
        if (ia !== ib) { const k = (yv - A[1]) / (B[1] - A[1]); out.push([A[0] + (B[0] - A[0]) * k, yv]); }
      }
      return out;
    };
    let r = clip(poly, (y) => y >= lo - 1e-6, lo);
    if (r.length >= 3) r = clip(r, (y) => y <= hi + 1e-6, hi);
    return r.length >= 3 ? r : null;
  }
  /** Sienos gabalai pastogės aukšte: viršus seka stogo apačią (išorinės) arba lubas (vidinės). */
  function atticWall(ctx, li, o) {
    const { p, batch } = ctx;
    const { w, u, n, t, Lw, e0, e1, pieces, rPos, rNeg, meta, raw, reveal, facM, z0, L, wallMatFor } = o;
    const AT = N.Attic;
    const mode = w.ext ? 'under' : 'ceil';
    const P = (s, h, y) => new T.Vector3(M(w.a[0] + u[0] * s + n[0] * h), M(z0 + y), M(w.a[1] + u[1] * s + n[1] * h));
    const U3 = new T.Vector3(u[0], 0, u[1]), N3 = new T.Vector3(n[0], 0, n[1]);
    for (const pc of pieces) {
      const prA = AT.wallProfile(p, w.a, w.b, -t / 2, pc.y1, pc.s0, pc.s1, mode);
      const prB = AT.wallProfile(p, w.a, w.b, t / 2, pc.y1, pc.s0, pc.s1, mode);
      const ss = [...new Set([...prA, ...prB].map((q) => +q.s.toFixed(2)))].sort((x, y) => x - y);
      const hA = (s) => Math.max(pc.y0, AT.profAt(prA, s)), hB = (s) => Math.max(pc.y0, AT.profAt(prB, s));
      if (ss.every((s) => hA(s) <= pc.y0 + 0.3 && hB(s) <= pc.y0 + 0.3)) continue;
      // mūro dėžė su nuožulniu viršumi
      for (let i = 1; i < ss.length; i++) {
        const sa = ss[i - 1], sb = ss[i];
        const a0 = hA(sa), a1 = hA(sb), b0 = hB(sa), b1 = hB(sb);
        if (Math.max(a0, a1) > pc.y0 + 0.1) batch.poly(meta, raw, [P(sa, -t / 2, pc.y0), P(sb, -t / 2, pc.y0), P(sb, -t / 2, a1), P(sa, -t / 2, a0)].filter((q, k, arr) => k < 2 || arr[k].y > arr[0].y + 1e-5), N3.clone().negate());
        if (Math.max(b0, b1) > pc.y0 + 0.1) batch.poly(meta, raw, [P(sa, t / 2, pc.y0), P(sb, t / 2, pc.y0), P(sb, t / 2, b1), P(sa, t / 2, b0)].filter((q, k, arr) => k < 2 || arr[k].y > arr[0].y + 1e-5), N3);
        const topM = pc.kind === 'below' ? reveal : raw;
        batch.poly(meta, topM, [P(sa, -t / 2, a0), P(sb, -t / 2, a1), P(sb, t / 2, b1)], UP);
        batch.poly(meta, topM, [P(sa, -t / 2, a0), P(sb, t / 2, b1), P(sa, t / 2, b0)], UP);
        if (pc.kind === 'above') batch.poly(meta, reveal, [P(sa, -t / 2, pc.y0), P(sb, -t / 2, pc.y0), P(sb, t / 2, pc.y0), P(sa, t / 2, pc.y0)], DOWN);
      }
      const end = (s, mat, dir) => {
        const ha = hA(s), hb = hB(s);
        if (Math.max(ha, hb) <= pc.y0 + 0.1) return;
        batch.poly(meta, mat, [P(s, -t / 2, pc.y0), P(s, t / 2, pc.y0), P(s, t / 2, hb), P(s, -t / 2, ha)].filter((q, k, arr) => k < 2 || arr[k].y > arr[0].y + 1e-5), dir);
      };
      end(pc.s0, pc.kind === 'solid' && pc.s0 > -e0 + 0.5 ? reveal : raw, U3.clone().negate());
      end(pc.s1, pc.kind === 'solid' && pc.s1 < Lw + e1 - 0.5 ? reveal : raw, U3);
      // apdaila (abi pusės)
      for (const sg of [1, -1]) {
        const room = sg > 0 ? rPos : rNeg;
        const hh = sg * (t / 2 + 0.25);
        const nrm = new T.Vector3(n[0] * sg, 0, n[1] * sg);
        const band = (pr, lo, hi, mat, m2) => {
          const gg = m2.part === 'facade' ? 0.6 : 0;
          for (let i = 1; i < pr.length; i++) {
            const A = pr[i - 1], B = pr[i];
            const poly = clipYBand([[A.s - gg, pc.y0 - gg], [B.s + gg, pc.y0 - gg], [B.s + gg, B.top + gg], [A.s - gg, A.top + gg]], lo - gg, hi + gg);
            if (!poly) continue;
            const pts = poly.map(([s, y]) => P(s, hh, y));
            if (pts.length >= 3) batch.poly(m2, mat, pts, nrm);
          }
        };
        if (room) {
          const pr = AT.wallProfile(p, w.a, w.b, hh, Math.min(pc.y1, L.height), pc.s0, pc.s1, 'ceil');
          const m2 = { stage: 'interior', level: li, part: 'finish', baseY: M(z0), shadow: false };
          const tile = r_tile(room);
          if (tile) {
            const th = tile.h === 'full' ? L.height : Math.min(L.height, +tile.h || 120);
            band(pr, pc.y0, th, finMat(tile.mat), m2);
            band(pr, Math.max(pc.y0, th), L.height, finMat(wallMatFor(room, w)), m2);
          } else band(pr, pc.y0, L.height, finMat(wallMatFor(room, w)), m2);
        } else if (w.ext) {
          const pr = AT.wallProfile(p, w.a, w.b, hh, pc.y1, pc.s0, pc.s1, 'under');
          band(pr, pc.y0, pc.y1, facM, { stage: 'facade', level: li, part: 'facade', baseY: M(z0) });
        }
      }
    }
  }
  /** Pastogės kambario lubos: nuožulnios po stogu, horizontalios (sąvaros) ties L.height. */
  function atticCeil(ctx, li, r, mesh) {
    const p = ctx.p, I = N.Attic && N.Attic.info(p);
    if (!I || I.li !== li) return;
    const ce = ctx.ceils[ctx.ceils.length - 1];
    const z0 = zOf(p, li), yMax = M(z0 + I.H) - 0.003;
    const yAt = (x, z) => Math.min(yMax, M(z0 + Math.max(0, N.Attic.ceilAt(p, x * 100, z * 100))) - 0.003);
    ce.yAt = yAt;
    ce.geo = (holes) => atticCeilGeo(r.pts, holes, yAt, yMax);
    mesh.geometry.dispose();
    mesh.geometry = ce.geo(ce.holes);
  }
  function atticCeilGeo(pts, holes, yAt, yMax) {
    const g0 = flatGeo(pts, 0, holes);
    const src = g0.index ? g0.toNonIndexed() : g0;
    const A = src.attributes.position.array;
    const out = [];
    const flatP = (q) => yAt(q[0], q[1]) >= yMax - 0.002;
    const rec = (a, b, c, d) => {
      const lab = Math.hypot(a[0] - b[0], a[1] - b[1]), lbc = Math.hypot(b[0] - c[0], b[1] - c[1]), lca = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const mx = Math.max(lab, lbc, lca);
      const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2];
      const flat = [a, b, c, ab, bc, ca].every(flatP);
      if (d < 9 && (mx > 1.2 || (mx > 0.15 && !flat))) {
        rec(a, ab, ca, d + 1); rec(ab, b, bc, d + 1); rec(ca, bc, c, d + 1); rec(ab, bc, ca, d + 1);
      } else out.push(a, b, c);
    };
    for (let i = 0; i < A.length; i += 9) rec([A[i], A[i + 2]], [A[i + 3], A[i + 5]], [A[i + 6], A[i + 8]], 0);
    g0.dispose(); if (src !== g0) src.dispose();
    const pos = new Float32Array(out.length * 3), uv = new Float32Array(out.length * 2);
    out.forEach((q, k) => { pos[k * 3] = q[0]; pos[k * 3 + 1] = yAt(q[0], q[1]); pos[k * 3 + 2] = q[1]; uv[k * 2] = q[0]; uv[k * 2 + 1] = -q[1]; });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  /* ---------- Grindys, perdangos, lubos ---------- */
  function buildFloors(ctx, li) {
    const { p, root, dispose } = ctx;
    const L = LVL(p, li);
    const z0 = zOf(p, li);
    const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
    // laiptų anga – N.stairHoleOutline (L laiptams L kontūras, model.js). Visa patalpoje – kaip anksčiau (pagal laiptų centrą);
    // anga ant kelių patalpų ribos – kiekvienai patalpai jos dalis (N.stairHoleParts ∩ patalpa), kad skylė neišeitų už kontūro
    const holeOf = (it) => ({ c: G.centroid(itemFoot(it)), h: N.stairHoleOutline ? N.stairHoleOutline(it) : itemFoot(it), parts: N.stairHoleParts ? N.stairHoleParts(it) : [itemFoot(it)] });
    const below = stairsItems(p, li - 1).map(holeOf);
    const here = stairsItems(p, li).map(holeOf);
    const prev = LVL(p, li - 1);
    const holesIn = (r, list) => {
      const res = [];
      list.forEach((o) => {
        if (o.h.every((q) => G.inPoly(q, r.pts))) { if (G.inPoly(o.c, r.pts)) res.push(o.h); return; }
        if (!G.clipConvex) { if (G.inPoly(o.c, r.pts)) res.push(o.h); return; }
        o.parts.forEach((q) => { const c = G.clipConvex(r.pts, q); if (c.length >= 3 && G.absArea(c) > 25) res.push(c); });
      });
      return res;
    };
    for (const r of rooms) {
      const rh = N.Nuovaza && N.Nuovaza.holesIn ? N.Nuovaza.holesIn(p, li - 1, r.pts) : []; // vidinės nuovažos anga
      const hb = holesIn(r, below).concat(rh);
      const pick = { kind: 'room', id: r.id };
      // E13b (b5-erdves.js): tuštuma – be grindų ir perdangos (lieka tik lubos aukščiau); neįrengta pastogė – tik perdanga, be apdailos ir lubų
      const isV = N.isVoid && N.isVoid(r), isA = N.isAttic && N.isAttic(r);
      if (isV) { buildVoidCeil(ctx, li, r, L, z0, pick); continue; }
      // apdaila
      if (!isA) {
        // (a) z-fighting: kilimai ir kiti daiktai guli tame pačiame aukštyje (+12 mm) – grindų apdaila pastumiama gilyn keliais gylio žingsniais
        const fin = new T.Mesh(flatGeo(r.pts, M(z0) + 0.012, hb), floorMat(floorMatId(r)));
        fin.receiveShadow = true;
        Object.assign(fin.userData, { stage: 'interior', level: li, part: 'floor', pick, disposable: true });
        root.add(fin); ctx.pick.set(r.id, fin);
      }
      // konstrukcija
      let y0, y1, st;
      if (li === 0) { y0 = -0.3; y1 = 0.0; st = 'found'; }
      else if (li < 0) { y0 = M(z0) - 0.25; y1 = M(z0); st = 'found'; }
      else { y0 = M(z0 - (prev.slab || 30)); y1 = M(z0); st = 'slab:' + li; }
      const sl = new T.Mesh(slabGeo(r.pts, y0, y1, li > 0 ? hb : rh), matOf('raw-slab'));
      sl.receiveShadow = true; sl.castShadow = li > 0;
      Object.assign(sl.userData, { stage: st, level: li, part: 'slab', pick, disposable: true });
      root.add(sl);
      if (isA) { ctx.pick.set(r.id, sl); continue; }
      // lubos (E13b: r.ceilH – žemesnės lubos; tuštuma virš patalpos – lubų toje vietoje nėra, patalpa dvigubo aukščio)
      const VC = voidCeilOf(p, r);
      if (VC.skip) continue;
      const hc = holesIn(r, here).concat(VC.holes);
      const cH = N.roomCeilH ? N.roomCeilH(p, r) : L.height;
      const cm = matOf(r.ceil || 'ceil-gk-white', { side: T.BackSide });
      const ce = new T.Mesh(flatGeo(r.pts, M(z0 + cH) - 0.003, hc), cm);
      (ctx.ceils || (ctx.ceils = [])).push({ mesh: ce, room: r, level: li, y: M(z0 + cH) - 0.003, holes: hc });
      atticCeil(ctx, li, r, ce);
      ce.receiveShadow = true;
      Object.assign(ce.userData, { stage: 'interior', level: li, part: 'ceil', disposable: true });
      root.add(ce);
    }
  }

  /* ---------- Lauko zonos ---------- */
  function buildOutdoor(ctx) {
    safe(() => buildVoidRails(ctx), 'antresolės turėklai'); // E13b (b5-erdves.js)
    safe(() => buildRamps(ctx), 'nuovažos'); safe(() => buildSecretHatches(ctx), 'slapti liukai'); // E3.4 / E3.3 (b3-nuovaza.js, b4-slaptas.js)
    const { p, root } = ctx;
    for (const r of p.rooms) {
      if (!N.isOutdoor(r) || r.pts.length < 3) continue;
      const li = r.level || 0;
      const cz = G.centroid(r.pts);
      const base = li === 0 ? GY(p, cz[0], cz[1]) : M(zOf(p, li));
      const mat = matOf(r.floor || (N.ROOM_TYPES[r.type] || {}).floor || 'out-paving');
      const pick = { kind: 'room', id: r.id };
      let mesh;
      if (r.type === 'terrace') {
        if (li === 0) {
          let lo = Infinity;
          r.pts.forEach((q) => (lo = Math.min(lo, GY(p, q[0], q[1]))));
          const top = M(terraceTopCm(p, r));
          mesh = new T.Mesh(slabGeo(r.pts, Math.min(lo, top - 0.16) - 0.03, top), [mat, matOf('raw-concrete')]);
        } else mesh = new T.Mesh(slabGeo(r.pts, base, base + 0.16), [mat, matOf('raw-concrete')]);
      } else if (r.type === 'pool') {
        const grp = new T.Group();
        // baseinas lieka virš reljefo plokštumos (sklype nėra iškasos): dugnas + vanduo
        grp.add(new T.Mesh(flatGeo(r.pts, base + 0.008), plain('#2a7da6', { roughness: 0.6 })));
        grp.add(new T.Mesh(flatGeo(r.pts, base + 0.022), matOf('out-water')));
        // apvadas
        const n = r.pts.length;
        const b = new Batch();
        const meta = { stage: 'landscape', level: li, part: 'zone' };
        const cop = matOf('out-slabs');
        for (let i = 0; i < n; i++) {
          const a = r.pts[i], c = r.pts[(i + 1) % n];
          const Lw = G.dist(a, c); if (Lw < 1) continue;
          const u = [(c[0] - a[0]) / Lw, (c[1] - a[1]) / Lw];
          const nn = [-u[1], u[0]];
          const out = G.inPoly([a[0] + u[0] * Lw / 2 + nn[0] * 5, a[1] + u[1] * Lw / 2 + nn[1] * 5], r.pts) ? -1 : 1;
          b.obox(meta, a, u, nn, -30, Lw + 30, 0, out * 35, base, base + 0.06, { pn: cop, nn: cop, top: cop, end0: cop, end1: cop });
        }
        b.build(grp);
        mesh = grp;
      } else {
        const lift = r.type === 'lawn' ? 0.022 : r.type === 'gravel' ? 0.018 : 0.03;
        mesh = new T.Mesh(li === 0 ? drapeGeo(p, r.pts, lift) : flatGeo(r.pts, base + lift), mat);
      }
      mesh.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.userData.disposable = true; } });
      Object.assign(mesh.userData, { stage: 'landscape', level: li, part: 'zone', pick, disposable: true });
      root.add(mesh); ctx.pick.set(r.id, mesh);
    }
  }

  /* ---------- Langai ir durys ---------- */
  function buildOpenings(ctx, li) {
    const { p, root } = ctx;
    const g = N.levelGeom(p, li);
    const z0 = zOf(p, li);
    for (const at of g.openings) {
      if (!at.wall) continue;
      const o = at.o, w = at.wall;
      const Lw = G.dist(w.a, w.b);
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
      const n = [-u[1], u[0]];
      const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
      const off = w.t / 2 + 15;
      const rp = roomAt(g.rooms, [c[0] + n[0] * off, c[1] + n[1] * off]);
      const rn = roomAt(g.rooms, [c[0] - n[0] * off, c[1] - n[1] * off]);
      const extSide = !rp && rn ? 1 : !rn && rp ? -1 : 0;
      const grp = new T.Group();
      grp.position.set(M(c[0]), M(z0 + (o.sill || 0)), M(c[1]));
      grp.rotation.y = Math.atan2(-u[1], u[0]);
      const dims = { w: M(o.w), h: M(o.h), t: M(w.t), ext: extSide, rp, rn }; // rp / rn – kambariai +n / −n pusėje (E3.3 slaptos durys)
      try {
        if (o.kind === 'window') buildWindow(grp, o, dims, p);
        else buildDoor(grp, o, dims, p);
      } catch (e) { console.error('Anga', e); }
      // sujungiame pagal medžiagą – mažiau piešimo kvietimų
      try {
        const parts = mergeByMaterial(grp);
        grp.traverse((m) => { if (m.isMesh && !m.userData.shared) m.geometry.dispose(); });
        grp.clear();
        for (const pt of parts) grp.add(new T.Mesh(pt.geo, pt.mat));
      } catch (e) { console.error('Angos sujungimas', e); }
      grp.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; m.userData.disposable = !m.userData.shared; } });
      Object.assign(grp.userData, { stage: 'openings', level: li, part: 'opening', pick: { kind: 'opening', id: o.id } });
      root.add(grp); ctx.pick.set(o.id, grp);
    }
  }
  function bxLocal(grp, mat, x0, y0, z0, x1, y1, z1) {
    const m = new T.Mesh(new T.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    grp.add(m);
    return m;
  }
  function buildWindow(grp, o, D, p) {
    const st = N.WIN_STYLES[o.style] || N.WIN_STYLES[o.cat] || N.WIN_STYLES.single;
    const fc = o.color || p.exterior.frame || '#2f3338';
    const fm = plain(fc, { roughness: 0.45 });
    const inner = plain(o.colorIn || (o.frame === 'woodal' ? '#c9a27a' : fc === '#2f3338' || fc === '#111214' ? '#f4f4f2' : fc), { roughness: 0.45 });
    const glass = MATS.glass();
    const w = D.w, h = D.h, ft = 0.065, fd = 0.085;
    const zc = D.ext * (D.t / 2 - 0.11);
    const z0 = zc - fd / 2, z1 = zc + fd / 2;
    const fz = (zz) => zz; // vietinė
    // rėmas
    const frame = (x0, y0, x1, y1) => {
      bxLocal(grp, fm, x0, y0, z0, x1, y1, z1);
    };
    frame(-w / 2, 0, w / 2, ft); frame(-w / 2, h - ft, w / 2, h);
    frame(-w / 2, 0, -w / 2 + ft, h); frame(w / 2 - ft, 0, w / 2, h);
    const cols = st.cols || 1, rows = st.rows || 1;
    const iw = w - 2 * ft, ih = h - 2 * ft;
    const rowH = rows === 2 ? [ih * 0.7, ih * 0.3] : [ih];
    let yy = ft;
    for (let r = 0; r < rows; r++) {
      const rh = rowH[r];
      for (let c2 = 0; c2 < cols; c2++) {
        const cx0 = -w / 2 + ft + (iw * c2) / cols, cx1 = cx0 + iw / cols;
        if (c2 > 0) bxLocal(grp, fm, cx0 - 0.03, yy, z0 + 0.005, cx0 + 0.03, yy + rh, z1 - 0.005);
        // varčia (atidaromos)
        const opens = st.opens && (c2 < st.opens || st.opens >= cols) && r === 0 && o.style !== 'fixed';
        const sash = opens ? 0.045 : 0;
        if (sash) {
          const sx0 = cx0 + 0.01, sx1 = cx1 - 0.01, sy0 = yy + 0.01, sy1 = yy + rh - 0.01;
          bxLocal(grp, fm, sx0, sy0, z0 + 0.01, sx1, sy0 + sash, z1 + 0.005);
          bxLocal(grp, fm, sx0, sy1 - sash, z0 + 0.01, sx1, sy1, z1 + 0.005);
          bxLocal(grp, fm, sx0, sy0, z0 + 0.01, sx0 + sash, sy1, z1 + 0.005);
          bxLocal(grp, fm, sx1 - sash, sy0, z0 + 0.01, sx1, sy1, z1 + 0.005);
          // rankena vidinėje pusėje
          const hz = D.ext >= 0 ? z0 - 0.02 : z1 + 0.02;
          bxLocal(grp, MATS.chrome(), sx1 - sash / 2 - 0.012, sy0 + (sy1 - sy0) * 0.5, hz - 0.01, sx1 - sash / 2 + 0.012, sy0 + (sy1 - sy0) * 0.5 + 0.12, hz + 0.01);
        }
        const gm = bxLocal(grp, glass, cx0 + sash, yy + sash, zc - 0.006, cx1 - sash, yy + rh - sash, zc + 0.006);
        gm.castShadow = false;
      }
      if (r > 0) bxLocal(grp, fm, -w / 2 + ft, yy - 0.03, z0, w / 2 - ft, yy + 0.03, z1);
      yy += rh;
    }
    // vidinės pusės apvadas (vidinis spalvos sluoksnis)
    if (inner !== fm) {
      const zi = D.ext >= 0 ? z0 - 0.002 : z1 + 0.002;
      bxLocal(grp, inner, -w / 2, 0, zi - 0.001, w / 2, ft, zi + 0.001);
      bxLocal(grp, inner, -w / 2, h - ft, zi - 0.001, w / 2, h, zi + 0.001);
    }
    // palangės
    if ((o.sill || 0) > 5 && D.ext !== 0) {
      const inSide = -D.ext;
      const zin0 = zc + inSide * fd / 2, zin1 = inSide * (D.t / 2 + 0.04);
      bxLocal(grp, plain('#f4f3ef', { roughness: 0.4 }), -w / 2 - 0.03, -0.03, Math.min(zin0, zin1), w / 2 + 0.03, 0, Math.max(zin0, zin1));
      const zo0 = zc + D.ext * fd / 2, zo1 = D.ext * (D.t / 2 + 0.05);
      bxLocal(grp, plain('#4b4f55', { roughness: 0.4, metalness: 0.5 }), -w / 2 - 0.03, -0.045, Math.min(zo0, zo1), w / 2 + 0.03, -0.02, Math.max(zo0, zo1));
    }
  }

  function handleMats(o) {
    const hk = o.handle || 'lever';
    return hk === 'minimal' ? MATS.black() : hk === 'brass' ? plain('#c9a35a', { roughness: 0.25, metalness: 1 }) : MATS.chrome();
  }
  function buildDoor(grp, o, D, p) {
    const dt = N.DOOR_TYPES[o.cat] || N.DOOR_TYPES[o.type] || N.DOOR_TYPES['int-flat'];
    if (dt.secret && typeof buildSecretDoor === 'function' && buildSecretDoor(grp, o, D, p, dt)) return; // E3.3: slapto kambario maskuotė (b4-slaptas.js)
    const style = dt.style;
    if (style === 'opening') return;
    const w = D.w, h = D.h, t = D.t;
    const col = o.color || (dt.ext ? '#2f3338' : '#f5f5f2');
    const leafM = plain(col, { roughness: 0.5 });
    const frameM = style === 'hidden' ? matOf('reveal') : plain(dt.ext ? col : o.frameColor || col, { roughness: 0.5 });
    const hm = handleMats(o);
    const jt = style === 'hidden' ? 0.01 : 0.045; // staktos plotis
    const fd = dt.ext ? Math.min(t, 0.12) : Math.min(t + 0.02, 0.2);
    const zc = dt.ext ? D.ext * (t / 2 - 0.14) : 0;
    if (style === 'garage') {
      if (typeof isoGarageDoor === 'function' && isoGarageDoor(grp, o, D, col, zc)) return; // X / Išorė: realesni segmentiniai vartai (c-roof.js)
      const gm = plain(col, { roughness: 0.5, metalness: 0.2 });
      const z = zc;
      const n = Math.max(3, Math.round(h / 0.5));
      for (let i = 0; i < n; i++) {
        const y0 = (h * i) / n, y1 = (h * (i + 1)) / n - 0.01;
        bxLocal(grp, gm, -w / 2, y0, z - 0.02, w / 2, y1, z + 0.02);
      }
      bxLocal(grp, plain('#2a2b2d'), -w / 2 - 0.05, 0, z - 0.03, -w / 2, h + 0.05, z + 0.03);
      bxLocal(grp, plain('#2a2b2d'), w / 2, 0, z - 0.03, w / 2 + 0.05, h + 0.05, z + 0.03);
      bxLocal(grp, plain('#2a2b2d'), -w / 2 - 0.05, h, z - 0.03, w / 2 + 0.05, h + 0.05, z + 0.03);
      return;
    }
    // stakta
    bxLocal(grp, frameM, -w / 2, 0, zc - fd / 2, -w / 2 + jt, h, zc + fd / 2);
    bxLocal(grp, frameM, w / 2 - jt, 0, zc - fd / 2, w / 2, h, zc + fd / 2);
    bxLocal(grp, frameM, -w / 2, h - jt, zc - fd / 2, w / 2, h, zc + fd / 2);
    if (dt.ext) bxLocal(grp, plain('#3a3b3d'), -w / 2, 0, zc - fd / 2, w / 2, 0.02, zc + fd / 2);

    const sw = o.flip ? -1 : 1; // varstymo pusė (+n)
    const hingeLeft = (o.hinge || 'l') === 'l' ? sw > 0 : sw < 0; // vyriai ties −x (a galu)?
    const lt = 0.045;
    const openAng = dt.ext || style === 'pivot' ? 0 : (o.open != null ? o.open : 80) * Math.PI / 180;

    const leaf = (lw, lh, withGlass, sideSign) => {
      // lapas vietinėje sistemoje: nuo x=0 iki x=lw (sideSign=+1) arba nuo 0 iki −lw
      const lg = new T.Group();
      const x0 = sideSign > 0 ? 0 : -lw, x1 = sideSign > 0 ? lw : 0;
      if (withGlass) {
        const fr = 0.11;
        bxLocal(lg, leafM, x0, 0, -lt / 2, x1, fr, lt / 2);
        bxLocal(lg, leafM, x0, lh - fr, -lt / 2, x1, lh, lt / 2);
        bxLocal(lg, leafM, x0, 0, -lt / 2, x0 + fr, lh, lt / 2);
        bxLocal(lg, leafM, x1 - fr, 0, -lt / 2, x1, lh, lt / 2);
        const gl = bxLocal(lg, MATS.glass(), x0 + fr, fr, -0.006, x1 - fr, lh - fr, 0.006);
        gl.castShadow = false;
      } else {
        bxLocal(lg, leafM, x0, 0, -lt / 2, x1, lh, lt / 2);
        const pm = plain(col, { roughness: 0.42 });
        const dk = plain(lum(col) > 0.5 ? '#c9c9c4' : '#1a1b1d', { roughness: 0.6 });
        if (style === 'panel' || style === 'classic') {
          const rowsN = style === 'classic' ? 3 : 2;
          const pw = (x1 - x0) - 0.24;
          const ph = (lh - 0.12 * (rowsN + 1)) / rowsN;
          for (let r = 0; r < rowsN; r++) {
            const y0 = 0.12 + r * (ph + 0.12);
            for (const sz of [-1, 1]) {
              if (style === 'classic') {
                const hw = (pw - 0.1) / 2;
                bxLocal(lg, pm, x0 + 0.12, y0, sz * lt / 2 - 0.006, x0 + 0.12 + hw, y0 + ph, sz * lt / 2 + 0.006);
                bxLocal(lg, pm, x1 - 0.12 - hw, y0, sz * lt / 2 - 0.006, x1 - 0.12, y0 + ph, sz * lt / 2 + 0.006);
              } else bxLocal(lg, pm, x0 + 0.12, y0, sz * lt / 2 - 0.006, x0 + 0.12 + pw, y0 + ph, sz * lt / 2 + 0.006);
            }
          }
        } else if (style === 'groove') {
          for (let k = 1; k <= 4; k++) for (const sz of [-1, 1]) bxLocal(lg, dk, x0 + 0.06, (lh * k) / 5 - 0.004, sz * lt / 2 - 0.003, x1 - 0.06, (lh * k) / 5 + 0.004, sz * lt / 2 + 0.003);
        }
      }
      // rankena prie laisvojo krašto
      const hx = sideSign > 0 ? lw - 0.07 : -lw + 0.07;
      if (o.handle === 'long' || style === 'pivot') {
        for (const sz of [-1, 1]) {
          bxLocal(lg, hm, hx - 0.015, 0.45, sz * (lt / 2 + 0.05) - 0.012, hx + 0.015, 1.65, sz * (lt / 2 + 0.05) + 0.012);
          bxLocal(lg, hm, hx - 0.01, 0.6, sz * lt / 2, hx + 0.01, 0.64, sz * (lt / 2 + 0.05));
          bxLocal(lg, hm, hx - 0.01, 1.46, sz * lt / 2, hx + 0.01, 1.5, sz * (lt / 2 + 0.05));
        }
      } else if (style !== 'hidden' || true) {
        for (const sz of [-1, 1]) {
          const z = sz * (lt / 2 + 0.03);
          const m1 = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.06, 10), hm);
          m1.rotation.x = Math.PI / 2; m1.position.set(hx, 1.0, sz * (lt / 2 + 0.015)); lg.add(m1);
          bxLocal(lg, hm, sideSign > 0 ? hx - 0.13 : hx, 0.99, z - 0.01, sideSign > 0 ? hx : hx + 0.13, 1.01 + 0.012, z + 0.01);
        }
      }
      return lg;
    };

    const iw = w - 2 * jt, ih = h - jt;
    if (style === 'sliding') {
      const lw = iw + 0.06;
      const lg = leaf(lw, ih, false, 1);
      lg.position.set(-w / 2 + jt - 0.03 + lw * 0.45, 0, sw * (t / 2 + 0.04));
      grp.add(lg);
      bxLocal(grp, MATS.metal('#3a3b3d'), -w / 2, ih + 0.02, sw * (t / 2 + 0.02), w / 2 + lw * 0.9, ih + 0.06, sw * (t / 2 + 0.07));
      return;
    }
    if (style === 'double') {
      const lw = iw / 2;
      for (const s of [-1, 1]) {
        const lg = leaf(lw, ih, !dt.ext || true, s > 0 ? -1 : 1);
        const pg = new T.Group();
        pg.position.set(s * (w / 2 - jt), 0, zc);
        pg.add(lg);
        pg.rotation.y = openAng ? -sw * openAng * (s > 0 ? -1 : 1) : 0;
        pg.userData.doorPivot = { base: pg.rotation.y, dir: -sw * (s > 0 ? -1 : 1) }; // V8: ėjimo režime atsidaro priėjus
        grp.add(pg);
      }
      return;
    }
    let lw = iw;
    if (style === 'side') {
      lw = iw * 0.66;
      const gx0 = hingeLeft ? -w / 2 + jt + lw + 0.04 : -w / 2 + jt, gx1 = hingeLeft ? w / 2 - jt : -w / 2 + jt + iw - lw - 0.04;
      bxLocal(grp, frameM, hingeLeft ? gx0 - 0.04 : gx1, 0, zc - fd / 2, hingeLeft ? gx0 : gx1 + 0.04, h, zc + fd / 2);
      const gl = bxLocal(grp, MATS.glass(), gx0, 0.02, zc - 0.006, gx1, ih, zc + 0.006); gl.castShadow = false;
    }
    const glassLeaf = style === 'glass';
    const lg = leaf(lw, ih, glassLeaf, hingeLeft ? 1 : -1);
    const pg = new T.Group();
    pg.position.set(hingeLeft ? -w / 2 + jt : w / 2 - jt, 0, zc);
    pg.add(lg);
    // pasukimas į varstymo pusę
    pg.rotation.y = hingeLeft ? -sw * openAng : sw * openAng;
    pg.userData.doorPivot = { base: pg.rotation.y, dir: hingeLeft ? -sw : sw }; // V8: ėjimo režime atsidaro priėjus
    grp.add(pg);
  }
  /* ---------- V2-E5 (agentas S1): sijos ir kolonos (p.supports, N.Core.Structure) ---------- */
  /** Sija – po perdanga virš savo aukšto (apačia = lubos − profilio aukštis), kolona – nuo aukšto grindų iki sijos apačios.
   *  Matmenys – iš lentelės (beam.rows / column.rows: bMm, hMm); medžiaga: plienas – tamsiai pilkas metalas, GL24h – mediena.
   *  Kiekviena atrama – atskiras tinklelis su userData.pick {kind: 'support', id} (pasirenkama pele; ctx.pick – pažymėjimo rėmeliui). */
  /** T77: viršutinio aukšto lubos medinėmis sijomis (aukšto ceil: 'timber') – C24 50×200 kas 60 cm virš lubų, trumpesne kryptimi. */
  function buildTimberCeil(ctx) {
    const { p, root } = ctx, S = N.Core && N.Core.Structure;
    if (!S || !S.ceilTimber || (N.ROOF_TYPES[(p.roof || {}).type] || {}).flat) return 0;
    const top = N.topLevel(p);
    if (!S.ceilTimber(p, top)) return 0;
    const wood = plain('#c99a62', { roughness: 0.75 }), y0 = M(zOf(p, top) + LVL(p, top).height) + 0.002, h = 0.2, w = 0.05;
    let n = 0;
    N.coverRects(N.levelPolys(p, top)).forEach((r) => {
      const W = r[2] - r[0], D = r[3] - r[1], alongX = W <= D; // sija eina trumpesne kryptimi
      const L = alongX ? W : D, cnt = Math.max(1, Math.floor((alongX ? D : W) / 60));
      for (let k = 0; k <= cnt; k++) {
        const off = Math.min((alongX ? D : W) - 3, k * 60 + 3);
        const m = new T.Mesh(new T.BoxGeometry(alongX ? M(L) : w, h, alongX ? w : M(L)), wood);
        m.position.set(alongX ? M(r[0] + W / 2) : M(r[0] + off), y0 + h / 2, alongX ? M(r[1] + off) : M(r[1] + D / 2));
        m.castShadow = true; m.receiveShadow = true;
        Object.assign(m.userData, { stage: 'shell', level: top, part: 'ceiljoist', disposable: true });
        root.add(m); n++;
      }
    });
    return n;
  }
  function buildSupports(ctx) {
    const { p, root } = ctx, S = N.Core && N.Core.Structure;
    if (S) S.lastJoists3d = buildTimberCeil(ctx);
    if (!S || !(p.supports || []).length) { if (S) S.last3d = { beams: 0, cols: 0 }; return; }
    const lv = new Set(p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length));
    const steel = plain('#5d636b', { metalness: 0.6, roughness: 0.45 }), wood = plain('#c99a62', { roughness: 0.7 });
    const top = (li) => zOf(p, li) + LVL(p, li).height; // cm – lubų (perdangos apačios) aukštis
    const add = (geo, mat, x, y, z, rotY, ud) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.y = rotY || 0;
      m.castShadow = true; m.receiveShadow = true;
      Object.assign(m.userData, ud, { disposable: true });
      root.add(m); if (!ctx.pick.has(ud.pick.id)) ctx.pick.set(ud.pick.id, m);
      return m;
    };
    let nb = 0, nc = 0;
    S.allBeams(p).forEach((b) => {
      if (!lv.has(b.level)) return;
      const R = S.beamRow(b), L = G.dist(b.a, b.b);
      if (L < 1) return;
      const u = [(b.b[0] - b.a[0]) / L, (b.b[1] - b.a[1]) / L], h = M((R.hMm || 200) / 10), w = M((R.bMm || 200) / 10);
      const y1 = M(top(b.level)) - 0.004;
      add(new T.BoxGeometry(M(L), h, w), R.mat === 'glulam' ? wood : steel, M((b.a[0] + b.b[0]) / 2), y1 - h / 2, M((b.a[1] + b.b[1]) / 2), Math.atan2(-u[1], u[0]),
        { stage: 'shell', level: b.level, part: 'beam', pick: { kind: 'support', id: b.id } });
      nb++;
    });
    S.allCols(p).forEach((c) => {
      if (!lv.has(c.level)) return;
      const R = S.colRow(c), w = M((R.bMm || 100) / 10);
      const bm = S.allBeams(p).find((b) => b.id === c.beam);
      const zt = top(c.level) - (bm && bm.level === c.level ? (S.beamRow(bm).hMm || 200) / 10 : 0), z0 = zOf(p, c.level), h = M(zt - z0);
      add(new T.BoxGeometry(w, h, w), steel, M(c.x), M(z0) + h / 2, M(c.y), 0, { stage: 'shell', level: c.level, part: 'column', pick: { kind: 'support', id: c.id } });
      nc++;
    });
    // padiniai pamatai po apatinėmis kolonomis (matosi pakėlus žemę / rūsyje)
    const conc = matOf('raw-concrete');
    let np = 0;
    (S.pads ? S.pads(p) : []).forEach((q) => {
      const s = M(q.size), h = M(q.z1 - q.z0);
      add(new T.BoxGeometry(s, h, s), conc, M(q.x), M(q.z0) + h / 2, M(q.y), 0, { stage: 'found', level: q.level, part: 'pad', pick: { kind: 'support', id: q.col.id } }); // spustelėjus padą – pažymima kolona
      np++;
    });
    S.last3d = { beams: nb, cols: nc, pads: np };
  }

  /* ================= E3.4 (P): nuovažos 3D (app/js/nuovaza.js, p.ramps) =================
     Nuovažos plokštė (nuolydis pagal ašies ilgį), atraminės sienutės iki žemės + 10 cm, turėklai gilioje dalyje, latakas ir
     vartų sienelė apačioje. Žemė (reljefo tinklelis) nuovažos neiškerpa, todėl „angai“ žemėje – trafareto kaukė: kaukė žemės
     lygyje pažymi matomą angą (stencil = 1), antras tinklelis ten išvalo gylį, tada piešiama nuovaža (renderOrder 10 → 11 → 12). */
  let rampMaskMats = null;
  function rampMasks() {
    if (rampMaskMats) return rampMaskMats;
    const mark = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: true, stencilWrite: true, stencilRef: 1, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp, stencilFail: T.KeepStencilOp, stencilZFail: T.KeepStencilOp, side: T.DoubleSide });
    const clear = new T.ShaderMaterial({
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; }',
      colorWrite: false, depthWrite: true, depthTest: true, depthFunc: T.AlwaysDepth, side: T.DoubleSide,
      stencilWrite: true, stencilRef: 1, stencilFunc: T.EqualStencilFunc, stencilZPass: T.KeepStencilOp, stencilFail: T.KeepStencilOp, stencilZFail: T.KeepStencilOp,
    });
    clear.extensions = { fragDepth: true };
    rampMaskMats = { mark, clear };
    return rampMaskMats;
  }
  function buildRamps(ctx) {
    const { p, root } = ctx, R = N.Nuovaza;
    if (!R || !Array.isArray(p.ramps) || !p.ramps.length) return 0;
    let n = 0;
    for (const r of p.ramps) {
      const pr = R.profile(p, r), pts = pr.pts;
      if (pts.length < 2 || !(pr.L > 0)) continue;
      const zs = R.zAlong(pr), h = (r.width || 300) / 2, WT = R.WALL;
      const gz = pts.map((v, i) => Math.max(zs[i], R.groundZ(p, v[0], v[1])));
      const top = gz.map((z) => z + 10);
      const L1 = R.offset(pts, h), R1 = R.offset(pts, -h), L2 = R.offset(pts, h + WT), R2 = R.offset(pts, -h - WT);
      const V = (q, zcm) => new T.Vector3(M(q[0]), M(zcm), M(q[1]));
      const meta = { stage: 'found', level: r.fromLevel, part: 'ramp' };
      const b = new Batch();
      if (r.inside) { // vidinė nuovaža: nuožulni plokštė su šonais iki apatinių grindų (be sienučių, kaukės ir vartų)
        const sl = matOf('raw-slab'), cc = matOf('raw-concrete');
        for (let i = 0; i < pts.length - 1; i++) {
          const j = i + 1, nL = new T.Vector3(L1[i][0] - R1[i][0], 0, L1[i][1] - R1[i][1]).normalize();
          b.poly(meta, sl, [V(L1[i], zs[i]), V(R1[i], zs[i]), V(R1[j], zs[j]), V(L1[j], zs[j])], UP);
          b.poly(meta, cc, [V(L1[i], pr.zBot), V(L1[j], pr.zBot), V(L1[j], zs[j]), V(L1[i], zs[i])], nL);
          b.poly(meta, cc, [V(R1[i], pr.zBot), V(R1[j], pr.zBot), V(R1[j], zs[j]), V(R1[i], zs[i])], nL.clone().negate());
        }
        const e = pts.length - 1, tE = new T.Vector3(pts[e][0] - pts[e - 1][0], 0, pts[e][1] - pts[e - 1][1]).normalize();
        b.poly(meta, cc, [V(L1[e], pr.zBot), V(R1[e], pr.zBot), V(R1[e], zs[e]), V(L1[e], zs[e])], tE);
        const grp = new T.Group();
        b.build(grp);
        grp.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        Object.assign(grp.userData, meta, { pick: { kind: 'ramp', id: r.id, level: r.toLevel }, ramp: r.id });
        root.add(grp); ctx.pick.set(r.id, grp);
        n++;
        continue;
      }
      const conc = matOf('raw-concrete'), slab = matOf('raw-slab'), metal = plain('#3d4146', { roughness: 0.4, metalness: 0.6 });
      const H3 = (a, c) => { const d = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(d[0], d[1]) || 1; return new T.Vector3(d[0] / L, 0, d[1] / L); };
      for (let i = 0; i < pts.length - 1; i++) {
        const j = i + 1;
        b.poly(meta, slab, [V(L1[i], zs[i]), V(R1[i], zs[i]), V(R1[j], zs[j]), V(L1[j], zs[j])], UP);
        b.poly(meta, conc, [V(L1[i], zs[i]), V(L1[j], zs[j]), V(L1[j], top[j]), V(L1[i], top[i])], H3(L1[i], R1[i]));
        b.poly(meta, conc, [V(R1[i], zs[i]), V(R1[j], zs[j]), V(R1[j], top[j]), V(R1[i], top[i])], H3(R1[i], L1[i]));
        b.poly(meta, conc, [V(L1[i], top[i]), V(L2[i], top[i]), V(L2[j], top[j]), V(L1[j], top[j])], UP);
        b.poly(meta, conc, [V(R1[i], top[i]), V(R2[i], top[i]), V(R2[j], top[j]), V(R1[j], top[j])], UP);
        b.poly(meta, conc, [V(L2[i], gz[i]), V(L2[j], gz[j]), V(L2[j], top[j]), V(L2[i], top[i])], H3(L1[i], L2[i]));
        b.poly(meta, conc, [V(R2[i], gz[i]), V(R2[j], gz[j]), V(R2[j], top[j]), V(R2[i], top[i])], H3(R1[i], R2[i]));
        // turėklai, kur nuovaža gilesnė nei 0,5 m
        if (gz[i] - zs[i] > 50 || gz[j] - zs[j] > 50) for (const [A0, B0] of [[L1, L2], [R1, R2]]) {
          const a = [(A0[i][0] + B0[i][0]) / 2, (A0[i][1] + B0[i][1]) / 2], c = [(A0[j][0] + B0[j][0]) / 2, (A0[j][1] + B0[j][1]) / 2];
          const Ls = G.dist(a, c); if (Ls < 5) continue;
          const u = [(c[0] - a[0]) / Ls, (c[1] - a[1]) / Ls], nn = [-u[1], u[0]], y0 = M(Math.max(top[i], top[j]));
          b.obox(meta, a, u, nn, 0, Ls, -2, 2, y0 + 0.96, y0 + 1.0, { pn: metal, nn: metal, top: metal, bot: metal, end0: metal, end1: metal });
          for (let s = 0; s <= Ls; s += Math.max(80, Ls / Math.ceil(Ls / 150))) b.obox(meta, a, u, nn, s - 1.5, s + 1.5, -1.5, 1.5, y0, y0 + 0.97, { pn: metal, nn: metal, end0: metal, end1: metal });
        }
      }
      // apačia: vartų sienelė (2 cm nuo sienos) ir latakas
      const t0 = H3(pts[0], pts[1]), tt = [t0.x, t0.z], nrm = [-tt[1], tt[0]], B0 = pts[0];
      const z0 = zs[0], gTop = top[0];
      b.obox(meta, B0, nrm, tt, -h, h, 0, 2, M(z0), M(gTop), { pn: conc });
      const door = (N.levelGeom(p, r.fromLevel).openings || []).find((x) => x.o.kind === 'door' && G.dist([x.o.x, x.o.y], B0) < Math.max(150, h + 40));
      if (door) {
        const dw = Math.min(door.o.w, 2 * h - 10), dh = Math.min(door.o.h || 210, gTop - z0 - 5), gm = plain('#4a4e54', { roughness: 0.5, metalness: 0.3 }), gl = plain('#2a2c30');
        b.obox(meta, B0, nrm, tt, -dw / 2, dw / 2, 2, 3, M(z0), M(z0 + dh), { pn: gm });
        for (let k = 1; k < 5; k++) b.obox(meta, B0, nrm, tt, -dw / 2, dw / 2, 3, 3.4, M(z0 + (dh * k) / 5) - 0.006, M(z0 + (dh * k) / 5) + 0.006, { pn: gl, top: gl });
      }
      const dz = (pr.drop * 40) / pr.L;
      b.obox(meta, B0, nrm, tt, -h, h, 25, 40, M(z0 + dz * 0.6), M(z0 + dz * 0.6) + 0.006, { top: plain('#2b2d30', { roughness: 0.35, metalness: 0.7 }) });
      const grp = new T.Group();
      b.build(grp);
      // anga žemėje: kaukė (stencil), gylio išvalymas
      const outline = L2.concat(R2.slice().reverse()), yM = M(Math.max(...gz)) + 0.03;
      const mk = rampMasks();
      const m1 = new T.Mesh(flatGeo(outline, yM), mk.mark), m2 = new T.Mesh(flatGeo(outline, yM), mk.clear);
      m1.renderOrder = 10; m2.renderOrder = 11;
      [m1, m2].forEach((m) => { m.castShadow = false; m.receiveShadow = false; m.userData.disposable = true; m.userData.rampMask = true; grp.add(m); });
      grp.traverse((m) => { if (m.isMesh && !m.userData.rampMask) { m.renderOrder = 12; m.castShadow = true; m.receiveShadow = true; } });
      Object.assign(grp.userData, meta, { pick: { kind: 'ramp', id: r.id, level: r.toLevel }, ramp: r.id });
      root.add(grp); ctx.pick.set(r.id, grp);
      n++;
    }
    return n;
  }
  /* ================= E3.3 (P): slapto kambario maskuotės 3D (app/js/ui-slaptas.js, N.DOOR_TYPES[k].secret) =================
     Durys su dt.secret: 'bookcase' – lentyna su knygomis viešojoje pusėje; 'mirror' – veidrodinis paviršius sienoje;
     'wall' (ir 'hatch' sienoje) – plokštė su tokia pat apdaila kaip kambario siena ir plonu šešėliniu tarpu.
     Viešoji pusė – ne slapto kambario pusė (D.rp / D.rn – kambariai +z / −z pusėje, b-build.js buildOpenings).
     Grindų liukas (r.hatch): dangtis aukšto virš kambario grindyse (ta pati grindų danga), lubose – liuko rėmas, kambaryje – kopėčios. */
  function buildSecretDoor(grp, o, D, p, dt) {
    const kind = dt.secret;
    if (!kind) return false;
    const w = D.w, h = D.h, t = D.t;
    const ss = D.rp && D.rp.secret ? 1 : D.rn && D.rn.secret ? -1 : 1, ps = -ss; // slapta / viešoji pusė (+z = plano n)
    const pub = ps > 0 ? D.rp : D.rn, sec = ps > 0 ? D.rn : D.rp;
    const pubM = pub ? matOf(wallMatId(pub)) : matOf('paint-white'), secM = sec ? matOf(wallMatId(sec)) : plain('#e8e6e0');
    const zb = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const box = (m, x0, y0, x1, y1, za, zc) => { const [z0, z1] = zb(za, zc); return bxLocal(grp, m, x0, y0, z0, x1, y1, z1); };
    const gap = plain('#2f2f30', { roughness: 0.8 });
    if (kind === 'bookcase') {
      const wood = MATS.wood('#7a5636'), back = plain('#6b4a2e', { roughness: 0.8 });
      const f0 = ps * (t / 2), dep = 0.3, f1 = ps * (t / 2 + dep), bt = 0.025;
      box(back, -w / 2, 0, w / 2, h, -ps * t / 2, f0 + ps * 0.01); // nugara užpildo angą
      box(wood, -w / 2, 0, -w / 2 + bt, h, f0, f1); box(wood, w / 2 - bt, 0, w / 2, h, f0, f1);
      box(wood, -w / 2, h - bt, w / 2, h, f0, f1); box(wood, -w / 2, 0, w / 2, 0.08, f0, f1);
      const nS = Math.max(3, Math.round((h - 0.1) / 0.36)), y0 = 0.08, step = (h - bt - y0) / nS;
      const rnd = (() => { let s = hashStr(String(o.id)) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917)) >>> 0) / 4294967296; })();
      const COLS = ['#8c2f2f', '#2f4f7a', '#3f6b45', '#c9a35a', '#5b3b6b', '#d8d2c4', '#1f2a33'].map((c) => plain(c, { roughness: 0.7 }));
      for (let k = 0; k < nS; k++) {
        const yb = y0 + k * step;
        if (k > 0) box(wood, -w / 2 + bt, yb - 0.011, w / 2 - bt, yb + 0.011, f0, f1);
        const H = step - 0.03;
        for (let x = -w / 2 + bt + 0.01; x < w / 2 - bt - 0.03;) {
          const bw = 0.018 + rnd() * 0.03, bh = Math.min(0.33, H) * (0.62 + rnd() * 0.33), bd = 0.15 + rnd() * 0.08;
          if (rnd() < 0.06) { x += bw * 2; continue; } // tarpas
          if (x + bw > w / 2 - bt - 0.005) break;
          box(COLS[Math.floor(rnd() * COLS.length)], x, yb + 0.011, x + bw, yb + 0.011 + bh, f0 + ps * 0.012, f0 + ps * (0.012 + bd));
          x += bw + 0.002;
        }
      }
      return true;
    }
    // plokštė angoje: viešoji pusė – kaip viešojo kambario siena, slaptoji – kaip slaptojo
    box(pubM, -w / 2, 0, w / 2, h, 0, ps * (t / 2));
    box(secM, -w / 2, 0, w / 2, h, 0, -ps * (t / 2));
    const fz = ps * (t / 2), gz = ps * (t / 2 + 0.0015);
    if (kind === 'mirror') {
      const mir = plain('#dfe6ea', { roughness: 0.03, metalness: 1 }), fr = plain('#26282b', { roughness: 0.4, metalness: 0.4 });
      const x0 = -w / 2 + 0.06, x1 = w / 2 - 0.06, yA = 0.22, yB = h - 0.1;
      box(mir, x0, yA, x1, yB, fz, fz + ps * 0.006);
      box(fr, x0 - 0.015, yA - 0.015, x0, yB + 0.015, fz, fz + ps * 0.009); box(fr, x1, yA - 0.015, x1 + 0.015, yB + 0.015, fz, fz + ps * 0.009);
      box(fr, x0, yA - 0.015, x1, yA, fz, fz + ps * 0.009); box(fr, x0, yB, x1, yB + 0.015, fz, fz + ps * 0.009);
    }
    // šešėlinis tarpas aplink plokštę (vos matomas)
    box(gap, -w / 2, 0, -w / 2 + 0.004, h, fz, gz); box(gap, w / 2 - 0.004, 0, w / 2, h, fz, gz); box(gap, -w / 2, h - 0.004, w / 2, h, fz, gz);
    return true;
  }
  function buildSecretHatches(ctx) {
    const { p, root } = ctx;
    let n = 0;
    for (const r of p.rooms) {
      if (!r.secret || !r.hatch || !r.pts || r.pts.length < 3) continue;
      const li = r.level, H = r.hatch, hw = M(H.w || 80), hd = M(H.d || 80), cx = M(H.x), cz = M(H.y);
      const zTop = zOf(p, li) + LVL(p, li).height, above = N.getLevel(p, li + 1);
      const fA = above ? zOf(p, li + 1) : zTop + (LVL(p, li).slab || 30);
      const rA = above ? roomAt(N.levelGeom(p, li + 1).rooms, [H.x, H.y]) : null;
      const lidM = rA ? matOf(floorMatId(rA)) : matOf('raw-slab'), dark = plain('#2a2a2a', { roughness: 0.8 }), metal = plain('#b9bdc2', { roughness: 0.35, metalness: 0.7 });
      const add = (g, m, x0, y0, z0, x1, y1, z1) => { const b = new T.Mesh(new T.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = true; b.receiveShadow = true; b.userData.disposable = true; g.add(b); return b; };
      // dangtis aukšto virš kambario grindyse
      const lid = new T.Group(), y = M(fA);
      add(lid, lidM, cx - hw / 2, y + 0.001, cz - hd / 2, cx + hw / 2, y + 0.012, cz + hd / 2);
      add(lid, dark, cx - hw / 2 - 0.005, y + 0.001, cz - hd / 2 - 0.005, cx + hw / 2 + 0.005, y + 0.0125, cz - hd / 2);
      add(lid, dark, cx - hw / 2 - 0.005, y + 0.001, cz + hd / 2, cx + hw / 2 + 0.005, y + 0.0125, cz + hd / 2 + 0.005);
      add(lid, dark, cx - hw / 2 - 0.005, y + 0.001, cz - hd / 2, cx - hw / 2, y + 0.0125, cz + hd / 2);
      add(lid, dark, cx + hw / 2, y + 0.001, cz - hd / 2, cx + hw / 2 + 0.005, y + 0.0125, cz + hd / 2);
      add(lid, metal, cx - 0.05, y + 0.012, cz + hd / 2 - 0.07, cx + 0.05, y + 0.016, cz + hd / 2 - 0.05);
      Object.assign(lid.userData, { stage: 'interior', level: above ? li + 1 : li, part: 'hatch', pick: { kind: 'room', id: r.id } });
      root.add(lid);
      // lubose – liuko apačia ir rėmas
      const ceil = new T.Group(), yc = M(zTop);
      add(ceil, plain('#d9d3c4', { roughness: 0.7 }), cx - hw / 2, yc - 0.012, cz - hd / 2, cx + hw / 2, yc - 0.002, cz + hd / 2);
      add(ceil, dark, cx - hw / 2 - 0.02, yc - 0.014, cz - hd / 2 - 0.02, cx + hw / 2 + 0.02, yc - 0.0125, cz + hd / 2 + 0.02);
      Object.assign(ceil.userData, { stage: 'interior', level: li, part: 'ceil', pick: { kind: 'room', id: r.id } });
      root.add(ceil);
      // kopėčios: nuo grindų (0,45 m nuo liuko) iki liuko krašto
      const lad = new T.Group(), y0 = M(zOf(p, li)), zA = cz + hd / 2 + 0.45, zB = cz + hd / 2 - 0.05;
      const len = Math.hypot(yc - y0, zA - zB), ang = Math.atan2(zB - zA, yc - y0);
      for (const sx of [-0.21, 0.21]) {
        const m = new T.Mesh(new T.BoxGeometry(0.035, len, 0.06), metal);
        m.position.set(cx + sx, (y0 + yc) / 2, (zA + zB) / 2); m.rotation.x = ang; m.castShadow = true; m.userData.disposable = true; lad.add(m);
      }
      const nR = Math.floor((yc - y0) / 0.28);
      for (let k = 1; k <= nR; k++) {
        const f = (k * 0.28) / (yc - y0); if (f >= 0.98) break;
        const m = new T.Mesh(new T.BoxGeometry(0.42, 0.025, 0.04), metal);
        m.position.set(cx, y0 + (yc - y0) * f, zA + (zB - zA) * f); m.castShadow = true; m.userData.disposable = true; lad.add(m);
      }
      Object.assign(lad.userData, { stage: 'interior', level: li, part: 'ladder', pick: { kind: 'room', id: r.id } });
      root.add(lad);
      n++;
    }
    return n;
  }
  /* ================= E13b (P): tuštuma (antresolė) ir neįrengta pastogė 3D (app/js/p-erdves.js) =================
     Tuštuma: grindų ir perdangos nėra – lieka tik jos lubos (aukšto lubos ar nuožulnios pastogėje); apatinio aukšto patalpa po ja –
     be lubų toje vietoje (voidCeilOf: visa po tuštuma – lubų nėra, tuštuma patalpos viduje – anga lubose, dalinis persidengimas – iškilios
     tuštumos sankirta). Turėklas (stiklas + porankis, 1 m) – tuštumos kraštuose prie atvirų tos pačios aukšto patalpų (N.levelGeom rails). */
  function voidInset(pts, d) {
    const c = G.centroid(pts);
    return pts.map((v) => { const dx = c[0] - v[0], dy = c[1] - v[1], L = Math.hypot(dx, dy) || 1; return [v[0] + (dx / L) * d, v[1] + (dy / L) * d]; });
  }
  function voidConvex(q) {
    const s0 = G.area(q) > 0 ? 1 : -1;
    return q.every((v, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; return ((v[0] - a[0]) * (c[1] - v[1]) - (v[1] - a[1]) * (c[0] - v[0])) * s0 >= -1e-6; });
  }
  function voidClip(subj, clip) { // Sutherland–Hodgman: subj ∩ iškilus clip
    const s0 = G.area(clip) > 0 ? 1 : -1;
    let out = subj;
    for (let i = 0; i < clip.length && out.length; i++) {
      const A = clip[i], B = clip[(i + 1) % clip.length], inp = out;
      const side = (q) => s0 * ((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0]));
      out = [];
      for (let k = 0; k < inp.length; k++) {
        const P = inp[k], Q = inp[(k + 1) % inp.length], sp = side(P), sq = side(Q);
        if (sp >= 0) out.push(P);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
      }
    }
    return out;
  }
  /** Patalpos r lubos po aukšto r.level + 1 tuštumomis: { skip – lubų visai nėra, holes – angos lubose }. */
  function voidCeilOf(p, r) {
    const res = { skip: false, holes: [] };
    if (!N.isVoid) return res;
    const vs = p.rooms.filter((q) => q.level === r.level + 1 && N.isVoid(q) && q.pts.length >= 3);
    if (!vs.length) return res;
    const ri = voidInset(r.pts, 3);
    for (const v of vs) {
      if (ri.every((q) => G.inPoly(q, v.pts))) { res.skip = true; return res; }
      const vi = voidInset(v.pts, 3);
      if (vi.every((q) => G.inPoly(q, r.pts))) { res.holes.push(v.pts); continue; }
      if (!ri.some((q) => G.inPoly(q, v.pts)) && !vi.some((q) => G.inPoly(q, r.pts))) continue;
      const c = voidConvex(v.pts) ? voidClip(r.pts, v.pts) : voidConvex(r.pts) ? voidClip(v.pts, r.pts) : [];
      if (c.length >= 3 && G.absArea(c) > 100) {
        if (G.absArea(c) >= G.absArea(r.pts) * 0.98) { res.skip = true; return res; }
        res.holes.push(voidInset(c, 0.5));
      }
    }
    return res;
  }
  /** Tuštumos lubos (pati tuštuma grindų neturi): aukšto lubos arba nuožulnios pastogėje; spustelėjus – parenkama tuštuma. */
  function buildVoidCeil(ctx, li, r, L, z0, pick) {
    const { root } = ctx;
    const cm = matOf(r.ceil || 'ceil-gk-white', { side: T.BackSide });
    const ce = new T.Mesh(flatGeo(r.pts, M(z0 + L.height) - 0.003, []), cm);
    (ctx.ceils || (ctx.ceils = [])).push({ mesh: ce, room: r, level: li, y: M(z0 + L.height) - 0.003, holes: [] });
    atticCeil(ctx, li, r, ce);
    ce.receiveShadow = true;
    Object.assign(ce.userData, { stage: 'interior', level: li, part: 'ceil', pick, disposable: true });
    root.add(ce); ctx.pick.set(r.id, ce);
  }
  /** Antresolės turėklai: grūdinto stiklo plokštė ir porankis, aukštis 1 m nuo grindų (STR – ≥ 0,9 m). */
  function buildVoidRails(ctx) {
    const { p, root } = ctx;
    if (!N.voidRails) return;
    const glass = plain('#cfe3ee', { roughness: 0.1, metalness: 0, transparent: true, opacity: 0.35 }), steel = MATS.metal('#9aa0a6');
    p.levels.forEach((l) => {
      const rs = N.voidRails(p, l.idx);
      if (!rs.length) return;
      const y0 = M(N.levelZ(p, l.idx));
      rs.forEach((q) => {
        const L = G.dist(q.a, q.b);
        if (L < 5) return;
        const u = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L], rot = Math.atan2(-u[1], u[0]);
        const cx = M((q.a[0] + q.b[0]) / 2), cz = M((q.a[1] + q.b[1]) / 2);
        const add = (geo, mat, y) => {
          const m = new T.Mesh(geo, mat);
          m.position.set(cx, y, cz); m.rotation.y = rot;
          m.castShadow = !mat.transparent; m.receiveShadow = true;
          Object.assign(m.userData, { stage: 'interior', level: l.idx, part: 'rail', disposable: true });
          root.add(m);
        };
        add(new T.BoxGeometry(M(L), 0.9, 0.012), glass, y0 + 0.05 + 0.45);
        add(new T.BoxGeometry(M(L), 0.05, 0.05), steel, y0 + 0.975);
      });
    });
  }

  /* ================= Stogo langai ================= */
  // Aktyvus tik statant pagrindinį stogą: roofSlab išpjauna angas ir užregistruoja langų statybos darbus.
  let RWIN = null;
  function planeBasis(pts, n) {
    const O = pts[0].clone();
    const h = Math.hypot(n.x, n.z);
    let E, D, dH = null, tan = 0;
    if (h < 0.02) { E = new T.Vector3(1, 0, 0); D = new T.Vector3(0, 0, 1); }
    else { dH = new T.Vector3(n.x / h, 0, n.z / h); E = new T.Vector3(-dH.z, 0, dH.x); tan = h / n.y; D = new T.Vector3(dH.x, -tan, dH.z).normalize(); }
    const a = Math.atan(tan);
    return {
      O, E, D, dH, tan, n, sin: Math.sin(a), cos: Math.cos(a),
      uv: (Q) => { const d = Q.clone().sub(O); return [d.dot(E), d.dot(D)]; },
      at: (u, v) => O.clone().addScaledVector(E, u).addScaledVector(D, v),
      yAt: (X, Z) => O.y - ((X - O.x) * n.x + (Z - O.z) * n.z) / n.y,
    };
  }
  function polyCentroid2(poly) { let x = 0, y = 0; poly.forEach((q) => { x += q[0]; y += q[1]; }); return [x / poly.length, y / poly.length]; }
  function fitRect(B, poly2, uc, vc, W, H, m) {
    const cen = polyCentroid2(poly2);
    for (let it = 0; it < 80; it++) {
      const cs = [[uc - W / 2 - m, vc - H / 2 - m], [uc + W / 2 + m, vc - H / 2 - m], [uc + W / 2 + m, vc + H / 2 + m], [uc - W / 2 - m, vc + H / 2 + m]];
      if (cs.every((q) => G.inPoly(q, poly2))) {
        const hole = [[uc - W / 2, vc - H / 2], [uc + W / 2, vc - H / 2], [uc + W / 2, vc + H / 2], [uc - W / 2, vc + H / 2]];
        return { uc, vc, W, H, hole, foot: hole.map(([u, v]) => B.at(u, v)) };
      }
      const dx = cen[0] - uc, dy = cen[1] - vc, L = Math.hypot(dx, dy) || 1;
      uc += (dx / L) * 0.05; vc += (dy / L) * 0.05;
    }
    return null;
  }
  function fitDormer(B, poly2, uc, vc, win, def, pts) {
    const W = M(N.clamp(+win.w || def.w || 200, 100, 500));
    const box = def.style === 'box'; // „bakselis“: stačiakampė kukulė su plokščiu stogeliu
    const shed = def.style === 'shed';
    const tanP = B.tan, sinP = B.sin, cosP = B.cos;
    if (!B.dH || tanP < 0.27) return null; // per plokščias stogas frontonėliui
    const tan2 = Math.tan((12 * Math.PI) / 180);
    if (shed && tanP < tan2 + 0.12) return null;
    const ymax = Math.max(...pts.map((q) => q.y));
    const cen = polyCentroid2(poly2);
    const steep = tanP > 2; // mansardos apatinis šlaitas: frontonėlis prasideda nuo pat karnizo ir siekia lūžį
    const minF = steep ? 0.04 : 0.3, topM = steep ? 0.02 : 0.3;
    for (let it = 0; it < 120; it++) {
      const yf0 = B.at(uc, vc).y;
      if (yf0 < RWIN.yb + minF) { vc -= (RWIN.yb + minF - yf0) / sinP + 0.01; continue; }
      let hf = box ? 1.6 : 1.45, rise = shed || box ? 0 : W / 2;
      const room = ymax - topM - yf0;
      if (shed) { const need = hf * tanP / (tanP - tan2); if (need > room) hf = room * (tanP - tan2) / tanP; }
      else if (box) { if (hf > room) hf = room; }
      else if (hf + rise > room) { hf = Math.max(1.0, room - rise); if (hf + rise > room) rise = Math.max(W * 0.22, room - hf); }
      const ok = hf >= 0.95 && (shed || box || hf + rise <= room + 1e-3);
      if (!ok) { vc += 0.08; if (B.at(uc, vc).y < RWIN.yb + minF) return null; continue; }
      const sBack = shed ? hf / (tanP - tan2) : hf / tanP;
      const sR = shed || box ? sBack : (hf + rise) / tanP;
      const vBack = vc - sBack / cosP, vR = vc - sR / cosP;
      const m = 0.14;
      const mb = steep ? -0.005 : 0.05; // status šlaitas: stogelis gali siekti pat lūžį
      const test = [[uc - W / 2 - m, vBack - mb], [uc + W / 2 + m, vBack - mb], [uc + W / 2 + m, vc + 0.05], [uc - W / 2 - m, vc + 0.05], [uc, vR - mb]];
      if (test.every((q) => G.inPoly(q, poly2))) {
        const hole = [[uc - W / 2, vBack], [uc + W / 2, vBack], [uc + W / 2, vc], [uc - W / 2, vc]];
        const foot = shed || box ? hole.map(([u, v]) => B.at(u, v)) : [[uc - W / 2, vc], [uc + W / 2, vc], [uc + W / 2, vBack], [uc, vR], [uc - W / 2, vBack]].map(([u, v]) => B.at(u, v));
        return { uc, vc, W, hf, rise, shed, box, tan2, sBack, sR, yf0, hole, foot };
      }
      const dx = cen[0] - uc, L = Math.abs(dx) || 1;
      uc += (dx / L) * Math.min(0.05, Math.abs(dx));
      if (Math.abs(dx) < 0.05) vc += 0.05;
    }
    return null;
  }
  /** Užregistruoja šiai plokštumai priklausančius stogo langus ir grąžina angų kontūrus (u, v). */
  function claimRoofWins(pts, n, thick, meta, topM, botM, edgeM) {
    const B = planeBasis(pts, n);
    const plan = pts.map((q) => [q.x * 100, q.z * 100]);
    const sloped = !!B.dH && B.tan > 0.05;
    RWIN.planes.push({ poly: plan, dir: B.dH ? [B.dH.x, B.dH.z] : null, z: pts.map((q) => q.y * 100) }); // z – stogo viršaus aukštis cm (šešėliams plane)
    const poly2 = pts.map(B.uv);
    const holes = [], boxes = [];
    for (const w of RWIN.list) {
      if (RWIN.done.has(w.id) || !G.inPoly([w.x, w.y], plan)) continue;
      const def = N.ROOF_WIN[w.preset] || {};
      const kind = def.kind || w.kind || 'skylight';
      RWIN.done.add(w.id);
      if ((kind === 'flat-dome') === sloped) { RWIN.skipped.push(w.id); continue; }
      const X = M(w.x), Z = M(w.y);
      const [uc, vc] = B.uv(new T.Vector3(X, B.yAt(X, Z), Z));
      const job = kind === 'dormer' ? fitDormer(B, poly2, uc, vc, w, def, pts) : fitRect(B, poly2, uc, vc, M(+w.w || def.w || 78), M(+w.h || def.h || 118), 0.09);
      if (!job) { RWIN.skipped.push(w.id); continue; }
      const bb = job.hole.reduce((b, q) => ({ u0: Math.min(b.u0, q[0]), u1: Math.max(b.u1, q[0]), v0: Math.min(b.v0, q[1]), v1: Math.max(b.v1, q[1]) }), { u0: 1e9, u1: -1e9, v0: 1e9, v1: -1e9 });
      if (boxes.some((o) => bb.u0 < o.u1 + 0.1 && bb.u1 > o.u0 - 0.1 && bb.v0 < o.v1 + 0.1 && bb.v1 > o.v0 - 0.1)) { RWIN.skipped.push(w.id); continue; }
      boxes.push(bb);
      Object.assign(job, { win: w, def, kind, B, thick, meta, topM, botM, edgeM });
      RWIN.jobs.push(job);
      holes.push(job.hole);
      RWIN.fits[w.id] = { foot: job.foot.map((Q) => [Q.x * 100, Q.z * 100]), dir: B.dH ? [B.dH.x, B.dH.z] : null, kind };
    }
    if (holes.length) RWIN.holedPlanes.set(pts, B);
    return holes;
  }
  function holedFaces(batch, meta, pts, n, thick, holes, topM, botM, B) {
    const ctr = pts.map((q) => { const [u, v] = B.uv(q); return new T.Vector2(u, v); });
    const hs = holes.map((h) => h.map(([u, v]) => new T.Vector2(u, v)));
    const faces = T.ShapeUtils.triangulateShape(ctr.slice(), hs.map((h) => h.slice()));
    const all = ctr.concat(...hs).map((v2) => B.at(v2.x, v2.y));
    const down = (Q) => new T.Vector3(Q.x, Q.y - thick, Q.z);
    const nn = n.clone().negate();
    for (const f of faces) {
      const t = f.map((i) => all[i]);
      batch.poly(meta, topM, t, n);
      batch.poly(meta, botM, t.map(down), nn);
    }
    // angų briaunos
    for (const h of holes) {
      const c = h.reduce((a, q) => [a[0] + q[0] / h.length, a[1] + q[1] / h.length], [0, 0]);
      const C = B.at(c[0], c[1]);
      for (let i = 0; i < h.length; i++) {
        const A = B.at(...h[i]), Bq = B.at(...h[(i + 1) % h.length]);
        const mid = A.clone().add(Bq).multiplyScalar(0.5);
        batch.poly(meta, botM, [A, Bq, down(Bq), down(A)], C.clone().sub(mid));
      }
    }
  }
  /** Dėžė stogo plokštumos koordinatėse: u (išilgai), v (žemyn šlaitu), h (statmenai plokštumai), m. */
  function pbox(batch, meta, B, u0, u1, v0, v1, h0, h1, mat) {
    const P = (u, v, h) => B.at(u, v).addScaledVector(B.n, h);
    const c = [P(u0, v0, h0), P(u1, v0, h0), P(u1, v1, h0), P(u0, v1, h0), P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)];
    const nE = B.E.clone(), nD = B.D.clone(), nN = B.n.clone();
    batch.poly(meta, mat, [c[4], c[5], c[6], c[7]], nN);
    batch.poly(meta, mat, [c[0], c[1], c[5], c[4]], nD.clone().negate());
    batch.poly(meta, mat, [c[3], c[2], c[6], c[7]], nD);
    batch.poly(meta, mat, [c[0], c[3], c[7], c[4]], nE.clone().negate());
    batch.poly(meta, mat, [c[1], c[2], c[6], c[5]], nE);
  }
  /** Šviesos šachta nuo stogo angos iki viršutinio aukšto lubų + anga lubose. */
  function lightWell(ctx, job, top) {
    const B = job.B;
    const foot = job.hole.map(([u, v]) => { const Q = B.at(u, v); return new T.Vector3(Q.x, Q.y - job.thick, Q.z); });
    const plan = foot.map((Q) => [Q.x * 100, Q.z * 100]);
    const cen = polyCentroid2(plan);
    const ce = (ctx.ceils || []).find((e) => e.level === top && G.inPoly(cen, e.room.pts));
    if (!ce) return;
    const yc = ce.y;
    const wm = plain('#f3f2ee', { roughness: 0.9 });
    const meta = { stage: 'interior', level: top, part: 'finish', shadow: false };
    const C = new T.Vector3(cen[0] / 100, yc, cen[1] / 100);
    for (let i = 0; i < 4; i++) {
      const A = foot[i], Bq = foot[(i + 1) % 4];
      const ya = ce.yAt ? ce.yAt(A.x, A.z) : yc, yq = ce.yAt ? ce.yAt(Bq.x, Bq.z) : yc; // pastogė: nuožulnios lubos
      if (Math.min(A.y - ya, Bq.y - yq) <= 0.01) continue;
      const a0 = new T.Vector3(A.x, ya, A.z), b0 = new T.Vector3(Bq.x, yq, Bq.z);
      const mid = a0.clone().add(b0).multiplyScalar(0.5);
      if (ce.yAt) {
        // status nuožulnus lubų ruožas (mansarda) beveik lygiagretus šachtos sienelei – sienelės nereikia (mirgėtų)
        const gx = (ce.yAt(mid.x + 0.05, mid.z) - ce.yAt(mid.x - 0.05, mid.z)) / 0.1, gz = (ce.yAt(mid.x, mid.z + 0.05) - ce.yAt(mid.x, mid.z - 0.05)) / 0.1;
        const dx = Bq.x - A.x, dz = Bq.z - A.z, dl = Math.hypot(dx, dz) || 1;
        if (Math.abs((dz * gx - dx * gz) / dl) / Math.hypot(gx, 1, gz) > 0.8) continue;
      }
      ctx.batch.poly(meta, wm, [a0, b0, Bq, A], C.clone().sub(mid).setY(0));
    }
    if (plan.every((q) => G.inPoly(q, ce.room.pts))) { ce.holes = (ce.holes || []).concat([plan]); ce.dirty = true; }
  }
  function buildSkylight(ctx, job, top) {
    const { B } = job;
    const [[u0, v0], , [u1, v1]] = job.hole;
    const b = ctx.batch;
    const meta = { stage: 'roof', level: top, part: 'roofwin' };
    const fr = plain('#3b3f45', { roughness: 0.45, metalness: 0.4 });
    const t = 0.07;
    if (job.kind === 'flat-dome') {
      const curb = plain('#c9ccd0', { roughness: 0.7 });
      pbox(b, meta, B, u0 - 0.1, u1 + 0.1, v0 - 0.1, v0, 0, 0.2, curb);
      pbox(b, meta, B, u0 - 0.1, u1 + 0.1, v1, v1 + 0.1, 0, 0.2, curb);
      pbox(b, meta, B, u0 - 0.1, u0, v0, v1, 0, 0.2, curb);
      pbox(b, meta, B, u1, u1 + 0.1, v0, v1, 0, 0.2, curb);
      const g = MATS.glass();
      const P = (u, v, h) => B.at(u, v).addScaledVector(B.n, h);
      const k = 0.28 * Math.min(u1 - u0, v1 - v0), hh = 0.2 + 0.32 * Math.min(1, (u1 - u0) / 1.2);
      const lo = [P(u0 - 0.04, v0 - 0.04, 0.2), P(u1 + 0.04, v0 - 0.04, 0.2), P(u1 + 0.04, v1 + 0.04, 0.2), P(u0 - 0.04, v1 + 0.04, 0.2)];
      const hi = [P(u0 + k, v0 + k, hh), P(u1 - k, v0 + k, hh), P(u1 - k, v1 - k, hh), P(u0 + k, v1 - k, hh)];
      const gm = { stage: 'roof', level: top, part: 'roofwin', shadow: false };
      const C = P((u0 + u1) / 2, (v0 + v1) / 2, 0.2);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; const mid = lo[i].clone().add(lo[j]).multiplyScalar(0.5); b.poly(gm, g, [lo[i], lo[j], hi[j], hi[i]], mid.sub(C).add(B.n.clone().multiplyScalar(0.3))); }
      b.poly(gm, g, hi, B.n);
    } else {
      pbox(b, meta, B, u0 - t, u1 + t, v0 - t, v0, 0, 0.12, fr);
      pbox(b, meta, B, u0 - t, u1 + t, v1, v1 + t, 0, 0.1, fr);
      pbox(b, meta, B, u0 - t, u0, v0, v1, 0, 0.11, fr);
      pbox(b, meta, B, u1, u1 + t, v0, v1, 0, 0.11, fr);
      const P = (u, v) => B.at(u, v).addScaledVector(B.n, 0.085);
      b.poly({ stage: 'roof', level: top, part: 'roofwin', shadow: false }, MATS.glass(), [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], B.n);
    }
    lightWell(ctx, job, top);
  }
  function buildDormer(ctx, job, top, facM) {
    const { B, W, hf, rise, shed, box, tan2, sBack, sR } = job;
    const tanP = B.tan;
    const F0 = B.at(job.uc, job.vc);
    const yf0 = F0.y, yf1 = yf0 + hf, yr = yf1 + rise;
    const E = B.E, dH = B.dH;
    const wpt = (e, s, y) => new T.Vector3(F0.x + E.x * e - dH.x * s, y, F0.z + E.z * e - dH.z * s);
    const b = ctx.batch;
    const meta = { stage: 'roof', level: top, part: 'roofwin' };
    const out = new T.Vector3(dH.x, 0, dH.z);
    const p = ctx.p;
    // priekinė siena su langu
    const ww = Math.min(W - 0.5, 1.5), wh = Math.min(1.15, hf - 0.45), wy0 = yf0 + 0.3, wy1 = wy0 + wh;
    const face = (e0, e1, y0, y1) => { if (e1 - e0 > 0.005 && y1 - y0 > 0.005) b.poly(meta, facM, [wpt(e0, 0, y0), wpt(e1, 0, y0), wpt(e1, 0, y1), wpt(e0, 0, y1)], out); };
    face(-W / 2, W / 2, yf0, wy0);
    face(-W / 2, W / 2, wy1, yf1);
    face(-W / 2, -ww / 2, wy0, wy1);
    face(ww / 2, W / 2, wy0, wy1);
    if (!shed && !box) b.poly(meta, facM, [wpt(-W / 2, 0, yf1), wpt(W / 2, 0, yf1), wpt(0, 0, yr)], out);
    // angokraščiai, rėmas, stiklas
    const rv = matOf('reveal');
    const inn = out.clone().negate();
    b.poly(meta, rv, [wpt(-ww / 2, 0, wy0), wpt(ww / 2, 0, wy0), wpt(ww / 2, 0.14, wy0), wpt(-ww / 2, 0.14, wy0)], new T.Vector3(0, 1, 0));
    b.poly(meta, rv, [wpt(-ww / 2, 0, wy1), wpt(ww / 2, 0, wy1), wpt(ww / 2, 0.14, wy1), wpt(-ww / 2, 0.14, wy1)], new T.Vector3(0, -1, 0));
    b.poly(meta, rv, [wpt(-ww / 2, 0, wy0), wpt(-ww / 2, 0.14, wy0), wpt(-ww / 2, 0.14, wy1), wpt(-ww / 2, 0, wy1)], E);
    b.poly(meta, rv, [wpt(ww / 2, 0, wy0), wpt(ww / 2, 0.14, wy0), wpt(ww / 2, 0.14, wy1), wpt(ww / 2, 0, wy1)], E.clone().negate());
    const frM = plain(p.exterior.frame || '#2f3338', { roughness: 0.45 });
    const ft = 0.06, fs = 0.05, fe = 0.11;
    const fbox = (e0, e1, y0, y1) => {
      const c = [wpt(e0, fs, y0), wpt(e1, fs, y0), wpt(e1, fs, y1), wpt(e0, fs, y1), wpt(e0, fe, y0), wpt(e1, fe, y0), wpt(e1, fe, y1), wpt(e0, fe, y1)];
      b.poly(meta, frM, [c[0], c[1], c[2], c[3]], out);
      b.poly(meta, frM, [c[4], c[5], c[6], c[7]], inn);
      b.poly(meta, frM, [c[0], c[1], c[5], c[4]], new T.Vector3(0, -1, 0));
      b.poly(meta, frM, [c[3], c[2], c[6], c[7]], new T.Vector3(0, 1, 0));
    };
    fbox(-ww / 2, ww / 2, wy0, wy0 + ft); fbox(-ww / 2, ww / 2, wy1 - ft, wy1);
    fbox(-ww / 2, -ww / 2 + ft, wy0, wy1); fbox(ww / 2 - ft, ww / 2, wy0, wy1);
    if (ww > 1.0) fbox(-ft / 2, ft / 2, wy0, wy1);
    b.poly({ stage: 'roof', level: top, part: 'roofwin', shadow: false }, MATS.glass(), [wpt(-ww / 2, 0.08, wy0), wpt(ww / 2, 0.08, wy0), wpt(ww / 2, 0.08, wy1), wpt(-ww / 2, 0.08, wy1)], out);
    // šoninės sienelės
    for (const sg of [-1, 1]) {
      const e = (sg * W) / 2;
      const tri = shed ? [wpt(e, 0, yf0), wpt(e, 0, yf1), wpt(e, sBack, yf0 + sBack * tanP)] : [wpt(e, 0, yf0), wpt(e, 0, yf1), wpt(e, sBack, yf1)];
      b.poly(meta, facM, tri, E.clone().multiplyScalar(sg));
      b.poly(meta, matOf('roof-under'), tri, E.clone().multiplyScalar(-sg));
    }
    // stogelis
    const coverM = job.topM, under = job.botM, fascia = job.edgeM;
    const ov = 0.1;
    if (box) {
      const yt = yf1 + 0.05, roofM = matOf('roof-bitumen');
      roofSlab(b, meta, [wpt(-W / 2 - ov, -0.2, yt), wpt(W / 2 + ov, -0.2, yt), wpt(W / 2 + ov, sBack, yt), wpt(-W / 2 - ov, sBack, yt)], 0.1, roofM, under, fascia);
    } else if (shed) {
      const ym = yf0 + sBack * tanP;
      roofSlab(b, meta, [wpt(-W / 2 - ov, -0.15, yf1 - 0.15 * tan2), wpt(W / 2 + ov, -0.15, yf1 - 0.15 * tan2), wpt(W / 2 + ov, sBack, ym), wpt(-W / 2 - ov, sBack, ym)], 0.08, coverM, under, fascia);
    } else {
      const k = rise / (W / 2);
      const ye = yf1 - ov * k;
      const sE = (hf - ov * k) / tanP;
      roofSlab(b, meta, [wpt(-W / 2 - ov, -0.15, ye), wpt(0, -0.15, yr), wpt(0, sR, yr), wpt(-W / 2 - ov, sE, ye)], 0.08, coverM, under, fascia);
      roofSlab(b, meta, [wpt(W / 2 + ov, -0.15, ye), wpt(0, -0.15, yr), wpt(0, sR, yr), wpt(W / 2 + ov, sE, ye)], 0.08, coverM, under, fascia);
    }
    // vidus: priekinės sienos vidinė pusė ir šviesos šachta iki kambario lubų
    const wi = plain('#f3f2ee', { roughness: 0.9 });
    const im = { stage: 'interior', level: top, part: 'finish', shadow: false };
    const d = 0.14;
    const iface = (e0, e1, y0, y1) => { if (e1 - e0 > 0.005 && y1 - y0 > 0.005) b.poly(im, wi, [wpt(e1, d, y0), wpt(e0, d, y0), wpt(e0, d, y1), wpt(e1, d, y1)], inn); };
    const yIn = yf0 - job.thick;
    iface(-W / 2, W / 2, yIn, wy0);
    iface(-W / 2, W / 2, wy1, yf1);
    iface(-W / 2, -ww / 2, wy0, wy1);
    iface(ww / 2, W / 2, wy0, wy1);
    if (!shed && !box) b.poly(im, wi, [wpt(W / 2, d, yf1), wpt(-W / 2, d, yf1), wpt(0, d, yr - 0.08)], inn);
    lightWell(ctx, job, top);
  }

  /* ================= Stogas ================= */
  /* ---------- Sluoksniai ant paviršių (G4): polygonOffset, kad apdaila / juostos / frontonai nemirgėtų (z-fighting) iš jokio atstumo ---------- */
  /** Stačiakampio daugiakampio (cm) kraštai 0,3 cm į vidų – plokštės šonai nesutampa su sienos plokštuma (G4). */
  function shrinkRect(pts, d) {
    d = d == null ? 0.3 : d;
    let cx = 0, cy = 0; pts.forEach((q) => { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
    return pts.map((q) => [q[0] - Math.sign(q[0] - cx) * d, q[1] - Math.sign(q[1] - cy) * d].concat(q.slice(2)));
  }
  /* ---------- Fasado akmens apdaila (G1): fac-stone / fac-stone-light be rašto neturėjo PBR – netaisyklingi akmenų ruožai su siūlėmis ----------
     a-pbr.js generatorių lentelė (PBR_GEN) papildoma čia: 'stoneCladding' – eilės skirtingo aukščio, kiekvienoje 3–6 akmenys, užapvalinti
     kraštai, duobėtas paviršius, kiekvienas akmuo kitokio atspalvio; tekstūra 512 px, ~1,6 m. */
  if (typeof PBR_GEN !== 'undefined' && !PBR_GEN.stoneCladding) {
    PBR_GEN.stoneCladding = function (spec) {
      const seed = spec.seed, R = 9, hs0 = [], rows = [];
      let acc = 0;
      for (let i = 0; i < R; i++) { const h = 0.5 + 1.0 * ph2(i, 1, seed); hs0.push(h); acc += h; }
      let y0 = 0;
      for (let i = 0; i < R; i++) {
        const h = hs0[i] / acc, n = 3 + Math.floor(ph2(i, 2, seed) * 4), cuts = [], w = [];
        let ws = 0; for (let k = 0; k < n; k++) { const q = 0.6 + 0.8 * ph2(i * 17 + k, 3, seed); w.push(q); ws += q; }
        const off = ph2(i, 4, seed); let c = off; for (let k = 0; k < n; k++) { cuts.push(c); c += w[k] / ws; }
        rows.push({ y0, h, cuts, w: w.map((q) => q / ws), n });
        y0 += h;
      }
      return (u0, v0, o, S) => {
        // siūlės banguojančios: koordinatės šiek tiek iškreipiamos žemo dažnio triukšmu (besiūlis – dažnis sveikas)
        const u = u0 + (pf(u0, v0, 5, 5, 2, seed + 21) - 0.5) * 0.018, v = ((v0 + (pf(u0, v0, 4, 4, 2, seed + 23) - 0.5) * 0.014) % 1 + 1) % 1;
        let ri = 0; while (ri < R - 1 && v >= rows[ri].y0 + rows[ri].h) ri++;
        const row = rows[ri], lv = (v - row.y0) / row.h;
        let uu = u - row.cuts[0]; uu -= Math.floor(uu);
        let k = 0, acc2 = 0; while (k < row.n - 1 && uu >= acc2 + row.w[k]) { acc2 += row.w[k]; k++; }
        const lu = (uu - acc2) / row.w[k];
        const dpx = Math.min(lu * row.w[k] * S, (1 - lu) * row.w[k] * S, lv * row.h * S, (1 - lv) * row.h * S);
        const body = sstep(1.5, 3.5, dpx), sid = ph2(ri * 31 + k, 5, seed), sid2 = ph2(ri * 13 + k, 6, seed);
        const pit = pf(u0, v0, 40, 40, 3, seed + 7), cl = pf(u0, v0, 6, 6, 2, seed + 9);
        o.m = (1 + (sid - 0.5) * 0.3 + (cl - 0.5) * 0.12) * (0.55 + 0.45 * body) * (0.9 + 0.1 * sstep(1.5, 12, dpx));
        o.hs = (sid2 - 0.5) * 1.1;
        o.h = body * (0.55 + 0.45 * sstep(1.5, 9, dpx)) + body * ((pit - 0.5) * 0.7 + (sid - 0.5) * 0.25);
        o.k = 1 - body;
        o.r = (1 - body) * 0.06 + (pit - 0.5) * 0.12;
      };
    };
    const specBase = pbrSpec;
    pbrSpec = function (mat) {
      const sp = specBase(mat);
      if (!sp && mat && mat.tex === 'stone' && /^fac-/.test(mat.id || '')) return { gen: 'stoneCladding', world: 1.6, S: 512, depth: 9, rough: 0.88 };
      return sp;
    };
  }
  /** LOD žyma (G5, isore-lod.js): smulkios detalės (dangos eilės, siūlės, juostos, apvadai) paslepiamos toli. Meta kopija kešuojama. */
  const LOD_META = new WeakMap();
  function lodMeta(meta, k, zone) {
    let m = LOD_META.get(meta);
    if (!m) { m = {}; LOD_META.set(meta, m); }
    const key = k + (zone || '');
    return m[key] || (m[key] = Object.assign({}, meta, { lod: k }, zone ? { zone } : {}));
  }
  const OVL_CACHE = new Map();
  /** Medžiagos kopija su polygonOffset (f = 1…4: kuo didesnis, tuo labiau „ant viršaus“); tos pačios tekstūros. */
  function ovl(m, f) {
    f = f || 2;
    const k = m.uuid + '|' + f;
    let c = OVL_CACHE.get(k);
    if (!c) { c = m.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -f; c.polygonOffsetUnits = -2 * f; c.userData = Object.assign({}, m.userData, { cached: true, ovl: f }); OVL_CACHE.set(k, c); }
    return c;
  }
  function roofSlab(batch, meta, pts, thick, topM, botM, edgeM) {
    // pts – viršutinis daugiakampis (Vector3); apačia – vertikaliai žemiau per thick
    const bot = pts.map((q) => new T.Vector3(q.x, q.y - thick, q.z));
    const e1 = new T.Vector3().subVectors(pts[1], pts[0]), e2 = new T.Vector3().subVectors(pts[2], pts[0]);
    const n = new T.Vector3().crossVectors(e1, e2).normalize();
    if (n.y < 0) n.negate();
    const holes = RWIN && thick >= 0.09 ? claimRoofWins(pts, n, thick, meta, topM, botM, edgeM) : null;
    if (holes && holes.length) holedFaces(batch, meta, pts, n, thick, holes, topM, botM, RWIN.holedPlanes.get(pts));
    else {
      batch.poly(meta, topM, pts, n);
      batch.poly(meta, botM, bot, n.clone().negate());
    }
    const crs = COURSE_OF.get(topM);
    if (crs && thick >= 0.07 && n.y > 0.2 && n.y < 0.985) {
      let hb = null;
      if (holes && holes.length) { const B = RWIN.holedPlanes.get(pts); hb = holes.map((h) => { const P = h.map(([u, v]) => B.at(u, v)); return [Math.min(...P.map((q) => q.x)) - 0.08, Math.min(...P.map((q) => q.z)) - 0.08, Math.max(...P.map((q) => q.x)) + 0.08, Math.max(...P.map((q) => q.z)) + 0.08]; }); }
      try { coursesV(batch, meta, pts, n, crs, hb); } catch (e) { console.error('3D: dangos eilės', e); }
    }
    const c = pts.reduce((s, q) => s.add(q), new T.Vector3()).multiplyScalar(1 / pts.length);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], a2 = bot[i], b2 = bot[(i + 1) % pts.length];
      const mid = new T.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const out = new T.Vector3(mid.x - c.x, 0, mid.z - c.z);
      batch.poly(meta, edgeM, [a, b, b2, a2], out);
    }
  }

  /** Stogo pagrindo aukštis (cm) ties išoriniu sienos paviršiumi; pastogės aukšte – nuleistas iki pastogės sienelės (N.Attic). */
  function roofBaseCm(p, top, Lt) {
    const I = N.Attic && N.Attic.info(p);
    return I && I.li === top ? zOf(p, top) + I.base : zOf(p, top) + Lt.height + Lt.slab;
  }
  function buildRoof(ctx) {
    const p = ctx.p;
    const top = N.topLevel(p);
    let list = N.roofWindows ? N.roofWindows(p) : [];
    if ((p.roof || {}).type === 'mansard') {
      // mansardos status šlaitas plane siauras: frontonėlį pritraukiame prie artimiausios sienos linijos
      const tp = [];
      N.levelPolys(p, top).forEach((q) => q.forEach((v) => tp.push(v)));
      if (tp.length) {
        const bb = G.bbox(tp);
        list = list.map((w) => {
          const d = N.ROOF_WIN[w.preset] || {};
          if ((d.kind || w.kind) !== 'dormer') return w;
          const ds = [[Math.abs(w.x - bb.x0), 'x', bb.x0], [Math.abs(w.x - bb.x1), 'x', bb.x1], [Math.abs(w.y - bb.y0), 'y', bb.y0], [Math.abs(w.y - bb.y1), 'y', bb.y1]].sort((a, b) => a[0] - b[0]);
          return Object.assign({}, w, { [ds[0][1]]: ds[0][2] });
        });
      }
    }
    const Lt = LVL(p, top);
    const facId = top >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade;
    RWIN = { ctx, list, jobs: [], planes: [], fits: {}, skipped: [], done: new Set(), holedPlanes: new Map(), yb: M(roofBaseCm(p, top, Lt)) };
    try { buildRoofMain(ctx); buildRoofParts(ctx); } finally {
      const R = RWIN;
      RWIN = null;
      const facM = matOf(facId);
      for (const job of R.jobs) {
        try { if (job.kind === 'dormer') buildDormer(ctx, job, top, facM); else buildSkylight(ctx, job, top); }
        catch (e) { console.error('3D: stogo langas', e); }
      }
      try { buildGutters(ctx); } catch (e) { console.error('3D: latakai', e); }
      try { buildChimneys(ctx); } catch (e) { console.error('3D: kaminai', e); }
      try { buildAttach(ctx); } catch (e) { console.error('3D: priestatai', e); }
      try { buildTrims(ctx); } catch (e) { console.error('3D: apvadai', e); }
      for (const ce of ctx.ceils || []) if (ce.dirty) { ce.mesh.geometry.dispose(); ce.mesh.geometry = ce.geo ? ce.geo(ce.holes) : flatGeo(ce.room.pts, ce.y, ce.holes); ce.dirty = false; }
      if (N.setRoofPlanes) N.setRoofPlanes(p, { planes: R.planes, fits: R.fits, skipped: R.skipped });
    }
  }

  /* ---------- Dangos eilės: čerpių / skardos rievių linijos tikru žingsniu (X / Išorė) ----------
     'c' – eilės lygiagrečios karnizui kas ≈ [žingsnis] cm šlaitu; 'r' – rievės / falcai šlaito kryptimi kas [žingsnis] cm. */
  const COVER_PAT = { concrete: ['c', 33, 1.1, 0.62], ceramic: ['c', 33, 1.1, 0.62], 'metal-tile': ['c', 35, 1.1, 0.66], 'bitumen-shingle': ['c', 14.5, 0.7, 0.72], 'fibre-cement': ['c', 30, 0.9, 0.7], 'standing-seam': ['r', 46, 2.4, 1.16], profile: ['r', 20, 1.6, 0.8] };
  function coverKind(cover) {
    const row = cover.iso && N.Isore && N.Isore.products ? N.Isore.products.get(cover.iso) : null;
    if (row && row.kind) return row.kind;
    const id = cover.id || '';
    return /seam|zinc/.test(id) ? 'standing-seam' : /profile/.test(id) ? 'profile' : /steeltile/.test(id) ? 'metal-tile' : /shingle/.test(id) ? 'bitumen-shingle' : /slate/.test(id) ? 'fibre-cement' : /ceramic/.test(id) ? 'ceramic' : /concrete/.test(id) ? 'concrete' : null;
  }
  const shadeHex = (hex, k) => { const c = new T.Color(hex || '#555555'); c.multiplyScalar(k); return '#' + c.getHexString(); };
  /** Iškilo daugiakampio (plane) ir tiesės coord(q)=c susikirtimas → [[x,y],[x,y]] arba null. */
  function clipLine(poly, coord, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = coord(a) - c, db = coord(b) - c;
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      else if (da === 0 && db !== 0) out.push(a);
    }
    return out.length >= 2 ? [out[0], out[out.length - 1]] : null;
  }
  const COURSE_OF = new WeakMap();
  /** Užregistruoja dangos medžiagą, kad roofSlab ant jos nubrėžtų eiles / falcus. */
  function regCover(coverM, cover) {
    const kind = coverKind(cover), pat = kind && COVER_PAT[kind];
    if (pat && !COURSE_OF.has(coverM)) COURSE_OF.set(coverM, { pat, mat: ovl(plain(shadeHex(cover.color, pat[3]), { roughness: 0.8 }), 1) });
  }
  /** Eilės ant šlaito (pts – Vector3 m, n – aukštyn nukreipta normalė); ties angomis (holes – [u,v] daugiakampiai su B.at) linijos nutraukiamos. */
  function coursesV(batch, meta, pts, n, C, holeBoxes) {
    const [mode, step, wd] = C.pat, hl = Math.hypot(n.x, n.z);
    if (hl < 1e-3 || n.y < 0.2) return;
    const d = [n.x / hl, n.z / hl], poly = pts.map((q) => [q.x, q.z]);
    const pd = (q) => q[0] * d[0] + q[1] * d[1], pp = (q) => -q[0] * d[1] + q[1] * d[0];
    const Y = (x, z) => pts[0].y - (n.x * (x - pts[0].x) + n.z * (z - pts[0].z)) / n.y + 0.005;
    const V = (x, z) => new T.Vector3(x, Y(x, z), z);
    const crd = mode === 'c' ? pd : pp, vals = poly.map(crd), lo = Math.min(...vals), hi = Math.max(...vals);
    const sp = mode === 'c' ? (step / 100) * n.y : step / 100, w = wd / 100;
    let cnt = 0;
    for (let c = lo + sp * 0.5; c < hi - 0.03 && cnt < 500; c += sp, cnt++) {
      const seg = clipLine(poly, crd, c);
      if (!seg) continue;
      let pieces = [[0, 1]];
      (holeBoxes || []).forEach((bb) => {
        const [A, B] = seg; let t0 = 0, t1 = 1;
        for (const k of [0, 1]) { const lo2 = bb[k], hi2 = bb[k + 2], a = A[k], dd = B[k] - A[k]; if (Math.abs(dd) < 1e-9) { if (a < lo2 || a > hi2) { t0 = 1; t1 = 0; } } else { let ta = (lo2 - a) / dd, tb = (hi2 - a) / dd; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); } }
        if (t0 < t1) pieces = pieces.flatMap(([a0, a1]) => (t1 <= a0 || t0 >= a1 ? [[a0, a1]] : [[a0, Math.min(a1, t0)], [Math.max(a0, t1), a1]].filter((q) => q[1] - q[0] > 1e-4)));
      });
      for (const [t0, t1] of pieces) {
        const A = [seg[0][0] + (seg[1][0] - seg[0][0]) * t0, seg[0][1] + (seg[1][1] - seg[0][1]) * t0], B = [seg[0][0] + (seg[1][0] - seg[0][0]) * t1, seg[0][1] + (seg[1][1] - seg[0][1]) * t1];
        if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.08) continue;
        if (mode === 'c') { const o = [d[0] * w * n.y, d[1] * w * n.y]; batch.poly(lodMeta(meta, 1), C.mat, [V(A[0], A[1]), V(B[0], B[1]), V(B[0] + o[0], B[1] + o[1]), V(A[0] + o[0], A[1] + o[1])], n); }
        else { const hx = (-d[1] * w) / 2, hy = (d[0] * w) / 2; batch.poly(lodMeta(meta, 1), C.mat, [V(A[0] - hx, A[1] - hy), V(B[0] - hx, B[1] - hy), V(B[0] + hx, B[1] + hy), V(A[0] + hx, A[1] + hy)], n); }
      }
    }
  }

  /* Stogas iš N.RoofGeo modelio (roofgeo.js): šlaitai, frontonai, kepurės, apskardos, parapetai, įlajos. */
  function renderRoofRec(ctx, r) {
    const { p, batch } = ctx;
    const top = N.topLevel(p);
    const meta = { stage: r.level < 0 ? 'found' : 'roof', level: r.level, part: r.level < top ? 'exproof' : 'roof', baseY: M(r.yb), zone: 'roof:' + r.id, pick: { kind: 'roof', id: r.id } }; // pick – 3D paspaudimas pažymi stogą (e-view.js _pickAt); zone atskiria tinklelius pagal stogą
    const facM = matOf(r.level >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade);
    const under = matOf((p.exterior || {}).soffit && N.MAT[p.exterior.soffit] ? p.exterior.soffit : 'roof-under'); // pakalės (X / Išorė)
    const fascia = plain((p.exterior || {}).fasciaColor || '#3a3d41', { roughness: 0.6 });
    const metal = plain('#5b5f66', { metalness: 0.5, roughness: 0.4 });
    const V3 = (q) => new T.Vector3(M(q[0]), M(q[2]), M(q[1]));
    const metalO = ovl(metal, 2);
    const strip = (L, z0, z1) => {
      const o = L.o, A = [L.a[0] + o[0] * 1.5, L.a[1] + o[1] * 1.5], B = [L.b[0] + o[0] * 1.5, L.b[1] + o[1] * 1.5];
      batch.poly(lodMeta(meta, 1), metalO, [[A[0], A[1], L.a[2] + z0], [B[0], B[1], L.b[2] + z0], [B[0], B[1], L.b[2] + z1], [A[0], A[1], L.a[2] + z1]].map(V3), new T.Vector3(o[0], 0, o[1]));
    };
    if (r.pitched) {
      let cover = N.MAT[r.cover] || N.MAT['roof-concrete-graphite'];
      if (cover.flat) cover = N.MAT['roof-concrete-graphite'];
      const coverM = matOf(cover.id); regCover(coverM, cover);
      for (const f of r.faces) roofSlab(batch, meta, f.pts.map(V3), M(f.thick), coverM, r.type === 'barn' ? fascia : under, fascia);
      // Modulis C: frontono zona (N.Core.facade.gableMat – akcentas ant frontonų; tas pats brėžiniuose ir sąmatoje)
      const gz = N.Core && N.Core.facade ? N.Core.facade.gableMat(p, r.level) : null;
      const gM = gz ? matOf(gz.mat) : facM, gMeta = Object.assign({}, meta, { zone: 'gable', pick: { kind: 'facadeZone', key: 'gable', role: 'gable', level: meta.level } });
      const gMo = ovl(gM, 3); // G4: frontonas 0,8 cm į išorę + polygonOffset – nemirga su siena / apdaila
      for (const w of r.walls) batch.poly(gMeta, gMo, w.pts.map((q) => V3([q[0] + w.o[0] * 0.8, q[1] + w.o[1] * 0.8, q[2]])), new T.Vector3(w.o[0], 0, w.o[1]));
      const capM = ovl(plain(shadeHex(cover.color, 0.8), { roughness: 0.7 }), 2); // kraigo / kampų dangtelių spalva – kaip dangos
      const hipSet = new Set(r.lines.hip);
      for (const L0 of r.lines.ridge.concat(r.lines.hip)) {
        let L = L0;
        const d0 = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l0 = Math.hypot(d0[0], d0[1]);
        if (l0 < 5) continue;
        if (hipSet.has(L0)) {
          // kampinio kraigo kepurė ties karnizu nupjaunama: 12 cm pločio juosta neturi išsikišti už karnizo kampo
          const u = [d0[0] / l0, d0[1] / l0], ax = Math.abs(u[0]), ay = Math.abs(u[1]);
          const cut = Math.min(30, 12 * Math.max(ax > 0.05 ? ay / ax : 0, ay > 0.05 ? ax / ay : 0), l0 / 3);
          const lowA = L.a[2] <= L.b[2], lo = lowA ? L.a : L.b, hi = lowA ? L.b : L.a, k = cut / l0;
          const lo2 = [lo[0] + (hi[0] - lo[0]) * k, lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k];
          L = lowA ? { a: lo2, b: hi } : { a: hi, b: lo2 };
        }
        const d = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l = Math.hypot(d[0], d[1]);
        const n = [(-d[1] / l) * 12, (d[0] / l) * 12];
        // kraigo / kampo čerpė: dvi nuožulnios juostos (stogelis) + skersinės siūlės kas ~40 cm
        const ctr = (q, k) => [q[0], q[1], q[2] + k];
        roofSlab(batch, lodMeta(meta, 1), [[L.a[0] + n[0], L.a[1] + n[1], L.a[2] + 1], [L.b[0] + n[0], L.b[1] + n[1], L.b[2] + 1], ctr(L.b, 6), ctr(L.a, 6)].map(V3), 0.04, capM, capM, capM);
        roofSlab(batch, lodMeta(meta, 1), [ctr(L.a, 6), ctr(L.b, 6), [L.b[0] - n[0], L.b[1] - n[1], L.b[2] + 1], [L.a[0] - n[0], L.a[1] - n[1], L.a[2] + 1]].map(V3), 0.04, capM, capM, capM);
        const nj = Math.min(60, Math.floor(l / 40)), jm = ovl(plain(shadeHex(cover.color, 0.55), { roughness: 0.8 }), 3);
        for (let j = 1; j <= nj; j++) {
          const t = j / (nj + 1), cx = L.a[0] + d[0] * t, cy = L.a[1] + d[1] * t, cz = L.a[2] + (L.b[2] - L.a[2]) * t, ux = d[0] / l, uy = d[1] / l;
          batch.poly(lodMeta(meta, 1), jm, [[cx + n[0] - ux, cy + n[1] - uy, cz + 1.6], [cx + n[0] + ux, cy + n[1] + uy, cz + 1.6], [cx + ux, cy + uy, cz + 6.6], [cx - ux, cy - uy, cz + 6.6]].map(V3), new T.Vector3(n[0], 0.5, n[1]));
          batch.poly(lodMeta(meta, 1), jm, [[cx - n[0] - ux, cy - n[1] - uy, cz + 1.6], [cx - n[0] + ux, cy - n[1] + uy, cz + 1.6], [cx + ux, cy + uy, cz + 6.6], [cx - ux, cy - uy, cz + 6.6]].map(V3), new T.Vector3(-n[0], 0.5, -n[1]));
        }
      }
      // slėniai: plokščias cinko apvadas (slėnio latakas) – 2 × 14 cm
      const valM = ovl(plain('#9ba1a7', { metalness: 0.6, roughness: 0.4 }), 2);
      for (const L of r.lines.valley || []) {
        const d = [L.b[0] - L.a[0], L.b[1] - L.a[1]], l = Math.hypot(d[0], d[1]);
        if (l < 8) continue;
        const n = [(-d[1] / l) * 14, (d[0] / l) * 14];
        roofSlab(batch, meta, [[L.a[0] + n[0], L.a[1] + n[1], L.a[2] + 1], [L.b[0] + n[0], L.b[1] + n[1], L.b[2] + 1], [L.b[0] - n[0], L.b[1] - n[1], L.b[2] + 1], [L.a[0] - n[0], L.a[1] - n[1], L.a[2] + 1]].map(V3), 0.03, valM, valM, valM);
      }
      for (const L of r.lines.flash) strip(L, -2, 16);
      return;
    }
    if (!r.flat) return;
    const topM = matOf(r.finish === 'terrace' ? 'out-deck-grey' : r.finish === 'green' ? 'roof-green' : 'roof-bitumen');
    for (const s of r.slabs) roofSlab(batch, meta, shrinkRect(s.pts).map((q) => V3([q[0], q[1], s.z])), M(s.thick), topM, matOf('raw-slab'), facM);
    for (const s of r.parapets) {
      const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], nn = [-u[1], u[0]], e2 = s.t / 2;
      batch.obox(meta, s.a, u, nn, -e2 + 0.6, s.L + e2 - 0.6, -e2 + 0.3, e2 - 0.3, M(s.z0), M(s.z1), { pn: facM, nn: facM, end0: facM, end1: facM }); // G4: 0,3 cm į vidų – nesutampa su sienos plokštuma
      // parapeto skarda
      batch.obox(meta, s.a, u, nn, -e2 - 3, s.L + e2 + 3, -e2 - 4, e2 + 4, M(s.z1), M(s.z1 + 4), { pn: metal, nn: metal, end0: metal, end1: metal, top: metal, bot: metal });
    }
    for (const s of r.rails) {
      const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], nn = [-u[1], u[0]], e2 = (p.settings.extWall || 40) / 2;
      const inn = nn[0] * -s.o[0] + nn[1] * -s.o[1] > 0 ? 1 : -1;
      ctx.glassPanels.push({ a: s.a, u, nn, s0: -e2 + 5, s1: s.L + e2 - 5, h: inn * (e2 - 6), y0: M(s.z0 + 4), y1: M(s.z1), level: r.level, part: meta.part, stage: 'roof' });
    }
    if (r.deck) {
      // terasos aikštelė ant žalio / membraninio stogo: lentų danga + turėklai atvirose pusėse
      const [dx0, dy0, dx1, dy1] = r.deck.rect, dz = r.deck.z, deckM = matOf('out-deck-grey');
      roofSlab(batch, meta, [[dx0, dy0], [dx1, dy0], [dx1, dy1], [dx0, dy1]].map((q) => V3([q[0], q[1], dz + 6])), M(6), deckM, matOf('raw-slab'), facM);
      for (const s of r.deck.rails) {
        const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], nn = [-u[1], u[0]];
        ctx.glassPanels.push({ a: s.a, u, nn, s0: 0, s1: s.L, h: 0, y0: M(dz + 10), y1: M(dz + 110), level: r.level, part: meta.part, stage: 'roof' });
      }
    }
    for (const L of r.lines.flash) strip(L, 0, 18);
    // įlajos
    const dark = plain('#26292d', { roughness: 0.8 });
    for (const d of r.drains) {
      const ring = (rad, z) => Array.from({ length: 14 }, (_, i) => V3([d[0] + Math.cos((i / 14) * 2 * Math.PI) * rad, d[1] + Math.sin((i / 14) * 2 * Math.PI) * rad, z]));
      batch.poly(meta, dark, ring(16, d[2] + 0.6), UP);
      batch.poly(meta, metal, ring(9, d[2] + 1.2), UP);
    }
  }
  /* ---------- Latakai ir lietvamzdžiai (X / Išorė): tie patys karnizai ir lietvamzdžių taškai kaip sąmatoje (N.Core.facade.gutters, R-GUT-DOWNPIPE) ---------- */
  const GUT = { s0: 1.5, R: 6.5, drop: 3, pipeR: 4, pipeOff: 5 };
  /** 8 kampų prizmė (vamzdis) tarp dviejų 3D taškų (m); apvalus skerspjūvis r (m). */
  function pipeTube(batch, meta, mat, A, B, r) {
    const ax = new T.Vector3().subVectors(B, A), len = ax.length();
    if (len < 1e-4) return;
    ax.normalize();
    const ref = Math.abs(ax.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const e1 = new T.Vector3().crossVectors(ax, ref).normalize(), e2 = new T.Vector3().crossVectors(ax, e1).normalize();
    const NS = 8, ring = (P, i) => { const a = (i / NS) * 2 * Math.PI; return P.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r); };
    for (let i = 0; i < NS; i++) {
      const am = ((i + 0.5) / NS) * 2 * Math.PI, nrm = e1.clone().multiplyScalar(Math.cos(am)).addScaledVector(e2, Math.sin(am));
      batch.poly(meta, mat, [ring(A, i), ring(A, i + 1), ring(B, i + 1), ring(B, i)], nrm);
    }
    batch.poly(meta, mat, Array.from({ length: NS }, (_, i) => ring(B, i)), ax);
  }
  function buildGutters(ctx) {
    const p = ctx.p, F = N.Core && N.Core.facade;
    if (!F || !F.gutters || !N.RoofGeo) return;
    const g = F.gutters(p);
    if (!g || g.legacy || !g.runs.length) return;
    const m = N.RoofGeo.model(p), top = N.topLevel(p), e2 = ((p.settings && p.settings.extWall) || 40) / 2;
    const recs = {}; m.roofs.forEach((r) => { if (r.pitched) recs[r.id] = r; });
    const faces = [];
    Object.keys(recs).forEach((id) => recs[id].faces.forEach((f) => faces.push({ id, xy: f.pts.map((q) => [q[0], q[1]]), pl: f.pl })));
    const inRoof = (id, x, y) => faces.some((f) => f.id === id && G.inPoly([x, y], f.xy));
    const metal = ovl(plain((p.exterior || {}).fasciaColor || '#3d4146', { metalness: 0.55, roughness: 0.38 }), 2); // G4: latakas prie karnizo juostos – polygonOffset
    const V3 = (x, y, z) => new T.Vector3(M(x), M(z), M(y));
    const segs = [];
    const R = GUT.R, NA = 8;
    const prof = (rad) => Array.from({ length: NA + 1 }, (_, j) => { const th = Math.PI + (j / NA) * Math.PI; return { s: GUT.s0 + R + rad * Math.cos(th), h: -GUT.drop + rad * Math.sin(th), c: Math.cos(th), sn: Math.sin(th) }; });
    const outer = prof(R), inner = prof(R - 0.5);
    for (const run of g.runs) {
      const rec = recs[run.roof];
      if (!rec) continue;
      const meta = { stage: rec.level < 0 ? 'found' : 'roof', level: rec.level, part: rec.level < top ? 'exproof' : 'roof', baseY: M(rec.yb) };
      for (const ch of run.parts || [run]) {
        let P = ch.pts.map((q) => [q[0], q[1], q[2] || 0]);
        let closed = !!ch.closed;
        if (closed && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 5) P.pop();
        else closed = false;
        const n = P.length;
        if (n < 2) continue;
        const ns = closed ? n : n - 1, dirs = [];
        for (let i = 0; i < ns; i++) {
          const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          dirs.push({ u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l });
        }
        // išorinė pusė: viena visai grandinei – pagal ilgiausią atkarpą (taškas už stogo šlaitų)
        let bi = 0; dirs.forEach((d, i) => { if (d.l > dirs[bi].l) bi = i; });
        const A0 = P[bi], B0 = P[(bi + 1) % n], mid = [(A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2], u0 = dirs[bi].u;
        let sgn = inRoof(run.roof, mid[0] + u0[1] * 12, mid[1] - u0[0] * 12) ? -1 : 1;
        if (inRoof(run.roof, mid[0] + sgn * u0[1] * 12, mid[1] - sgn * u0[0] * 12)) continue; // abi pusės po stogu – neaišku, praleidžiame
        const nor = dirs.map((d) => [sgn * d.u[1], -sgn * d.u[0]]);
        // viršūnių išorinės normalės (įstrižos kampuose; atviri galai – atkarpos normalė)
        const vn = P.map((q, i) => {
          const n1 = nor[closed ? (i - 1 + ns) % ns : Math.min(i, ns - 1)], n2 = nor[closed ? i % ns : Math.min(i, ns - 1)];
          if (!closed && (i === 0 || i === n - 1)) return { n: i === 0 ? n2 : n1, k: 1 };
          const sx = n1[0] + n2[0], sy = n1[1] + n2[1], sl = Math.hypot(sx, sy);
          if (sl < 1e-6) return { n: n1, k: 1 };
          const mn = [sx / sl, sy / sl];
          return { n: mn, k: Math.min(2.2, 1 / Math.max(0.3, mn[0] * n1[0] + mn[1] * n1[1])) };
        });
        // atkarpa nededama, jei už karnizo (išorėje) yra to paties ar kito stogo šlaitas, ne žemesnis už karnizą (sandūros su aukštesniu stogu) arba jei viduje stogo nėra
        const zAt = (f, x, y) => f.pl.a * x + f.pl.b * y + f.pl.c;
        const okSeg = nor.map((nr, i) => {
          const a = P[i], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ze = Math.min(a[2], b[2]);
          if (!inRoof(run.roof, mx - nr[0] * 12, my - nr[1] * 12)) return false;
          return !faces.some((f) => G.inPoly([mx + nr[0] * 12, my + nr[1] * 12], f.xy) && zAt(f, mx + nr[0] * 12, my + nr[1] * 12) > ze - 60);
        });
        const pt = (i, pr, kk) => { const v = vn[i % n], s = pr.s * v.k; return V3(P[i % n][0] + v.n[0] * s, P[i % n][1] + v.n[1] * s, P[i % n][2] + pr.h); };
        for (let i = 0; i < ns; i++) {
          if (!okSeg[i]) continue;
          const j = (i + 1) % n, nrm = nor[i];
          for (let k = 0; k < NA; k++) {
            const wo = new T.Vector3(nrm[0] * (outer[k].c + outer[k + 1].c) / 2, (outer[k].sn + outer[k + 1].sn) / 2, nrm[1] * (outer[k].c + outer[k + 1].c) / 2);
            ctx.batch.poly(meta, metal, [pt(i, outer[k]), pt(j, outer[k]), pt(j, outer[k + 1]), pt(i, outer[k + 1])], wo);
            ctx.batch.poly(meta, metal, [pt(i, inner[k]), pt(j, inner[k]), pt(j, inner[k + 1]), pt(i, inner[k + 1])], wo.clone().negate());
          }
          segs.push({ a: P[i], b: P[j], n: nrm, u: dirs[i].u, roof: run.roof, meta });
        }
        if (!closed) { // galų dangteliai
          [[0, -1], [n - 1, 1]].forEach(([i, sd]) => {
            if (!okSeg[i === 0 ? 0 : ns - 1]) return;
            const ud = dirs[i === 0 ? 0 : ns - 1].u, w = new T.Vector3(ud[0] * sd, 0, ud[1] * sd);
            ctx.batch.poly(meta, metal, outer.map((pr) => pt(i, pr)), w);
          });
        }
      }
    }
    // lietvamzdžiai: nuo latako angos – įstrižas atlenkimas prie sienos – statmenai žemyn iki žemės / žemesnio stogo
    const zg = zOf(p, 0) - 8;
    for (const q of g.points) {
      if (q.kind !== 'pipe' || q.legacy) continue;
      let best = null, bd = 1e9;
      segs.filter((s) => s.roof === q.roof).forEach((s) => {
        const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((q.x - s.a[0]) * dx + (q.y - s.a[1]) * dy) / L2));
        const d = Math.hypot(s.a[0] + dx * t - q.x, s.a[1] + dy * t - q.y);
        if (d < bd) { bd = d; best = { s, t }; }
      });
      if (!best || bd > 30) continue;
      const { s, t } = best, nrm = s.n, zE = s.a[2] + (s.b[2] - s.a[2]) * t;
      const ex0 = s.a[0] + (s.b[0] - s.a[0]) * t, ey0 = s.a[1] + (s.b[1] - s.a[1]) * t;
      const rec = recs[q.roof];
      // atstumas nuo karnizo iki sienos išorinio paviršiaus (pasvirimas į vidų, kol pasiekiamas aukšto kontūras + pusė sienos storio)
      const polys = N.levelPolys(p, rec.level);
      const near = (x, y) => polys.some((Pp) => G.inPoly([x, y], Pp) || Pp.some((v, i) => G.proj(v, Pp[(i + 1) % Pp.length], [x, y]).d <= e2 + 1));
      let dw = 0, ex = ex0, ey = ey0;
      const wallDist = (x, y) => { let d = 0; while (d < 200 && !near(x - nrm[0] * d, y - nrm[1] * d)) d += 5; return d; };
      dw = wallDist(ex, ey);
      if (dw >= 200) { // karnizo galas už sienos kampo (frontono iškyša) – lietvamzdis stumiamas atkarpa į vidų, kol atsiranda siena
        const mx = (s.a[0] + s.b[0]) / 2 - ex0, my = (s.a[1] + s.b[1]) / 2 - ey0, ml = Math.hypot(mx, my) || 1;
        for (let sh = 10; sh <= 160 && dw >= 200; sh += 10) { const x = ex0 + (mx / ml) * sh, y = ey0 + (my / ml) * sh, d2 = wallDist(x, y); if (d2 < 200) { ex = x; ey = y; dw = d2; } }
      }
      const sw = dw >= 200 ? GUT.s0 + R : -dw + GUT.pipeOff + GUT.pipeR;    // vamzdžio ašis nuo karnizo linijos (išorėn +)
      const pxy = (sOff) => [ex + nrm[0] * sOff, ey + nrm[1] * sOff];
      const [gx, gy] = pxy(GUT.s0 + R), [wx, wy] = pxy(sw);
      const zTop = zE - GUT.drop - R, zKnee = zTop - 12, zWall = zKnee - Math.max(0, (GUT.s0 + R - sw) * 0.7);
      // apačia: žemė arba žemesnio stogo paviršius po vamzdžiu
      let zb = zg;
      faces.forEach((f) => { if (f.id !== q.roof && G.inPoly([wx, wy], f.xy)) { const zz = f.pl.a * wx + f.pl.b * wy + f.pl.c; if (zz < zWall - 20 && zz > zb) zb = zz + 1; } });
      if (zb > zWall - 15) continue;
      const pr = M(GUT.pipeR), b = ctx.batch;
      pipeTube(b, recMeta(rec, top), metal, V3(gx, gy, zTop), V3(gx, gy, zKnee), pr);
      if (zWall < zKnee - 1) pipeTube(b, recMeta(rec, top), metal, V3(gx, gy, zKnee), V3(wx, wy, zWall), pr);
      pipeTube(b, recMeta(rec, top), metal, V3(wx, wy, zWall), V3(wx, wy, zb), pr);
    }
  }
  const recMeta = (rec, top) => ({ stage: rec.level < 0 ? 'found' : 'roof', level: rec.level, part: rec.level < top ? 'exproof' : 'roof', baseY: M(rec.yb) });
  /* ---------- Kaminai: p.roof.chimneys = [{id, x, y, w, d, kind: 'brick'|'steel'|'vent', mat?, top?}] (cm; viršaus aukštis – N.RoofGeo.chimneyTop) ---------- */
  function buildChimneys(ctx) {
    const p = ctx.p, list = (p.roof && p.roof.chimneys) || [];
    if (!list.length || !N.RoofGeo || !N.RoofGeo.chimneyTop) return;
    const b = ctx.batch, mR = N.RoofGeo.model(p), main = mR.roofs.find((r) => r.id === 'main') || mR.roofs[0];
    if (!main) return;
    const metal = plain('#7a7e84', { metalness: 0.55, roughness: 0.4 }), cap = plain('#9c9c97', { roughness: 0.85 }), pot = plain('#8c4b35', { roughness: 0.8 });
    const dark = plain('#2a2c2f', { roughness: 0.9 });
    for (const c of list) {
      const w = c.w || 51, d = c.d || w, kind = c.kind || 'brick';
      const t = N.RoofGeo.chimneyTop(p, c.x, c.y);
      if (!t) continue;
      const zTop = c.top != null ? c.top : t.top;
      const cs = [[c.x - w / 2, c.y - d / 2], [c.x + w / 2, c.y - d / 2], [c.x + w / 2, c.y + d / 2], [c.x - w / 2, c.y + d / 2]];
      const zs = cs.map((q) => N.RoofGeo.surfaceAt(mR, q[0], q[1])).filter((v) => v != null).concat([t.z0]);
      const zLo = Math.min.apply(null, zs) - 25, zHi = Math.max.apply(null, zs);
      const meta = { stage: 'roof', level: main.level, part: main.level < N.topLevel(p) ? 'exproof' : 'roof', baseY: M(main.yb) };
      const A = [c.x - w / 2, c.y - d / 2], u = [1, 0], n = [0, 1];
      if (kind === 'steel') {
        const r = M(w / 2), C = (z) => new T.Vector3(M(c.x), M(z), M(c.y));
        pipeTube(b, meta, metal, C(zLo), C(zTop), r);
        pipeTube(b, meta, metal, C(zTop), C(zTop + 8), r * 1.25);            // lietaus gaubtas
        pipeTube(b, meta, metal, C(zHi - 2), C(zHi + 14), r * 1.35);         // apskardos apvadas prie stogo
        continue;
      }
      const sm = kind === 'vent' ? plain('#d8d8d4', { roughness: 0.8 }) : matOf(c.mat || 'fac-plaster-white');
      const shaft = { pn: sm, nn: sm, end0: sm, end1: sm };
      b.obox(meta, A, u, n, 0, w, 0, d, M(zLo), M(zTop), shaft);
      b.obox(meta, A, u, n, -3, w + 3, -3, d + 3, M(zHi - 2), M(zHi + 9), { pn: metal, nn: metal, end0: metal, end1: metal, top: metal }); // apskarda prie stogo
      if (kind === 'vent') { b.obox(meta, A, u, n, -4, w + 4, -4, d + 4, M(zTop - 2), M(zTop + 4), { pn: cap, nn: cap, end0: cap, end1: cap, top: cap }); continue; }
      b.obox(meta, A, u, n, -5, w + 5, -5, d + 5, M(zTop - 3), M(zTop + 5), { pn: cap, nn: cap, end0: cap, end1: cap, top: cap, bot: cap }); // viršutinė plokštė
      const C = (z) => new T.Vector3(M(c.x), M(z), M(c.y));
      pipeTube(b, meta, pot, C(zTop + 5), C(zTop + 32), M(Math.min(w, d) * 0.22));
      pipeTube(b, meta, dark, C(zTop + 32), C(zTop + 33), M(Math.min(w, d) * 0.17));
    }
  }
  /* ---------- Garažo vartai (X / Išorė): segmentiniai vartai su rievėmis, sandarikliais, kreiptuvais ir antbriauniu; kviečiama iš b-build.js buildDoor (style 'garage').
     o.gpanel: 'ribbed' (numatytoji, M rievės) | 'flat' | 'cassette' | 'lribbed'; o.gwin: 0 | 1 (stiklo juosta antroje nuo viršaus plokštėje) */
  function isoGarageDoor(grp, o, D, col, zc) {
    const w = D.w, h = D.h, z = zc;
    const gm = plain(col, { roughness: 0.55, metalness: 0.15 }), gd = plain(new T.Color(col).multiplyScalar(0.55).getStyle(), { roughness: 0.6 });
    const dark = plain('#26282b', { roughness: 0.6 }), seal = plain('#111214', { roughness: 0.95 });
    const bx = (mat, x0, y0, z0, x1, y1, z1) => { const m = new T.Mesh(new T.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0), Math.max(1e-3, z1 - z0)), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); grp.add(m); return m; };
    const style = o.gpanel || 'ribbed', n = Math.max(3, Math.round((h - 0.1) / 0.5)), hp = (h - 0.12) / n, y00 = 0.02, tk = 0.042;
    for (let i = 0; i < n; i++) {
      const y0 = y00 + hp * i, y1 = y00 + hp * (i + 1) - 0.008;
      if (o.gwin && i === n - 2) {
        // stiklo juosta: rėmas + 4 stiklai
        bx(gm, -w / 2 + 0.03, y0, z - tk / 2, w / 2 - 0.03, y0 + 0.05, z + tk / 2);
        bx(gm, -w / 2 + 0.03, y1 - 0.05, z - tk / 2, w / 2 - 0.03, y1, z + tk / 2);
        const nw = Math.max(2, Math.round(w / 0.62)), gw = (w - 0.06) / nw;
        for (let k = 0; k <= nw; k++) bx(gm, -w / 2 + 0.03 + k * gw - 0.02, y0, z - tk / 2, -w / 2 + 0.03 + k * gw + 0.02, y1, z + tk / 2);
        for (let k = 0; k < nw; k++) { const gl = bx(MATS.glass(), -w / 2 + 0.03 + k * gw + 0.02, y0 + 0.05, z - 0.006, -w / 2 + 0.03 + (k + 1) * gw - 0.02, y1 - 0.05, z + 0.006); gl.castShadow = false; }
        continue;
      }
      bx(gm, -w / 2 + 0.03, y0, z - tk / 2, w / 2 - 0.03, y1, z + tk / 2);
      const gz = z + tk / 2;
      if (style === 'ribbed') { bx(gd, -w / 2 + 0.03, y0 + (y1 - y0) * 0.33, gz, w / 2 - 0.03, y0 + (y1 - y0) * 0.33 + 0.01, gz + 0.003); bx(gd, -w / 2 + 0.03, y0 + (y1 - y0) * 0.66, gz, w / 2 - 0.03, y0 + (y1 - y0) * 0.66 + 0.01, gz + 0.003); }
      else if (style === 'lribbed') bx(gd, -w / 2 + 0.03, y0 + (y1 - y0) * 0.5, gz, w / 2 - 0.03, y0 + (y1 - y0) * 0.5 + 0.012, gz + 0.003);
      else if (style === 'cassette') {
        const nc = Math.max(2, Math.round(w / 0.62)), cw = (w - 0.06) / nc;
        for (let k = 0; k < nc; k++) { const x0 = -w / 2 + 0.03 + k * cw + 0.06, x1 = -w / 2 + 0.03 + (k + 1) * cw - 0.06; bx(gd, x0, y0 + 0.05, gz, x1, y0 + 0.058, gz + 0.003); bx(gd, x0, y1 - 0.058, gz, x1, y1 - 0.05, gz + 0.003); bx(gd, x0, y0 + 0.05, gz, x0 + 0.008, y1 - 0.05, gz + 0.003); bx(gd, x1 - 0.008, y0 + 0.05, gz, x1, y1 - 0.05, gz + 0.003); }
      }
      bx(seal, -w / 2 + 0.03, y1, z - tk / 2, w / 2 - 0.03, y1 + 0.008, z + tk / 2 - 0.004); // siūlė tarp plokščių
    }
    bx(seal, -w / 2 + 0.03, 0, z - tk / 2, w / 2 - 0.03, 0.02, z + tk / 2);                       // apatinis sandariklis
    bx(dark, -w / 2 - 0.05, 0, z - 0.05, -w / 2 + 0.03, h + 0.1, z + 0.05);                        // kreiptuvai
    bx(dark, w / 2 - 0.03, 0, z - 0.05, w / 2 + 0.05, h + 0.1, z + 0.05);
    bx(dark, -w / 2 - 0.05, h, z - 0.06, w / 2 + 0.05, h + 0.1, z + 0.06);                          // antbriaunis (sandarinimas viršuje)
    const hm = MATS.chrome();
    bx(hm, -0.06, 0.95, z + tk / 2, 0.06, 0.99, z + tk / 2 + 0.012);                                // rankenėlė
    return true;
  }
  /* ---------- Priestatai: balkonas, veranda, stogelis, carport, pavėsinė (p.exterior.attach, core/facade.js attach) ---------- */
  function buildAttach(ctx) {
    const p = ctx.p, list = (p.exterior && p.exterior.attach) || [];
    if (!list.length || !(N.Core && N.Core.facade && N.Core.facade.attach)) return;
    const b = ctx.batch, ATT = N.Core.facade.attach.kinds();
    const timber = plain('#8a6a46', { roughness: 0.75 }), steel = MATS.metal('#2f3338'), conc = plain('#b9b7b1', { roughness: 0.9 });
    const deckM = matOf('out-deck-grey'), under = matOf('roof-under'), fascia = plain('#3a3d41', { roughness: 0.6 });
    const cov = N.MAT[(p.roof || {}).cover] && !N.MAT[p.roof.cover].flat ? N.MAT[p.roof.cover] : N.MAT['roof-seam-graphite'] || N.MAT['roof-concrete-graphite'];
    const coverM = matOf(cov.id); regCover(coverM, cov);
    const facM = matOf(p.exterior.facade);
    for (const a of list) {
      const K = ATT[a.kind];
      if (!K) continue;
      const z0 = zOf(p, a.level), A = a.a, u = a.u, n = a.n, w = a.w, d = a.d, H = a.h || K.h || 250;
      const meta = { stage: 'roof', level: a.level, part: 'exproof', baseY: M(z0) };
      const V = (s, h, z) => new T.Vector3(M(A[0] + u[0] * s + n[0] * h), M(z), M(A[1] + u[1] * s + n[1] * h));
      const box = (s0, s1, h0, h1, za, zb, mat, top) => b.obox(meta, A, u, n, s0, s1, h0, h1, M(za), M(zb), { pn: mat, nn: mat, end0: mat, end1: mat, top: top || mat, bot: mat });
      const rail = (a.rail || (p.exterior || {}).railing) ? null : null;
      const panels = (hRail) => {
        const g = (aa, uu, nn, s1, h) => ctx.glassPanels.push({ a: aa, u: uu, nn, s0: 0, s1, h, y0: M(z0 + 3), y1: M(z0 + hRail), level: a.level, part: 'exproof', stage: 'roof' });
        g(A, u, n, w, d - 3);
        g(A, n, u, d, 3);
        g([A[0] + u[0] * w, A[1] + u[1] * w], n, u, d, -3);
      };
      const posts = (s0, cnt, sz, mat) => { for (let i = 0; i < cnt; i++) { const s = cnt === 1 ? w / 2 : s0 + (i * (w - 2 * s0)) / (cnt - 1); box(s - sz, s + sz, d - 2 * sz, d, z0 - 2, z0 + H, mat); } };
      const slope = (zw, ze, hOut) => [V(-20, 0, zw), V(w + 20, 0, zw), V(w + 20, d + hOut, ze), V(-20, d + hOut, ze)];
      if (a.kind === 'balcony') {
        box(0, w, 0, d, z0 - 22, z0 - 4, facM, deckM);
        box(0, w, 0, d, z0 - 4, z0, deckM);
        panels(105);
        if (a.raised || a.level < 1) {
          // balkonas 1 aukšte virš šlaito: plieniniai stulpai nuo reljefo iki plokštės apačios ir išilginė sija
          const np = Math.max(2, Math.ceil(w / 250) + 1), steelP = plain('#3a3d41', { metalness: 0.5, roughness: 0.5 });
          for (let i = 0; i < np; i++) {
            const s = np === 1 ? w / 2 : 8 + (i * (w - 16)) / (np - 1), gx = A[0] + u[0] * s + n[0] * (d - 8), gy = A[1] + u[1] * s + n[1] * (d - 8);
            let zg = -45; try { const v = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, gx, gy) : -45; if (isFinite(v)) zg = v; } catch (e) { /* be reljefo */ }
            box(s - 6, s + 6, d - 14, d - 2, Math.min(zg, z0 - 30), z0 - 22, steelP);
          }
          box(0, w, d - 14, d - 2, z0 - 34, z0 - 22, steelP);
        }
      } else if (a.kind === 'veranda' || a.kind === 'canopy') {
        const tan = Math.tan((8 * Math.PI) / 180), zw = z0 + H + d * tan, ze = z0 + H - 25 * tan;
        if (a.kind === 'veranda') { box(0, w, 0, d, z0 - 14, z0 - 4, conc, deckM); box(0, w, 0, d, z0 - 4, z0, deckM); posts(8, Math.max(2, Math.ceil(w / 250) + 1), 5, timber); }
        else { box(w * 0.02, w * 0.02 + 6, d - 8, d - 2, z0 + 20, z0 + H, steel); box(w * 0.98 - 6, w * 0.98, d - 8, d - 2, z0 + 20, z0 + H, steel); }
        if (a.style === 'glass') {
          const q = slope(zw, ze, 25), gm = { stage: 'roof', level: a.level, part: 'exproof', baseY: M(z0), shadow: false };
          b.poly(gm, MATS.glass(), q, new T.Vector3(0, 1, 0));
          b.poly(gm, MATS.glass(), q.slice().reverse(), new T.Vector3(0, -1, 0));
          box(-20, w + 20, d + 20, d + 25, z0 + H - 25 * tan - 4, z0 + H - 25 * tan + 1, steel);
          box(-20, -16, 0, d + 25, z0 + H - 25 * tan * (0) - 2, z0 + H + d * tan, steel);
          box(w + 16, w + 20, 0, d + 25, z0 + H - 2, z0 + H + d * tan, steel);
        } else roofSlab(b, meta, slope(zw, ze, 25), 0.12, coverM, under, fascia);
      } else if (a.kind === 'carport') {
        const tan = Math.tan((3 * Math.PI) / 180);
        [[0, 0], [w - 12, 0], [0, d - 12], [w - 12, d - 12]].forEach(([s, h]) => box(s, s + 12, h, h + 12, z0, z0 + H, steel));
        box(-10, w + 10, 0, 12, z0 + H - 22, z0 + H, timber); box(-10, w + 10, d - 12, d, z0 + H - 22, z0 + H, timber);
        const zw = z0 + H + 8, ze = zw - d * tan;
        roofSlab(b, meta, [V(-25, -25, zw + 25 * tan), V(w + 25, -25, zw + 25 * tan), V(w + 25, d + 25, ze - 25 * tan), V(-25, d + 25, ze - 25 * tan)], 0.1, coverM, under, fascia);
      } else if (a.kind === 'pergola') {
        [[0, 0], [w - 12, 0], [0, d - 12], [w - 12, d - 12]].forEach(([s, h]) => box(s, s + 12, h, h + 12, z0, z0 + H, timber));
        box(-10, w + 10, -2, 10, z0 + H, z0 + H + 16, timber); box(-10, w + 10, d - 10, d + 2, z0 + H, z0 + H + 16, timber);
        for (let s = 0; s <= w; s += 25) box(s - 3, s + 3, -10, d + 10, z0 + H + 16, z0 + H + 22, timber);
      }
    }
  }
  /* ---------- Langų apvadai (p.exterior.winTrim, core/facade.js extOpenings) ---------- */
  function buildTrims(ctx) {
    const p = ctx.p, T0 = (p.exterior || {}).winTrim;
    if (!T0 || !T0.style || T0.style === 'none' || !(N.Core && N.Core.facade && N.Core.facade.extOpenings)) return;
    const tw = T0.w || 12, m = matOf(T0.mat || 'fac-paint-white'), b = ctx.batch, proj = 2.5;
    for (const x of N.Core.facade.extOpenings(p)) {
      const o = x.o;
      if (o.kind !== 'window') continue;
      const z0 = zOf(p, x.li), A = [x.c[0] + x.n[0] * x.t / 2, x.c[1] + x.n[1] * x.t / 2], hw = o.w / 2, y0 = z0 + (o.sill || 0), y1 = y0 + o.h;
      const meta = lodMeta({ stage: 'facade', level: x.li, part: 'facade', baseY: M(z0) }, 2, 'trim');
      const bx = (s0, s1, ya, yb) => b.obox(meta, A, x.u, x.n, s0, s1, 0, proj, M(ya), M(yb), { pn: m, nn: m, end0: m, end1: m, top: m, bot: m });
      bx(-hw - tw, hw + tw, y1, y1 + tw);                 // viršus
      bx(-hw - tw, -hw, y0 - ((o.sill || 0) > 5 ? 0 : tw), y1);   // kairė
      bx(hw, hw + tw, y0 - ((o.sill || 0) > 5 ? 0 : tw), y1);     // dešinė
      if (!((o.sill || 0) > 5)) bx(-hw - tw, hw + tw, y0 - tw, y0);   // apačia, jei nėra palangės
    }
  }
  function buildRoofParts(ctx) {
    if (!N.RoofGeo) return;
    for (const r of N.RoofGeo.model(ctx.p).roofs) {
      if (!r.part) continue;
      try { renderRoofRec(ctx, r); } catch (e) { console.error('3D: atskiras stogas', e); }
    }
  }

  function buildRoofMain(ctx) {
    const { p, batch } = ctx;
    const top = N.topLevel(p);
    const RG = N.RoofGeo;
    const polys = RG ? RG.mainPolys(p) : N.levelPolys(p, top);
    if (!polys.length) return;
    const RM = RG && RG.model(p).main;
    const modelDone = !!(RM && !RM.legacy);
    if (modelDone) renderRoofRec(ctx, RM);
    const Lt = LVL(p, top);
    const ybCm = roofBaseCm(p, top, Lt);
    const yb = M(ybCm);
    const R = p.roof || {};
    const type = N.ROOF_TYPES[R.type] ? R.type : 'gable';
    const def = N.ROOF_TYPES[type];
    const ext = p.settings.extWall;
    let cover = N.MAT[R.cover] || N.MAT['roof-concrete-graphite'];
    const facId = top >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade;
    const facM = matOf(facId);
    const under = matOf('roof-under');
    const fascia = plain('#3a3d41', { roughness: 0.6 });
    const meta = { stage: 'roof', level: top, part: 'roof', baseY: yb, zone: 'roof:main', pick: { kind: 'roof', id: 'main' } };
    const rects = N.coverRects(polys);
    const inside = (pt) => polys.some((q) => G.inPoly(pt, q));

    if (def.flat) {
      if (!cover.flat || type === 'green') cover = N.MAT[type === 'green' ? 'roof-green' : 'roof-bitumen'];
      const topM = matOf(type === 'terrace' ? 'out-deck-grey' : cover.id);
      const slabTop = yb + 0.25;
      if (!modelDone) for (const r of rects) {
        const pts = G.rectPts(r[0] - ext / 2, r[1] - ext / 2, r[2] - r[0] + ext, r[3] - r[1] + ext);
        const P = pts.map((q) => new T.Vector3(M(q[0]), slabTop, M(q[1])));
        roofSlab(batch, meta, P, 0.25, topM, matOf('raw-slab'), facM);
      }
      // parapetas / turėklai išilgai išorės kontūro
      const loops = modelDone ? [] : N.levelGeom(p, top).loops;
      for (const loop of loops) {
        const n = loop.length;
        for (let i = 0; i < n; i++) {
          const a = loop[i], b = loop[(i + 1) % n];
          const Lw = G.dist(a, b); if (Lw < 1) continue;
          const u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], nn = [-u[1], u[0]];
          if (type === 'terrace') {
            const inn = inside([a[0] + u[0] * Lw / 2 + nn[0] * 30, a[1] + u[1] * Lw / 2 + nn[1] * 30]) ? 1 : -1;
            batch.obox(meta, a, u, nn, -ext / 2, Lw + ext / 2, -ext / 2, ext / 2, slabTop, slabTop + 0.15, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
            // stiklas + porankis
            const gh = inn * (ext / 2 - 6);
            ctx.glassPanels.push({ a, u, nn, s0: -ext / 2 + 5, s1: Lw + ext / 2 - 5, h: gh, y0: slabTop + 0.15, y1: slabTop + 1.1, level: top, part: 'roof', stage: 'roof' });
          } else {
            batch.obox(meta, a, u, nn, -ext / 2 + 0.6, Lw + ext / 2 - 0.6, -ext / 2 + 0.3, ext / 2 - 0.3, yb, slabTop + 0.45, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
          }
        }
      }
      // išėjimas į stogą virš laiptų
      if (type === 'terrace') {
        for (const it of stairsItems(p, top)) {
          const bb = G.bbox(itemFoot(it));
          const pts = G.rectPts(bb.x0 - 25, bb.y0 - 25, bb.w + 50, bb.h + 50);
          const y0 = slabTop, y1 = slabTop + 2.5;
          for (let i = 0; i < 4; i++) {
            const a = pts[i], b = pts[(i + 1) % 4];
            const Lw = G.dist(a, b), u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw], nn = [-u[1], u[0]];
            batch.obox(meta, a, u, nn, -10, Lw + 10, -10, 10, y0, y1, { pn: facM, nn: facM, end0: facM, end1: facM });
          }
          roofSlab(batch, meta, G.rectPts(bb.x0 - 45, bb.y0 - 45, bb.w + 90, bb.h + 90).map((q) => new T.Vector3(M(q[0]), y1 + 0.15, M(q[1]))), 0.15, matOf('roof-bitumen'), under, fascia);
          ctx.roofDoors.push({ pts, y0, level: top });
        }
      }
      return;
    }
    if (modelDone) return;

    if (cover.flat) cover = N.MAT['roof-concrete-graphite'];
    const coverM = matOf(cover.id); regCover(coverM, cover);
    let pitch = Math.max(5, Math.min(60, +R.pitch || 35));
    if (type === 'barn') pitch = Math.max(pitch, 40);
    if (type === 'shed') pitch = Math.min(pitch, 22);
    if (type === 'butterfly') pitch = Math.min(pitch, 15);
    const ov = type === 'barn' ? 5 : Math.max(0, +R.overhang || 0);
    const tan = Math.tan((pitch * Math.PI) / 180);
    const thick = type === 'barn' ? 0.1 : 0.18;

    const ybOuter = yb;
    for (const r of rects) {
      const cosP = Math.cos((pitch * Math.PI) / 180);
      const yb = type === 'mansard' ? ybOuter : ybOuter + thick / cosP;
      const [x0, y0, x1, y1] = r;
      // vidinės kraštinės
      const edgeIn = (side) => {
        const s = [];
        for (const f of [0.2, 0.5, 0.8]) {
          if (side === 'x0') s.push([x0 - 20, y0 + (y1 - y0) * f]);
          if (side === 'x1') s.push([x1 + 20, y0 + (y1 - y0) * f]);
          if (side === 'y0') s.push([x0 + (x1 - x0) * f, y0 - 20]);
          if (side === 'y1') s.push([x0 + (x1 - x0) * f, y1 + 20]);
        }
        return s.filter(inside).length >= 2;
      };
      const inn = { x0: edgeIn('x0'), x1: edgeIn('x1'), y0: edgeIn('y0'), y1: edgeIn('y1') };
      let axis;
      if ((inn.x0 || inn.x1) && !(inn.y0 || inn.y1)) axis = 'x';
      else if ((inn.y0 || inn.y1) && !(inn.x0 || inn.x1)) axis = 'y';
      else axis = x1 - x0 >= y1 - y0 ? 'x' : 'y';
      // vietinės koordinatės: al – išilgai kraigo, ac – skersai
      const A = axis === 'x' ? { al0: x0, al1: x1, ac0: y0, ac1: y1, e0: inn.x0, e1: inn.x1, s0: inn.y0, s1: inn.y1 } : { al0: y0, al1: y1, ac0: x0, ac1: x1, e0: inn.y0, e1: inn.y1, s0: inn.x0, s1: inn.x1 };
      const W0 = A.ac1 - A.ac0;
      const depthBeyond = (dir) => {
        let d = 0;
        while (d < 3000) {
          const al = dir < 0 ? A.al0 - d - 10 : A.al1 + d + 10;
          const ac = (A.ac0 + A.ac1) / 2;
          const pt = axis === 'x' ? [al, ac] : [ac, al];
          if (!inside(pt)) break;
          d += 10;
        }
        return d;
      };
      // sienų stačiakampis
      const wr = {
        al0: A.e0 ? A.al0 - Math.min(depthBeyond(-1), W0 / 2 + ext) : A.al0 - ext / 2,
        al1: A.e1 ? A.al1 + Math.min(depthBeyond(1), W0 / 2 + ext) : A.al1 + ext / 2,
        ac0: A.ac0 - ext / 2, ac1: A.ac1 + ext / 2,
      };
      const rr = {
        al0: A.e0 ? wr.al0 : wr.al0 - ov, al1: A.e1 ? wr.al1 : wr.al1 + ov,
        ac0: A.s0 ? wr.ac0 : wr.ac0 - ov, ac1: A.s1 ? wr.ac1 : wr.ac1 + ov,
      };
      const V = (al, ac, y) => (axis === 'x' ? new T.Vector3(M(al), y, M(ac)) : new T.Vector3(M(ac), y, M(al)));
      const W = wr.ac1 - wr.ac0, mid = (wr.ac0 + wr.ac1) / 2;
      const slope = (d) => M(d) * tan; // aukščio prieaugis nuo atstumo (cm)
      const yEave0 = yb - slope(wr.ac0 - rr.ac0), yEave1 = yb - slope(rr.ac1 - wr.ac1);
      const yR = yb + slope(W / 2);
      const gz = (type === 'gable' || type === 'barn') && N.Core && N.Core.facade ? N.Core.facade.gableMat(p, top) : null; // Modulis C: frontonų zona
      const gM = gz ? matOf(gz.mat) : facM, gMeta = Object.assign({}, meta, { zone: 'gable', pick: { kind: 'facadeZone', key: 'gable', role: 'gable', level: meta.level } });
      const gab = (al, pts) => batch.poly(gMeta, gM, pts, null);

      if (type === 'gable' || type === 'barn') {
        roofSlab(batch, meta, [V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(rr.al1, mid, yR), V(rr.al0, mid, yR)], thick, coverM, type === 'barn' ? fascia : under, fascia);
        roofSlab(batch, meta, [V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(rr.al0, mid, yR), V(rr.al1, mid, yR)], thick, coverM, type === 'barn' ? fascia : under, fascia);
        if (!A.e0) gab(wr.al0, [V(wr.al0, wr.ac0, ybOuter), V(wr.al0, wr.ac1, ybOuter), V(wr.al0, mid, yR - thick / cosP)]);
        if (!A.e1) gab(wr.al1, [V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, mid, yR - thick / cosP)]);
        // kraigo kepurė
        roofSlab(batch, meta, [V(rr.al0, mid - 12, yR + 0.02), V(rr.al1, mid - 12, yR + 0.02), V(rr.al1, mid + 12, yR + 0.02), V(rr.al0, mid + 12, yR + 0.02)], 0.06, fascia, fascia, fascia);
      } else if (type === 'hip') {
        const Wr = rr.ac1 - rr.ac0;
        let r0 = A.e0 ? rr.al0 : rr.al0 + Wr / 2, r1 = A.e1 ? rr.al1 : rr.al1 - Wr / 2;
        if (r1 < r0) { const m = (r0 + r1) / 2; r0 = r1 = m; }
        const yRr = yEave0 + slope(Wr / 2);
        const sl = (pts) => roofSlab(batch, meta, pts, thick, coverM, under, fascia);
        if (r1 - r0 > 1) {
          sl([V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(r1, mid, yRr), V(r0, mid, yRr)]);
          sl([V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(r0, mid, yRr), V(r1, mid, yRr)]);
        } else {
          sl([V(rr.al0, rr.ac0, yEave0), V(rr.al1, rr.ac0, yEave0), V(r0, mid, yRr)]);
          sl([V(rr.al1, rr.ac1, yEave1), V(rr.al0, rr.ac1, yEave1), V(r0, mid, yRr)]);
        }
        if (!A.e0) sl([V(rr.al0, rr.ac1, yEave1), V(rr.al0, rr.ac0, yEave0), V(r0, mid, yRr)]);
        if (!A.e1) sl([V(rr.al1, rr.ac0, yEave0), V(rr.al1, rr.ac1, yEave1), V(r1, mid, yRr)]);
      } else if (type === 'shed') {
        const yHiW = yb + slope(W);
        roofSlab(batch, meta, [V(rr.al0, rr.ac0, yb - slope(wr.ac0 - rr.ac0)), V(rr.al1, rr.ac0, yb - slope(wr.ac0 - rr.ac0)), V(rr.al1, rr.ac1, yb + slope(rr.ac1 - wr.ac0)), V(rr.al0, rr.ac1, yb + slope(rr.ac1 - wr.ac0))], thick, coverM, under, fascia);
        if (!A.e0) gab(0, [V(wr.al0, wr.ac0, ybOuter), V(wr.al0, wr.ac1, ybOuter), V(wr.al0, wr.ac1, yHiW - thick / cosP)]);
        if (!A.e1) gab(0, [V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP)]);
        if (!A.s1) batch.poly(meta, facM, [V(wr.al0, wr.ac1, ybOuter), V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP), V(wr.al0, wr.ac1, yHiW - thick / cosP)], null);
      } else if (type === 'butterfly') {
        const yHiW = yb + slope(W / 2);
        roofSlab(batch, meta, [V(rr.al0, rr.ac0, yb + slope(mid - rr.ac0)), V(rr.al1, rr.ac0, yb + slope(mid - rr.ac0)), V(rr.al1, mid, yb), V(rr.al0, mid, yb)], thick, coverM, under, fascia);
        roofSlab(batch, meta, [V(rr.al1, rr.ac1, yb + slope(rr.ac1 - mid)), V(rr.al0, rr.ac1, yb + slope(rr.ac1 - mid)), V(rr.al0, mid, yb), V(rr.al1, mid, yb)], thick, coverM, under, fascia);
        for (const [al, e] of [[wr.al0, A.e0], [wr.al1, A.e1]]) {
          if (e) continue;
          gab(0, [V(al, wr.ac0, ybOuter), V(al, mid, ybOuter), V(al, wr.ac0, yHiW - thick / cosP)]);
          gab(0, [V(al, mid, ybOuter), V(al, wr.ac1, ybOuter), V(al, wr.ac1, yHiW - thick / cosP)]);
        }
        if (!A.s0) batch.poly(meta, facM, [V(wr.al0, wr.ac0, ybOuter), V(wr.al1, wr.ac0, ybOuter), V(wr.al1, wr.ac0, yHiW - thick / cosP), V(wr.al0, wr.ac0, yHiW - thick / cosP)], null);
        if (!A.s1) batch.poly(meta, facM, [V(wr.al0, wr.ac1, ybOuter), V(wr.al1, wr.ac1, ybOuter), V(wr.al1, wr.ac1, yHiW - thick / cosP), V(wr.al0, wr.ac1, yHiW - thick / cosP)], null);
      } else if (type === 'mansard') {
        const steep = Math.tan((72 * Math.PI) / 180);
        const h1 = (N.Attic && N.Attic.info(p) && N.Attic.mansardH1(p, W)) || Math.min(1.7, M(W / 2) * steep * 0.6);
        const ins = (h1 / steep) * 100; // cm
        const lo = { al0: wr.al0 - (A.e0 ? 0 : 15), al1: wr.al1 + (A.e1 ? 0 : 15), ac0: wr.ac0 - (A.s0 ? 0 : 15), ac1: wr.ac1 + (A.s1 ? 0 : 15) };
        const hi = { al0: A.e0 ? lo.al0 : lo.al0 + ins + 15, al1: A.e1 ? lo.al1 : lo.al1 - ins - 15, ac0: A.s0 ? lo.ac0 : lo.ac0 + ins + 15, ac1: A.s1 ? lo.ac1 : lo.ac1 - ins - 15 };
        const ylo = yb - 0.05, yhi = yb + h1;
        const sl = (pts) => roofSlab(batch, meta, pts, 0.12, coverM, under, fascia);
        if (!A.s0) sl([V(lo.al0, lo.ac0, ylo), V(lo.al1, lo.ac0, ylo), V(hi.al1, hi.ac0, yhi), V(hi.al0, hi.ac0, yhi)]);
        if (!A.s1) sl([V(lo.al1, lo.ac1, ylo), V(lo.al0, lo.ac1, ylo), V(hi.al0, hi.ac1, yhi), V(hi.al1, hi.ac1, yhi)]);
        if (!A.e0) sl([V(lo.al0, lo.ac1, ylo), V(lo.al0, lo.ac0, ylo), V(hi.al0, hi.ac0, yhi), V(hi.al0, hi.ac1, yhi)]);
        if (!A.e1) sl([V(lo.al1, lo.ac0, ylo), V(lo.al1, lo.ac1, ylo), V(hi.al1, hi.ac1, yhi), V(hi.al1, hi.ac0, yhi)]);
        // viršutinis žemas keturšlaitis
        const t2 = Math.tan((18 * Math.PI) / 180);
        const Wh = hi.ac1 - hi.ac0, mh = (hi.ac0 + hi.ac1) / 2;
        const ov2 = 20;
        const u0 = hi.al0 - (A.e0 ? 0 : ov2), u1 = hi.al1 + (A.e1 ? 0 : ov2), v0 = hi.ac0 - ov2, v1 = hi.ac1 + ov2;
        const ye = yhi - M(ov2) * t2, yr = yhi + M(Wh / 2) * t2;
        let r0 = A.e0 ? u0 : u0 + (v1 - v0) / 2, r1 = A.e1 ? u1 : u1 - (v1 - v0) / 2;
        if (r1 < r0) { const m = (r0 + r1) / 2; r0 = r1 = m; }
        const s2 = (pts) => roofSlab(batch, meta, pts, 0.12, coverM, under, fascia);
        s2([V(u0, v0, ye), V(u1, v0, ye), V(r1, mh, yr), V(r0, mh, yr)]);
        s2([V(u1, v1, ye), V(u0, v1, ye), V(r0, mh, yr), V(r1, mh, yr)]);
        if (!A.e0) s2([V(u0, v1, ye), V(u0, v0, ye), V(r0, mh, yr)]);
        if (!A.e1) s2([V(u1, v0, ye), V(u1, v1, ye), V(r1, mh, yr)]);
        // vidinis užpildas po viršutine dalimi
        batch.poly(meta, under, [V(hi.al0, hi.ac0, yhi - 0.12), V(hi.al1, hi.ac0, yhi - 0.12), V(hi.al1, hi.ac1, yhi - 0.12), V(hi.al0, hi.ac1, yhi - 0.12)], DOWN);
      }
    }
  }

  /** Plokšti stogai / terasos virš žemesnių aukštų dalių, neuždengtų aukštesniu aukštu.
   *  V2-E9: geometrija – N.RoofGeo.exposed(p) (tas pats įrašas, iš kurio sąmata ir stogo dengimo patikra). */
  function buildExposed(ctx) {
    const { p, batch } = ctx;
    if (!N.RoofGeo || !N.RoofGeo.exposed) return;
    const terr = p.roof && p.roof.exposed === 'terrace';
    const ext = p.settings.extWall;
    for (const E of N.RoofGeo.exposed(p)) {
      const L = E.level;
      const yb = M(E.z);
      const meta = { stage: L < 0 ? 'found' : 'roof', level: L, part: 'exproof', baseY: yb, zone: 'roof:' + E.id, pick: { kind: 'roof', id: E.id } };
      const facM = matOf(L >= 1 && p.exterior.upper ? p.exterior.upper : p.exterior.facade);
      const ground = E.ground;
      const topM = matOf(ground ? 'out-paving' : terr ? 'out-deck' : 'roof-bitumen');
      for (const X of E.rects) {
        const ytop = yb + (terr && !ground ? 0.06 : 0.02);
        roofSlab(batch, meta, shrinkRect(X.pts).map((q) => new T.Vector3(M(q[0]), ytop, M(q[1]))), M(E.slab) + (ytop - yb), topM, matOf('raw-slab'), facM);
        if (ground) continue;
        // parapetai / turėklai ties išorinėmis kraštinėmis
        for (const ed of X.edges) {
          const { a, u, nn } = ed, Lw = ed.L;
          if (terr) {
            batch.obox(meta, a, u, nn, -ext / 2 + 0.6, Lw + ext / 2 - 0.6, -ext / 2 + 0.3, ext / 2 - 0.3, yb, ytop + 0.12, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
            ctx.glassPanels.push({ a, u, nn, s0: -ext / 2 + 5, s1: Lw + ext / 2 - 5, h: 0, y0: ytop + 0.12, y1: ytop + 1.1, level: L, part: 'exproof', stage: 'roof' });
          } else {
            batch.obox(meta, a, u, nn, -ext / 2 + 0.6, Lw + ext / 2 - 0.6, -ext / 2 + 0.3, ext / 2 - 0.3, yb, ytop + 0.35, { pn: facM, nn: facM, top: plain('#5b5f66', { metalness: 0.5, roughness: 0.4 }), end0: facM, end1: facM });
          }
        }
      }
    }
  }

  /** Stikliniai turėklai (atskiri, nes permatomi). */
  /* ---------- Turėklų stiliai (X / Išorė): p.exterior.railing = 'glass' (numatytasis) | 'steel' | 'wood' | 'cable'; p.exterior.railColor – hex ---------- */
  const RAIL_COL = { steel: '#2f3338', wood: '#8b6a45', cable: '#aeb3b8' };
  function drawRailStyle(b, meta, gp, style, color) {
    const col = color || RAIL_COL[style] || '#2f3338', wood = style === 'wood';
    const mat = wood ? plain(col, { roughness: 0.72 }) : MATS.metal(col), M5 = { pn: mat, nn: mat, end0: mat, end1: mat, top: mat, bot: mat };
    const len = gp.s1 - gp.s0, nseg = Math.max(1, Math.ceil(len / 120)), step = len / nseg, ps = wood ? 3.5 : 2.5;
    const topH = wood ? 4.5 : 3, yb = gp.y0, yt = gp.y1, yTop = yt + (wood ? 0.045 : 0.03);
    for (let i = 0; i <= nseg; i++) {
      const s = gp.s0 + i * step;
      b.obox(meta, gp.a, gp.u, gp.nn, s - ps, s + ps, gp.h - ps, gp.h + ps, yb, yTop, M5);
    }
    b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - (wood ? 4.5 : 3), gp.h + (wood ? 4.5 : 3), yt, yTop, M5);           // rankena
    if (style === 'cable') {
      for (let y = yb + 0.12; y < yt - 0.04; y += 0.09) b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 0.3, gp.h + 0.3, y, y + 0.006, M5);
      return;
    }
    b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 1.5, gp.h + 1.5, yb + 0.05, yb + 0.09, M5);                         // apatinė juosta
    const bw = wood ? 2.2 : 0.7, bd = wood ? 1.4 : 0.7, nb = Math.max(1, Math.ceil(len / 11.5)), bs = len / nb;
    for (let i = 1; i < nb; i++) {
      const s = gp.s0 + i * bs;
      if (Math.abs(((s - gp.s0) % step)) < bw + 1 || Math.abs(step - ((s - gp.s0) % step)) < bw + 1) continue;               // ne ant stulpo
      b.obox(meta, gp.a, gp.u, gp.nn, s - bw, s + bw, gp.h - bd, gp.h + bd, yb + 0.09, yt, M5);
    }
  }
  function buildGlassPanels(ctx) {
    const { root } = ctx;
    if (!ctx.glassPanels.length) return;
    const byKey = new Map();
    for (const gp of ctx.glassPanels) {
      const k = gp.level + '|' + gp.part;
      if (!byKey.has(k)) byKey.set(k, { b: new Batch(), gp });
      const { b } = byKey.get(k);
      const meta = { stage: gp.stage, level: gp.level, part: gp.part, shadow: false };
      const rs = (ctx.p.exterior || {}).railing;
      if (rs && rs !== 'glass') { drawRailStyle(b, { stage: gp.stage, level: gp.level, part: gp.part }, gp, rs, (ctx.p.exterior || {}).railColor); continue; }
      b.obox(meta, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 0.6, gp.h + 0.6, gp.y0, gp.y1, { pn: MATS.glass(), nn: MATS.glass() });
      const rail = MATS.metal('#5b5f66');
      const meta2 = { stage: gp.stage, level: gp.level, part: gp.part };
      b.obox(meta2, gp.a, gp.u, gp.nn, gp.s0, gp.s1, gp.h - 2.5, gp.h + 2.5, gp.y1, gp.y1 + 0.05, { pn: rail, nn: rail, top: rail, bot: rail, end0: rail, end1: rail });
    }
    for (const { b } of byKey.values()) b.build(root);
  }

  /* ================= Sklypas, žemė, tvora ================= */
  function fenceTex(style, color) {
    const key = 'fence|' + style + color;
    if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
    const S = 256, c = makeCanvas(S), x = c.getContext('2d');
    x.clearRect(0, 0, S, S);
    x.fillStyle = color;
    if (style === 'panel') {
      for (let i = 0; i <= 16; i++) x.fillRect((i * S) / 16 - 1.5, 0, 3, S);
      for (let j = 0; j <= 6; j++) x.fillRect(0, (j * S) / 6 - 2, S, 4);
    } else if (style === 'wood') {
      for (let i = 0; i < 8; i++) { x.fillStyle = shade(color, (i % 3 - 1) * 0.08); x.fillRect((i * S) / 8 + 3, 0, S / 8 - 6, S); }
    } else if (style === 'slat') {
      for (let j = 0; j < 12; j++) x.fillRect(0, (j * S) / 12 + 3, S, S / 12 - 7);
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    TEX_CACHE.set(key, t);
    return t;
  }

  /* ---------- Reljefo tinklelis ---------- */
  function terrainTicks(a0, a1, step, extra) {
    const n = Math.max(2, Math.round((a1 - a0) / step));
    const t = [];
    for (let i = 0; i <= n; i++) t.push(a0 + ((a1 - a0) * i) / n);
    (extra || []).forEach((v) => { if (v > a0 + 1 && v < a1 - 1) t.push(v); });
    t.sort((x, y) => x - y);
    return t.filter((v, i) => i === 0 || v - t[i - 1] > 0.5);
  }
  function outerTicks(lo, hi, plot) {
    const out = [];
    let d = 300;
    for (let v = lo - d; v > lo - 20000; v -= d, d *= 1.6) out.unshift(v);
    out.unshift(lo - 20000);
    const right = [];
    d = 300;
    for (let v = hi + d; v < hi + 20000; v += d, d *= 1.6) right.push(v);
    right.push(hi + 20000);
    return out.concat(plot, right);
  }
  function buildTerrain(ctx, S) {
    const { p, root } = ctx;
    const TR = N.Terrain;
    const r = TR ? TR.houseRect(p) : null;
    const flat = !TR || TR.isFlat(p);
    const step = Math.max(50, Math.max(S.w, S.d) / 140);
    const PR = r && TR.padRect(p);
    const ZS = (TR && TR.info(p).zones) || [];
    const zt = (k) => { const o = []; ZS.forEach((Z) => Z.pts.forEach((v) => o.push(v[k] - 1.5, v[k], v[k] + 1.5))); return o; };
    const ex = (lo, hi, plo, phi, k) => (r ? [plo - 1.5, plo, lo, hi, phi, phi + 1.5] : []).concat(zt(k));
    const polyPlot = N.siteIsPoly && N.siteIsPoly(p);
    const fine = flat && !polyPlot;
    const px = fine ? [S.x, S.x + S.w] : terrainTicks(S.x, S.x + S.w, polyPlot && flat ? Math.max(40, Math.max(S.w, S.d) / 160) : step, (r || ZS.length) && ex(r && r.x0, r && r.x1, PR && PR.x0, PR && PR.x1, 0));
    const py = fine ? [S.y, S.y + S.d] : terrainTicks(S.y, S.y + S.d, polyPlot && flat ? Math.max(40, Math.max(S.w, S.d) / 160) : step, (r || ZS.length) && ex(r && r.y0, r && r.y1, PR && PR.y0, PR && PR.y1, 1));
    const xs = outerTicks(S.x, S.x + S.w, px), ys = outerTicks(S.y, S.y + S.d, py);
    const nx = xs.length, ny = ys.length;
    const posA = [], uvA = [];
    const addV = (x, y, zf) => {
      const k = posA.length / 3;
      posA.push(M(x), flat ? TERRAIN_Y : M(zf ? zf([x, y]) : TR.ground(p, x, y)), M(y));
      uvA.push(M(x), -M(y));
      return k;
    };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) addV(xs[i], ys[j]);
    const SP = N.siteIsPoly && N.siteIsPoly(p) ? N.sitePolygon(p) : null;
    const inPlot = (i, j) => xs[i] >= S.x - 0.1 && xs[i + 1] <= S.x + S.w + 0.1 && ys[j] >= S.y - 0.1 && ys[j + 1] <= S.y + S.d + 0.1 &&
      (!SP || G.inPoly([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2], SP));
    // įstrižos sklypo ribos: langelį perkerta viena kraštinė → dalijame tiesiai per ribą (be „laiptelių“)
    const SPE = SP ? SP.map((a2, k) => {
      const b2 = SP[(k + 1) % SP.length], L = G.dist(a2, b2) || 1, n = [-(b2[1] - a2[1]) / L, (b2[0] - a2[0]) / L];
      const m = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2], s2 = G.inPoly([m[0] + n[0], m[1] + n[1]], SP) ? 1 : -1;
      return { a: a2, b: b2, f: (q) => s2 * ((q[0] - a2[0]) * n[0] + (q[1] - a2[1]) * n[1]), x0: Math.min(a2[0], b2[0]), x1: Math.max(a2[0], b2[0]), y0: Math.min(a2[1], b2[1]), y1: Math.max(a2[1], b2[1]) };
    }) : [];
    // lygintų zonų kraštai (CED-02): langelį perkerta viena kraštinė → dalijame, kraštinėje – laiptas (atraminė sienelė)
    const ZE = [];
    ZS.forEach((Z) => Z.pts.forEach((a2, k) => {
      const b2 = Z.pts[(k + 1) % Z.pts.length], L = G.dist(a2, b2) || 1, n = [-(b2[1] - a2[1]) / L, (b2[0] - a2[0]) / L];
      if (Math.abs(n[0]) < 1e-6 || Math.abs(n[1]) < 1e-6) return; // ašinės kraštinės sutampa su tinkleliu
      const m = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2], s2 = G.inPoly([m[0] + n[0], m[1] + n[1]], Z.pts) ? 1 : -1;
      const f = (q) => s2 * ((q[0] - a2[0]) * n[0] + (q[1] - a2[1]) * n[1]);
      ZE.push({ Z, f, no: [-s2 * n[0], -s2 * n[1]], x0: Math.min(a2[0], b2[0]), x1: Math.max(a2[0], b2[0]), y0: Math.min(a2[1], b2[1]), y1: Math.max(a2[1], b2[1]) });
    }));
    const segHitsRect = (e, x0, y0, x1, y1) => {
      if (e.x1 < x0 || e.x0 > x1 || e.y1 < y0 || e.y0 > y1) return false;
      const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(e.f);
      return Math.min(...c) < -0.01 && Math.max(...c) > 0.01;
    };
    const clipF = (P0, f) => {
      const o = [];
      for (let k = 0; k < P0.length; k++) {
        const A0 = P0[k], B0 = P0[(k + 1) % P0.length], fa = f(A0.q), fb = f(B0.q);
        if (fa >= 0) o.push(A0);
        if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb), q = [A0.q[0] + (B0.q[0] - A0.q[0]) * t, A0.q[1] + (B0.q[1] - A0.q[1]) * t]; o.push({ q, k: -1 }); }
      }
      return o;
    };
    const fan = (P0, out, zf) => {
      if (P0.length < 3) return;
      const ids = P0.map((v) => (v.k >= 0 ? v.k : addV(v.q[0], v.q[1], zf)));
      const cr = (P0[1].q[0] - P0[0].q[0]) * (P0[2].q[1] - P0[0].q[1]) - (P0[1].q[1] - P0[0].q[1]) * (P0[2].q[0] - P0[0].q[0]);
      for (let k = 1; k < P0.length - 1; k++) out.push(...(cr < 0 ? [ids[0], ids[k], ids[k + 1]] : [ids[0], ids[k + 1], ids[k]]));
    };
    const cut = r ? { x0: r.x0 - 60, x1: r.x1 + 60, y0: r.y0 - 60, y1: r.y1 + 60 } : null;
    const iPlot = [], iOut = [], iCut = [], iAll = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      const q = [a, c, b, b, c, d];
      const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
      const inCut = cut && cx > cut.x0 && cx < cut.x1 && cy > cut.y0 && cy < cut.y1;
      if (ZE.length) {
        const zh = ZE.filter((e) => segHitsRect(e, xs[i], ys[j], xs[i + 1], ys[j + 1]));
        if (zh.length === 1 && !(SP && SPE.some((e) => segHitsRect(e, xs[i], ys[j], xs[i + 1], ys[j + 1])))) {
          const e = zh[0], cell = [{ q: [xs[i], ys[j]], k: a }, { q: [xs[i + 1], ys[j]], k: b }, { q: [xs[i + 1], ys[j + 1]], k: d }, { q: [xs[i], ys[j + 1]], k: c }];
          const tq = [];
          fan(clipF(cell, e.f), tq, () => e.Z.z);
          fan(clipF(cell, (qq) => -e.f(qq)), tq, (qq) => TR.ground(p, qq[0] + e.no[0] * 2, qq[1] + e.no[1] * 2));
          iAll.push(...tq);
          if (inPlot(i, j)) { iPlot.push(...tq); if (!inCut) iCut.push(...tq); } else iOut.push(...tq);
          continue;
        }
      }
      if (SP && xs[i] >= S.x - 0.1 && xs[i + 1] <= S.x + S.w + 0.1 && ys[j] >= S.y - 0.1 && ys[j + 1] <= S.y + S.d + 0.1) {
        const hits = SPE.filter((e) => segHitsRect(e, xs[i], ys[j], xs[i + 1], ys[j + 1]));
        if (hits.length === 1) {
          const cell = [{ q: [xs[i], ys[j]], k: a }, { q: [xs[i + 1], ys[j]], k: b }, { q: [xs[i + 1], ys[j + 1]], k: d }, { q: [xs[i], ys[j + 1]], k: c }];
          const tIn = [], tOut = [];
          fan(clipF(cell, hits[0].f), tIn);
          fan(clipF(cell, (qq) => -hits[0].f(qq)), tOut);
          iAll.push(...tIn, ...tOut);
          iPlot.push(...tIn); iOut.push(...tOut);
          if (!inCut) iCut.push(...tIn);
          continue;
        }
      }
      iAll.push(...q);
      if (inPlot(i, j)) {
        iPlot.push(...q);
        if (!inCut) iCut.push(...q);
      } else iOut.push(...q);
    }
    const P = new T.BufferAttribute(new Float32Array(posA), 3), UV = new T.BufferAttribute(new Float32Array(uvA), 2);
    const full = new T.BufferGeometry();
    full.setAttribute('position', P); full.setIndex(iAll); full.computeVertexNormals();
    const NOR = full.getAttribute('normal');
    full.dispose();
    const mk = (idx, mat, part) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', P); g.setAttribute('normal', NOR); g.setAttribute('uv', UV); g.setIndex(idx);
      g.computeBoundingSphere();
      const m = new T.Mesh(g, mat);
      m.receiveShadow = true;
      Object.assign(m.userData, { stage: 'ground', part, disposable: true });
      root.add(m);
      return m;
    };
    ctx.terrain = mk(iOut, matOf('terrain-grass'), 'terrain');
    ctx.terrainPlot = mk(iPlot, matOf('site-grass'), 'terrain');
    const hasBase = p.levels.some((l) => l.idx < 0 && N.levelPolys(p, l.idx).length);
    if (hasBase && cut) {
      ctx.terrainCut = mk(iCut, matOf('site-grass'), 'terraincut');
      ctx.terrainCut.visible = false;
    }
  }

  function buildSite(ctx) {
    const { p, root } = ctx;
    const s = p.site || {};
    const S = N.Terrain ? N.Terrain.siteOf(p) : { x: s.x != null ? s.x : -900, y: s.y != null ? s.y : -700, w: s.w || 3000, d: s.d || 2400 };
    const plot = N.sitePolygon ? N.sitePolygon(p) : G.rectPts(S.x, S.y, S.w, S.d);
    buildTerrain(ctx, S);
    const gy = (x, y) => GY(p, x, y);

    // atraminės sienutės
    if (N.Terrain) {
      const rw = N.Terrain.retainingWalls(p);
      if (rw.length) {
        const b = new Batch();
        const meta = { stage: 'landscape', level: 0, part: 'retain' };
        const cm = matOf('raw-concrete');
        for (const w of rw) {
          const L = G.dist(w.a, w.b); if (L < 1) continue;
          const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], n = [-u[1], u[0]];
          // išorė – toliau nuo namo
          // storis – aukštesnėje (laikomo grunto) pusėje
          const sg = w.n ? (w.n[0] * n[0] + w.n[1] * n[1] > 0 ? 1 : -1) : 1;
          b.obox(meta, w.a, u, n, -1, L + 1, sg > 0 ? 0 : -22, sg > 0 ? 22 : 0, M(Math.min(...w.bot)) - 0.1, M(Math.max(...w.top)) + 0.08, { pn: cm, nn: cm, top: cm, end0: cm, end1: cm });
        }
        b.build(root);
      }
    }
    buildStreet(ctx, S);
    buildNeighbors(ctx, S);

    // tvora
    const F = N.FENCES[s.fence] || null;
    if (!F || !F.style) return;
    // vartų vieta
    let gate = null;
    const drv = p.rooms.find((r) => r.type === 'driveway');
    if (N.Core && N.Core.site) gate = N.Core.site.gatePoint(p); // V2-E8: ta pati vartų vieta kaip sąmatos tvoros stulpams (core/site.js)
    else if (drv) gate = G.centroid(drv.pts);
    else {
      const g0 = N.levelGeom(p, 0);
      const ed = g0.openings.find((at) => at.wall && at.o.kind === 'door' && N.DOOR_TYPES[at.o.cat] && N.DOOR_TYPES[at.o.cat].ext);
      if (ed) gate = [ed.o.x, ed.o.y];
      else { const bb = N.houseBBox(p); gate = [(bb.x0 + bb.x1) / 2, bb.y1]; }
    }
    // artimiausia kraštinė
    let best = null;
    for (let i = 0; i < plot.length; i++) {
      const a = plot[i], b = plot[(i + 1) % plot.length];
      const pr = G.proj(a, b, gate);
      if (!best || pr.d < best.d) best = { i, pr, d: pr.d };
    }
    const fh = s.fenceH ? M(s.fenceH) : 1.5;
    const b = new Batch();
    const meta = { stage: 'landscape', level: 0, part: 'fence' };
    const postM = plain(F.color, { roughness: 0.5, metalness: F.style === 'wood' ? 0 : 0.4 });
    const panels = [];
    for (let i = 0; i < plot.length; i++) {
      const a = plot[i], c = plot[(i + 1) % plot.length];
      if (G.dist(a, c) < 5) continue;
      const Lw = G.dist(a, c), u = [(c[0] - a[0]) / Lw, (c[1] - a[1]) / Lw], nn = [-u[1], u[0]];
      const at = (sx2) => [a[0] + u[0] * sx2, a[1] + u[1] * sx2];
      const spans = [];
      if (best && best.i === i) {
        const gc = best.pr.tc * Lw;
        const g0 = Math.max(0, gc - 220), g1 = Math.min(Lw, gc + 220);
        if (g0 > 1) spans.push([0, g0]);
        if (g1 < Lw - 1) spans.push([g1, Lw]);
        for (const gs of [g0, g1]) { const q = at(gs), y0 = gy(q[0], q[1]); b.obox(meta, a, u, nn, gs - 8, gs + 8, -8, 8, y0 - 0.1, y0 + fh + 0.15, { pn: postM, nn: postM, end0: postM, end1: postM, top: postM }); }
      } else spans.push([0, Lw]);
      for (const [s0, s1] of spans) {
        const n = Math.max(1, Math.round((s1 - s0) / 250));
        const st = [];
        for (let k = 0; k <= n; k++) { const ps = s0 + ((s1 - s0) * k) / n; const q = at(ps); st.push([ps, gy(q[0], q[1])]); }
        if (F.style === 'hedge') {
          const lm = MATS.leaf('#4f7a3a'), lt = MATS.leaf('#5a8742');
          for (let k = 0; k < n; k++) {
            const y0 = Math.min(st[k][1], st[k + 1][1]) - 0.15, y1 = Math.max(st[k][1], st[k + 1][1]) + fh;
            b.obox(meta, a, u, nn, st[k][0] - 2, st[k + 1][0] + 2, -35, 35, y0, y1, { pn: lm, nn: lm, top: lt, end0: lm, end1: lm });
          }
          continue;
        }
        for (const [ps, y0] of st) b.obox(meta, a, u, nn, ps - 4, ps + 4, -4, 4, y0 - 0.1, y0 + fh + 0.05, { pn: postM, nn: postM, end0: postM, end1: postM, top: postM });
        for (let k = 0; k < n; k++) panels.push({ a, u, s0: st[k][0], s1: st[k + 1][0], y0: st[k][1], y1: st[k + 1][1] });
      }
    }
    b.build(root);
    if (panels.length && F.style !== 'hedge') {
      const tex = fenceTex(F.style, F.color).clone();
      tex.needsUpdate = true;
      tex.repeat.set(1 / 2.5, 1 / fh);
      const pm = new T.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6, metalness: F.style === 'wood' ? 0 : 0.3 });
      const pb = new Batch();
      for (const pn of panels) {
        const P = (s2, y) => new T.Vector3(M(pn.a[0] + pn.u[0] * s2), y, M(pn.a[1] + pn.u[1] * s2));
        const lo = Math.min(pn.y0, pn.y1);
        pb.poly(meta, pm, [P(pn.s0, pn.y0 + 0.05), P(pn.s1, pn.y1 + 0.05), P(pn.s1, pn.y1 + fh), P(pn.s0, pn.y0 + fh)], null, new T.Vector3(0, lo + 0.05, 0));
      }
      pb.build(root);
      ctx.ownMats.push(pm);
    }
  }

  /** Gatvė su šaligatviu už sklypo ribos. */
  function buildStreet(ctx, S) {
    const { p, root } = ctx;
    const side = p.site && p.site.street;
    if (!side) return;
    const b = new Batch();
    const meta = { stage: 'ground', level: 0, part: 'street', shadow: false };
    const asph = plain('#45484c', { roughness: 0.95 });
    const walk = matOf('out-slabs');
    const curb = plain('#b9b6ae', { roughness: 0.8 });
    // kraštinė ir kryptis į išorę
    let E = { S: [[S.x, S.y + S.d], [1, 0], [0, 1], S.w], N: [[S.x, S.y], [1, 0], [0, -1], S.w], W: [[S.x, S.y], [0, 1], [-1, 0], S.d], E: [[S.x + S.w, S.y], [0, 1], [1, 0], S.d] }[side];
    // įkeltos sklypo ribos (daugiakampis): gatvė – palei kraštą, atsuktą į gatvės pusę (kaip plane, siteui.js)
    if (N.siteIsPoly && N.siteIsPoly(p)) {
      const poly = N.sitePolygon(p), want = E[2];
      const c = poly.reduce((m, q) => [m[0] + q[0] / poly.length, m[1] + q[1] / poly.length], [0, 0]);
      let best = null;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]);
        if (L < 100) continue;
        const u = [(q[0] - a[0]) / L, (q[1] - a[1]) / L];
        let n = [-u[1], u[0]];
        if (((a[0] + q[0]) / 2 - c[0]) * n[0] + ((a[1] + q[1]) / 2 - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
        const sc = n[0] * want[0] + n[1] * want[1] + L / 1e6;
        if (!best || sc > best[4]) best = [a, u, n, L, sc];
      }
      if (best && best[4] > 0.3) E = best;
    }
    const [o, u, n, L] = E;
    const ext = 3000;
    const gyE = (t) => GY(p, o[0] + u[0] * N.clamp(t, 0, L), o[1] + u[1] * N.clamp(t, 0, L));
    const strip = (d0, d1, lift, mat) => {
      const st = 200;
      for (let t = -ext; t < L + ext; t += st) {
        const t1 = Math.min(L + ext, t + st);
        const Pq = (tt, d) => new T.Vector3(M(o[0] + u[0] * tt + n[0] * d), gyE(tt) + lift, M(o[1] + u[1] * tt + n[1] * d));
        b.poly(meta, mat, [Pq(t, d0), Pq(t1, d0), Pq(t1, d1), Pq(t, d1)], UP);
      }
    };
    strip(10, 210, 0.1, walk);
    strip(210, 225, 0.12, curb);
    strip(225, 925, 0.025, asph);
    // juostos ženklinimas
    const lineM = plain('#f2f0e8', { roughness: 0.6 });
    for (let t = -ext; t < L + ext; t += 600) {
      const Pq = (tt, d) => new T.Vector3(M(o[0] + u[0] * tt + n[0] * d), gyE(tt) + 0.032, M(o[1] + u[1] * tt + n[1] * d));
      b.poly(meta, lineM, [Pq(t, 569), Pq(t + 300, 569), Pq(t + 300, 581), Pq(t, 581)], UP);
    }
    b.build(root);
  }

  /** Kaimyninių namų tūriai kontekstui. */
  function buildNeighbors(ctx, S) {
    const { p, root } = ctx;
    if (!p.site || !p.site.neighbors) return;
    const side = p.site.street || 'S';
    const b = new Batch();
    const meta = { stage: 'ground', level: 0, part: 'neighbors' };
    const wallM = plain('#c9c6bf', { roughness: 0.9 }), roofM = plain('#7c7f84', { roughness: 0.8 });
    const spots = [];
    const cx = S.x + S.w / 2, cy = S.y + S.d / 2;
    if (side === 'S' || side === 'N') {
      spots.push([S.x - 1100, cy, 'y'], [S.x + S.w + 1100, cy, 'y'], [cx, side === 'S' ? S.y - 1100 : S.y + S.d + 1100, 'x']);
    } else spots.push([cx, S.y - 1100, 'x'], [cx, S.y + S.d + 1100, 'x'], [side === 'E' ? S.x - 1100 : S.x + S.w + 1100, cy, 'y']);
    for (const [x, y, ax] of spots) {
      const w = ax === 'x' ? 1200 : 900, d = ax === 'x' ? 900 : 1200;
      const y0 = GY(p, x, y) - 0.2, y1 = y0 + 3.2;
      const pts = G.rectPts(x - w / 2, y - d / 2, w, d);
      for (let i = 0; i < 4; i++) {
        const a = pts[i], c = pts[(i + 1) % 4];
        const L = G.dist(a, c), u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], nn = [-u[1], u[0]];
        b.obox(meta, a, u, nn, 0, L, -1, 1, y0, y1, { pn: wallM, nn: wallM });
      }
      // dvišlaitis stogas išilgai ilgesnės ašies
      const yr = y1 + 2.4, o = 40;
      const V = (px, py, yy) => new T.Vector3(M(px), yy, M(py));
      if (w >= d) {
        b.poly(meta, roofM, [V(x - w / 2 - o, y - d / 2 - o, y1 - 0.2), V(x + w / 2 + o, y - d / 2 - o, y1 - 0.2), V(x + w / 2 + o, y, yr), V(x - w / 2 - o, y, yr)], UP);
        b.poly(meta, roofM, [V(x - w / 2 - o, y + d / 2 + o, y1 - 0.2), V(x + w / 2 + o, y + d / 2 + o, y1 - 0.2), V(x + w / 2 + o, y, yr), V(x - w / 2 - o, y, yr)], UP);
        b.poly(meta, wallM, [V(x - w / 2, y - d / 2, y1), V(x - w / 2, y + d / 2, y1), V(x - w / 2, y, yr - 0.15)], null);
        b.poly(meta, wallM, [V(x + w / 2, y - d / 2, y1), V(x + w / 2, y + d / 2, y1), V(x + w / 2, y, yr - 0.15)], null);
      } else {
        b.poly(meta, roofM, [V(x - w / 2 - o, y - d / 2 - o, y1 - 0.2), V(x - w / 2 - o, y + d / 2 + o, y1 - 0.2), V(x, y + d / 2 + o, yr), V(x, y - d / 2 - o, yr)], UP);
        b.poly(meta, roofM, [V(x + w / 2 + o, y - d / 2 - o, y1 - 0.2), V(x + w / 2 + o, y + d / 2 + o, y1 - 0.2), V(x, y + d / 2 + o, yr), V(x, y - d / 2 - o, yr)], UP);
        b.poly(meta, wallM, [V(x - w / 2, y - d / 2, y1), V(x + w / 2, y - d / 2, y1), V(x, y - d / 2, yr - 0.15)], null);
        b.poly(meta, wallM, [V(x - w / 2, y + d / 2, y1), V(x + w / 2, y + d / 2, y1), V(x, y + d / 2, yr - 0.15)], null);
      }
    }
    b.build(root);
  }

  /** Statybų pradžios žymėjimas (tik simuliacijoje prieš pamatus). */
  function buildPrep(ctx) {
    const { p, root } = ctx;
    const loops = N.levelGeom(p, 0).loops;
    if (!loops.length) return;
    const pts = [];
    const b = new Batch();
    const meta = { stage: 'prep', level: 0, part: 'prep' };
    const stake = plain('#c8a06a');
    for (const loop of loops) {
      for (let i = 0; i < loop.length; i++) {
        const a = loop[i], c = loop[(i + 1) % loop.length];
        pts.push(new T.Vector3(M(a[0]), TERRAIN_Y + 0.35, M(a[1])), new T.Vector3(M(c[0]), TERRAIN_Y + 0.35, M(c[1])));
        b.obox(meta, a, [1, 0], [0, 1], -3, 3, -3, 3, TERRAIN_Y, TERRAIN_Y + 0.45, { pn: stake, nn: stake, end0: stake, end1: stake, top: stake });
      }
      const pp = loop.map((q) => [q[0], q[1]]);
      const dirt = new T.Mesh(flatGeo(pp.map((q, i) => q), TERRAIN_Y + 0.01), plain('#7a6448', { roughness: 1 }));
      Object.assign(dirt.userData, meta, { disposable: true });
      dirt.receiveShadow = true;
      root.add(dirt);
    }
    b.build(root);
    const lg = new T.BufferGeometry().setFromPoints(pts);
    const line = new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#ff5a1f' }));
    Object.assign(line.userData, meta, { disposable: true });
    root.add(line);
  }

  /* ================= Baldai (procedūriniai modeliai) =================
     Vietinė sistema: plotis w išilgai x (−w/2..w/2), gylis d išilgai z (−d/2 – nugara, +d/2 – priekis),
     aukštis nuo y=0. Matmenys metrais. Plano rot=0: nugara viršuje (−y), priekis žemyn (+y). */
  const GEO = new Map();
  /** BoxGeometry UV – metrais (kaip pastatų paviršiai: tekstūros `repeat` = 1/pasaulio dydis), kad medienos/audinio raštas visur turėtų tikrą mastelį. */
  function uvMetres(g, w, h, d, sx, sy, sz) {
    const uv = g.attributes.uv;
    const faces = [[(sz + 1) * (sy + 1), d, h], [(sz + 1) * (sy + 1), d, h], [(sx + 1) * (sz + 1), w, d], [(sx + 1) * (sz + 1), w, d], [(sx + 1) * (sy + 1), w, h], [(sx + 1) * (sy + 1), w, h]];
    let o = 0;
    // rašto kryptis – išilgai ilgesnės paviršiaus kraštinės (durų plokštės – vertikaliai, stalviršiai – išilgai)
    for (const [n, fu, fv] of faces) { const sw = fv > fu * 1.02; for (let i = o; i < o + n; i++) { const a = uv.getX(i), b = uv.getY(i); if (sw) uv.setXY(i, b * fv, a * fu); else uv.setXY(i, a * fu, b * fv); } o += n; }
    return g;
  }
  // Mažos detalės lygis (LOD): statant „paprastą“ modelio variantą (toli nuo kameros) – be nuožulnų, rečiau suskaidyti apvalumai
  let LOW = false;
  /** Dėžė su nuožulniomis (apvaliomis) briaunomis: paviršiaus tinklelis su sustojimais briaunos juostoje, viršūnės projektuojamos
      ant „vidinės dėžės + r spindulio“; normalės analitinės (švelnus atspindys briaunoje). m – segmentų skaičius ketvirtyje (1 arba 2). */
  function rboxGeo(w, h, d, r, m) {
    r = Math.max(0.001, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
    m = LOW ? 1 : m || (r >= 0.012 ? 2 : 1);
    const k = 'rb|' + w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3) + '|' + r.toFixed(3) + '|' + m;
    if (GEO.has(k)) return GEO.get(k);
    // sustojimai nuo briaunos: 0 (45°), kampų tan, r (0°) – ašyje [−L/2, ..., +L/2]
    const offs = m === 2 ? [0, r * (1 - Math.tan(Math.PI / 8)), r] : [0, r];
    const stops = (L) => { const a = offs.map((o) => -L / 2 + o), b = offs.slice().reverse().map((o) => L / 2 - o); return a.concat(b); };
    const g = new T.BoxGeometry(w, h, d, offs.length * 2 - 1, offs.length * 2 - 1, offs.length * 2 - 1);
    const pos = g.attributes.position, nor = g.attributes.normal;
    const sx = stops(w), sy = stops(h), sz = stops(d), nn = offs.length * 2;
    // BoxGeometry viršūnės sugeneruotos tolygiai – žemiau pagal vietą perskaičiuojame į sustojimus
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    const snap = (v, arr, L) => { const f = (v + L / 2) / L * (nn - 1); const i = Math.round(f); return arr[Math.max(0, Math.min(nn - 1, i))]; };
    const v = new T.Vector3(), inner = new T.Vector3(), dir = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const fx = Math.abs(Math.abs(v.x) - w / 2) < 1e-6, fy = Math.abs(Math.abs(v.y) - h / 2) < 1e-6, fz = Math.abs(Math.abs(v.z) - d / 2) < 1e-6;
      // koordinatės kitose ašyse (ne paviršiaus) – priskiriamos sustojimui; paviršiaus ašis lieka ant dėžės sienelės
      if (!fx) v.x = snap(v.x, sx, w);
      if (!fy) v.y = snap(v.y, sy, h);
      if (!fz) v.z = snap(v.z, sz, d);
      inner.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
      dir.copy(v).sub(inner);
      if (dir.lengthSq() > 1e-12) { dir.normalize(); v.copy(inner).addScaledVector(dir, r); nor.setXYZ(i, dir.x, dir.y, dir.z); }
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    uvMetres(g, w, h, d, offs.length * 2 - 1, offs.length * 2 - 1, offs.length * 2 - 1);
    GEO.set(k, g);
    return g;
  }
  /** Automatinė nuožula bx() dėžėms: ≥2 cm storio, ≥8 cm ilgio; spindulys ~3,5 mm (ne daugiau kaip 22 % mažiausio matmens). */
  const bevGeo = (w, h, d) => {
    const mn = Math.min(w, h, d), mx = Math.max(w, h, d);
    if (LOW || mn < 0.02 || mx < 0.08) return null;
    return rboxGeo(w, h, d, Math.min(0.0035, mn * 0.22), 1);
  };
  function boxGeo(w, h, d) {
    const k = 'b|' + w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3);
    if (!GEO.has(k)) GEO.set(k, uvMetres(new T.BoxGeometry(Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3)), Math.max(w, 1e-3), Math.max(h, 1e-3), Math.max(d, 1e-3), 1, 1, 1));
    return GEO.get(k);
  }
  function cylGeo(rt, rb, h, seg = 16, open = false) {
    if (LOW) seg = Math.max(6, seg >> 1);
    const k = 'c|' + rt.toFixed(3) + '|' + rb.toFixed(3) + '|' + h.toFixed(3) + '|' + seg + open;
    if (!GEO.has(k)) GEO.set(k, new T.CylinderGeometry(rt, rb, h, seg, 1, open));
    return GEO.get(k);
  }
  // pagalbininkai: dėžė pagal kampus
  const bx = (g, m, x0, y0, z0, x1, y1, z1) => { const o = new T.Mesh(bevGeo(x1 - x0, y1 - y0, z1 - z0) || boxGeo(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const rb = (g, m, x0, y0, z0, x1, y1, z1, r) => { const o = new T.Mesh(rboxGeo(x1 - x0, y1 - y0, z1 - z0, r), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o; };
  const cy = (g, m, x, y0, z, r, h, rt, seg) => { const o = new T.Mesh(cylGeo(rt != null ? rt : r, r, h, seg || 16), m); o.position.set(x, y0 + h / 2, z); g.add(o); return o; };
  const sp = (g, m, x, y, z, r, sx = 1, sy = 1, sz = 1, det = 1) => {
    if (LOW && det > 0) det = det - 1;
    const k = 'ico|' + det;
    if (!GEO.has(k)) GEO.set(k, new T.IcosahedronGeometry(1, det));
    const o = new T.Mesh(GEO.get(k), m); o.position.set(x, y, z); o.scale.set(r * sx, r * sy, r * sz); g.add(o); return o;
  };
  const sph = (g, m, x, y, z, r, sx = 1, sy = 1, sz = 1) => {
    const sk = LOW ? 'sphL' : 'sph';
    if (!GEO.has(sk)) GEO.set(sk, LOW ? new T.SphereGeometry(1, 10, 7) : new T.SphereGeometry(1, 20, 14));
    const o = new T.Mesh(GEO.get(sk), m); o.position.set(x, y, z); o.scale.set(r * sx, r * sy, r * sz); g.add(o); return o;
  };
  const legs4 = (g, m, w, d, h, inset = 0.05, r = 0.018) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, m, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), r, h, r * 0.8, 8);
  };
  const isLight = (c) => lum(c) > 0.6;
  const darkOf = (c) => '#' + hexToRgb(c).map((v) => Math.round(v * 0.75).toString(16).padStart(2, '0')).join('');

  /** Minkštų baldų blokas: sėdimoji dalis su atlošais ir porankiais. */
  function seatBlock(g, fab, x0, x1, z0, z1, o) {
    const leg = MATS.black();
    const baseTop = 0.24, seatH = 0.44, H = o.h || 0.85, armH = 0.62, at = 0.17, bt = 0.2;
    rb(g, fab, x0, 0.07, z0, x1, baseTop + 0.04, z1, 0.03);
    let sx0 = x0, sx1 = x1, sz0 = z0, sz1 = z1;
    for (const e of o.backs || []) {
      if (e === '-z') { rb(g, fab, x0, 0.2, z0, x1, H, z0 + bt, 0.06); sz0 = z0 + bt; }
      if (e === '+z') { rb(g, fab, x0, 0.2, z1 - bt, x1, H, z1, 0.06); sz1 = z1 - bt; }
      if (e === '-x') { rb(g, fab, x0, 0.2, z0, x0 + bt, H, z1, 0.06); sx0 = x0 + bt; }
      if (e === '+x') { rb(g, fab, x1 - bt, 0.2, z0, x1, H, z1, 0.06); sx1 = x1 - bt; }
    }
    for (const e of o.arms || []) {
      if (e === '-x') { rb(g, fab, x0, 0.07, z0, x0 + at, armH, z1, 0.06); sx0 = Math.max(sx0, x0 + at); }
      if (e === '+x') { rb(g, fab, x1 - at, 0.07, z0, x1, armH, z1, 0.06); sx1 = Math.min(sx1, x1 - at); }
      if (e === '+z') { rb(g, fab, x0, 0.07, z1 - at, x1, armH, z1, 0.06); sz1 = Math.min(sz1, z1 - at); }
      if (e === '-z') { rb(g, fab, x0, 0.07, z0, x1, armH, z0 + at, 0.06); sz0 = Math.max(sz0, z0 + at); }
    }
    const alongX = sx1 - sx0 >= sz1 - sz0;
    const len = alongX ? sx1 - sx0 : sz1 - sz0;
    const n = Math.max(1, Math.round(len / 0.65));
    for (let i = 0; i < n; i++) {
      if (alongX) { const a = sx0 + (len * i) / n, b = sx0 + (len * (i + 1)) / n; rb(g, fab, a + 0.005, baseTop, sz0, b - 0.005, seatH, sz1 - 0.01, 0.07); }
      else { const a = sz0 + (len * i) / n, b = sz0 + (len * (i + 1)) / n; rb(g, fab, sx0, baseTop, a + 0.005, sx1 - 0.01, seatH, b - 0.005, 0.07); }
    }
    // atlošo pagalvėlės
    for (const e of o.backs || []) {
      if (e === '-z' || e === '+z') {
        const m = Math.max(1, Math.round((sx1 - sx0) / 0.65));
        for (let i = 0; i < m; i++) {
          const a = sx0 + ((sx1 - sx0) * i) / m, b = sx0 + ((sx1 - sx0) * (i + 1)) / m;
          const zz = e === '-z' ? [sz0, sz0 + 0.17] : [sz1 - 0.17, sz1];
          rb(g, fab, a + 0.01, seatH, zz[0], b - 0.01, H - 0.04, zz[1], 0.07);
        }
      } else {
        const m = Math.max(1, Math.round((sz1 - sz0) / 0.65));
        for (let i = 0; i < m; i++) {
          const a = sz0 + ((sz1 - sz0) * i) / m, b = sz0 + ((sz1 - sz0) * (i + 1)) / m;
          const xx = e === '-x' ? [sx0, sx0 + 0.17] : [sx1 - 0.17, sx1];
          rb(g, fab, xx[0], seatH, a + 0.01, xx[1], H - 0.04, b - 0.01, 0.07);
        }
      }
    }
    for (const [lx, lz] of [[x0 + 0.06, z0 + 0.06], [x1 - 0.06, z0 + 0.06], [x0 + 0.06, z1 - 0.06], [x1 - 0.06, z1 - 0.06]]) cy(g, leg, lx, 0, lz, 0.02, 0.07, 0.015, 8);
  }

  function chairInto(g, m, x, z, ry, seatM) {
    const c = new T.Group();
    const s = seatM || m;
    rb(c, s, -0.22, 0.43, -0.22, 0.22, 0.48, 0.22, 0.02);
    rb(c, s, -0.21, 0.5, -0.24, 0.21, 0.88, -0.2, 0.02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(c, m, sx * 0.19, 0, sz * 0.19, 0.016, 0.43, 0.013, 8);
    c.position.set(x, 0, z); c.rotation.y = ry;
    g.add(c);
  }
  function officeChair(g, x, z, ry, col) {
    const c = new T.Group();
    const bk = MATS.black(), fab = MATS.fabric(col || '#3a3d42');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = bx(c, bk, -0.015, 0.05, 0, 0.015, 0.08, 0.3);
      const pv = new T.Group(); pv.add(leg); pv.rotation.y = a; c.add(pv);
      sph(c, bk, Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3, 0.03);
    }
    cy(c, MATS.chrome(), 0, 0.08, 0, 0.025, 0.36);
    rb(c, fab, -0.25, 0.44, -0.24, 0.25, 0.52, 0.24, 0.04);
    rb(c, fab, -0.23, 0.58, -0.3, 0.23, 1.08, -0.24, 0.05);
    bx(c, bk, -0.02, 0.5, -0.27, 0.02, 0.6, -0.22);
    for (const sx of [-1, 1]) { bx(c, bk, sx * 0.26 - 0.015, 0.52, -0.05, sx * 0.26 + 0.015, 0.68, 0.0); rb(c, bk, sx * 0.26 - 0.03, 0.68, -0.15, sx * 0.26 + 0.03, 0.71, 0.08, 0.01); }
    c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  }
  function lampSmall(g, x, y, z) {
    cy(g, MATS.metal('#c9a35a'), x, y, z, 0.06, 0.02);
    cy(g, MATS.metal('#c9a35a'), x, y + 0.02, z, 0.008, 0.25);
    cy(g, MATS.glow('#fff1d0'), x, y + 0.22, z, 0.12, 0.16, 0.08, 18);
  }
  /** Spintelių durelės. fm – durelių medžiaga: tada kiekvienos durelės – atskira užapvalinta plokštė su siūle; be fm – tik siūlės ir rankenos (senas būdas). */
  function cabinetFronts(g, x0, x1, y0, y1, zf, n, handleM, gapM, vertical = true, fm = null) {
    const th = fm ? 0.018 : 0, hz = zf + th;
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      bx(g, gapM, x - 0.002, y0 + 0.01, zf, x + 0.002, y1 - 0.01, zf + 0.004);
    }
    const dw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const cx = x0 + ((x1 - x0) * (i + 0.5)) / n;
      if (fm) rb(g, fm, x0 + dw * i + 0.0015, y0 + 0.0015, zf, x0 + dw * (i + 1) - 0.0015, y1 - 0.0015, zf + th, 0.004);
      if (vertical) bx(g, handleM, cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.05) - 0.006, y0 + (y1 - y0) * 0.35, hz, cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.05) + 0.006, y0 + (y1 - y0) * 0.65, hz + 0.025);
      else bx(g, handleM, cx - 0.08, y1 - 0.05, hz, cx + 0.08, y1 - 0.04, hz + 0.025);
    }
  }

  const FURN = {
    sofa: (g, w, d, h, c, def, it) => { seatBlock(g, MATS.fabric(c), -w / 2, w / 2, -d / 2, d / 2, { backs: ['-z'], arms: ['-x', '+x'], h }); if (it && it.pillows) pillows(g, w, d, it.pillows, c); },
    sofaL: (g, w, d, h, c) => {
      const f = MATS.fabric(c), dd = Math.min(0.95, d / 2);
      seatBlock(g, f, -w / 2, w / 2, -d / 2, -d / 2 + dd, { backs: ['-z', '+x'], arms: ['-x'], h });
      seatBlock(g, f, w / 2 - dd, w / 2, -d / 2 + dd, d / 2, { backs: ['+x'], arms: ['+z'], h });
    },
    sofaU: (g, w, d, h, c) => {
      const f = MATS.fabric(c), dd = Math.min(0.95, d / 2);
      seatBlock(g, f, -w / 2, w / 2, -d / 2, -d / 2 + dd, { backs: ['-z', '-x', '+x'], h });
      seatBlock(g, f, -w / 2, -w / 2 + dd, -d / 2 + dd, d / 2, { backs: ['-x'], arms: ['+z'], h });
      seatBlock(g, f, w / 2 - dd, w / 2, -d / 2 + dd, d / 2, { backs: ['+x'], arms: ['+z'], h });
    },
    armchair: (g, w, d, h, c) => seatBlock(g, MATS.fabric(c), -w / 2, w / 2, -d / 2, d / 2, { backs: ['-z'], arms: ['-x', '+x'], h }),
    table: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.01);
      bx(g, m, -w / 2 + 0.04, 0.06, -d / 2 + 0.04, w / 2 - 0.04, 0.08, d / 2 - 0.04);
      legs4(g, MATS.black(), w, d, h - 0.04, 0.06, 0.015);
    },
    roundTable: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const t = cy(g, m, 0, h - 0.035, 0, w / 2, 0.035, w / 2, 40); t.scale.z = d / w;
      cy(g, MATS.black(), 0, 0, 0, 0.04, h - 0.035);
      cy(g, MATS.black(), 0, 0, 0, Math.min(w, d) * 0.3, 0.02, null, 30);
    },
    tvUnit: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.08, -d / 2, w / 2, h, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.08, h, d / 2, Math.max(2, Math.round(w / 0.6)), MATS.black(), plain('#1d1d1f'), false);
      legs4(g, MATS.black(), w, d, 0.08, 0.06, 0.012);
      const tw = Math.min(1.45, w * 0.75), th = tw * 0.575;
      bx(g, MATS.black(), -0.15, h, -0.08, 0.15, h + 0.015, 0.06);
      bx(g, MATS.black(), -0.03, h, -0.03, 0.03, h + 0.1, 0.0);
      bx(g, MATS.black(), -tw / 2, h + 0.08, -0.04, tw / 2, h + 0.08 + th, -0.01);
      bx(g, MATS.screen(), -tw / 2 + 0.01, h + 0.09, -0.01, tw / 2 - 0.01, h + 0.07 + th, -0.005);
    },
    shelf: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0, -d / 2, -w / 2 + 0.025, h, d / 2);
      bx(g, m, w / 2 - 0.025, 0, -d / 2, w / 2, h, d / 2);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.01);
      const n = Math.max(3, Math.round(h / 0.38));
      const R = rng(hashStr('books' + w + h));
      const cols = ['#7a2a22', '#1f3a5f', '#d9b26a', '#3d5446', '#e9e6df', '#2b2b2c', '#b0623f', '#8c8f94'];
      for (let i = 0; i <= n; i++) {
        const y = (h * i) / n;
        bx(g, m, -w / 2, Math.max(0, y - 0.025), -d / 2, w / 2, Math.max(0.025, y), d / 2);
        if (i < n && h > 0.8) {
          let x = -w / 2 + 0.04;
          while (x < w / 2 - 0.1) {
            const bw = 0.02 + R() * 0.035, bh = (h / n) * (0.55 + R() * 0.3);
            if (R() > 0.15) bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.8 }), x, y, -d / 2 + 0.03, x + bw, y + bh, d / 2 - 0.04);
            x += bw + 0.003;
            if (R() > 0.85) x += 0.12;
          }
        }
      }
    },
    fireplace: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.9 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.black(), -w * 0.32, 0.2, d / 2 - 0.25, w * 0.32, h * 0.62, d / 2 + 0.005);
      bx(g, MATS.glow('#ff9a3c'), -w * 0.22, 0.24, d / 2 - 0.2, w * 0.22, 0.34, d / 2 - 0.1);
      bx(g, MATS.glass(), -w * 0.32, 0.2, d / 2 + 0.006, w * 0.32, h * 0.62, d / 2 + 0.01);
      bx(g, MATS.wood('#6e4a32'), -w / 2 - 0.04, h, -d / 2, w / 2 + 0.04, h + 0.06, d / 2 + 0.04);
      bx(g, m, -w * 0.3, h + 0.06, -d / 2, w * 0.3, 2.7, d / 2 - 0.15);
    },
    piano: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.15 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.3);
      bx(g, m, -w / 2, 0.62, -d / 2, w / 2, 0.75, d / 2 - 0.05);
      bx(g, plain('#f6f5f0', { roughness: 0.3 }), -w / 2 + 0.06, 0.75, -d / 2 + 0.32, w / 2 - 0.06, 0.77, d / 2 - 0.08);
      for (let i = 0; i < 36; i++) { if ([1, 4, 8].includes(i % 7) || i % 7 === 3 || i % 7 === 6) continue; const x = -w / 2 + 0.07 + (i * (w - 0.14)) / 36; bx(g, MATS.black(), x, 0.77, -d / 2 + 0.32, x + 0.012, 0.785, -d / 2 + 0.42); }
      for (const sx of [-1, 1]) bx(g, m, sx * (w / 2 - 0.03) - 0.03, 0, -d / 2, sx * (w / 2 - 0.03) + 0.03, 0.62, d / 2 - 0.05);
      bx(g, m, -0.35, 0, d / 2 + 0.15, 0.35, 0.48, d / 2 + 0.5);
    },
    rug: (g, w, d, h, c) => {
      // Kilimas stovi ant grindų apdailos (buildItems pakelia +1,3 cm); storis 1–1,5 cm, viršutinių plokštumų aukščiai skiriasi ≥2 mm
      rb(g, MATS.fabric(darkOf(c)), -w / 2, 0, -d / 2, w / 2, 0.011, d / 2, 0.003);
      rb(g, MATS.fabric(c), -w / 2 + 0.08, 0.002, -d / 2 + 0.08, w / 2 - 0.08, 0.014, d / 2 - 0.08, 0.003);
    },
    plant: (g, w, d, h, c) => {
      const pr = Math.min(w, d) * 0.35;
      cy(g, plain('#e9e6df', { roughness: 0.6 }), 0, 0, 0, pr * 0.8, h * 0.25, pr, 20);
      cy(g, MATS.soil(), 0, h * 0.25 - 0.01, 0, pr * 0.92, 0.012);
      const R = rng(hashStr('plant' + w + h));
      for (let i = 0; i < 9; i++) {
        const a = R() * Math.PI * 2, rr = R() * w * 0.3, y = h * (0.45 + R() * 0.5);
        const lf = sp(g, MATS.leaf(R() > 0.5 ? '#4f7f35' : '#3e6b2c'), Math.cos(a) * rr, y, Math.sin(a) * rr, w * (0.18 + R() * 0.12), 1, 0.7, 1, 0);
        lf.rotation.set(R(), R(), R());
      }
      cy(g, MATS.bark(), 0, h * 0.25, 0, 0.012, h * 0.45);
    },
    floorLamp: (g, w, d, h, c) => {
      const m = MATS.metal(c);
      cy(g, m, 0, 0, 0, w * 0.4, 0.025, null, 24);
      cy(g, m, 0, 0.025, 0, 0.012, h - 0.3);
      cy(g, MATS.glow('#fff1d6'), 0, h - 0.32, 0, w * 0.5, 0.32, w * 0.3, 24);
    },
    dining: (g, w, d, h, c, def) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.012);
      legs4(g, m, w, d, h - 0.04, 0.08, 0.03);
      const seats = def.seats || 6;
      const per = Math.max(1, Math.floor(seats / 2));
      const ends = seats - per * 2;
      const seatM = MATS.fabric('#d8d0c4');
      for (let i = 0; i < per; i++) {
        const x = -w / 2 + (w * (i + 0.5)) / per;
        chairInto(g, m, x, -d / 2 - 0.12, 0, seatM);
        chairInto(g, m, x, d / 2 + 0.12, Math.PI, seatM);
      }
      if (ends > 0) chairInto(g, m, -w / 2 - 0.12, 0, Math.PI / 2, seatM);
      if (ends > 1) chairInto(g, m, w / 2 + 0.12, 0, -Math.PI / 2, seatM);
    },
    diningRound: (g, w, d, h, c, def) => {
      const m = MATS.wood(c);
      const R = Math.min(w, d) / 2;
      const tr = def.outdoor ? R * 0.6 : R * 0.8;
      cy(g, m, 0, h - 0.04, 0, tr, 0.04, tr, 40);
      cy(g, m, 0, 0, 0, 0.05, h - 0.04);
      cy(g, m, 0, 0, 0, tr * 0.45, 0.03, null, 30);
      const n = def.seats || 4;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = tr + 0.15;
        chairInto(g, m, Math.sin(a) * rr, Math.cos(a) * rr, a + Math.PI, def.outdoor ? MATS.fabric('#e9e6df') : MATS.fabric('#d8d0c4'));
      }
    },
    chair: (g, w, d, h, c) => chairInto(g, MATS.wood(c), 0, 0, Math.PI, MATS.fabric('#d8d0c4')),
    kitchen: (g, w, d, h, c, def, it) => kitchenRun(g, w, d, h, c, true, it && it.top, false, it && it.fx),
    kitchenLow: (g, w, d, h, c, def, it) => kitchenRun(g, w, d, h, c, false, it && it.top, false, it && it.fx),
    kitchenCorner: (g, w, d, h, c, def, it) => kitchenCorner(g, w, d, h, c, true, it && it.top),
    kitchenCornerLow: (g, w, d, h, c, def, it) => kitchenCorner(g, w, d, h, c, false, it && it.top),
    kitchenTall: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      const z0 = -d / 2, z1 = -d / 2 + Math.min(0.6, d);
      bx(g, m, -w / 2, 0.1, z0, w / 2, h, z1);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.02, 0, z0, w / 2 - 0.02, 0.1, z1 - 0.05);
      const n = Math.max(1, Math.round(w / 0.6));
      const hm = MATS.metal('#9aa0a6');
      cabinetFronts(g, -w / 2, w / 2, 0.1, h, z1, n, hm, plain('#1d1d1f'), true, m);
      const mw = w / n;
      bx(g, MATS.screen(), -w / 2 + 0.04, 0.85, z1, -w / 2 + mw - 0.04, 1.45, z1 + 0.01);
      bx(g, MATS.metal('#c0c4c8'), -w / 2 + 0.06, 1.38, z1 + 0.01, -w / 2 + mw - 0.06, 1.41, z1 + 0.03);
      bx(g, MATS.screen(), -w / 2 + 0.04, 1.5, z1, -w / 2 + mw - 0.04, 1.88, z1 + 0.01);
    },
    island: (g, w, d, h, c, def, it) => {
      const m = plain(c, { roughness: 0.4 });
      const topM = topMat(c, it && it.top, isLight(c) ? '#3a3b3d' : '#ece9e2');
      bx(g, m, -w / 2 + 0.05, 0.1, -d / 2 + 0.05, w / 2 - 0.05, h - 0.04, d / 2 - 0.25);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.08, 0, -d / 2 + 0.08, w / 2 - 0.08, 0.1, d / 2 - 0.3);
      cabinetFronts(g, -w / 2 + 0.05, w / 2 - 0.05, 0.1, h - 0.04, -d / 2 + 0.05 - 0.004, Math.max(2, Math.round(w / 0.6)), MATS.metal('#9aa0a6'), plain('#1d1d1f'), false);
      bx(g, topM, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.screen(), -0.35, h, -d / 2 + 0.12, 0.35, h + 0.005, -d / 2 + 0.6);
      for (let i = 0; i < Math.max(1, Math.floor(w / 0.6)); i++) {
        const x = -w / 2 + (w * (i + 0.5)) / Math.max(1, Math.floor(w / 0.6));
        cy(g, MATS.wood('#c9a27a'), x, 0.62, d / 2 + 0.18, 0.17, 0.05, 0.17, 20);
        for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; cy(g, MATS.black(), x + Math.sin(a) * 0.12, 0, d / 2 + 0.18 + Math.cos(a) * 0.12, 0.012, 0.62); }
      }
    },
    fridge: (g, w, d, h, c, def) => {
      const wine = def && def.id === 'wine-cooler', two = !wine;
      const m = plain(c, { roughness: 0.22, metalness: lum(c) > 0.7 && c !== '#f2f2ef' ? 0.7 : 0.15 });
      rb(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02, 0.022);
      const dm = wine ? cached('winegl', () => new T.MeshStandardMaterial({ color: '#16191c', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.88 })) : m;
      rb(g, dm, -w / 2 + 0.004, 0.02, d / 2 - 0.045, w / 2 - 0.004, h - 0.01, d / 2, 0.018);
      if (wine) { for (let i = 0; i < 5; i++) bx(g, MATS.wood('#8b6a4a'), -w / 2 + 0.05, 0.12 + i * (h - 0.22) / 5, -d / 2 + 0.06, w / 2 - 0.05, 0.13 + i * (h - 0.22) / 5, d / 2 - 0.12); bx(g, MATS.chrome(), w / 2 - 0.05, h * 0.25, d / 2, w / 2 - 0.038, h * 0.75, d / 2 + 0.03); return; }
      bx(g, plain('#1d1d1f'), -w / 2 + 0.01, h * 0.6, d / 2 - 0.012, w / 2 - 0.01, h * 0.607, d / 2 + 0.002);
      bx(g, MATS.chrome(), w / 2 - 0.075, h * 0.64, d / 2, w / 2 - 0.062, h * 0.88, d / 2 + 0.035);
      bx(g, MATS.chrome(), w / 2 - 0.075, h * 0.33, d / 2, w / 2 - 0.062, h * 0.56, d / 2 + 0.035);
      bx(g, plain('#3a3f45', { roughness: 0.2 }), -w * 0.12, h * 0.74, d / 2, w * 0.12, h * 0.78, d / 2 + 0.003); // ekranėlis
      if (w > 0.8) bx(g, plain('#1d1d1f'), -0.004, 0.02, d / 2 - 0.012, 0.004, h - 0.01, d / 2 + 0.002); // dvidurio šaldytuvo siūlė
    },
    stool: (g, w, d, h, c) => {
      cy(g, MATS.wood(c), 0, h - 0.05, 0, w / 2, 0.05, w / 2, 20);
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; cy(g, MATS.black(), Math.sin(a) * w * 0.32, 0, Math.cos(a) * w * 0.32, 0.012, h - 0.05); }
      const ring = new T.Mesh(new T.TorusGeometry(w * 0.3, 0.008, 6, 20), MATS.black());
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
    },
    bed: (g, w, d, h, c) => {
      const f = MATS.fabric(c);
      const white = MATS.fabric('#f4f2ee'), duv = MATS.fabric('#ebe7df');
      rb(g, f, -w / 2, 0.08, -d / 2 + 0.06, w / 2, 0.36, d / 2, 0.03);
      rb(g, f, -w / 2, 0.08, -d / 2, w / 2, Math.max(0.9, h), -d / 2 + 0.09, 0.04);
      rb(g, white, -w / 2 + 0.04, 0.34, -d / 2 + 0.1, w / 2 - 0.04, 0.57, d / 2 - 0.04, 0.06);
      rb(g, duv, -w / 2 + 0.02, 0.45, -d / 2 + 0.6, w / 2 - 0.02, 0.62, d / 2 - 0.01, 0.06);
      rb(g, MATS.fabric(darkOf(c)), -w / 2 + 0.01, 0.55, d / 2 - 0.55, w / 2 - 0.01, 0.64, d / 2 - 0.25, 0.04);
      const np = w > 1.3 ? 2 : 1;
      for (let i = 0; i < np; i++) {
        const x0 = -w / 2 + 0.1 + ((w - 0.2) * i) / np, x1 = -w / 2 + 0.1 + ((w - 0.2) * (i + 1)) / np - 0.06;
        rb(g, white, x0, 0.55, -d / 2 + 0.12, x1, 0.7, -d / 2 + 0.45, 0.07);
      }
      legs4(g, MATS.black(), w, d, 0.08, 0.08, 0.02);
    },
    bunk: (g, w, d, h, c) => {
      const m = MATS.wood(c), white = MATS.fabric('#f4f2ee'), duv = MATS.fabric('#9cc3e6');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.06 : 0), 0, sz * d / 2 - (sz > 0 ? 0.06 : 0), sx * w / 2 + (sx < 0 ? 0.06 : 0), h, sz * d / 2 + (sz < 0 ? 0.06 : 0));
      for (const y of [0.25, 1.15]) {
        bx(g, m, -w / 2, y, -d / 2, w / 2, y + 0.06, d / 2);
        rb(g, white, -w / 2 + 0.05, y + 0.06, -d / 2 + 0.05, w / 2 - 0.05, y + 0.22, d / 2 - 0.05, 0.05);
        rb(g, duv, -w / 2 + 0.04, y + 0.18, -d / 2 + 0.6, w / 2 - 0.04, y + 0.26, d / 2 - 0.04, 0.04);
        rb(g, white, -w / 2 + 0.1, y + 0.2, -d / 2 + 0.08, w / 2 - 0.1, y + 0.32, -d / 2 + 0.4, 0.05);
      }
      bx(g, m, -w / 2, 1.45, -d / 2, w / 2, 1.5, d / 2);
      for (let k = 0; k < 5; k++) bx(g, m, w / 2 - 0.04, 0.3 + k * 0.22, d / 2 - 0.45, w / 2 + 0.02, 0.33 + k * 0.22, d / 2 - 0.1);
    },
    crib: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.25, -d / 2, w / 2, 0.29, d / 2);
      rb(g, MATS.fabric('#f4f2ee'), -w / 2 + 0.03, 0.29, -d / 2 + 0.03, w / 2 - 0.03, 0.4, d / 2 - 0.03, 0.03);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, 0, sz * d / 2 - 0.025, sx * w / 2 + 0.025, h, sz * d / 2 + 0.025);
      for (const sz of [-1, 1]) { bx(g, m, -w / 2, h - 0.04, sz * d / 2 - 0.015, w / 2, h, sz * d / 2 + 0.015); for (let x = -w / 2 + 0.06; x < w / 2 - 0.03; x += 0.07) bx(g, m, x - 0.01, 0.29, sz * d / 2 - 0.01, x + 0.01, h - 0.04, sz * d / 2 + 0.01); }
      for (const sx of [-1, 1]) { bx(g, m, sx * w / 2 - 0.015, h - 0.04, -d / 2, sx * w / 2 + 0.015, h, d / 2); for (let z = -d / 2 + 0.06; z < d / 2 - 0.03; z += 0.07) bx(g, m, sx * w / 2 - 0.01, 0.29, z - 0.01, sx * w / 2 + 0.01, h - 0.04, z + 0.01); }
    },
    nightstand: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.08, -d / 2, w / 2, h, d / 2);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.01, h * 0.55, d / 2, w / 2 - 0.01, h * 0.55 + 0.004, d / 2 + 0.003);
      bx(g, MATS.metal('#c9a35a'), -0.05, h * 0.72, d / 2, 0.05, h * 0.74, d / 2 + 0.02);
      legs4(g, m, w, d, 0.08, 0.03, 0.012);
      lampSmall(g, 0, h, -0.02);
    },
    wardrobe: (g, w, d, h, c) => {
      const [cr, cg, cb] = hexToRgb(c), woody = cr > cg && cg > cb && (cr - cb) / Math.max(1, cr) > 0.22 && lum(c) < 0.8; // medienos atspalvis – su tekstūra (grūdėtumas), kitos spalvos – dažyti fasadai
      const m = woody ? MATS.wood(c) : plain(c, { roughness: 0.55 });
      rb(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.0, 0.008);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.02, 0, d / 2 - 0.05, w / 2 - 0.02, 0.02, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.02, h - 0.02, d / 2, Math.max(2, Math.round(w / 0.5)), MATS.metal('#9aa0a6'), plain('#1d1d1f'), true, m);
    },
    dresser: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.1, -d / 2, w / 2, h, d / 2);
      legs4(g, m, w, d, 0.1, 0.04, 0.015);
      const gap = plain('#1d1d1f');
      for (let r = 1; r < 3; r++) bx(g, gap, -w / 2 + 0.01, 0.1 + ((h - 0.1) * r) / 3, d / 2, w / 2 - 0.01, 0.1 + ((h - 0.1) * r) / 3 + 0.004, d / 2 + 0.003);
      bx(g, gap, -0.002, 0.11, d / 2, 0.002, h - 0.01, d / 2 + 0.003);
      for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) sph(g, MATS.metal('#c9a35a'), sx * w / 4, 0.1 + ((h - 0.1) * (r + 0.5)) / 3, d / 2 + 0.015, 0.015);
    },
    desk: (g, w, d, h, c) => {
      const m = MATS.wood(c), bk = MATS.black();
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      for (const sx of [-1, 1]) { bx(g, bk, sx * (w / 2 - 0.05) - 0.02, 0, -d / 2 + 0.05, sx * (w / 2 - 0.05) + 0.02, h - 0.03, -d / 2 + 0.09); bx(g, bk, sx * (w / 2 - 0.05) - 0.02, 0, d / 2 - 0.09, sx * (w / 2 - 0.05) + 0.02, h - 0.03, d / 2 - 0.05); bx(g, bk, sx * (w / 2 - 0.05) - 0.02, 0, -d / 2 + 0.05, sx * (w / 2 - 0.05) + 0.02, 0.03, d / 2 - 0.05); }
      bx(g, bk, -0.12, h, -d / 2 + 0.1, 0.12, h + 0.01, -d / 2 + 0.25);
      bx(g, bk, -0.02, h, -d / 2 + 0.15, 0.02, h + 0.15, -d / 2 + 0.18);
      bx(g, bk, -0.3, h + 0.12, -d / 2 + 0.12, 0.3, h + 0.47, -d / 2 + 0.14);
      bx(g, MATS.screen(), -0.29, h + 0.13, -d / 2 + 0.141, 0.29, h + 0.46, -d / 2 + 0.143);
      bx(g, plain('#2b2c2e'), -0.22, h, 0.0, 0.22, h + 0.015, 0.14);
      officeChair(g, 0, d / 2 + 0.2, Math.PI);
    },
    deskCorner: (g, w, d, h, c) => {
      const m = MATS.wood(c), bk = MATS.black();
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, -d / 2 + 0.7);
      bx(g, m, -w / 2, h - 0.03, -d / 2 + 0.7, -w / 2 + 0.7, h, d / 2);
      for (const [x, z] of [[w / 2 - 0.05, -d / 2 + 0.05], [w / 2 - 0.05, -d / 2 + 0.65], [-w / 2 + 0.05, d / 2 - 0.05], [-w / 2 + 0.65, d / 2 - 0.05], [-w / 2 + 0.05, -d / 2 + 0.05]]) cy(g, bk, x, 0, z, 0.02, h - 0.03);
      bx(g, bk, -0.3, h + 0.12, -d / 2 + 0.1, 0.3, h + 0.47, -d / 2 + 0.12);
      bx(g, MATS.screen(), -0.29, h + 0.13, -d / 2 + 0.121, 0.29, h + 0.46, -d / 2 + 0.123);
      bx(g, bk, -0.02, h, -d / 2 + 0.12, 0.02, h + 0.15, -d / 2 + 0.15);
      officeChair(g, -0.1, -d / 2 + 0.95, Math.PI + 0.5);
    },
    officeChair: (g, w, d, h, c) => officeChair(g, 0, 0, Math.PI, '#3a3d42'),
    toilet: (g, w, d, h, c) => {
      const cer = plain(c || '#ffffff', { roughness: 0.12 });
      bx(g, plain('#f1f0ec', { roughness: 0.6 }), -0.3, 0, -d / 2, 0.3, 1.1, -d / 2 + 0.14);
      bx(g, MATS.chrome(), -0.12, 0.95, -d / 2 + 0.14, 0.12, 1.1, -d / 2 + 0.15);
      const bowl = cy(g, cer, 0, 0.22, -d / 2 + 0.36, 0.19, 0.2, 0.2, 24); bowl.scale.z = 1.35;
      const b2 = cy(g, cer, 0, 0.12, -d / 2 + 0.32, 0.12, 0.1, 0.19, 24); b2.scale.z = 1.3;
      const seat = cy(g, cer, 0, 0.42, -d / 2 + 0.36, 0.2, 0.025, 0.2, 24); seat.scale.z = 1.35;
      bx(g, cer, -0.17, 0.12, -d / 2 + 0.14, 0.17, 0.44, -d / 2 + 0.2);
    },
    vanity: (g, w, d, h, c, def) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.35, -d / 2, w / 2, 0.73, d / 2 - 0.02);
      bx(g, plain('#1d1d1f'), -w / 2 + 0.01, 0.53, d / 2 - 0.02, w / 2 - 0.01, 0.534, d / 2 - 0.016);
      bx(g, MATS.ceramic(), -w / 2, 0.73, -d / 2, w / 2, 0.85, d / 2);
      const n = def.id === 'sink2' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w * (i + 0.5)) / n;
        bx(g, plain('#e8eaea', { roughness: 0.1 }), x - 0.22, 0.8, -d / 2 + 0.1, x + 0.22, 0.851, d / 2 - 0.06);
        cy(g, MATS.chrome(), x, 0.85, -d / 2 + 0.05, 0.015, 0.2);
        bx(g, MATS.chrome(), x - 0.012, 1.02, -d / 2 + 0.05, x + 0.012, 1.04, -d / 2 + 0.17);
      }
    },
    shower: (g, w, d, h, c) => {
      const cer = MATS.ceramic(), ch = MATS.chrome(), cabin = w <= d * 1.15; // kabina su durimis arba walk-in sienelė
      rb(g, cer, -w / 2, 0, -d / 2, w / 2, 0.05, d / 2, 0.012);
      const dr = bx(g, plain('#6b6f75', { roughness: 0.3, metalness: 0.6 }), -0.07, 0.05, -0.012 + (d / 2 - 0.3) * 0.4, 0.07, 0.052, 0.012 + (d / 2 - 0.3) * 0.4);
      const gm = MATS.glass(), fr = (x0, x1, z0, z1) => { const o = bx(g, gm, x0, 0.05, z0, x1, 2.0, z1); o.castShadow = false; return o; };
      const t = 0.008;
      if (cabin) { // dvi stiklo sienelės + durys su rankenėle
        fr(-w / 2, -w / 2 + t, -d / 2 + 0.02, d / 2); // šoninė
        fr(-w / 2, w / 2 - 0.02, d / 2 - t, d / 2);   // priekinė (durys)
        bx(g, ch, -w / 2, 1.99, d / 2 - 0.014, w / 2 - 0.02, 2.01, d / 2 + 0.002); bx(g, ch, -w / 2, 0.05, d / 2 - 0.014, w / 2 - 0.02, 0.07, d / 2 + 0.002);
        bx(g, ch, -w / 2, 0.05, -d / 2 + 0.02, -w / 2 + 0.014, 2.01, -d / 2 + 0.034);
        bx(g, ch, w / 2 - 0.03, 0.05, d / 2 - 0.014, w / 2 - 0.016, 2.01, d / 2 + 0.002);
        cy(g, ch, w * 0.12, 0.9, d / 2 + 0.03, 0.01, 0.3);
      } else {
        fr(-w / 2, -w / 2 + w * 0.68, d / 2 - t, d / 2);
        bx(g, ch, -w / 2, 1.99, d / 2 - 0.014, -w / 2 + w * 0.68, 2.01, d / 2 + 0.002);
        bx(g, ch, -w / 2 + w * 0.68 - 0.016, 0.05, d / 2 - 0.014, -w / 2 + w * 0.68, 2.01, d / 2 + 0.002);
        { const st = new T.Mesh(cylGeo(0.008, 0.008, d * 0.55, 8), ch); st.rotation.x = Math.PI / 2; st.position.set(-w / 2 + w * 0.34, 1.9, d / 2 - d * 0.275); g.add(st); }
      }
      // dušo kolonėlė: termostatas, lietaus galva, rankinis dušas ant bėgelio
      const zc = -d / 2 + 0.03, xc = w * 0.5 - (cabin ? 0.18 : 0.3);
      bx(g, ch, xc - 0.005, 0.2, zc - 0.01, xc + 0.005, 2.1, zc + 0.002);
      bx(g, plain('#e9e9e7', { roughness: 0.15, metalness: 0.7 }), xc - 0.1, 1.0, zc, xc + 0.1, 1.14, zc + 0.045);
      cy(g, ch, xc - 0.055, 1.14, zc + 0.045, 0.02, 0.03); cy(g, ch, xc + 0.055, 1.14, zc + 0.045, 0.02, 0.03);
      bx(g, ch, xc - 0.008, 2.08, zc, xc + 0.008, 2.1, zc + 0.26);
      cy(g, ch, xc, 2.065, zc + 0.26, 0.13, 0.025, 0.13, 28);
      cy(g, plain('#cfd2d4', { roughness: 0.25, metalness: 0.6 }), xc, 2.062, zc + 0.26, 0.12, 0.004, 0.12, 28);
      bx(g, ch, xc - 0.075, 1.45, zc + 0.002, xc - 0.07, 1.8, zc + 0.03);
      cy(g, plain('#d8dadb', { roughness: 0.2, metalness: 0.7 }), xc - 0.0725, 1.55, zc + 0.045, 0.014, 0.17);
    },
    bathtub: (g, w, d, h, c) => {
      const cer = MATS.ceramic(), ch = MATS.chrome(), wall = 0.055, r = Math.min(0.12, d / 3.5);
      const k = 'tub|' + w.toFixed(2) + '|' + d.toFixed(2) + '|' + h.toFixed(2);
      if (!GEO.has(k)) {
        const rr = (sh, x0, z0, x1, z1, rad) => { sh.moveTo(x0 + rad, z0); sh.lineTo(x1 - rad, z0); sh.absarc(x1 - rad, z0 + rad, rad, -Math.PI / 2, 0, false); sh.lineTo(x1, z1 - rad); sh.absarc(x1 - rad, z1 - rad, rad, 0, Math.PI / 2, false); sh.lineTo(x0 + rad, z1); sh.absarc(x0 + rad, z1 - rad, rad, Math.PI / 2, Math.PI, false); sh.lineTo(x0, z0 + rad); sh.absarc(x0 + rad, z0 + rad, rad, Math.PI, Math.PI * 1.5, false); return sh; };
        const sh = rr(new T.Shape(), -w / 2, -d / 2, w / 2, d / 2, r), hole = rr(new T.Path(), -w / 2 + wall, -d / 2 + wall, w / 2 - wall, d / 2 - wall, Math.max(0.04, r - wall * 0.5));
        sh.holes.push(hole);
        const geo = new T.ExtrudeGeometry(sh, { depth: h - 0.1, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
        geo.rotateX(-Math.PI / 2); geo.translate(0, 0.1, 0); GEO.set(k, geo);
      }
      const shell = new T.Mesh(GEO.get(k), cer); g.add(shell);
      rb(g, cer, -w / 2 + 0.01, 0, -d / 2 + 0.01, w / 2 - 0.01, 0.11, d / 2 - 0.01, 0.04);
      bx(g, plain('#e4eaec', { roughness: 0.08 }), -w / 2 + wall, 0.108, -d / 2 + wall, w / 2 - wall, 0.112, d / 2 - wall);
      cy(g, ch, -w / 2 + 0.14, 0.111, 0, 0.022, 0.004);
      cy(g, ch, 0, h - 0.04, -d / 2 + 0.03, 0.012, 0.004);
      // bortinis maišytuvas (pastatomas ant krašto) ir snapelis
      cy(g, ch, w / 2 - 0.09, h, -d / 2 + wall / 2, 0.014, 0.16);
      bx(g, ch, w / 2 - 0.098, h + 0.15, -d / 2 + wall / 2, w / 2 - 0.082, h + 0.17, -d / 2 + wall / 2 + 0.12);
      bx(g, ch, w / 2 - 0.15, h + 0.04, -d / 2 + wall / 2 - 0.012, w / 2 - 0.03, h + 0.06, -d / 2 + wall / 2 + 0.012);
    },
    bathFree: (g, w, d, h, c) => {
      const pts = [new T.Vector2(0, 0.0), new T.Vector2(0.3, 0.0), new T.Vector2(0.38, 0.15), new T.Vector2(0.4, h), new T.Vector2(0.36, h), new T.Vector2(0.34, 0.15), new T.Vector2(0.28, 0.07), new T.Vector2(0, 0.07)];
      const k = 'lathe|' + h.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.LatheGeometry(pts, 40));
      const o = new T.Mesh(GEO.get(k), cached('tubm', () => new T.MeshStandardMaterial({ color: '#fbfbfa', roughness: 0.12, side: T.DoubleSide })));
      o.scale.set(w / 0.8, 1, d / 0.8); g.add(o);
      cy(g, MATS.chrome(), w / 2 + 0.12, 0, 0, 0.02, 0.95);
      bx(g, MATS.chrome(), w / 2 - 0.08, 0.93, -0.012, w / 2 + 0.12, 0.95, 0.012);
    },
    towel: (g, w, d, h, c) => {
      // sieninis vonios radiatorius: vertikalūs vamzdžiai, 9 skersiniai, laikikliai prie sienos ir pakabintas rankšluostis
      const ch = c && /^#(f|e)[0-9a-f]{5}$/i.test(c) ? plain(c, { roughness: 0.35, metalness: 0.1 }) : MATS.chrome();
      const z = -d / 2 + 0.035, y0 = 0.3;
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 - 0.02);
        cy(g, ch, x, y0, z, 0.014, h, null, 14);
        sph(g, ch, x, y0, z, 0.014); sph(g, ch, x, y0 + h, z, 0.014);
        for (const yy of [y0 + 0.05, y0 + h - 0.06]) bx(g, ch, x - 0.012, yy, -d / 2, x + 0.012, yy + 0.02, z);
      }
      const n = 9;
      for (let i = 0; i < n; i++) { const y = y0 + 0.07 + (h - 0.14) * (i / (n - 1)); const r = new T.Mesh(cylGeo(0.01, 0.01, w - 0.04, 12), ch); r.rotation.z = Math.PI / 2; r.position.set(0, y, z); g.add(r); }
      const ty = y0 + 0.07 + (h - 0.14) * (5 / (n - 1));
      rb(g, MATS.fabric('#e9e4da'), -w / 2 + 0.05, ty - 0.2, z - 0.022, w / 2 - 0.05, ty + 0.06, z + 0.022, 0.012);
    },
    washer: (g, w, d, h, c) => {
      rb(g, plain('#f6f6f4', { roughness: 0.3 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.02);
      bx(g, plain('#d9dadb'), -w / 2 + 0.03, h - 0.12, d / 2 - 0.002, w / 2 - 0.03, h - 0.02, d / 2 + 0.004);
      const ring = new T.Mesh(new T.TorusGeometry(0.17, 0.025, 10, 30), MATS.chrome());
      ring.position.set(0, h * 0.45, d / 2 + 0.01); g.add(ring);
      const dr = cy(g, plain('#2a3540', { roughness: 0.05, metalness: 0.3 }), 0, 0, 0, 0.16, 0.01, 0.16, 30);
      dr.rotation.x = Math.PI / 2; dr.position.set(0, h * 0.45, d / 2 + 0.005);
    },
    mirror: (g, w, d, h, c, def) => {
      const y0 = def && def.z != null ? 0 : 1.1; // jau pakeltas daiktas (def.z) – be papildomo pakėlimo (prieškambario veidrodis buvo iki 3 m)
      bx(g, MATS.glow('#fff8e8'), -w / 2 - 0.01, y0 - 0.01, -d / 2, w / 2 + 0.01, y0 + h + 0.01, -d / 2 + 0.01);
      bx(g, MATS.mirror(), -w / 2, y0, -d / 2 + 0.01, w / 2, y0 + h, -d / 2 + 0.025);
    },
    art: (g, w, d, h, c) => {
      bx(g, MATS.black(), -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, plain('#f4f2ee', { roughness: 0.8 }), -w / 2 + 0.02, 0.02, d / 2 - 0.004, w / 2 - 0.02, h - 0.02, d / 2 + 0.002);
      const R = rng(hashStr('art' + w + h + c));
      const iw = w - 0.12, ih = h - 0.12;
      for (let i = 0; i < 4; i++) {
        const x0 = -iw / 2 + R() * iw * 0.5, y0 = 0.06 + R() * ih * 0.5;
        bx(g, plain(i % 2 ? c : darkOf(c), { roughness: 0.85 }), x0, y0, d / 2 + 0.002, Math.min(iw / 2, x0 + iw * (0.25 + R() * 0.4)), Math.min(0.06 + ih, y0 + ih * (0.25 + R() * 0.4)), d / 2 + 0.0045 + i * 0.002);
      }
    },
    artSet: (g, w, d, h, c) => {
      const fr = [[-0.5, 0.1, 0.3, 0.9], [-0.18, 0.35, 0.28, 0.65], [-0.18, 0.0, 0.28, 0.3], [0.14, 0.15, 0.36, 0.8]];
      fr.forEach(([fx, fy, fw, fh], i) => {
        const x0 = fx * w, x1 = x0 + fw * w, y0 = fy * h, y1 = fh * h + (fy > 0.3 ? 0 : 0);
        bx(g, i % 2 ? MATS.wood('#c9a27a') : MATS.black(), x0, y0, -d / 2, x1, Math.max(y0 + 0.12, y1), d / 2);
        bx(g, plain(i === 1 ? c : i === 3 ? darkOf(c) : '#e9e4da', { roughness: 0.85 }), x0 + 0.02, y0 + 0.02, d / 2, x1 - 0.02, Math.max(y0 + 0.1, y1 - 0.02), d / 2 + 0.002);
      });
    },
    curtain: (g, w, d, h, c) => {
      const f = MATS.fabric(c), rod = MATS.metal('#2b2b2c');
      bx(g, rod, -w / 2, h - 0.04, -0.012, w / 2, h - 0.02, 0.012);
      const pw = Math.min(0.45, w * 0.22);
      for (const sx of [-1, 1]) {
        const x0 = sx < 0 ? -w / 2 + 0.03 : w / 2 - 0.03 - pw;
        const n = 5;
        for (let i = 0; i < n; i++) {
          const fw = pw / n;
          bx(g, f, x0 + i * fw, 0.01, (i % 2 ? -0.03 : 0.0) , x0 + (i + 1) * fw + 0.01, h - 0.05, (i % 2 ? 0.0 : 0.04));
        }
      }
    },
    mirrorFloor: (g, w, d, h, c) => {
      const piv = new T.Group(); piv.position.set(0, 0, d / 2 - 0.04); piv.rotation.x = -Math.atan2(d - 0.08, h); g.add(piv);
      const fm = c === '#c9a27a' ? MATS.wood(c) : plain(c, { roughness: 0.35, metalness: c === '#d9b26a' ? 0.8 : 0 });
      bx(piv, fm, -w / 2, 0, -0.035, w / 2, h, 0);
      bx(piv, MATS.mirror(), -w / 2 + 0.03, 0.03, -0.001, w / 2 - 0.03, h - 0.03, 0.004);
    },
    shelfDeco: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.03, d / 2);
      const R = rng(hashStr('sd' + w));
      const cols = ['#7a2a22', '#1f3a5f', '#d9b26a', '#3d5446', '#e9e6df', '#2b2b2c', '#b0623f'];
      let x = -w / 2 + 0.04;
      while (x < -0.05) { const bw = 0.025 + R() * 0.03, bh = 0.18 + R() * 0.1; bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.8 }), x, 0.03, -d / 2 + 0.02, x + bw, 0.03 + bh, d / 2 - 0.03); x += bw + 0.004; }
      cy(g, plain('#e9e6df', { roughness: 0.5 }), w * 0.18, 0.03, 0, 0.05, 0.16, 0.04, 16);
      const lf = MATS.leaf('#4f7f35');
      for (let i = 0; i < 4; i++) sp(g, lf, w * 0.32 + (R() - 0.5) * 0.06, 0.1 + R() * 0.06, (R() - 0.5) * 0.06, 0.05, 1, 0.7, 1, 0);
      bx(g, MATS.metal('#c9a35a'), w / 2 - 0.12, 0.03, -0.04, w / 2 - 0.04, 0.07, 0.04);
    },
    saunaBench: (g, w, d, h, c) => {
      const m = MATS.wood('#d9bf98');
      for (const [y, z0, z1] of [[0.45, -d / 2, d / 2], [0.95, -d / 2, -d / 2 + d * 0.5]]) {
        for (let z = z0; z < z1 - 0.05; z += 0.1) bx(g, m, -w / 2, y - 0.03, z + 0.01, w / 2, y, z + 0.09);
        for (let x = -w / 2 + 0.1; x <= w / 2 - 0.05; x += Math.max(0.5, (w - 0.2) / 3)) bx(g, m, x - 0.025, 0, z0 + 0.05, x + 0.025, y - 0.03, z0 + 0.1), bx(g, m, x - 0.025, 0, z1 - 0.1, x + 0.025, y - 0.03, z1 - 0.05);
      }
    },
    saunaStove: (g, w, d, h, c) => {
      bx(g, MATS.metal('#2a2b2d'), -w / 2, 0.1, -d / 2, w / 2, h * 0.75, d / 2);
      legs4(g, MATS.black(), w, d, 0.1, 0.04, 0.015);
      const R = rng(7);
      for (let i = 0; i < 22; i++) { const st = sp(g, plain('#7d7a76', { roughness: 1, flatShading: true }), (R() - 0.5) * w * 0.8, h * 0.75 + R() * h * 0.25, (R() - 0.5) * d * 0.8, 0.05 + R() * 0.03, 1, 0.8, 1, 0); st.rotation.set(R() * 3, R() * 3, 0); }
      for (const sx of [-1, 1]) bx(g, MATS.metal('#3a3b3d'), sx * w / 2 - 0.01, h * 0.75, -d / 2, sx * w / 2 + 0.01, h, d / 2);
    },
    boiler: (g, w, d, h, c) => {
      rb(g, plain('#f4f4f2', { roughness: 0.4 }), -w / 2, 0.05, -d / 2, w / 2, h, d / 2, 0.02);
      bx(g, MATS.screen(), -0.1, h - 0.3, d / 2, 0.1, h - 0.18, d / 2 + 0.005);
      for (let i = 0; i < 3; i++) cy(g, MATS.metal('#b87333'), -w / 4 + (i * w) / 4, 0, -d / 4, 0.02, 0.06);
    },
    car: (g, w, d, h, c) => {
      const body = plain(c, { roughness: 0.25, metalness: 0.6 });
      const gl = plain('#1c2530', { roughness: 0.05, metalness: 0.5 });
      rb(g, body, -w / 2 + 0.02, 0.28, -d / 2, w / 2 - 0.02, 0.9, d / 2, 0.15);
      rb(g, gl, -w / 2 + 0.12, 0.85, -d * 0.28, w / 2 - 0.12, h, d * 0.18, 0.16);
      rb(g, body, -w / 2 + 0.14, h - 0.06, -d * 0.24, w / 2 - 0.14, h + 0.01, d * 0.14, 0.05);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const wh = new T.Mesh(cylGeo(0.33, 0.33, 0.24, 24), plain('#18191b', { roughness: 0.9 }));
        wh.rotation.z = Math.PI / 2; wh.position.set(sx * (w / 2 - 0.12), 0.33, sz * (d / 2 - 0.75)); g.add(wh);
        const hub = new T.Mesh(cylGeo(0.2, 0.2, 0.25, 16), MATS.chrome());
        hub.rotation.z = Math.PI / 2; hub.position.copy(wh.position); g.add(hub);
      }
      for (const sx of [-1, 1]) {
        bx(g, MATS.glow('#ffffff'), sx * (w / 2 - 0.25) - 0.15, 0.65, d / 2 - 0.02, sx * (w / 2 - 0.25) + 0.15, 0.72, d / 2 + 0.005);
        bx(g, MATS.glow('#e0251b'), sx * (w / 2 - 0.25) - 0.15, 0.7, -d / 2 - 0.005, sx * (w / 2 - 0.25) + 0.15, 0.78, -d / 2 + 0.02);
      }
    },
    socket: (g, w, d, h, c, def) => {
      bx(g, plain('#fbfbf9', { roughness: 0.4 }), -0.04, 0, -d / 2, 0.04, 0.08, -d / 2 + 0.012);
      if (def.id === 'switch') bx(g, plain('#e9e9e6'), -0.025, 0.015, -d / 2 + 0.012, 0.025, 0.065, -d / 2 + 0.018);
      else for (const sx of [-1, 1]) bx(g, MATS.black(), sx * 0.012 - 0.004, 0.036, -d / 2 + 0.012, sx * 0.012 + 0.004, 0.044, -d / 2 + 0.014);
    },
    ceilingLight: (g, w, d, h, c) => {
      cy(g, plain(c, { roughness: 0.4 }), 0, h - 0.07, 0, w / 2, 0.07, w / 2 * 0.95, 30);
      cy(g, MATS.glow('#fff6e2'), 0, h - 0.072, 0, w / 2 * 0.85, 0.004, null, 30);
    },
    pendant: (g, w, d, h, c) => {
      cy(g, MATS.black(), 0, 0.3, 0, 0.004, h - 0.3, null, 6);
      cy(g, plain(c, { roughness: 0.4, side: T.DoubleSide }), 0, 0.05, 0, w / 2, 0.28, 0.05, 30);
      sph(g, MATS.glow('#fff1d0'), 0, 0.12, 0, 0.06);
      cy(g, plain(c), 0, h - 0.02, 0, 0.05, 0.02);
    },
    tree: (g, w, d, h, c, def, it) => {
      // lapuotis: kamienas su šakomis ir sluoksniuoti netaisyklingi lapų kuokštai (viršus šviesesnis) – C1
      const R = rng(hashStr(it.id || 'tree'));
      const tr = Math.max(0.06, w * 0.035);
      cy(g, MATS.bark(), 0, 0, 0, tr, h * 0.56, Math.max(0.04, w * 0.022), 10);
      const crownY = h * 0.66, crR = w * 0.42, crH = h * 0.34;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + R() * 0.8, L = crR * (0.55 + R() * 0.3);
        const b = new T.Mesh(cylGeo(tr * 0.32, tr * 0.55, L, 6), MATS.bark());
        b.position.set(Math.cos(a) * L * 0.32, h * (0.44 + R() * 0.12) + L * 0.38, Math.sin(a) * L * 0.32);
        b.rotation.set(Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85);
        g.add(b);
      }
      const shades = ['#3f6b28', '#4a7a30', '#557f34', '#5f8c3a', '#6b9842'];
      const n = 16;
      for (let i = 0; i < n; i++) {
        // taškai elipsoido paviršiuje ir šiek tiek viduje; apačia – rečiau
        const u = R() * 2 - 1, a = R() * Math.PI * 2;
        const yN = u * 0.8 + 0.12, rr = Math.sqrt(Math.max(0, 1 - yN * yN));
        const k = 0.55 + R() * 0.4;
        const x = Math.cos(a) * rr * crR * k, y = crownY + yN * crH * 0.7 * k, z = Math.sin(a) * rr * crR * k;
        const top = N.clamp((yN + 1) / 2, 0, 1);
        const col = shades[Math.min(shades.length - 1, Math.floor(top * shades.length * 0.85 + R() * 1.4))];
        const s = w * (0.11 + R() * 0.07);
        const vk = 'leafclump|' + Math.floor(R() * 4);
        if (!GEO.has(vk)) {
          const gg = new T.IcosahedronGeometry(1, 2), pa = gg.attributes.position, seed = hashStr(vk);
          for (let j = 0; j < pa.count; j++) {
            const vx = pa.getX(j), vy = pa.getY(j), vz = pa.getZ(j);
            const nz = Math.sin(vx * 5.1 + seed % 7) * Math.cos(vy * 4.3 + seed % 5) * Math.sin(vz * 4.7 + seed % 3);
            const f = 1 + 0.22 * nz + 0.08 * Math.sin((vx + vz) * 11 + vy * 7);
            pa.setXYZ(j, vx * f, vy * f * 0.82, vz * f);
          }
          // minkštos (sferinės) normalės – briaunų nesimato
          const nr = gg.attributes.normal;
          for (let j = 0; j < pa.count; j++) { const l = Math.hypot(pa.getX(j), pa.getY(j) / 0.82, pa.getZ(j)) || 1; nr.setXYZ(j, pa.getX(j) / l, pa.getY(j) / 0.82 / l, pa.getZ(j) / l); }
          GEO.set(vk, gg);
        }
        const o = new T.Mesh(GEO.get(vk), leafSmooth(col));
        o.position.set(x, y, z);
        o.scale.setScalar(s);
        o.rotation.set(R() * 3, R() * 3, R() * 3);
        o.castShadow = true;
        g.add(o);
      }
      // išorinis lapų sluoksnis – permatomos (alpha) lapų kortelės, kad lajos kraštas būtų lapuotas, o ne briaunotas
      g.add(leafCards(R, 0, crownY, 0, crR * 1.05, crH * 0.82, w * 0.26, 150, '#5a8a38'));
    },
    conifer: (g, w, d, h, c) => {
      cy(g, MATS.bark(), 0, 0, 0, Math.max(0.05, w * 0.04), h * 0.2, null, 8);
      const m = leafSmooth('#26482a');
      for (let i = 0; i < 4; i++) {
        const y0 = h * (0.12 + i * 0.2), r = (w / 2) * (1 - i * 0.2) * 0.86;
        const k = 'cone|' + r.toFixed(2) + '|' + (h * 0.38).toFixed(2);
        if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(r, h * 0.38, 12));
        const o = new T.Mesh(GEO.get(k), m); o.position.y = y0 + h * 0.19; o.castShadow = true; g.add(o);
      }
      // spyglių šakelių sluoksnis – kontūras netaisyklingas, ne lygus kūgis (C1)
      g.add(coneCards(rng(hashStr('cf' + w.toFixed(2) + h.toFixed(2))), h * 0.12, h * 0.98, w / 2 * 0.92, w * 0.22, 210, '#3a6a36'));
    },
    thuja: (g, w, d, h, c) => {
      cy(g, MATS.bark(), 0, 0, 0, 0.04, 0.3);
      sp(g, leafSmooth('#26482a'), 0, h * 0.52, 0, w / 2 * 0.82, 1, (h * 0.5) / (w / 2), 1, 1);
      // žvynuotų šakelių sluoksnis (C1)
      g.add(leafCards(rng(hashStr('th' + w.toFixed(2) + h.toFixed(2))), 0, h * 0.52, 0, w / 2 * 0.86, h * 0.45, w * 0.24, 230, '#355f30', true));
    },
    bush: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr(it.id || 'bush'));
      for (let i = 0; i < 3; i++) sp(g, leafSmooth(i % 2 ? '#456f2f' : '#4f7f35'), (R() - 0.5) * w * 0.4, h * 0.45, (R() - 0.5) * d * 0.4, Math.min(w, d) * 0.34, 1, h / Math.min(w, d) * 1.1, 1, 1);
      g.add(leafCards(R, 0, h * 0.48, 0, Math.min(w, d) * 0.5, h * 0.46, Math.min(w, d) * 0.3, 70, '#5a8a38'));
    },
    hedge: (g, w, d, h, c) => rb(g, MATS.leaf('#4a7a36'), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.12),
    flowerbed: (g, w, d, h, c, def, it) => {
      bx(g, MATS.wood('#7a5a40'), -w / 2, 0, -d / 2, w / 2, 0.2, d / 2);
      bx(g, MATS.soil(), -w / 2 + 0.03, 0.2, -d / 2 + 0.03, w / 2 - 0.03, 0.21, d / 2 - 0.03);
      const R = rng(hashStr(it.id || 'fb'));
      const fc = ['#e0435a', '#f2c230', '#f5a6c8', '#ffffff', '#9a6bd1'];
      for (let i = 0; i < Math.round(w * d * 30); i++) {
        const x = (R() - 0.5) * (w - 0.1), z = (R() - 0.5) * (d - 0.1);
        sp(g, MATS.leaf('#4f7f35'), x, 0.26, z, 0.07, 1, 0.8, 1, 0);
        sp(g, plain(fc[Math.floor(R() * fc.length)], { roughness: 0.8 }), x, 0.34, z, 0.035, 1, 1, 1, 0);
      }
    },
    lounger: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.5 });
      bx(g, m, -w / 2, 0.1, -d / 2, w / 2, 0.15, d / 2);
      legs4(g, m, w, d, 0.1, 0.05, 0.015);
      rb(g, MATS.fabric('#e9e6df'), -w / 2 + 0.03, 0.15, -d / 2 + 0.6, w / 2 - 0.03, 0.22, d / 2 - 0.02, 0.03);
      const bk = rb(g, MATS.fabric('#e9e6df'), -w / 2 + 0.03, 0.15, -0.3, w / 2 - 0.03, 0.22, 0.3, 0.03);
      bk.position.set(0, 0.35, -d / 2 + 0.32); bk.rotation.x = 0.9;
    },
    bench: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50'), bk = MATS.black();
      for (let i = 0; i < 3; i++) bx(g, m, -w / 2, 0.42, -d / 2 + 0.03 + i * 0.14, w / 2, 0.45, -d / 2 + 0.15 + i * 0.14);
      for (let i = 0; i < 2; i++) { const o = bx(g, m, -w / 2, 0, -0.06, w / 2, 0.1, -0.03); o.position.set(0, 0.6 + i * 0.13, -d / 2 + 0.02); o.rotation.x = -0.15; }
      for (const sx of [-1, 1]) { bx(g, bk, sx * (w / 2 - 0.1) - 0.02, 0, -d / 2 + 0.03, sx * (w / 2 - 0.1) + 0.02, 0.42, d / 2 - 0.05); bx(g, bk, sx * (w / 2 - 0.1) - 0.02, 0.42, -d / 2, sx * (w / 2 - 0.1) + 0.02, h, -d / 2 + 0.04); }
    },
    grill: (g, w, d, h, c) => {
      const m = MATS.metal('#2a2b2d');
      bx(g, m, -w * 0.3, 0.1, -d / 2, w * 0.3, 0.85, d / 2);
      rb(g, m, -w * 0.3, 0.85, -d / 2, w * 0.3, h, d / 2, 0.12);
      for (const sx of [-1, 1]) bx(g, MATS.metal('#9aa0a6'), sx * w * 0.3, 0.83, -d / 2 + 0.05, sx * w / 2, 0.86, d / 2 - 0.05);
      legs4(g, m, w * 0.6, d, 0.1, 0.03, 0.02);
      bx(g, MATS.chrome(), -0.2, h - 0.08, d / 2 + 0.02, 0.2, h - 0.06, d / 2 + 0.05);
    },
    gazebo: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, MATS.wood('#a77a50'), -w / 2, 0, -d / 2, w / 2, 0.12, d / 2);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * (w / 2 - 0.1) - 0.06, 0.12, sz * (d / 2 - 0.1) - 0.06, sx * (w / 2 - 0.1) + 0.06, h - 0.3, sz * (d / 2 - 0.1) + 0.06);
      for (const sz of [-1, 1]) bx(g, m, -w / 2, h - 0.45, sz * (d / 2 - 0.1) - 0.05, w / 2, h - 0.3, sz * (d / 2 - 0.1) + 0.05);
      for (const sx of [-1, 1]) bx(g, m, sx * (w / 2 - 0.1) - 0.05, h - 0.45, -d / 2, sx * (w / 2 - 0.1) + 0.05, h - 0.3, d / 2);
      const k = 'gzr|' + w.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(w * 0.78, 1.1, 4, 1));
      const roof = new T.Mesh(GEO.get(k), plain('#3b3f45', { roughness: 0.7, flatShading: true }));
      roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; roof.position.y = h - 0.3 + 0.55; g.add(roof);
    },
    trampoline: (g, w, d, h, c) => {
      const r = Math.min(w, d) / 2;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cy(g, MATS.metal('#9aa0a6'), Math.sin(a) * r * 0.95, 0, Math.cos(a) * r * 0.95, 0.025, h); }
      const ring = new T.Mesh(new T.TorusGeometry(r * 0.95, 0.12, 8, 40), plain('#2f6db5'));
      ring.rotation.x = Math.PI / 2; ring.position.y = h; g.add(ring);
      cy(g, MATS.black(), 0, h - 0.02, 0, r * 0.85, 0.01, null, 40);
    },
    swing: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50');
      bx(g, m, -w / 2, h - 0.12, -0.06, w / 2, h, 0.06);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const o = bx(g, m, -0.05, 0, -0.05, 0.05, h * 1.02, 0.05); o.position.set(sx * (w / 2 - 0.1), h / 2, sz * d * 0.25); o.rotation.x = -sz * 0.33; }
      for (const sx of [-0.25, 0.25]) {
        for (const dx of [-0.2, 0.2]) cy(g, plain('#5a5a5a'), sx * w + dx, 0.45, 0, 0.006, h - 0.57, null, 5);
        bx(g, plain('#c43d2e'), sx * w - 0.24, 0.42, -0.1, sx * w + 0.24, 0.46, 0.1);
      }
    },
    carport: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const nz = Math.max(2, Math.round(d / 3) + 1);
      for (const sx of [-1, 1]) for (let i = 0; i < nz; i++) { const z = -d / 2 + 0.1 + ((d - 0.2) * i) / (nz - 1); bx(g, m, sx * (w / 2 - 0.1) - 0.07, 0, z - 0.07, sx * (w / 2 - 0.1) + 0.07, h - 0.2, z + 0.07); }
      bx(g, m, -w / 2, h - 0.3, -d / 2, w / 2, h - 0.2, d / 2);
      bx(g, plain('#3b3f45', { roughness: 0.6 }), -w / 2 - 0.1, h - 0.2, -d / 2 - 0.1, w / 2 + 0.1, h, d / 2 + 0.1);
    },
    shed: (g, w, d, h, c) => {
      const wallH = h * 0.7;
      bx(g, plain(c, { roughness: 0.8 }), -w / 2, 0, -d / 2, w / 2, wallH, d / 2);
      const k = 'shedroof|' + w.toFixed(2) + '|' + d.toFixed(2) + '|' + (h - wallH).toFixed(2);
      if (!GEO.has(k)) {
        const s = new T.Shape([new T.Vector2(-d / 2 - 0.15, 0), new T.Vector2(d / 2 + 0.15, 0), new T.Vector2(0, h - wallH)]);
        const eg = new T.ExtrudeGeometry(s, { depth: w + 0.3, bevelEnabled: false });
        eg.translate(0, 0, -(w + 0.3) / 2); eg.rotateY(Math.PI / 2);
        GEO.set(k, eg);
      }
      const roof = new T.Mesh(GEO.get(k), plain('#33363a', { roughness: 0.6 }));
      roof.position.y = wallH; g.add(roof);
      bx(g, plain(darkOf(c)), -0.45, 0, d / 2, 0.45, 1.95, d / 2 + 0.02);
    },
    gardenLamp: (g, w, d, h, c) => { cy(g, MATS.black(), 0, 0, 0, 0.04, h - 0.12); bx(g, MATS.glow('#fff1d0'), -0.07, h - 0.14, -0.07, 0.07, h, 0.07); bx(g, MATS.black(), -0.09, h, -0.09, 0.09, h + 0.02, 0.09); },
    acUnit: (g, w, d, h, c) => {
      rb(g, plain('#e9eaec', { roughness: 0.4 }), -w / 2, 0.1, -d / 2, w / 2, h, d / 2, 0.02);
      const f = cy(g, plain('#2a2b2d'), 0, 0, 0, Math.min(w, h) * 0.3, 0.01, null, 30); f.rotation.x = Math.PI / 2; f.position.set(-w * 0.12, h * 0.55, d / 2 + 0.005);
      bx(g, MATS.black(), -w / 2, 0, -d / 2 + 0.05, -w / 2 + 0.05, 0.1, d / 2 - 0.05); bx(g, MATS.black(), w / 2 - 0.05, 0, -d / 2 + 0.05, w / 2, 0.1, d / 2 - 0.05);
    },
    mailbox: (g, w, d, h, c) => { cy(g, MATS.black(), 0, 0, 0, 0.03, h - 0.3); rb(g, plain('#2f3338', { roughness: 0.4 }), -w / 2, h - 0.32, -d / 2, w / 2, h, d / 2, 0.05); },
    /* ---- Katalogo išplėtimas (agentas D) ---- */
    pouf: (g, w, d, h, c) => { const o = cy(g, MATS.fabric(c), 0, 0, 0, w / 2, h, w / 2 * 0.95, 28); o.scale.z = d / w; },
    tvWall: (g, w, d, h, c) => {
      const m = MATS.wood(c), dk = plain('#2a2b2d', { roughness: 0.5 });
      bx(g, m, -w / 2, 0.15, -d / 2, w / 2, 0.6, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.15, 0.6, d / 2, Math.max(2, Math.round(w / 0.6)), MATS.black(), plain('#1d1d1f'), false);
      bx(g, dk, -w * 0.3, 0.6, -d / 2, w * 0.3, h, -d / 2 + 0.03);
      const tw = Math.min(1.65, w * 0.5), th = tw * 0.575;
      bx(g, MATS.black(), -tw / 2, 1.05, -d / 2 + 0.03, tw / 2, 1.05 + th, -d / 2 + 0.06);
      bx(g, MATS.screen(), -tw / 2 + 0.01, 1.06, -d / 2 + 0.06, tw / 2 - 0.01, 1.04 + th, -d / 2 + 0.065);
      for (const sx of [-1, 1]) {
        const x0 = sx > 0 ? w * 0.3 : -w / 2, x1 = sx > 0 ? w / 2 : -w * 0.3;
        bx(g, m, x0, 0.6, -d / 2, x1, h, -d / 2 + 0.02);
        for (let i = 0; i < 4; i++) bx(g, m, x0, 0.95 + i * 0.4, -d / 2, x1, 0.975 + i * 0.4, d / 2 - 0.05);
        for (let i = 0; i < 3; i++) { const R = rng(hashStr('tvw' + i + sx)); bx(g, plain(['#7a2a22', '#1f3a5f', '#d9b26a', '#e9e6df'][Math.floor(R() * 4)], { roughness: 0.8 }), x0 + 0.08, 0.975 + i * 0.4, -d / 2 + 0.04, x0 + 0.08 + 0.2 + R() * 0.15, 0.975 + i * 0.4 + 0.24, d / 2 - 0.1); }
      }
      bx(g, MATS.glow('#fff1d6'), -w * 0.3, h - 0.02, -d / 2 + 0.03, w * 0.3, h, -d / 2 + 0.08);
    },
    fireplaceModern: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.85 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.black(), -w * 0.42, 0.45, d / 2 - 0.3, w * 0.42, 1.0, d / 2 + 0.005);
      bx(g, MATS.glow('#ff9a3c'), -w * 0.35, 0.5, d / 2 - 0.22, w * 0.35, 0.6, d / 2 - 0.12);
      for (let i = 0; i < 5; i++) bx(g, MATS.glow('#ffb35c'), -w * 0.3 + i * w * 0.15, 0.6, d / 2 - 0.18, -w * 0.3 + i * w * 0.15 + 0.06, 0.72 + (i % 2) * 0.08, d / 2 - 0.16);
      bx(g, MATS.glass(), -w * 0.42, 0.45, d / 2 + 0.006, w * 0.42, 1.0, d / 2 + 0.012);
      bx(g, MATS.wood('#3e3530'), -w / 2, 0, d / 2, w / 2 + 0.8, 0.42, d / 2 + 0.35);
    },
    stoveFire: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.5, metalness: 0.3 });
      cy(g, MATS.black(), 0, 0, 0, w * 0.35, 0.03, null, 24);
      rb(g, m, -w / 2, 0.03, -d / 2, w / 2, h, d / 2, 0.04);
      bx(g, MATS.black(), -w * 0.35, 0.25, d / 2, w * 0.35, 0.75, d / 2 + 0.01);
      bx(g, MATS.glow('#ff9a3c'), -w * 0.25, 0.3, d / 2 - 0.02, w * 0.25, 0.45, d / 2 + 0.012);
      cy(g, MATS.black(), 0, h, -d * 0.1, 0.075, 2.7 - h, null, 16);
    },
    radiator: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      const n = Math.max(4, Math.round(w / 0.05));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; bx(g, m, x - w / n * 0.38, 0, -d / 2, x + w / n * 0.38, h, d / 2); }
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      cy(g, MATS.chrome(), w / 2 + 0.03, 0, 0, 0.012, h * 0.5);
    },
    tableLamp: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.5 });
      sph(g, m, 0, h * 0.25, 0, w * 0.32, 1, 0.9, 1);
      cy(g, MATS.metal('#9aa0a6'), 0, h * 0.45, 0, 0.008, h * 0.2);
      cy(g, MATS.glow('#fff1d6'), 0, h * 0.62, 0, w * 0.38, h * 0.36, w * 0.5, 24);
    },
    loungeChair: (g, w, d, h, c) => {
      const f = MATS.fabric(c), wd = MATS.wood('#6e4a32');
      const ch = new T.Group();
      rb(ch, f, -w / 2 + 0.06, 0.38, -0.35, w / 2 - 0.06, 0.48, 0.25, 0.04);
      const bk = rb(ch, f, -w / 2 + 0.06, 0.4, -0.45, w / 2 - 0.06, 1.0, -0.33, 0.05); bk.rotation.x = -0.25;
      for (const sx of [-1, 1]) bx(ch, wd, sx * (w / 2 - 0.03) - 0.03, 0.2, -0.4, sx * (w / 2 - 0.03) + 0.03, 0.6, 0.25);
      ch.position.z = -d / 2 + 0.45; g.add(ch);
      rb(g, f, -0.25, 0.25, d / 2 - 0.45, 0.25, 0.38, d / 2 - 0.05, 0.04);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wd, sx * 0.2, 0, d / 2 - 0.25 + sz * 0.15, 0.015, 0.25, 0.012, 8);
    },
    diningBench: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.01);
      for (const sx of [-1, 1]) bx(g, m, sx * (w / 2 - 0.1) - 0.03, 0, -d / 2 + 0.05, sx * (w / 2 - 0.1) + 0.03, h - 0.04, d / 2 - 0.05);
    },
    glassCabinet: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, 0.08, -d / 2, w / 2, 0.85, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0.08, 0.85, d / 2, 2, MATS.metal('#d9b26a'), plain('#1d1d1f'), true);
      bx(g, m, -w / 2, 0.85, -d / 2, w / 2, h, -d / 2 + 0.02);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.02 : 0), 0.85, -d / 2, sx * w / 2 + (sx > 0 ? 0 : 0.02), h, d / 2);
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      for (let i = 1; i < 3; i++) bx(g, MATS.glass(), -w / 2 + 0.02, 0.85 + i * (h - 0.85) / 3, -d / 2, w / 2 - 0.02, 0.86 + i * (h - 0.85) / 3, d / 2 - 0.03);
      bx(g, MATS.glass(), -w / 2 + 0.02, 0.86, d / 2 - 0.02, w / 2 - 0.02, h - 0.03, d / 2 - 0.01);
      for (let i = 0; i < 6; i++) cy(g, MATS.ceramic(), -w / 2 + 0.15 + (i % 3) * (w - 0.3) / 2, 0.86 + Math.floor(i / 3) * (h - 0.85) / 3, -0.02, 0.06, 0.02, 0.07, 16);
      legs4(g, MATS.black(), w, d, 0.08, 0.05, 0.012);
    },
    islandSeat: (g, w, d, h, c, def, it) => {
      FURN.island(g, w, d * 0.75, h, c, def, it);
      g.children.forEach((o) => { o.position.z -= d * 0.125; });
      const tm = topMat(c, it && it.top);
      bx(g, tm, -w / 2, h - 0.04, d / 2 - d * 0.25 - 0.02, w / 2, h, d / 2);
    },
    kitchenL: (g, w, d, h, c, def, it) => {
      const top = it && it.top;
      const a = new T.Group(); kitchenRun(a, w, 0.62, h, c, true, top); a.position.z = -d / 2 + 0.31; g.add(a);
      const b = new T.Group(); kitchenRun(b, d - 0.62, 0.62, h, c, true, top, true); b.rotation.y = -Math.PI / 2; b.position.set(w / 2 - 0.31, 0, (0.62) / 2); g.add(b);
    },
    kitchenUpper: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2);
      cabinetFronts(g, -w / 2, w / 2, 0, h, d / 2, Math.max(1, Math.round(w / 0.6)), MATS.metal('#9aa0a6'), plain('#1d1d1f'), false, m);
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.02, -0.005, -d / 2 + 0.05, w / 2 - 0.02, 0, d / 2 - 0.05);
    },
    bedCont: (g, w, d, h, c) => {
      const f = MATS.fabric(c), bl = MATS.fabric(darkOf(c));
      rb(g, f, -w / 2, 0.06, -d / 2 + 0.1, w / 2, 0.42, d / 2, 0.03);
      rb(g, plain('#f3f1ec', { roughness: 0.9 }), -w / 2 + 0.02, 0.42, -d / 2 + 0.12, w / 2 - 0.02, 0.65, d / 2 - 0.02, 0.05);
      rb(g, bl, -w / 2 + 0.02, 0.6, -d / 2 + 0.6, w / 2 - 0.02, 0.68, d / 2 - 0.01, 0.04);
      rb(g, f, -w / 2 - 0.02, 0.06, -d / 2, w / 2 + 0.02, h, -d / 2 + 0.1, 0.03);
      for (const sx of [-1, 1]) rb(g, plain('#f6f5f0', { roughness: 0.9 }), sx * w / 4 - w * 0.2, 0.65, -d / 2 + 0.14, sx * w / 4 + w * 0.2, 0.8, -d / 2 + 0.5, 0.06);
      legs4(g, MATS.black(), w, d - 0.1, 0.06, 0.08, 0.02);
    },
    bedCanopy: (g, w, d, h, c) => {
      FURN.bed(g, w, d, 1.0, c);
      const m = MATS.wood(c);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, 0, sz * d / 2 - 0.025, sx * w / 2 + 0.025, h, sz * d / 2 + 0.025);
      for (const sz of [-1, 1]) bx(g, m, -w / 2, h - 0.05, sz * d / 2 - 0.025, w / 2, h, sz * d / 2 + 0.025);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, h - 0.05, -d / 2, sx * w / 2 + 0.025, h, d / 2);
    },
    dressingTable: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      rb(g, m, -w / 2, 0.72, -d / 2, w / 2, 0.76, d / 2, 0.01);
      bx(g, m, -w / 2, 0.58, -d / 2, w / 2, 0.72, d / 2 - 0.02);
      legs4(g, m, w, d, 0.58, 0.04, 0.018);
      const mr = cy(g, MATS.mirror(), 0, 0.85, -d / 2 + 0.03, 0.3, 0.01, null, 32); mr.rotation.x = Math.PI / 2; mr.position.set(0, 1.12, -d / 2 + 0.03);
      const fr = cy(g, MATS.metal('#d9b26a'), 0, 0, 0, 0.32, 0.008, null, 32); fr.rotation.x = Math.PI / 2; fr.position.set(0, 1.12, -d / 2 + 0.02);
      chairInto(g, m, 0, d / 2 + 0.15, Math.PI, MATS.fabric('#e5cfc7'));
    },
    wardrobeL: (g, w, d, h, c) => {
      const a = new T.Group(); FURN.wardrobe(a, w, 0.6, h, c); a.position.z = -d / 2 + 0.3; g.add(a);
      const b = new T.Group(); FURN.wardrobe(b, d - 0.6, 0.6, h, c); b.rotation.y = -Math.PI / 2; b.position.set(w / 2 - 0.3, 0, 0.3); g.add(b);
    },
    closetSystem: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const n = Math.max(2, Math.round(w / 0.8));
      for (let i = 0; i <= n; i++) { const x = -w / 2 + (w * i) / n; bx(g, m, x - 0.01, 0, -d / 2, x + 0.01, h, d / 2); }
      bx(g, m, -w / 2, h - 0.02, -d / 2, w / 2, h, d / 2);
      const cols = ['#e9e6df', '#3e4a5c', '#8c8f94', '#d8d0c4', '#2d2e30', '#b0623f'];
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + (w * i) / n + 0.02, x1 = -w / 2 + (w * (i + 1)) / n - 0.02;
        if (i % 2 === 0) {
          cy(g, MATS.chrome(), 0, 0, 0, 0.01, x1 - x0, null, 8).rotation.z = Math.PI / 2;
          g.children[g.children.length - 1].position.set((x0 + x1) / 2, 1.9, 0);
          const R = rng(hashStr('cl' + i));
          for (let k = 0; k < 7; k++) { const x = x0 + 0.05 + ((x1 - x0 - 0.1) * k) / 6; bx(g, plain(cols[Math.floor(R() * cols.length)], { roughness: 0.95 }), x - 0.012, 1.0 + R() * 0.2, -d / 2 + 0.08, x + 0.012, 1.88, d / 2 - 0.06); }
        } else {
          for (let k = 0; k < 6; k++) bx(g, m, x0, 0.1 + k * 0.35, -d / 2, x1, 0.12 + k * 0.35, d / 2);
          for (let k = 0; k < 5; k++) bx(g, plain(cols[k % cols.length], { roughness: 0.95 }), x0 + 0.05, 0.12 + k * 0.35, -d / 2 + 0.05, x1 - 0.05, 0.22 + k * 0.35, d / 2 - 0.05);
        }
      }
    },
    coatRack: (g, w, d, h, c) => {
      const m = c === '#c9a27a' ? MATS.wood(c) : MATS.metal(c);
      cy(g, m, 0, 0, 0, w * 0.4, 0.02, null, 24);
      cy(g, m, 0, 0.02, 0, 0.015, h - 0.02);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const k = bx(g, m, -0.008, -0.008, 0, 0.008, 0.008, 0.14); const pv = new T.Group(); pv.add(k); pv.position.y = h - 0.12 - (i % 2) * 0.1; pv.rotation.set(-0.5, a, 0); g.add(pv); }
      const R = rng(hashStr('coat'));
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.3; rb(g, MATS.fabric(['#3e4a5c', '#b0623f', '#8c8f94'][i]), Math.sin(a) * 0.12 - 0.12, h - 0.95, Math.cos(a) * 0.12 - 0.05, Math.sin(a) * 0.12 + 0.12, h - 0.15 - R() * 0.1, Math.cos(a) * 0.12 + 0.05, 0.04); }
    },
    wallShelf: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      for (let i = 0; i < Math.max(2, Math.round(w / 0.2)); i++) { const x = -w / 2 + 0.08 + i * 0.2; if (x > w / 2 - 0.05) break; cy(g, MATS.black(), x, 0.0, -d / 2 + 0.03, 0.008, 0.08).rotation.x = 0.6; }
    },
    bedHouse: (g, w, d, h, c) => {
      FURN.bed(g, w, d, 0.5, '#e9e6df');
      const m = MATS.wood(c);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.025, 0, sz * d / 2 - 0.025, sx * w / 2 + 0.025, h * 0.65, sz * d / 2 + 0.025);
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const r = bx(g, m, -0.025, 0, -0.025, 0.025, w * 0.62, 0.025); r.position.set(sx * w / 4, h * 0.65 + w * 0.18, sz * d / 2); r.rotation.z = sx * 0.95; }
      bx(g, m, -0.03, h - 0.05, -d / 2, 0.03, h, d / 2);
    },
    loftBed: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - 0.03, 0, sz * d / 2 - 0.03, sx * w / 2 + 0.03, h, sz * d / 2 + 0.03);
      bx(g, m, -w / 2, h - 0.5, -d / 2, w / 2, h - 0.42, d / 2);
      rb(g, plain('#f3f1ec', { roughness: 0.9 }), -w / 2 + 0.03, h - 0.42, -d / 2 + 0.03, w / 2 - 0.03, h - 0.28, d / 2 - 0.03, 0.04);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.02, h - 0.28, -d / 2, sx * w / 2 + 0.02, h - 0.1, d / 2);
      rb(g, m, -w / 2 + 0.04, 0.72, -d / 2 + 0.05, w / 2 - 0.04, 0.75, d / 2 - 0.5, 0.01);
      for (let i = 0; i < 5; i++) bx(g, m, w / 2 - 0.02, 0.3 + i * (h - 0.6) / 5, d / 2 - 0.45, w / 2 + 0.06, 0.33 + i * (h - 0.6) / 5, d / 2 - 0.05);
      chairInto(g, m, 0, -d / 2 + 0.8, 0, MATS.fabric('#9cc3e6'));
    },
    tent: (g, w, d, h, c) => {
      const k = 'tent|' + w.toFixed(2) + '|' + h.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(w / 2, h, 4, 1, true));
      const o = new T.Mesh(GEO.get(k), plain(c, { roughness: 0.95, side: T.DoubleSide })); o.rotation.y = Math.PI / 4; o.position.y = h / 2; o.scale.z = d / w; g.add(o);
      cy(g, MATS.fabric('#e9e6df'), 0, 0, 0, w * 0.4, 0.04, null, 24);
    },
    bathCorner: (g, w, d, h, c) => {
      const s = new T.Shape(), q = 0.06;
      s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, -d / 2 + 0.5); s.quadraticCurveTo(w / 2 - 0.1, d / 2 - 0.1, -w / 2 + 0.5, d / 2); s.lineTo(-w / 2, d / 2); s.lineTo(-w / 2, -d / 2);
      const hole = new T.Path();
      hole.moveTo(-w / 2 + q, -d / 2 + q); hole.lineTo(w / 2 - q, -d / 2 + q); hole.lineTo(w / 2 - q, -d / 2 + 0.5); hole.quadraticCurveTo(w / 2 - 0.14, d / 2 - 0.14, -w / 2 + 0.5, d / 2 - q); hole.lineTo(-w / 2 + q, d / 2 - q); hole.lineTo(-w / 2 + q, -d / 2 + q);
      s.holes.push(hole);
      const k = 'bc2|' + w.toFixed(2) + '|' + d.toFixed(2) + '|' + h.toFixed(2);
      if (!GEO.has(k)) { const eg = new T.ExtrudeGeometry(s, { depth: h - 0.1, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 20 }); eg.rotateX(-Math.PI / 2); eg.translate(0, 0.1, 0); GEO.set(k, eg); }
      const o = new T.Mesh(GEO.get(k), MATS.ceramic()); o.scale.z = -1; g.add(o);
      const fl = new T.Shape(); fl.moveTo(-w / 2 + 0.01, -d / 2 + 0.01); fl.lineTo(w / 2 - 0.01, -d / 2 + 0.01); fl.lineTo(w / 2 - 0.01, -d / 2 + 0.5); fl.quadraticCurveTo(w / 2 - 0.1, d / 2 - 0.1, -w / 2 + 0.5, d / 2 - 0.01); fl.lineTo(-w / 2 + 0.01, d / 2 - 0.01); fl.lineTo(-w / 2 + 0.01, -d / 2 + 0.01);
      const k2 = 'bc2f|' + w.toFixed(2) + '|' + d.toFixed(2);
      if (!GEO.has(k2)) { const eg = new T.ExtrudeGeometry(fl, { depth: 0.1, bevelEnabled: false, curveSegments: 20 }); eg.rotateX(-Math.PI / 2); GEO.set(k2, eg); }
      const f = new T.Mesh(GEO.get(k2), MATS.ceramic()); f.scale.z = -1; g.add(f);
      cy(g, MATS.chrome(), -w / 2 + 0.25, h, -d / 2 + 0.03, 0.014, 0.16);
      bx(g, MATS.chrome(), -w / 2 + 0.2, h + 0.15, -d / 2 + 0.02, -w / 2 + 0.34, h + 0.17, -d / 2 + 0.05);
    },
    washerColumn: (g, w, d, h, c) => {
      const a = new T.Group(); FURN.washer(a, w - 0.04, d - 0.04, 0.85, c); a.position.y = 0.05; g.add(a);
      const b = new T.Group(); FURN.washer(b, w - 0.04, d - 0.04, 0.85, c); b.position.y = 0.95; g.add(b);
      bx(g, plain('#ecebe7', { roughness: 0.4 }), -w / 2, 0.9, -d / 2, w / 2, 0.95, d / 2);
      for (const sx of [-1, 1]) bx(g, plain('#ecebe7', { roughness: 0.4 }), sx * w / 2 - 0.02, 0, -d / 2, sx * w / 2, h, d / 2);
    },
    saunaBenchL: (g, w, d, h, c) => {
      const a = new T.Group(); FURN.saunaBench(a, w, Math.min(1.2, d / 2), h, c); a.position.z = -d / 2 + Math.min(1.2, d / 2) / 2; g.add(a);
      const b = new T.Group(); FURN.saunaBench(b, d - Math.min(1.2, d / 2), 0.6, 0.45, c); b.rotation.y = -Math.PI / 2; b.position.set(w / 2 - 0.3, 0, Math.min(1.2, d / 2) / 2); g.add(b);
    },
    irCabin: (g, w, d, h, c) => {
      const m = MATS.wood('#d9bf98');
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.05);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.05 : 0), 0, -d / 2, sx * w / 2 + (sx > 0 ? 0 : 0.05), h, d / 2);
      bx(g, m, -w / 2, h - 0.05, -d / 2, w / 2, h, d / 2);
      bx(g, MATS.glass(), -w / 2 + 0.05, 0.05, d / 2 - 0.02, w / 2 - 0.05, h - 0.05, d / 2);
      bx(g, m, -w / 2 + 0.05, 0.42, -d / 2 + 0.05, w / 2 - 0.05, 0.46, -d / 2 + 0.5);
      bx(g, MATS.glow('#ff7a4a'), -w / 2 + 0.1, 0.8, -d / 2 + 0.051, w / 2 - 0.1, 1.6, -d / 2 + 0.06);
    },
    treadmill: (g, w, d, h, c) => {
      const bk = MATS.black();
      rb(g, bk, -w / 2 + 0.05, 0.03, -d / 2 + 0.25, w / 2 - 0.05, 0.2, d / 2, 0.03);
      bx(g, plain('#2a2b2d', { roughness: 0.9 }), -w / 2 + 0.12, 0.2, -d / 2 + 0.3, w / 2 - 0.12, 0.21, d / 2 - 0.05);
      for (const sx of [-1, 1]) { const o = bx(g, MATS.metal('#9aa0a6'), -0.025, 0, -0.025, 0.025, h, 0.025); o.position.set(sx * (w / 2 - 0.06), h / 2, -d / 2 + 0.28); o.rotation.x = -0.12; }
      rb(g, bk, -w / 2 + 0.04, h - 0.18, -d / 2 + 0.05, w / 2 - 0.04, h, -d / 2 + 0.3, 0.03);
      bx(g, MATS.screen(), -0.15, h - 0.05, -d / 2 + 0.1, 0.15, h + 0.005, -d / 2 + 0.25);
    },
    exBike: (g, w, d, h, c) => {
      const bk = MATS.black(), mt = MATS.metal('#9aa0a6');
      bx(g, bk, -w / 2, 0, -d / 2 + 0.05, w / 2, 0.05, -d / 2 + 0.12); bx(g, bk, -w / 2, 0, d / 2 - 0.12, w / 2, 0.05, d / 2 - 0.05);
      const fr = bx(g, mt, -0.03, 0, -0.03, 0.03, 1.0, 0.03); fr.position.set(0, 0.55, 0); fr.rotation.x = 0.45;
      const wh = cy(g, bk, 0, 0, 0, 0.25, 0.06, null, 28); wh.rotation.z = Math.PI / 2; wh.position.set(0, 0.35, -d / 2 + 0.25);
      rb(g, bk, -0.12, 0.85, d / 2 - 0.35, 0.12, 0.9, d / 2 - 0.1, 0.03);
      bx(g, mt, -0.25, h - 0.05, -d / 2 + 0.15, 0.25, h, -d / 2 + 0.2);
    },
    weightRack: (g, w, d, h, c) => {
      const mt = MATS.black(), ch = MATS.chrome();
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, mt, sx * (w / 2 - 0.05) - 0.03, 0, sz * (d / 2 - 0.05) - 0.03, sx * (w / 2 - 0.05) + 0.03, h, sz * (d / 2 - 0.05) + 0.03);
      for (const sz of [-1, 1]) bx(g, mt, -w / 2, h - 0.05, sz * (d / 2 - 0.05) - 0.03, w / 2, h, sz * (d / 2 - 0.05) + 0.03);
      const bar = cy(g, ch, 0, 0, 0, 0.015, w + 0.4, null, 10); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.4, -d / 2 + 0.1);
      for (const sx of [-1, 1]) { const pl = cy(g, mt, 0, 0, 0, 0.22, 0.05, null, 28); pl.rotation.z = Math.PI / 2; pl.position.set(sx * (w / 2 + 0.12), 1.4, -d / 2 + 0.1); }
      bx(g, MATS.fabric('#2d2e30'), -0.15, 0.4, -0.5, 0.15, 0.48, 0.6);
    },
    rowing: (g, w, d, h, c) => {
      const bk = MATS.black();
      bx(g, MATS.metal('#9aa0a6'), -0.04, 0.2, -d / 2 + 0.4, 0.04, 0.26, d / 2);
      cy(g, bk, 0, 0, -d / 2 + 0.25, 0.25, 0.5, 0.25, 24).rotation.x = 0;
      rb(g, bk, -0.15, 0.27, 0, 0.15, 0.33, 0.3, 0.03);
      bx(g, bk, -0.12, 0.05, d / 2 - 0.1, 0.12, 0.2, d / 2);
    },
    boilerWall: (g, w, d, h, c) => {
      rb(g, plain('#f4f4f2', { roughness: 0.35 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.02);
      bx(g, MATS.screen(), -0.08, h * 0.25, d / 2, 0.08, h * 0.25 + 0.06, d / 2 + 0.003);
      for (let i = 0; i < 4; i++) cy(g, MATS.metal('#b87333'), -w / 2 + 0.08 + i * 0.09, -0.4, 0, 0.012, 0.4);
      cy(g, plain('#d9dadb'), 0, h, 0, 0.05, 0.3);
    },
    waterHeater: (g, w, d, h, c) => {
      const r = Math.min(w, d) / 2;
      cy(g, plain('#f4f4f2', { roughness: 0.35 }), 0, 0.06, 0, r, h - 0.06, r, 28);
      sph(g, plain('#f4f4f2', { roughness: 0.35 }), 0, h, 0, r, 1, 0.25, 1);
      for (const a of [0, 2.1, 4.2]) cy(g, MATS.black(), Math.sin(a) * r * 0.7, 0, Math.cos(a) * r * 0.7, 0.02, 0.06);
      cy(g, MATS.metal('#b87333'), 0, h + 0.05, 0, 0.012, 0.3);
    },
    waterFilter: (g, w, d, h, c) => {
      for (let i = 0; i < 3; i++) { const x = -w / 2 + 0.13 + i * (w - 0.26) / 2; cy(g, plain(i === 2 ? '#3e6fa8' : '#e9eaec', { roughness: 0.3 }), x, 0.1, 0, 0.1, h - 0.4, 0.1, 20); cy(g, MATS.black(), x, h - 0.3, 0, 0.11, 0.06, null, 20); }
      cy(g, MATS.metal('#9aa0a6'), 0, h - 0.18, 0, 0.015, w, null, 8).rotation.z = Math.PI / 2;
    },
    panelBox: (g, w, d, h, c) => {
      bx(g, plain('#ecebe7', { roughness: 0.4 }), -w / 2, 0, -d / 2, w / 2, h, d / 2);
      bx(g, plain('#d9d9d6', { roughness: 0.4 }), -w / 2 + 0.02, 0.02, d / 2, w / 2 - 0.02, h - 0.02, d / 2 + 0.005);
      bx(g, MATS.black(), w / 2 - 0.06, h / 2 - 0.03, d / 2 + 0.005, w / 2 - 0.04, h / 2 + 0.03, d / 2 + 0.02);
    },
    metalShelf: (g, w, d, h, c) => {
      const m = MATS.metal('#7d8288');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * w / 2 - (sx > 0 ? 0.03 : 0), 0, sz * d / 2 - (sz > 0 ? 0.03 : 0), sx * w / 2 + (sx > 0 ? 0 : 0.03), h, sz * d / 2 + (sz > 0 ? 0 : 0.03));
      const n = 5, R = rng(hashStr('ms' + w));
      for (let i = 0; i < n; i++) {
        const y = 0.1 + i * (h - 0.15) / (n - 1);
        bx(g, plain('#9aa0a6', { roughness: 0.5 }), -w / 2, y, -d / 2, w / 2, y + 0.02, d / 2);
        if (i < n - 1) for (let k = 0; k < 3; k++) if (R() > 0.3) { const x = -w / 2 + 0.05 + k * (w - 0.1) / 3; bx(g, plain(['#c8b48f', '#3e6fa8', '#d9d9d6', '#b0623f'][Math.floor(R() * 4)], { roughness: 0.9 }), x, y + 0.02, -d / 2 + 0.05, x + (w - 0.1) / 3 - 0.04, y + 0.02 + 0.15 + R() * 0.15, d / 2 - 0.05); }
      }
    },
    toolWall: (g, w, d, h, c) => {
      bx(g, plain('#7d8288', { roughness: 0.6 }), -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.02);
      const R = rng(hashStr('tw'));
      for (let i = 0; i < 14; i++) { const x = -w / 2 + 0.1 + R() * (w - 0.2), y = 0.1 + R() * (h - 0.3); bx(g, plain(['#c43d2e', '#1d1e20', '#d9b26a', '#2f6db5'][i % 4], { roughness: 0.5 }), x - 0.015, y, -d / 2 + 0.02, x + 0.015, y + 0.15 + R() * 0.15, -d / 2 + 0.05); }
    },
    evCharger: (g, w, d, h, c) => {
      rb(g, plain('#f4f4f2', { roughness: 0.35 }), -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.03);
      bx(g, MATS.glow('#57c26a'), -w * 0.3, h * 0.7, d / 2, w * 0.3, h * 0.75, d / 2 + 0.005);
      cy(g, MATS.black(), w / 2 + 0.03, -0.6, 0, 0.012, 0.8);
    },
    bikes: (g, w, d, h, c) => {
      const fr = plain(c, { roughness: 0.4, metalness: 0.4 }), bk = MATS.black();
      const one = (x) => {
        for (const z of [-d / 2 + 0.33, d / 2 - 0.33]) { const t = new T.Mesh(new T.TorusGeometry(0.32, 0.025, 6, 24), bk); t.rotation.y = Math.PI / 2; t.position.set(x, 0.34, z); g.add(t); }
        const a = bx(g, fr, -0.015, -0.015, -0.4, 0.015, 0.015, 0.4); a.position.set(x, 0.6, 0); a.rotation.x = 0.15;
        const b2 = bx(g, fr, -0.015, -0.3, -0.015, 0.015, 0.3, 0.015); b2.position.set(x, 0.55, -d / 2 + 0.45); b2.rotation.x = 0.3;
        rb(g, bk, x - 0.06, h - 0.1, 0.25, x + 0.06, h - 0.06, 0.45, 0.02);
        bx(g, bk, x - 0.25, h - 0.05, -d / 2 + 0.35, x + 0.25, h - 0.03, -d / 2 + 0.38);
      };
      if (w > 0.6) { one(-w / 4); one(w / 4); } else one(0);
    },
    spot: (g, w, d, h, c) => { cy(g, MATS.chrome(), 0, h - 0.01, 0, w / 2, 0.01, null, 20); cy(g, MATS.glow('#fff4dc'), 0, h - 0.012, 0, w * 0.35, 0.004, null, 20); },
    wallLight: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      bx(g, m, -0.05, h * 0.3, -d / 2, 0.05, h * 0.7, -d / 2 + 0.02);
      cy(g, MATS.glow('#fff1d6'), 0, h * 0.2, -d / 2 + 0.07, w * 0.35, h * 0.6, w * 0.45, 20);
    },
    trackLight: (g, w, d, h, c) => {
      const m = plain(c, { roughness: 0.4 });
      bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2);
      const n = Math.max(2, Math.round(w / 0.5));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; cy(g, m, x, 0.0, 0, 0.035, h - 0.04, 0.03, 16); cy(g, MATS.glow('#fff4dc'), x, -0.002, 0, 0.025, 0.004); }
    },
    smoke: (g, w, d, h, c) => { cy(g, plain('#f4f4f2', { roughness: 0.3 }), 0, 0, 0, w / 2, h, w / 2.2, 20); cy(g, MATS.glow('#e04040'), w * 0.2, -0.002, 0, 0.004, 0.003, null, 8); },
    chandelier: (g, w, d, h, c) => {
      const m = MATS.metal(c);
      cy(g, m, 0, h - 0.02, 0, 0.06, 0.02);
      cy(g, m, 0, h * 0.4, 0, 0.008, h * 0.6);
      const ring = new T.Mesh(new T.TorusGeometry(w * 0.4, 0.012, 6, 32), m); ring.rotation.x = Math.PI / 2; ring.position.y = h * 0.4; g.add(ring);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; sph(g, MATS.glow('#fff1d6'), Math.cos(a) * w * 0.4, h * 0.4 + 0.06, Math.sin(a) * w * 0.4, 0.045); }
    },
    hotTub: (g, w, d, h, c) => {
      const round = Math.abs(w - d) < 0.05 && w < 2.1;
      const m = c === '#6e4a32' ? MATS.wood(c) : plain(c, { roughness: 0.6 });
      if (round) {
        cy(g, m, 0, 0, 0, w / 2, h, w / 2, 32);
        cy(g, plain('#4fb3d9', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }), 0, h - 0.12, 0, w / 2 - 0.08, 0.03, null, 32);
      } else {
        rb(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.06);
        bx(g, plain('#4fb3d9', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }), -w / 2 + 0.1, h - 0.12, -d / 2 + 0.1, w / 2 - 0.1, h - 0.09, d / 2 - 0.1);
      }
      bx(g, m, -0.3, 0, d / 2, 0.3, 0.3, d / 2 + 0.35);
    },
    greenhouse: (g, w, d, h, c) => {
      const fr = MATS.metal('#e9eaec'), gl = MATS.glass();
      const wallH = h * 0.6;
      bx(g, gl, -w / 2, 0.1, -d / 2, w / 2, wallH, -d / 2 + 0.01); bx(g, gl, -w / 2, 0.1, d / 2 - 0.01, w / 2, wallH, d / 2);
      for (const sx of [-1, 1]) bx(g, gl, sx * w / 2 - 0.005, 0.1, -d / 2, sx * w / 2 + 0.005, wallH, d / 2);
      for (const sx of [-1, 1]) { const r = bx(g, gl, -w * 0.29, -0.005, -d / 2, w * 0.29, 0.005, d / 2); r.position.set(sx * w / 4, wallH + (h - wallH) / 2, 0); r.rotation.z = -sx * Math.atan2(h - wallH, w / 2); }
      const n = Math.max(2, Math.round(d / 0.6));
      for (let i = 0; i <= n; i++) { const z = -d / 2 + (d * i) / n; for (const sx of [-1, 1]) bx(g, fr, sx * w / 2 - 0.02, 0, z - 0.02, sx * w / 2 + 0.02, wallH, z + 0.02); }
      bx(g, fr, -0.02, h - 0.02, -d / 2, 0.02, h, d / 2);
      bx(g, MATS.soil(), -w / 2 + 0.1, 0, -d / 2 + 0.1, -0.3, 0.25, d / 2 - 0.1); bx(g, MATS.soil(), 0.3, 0, -d / 2 + 0.1, w / 2 - 0.1, 0.25, d / 2 - 0.1);
      for (let i = 0; i < 10; i++) sp(g, MATS.leaf('#5f9a3c'), (i % 2 ? 1 : -1) * w * 0.3, 0.4, -d / 2 + 0.3 + Math.floor(i / 2) * (d - 0.6) / 4, 0.14, 1, 1.2, 1, 0);
    },
    playground: (g, w, d, h, c) => {
      const m = MATS.wood(c);
      const tw = 1.4;
      for (const sx of [0, 1]) for (const sz of [-1, 1]) bx(g, m, -w / 2 + sx * tw - 0.05, 0, sz * tw / 2 - 0.05, -w / 2 + sx * tw + 0.05, h - 0.6, sz * tw / 2 + 0.05);
      bx(g, m, -w / 2, 1.3, -tw / 2, -w / 2 + tw, 1.38, tw / 2);
      const k = 'pgr|' + tw;
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(tw * 0.78, 0.7, 4, 1));
      const rf = new T.Mesh(GEO.get(k), plain('#3d6b3a', { flatShading: true })); rf.rotation.y = Math.PI / 4; rf.position.set(-w / 2 + tw / 2, h - 0.25, 0); g.add(rf);
      const sl = bx(g, plain('#2f6db5', { roughness: 0.4 }), 0, -0.02, -0.25, 2.2, 0.02, 0.25); sl.position.set(-w / 2 + tw + 0.05, 1.32, 0); sl.rotation.z = -0.55;
      const sw = new T.Group(); const sww = Math.max(1.2, Math.min(2.4, w - tw - 0.4)); FURN.swing(sw, sww, Math.min(1.5, d), 2.2, c); sw.position.set(-w / 2 + tw + 0.3 + sww / 2, 0, -d / 2 + 0.8); g.add(sw);
    },
    sandbox: (g, w, d, h, c) => {
      const m = MATS.wood('#c9a27a');
      for (const sz of [-1, 1]) bx(g, m, -w / 2, 0, sz * d / 2 - 0.05, w / 2, h, sz * d / 2 + 0.05);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.05, 0, -d / 2, sx * w / 2 + 0.05, h, d / 2);
      bx(g, plain('#e6d3a3', { roughness: 1 }), -w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, h - 0.08, d / 2 - 0.05);
    },
    bikeShelter: (g, w, d, h, c) => {
      const m = c === '#c9a27a' ? MATS.wood(c) : plain(c, { roughness: 0.5 });
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.04, 0, -d / 2, sx * w / 2 + 0.04, h, -d / 2 + 0.08);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.03);
      const rf = bx(g, plain('#cfe4f2', { roughness: 0.1, transparent: true, opacity: 0.5 }), -w / 2 - 0.05, -0.01, -d / 2, w / 2 + 0.05, 0.01, d / 2 + 0.1); rf.position.y = h; rf.rotation.x = 0.12;
      const bk = new T.Group(); FURN.bikes(bk, 0.7, 1.8, 1.05, '#2f6db5'); bk.rotation.y = Math.PI / 2; bk.position.z = 0.1; g.add(bk);
    },
    raisedBed: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50');
      for (const sz of [-1, 1]) bx(g, m, -w / 2, 0, sz * d / 2 - 0.03, w / 2, h, sz * d / 2 + 0.03);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.03, 0, -d / 2, sx * w / 2 + 0.03, h, d / 2);
      bx(g, MATS.soil(), -w / 2 + 0.03, 0, -d / 2 + 0.03, w / 2 - 0.03, h - 0.04, d / 2 - 0.03);
      const R = rng(hashStr('rb' + w));
      for (let i = 0; i < 8; i++) sp(g, MATS.leaf(R() > 0.5 ? '#5f9a3c' : '#7aa84a'), -w / 2 + 0.15 + (i % 4) * (w - 0.3) / 3, h + 0.08, (i < 4 ? -1 : 1) * d * 0.22, 0.1 + R() * 0.05, 1, 0.8, 1, 0);
    },
    boulder: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr('bd' + (it ? it.id : '') + w));
      const o = sp(g, plain('#8f8b84', { roughness: 0.95, flatShading: true }), 0, h * 0.35, 0, 1, w / 2, h * 0.65, d / 2, 1);
      o.rotation.y = R() * 6;
      sp(g, plain('#7c7872', { roughness: 0.95, flatShading: true }), w * 0.35, h * 0.15, d * 0.2, 1, w * 0.18, h * 0.25, d * 0.18, 0);
    },
    birch: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr('br' + (it ? it.id : '')));
      cy(g, plain('#ece9e2', { roughness: 0.8 }), 0, 0, 0, 0.12, h * 0.75, 0.07, 10);
      for (let i = 0; i < 6; i++) bx(g, MATS.black(), -0.125, 0.4 + R() * h * 0.6, -0.02, -0.11, 0.45 + R() * h * 0.6, 0.02);
      for (let i = 0; i < 6; i++) { const a = R() * 6.28, rr = R() * w * 0.2; sp(g, leafSmooth(R() > 0.5 ? '#6a9a3e' : '#5f8c38'), Math.cos(a) * rr, h * (0.55 + R() * 0.35), Math.sin(a) * rr, w * (0.15 + R() * 0.07), 1, 1.3, 1, 1); }
      g.add(leafCards(R, 0, h * 0.72, 0, w * 0.36, h * 0.24, w * 0.16, 110, '#7aa84a'));
    },
    pine: (g, w, d, h, c, def, it) => {
      const R = rng(hashStr('pn' + (it ? it.id : '')));
      cy(g, plain('#8a5a3a', { roughness: 1 }), 0, 0, 0, 0.2, h * 0.8, 0.1, 10);
      for (let i = 0; i < 5; i++) { const a = R() * 6.28, rr = R() * w * 0.15; sp(g, leafSmooth('#26482a'), Math.cos(a) * rr, h * (0.7 + R() * 0.25), Math.sin(a) * rr, w * (0.18 + R() * 0.07), 1, 0.55, 1, 1); }
      g.add(leafCards(R, 0, h * 0.82, 0, w * 0.34, h * 0.14, w * 0.18, 110, '#355f30', true));
    },
    pergola: (g, w, d, h, c) => {
      const m = c === '#c9a27a' ? MATS.wood(c) : plain(c, { roughness: 0.5 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * (w / 2 - 0.06) - 0.06, 0, sz * (d / 2 - 0.06) - 0.06, sx * (w / 2 - 0.06) + 0.06, h, sz * (d / 2 - 0.06) + 0.06);
      for (const sz of [-1, 1]) bx(g, m, -w / 2, h - 0.2, sz * (d / 2 - 0.06) - 0.04, w / 2, h, sz * (d / 2 - 0.06) + 0.04);
      const n = Math.max(4, Math.round(w / 0.25));
      for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.05 + ((w - 0.1) * i) / n; bx(g, m, x - 0.02, h - 0.15, -d / 2, x + 0.02, h, d / 2); }
    },
    firepit: (g, w, d, h, c) => {
      const r = Math.min(w, d) / 2;
      cy(g, plain('#6b6e72', { roughness: 0.95 }), 0, 0, 0, r, h, r, 20);
      cy(g, MATS.black(), 0, h - 0.05, 0, r - 0.12, 0.06, null, 20);
      for (let i = 0; i < 4; i++) { const o = bx(g, MATS.bark(), -0.25, -0.04, -0.04, 0.25, 0.04, 0.04); o.position.y = h + 0.03; o.rotation.y = i * 0.8; }
      sp(g, MATS.glow('#ff8a2c'), 0, h + 0.12, 0, 0.12, 1, 1.6, 1, 0);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; const b = new T.Group(); FURN.bench(b, 1.2, 0.45, 0.45, '#a77a50'); b.position.set(Math.cos(a) * (r + 0.9), 0, Math.sin(a) * (r + 0.9)); b.rotation.y = -a - Math.PI / 2; g.add(b); }
    },
    parasol: (g, w, d, h, c) => {
      cy(g, MATS.black(), 0, 0, 0, 0.25, 0.08, null, 20);
      cy(g, MATS.metal('#9aa0a6'), 0, 0, 0, 0.02, h);
      const k = 'para|' + w.toFixed(2);
      if (!GEO.has(k)) GEO.set(k, new T.ConeGeometry(w / 2, 0.45, 8, 1, true));
      const o = new T.Mesh(GEO.get(k), plain(c, { roughness: 0.95, side: T.DoubleSide })); o.position.y = h - 0.15; g.add(o);
    },
    rainTank: (g, w, d, h, c) => { rb(g, plain('#3e6fa8', { roughness: 0.6 }), -0.3, 0, -0.3, 0.3, 0.12, 0.3, 0.03); cy(g, MATS.black(), 0, 0.12, 0, 0.25, 0.02, null, 20); },
    bins: (g, w, d, h, c) => {
      const m = MATS.wood('#8e8a83');
      bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.03);
      for (const sx of [-1, 1]) bx(g, m, sx * w / 2 - 0.02, 0, -d / 2, sx * w / 2 + 0.02, h, d / 2);
      bx(g, plain('#3b3f45'), -w / 2, h, -d / 2, w / 2, h + 0.03, d / 2);
      ['#2f6db5', '#5f9a3c', '#3b3f45'].forEach((col, i) => { const x = -w / 2 + 0.12 + i * (w - 0.24) / 3 + 0.27; rb(g, plain(col, { roughness: 0.6 }), x - 0.28, 0, -d / 2 + 0.08, x + 0.28, h - 0.15, d / 2 - 0.05, 0.03); });
    },
    pond: (g, w, d, h, c) => {
      const o = cy(g, plain('#9a948a', { roughness: 0.95 }), 0, 0, 0, w / 2, 0.06, w / 2, 32); o.scale.z = d / w;
      const wt = cy(g, plain('#3f8db5', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.9 }), 0, 0.03, 0, w / 2 - 0.2, 0.04, w / 2 - 0.2, 32); wt.scale.z = (d - 0.4) / (w - 0.4);
      for (let i = 0; i < 3; i++) { const lp = cy(g, MATS.leaf('#5f9a3c'), -w * 0.2 + i * 0.3, 0.075, d * 0.1 - i * 0.2, 0.12, 0.005, null, 12); lp.scale.z = 0.9; }
    },
    doghouse: (g, w, d, h, c) => {
      const m = c === '#b88a5a' ? MATS.wood(c) : plain(c, { roughness: 0.8 });
      const wh = h * 0.6;
      bx(g, m, -w / 2, 0.05, -d / 2, w / 2, wh, d / 2);
      for (const sx of [-1, 1]) { const r = bx(g, plain('#3b3f45', { roughness: 0.7 }), -w * 0.36, -0.015, -d / 2 - 0.05, w * 0.36, 0.015, d / 2 + 0.05); r.position.set(sx * w / 4, wh + (h - wh) / 2, 0); r.rotation.z = -sx * 0.7; }
      bx(g, MATS.black(), -0.15, 0.05, d / 2, 0.15, 0.4, d / 2 + 0.005);
    },
    hammock: (g, w, d, h, c) => {
      const m = MATS.wood('#a77a50');
      bx(g, m, -0.05, 0, -d / 2, 0.05, 0.08, d / 2);
      for (const sz of [-1, 1]) { const o = bx(g, m, -0.04, 0, -0.04, 0.04, h + 0.1, 0.04); o.position.set(0, h / 2, sz * (d / 2 - 0.25)); o.rotation.x = sz * 0.35; }
      const k = 'ham|' + d.toFixed(2);
      if (!GEO.has(k)) { const c2 = new T.QuadraticBezierCurve3(new T.Vector3(0, h, -d / 2 + 0.3), new T.Vector3(0, 0.1, 0), new T.Vector3(0, h, d / 2 - 0.3)); GEO.set(k, new T.TubeGeometry(c2, 20, 0.35, 8, false)); }
      const o = new T.Mesh(GEO.get(k), plain('#e9d8b8', { roughness: 1, side: T.DoubleSide })); o.scale.set(1, 1, 1); g.add(o);
    },
    barrelSauna: (g, w, d, h, c) => {
      const m = MATS.wood('#b88a5a');
      const k = 'brl|' + w.toFixed(2) + '|' + d.toFixed(2);
      if (!GEO.has(k)) { const cg = new T.CylinderGeometry(w / 2, w / 2, d, 24, 1, false); cg.rotateX(Math.PI / 2); GEO.set(k, cg); }
      const o = new T.Mesh(GEO.get(k), m); o.position.y = w / 2 + 0.1; g.add(o);
      for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) { const t = new T.Mesh(new T.TorusGeometry(w / 2 + 0.01, 0.02, 6, 28), MATS.black()); t.position.set(0, w / 2 + 0.1, z); g.add(t); }
      bx(g, MATS.glass(), -0.3, 0.2, d / 2 + 0.005, 0.3, 1.8, d / 2 + 0.01);
      cy(g, MATS.black(), w * 0.2, w + 0.05, -d / 4, 0.07, 0.6);
      for (const z of [-d / 2 + 0.5, d / 2 - 0.5]) bx(g, m, -w / 2 + 0.1, 0, z - 0.06, w / 2 - 0.1, 0.25, z + 0.06);
    },
  };
  /** Stalviršio medžiaga: pasirinkta (it.top) arba parinkta pagal fasadų spalvą. */
  function topMat(c, topId, fallback) {
    const tm = topId && N.MAT[topId];
    if (tm) return tm.tex === 'wood' ? MATS.wood(tm.color) : tm.tex === 'seam' ? MATS.metal(tm.color) : plain(tm.color, { roughness: tm.tex === 'marble' || tm.tex === 'stone' ? 0.18 : 0.3 });
    return plain(fallback || (isLight(c) ? (c === '#f2f2ef' ? '#c9a27a' : '#3a3b3d') : '#ece9e2'), { roughness: 0.25 });
  }
  function kitchenRun(g, w, d, h, c, upper, topId, bare, fx) {
    if (fx === 'none') bare = true;
    const m = plain(c, { roughness: 0.4 });
    const topM = topMat(c, topId);
    const z0 = -d / 2, zb = -d / 2 + Math.min(0.6, d - 0.02);
    const gap = plain('#1d1d1f'), hm = MATS.metal('#9aa0a6');
    bx(g, m, -w / 2, 0.1, z0, w / 2, 0.86, zb);
    bx(g, gap, -w / 2 + 0.01, 0, z0, w / 2 - 0.01, 0.1, zb - 0.05);
    const n = Math.max(1, Math.round(w / 0.6));
    cabinetFronts(g, -w / 2, w / 2, 0.1, 0.86, zb, n, hm, gap, false, m);
    bx(g, topM, -w / 2, 0.86, z0, w / 2, 0.9, zb + 0.02);
    // kriauklė ir kaitlentė
    const sx = fx === 'sink' ? 0 : w > 1.2 ? w / 2 - 0.45 : 0;
    const noSink = fx === 'hob';
    if (!bare && !noSink) bx(g, MATS.metal('#c7cacc'), sx - 0.25, 0.885, z0 + 0.12, sx + 0.25, 0.901, z0 + 0.5);
    if (!bare && !noSink) cy(g, MATS.chrome(), sx, 0.9, z0 + 0.07, 0.015, 0.28);
    if (!bare && !noSink) bx(g, MATS.chrome(), sx - 0.012, 1.15, z0 + 0.07, sx + 0.012, 1.17, z0 + 0.25);
    if ((w > 1.2 || fx === 'hob') && !bare && fx !== 'sink') {
      const hx = fx === 'hob' ? 0 : -w / 2 + 0.6;
      bx(g, MATS.screen(), hx - 0.3, 0.9, z0 + 0.06, hx + 0.3, 0.905, z0 + 0.56);
      for (const [ox, oz, r] of [[-0.15, 0.17, 0.1], [0.15, 0.17, 0.08], [-0.15, 0.42, 0.08], [0.15, 0.42, 0.1]]) cy(g, plain('#3a3c40', { roughness: 0.3 }), hx + ox, 0.905, z0 + oz, r, 0.001, null, 24);
      if (upper) { bx(g, MATS.metal('#c7cacc'), hx - 0.3, 1.55, z0, hx + 0.3, 1.65, z0 + 0.5); }
    }
    if (upper && h > 1.6) {
      bx(g, plain('#ecebe7', { roughness: 0.3 }), -w / 2, 0.9, z0, w / 2, 1.45, z0 + 0.01);
      const hood = !bare && fx !== 'sink' && (w > 1.2 || fx === 'hob');
      const hc = fx === 'hob' ? 0 : -w / 2 + 0.6;
      const ux0 = hood ? hc - 0.3 : -w / 2, ux1 = hood ? hc + 0.3 : w / 2;
      if (hood) { bx(g, m, -w / 2, 1.75, z0, w / 2, h, z0 + 0.35); }
      for (const [a0, a1] of hood ? [[-w / 2, ux0], [ux1, w / 2]] : [[-w / 2, w / 2]]) {
        if (a1 - a0 < 0.05) continue;
        bx(g, m, a0, 1.45, z0, a1, h, z0 + 0.35);
        cabinetFronts(g, a0, a1, 1.45, h, z0 + 0.35, Math.max(1, Math.round((a1 - a0) / 0.6)), hm, gap, false, m);
      }
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.02, 1.44, z0 + 0.05, w / 2 - 0.02, 1.445, z0 + 0.3);
    }
  }

  /** Kampinė spintelė: sienos vietinėse -z ir +x pusėse; vidinis kampas (-x,+z) – durelės. */
  function kitchenCorner(g, w, d, h, c, upper, topId) {
    const m = plain(c, { roughness: 0.4 }), topM = topMat(c, topId), gap = plain('#1d1d1f'), hm = MATS.metal('#9aa0a6');
    const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, k = 0.62;
    const xi = x1 - k, zi = z0 + k; // vidinio kampo taškas
    bx(g, m, x0, 0.1, z0, x1, 0.86, zi);
    bx(g, m, xi, 0.1, zi, x1, 0.86, z1);
    bx(g, gap, x0 + 0.01, 0, z0, x1 - 0.01, 0.1, zi - 0.05);
    bx(g, gap, xi + 0.05, 0, zi - 0.06, x1 - 0.01, 0.1, z1 - 0.01);
    bx(g, gap, (x0 + xi) / 2 - 0.002, 0.11, zi, (x0 + xi) / 2 + 0.002, 0.85, zi + 0.004);
    bx(g, hm, xi - 0.1, 0.78, zi, xi - 0.02, 0.79, zi + 0.025);
    bx(g, gap, xi - 0.004, 0.1, zi, xi, 0.86, z1 - 0.01);
    bx(g, topM, x0, 0.86, z0, x1, 0.9, zi + 0.02);
    bx(g, topM, xi - 0.02, 0.86, zi, x1, 0.9, z1);
    if (upper && h > 1.6) {
      bx(g, plain('#ecebe7', { roughness: 0.3 }), x0, 0.9, z0, x1, 1.45, z0 + 0.01);
      bx(g, plain('#ecebe7', { roughness: 0.3 }), x1 - 0.01, 0.9, z0, x1, 1.45, z1);
      const u = 0.35;
      bx(g, m, x0, 1.45, z0, x1, h, z0 + u);
      bx(g, m, x1 - u, 1.45, z0 + u, x1, h, z1);
      bx(g, gap, (x0 + x1 - u) / 2 - 0.002, 1.46, z0 + u, (x0 + x1 - u) / 2 + 0.002, h - 0.01, z0 + u + 0.004);
      bx(g, hm, x1 - u - 0.1, 1.5, z0 + u, x1 - u - 0.02, 1.51, z0 + u + 0.025);
      bx(g, MATS.glow('#fff4dc'), x0 + 0.02, 1.44, z0 + 0.05, x1 - 0.02, 1.445, z0 + 0.3);
    }
  }
  /** Dekoratyvinės pagalvėlės ant sofos atlošo. */
  function pillows(g, w, d, n, c) {
    const pal = ['#d9b26a', '#e9e4da', '#3e4a5c', '#b0623f', '#6f7d5c'];
    const cols = pal.filter((x) => x !== c);
    const seatW = w - 0.34, z = -d / 2 + 0.2 + 0.07;
    for (let i = 0; i < n; i++) {
      const x = -seatW / 2 + (seatW * (i + 0.5)) / n * (n > 2 ? 1 : 0.8) + (n > 2 ? 0 : seatW * 0.1);
      const pv = new T.Group(); pv.position.set(x, 0.62, z); pv.rotation.set(-0.25, (i - (n - 1) / 2) * 0.12, (i % 2 ? 0.08 : -0.06)); g.add(pv);
      rb(pv, MATS.fabric(cols[i % cols.length]), -0.21, -0.19, -0.06, 0.21, 0.19, 0.06, 0.05);
    }
  }

  /* ================= Laiptai ================= */
  /** Laiptų centrinė linija vietinėmis koordinatėmis (cm), nuo apačios iki viršaus. */
  function stairLocalPath(def, w, d) {
    const k = def.stairs;
    if (k === 'L') { const fw = Math.min(110, w / 2); return [[-w / 2 + fw / 2, d / 2], [-w / 2 + fw / 2, -d / 2 + fw / 2], [w / 2, -d / 2 + fw / 2]]; }
    if (k === 'U') { const fw = (w - 10) / 2, ld = Math.min(100, d * 0.35); return [[-w / 2 + fw / 2, d / 2], [-w / 2 + fw / 2, -d / 2 + ld / 2], [w / 2 - fw / 2, -d / 2 + ld / 2], [w / 2 - fw / 2, d / 2]]; }
    if (k === 'spiral') {
      const R = Math.min(w, d) / 2 * 0.6, pts = [];
      for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + (i / 16) * Math.PI * 2 * 0.85; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
      return pts;
    }
    return [[0, d / 2], [0, -d / 2]];
  }
  N.stairWorldPath = (it) => {
    const def = N.ITEMS[it.cat]; if (!def || !def.stairs) return null;
    const dd = N.itemDims(it);
    const a = ((it.rot || 0) * Math.PI) / 180;
    return stairLocalPath(def, dd.w, dd.d).map((q) => { const r = G.rot(q, a); return [r[0] + it.x, r[1] + it.y]; });
  };
  /** Pažanga 0..1 laiptais, jei taškas jų plote; kitaip null. */
  function stairProgress(it, pt) {
    const def = N.ITEMS[it.cat]; const dd = N.itemDims(it);
    const a = ((it.rot || 0) * Math.PI) / 180;
    const l = G.rot([pt[0] - it.x, pt[1] - it.y], -a);
    if (def.stairs === 'spiral') { if (Math.hypot(l[0], l[1]) > Math.min(dd.w, dd.d) / 2 + 5) return null; }
    else if (Math.abs(l[0]) > dd.w / 2 + 5 || Math.abs(l[1]) > dd.d / 2 + 5) return null;
    const path = stairLocalPath(def, dd.w, dd.d);
    let tot = 0; const segs = [];
    for (let i = 0; i < path.length - 1; i++) { const L = G.dist(path[i], path[i + 1]); segs.push({ a: path[i], b: path[i + 1], s: tot, L }); tot += L; }
    let best = null;
    for (const s of segs) { const pr = G.proj(s.a, s.b, l); if (!best || pr.d < best.d) best = { d: pr.d, t: (s.s + pr.tc * s.L) / tot }; }
    if (def.stairs === 'L' || def.stairs === 'U') {
      // už laiptų juostos (pvz. tuščias kampas) – ne laiptai
      if (best.d > Math.min(dd.w, dd.d) * 0.4) return null;
    }
    return best ? N.clamp(best.t, 0, 1) : null;
  }

  function buildStairs(g, it, def, w, d, rise, col) {
    const isWood = col === '#c9a27a';
    const tm = isWood ? MATS.wood(col) : plain(col, { roughness: col === '#8f8c88' ? 0.9 : 0.5 });
    const sm = plain(col === '#f2f2ef' ? '#f2f2ef' : '#3b3f45', { roughness: 0.5 });
    const rail = MATS.metal('#3b3f45');
    const sgm = N.stairGeom && N.App && N.App.p ? N.stairGeom(it, N.App.p) : null;
    const n = sgm && Math.abs(sgm.H - rise * 100) < 1 ? sgm.n : Math.max(3, Math.round(rise / 0.175));
    const r = rise / n;
    // turėklai pagal N.stairGeom(...).rail: kuriuose šonuose ir kokio aukščio (stairs.js)
    const RL = sgm && sgm.rail, RH = RL ? RL.h / 100 : 0.9;
    const railOn = (id) => (RL ? RL.rails.includes(id) : id === 'right' || id === 'outer' || id === 'inner');
    const path = stairLocalPath(def, w * 100, d * 100).map((q) => [q[0] / 100, q[1] / 100]);
    if (def.stairs === 'spiral') {
      const R = Math.min(w, d) / 2;
      cy(g, sm, 0, 0, 0, 0.06, rise + 0.9);
      const tot = Math.PI * 2 * 0.85;
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + ((i + 0.5) / n) * tot;
        const tg = new T.Group();
        const k = 'wedge|' + R.toFixed(2) + '|' + n;
        if (!GEO.has(k)) {
          const s = new T.Shape(); const da = tot / n * 0.55;
          s.moveTo(0, 0); s.lineTo(Math.cos(-da) * R, Math.sin(-da) * R); s.lineTo(Math.cos(da) * R, Math.sin(da) * R); s.lineTo(0, 0);
          const eg = new T.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }); eg.rotateX(-Math.PI / 2);
          GEO.set(k, eg);
        }
        const tr = new T.Mesh(GEO.get(k), tm);
        tr.position.y = (i + 1) * r - 0.045;
        // plano kampas a (y žemyn) → three sukimas apie Y: −a
        tr.rotation.y = -a;
        g.add(tr);
        const px = Math.cos(a) * (R - 0.04), pz = Math.sin(a) * (R - 0.04);
        if (railOn('outer')) cy(g, rail, px, (i + 1) * r, pz, 0.01, RH, null, 6);
      }
      return;
    }
    // laiptelių išdėstymas pagal kelią
    let tot = 0; const segs = [];
    for (let i = 0; i < path.length - 1; i++) { const L = G.dist(path[i], path[i + 1]); segs.push({ a: path[i], b: path[i + 1], L }); tot += L; }
    const fw = def.stairs === 'L' ? Math.min(1.1, w / 2) : def.stairs === 'U' ? (w - 0.1) / 2 : w;
    const at = (s) => { // taškas ir kryptis kelio atstume s
      for (const sg of segs) { if (s <= sg.L + 1e-6) { const f = s / sg.L; return { p: [sg.a[0] + (sg.b[0] - sg.a[0]) * f, sg.a[1] + (sg.b[1] - sg.a[1]) * f], dir: [(sg.b[0] - sg.a[0]) / sg.L, (sg.b[1] - sg.a[1]) / sg.L] }; } s -= sg.L; }
      const sg = segs[segs.length - 1]; return { p: sg.b, dir: [(sg.b[0] - sg.a[0]) / sg.L, (sg.b[1] - sg.a[1]) / sg.L] };
    };
    const go = tot / n;
    for (let i = 0; i < n; i++) {
      const s0 = i * go, s1 = (i + 1) * go;
      const A0 = at(s0 + 0.001), A1 = at(s1 - 0.001);
      const mid = at((s0 + s1) / 2);
      const turn = Math.abs(A0.dir[0] * A1.dir[0] + A0.dir[1] * A1.dir[1]) < 0.5;
      const dir = mid.dir;
      const y = (i + 1) * r;
      const tg = new T.Group();
      const len = turn ? fw : go + 0.03;
      bx(tg, tm, -fw / 2, -0.045, -len / 2, fw / 2, 0, len / 2);
      if (!turn) bx(tg, sm, -fw / 2 + 0.01, -r, len / 2 - 0.03, fw / 2 - 0.01, -0.045, len / 2 - 0.01);
      tg.position.set(turn ? (A0.p[0] + A1.p[0]) / 2 + (A0.dir[0] - A1.dir[0]) * 0 : mid.p[0], y, turn ? (A0.p[1] + A1.p[1]) / 2 : mid.p[1]);
      if (turn) { const c = segs.find((sg, k) => k > 0 && Math.abs(G.dist(sg.a, mid.p)) < fw); tg.position.set(c ? c.a[0] : mid.p[0], y, c ? c.a[1] : mid.p[1]); }
      // kryptis: vietinis −z žiūri į kelio kryptį
      tg.rotation.y = Math.atan2(dir[0], dir[1]) + Math.PI;
      g.add(tg);
      // turėklų stovai: tiesiems – pasirinktuose šonuose, L ir U – vidinėje (atviroje) pusėje
      if (i % 2 === 0) {
        if (def.stairs === 'straight') {
          for (const [id, sx] of [['left', -1], ['right', 1]]) if (railOn(id)) cy(g, rail, sx * (fw / 2 - 0.04), y, mid.p[1], 0.012, RH, null, 6);
        } else if (railOn('inner') || (RL && RL.rails.length)) {
          const side = def.stairs === 'U' ? -1 : 1;
          const nx = -dir[1] * side, nz = dir[0] * side;
          cy(g, rail, mid.p[0] + nx * (fw / 2 - 0.04), y, mid.p[1] + nz * (fw / 2 - 0.04), 0.012, RH, null, 6);
        }
      }
    }
    // šoninės sijos tiesiems laiptams
    if (def.stairs === 'straight') {
      const Lr = Math.hypot(d, rise);
      for (const sx of [-1, 1]) {
        const o = bx(g, sm, -0.025, -0.15, -Lr / 2, 0.025, 0.05, Lr / 2);
        o.position.set(sx * (w / 2 - 0.025), rise / 2, 0);
        o.rotation.x = Math.atan2(rise, d);
      }
      for (const [id, sx] of [['left', -1], ['right', 1]]) {
        if (!railOn(id)) continue;
        const hr = bx(g, rail, -0.02, -0.02, -Lr / 2, 0.02, 0.02, Lr / 2);
        hr.position.set(sx * (w / 2 - 0.04), rise / 2 + RH, 0); hr.rotation.x = Math.atan2(rise, d);
        hr.userData.rail = id;
      }
    }
  }

  /** Sujungia grupės tinklelius pagal medžiagą (mažiau piešimo kvietimų). */
  function mergeByMaterial(group) {
    group.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(group.matrixWorld).invert();
    const buckets = new Map();
    group.traverse((m) => {
      if (!m.isMesh) return;
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      const mx = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld);
      g.applyMatrix4(mx);
      const k = m.material.uuid;
      if (!buckets.has(k)) buckets.set(k, { mat: m.material, geos: [] });
      buckets.get(k).geos.push(g);
    });
    const out = [];
    for (const { mat, geos } of buckets.values()) {
      let n = 0; geos.forEach((g) => (n += g.attributes.position.count));
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let o = 0;
      for (const g of geos) {
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        uv.set(g.attributes.uv.array.subarray(0, g.attributes.position.count * 2), o * 2);
        o += g.attributes.position.count;
        g.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      out.push({ geo, mat });
    }
    return out;
  }

  const ITEM_CACHE = new Map();
  /** Daikto geometrija (sulieta pagal medžiagą). low=true – „paprastas“ variantas toliems daiktams (LOD): be nuožulnų, rečiau suskaidyti apvalumai. */
  function buildParts(def, it, w, d, h, col, rise, low) {
    const tmp = new T.Group();
    LOW = !!low;
    try {
      if (def.stairs) buildStairs(tmp, it, def, w, d, rise, col);
      else (FURN[def.model] || (N.FURN_EXT && N.FURN_EXT[def.model]) || FURN.table)(tmp, w, d, h, col, def, it);
    } catch (e) { console.error('Baldas', it.cat, e); }
    finally { LOW = false; }
    return mergeByMaterial(tmp);
  }
  /** Pagrindas po stovinčiu baldu: minkšta kontaktinė pustamsė (viena sulieta geometrija; kraštai – skaidrumas viršūnėse). */
  const SHADOW_MAT = new T.MeshBasicMaterial({ color: '#000000', vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  SHADOW_MAT.userData.cached = true;
  function contactShadowMesh(list, li) {
    if (!list.length) return null;
    const pos = [], col = [], idx = [];
    for (const b of list) {
      const c = Math.cos(b.rot), sn = Math.sin(b.rot);
      const a0 = Math.max(0.05, b.w / 2 - 0.02), b0 = Math.max(0.05, b.d / 2 - 0.02), a1 = b.w / 2 + 0.085, b1 = b.d / 2 + 0.085;
      const base = pos.length / 3;
      const pt = (x, z, al) => { pos.push(b.x + x * c + z * sn, b.y, b.z - x * sn + z * c); col.push(0, 0, 0, al); };
      const A = b.alpha;
      pt(-a0, -b0, A); pt(a0, -b0, A); pt(a0, b0, A); pt(-a0, b0, A);
      pt(-a1, -b1, 0); pt(a1, -b1, 0); pt(a1, b1, 0); pt(-a1, b1, 0);
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2); // vidus
      for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(base + k, base + k2, base + 4 + k2, base + k, base + 4 + k2, base + 4 + k); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 4));
    g.setIndex(idx);
    // trikampių apsukimas: normalė į viršų (+y) – pasukame jei reikia
    const m = new T.Mesh(g, SHADOW_MAT);
    m.renderOrder = 2; m.castShadow = false; m.receiveShadow = false;
    Object.assign(m.userData, { stage: 'furniture', level: li, part: 'contactShadow', disposable: true });
    m.frustumCulled = false; m.raycast = () => {}; // pelės paspaudimas „praeina“ pro pustamsę
    return m;
  }
  function buildItems(ctx) {
    const { p, root } = ctx;
    // InstancedMesh: išjungiama kelių spindulių renderiui (N.View3D.noInstancing = true)
    const inst = N.View3D && N.View3D.noInstancing ? null : new Map();
    const blobs = [], halos = [];
    for (const it of p.items) {
      const def = N.ITEMS[it.cat];
      if (!def) continue;
      const li = it.level || 0;
      const L = LVL(p, li);
      const z0 = zOf(p, li);
      const dims = N.itemDims(it);
      const w = M(dims.w), d = M(dims.d), h = M(dims.h);
      const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
      let base = z0;
      let rise = 0;
      const flatRug = def.model === 'rug' || def.model === 'ikRug'; // grindų danga: pakeliama virš grindų apdailos (z0+1,2 cm), kad nesutaptų plokštumos
      if (def.stairs) {
        const up = N.getLevel(p, li + 1);
        rise = M(up ? zOf(p, li + 1) - z0 : L.height + L.slab);
      } else if (def.ceiling) base = z0 + L.height - dims.h;
      else if (it.z != null) base = z0 + it.z;
      else if (def.z != null) base = z0 + def.z;
      else if (flatRug && !def.outdoor) base = z0 + 1.3; // cm
      else if (def.outdoor) {
        const inRoom = p.rooms.find((r) => r.level === li && G.inPoly([it.x, it.y], r.pts));
        if (li === 0 && (!inRoom || N.isOutdoor(inRoom))) base = inRoom && inRoom.type === 'terrace' ? terraceTopCm(p, inRoom) : groundCm(p, it.x, it.y);
      }
      if (def.stairs) base -= 0.1; // 1 mm žemiau: viršutinė pakopa nesutampa su viršutinio aukšto grindų apdailos plokštuma
      const key = [it.cat, w.toFixed(3), d.toFixed(3), h.toFixed(3), col, rise.toFixed(3), def.outdoor && /tree|bush|flowerbed|birch|pine|boulder/.test(def.model) ? it.id : '', it.top || '', it.fx || '', it.pillows || '', def.um && N.UserModels && N.UserModels.parsed.has(def.um) ? 'um' : ''].join('|');
      let parts = ITEM_CACHE.get(key);
      if (!parts) {
        parts = buildParts(def, it, w, d, h, col, rise, false);
        ITEM_CACHE.set(key, parts);
      }
      const grp = new T.Group();
      const stage = def.stairs ? 'interior' : def.outdoor ? 'landscape' : 'furniture';
      const cast = !def.z && !flatRug;
      grp.position.set(M(it.x), M(base), M(it.y));
      grp.rotation.y = -((it.rot || 0) * Math.PI) / 180;
      Object.assign(grp.userData, { stage, level: li, part: 'item', ceilingItem: !!def.ceiling, pick: { kind: 'item', id: it.id } });
      // kontaktinė pustamsė po stovinčiu baldu (tik patalpose, ne ant sienos / lubų / laukuose)
      if (inst && shadowOk(def, it, w, d, h, flatRug)) {
        const dm = { x: M(it.x), z: M(it.y), y: M(base) + 0.0145, w: Math.max(w, 0.2), d: Math.max(d, 0.2), rot: ((it.rot || 0) * Math.PI) / 180, alpha: h > 0.6 ? 0.5 : 0.4, li, x_: it.x, y_: it.y, base };
        blobs.push(dm);
      }
      if (inst) {
        // vienodos dalys piešiamos vienu kvietimu (InstancedMesh); grupė lieka pažymėjimo rėmeliui.
        // Du detalumo lygiai (LOD): arti – su nuožulnomis, toli – paprastas variantas (žr. lodUpdate)
        grp.updateMatrix();
        const lo = lodParts(key, def, it, w, d, h, col, rise, parts);
        parts.forEach((pt, pi) => {
          const lp = lo[pi] || pt;
          const k = pt.geo.uuid + '|' + pt.mat.uuid + '|' + stage + '|' + li + '|' + (def.ceiling ? 1 : 0) + '|' + (cast ? 1 : 0) + '|' + lp.geo.uuid + '|' + lp.mat.uuid;
          let b = inst.get(k);
          if (!b) inst.set(k, (b = { geo: pt.geo, mat: pt.mat, geoL: lp.geo, matL: lp.mat, ud: { stage, level: li, part: 'item', ceilingItem: !!def.ceiling }, cast, mats: [], ids: [], pos: [] }));
          b.mats.push(grp.matrix.clone()); b.ids.push(it.id); b.pos.push([grp.position.x, grp.position.y, grp.position.z]);
          const proxy = new T.Mesh(pt.geo); proxy.visible = false; grp.add(proxy);
        });
        ctx.pick.set(it.id, grp);
      } else {
        for (const pt of parts) {
          const m = new T.Mesh(pt.geo, pt.mat);
          m.castShadow = cast; m.receiveShadow = true;
          grp.add(m);
        }
        root.add(grp);
        ctx.pick.set(it.id, grp);
      }
      // šviestuvo švytėjimas (minkštas halo – matomas naktį)
      const hl = inst ? haloOf(def, it, base, h, w, d) : null;
      if (hl) halos.push(hl);
    }
    if (inst) {
      const batches = [];
      for (const b of inst.values()) {
        const n = b.mats.length, split = b.geoL !== b.geo;
        const mk = (geo, mat, cnt) => {
          const m = new T.InstancedMesh(geo, mat, n);
          m.count = cnt;
          m.castShadow = b.cast; m.receiveShadow = true;
          Object.assign(m.userData, b.ud);
          return m;
        };
        b.hi = mk(b.geo, b.mat, n);
        b.lo = split ? mk(b.geoL, b.matL, 0) : null;
        b.far = new Uint8Array(n);
        lodWrite(b);
        root.add(b.hi); if (b.lo) root.add(b.lo);
        if (split) batches.push(b);
      }
      if (batches.length) root.add(lodProbe(batches));
    }
    // kontaktinės pustamsės pagal aukštą (kilimas po baldu – ant kilimo)
    if (blobs.length) {
      const rugs = p.items.filter((q) => { const dq = N.ITEMS[q.cat]; return dq && (dq.model === 'rug' || dq.model === 'ikRug'); }).map((q) => { const dm = N.itemDims(q); return { x: q.x, y: q.y, hw: dm.w / 2, hd: dm.d / 2, a: ((q.rot || 0) * Math.PI) / 180, li: q.level || 0, top: M(zOf(p, q.level || 0)) + 0.013 + 0.015 }; });
      const lv = new Map();
      for (const b of blobs) {
        let y = b.y;
        for (const r of rugs) {
          if (r.li !== b.li) continue;
          const dx = b.x_ - r.x, dy = b.y_ - r.y, c = Math.cos(r.a), sn = Math.sin(r.a);
          if (Math.abs(dx * c + dy * sn) <= r.hw && Math.abs(-dx * sn + dy * c) <= r.hd) { y = Math.max(y, r.top + 0.004); }
        }
        b.y = y;
        if (!lv.has(b.li)) lv.set(b.li, []);
        lv.get(b.li).push(b);
      }
      for (const [li, arr] of lv) { const m = contactShadowMesh(arr, li); if (m) root.add(m); }
    }
    for (const hl of halos) root.add(hl);
  }
  // —— LOD ——
  const LOD_R = 11; // m: toliau – paprastas variantas
  function lodParts(key, def, it, w, d, h, col, rise, hi) {
    const lk = key + '|lo';
    let lo = ITEM_CACHE.get(lk);
    if (!lo) {
      lo = buildParts(def, it, w, d, h, col, rise, true);
      // jei paprastas variantas nesiskiria (tas pats trikampių skaičius) – naudojame tą patį (LOD nereikalingas)
      if (lo.length !== hi.length) lo = hi;
      else lo = lo.map((q, i) => (q.geo.attributes.position.count >= hi[i].geo.attributes.position.count ? hi[i] : q));
      ITEM_CACHE.set(lk, lo);
    }
    return lo;
  }
  function lodWrite(b) {
    const idsH = [], idsL = [];
    let kh = 0, kl = 0;
    for (let i = 0; i < b.mats.length; i++) {
      if (b.far[i] && b.lo) { b.lo.setMatrixAt(kl++, b.mats[i]); idsL.push(b.ids[i]); }
      else { b.hi.setMatrixAt(kh++, b.mats[i]); idsH.push(b.ids[i]); }
    }
    const fin = (m, ids, k) => {
      if (!m) return;
      m.count = k; m.visible = k > 0;
      m.userData.instIds = ids; m.userData.pick = { kind: 'item', id: ids[0] };
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    };
    fin(b.hi, idsH, kh); fin(b.lo, idsL, kl);
  }
  function lodUpdate(batches, c, force) {
    const R2 = LOD_R * LOD_R, H2 = (LOD_R * 1.15) * (LOD_R * 1.15);
    for (const b of batches) {
      let ch = !!force;
      for (let i = 0; i < b.pos.length; i++) {
        const q = b.pos[i], dx = q[0] - c.x, dy = (q[1] - c.y) * 1.5, dz = q[2] - c.z, d2 = dx * dx + dy * dy + dz * dz;
        const far = b.far[i] ? d2 > R2 : d2 > H2;
        if (far !== !!b.far[i]) { b.far[i] = far ? 1 : 0; ch = true; }
      }
      if (ch) lodWrite(b);
    }
  }
  /** Nematoma „zondinė“ plokštuma: kiekvieno kadro metu gauna kamerą ir pakoreguoja LOD bei šviestuvų halo (kai kamera pasislenka > 0,4 m). */
  function lodProbe(batches) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.raycast = () => {};
    Object.assign(m.userData, { stage: 'furniture', part: 'lodProbe', disposable: true });
    const last = new T.Vector3(1e9, 1e9, 1e9);
    m.onBeforeRender = (r, sc, cam) => {
      if (!cam || !cam.isPerspectiveCamera || cam.userData.noLod) return;
      if (cam.position.distanceToSquared(last) < 0.16) return;
      last.copy(cam.position);
      lodUpdate(batches, cam.position, false);
    };
    return m;
  }
  // —— kontaktinė pustamsė ir šviestuvų halo ——
  function shadowOk(def, it, w, d, h, flatRug) {
    if (flatRug || def.stairs || def.ceiling || def.outdoor || def.wall || it.z != null || def.z != null) return false;
    if (def.sym === 'thin' || h < 0.12 || w * d < 0.06) return false;
    return true;
  }
  let HALO_MAT = null;
  function haloMat() {
    if (HALO_MAT) return HALO_MAT;
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const x = cv.getContext('2d'), gr = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,236,200,1)'); gr.addColorStop(0.18, 'rgba(255,214,150,0.55)'); gr.addColorStop(0.5, 'rgba(255,190,110,0.14)'); gr.addColorStop(1, 'rgba(255,170,90,0)');
    x.fillStyle = gr; x.fillRect(0, 0, S, S);
    const tex = new T.CanvasTexture(cv);
    HALO_MAT = new T.SpriteMaterial({ map: tex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
    HALO_MAT.userData.cached = true;
    return HALO_MAT;
  }
  /** Šviečiantys šviestuvas (stalinis / grindinis / pakabinamas / lubų) – švelnus švytėjimas aplink šviesos dalį; ryškumas – pagal naktį. */
  function haloOf(def, it, base, h, w, d) {
    const lk = def.lamp && def.lamp.kind, mdl = def.model || '';
    let k = null, yy = 0.5, sz = 0.5;
    if (/^(ceilingLight|pendant|ikPendant)$/.test(mdl) || lk === 'ceil') { k = 'ceil'; yy = 0.12; sz = Math.max(0.4, Math.min(0.9, Math.max(w, d) * 1.25)); }
    else if (/^(floorLamp|ikFloorLamp)$/.test(mdl) || lk === 'floor') { k = 'floor'; yy = 0.86; sz = 0.8; }
    else if (lk === 'table' || /lamp-table|tableLamp|ikTableLamp/i.test(mdl)) { k = 'table'; yy = 0.68; sz = 0.55; }
    else if (lk === 'wall') { k = 'wall'; yy = 0.5; sz = 0.5; }
    if (!k) return null;
    const hm = haloMat().clone(); hm.userData.cached = true;
    const sp = new T.Sprite(hm);
    sp.position.set(M(it.x), M(base) + (def.ceiling ? 0 : 0) + h * yy, M(it.y));
    sp.scale.set(sz, sz, 1);
    sp.renderOrder = 5;
    Object.assign(sp.userData, { stage: 'furniture', level: it.level || 0, part: 'lampHalo', haloK: k });
    sp.raycast = () => {}; // nepaimamas pelės
    sp.onBeforeRender = (r, sc, cam) => {
      const V = N.App && N.App.v3, n = (V && V._night) || 0, walk = V && V.mode === 'walk';
      const dd = cam && cam.position ? cam.position.distanceTo(sp.position) : 5;
      hm.opacity = Math.min(0.7, n * (walk ? 0.5 : 0.4)) * Math.max(0, Math.min(1, (dd - 0.4) / 1.2)); // arti kameros – blėsta (neapakina)
    };
    return sp;
  }

  /** Vieno daikto 3D modelis (be instancijavimo) – vilkimo 3D vaizde „vaiduokliui“. Kilmė – daikto centras ant grindų. */
  N.item3D = (it) => {
    const def = N.ITEMS[it.cat];
    if (!def || def.stairs) return null;
    const dims = N.itemDims(it);
    const w = M(dims.w), d = M(dims.d), h = M(dims.h);
    const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
    const key = [it.cat, w.toFixed(3), d.toFixed(3), h.toFixed(3), col, '0.000', '', it.top || '', it.fx || '', it.pillows || '', ''].join('|');
    let parts = ITEM_CACHE.get(key);
    if (!parts) {
      const tmp = new T.Group();
      try { (FURN[def.model] || (N.FURN_EXT && N.FURN_EXT[def.model]) || FURN.table)(tmp, w, d, h, col, def, it); } catch (e) { console.error('Baldas', it.cat, e); }
      parts = mergeByMaterial(tmp);
      ITEM_CACHE.set(key, parts);
    }
    const g = new T.Group();
    for (const pt of parts) g.add(new T.Mesh(pt.geo, pt.mat));
    g.userData.liftCm = def.ceiling ? null : it.z != null ? it.z : def.z || 0;
    return g;
  };

  /** Katalogo miniatiūra: daikto 3D modelis, nupieštas atskirame mažame WebGL kontekste (rezultatas laikomas atmintyje). */
  const THUMBS = new Map();
  let thumbR = null, thumbS = null, thumbC = null;
  N.itemThumb = (cat, color, px = 112) => {
    const def = N.ITEMS[cat];
    if (!def || def.stairs) return null;
    const col = color || (def.colors && def.colors[0][0]) || '#cccccc';
    const key = cat + '|' + col + '|' + px;
    if (THUMBS.has(key)) return THUMBS.get(key);
    let url = null;
    try {
      if (!thumbR) {
        const cv = document.createElement('canvas');
        thumbR = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
        thumbR.setPixelRatio(1);
        pbrHookRenderer(thumbR); // a-pbr.js: miniatiūros – su pilnomis tekstūromis
        thumbS = new T.Scene();
        thumbS.add(new T.HemisphereLight(0xffffff, 0x8a8478, 1.15));
        const dl = new T.DirectionalLight(0xffffff, 1.3); dl.position.set(3, 6, 4); thumbS.add(dl);
        thumbC = new T.PerspectiveCamera(30, 1, 0.01, 200);
      }
      thumbR.setSize(px, px, false);
      const w = M(def.w || 50), d = M(def.d || 50), h = M(def.h || 50);
      const g = new T.Group();
      (FURN[def.model] || (N.FURN_EXT && N.FURN_EXT[def.model]) || FURN.table)(g, w, d, h, col, def, { cat, color: col });
      thumbS.add(g);
      const bb = new T.Box3().setFromObject(g);
      const ctr = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3());
      const r = Math.max(sz.x, sz.y, sz.z, 0.1);
      thumbC.position.set(ctr.x + r * 1.35, ctr.y + r * 1.05, ctr.z + r * 1.9);
      thumbC.lookAt(ctr);
      thumbR.render(thumbS, thumbC);
      url = thumbR.domElement.toDataURL('image/png');
      thumbS.remove(g);
      const shared = new Set(GEO.values());
      g.traverse((m) => { if (m.isMesh && m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); });
    } catch (e) { url = null; }
    THUMBS.set(key, url);
    return url;
  };

  /** Modulis A: gyva konfigūratoriaus peržiūra – daiktas su SAVO matmenimis ir spalva (N.itemDims), tas pats modelis kaip plane ir 3D.
      Nekešuojama (parametrai keičiasi); grąžina PNG data URL arba null. */
  N.itemPreview = (it, px = 220) => {
    const def = it && N.ITEMS[it.cat];
    if (!def || def.stairs) return null;
    if (!N.itemThumb(it.cat, it.color, 16)) return null; // paruošia bendrą mažą WebGL kontekstą
    try {
      const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
      const dm = N.itemDims(it);
      thumbR.setSize(px, Math.round(px * 0.7), false);
      thumbC.aspect = 1 / 0.7; thumbC.updateProjectionMatrix();
      const g = new T.Group();
      (FURN[def.model] || (N.FURN_EXT && N.FURN_EXT[def.model]) || FURN.table)(g, M(dm.w), M(dm.d), M(dm.h), col, def, it);
      thumbS.add(g);
      const bb = new T.Box3().setFromObject(g);
      const ctr = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3());
      const r = Math.max(sz.x * 0.8, sz.y, sz.z, 0.1);
      thumbC.position.set(ctr.x + r * 0.9, ctr.y + r * 0.75, ctr.z + r * 1.9);
      thumbC.lookAt(ctr);
      thumbR.render(thumbS, thumbC);
      const url = thumbR.domElement.toDataURL('image/png');
      thumbS.remove(g);
      thumbC.aspect = 1; thumbC.updateProjectionMatrix();
      const shared = new Set(GEO.values());
      g.traverse((m) => { if (m.isMesh && m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); });
      return url;
    } catch (e) { console.warn('itemPreview', e); return null; }
  };

  /** Modulis A: konfigūratoriaus gyva 3D peržiūra, sukama pele (orbit). Vienas bendras WebGL kontekstas visam skydeliui:
      mount(host, it) – parodo daiktą (ankstesnio geometrija atlaisvinama), close() – atlaisvina viską (renderer.dispose, kontekstas).
      Piešiama tik pasikeitus vaizdui (be nuolatinio ciklo). state() – testams (geometrijų skaičius, ar aktyvus). */
  const VW = { R: null, S: null, C: null, G: null, host: null, yaw: 0.65, pitch: 0.32, dist: 1, drag: null };
  const vwDispose = (g) => { const shared = new Set(GEO.values()); g.traverse((m) => { if (m.isMesh && m.geometry && !shared.has(m.geometry)) m.geometry.dispose(); }); };
  function vwRender() {
    if (!VW.R || !VW.G) return;
    const bb = new T.Box3().setFromObject(VW.G);
    const ctr = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3());
    const R = Math.max(sz.x, sz.y, sz.z, 0.1) * 1.9 * VW.dist;
    VW.C.position.set(ctr.x + R * Math.sin(VW.yaw) * Math.cos(VW.pitch), ctr.y + R * Math.sin(VW.pitch), ctr.z + R * Math.cos(VW.yaw) * Math.cos(VW.pitch));
    VW.C.lookAt(ctr);
    VW.R.render(VW.S, VW.C);
  }
  N.itemViewer = {
    mount(host, it, px = 260) {
      const def = it && N.ITEMS[it.cat];
      if (!host || !def || def.stairs) return false;
      try {
        if (!VW.R) {
          const cv = document.createElement('canvas');
          cv.className = 'ma-viewer-cv';
          cv.style.cssText = 'display:block;width:100%;cursor:grab;touch-action:none;border-radius:8px';
          VW.R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
          VW.R.setPixelRatio(1);
          pbrHookRenderer(VW.R);
          VW.S = new T.Scene();
          VW.S.add(new T.HemisphereLight(0xffffff, 0x8a8478, 1.15));
          const dl = new T.DirectionalLight(0xffffff, 1.3); dl.position.set(3, 6, 4); VW.S.add(dl);
          VW.C = new T.PerspectiveCamera(30, 1 / 0.7, 0.01, 200);
          cv.addEventListener('pointerdown', (e) => { VW.drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* pointer capture nepalaikomas – sukimas veikia ir be jo */ } cv.style.cursor = 'grabbing'; });
          cv.addEventListener('pointermove', (e) => { if (!VW.drag) return; N.itemViewer.rotate(e.clientX - VW.drag[0], e.clientY - VW.drag[1]); VW.drag = [e.clientX, e.clientY]; });
          const up = () => { VW.drag = null; cv.style.cursor = 'grab'; };
          cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
          cv.addEventListener('wheel', (e) => { e.preventDefault(); VW.dist = Math.max(0.5, Math.min(2.5, VW.dist * (e.deltaY > 0 ? 1.1 : 0.9))); vwRender(); }, { passive: false });
        }
        if (VW.G) { VW.S.remove(VW.G); vwDispose(VW.G); VW.G = null; }
        const col = it.color || (def.colors && def.colors[0][0]) || '#cccccc';
        const dm = N.itemDims(it);
        const g = new T.Group();
        (FURN[def.model] || (N.FURN_EXT && N.FURN_EXT[def.model]) || FURN.table)(g, M(dm.w), M(dm.d), M(dm.h), col, def, it);
        VW.S.add(g); VW.G = g;
        VW.R.setSize(px, Math.round(px * 0.7), false);
        if (VW.R.domElement.parentNode !== host) host.appendChild(VW.R.domElement);
        VW.host = host;
        vwRender();
        return true;
      } catch (e) { console.warn('itemViewer', e); return false; }
    },
    rotate(dx, dy) { VW.yaw -= dx * 0.01; VW.pitch = Math.max(-0.05, Math.min(1.35, VW.pitch + dy * 0.01)); vwRender(); },
    close() {
      if (VW.G) { VW.S.remove(VW.G); vwDispose(VW.G); VW.G = null; }
      if (VW.R) { const cv = VW.R.domElement; VW.R.dispose(); if (VW.R.forceContextLoss) VW.R.forceContextLoss(); if (cv.parentNode) cv.parentNode.removeChild(cv); VW.R = null; VW.S = null; VW.C = null; }
      VW.host = null;
    },
    state: () => ({ active: !!VW.R, hasItem: !!VW.G, yaw: VW.yaw, pitch: VW.pitch, geometries: VW.R ? VW.R.info.memory.geometries : 0 }),
  };

  /** Durys stogo išėjimo paviljone. */
  function buildRoofDoors(ctx) {
    for (const rd of ctx.roofDoors) {
      const a = rd.pts[2], b = rd.pts[3];
      const grp = new T.Group();
      const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      grp.position.set(M(c[0]), rd.y0, M(c[1]) + 0.11);
      bxLocal(grp, plain('#2f3338'), -0.45, 0, -0.03, 0.45, 2.1, 0.03);
      bxLocal(grp, MATS.glass(), -0.35, 0.3, 0.031, 0.35, 1.9, 0.035);
      Object.assign(grp.userData, { stage: 'roof', level: rd.level, part: 'roof' });
      grp.traverse((m) => { if (m.isMesh) m.userData.disposable = true; });
      ctx.root.add(grp);
    }
  }

  /* ---- lapų kortelės (alpha lapai) medžiams – C1 ---- */
  function leafTex() {
    return cached('leafTex', () => {
      const S = 256, cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const x = cv.getContext('2d'), R = rng(7);
      for (let i = 0; i < 46; i++) {
        const rr = Math.sqrt(R()) * 0.4, aa = R() * Math.PI * 2;
        const cx = S * (0.5 + Math.cos(aa) * rr), cy = S * (0.5 + Math.sin(aa) * rr), L = S * (0.07 + R() * 0.05), a = R() * Math.PI * 2;
        const v = Math.round(170 + R() * 85);
        x.save(); x.translate(cx, cy); x.rotate(a);
        x.fillStyle = `rgb(${v},${v},${Math.round(v * 0.92)})`;
        x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -L * 0.75, L, 0); x.quadraticCurveTo(0, L * 0.75, -L, 0); x.fill();
        x.strokeStyle = `rgba(0,0,0,0.18)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-L * 0.9, 0); x.lineTo(L * 0.9, 0); x.stroke();
        x.restore();
      }
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
  }
  function leafSmooth(c) {
    return cached('leafS|' + c, () => new T.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  }
  function leafCardMat(c, needle) {
    return cached('leafCard|' + c + (needle ? '|n' : ''), () => new T.MeshStandardMaterial({ color: c, map: needle ? needleTex() : leafTex(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.8 }));
  }
  /** n kortelių elipsoido (rx, ry) paviršiuje aplink (cx, cy, cz); viena geometrija – pigu piešti. */
  function leafCards(R, cx, cy, cz, rx, ry, size, n, col, needle) {
    return leafCardsAt(R, n, size, col, needle, (v, nn) => {
      const u = R() * 2 - 1, ph = R() * Math.PI * 2, yN = u * 0.85 + 0.1, rr = Math.sqrt(Math.max(0, 1 - yN * yN));
      // netaisyklingas (gumbuotas) lajos kontūras
      const k = (0.9 + R() * 0.24) * (1 + 0.16 * Math.sin(ph * 3 + rx * 7) * Math.cos(yN * 4 + ry * 5) + 0.08 * Math.sin(ph * 5 + yN * 3));
      nn.set(Math.cos(ph) * rr, yN, Math.sin(ph) * rr).normalize();
      v.set(cx + nn.x * rx * k, cy + nn.y * ry * k, cz + nn.z * rx * k);
    });
  }
  /** Kūgio (spygliuočio) paviršiuje: pagrindo spindulys r0 aukštyje y0, viršūnė aukštyje y1. */
  function coneCards(R, y0, y1, r0, size, n, col) {
    return leafCardsAt(R, n, size, col, true, (v, nn) => {
      const t = Math.pow(R(), 0.8), ph = R() * Math.PI * 2, y = y0 + (y1 - y0) * t;
      const rr = r0 * (1 - t) * (0.85 + R() * 0.3) * (1 + 0.12 * Math.sin(ph * 4 + t * 9));
      nn.set(Math.cos(ph), r0 / (y1 - y0), Math.sin(ph)).normalize();
      v.set(Math.cos(ph) * rr, y, Math.sin(ph) * rr);
    });
  }
  function leafCardsAt(R, n, size, col, needle, place) {
    const pos = [], nor = [], uv = [], idx = [];
    const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), nn = new T.Vector3();
    for (let i = 0; i < n; i++) {
      place(v, nn);
      // kortelė pasukta atsitiktinai, bet maždaug statmenai paviršiaus normalei
      a.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(nn).normalize();
      b.copy(nn).cross(a).normalize();
      const s = size * (0.75 + R() * 0.5), o = pos.length / 3;
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        pos.push(v.x + (a.x * p + b.x * q) * s * 0.5, v.y + (a.y * p + b.y * q) * s * 0.5, v.z + (a.z * p + b.z * q) * s * 0.5);
        // normalė – į išorę nuo lajos centro (minkštas apšvietimas kaip tikros lajos)
        nor.push(nn.x, nn.y, nn.z);
        uv.push((p + 1) / 2, (q + 1) / 2);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const gg = new T.BufferGeometry();
    gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    gg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    gg.setIndex(idx);
    const m = new T.Mesh(gg, leafCardMat(col, needle));
    m.castShadow = true;
    return m;
  }
  function needleTex() {
    return cached('needleTex', () => {
      const S = 256, cv = document.createElement('canvas');
      cv.width = cv.height = S;
      const x = cv.getContext('2d'), R = rng(11);
      x.lineCap = 'round';
      // šakelės su trumpais spygliais / žvynais
      for (let i = 0; i < 26; i++) {
        const cx = S * (0.18 + R() * 0.64), cy = S * (0.18 + R() * 0.64), a = R() * Math.PI * 2, L = S * (0.2 + R() * 0.16);
        const dx = Math.cos(a), dy = Math.sin(a);
        const v = Math.round(160 + R() * 95);
        x.strokeStyle = `rgb(${v},${v},${Math.round(v * 0.9)})`;
        x.lineWidth = 3.2; x.beginPath(); x.moveTo(cx - dx * L / 2, cy - dy * L / 2); x.lineTo(cx + dx * L / 2, cy + dy * L / 2); x.stroke();
        x.lineWidth = 2.6;
        for (let k = 0; k < 26; k++) {
          const t = k / 21 - 0.5, px = cx + dx * L * t, py = cy + dy * L * t, sd = k % 2 ? 1 : -1, nl = S * (0.045 + R() * 0.035) * (1.1 - Math.abs(t));
          x.beginPath(); x.moveTo(px, py); x.lineTo(px + (-dy * sd + dx * 0.5) * nl, py + (dx * sd + dy * 0.5) * nl); x.stroke();
        }
      }
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
  }
  /* ================= Kainų katalogo (KAT-…) parametriniai modeliai =================
     Daiktai, kuriems nėra artimo esamo modelio: kaitlentė, orkaitė, gartraukis, plautuvė, maišytuvas,
     čiužinys, dušo padėklas ir latakas, dušo sistema, pisuaras, praustuvas, veidrodinė spintelė,
     stiklinė sienelė, LED juosta ir paprasta dėžė. Matmenys – iš katalogo (m), priekis – +z, siena – −z. */
  Object.assign(FURN, {
    katKitLow: (g, w, d, h, c, def, it) => FURN.kitchenLow(g, w, d, h, c, def, Object.assign({}, it || {}, { fx: (it && it.fx) || def.fx || 'none' })),
    katHob: (g, w, d, h, c, def) => {
      const glass = plain('#111214', { roughness: 0.08, metalness: 0.25 });
      rb(g, glass, -w / 2, 0, -d / 2, w / 2, 0.008, d / 2, 0.004);
      const ring = plain('#3a3c40', { roughness: 0.3 });
      const zones = w > 0.7 ? [[-0.24, -0.1, 0.1], [-0.24, 0.12, 0.08], [0.02, 0, 0.12], [0.26, -0.08, 0.09]] : [[-0.15, -0.1, 0.09], [-0.15, 0.12, 0.07], [0.15, -0.1, 0.08], [0.15, 0.12, 0.09]];
      for (const [x, z, r] of zones) { const o = cy(g, ring, x * (w / 0.6 > 1.3 ? 1 : w / 0.6), 0.008, z * (d / 0.52), r, 0.001, r, 28); o.scale.z = 1; }
      if (def.hood) bx(g, plain('#2a2c30', { roughness: 0.5 }), -w * 0.12, 0.008, -d / 2 + 0.04, w * 0.12, 0.012, d / 2 - 0.04);
    },
    katOven: (g, w, d, h, c) => {
      const body = MATS.metal(c);
      bx(g, body, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02);
      bx(g, MATS.screen(), -w / 2 + 0.02, 0.02, d / 2 - 0.02, w / 2 - 0.02, h * 0.78, d / 2);
      bx(g, plain('#1b1c1e', { roughness: 0.3 }), -w / 2 + 0.02, h * 0.82, d / 2 - 0.02, w / 2 - 0.02, h - 0.02, d / 2);
      const hb = new T.Mesh(cylGeo(0.008, 0.008, w * 0.7, 10), MATS.chrome()); hb.rotation.z = Math.PI / 2; hb.position.set(0, h * 0.74, d / 2 + 0.03); g.add(hb);
    },
    katHood: (g, w, d, h, c, def) => {
      const m = MATS.metal(c);
      if (def.hood === 'built') { bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2); bx(g, MATS.black(), -w / 2 + 0.02, -0.002, -d / 2 + 0.02, w / 2 - 0.02, 0, d / 2 - 0.08); return; }
      const ch = Math.min(0.3, w * 0.3), canopy = Math.min(0.12, h * 0.25);
      bx(g, m, -w / 2, 0, -d / 2, w / 2, canopy, d / 2);
      bx(g, MATS.black(), -w / 2 + 0.03, -0.002, -d / 2 + 0.03, w / 2 - 0.03, 0, d / 2 - 0.03);
      const cz = def.hood === 'island' ? 0 : -d / 2 + ch / 2 + 0.02;
      bx(g, m, -ch / 2, canopy, cz - ch / 2 + 0.02, ch / 2, h, cz + ch / 2 - 0.02);
    },
    katSink: (g, w, d, h, c) => {
      const rim = plain(c, { roughness: 0.35 });
      bx(g, rim, -w / 2, 0, -d / 2, w / 2, 0.012, d / 2);
      const n = w > 0.7 ? 2 : 1, iw = (w - 0.08 - (n - 1) * 0.04) / n;
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + 0.04 + i * (iw + 0.04), wi = i === 1 ? iw * 0.6 : iw;
        bx(g, plain(darkOf(c), { roughness: 0.5 }), x0, 0.012, -d / 2 + 0.05, x0 + wi, 0.014, d / 2 - 0.05);
      }
    },
    katTap: (g, w, d, h, c) => {
      const m = isLight(c) ? MATS.chrome() : plain(c, { roughness: 0.35, metalness: 0.6 });
      cy(g, m, 0, 0, -d / 2 + 0.03, 0.022, 0.06);
      cy(g, m, 0, 0.06, -d / 2 + 0.03, 0.012, h - 0.08);
      const sp2 = new T.Mesh(cylGeo(0.01, 0.01, Math.max(0.08, w * 0.6), 10), m); sp2.rotation.x = Math.PI / 2; sp2.position.set(0, h - 0.02, -d / 2 + 0.03 + Math.max(0.04, w * 0.3)); g.add(sp2);
    },
    katMattress: (g, w, d, h, c) => {
      rb(g, MATS.fabric(c), -w / 2, 0, -d / 2, w / 2, h, d / 2, Math.min(0.05, h * 0.3));
    },
    katTray: (g, w, d, h, c) => {
      rb(g, MATS.ceramic(), -w / 2, 0, -d / 2, w / 2, Math.max(0.02, h), d / 2, 0.01);
      cy(g, MATS.chrome(), 0, Math.max(0.02, h), 0, 0.05, 0.002, 0.05, 20);
    },
    katDrain: (g, w, d, h) => {
      bx(g, plain('#cfd2d4', { roughness: 0.25, metalness: 0.8 }), -w / 2, 0, -d / 2, w / 2, 0.006, d / 2);
      for (let i = 0; i < 12; i++) bx(g, MATS.black(), -w / 2 + 0.03 + (i * (w - 0.06)) / 12, 0.006, -d / 4, -w / 2 + 0.03 + (i * (w - 0.06)) / 12 + (w - 0.06) / 24, 0.0065, d / 4);
    },
    katShower: (g, w, d, h, c, def) => {
      const m = isLight(c) ? MATS.chrome() : plain(c, { roughness: 0.35, metalness: 0.6 });
      const wz = -d / 2 + 0.02;
      if (def.conceal) {
        bx(g, m, -0.08, 1.0, wz - 0.01, 0.08, 1.16, wz + 0.005);
        cy(g, m, 0, 0.98 + 0.08, wz + 0.04, 0.025, 0.06);
        const head = cy(g, m, 0, 2.08, wz + 0.25, Math.min(0.15, w / 2), 0.01, null, 28); head.scale.z = 1;
        const arm = new T.Mesh(cylGeo(0.01, 0.01, 0.25, 8), m); arm.rotation.x = Math.PI / 2; arm.position.set(0, 2.1, wz + 0.125); g.add(arm);
        return;
      }
      cy(g, m, 0, 0.9, wz + 0.03, 0.012, h);
      bx(g, m, -0.15, 0.95, wz, 0.15, 1.02, wz + 0.06);
      const arm = new T.Mesh(cylGeo(0.01, 0.01, Math.min(0.4, d * 0.8), 8), m); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0.9 + h, wz + Math.min(0.2, d * 0.4)); g.add(arm);
      cy(g, m, 0, 0.9 + h - 0.015, wz + Math.min(0.38, d * 0.8), Math.min(0.15, w / 2), 0.012, null, 28);
    },
    katUrinal: (g, w, d, h) => {
      const cer = MATS.ceramic();
      rb(g, cer, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.05, 0.08);
      rb(g, cer, -w / 2 + 0.03, 0.05, d / 2 - 0.12, w / 2 - 0.03, h * 0.55, d / 2, 0.06);
    },
    katBasin: (g, w, d, h, c) => {
      const cer = plain(c || '#ffffff', { roughness: 0.12 });
      rb(g, cer, -w / 2, 0, -d / 2, w / 2, h, d / 2, 0.03);
      const n = w >= 1.1 ? 2 : 1, iw = (w - 0.1) / n;
      for (let i = 0; i < n; i++) bx(g, plain('#e6e6e3', { roughness: 0.2 }), -w / 2 + 0.05 + i * iw + 0.03, h - 0.001, -d / 2 + 0.12, -w / 2 + 0.05 + (i + 1) * iw - 0.03, h + 0.001, d / 2 - 0.05);
      for (let i = 0; i < n; i++) cy(g, MATS.chrome(), -w / 2 + 0.05 + (i + 0.5) * iw, h, -d / 2 + 0.06, 0.012, 0.16);
    },
    katMirrorCab: (g, w, d, h, c) => {
      bx(g, plain(c, { roughness: 0.4 }), -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.01);
      const n = w > 0.7 ? 2 : 1;
      for (let i = 0; i < n; i++) bx(g, MATS.mirror(), -w / 2 + 0.005 + (i * w) / n, 0.005, d / 2 - 0.01, -w / 2 + ((i + 1) * w) / n - 0.005, h - 0.005, d / 2);
      bx(g, MATS.glow('#fff8e8'), -w / 2 + 0.02, -0.01, -d / 2 + 0.02, w / 2 - 0.02, 0, d / 2 - 0.04);
    },
    katGlass: (g, w, d, h) => {
      bx(g, MATS.glass(), -w / 2, 0, -Math.max(0.004, d / 2), w / 2, h, Math.max(0.004, d / 2));
      bx(g, MATS.chrome(), -w / 2, h - 0.02, -0.008, w / 2, h, 0.008);
      bx(g, MATS.chrome(), -w / 2, 0, -0.008, -w / 2 + 0.02, h, 0.008);
    },
    katStrip: (g, w, d, h, c) => {
      bx(g, plain(c, { roughness: 0.5 }), -w / 2, 0, -d / 2, w / 2, Math.max(0.004, h), d / 2);
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.01, -0.002, -d / 2 + 0.002, w / 2 - 0.01, 0, d / 2 - 0.002);
    },
    katBox: (g, w, d, h, c, def) => {
      if (def.kshape === 'panel') { bx(g, plain('#d9d9d6', { roughness: 0.6 }), -w / 2, 0, -d / 2, w / 2, h, d / 2); bx(g, MATS.chrome(), -0.11, h * 0.85, d / 2, 0.11, h * 0.85 + 0.15, d / 2 + 0.01); return; }
      const m = plain(c, { roughness: 0.8 });
      const n = Math.max(3, Math.round(h / 0.12));
      for (let i = 0; i < n; i++) {
        const y0 = (i * h) / n + 0.01, y1 = ((i + 1) * h) / n - 0.01;
        bx(g, m, -w / 2, y0, -d / 2, w / 2, y1, -d / 2 + 0.03); bx(g, m, -w / 2, y0, d / 2 - 0.03, w / 2, y1, d / 2);
        bx(g, m, -w / 2, y0, -d / 2, -w / 2 + 0.03, y1, d / 2); bx(g, m, w / 2 - 0.03, y0, -d / 2, w / 2, y1, d / 2);
      }
      bx(g, plain(darkOf(c), { roughness: 0.9 }), -w / 2 + 0.03, h * 0.6, -d / 2 + 0.03, w / 2 - 0.03, h * 0.62, d / 2 - 0.03);
    },
  });

/* ================= 360° panoramos ir virtuali ekskursija =================
 * Savas IIFE, išplečia N.View3D.prototype. Failas rūšiuojamas po d2-kat.js, todėl atsiduria pagrindinio view3d.js IIFE
 * viduje ir naudoja tuos pačius kaupimo šeiderius kaip fotorealistinis vaizdas (QUAD_VS, ACC_FS, FINAL_FS, halton, sleep0).
 * N.View3D klasė apibrėžiama vėliau (e-view.js), todėl metodai prijungiami mikrotaske – kai visas view3d.js jau įvykdytas.
 *
 * Panorama: 6 kubo sienelės iš vieno taško (akių aukštis 1,6 m). Kiekviena sienelė piešiama su apsaugine juosta
 * (platesnis matymo kampas), kad ekrano erdvės šešėliavimas (SSAO) ir ryškinimas ties kraštais nesiskirtų;
 * tada šeideriu perkeliama į ekvidistantinę (equirectangular) 2:1 projekciją ir įrašoma JPG su XMP GPano žymomis.
 * „Kokybiškas“ režimas kiekvienai sienelei kviečia C1 kelių spindulių sekimą (renderPathTraced) su bendra ekspozicija.
 */
(() => {
  const EPS = 1e-4;
  // sienelės: walk yaw/pitch (kryptis three: x = cos yaw, z = sin yaw); pirmoji – plano „viršus“ (−z), panoramos centras
  const FACES = [
    { yaw: -Math.PI / 2, pitch: 0 }, { yaw: 0, pitch: 0 }, { yaw: Math.PI / 2, pitch: 0 }, { yaw: Math.PI, pitch: 0 },
    { yaw: -Math.PI / 2, pitch: Math.PI / 2 - EPS }, { yaw: -Math.PI / 2, pitch: -(Math.PI / 2 - EPS) },
  ];
  const PAD = 1.2; // apsauginė juosta: tan(pusė matymo kampo) = 1,2 vietoj 1 (sienelė 1,44 karto didesnė)
  const PROJ_FS = `
    uniform sampler2D tFace; uniform mat3 R; uniform float th; uniform vec3 fw[6]; uniform int face;
    varying vec2 vUv;
    void main(){
      float lon = (vUv.x - 0.5) * 6.28318531, lat = (vUv.y - 0.5) * 3.14159265;
      vec3 d = vec3(sin(lon) * cos(lat), sin(lat), -cos(lon) * cos(lat));
      float best = -2.0; int bi = 0;
      for (int i = 0; i < 6; i++) { float k = dot(fw[i], d); if (k > best) { best = k; bi = i; } }
      if (bi != face) discard;
      vec3 c = R * d;
      vec2 uv = (c.xy / -c.z) / th * 0.5 + 0.5;
      gl_FragColor = vec4(texture2D(tFace, uv).rgb, 1.0);
    }`;

  /* ---------- XMP GPano ---------- */
  const NS_XMP = 'http://ns.adobe.com/xap/1.0/\0';
  const utf8 = (s) => new TextEncoder().encode(s);
  function gpanoXmp(W, H, o = {}) {
    const a = {
      UsePanoramaViewer: 'True', ProjectionType: 'equirectangular', CaptureSoftware: 'Namo konfigūratorius', StitchingSoftware: 'Namo konfigūratorius',
      CroppedAreaImageWidthPixels: W, CroppedAreaImageHeightPixels: H, FullPanoWidthPixels: W, FullPanoHeightPixels: H,
      CroppedAreaLeftPixels: 0, CroppedAreaTopPixels: 0,
      PoseHeadingDegrees: (o.heading || 0).toFixed(1), PosePitchDegrees: '0.0', PoseRollDegrees: '0.0',
      InitialViewHeadingDegrees: Math.round(o.initHeading != null ? o.initHeading : o.heading || 0), InitialViewPitchDegrees: 0, InitialViewRollDegrees: 0, InitialHorizontalFOVDegrees: 75,
    };
    const attrs = Object.entries(a).map(([k, v]) => ` GPano:${k}="${v}"`).join('');
    return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/"${attrs}/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
  }
  /** Įterpia XMP (APP1) po SOI ir JFIF APP0. */
  function addXmp(u8, xmp) {
    if (u8[0] !== 0xff || u8[1] !== 0xd8) throw new Error('not-jpeg');
    const body = utf8(NS_XMP + xmp);
    const len = body.length + 2;
    if (len > 65535) throw new Error('xmp-too-long');
    let at = 2;
    if (u8[2] === 0xff && u8[3] === 0xe0) at = 4 + ((u8[4] << 8) | u8[5]);
    const out = new Uint8Array(u8.length + len + 2);
    out.set(u8.subarray(0, at), 0);
    out[at] = 0xff; out[at + 1] = 0xe1; out[at + 2] = len >> 8; out[at + 3] = len & 255;
    out.set(body, at + 4);
    out.set(u8.subarray(at), at + 4 + body.length);
    return out;
  }
  /** Perskaito GPano laukus ir JPEG matmenis iš baitų (patikrai). */
  function readGPano(u8) {
    const res = { jpeg: u8[0] === 0xff && u8[1] === 0xd8, gpano: null, w: 0, h: 0, xmpSegments: 0 };
    let i = 2;
    const dec = new TextDecoder();
    while (i + 4 < u8.length && u8[i] === 0xff) {
      const m = u8[i + 1];
      if (m === 0xd9 || m === 0xda) break;
      const L = (u8[i + 2] << 8) | u8[i + 3];
      if (m === 0xe1) {
        const s = dec.decode(u8.subarray(i + 4, i + 2 + L));
        if (s.startsWith(NS_XMP)) {
          res.xmpSegments++;
          const g = {};
          s.replace(/GPano:(\w+)="([^"]*)"/g, (_, k, v) => { g[k] = v; return ''; });
          res.gpano = g;
        }
      }
      if (m >= 0xc0 && m <= 0xc3) { res.h = (u8[i + 5] << 8) | u8[i + 6]; res.w = (u8[i + 7] << 8) | u8[i + 8]; }
      i += 2 + L;
    }
    return res;
  }
  const b64ToU8 = (url) => { const bin = atob(url.split(',')[1]); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
  const u8ToB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };

  /* ---------- Ekskursijos planas ---------- */
  const SKIP = new Set(['wardrobe', 'storage', 'tech', 'garage', 'laundry', 'wc']);
  const roomName = (r) => (r && (r.name || (N.ROOM_TYPES[r.type] || {}).name)) || 'Patalpa';
  const isMain = (r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && !SKIP.has(r.type) && G.absArea(r.pts) >= 3e4;
  /** Laisviausias kambario taškas (toliau nuo sienų ir baldų, arčiau vidurio) – kaip _walkShot. */
  function panoPoint(p, r) {
    let c0 = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
    if (!G.inPoly(c0, r.pts)) c0 = G.centroid(r.pts);
    const its = p.items.filter((it) => {
      const def = N.ITEMS[it.cat];
      return it.level === r.level && def && !def.ceiling && it.cat !== 'rug' && G.inPoly([it.x, it.y], r.pts);
    });
    const b = G.bbox(r.pts);
    let best = null;
    const st = Math.max(10, Math.min(20, Math.min(b.w, b.h) / 8));
    for (let x = b.x0 + 30; x <= b.x1 - 30; x += st) for (let y = b.y0 + 30; y <= b.y1 - 30; y += st) {
      const q = [x, y];
      if (!G.inPoly(q, r.pts)) continue;
      let clr = 1e9;
      for (let i = 0; i < r.pts.length; i++) clr = Math.min(clr, G.proj(r.pts[i], r.pts[(i + 1) % r.pts.length], q).d);
      for (const it of its) {
        const def = N.ITEMS[it.cat];
        const w = it.w || def.w, d = it.d || def.d, a = -((it.rot || 0) * Math.PI) / 180;
        const dx0 = x - it.x, dy0 = y - it.y;
        const lx = dx0 * Math.cos(a) - dy0 * Math.sin(a), ly = dx0 * Math.sin(a) + dy0 * Math.cos(a);
        clr = Math.min(clr, Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(ly) - d / 2)));
      }
      const score = Math.min(clr, 110) - 0.12 * G.dist(q, c0);
      if (!best || score > best.s) best = { s: score, q };
    }
    return best ? best.q : c0;
  }
  /** Kambariai, taškai, durų taškai (hotspots) ir mažasis planas. */
  function tourPlan(p, opts = {}) {
    const rooms = p.rooms.filter(isMain).filter((r) => !opts.rooms || opts.rooms.includes(r.id));
    const set = new Set(rooms.map((r) => r.id));
    const panos = rooms.map((r) => {
      const q = panoPoint(p, r);
      const c = G.centroid(r.pts);
      const b = G.bbox(r.pts);
      // pradinis žvilgsnis – į kambario vidurį (arba išilgai ilgesnės kraštinės)
      const look = G.dist(q, c) > 60 ? Math.atan2(c[0] - q[0], -(c[1] - q[1])) : b.w > b.h ? Math.PI / 2 : 0;
      return { id: r.id, name: roomName(r), level: r.level, x: Math.round(q[0]), y: Math.round(q[1]), eye: 160, look, hot: [] };
    });
    const byId = new Map(panos.map((x) => [x.id, x]));
    const levels = [...new Set(rooms.map((r) => r.level))].sort((a, b) => a - b);
    for (const li of levels) {
      const g = N.levelGeom(p, li);
      const lr = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      const roomAt = (pt) => lr.find((r) => G.inPoly(pt, r.pts));
      for (const at of g.openings) {
        if (!at.o || at.o.kind !== 'door' || !at.wall) continue;
        const w = at.wall, Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
        const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
        const off = w.t / 2 + 30;
        const r1 = roomAt([c[0] + n[0] * off, c[1] + n[1] * off]), r2 = roomAt([c[0] - n[0] * off, c[1] - n[1] * off]);
        if (!r1 || !r2 || r1 === r2 || !set.has(r1.id) || !set.has(r2.id)) continue;
        const h = Math.min(110, ((at.o.h || 210) * 0.5));
        byId.get(r1.id).hot.push({ to: r2.id, x: Math.round(c[0]), y: Math.round(c[1]), z: h, door: at.o.id });
        byId.get(r2.id).hot.push({ to: r1.id, x: Math.round(c[0]), y: Math.round(c[1]), z: h, door: at.o.id });
      }
    }
    const plan = levels.map((li) => ({
      idx: li,
      name: N.levelName ? N.levelName(li) : li + 1 + ' aukštas',
      rooms: p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).map((r) => ({ id: r.id, name: roomName(r), pts: r.pts.map((q) => [Math.round(q[0]), Math.round(q[1])]) })),
    }));
    return { title: p.name || 'Namas', north: (p.site && p.site.north) || 0, panos, plan };
  }

  /* ---------- Prijungimas prie N.View3D ---------- */
  function install() {
    if (!N.View3D || N.View3D.prototype.renderPano360) return;
    const P = N.View3D.prototype;
    /** Didžiausias panoramos plotis, kurį leidžia vaizdo plokštė (8192, 4096 arba 2048). */
    P.panoMaxWidth = function () {
      const r = this.renderer, gl = r.getContext();
      const tex = r.capabilities.maxTextureSize || 4096;
      const rb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096;
      const vp = gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096, 4096];
      const lim = Math.min(tex, rb, vp[0]);
      return lim >= 8192 ? 8192 : lim >= 4096 ? 4096 : 2048;
    };
    /**
     * 360° panorama iš plano taško. o: {x, y, level, eye (cm, 160), w (4096), frames (16), quality: 'fast'|'pt',
     * preset, heading, look, jpegQuality, maxSeconds (pt, visoms sienelėms), signal, stopSignal, onProgress(f, txt)}.
     * Grąžina {url (JPG su GPano), bytes, w, h, ms, faces}.
     */
    P.renderPano360 = async function (o = {}) {
      if (this._busy) throw new Error('busy');
      const p = this.p;
      if (!p) throw new Error('noproject');
      const r = this.renderer;
      const maxW = this.panoMaxWidth();
      const W = Math.min(maxW, Math.max(512, Math.round((o.w || 4096) / 256) * 256)), H = W / 2;
      const F = Math.ceil((W / 4) * 1.1 / 8) * 8; // vidinė sienelės dalis (taškais): ~10 % tankiau nei pusiaujyje
      const PS = Math.ceil((F * PAD) / 2) * 2;
      const th = PS / F; // tan(pusė matymo kampo) su juosta
      const fovPad = (2 * Math.atan(th) * 180) / Math.PI;
      const pt = o.quality === 'pt' && this.canPathTrace();
      const frames = Math.max(1, o.frames || 16);
      const eye = o.eye || 160;
      const t0 = performance.now();
      const prog = (f, txt) => { if (o.onProgress) try { o.onProgress(Math.min(1, f), txt); } catch (e) { N.reportError('pano.onProgress', e); } };
      // būsena, kurią grąžinsime
      const w = this.walk;
      const saved = { mode: this.mode, walk: { x: w.x, y: w.y, level: w.level, yaw: w.yaw, pitch: w.pitch, fy: w.fy, tfy: w.tfy }, fov: this.cam.fov, near: this.cam.near, aspect: this.cam.aspect, uh: this.userHeight, day: Object.assign({}, this.daylight), exp: r.toneMappingExposure };
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio(), oldAuto = r.autoClear;
      const sun = this.sun, oldMap = sun.shadow.mapSize.x;
      const rts = [], mats = [], texs = [];
      let quad = null;
      const fw = FACES.map(() => new T.Vector3());
      const Rs = FACES.map(() => new T.Matrix3());
      const level = o.level != null ? o.level : this.focus;
      try {
        if (this.mode !== 'walk') this.setMode('walk');
        w.keys.clear();
        w.x = o.x; w.y = o.y; w.level = level;
        w.fy = this._floorAt(o.x, o.y, level).y; w.tfy = w.fy;
        this.userHeight = eye / 0.93; // _applyWalkCam: akys = grindys + 0,93 × ūgis
        this.cam.fov = fovPad; this.cam.aspect = 1; this.cam.near = 0.05; this.cam.updateProjectionMatrix();
        if (o.preset && N.PHOTO_PRESETS[o.preset]) {
          const pr = N.PHOTO_PRESETS[o.preset];
          this.setDaylight({ hour: pr.auto ? this.bestHour(pr.auto, pr.month) : pr.hour, month: pr.month });
        }
        const camFor = (k) => {
          w.yaw = FACES[k].yaw; w.pitch = FACES[k].pitch;
          this._applyWalkCam();
          this.cam.updateMatrixWorld(true);
          this.cam.matrixWorldInverse.copy(this.cam.matrixWorld).invert();
          Rs[k].setFromMatrix4(this.cam.matrixWorldInverse);
          fw[k].set(0, 0, -1).applyQuaternion(this.cam.quaternion);
        };
        FACES.forEach((_, k) => camFor(k));
        const eq = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false });
        eq.texture.wrapS = T.RepeatWrapping;
        rts.push(eq);
        const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const projMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: PROJ_FS, depthTest: false, depthWrite: false, uniforms: { tFace: { value: null }, R: { value: new T.Matrix3() }, th: { value: th }, fw: { value: fw }, face: { value: 0 } } });
        mats.push(projMat);
        quad = new T.Mesh(new T.PlaneGeometry(2, 2), projMat);
        quad.frustumCulled = false;
        qs.add(quad);
        r.setRenderTarget(eq); r.setClearColor(0x000000, 1); r.clear();
        const project = (k, tex) => {
          projMat.uniforms.tFace.value = tex;
          projMat.uniforms.R.value.copy(Rs[k]);
          projMat.uniforms.face.value = k;
          quad.material = projMat;
          r.autoClear = false;
          r.setRenderTarget(eq);
          r.render(qs, qc);
          r.autoClear = oldAuto;
        };
        let samples = 0;
        if (pt) {
          // kiekvienai sienelei – C1 kelių spindulių sekimas; ekspozicija nustatoma pirmajai ir taikoma visoms (kitaip matytųsi siūlės)
          const perFace = Math.max(8, (o.maxSeconds || 180) / 6);
          let expo = null;
          for (let k = 0; k < 6; k++) {
            if (o.signal && o.signal.aborted) throw new Error('abort');
            camFor(k);
            let url = null;
            // sienelė be nė vieno mėginio būtų juoda: kartojame su dvigubai ilgesniu laiku, po to – klaida (sąsaja pereina į greitą režimą)
            for (let tryN = 0; tryN < 2; tryN++) {
              const lim = perFace * (tryN + 1);
              url = await this.renderPathTraced({
                w: PS, h: PS, maxSamples: o.maxSamples || 600, maxSeconds: lim, denoise: true, vignette: 0, sharp: 0,
                exposure: expo || undefined, signal: o.signal, stopSignal: o.stopSignal,
                onProgress: (q) => prog((k + Math.min(1, (q.seconds || 0) / lim)) / 6.3, `Sienelė ${k + 1} iš 6 · šviesos mėginiai: ${q.samples || 0}`),
              });
              if ((this.lastSamples || 0) >= 1) break;
              if (tryN === 1) throw new Error('pt-empty');
            }
            if (expo == null) expo = this.lastExposure || 1;
            samples += this.lastSamples || 0;
            const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = url; });
            const tex = new T.Texture(img);
            tex.colorSpace = T.SRGBColorSpace; tex.minFilter = T.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
            texs.push(tex);
            this._busy = true;
            project(k, tex);
            this._busy = false;
          }
          this._busy = true;
        } else {
          this._busy = true;
          if (this.lampLights.length) { camFor(0); this._assignLamps(); }
          const maxT = Math.min(r.capabilities.maxTextureSize || 4096, 8192);
          this._shadowSize(Math.min(4096, maxT));
          const b = this._bbox();
          this._fitSunAt(new T.Vector3(M((b.x0 + b.x1) / 2), this.cam.position.y, M((b.y0 + b.y1) / 2)), Math.max(10, M(Math.max(b.w, b.h)) / 2 + 3));
          const base = sun.position.clone().sub(sun.target.position);
          const dist = base.length();
          const dir0 = base.normalize();
          const uu = new T.Vector3().crossVectors(dir0, Math.abs(dir0.y) < 0.95 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize();
          const vv = new T.Vector3().crossVectors(dir0, uu);
          const cone = Math.tan(1.3 * D2R);
          const fr = new T.WebGLRenderTarget(PS, PS, { type: T.HalfFloatType, depthBuffer: true, depthTexture: new T.DepthTexture(PS, PS) });
          const acc = [new T.WebGLRenderTarget(PS, PS, { type: T.HalfFloatType, depthBuffer: false }), new T.WebGLRenderTarget(PS, PS, { type: T.HalfFloatType, depthBuffer: false })];
          rts.push(fr, acc[0], acc[1]);
          const cam = this.cam.clone();
          const accMat = new T.ShaderMaterial({
            vertexShader: QUAD_VS, fragmentShader: ACC_FS, depthTest: false, depthWrite: false,
            uniforms: {
              tColor: { value: fr.texture }, tDepth: { value: fr.depthTexture }, tPrev: { value: acc[0].texture },
              proj: { value: cam.projectionMatrix }, invProj: { value: cam.projectionMatrixInverse }, res: { value: new T.Vector2(PS, PS) },
              weight: { value: 1 }, frame: { value: 0 }, radius: { value: 0.55 }, strength: { value: 0.95 }, aoOn: { value: o.ao === false ? 0 : 1 }, dbg: { value: 0 },
            },
          });
          mats.push(accMat);
          for (let k = 0; k < 6; k++) {
            camFor(k);
            cam.position.copy(this.cam.position); cam.quaternion.copy(this.cam.quaternion);
            cam.fov = fovPad; cam.aspect = 1; cam.near = 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
            for (let i = 0; i < frames; i++) {
              if (o.signal && o.signal.aborted) throw new Error('abort');
              cam.setViewOffset(PS, PS, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, PS, PS);
              // saulės disko taškas – tas pats visoms sienelėms (šešėlių kraštai sutampa ties siūlėmis)
              const a = halton(i + 1, 5) * Math.PI * 2, rr = Math.sqrt(halton(i + 1, 7)) * cone;
              const d = dir0.clone().addScaledVector(uu, Math.cos(a) * rr).addScaledVector(vv, Math.sin(a) * rr).normalize();
              sun.position.copy(sun.target.position).addScaledVector(d, dist);
              sun.shadow.needsUpdate = true;
              this.sky.position.copy(cam.position);
              r.setRenderTarget(fr);
              r.render(this.scene, cam);
              accMat.uniforms.tPrev.value = acc[0].texture;
              accMat.uniforms.weight.value = 1 / (i + 1);
              accMat.uniforms.frame.value = i;
              quad.material = accMat;
              r.setRenderTarget(acc[1]);
              r.render(qs, qc);
              acc.reverse();
              samples++;
              prog((k * frames + i + 1) / (6 * frames) * 0.94, `Sienelė ${k + 1} iš 6 · kadras ${i + 1} iš ${frames}`);
              if ((i & 3) === 3) await sleep0();
            }
            cam.clearViewOffset();
            project(k, acc[0].texture);
            await sleep0();
          }
        }
        // tonai ir spalvų erdvė – į drobę, iš jos JPG
        prog(0.96, 'Įrašoma panorama');
        const finMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, uniforms: { tAcc: { value: eq.texture }, vig: { value: 0 }, sharp: { value: pt ? 0 : 0.3 }, res: { value: new T.Vector2(W, H) } } });
        finMat.toneMapped = !pt;
        mats.push(finMat);
        quad.material = finMat;
        r.setRenderTarget(null);
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        r.render(qs, qc);
        const jpg = r.domElement.toDataURL('image/jpeg', o.jpegQuality || 0.9);
        const north = (p.site && p.site.north) || 0;
        const heading = ((360 - north) % 360 + 360) % 360; // panoramos centras – plano „viršus“
        const initHeading = (heading + ((o.look || 0) * 180) / Math.PI + 360) % 360;
        const bytes = addXmp(b64ToU8(jpg), gpanoXmp(W, H, { heading, initHeading }));
        const ms = performance.now() - t0;
        this.lastPanoMs = ms;
        prog(1, 'Baigta');
        return { url: 'data:image/jpeg;base64,' + u8ToB64(bytes), bytes, w: W, h: H, ms, face: PS, samples, quality: pt ? 'pt' : 'fast' };
      } finally {
        r.setRenderTarget(null);
        r.autoClear = oldAuto;
        rts.forEach((t) => t.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((t) => t.dispose());
        if (quad) quad.geometry.dispose();
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        r.toneMappingExposure = saved.exp;
        this._shadowSize(oldMap);
        Object.assign(w, saved.walk);
        this.userHeight = saved.uh;
        this._busy = false;
        if (saved.mode !== 'walk') this.setMode(saved.mode);
        this.cam.fov = saved.mode === 'walk' ? saved.fov : this.cam.fov;
        this.cam.near = saved.mode === 'walk' ? saved.near : this.cam.near;
        this.cam.aspect = saved.aspect;
        this.cam.updateProjectionMatrix();
        if (o.preset) this.setDaylight(saved.day); else this._fitSun();
        if (this.mode === 'walk') this._applyWalkCam(); else this._applyOrbit();
        this.dirty = true;
      }
    };
    /**
     * Virtuali ekskursija: panorama kiekvienam pagrindiniam kambariui. o: kaip renderPano360 + rooms (id sąrašas), onRoom(i, n, name).
     * Grąžina tourPlan duomenis, kiekvienam kambariui pridėjus src (JPG dataURL) ir ms.
     */
    P.renderTour = async function (o = {}) {
      const plan = tourPlan(this.p, { rooms: o.rooms });
      const n = plan.panos.length;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        const pn = plan.panos[i];
        const res = await this.renderPano360(Object.assign({}, o, {
          x: pn.x, y: pn.y, level: pn.level, eye: pn.eye, look: pn.look,
          onProgress: (f, txt) => o.onProgress && o.onProgress((i + f) / n, `${pn.name} (${i + 1} iš ${n}) · ${txt}`),
        }));
        pn.src = res.url; pn.w = res.w; pn.h = res.h; pn.ms = Math.round(res.ms); pn.bytes = res.bytes.length;
      }
      plan.ms = Math.round(performance.now() - t0);
      return plan;
    };
  }
  N.Pano = Object.assign(N.Pano || {}, { tourPlan, panoPoint, isMain, gpanoXmp, addXmp, readGPano, b64ToU8, u8ToB64, FACES, PAD });
  if (typeof queueMicrotask === 'function') queueMicrotask(install); else Promise.resolve().then(install);
})();

  /* ================= Virtuvės planuotojo moduliai (app/js/kitchen.js, kategorijos km-…) =================
     Kiekvienas modulis – atskiras daiktas: apatinės (durelės / stalčiai), plautuvės, indaplovės, kaitlentės,
     kampinė (L), aukštos (šaldytuvas / orkaitė / sandėliavimas), viršutinės, gartraukiai, užpildai ir ištisinis
     stalviršis su išpjovomis (it.poly, it.cut – cm, vietinės koordinatės, rot 0). Matmenys m, priekis +z, siena −z. */
  const KM = (() => {
    const gapM = () => plain('#1d1d1f');
    const hdl = () => MATS.metal('#9aa0a6');
    const body = (c) => plain(c, { roughness: 0.42 });
    // korpusas su cokoliu; grąžina fasado plokštumos z
    const carcass = (g, w, d, h, c, plinth = 0.1) => {
      const m = body(c), zf = d / 2 - 0.02;
      bx(g, gapM(), -w / 2 + 0.004, 0, -d / 2, w / 2 - 0.004, plinth, zf - 0.05);
      bx(g, m, -w / 2 + 0.002, plinth, -d / 2, w / 2 - 0.002, h, zf);
      return zf;
    };
    // durelių / stalčių fasadai: rows – aukščių dalys iš apačios (pvz. [1] – vienos durelės, [0.4,0.3,0.3] – stalčiai)
    const fronts = (g, x0, x1, y0, y1, zf, c, cols, rows, handleTop) => {
      const m = body(c), gm = gapM(), hm = hdl();
      const W = x1 - x0, H = y1 - y0;
      let y = y0;
      rows.forEach((fr, ri) => {
        const ya = y, yb = y + H * fr; y = yb;
        for (let i = 0; i < cols; i++) {
          const xa = x0 + (W * i) / cols, xb = xa + W / cols;
          rb(g, m, xa + 0.002, ya + 0.002, zf, xb - 0.002, yb - 0.002, zf + 0.018, 0.004);
          if (rows.length > 1 || handleTop) bx(g, hm, (xa + xb) / 2 - Math.min(0.08, (xb - xa) * 0.3), yb - 0.05, zf + 0.018, (xa + xb) / 2 + Math.min(0.08, (xb - xa) * 0.3), yb - 0.04, zf + 0.04);
          else { const hx = cols > 1 ? (i % 2 ? xa + 0.04 : xb - 0.04) : xb - 0.04; bx(g, hm, hx - 0.006, yb - 0.2, zf + 0.018, hx + 0.006, yb - 0.06, zf + 0.04); }
        }
        if (ri < rows.length - 1) bx(g, gm, x0 + 0.004, yb - 0.002, zf, x1 - 0.004, yb + 0.002, zf + 0.004);
      });
    };
    const cols = (w) => (w > 0.65 ? 2 : 1);
    return { carcass, fronts, cols, gapM, hdl, body };
  })();
  Object.assign(FURN, {
    kmBase: (g, w, d, h, c) => { const zf = KM.carcass(g, w, d, h, c); KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, KM.cols(w), [1]); },
    kmDrawer: (g, w, d, h, c) => { const zf = KM.carcass(g, w, d, h, c); KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, 1, [0.42, 0.32, 0.26]); },
    kmSink: (g, w, d, h, c) => { const zf = KM.carcass(g, w, d, h, c); KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, KM.cols(w) > 1 || w > 0.55 ? 2 : 1, [1], true); },
    kmDish: (g, w, d, h, c) => {
      const zf = KM.carcass(g, w, d, h, c);
      KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, 1, [1], true);
      bx(g, MATS.screen(), -w / 2 + 0.01, h - 0.012, zf - 0.02, w / 2 - 0.01, h, zf); // valdymo juosta po stalviršiu
    },
    kmHob: (g, w, d, h, c, def) => {
      const zf = KM.carcass(g, w, d, h, c);
      if (def && def.sub === 'oven') {
        KM.fronts(g, -w / 2, w / 2, h - 0.14, h, zf, c, 1, [1], true);
        const ov = MATS.metal('#b8babc');
        bx(g, ov, -w / 2 + 0.01, 0.12, zf - 0.01, w / 2 - 0.01, h - 0.15, zf + 0.012);
        bx(g, MATS.screen(), -w / 2 + 0.04, 0.16, zf + 0.012, w / 2 - 0.04, h - 0.3, zf + 0.016);
        bx(g, plain('#1b1c1e', { roughness: 0.3 }), -w / 2 + 0.04, h - 0.27, zf + 0.012, w / 2 - 0.04, h - 0.18, zf + 0.016);
        const hb = new T.Mesh(cylGeo(0.008, 0.008, w * 0.7, 10), MATS.chrome()); hb.rotation.z = Math.PI / 2; hb.position.set(0, h - 0.33, zf + 0.04); g.add(hb);
      } else KM.fronts(g, -w / 2, w / 2, 0.1, h, zf, c, 1, [0.42, 0.32, 0.26]);
    },
    // Kampinė L spintelė: galinė siena −z, antroji siena +x (fx 'cR') arba −x ('cL'); pečių gylis 0,6 m
    kmCorner: (g, w, d, h, c, def, it) => {
      const s = it && it.fx === 'cL' ? -1 : 1, k = 0.6;
      const m = KM.body(c), gm = KM.gapM();
      const xs = s * (w / 2), xi = s * (w / 2 - k), zi = -d / 2 + k;
      const X = (a, b) => [Math.min(a, b), Math.max(a, b)];
      let [a0, a1] = X(-s * w / 2, xs);
      bx(g, gm, a0 + 0.004, 0, -d / 2, a1 - 0.004, 0.1, zi - 0.05);
      bx(g, m, a0, 0.1, -d / 2, a1, h, zi - 0.02);
      [a0, a1] = X(xi + s * 0.05, xs);
      bx(g, gm, a0, 0, zi - 0.05, a1, 0.1, d / 2 - 0.004);
      [a0, a1] = X(xi + s * 0.02, xs);
      bx(g, m, a0, 0.1, zi - 0.02, a1, h, d / 2);
      // fasadai: priekinis petys (z = zi) ir šoninis (x = xi)
      [a0, a1] = X(-s * w / 2, xi);
      KM.fronts(g, a0, a1, 0.1, h, zi - 0.02, c, 1, [1], true);
      const sf = new T.Group(); KM.fronts(sf, -(d - k) / 2, (d - k) / 2, 0.1, h, 0, c, 1, [1], true);
      sf.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; sf.position.set(xi + s * 0.02, 0, (zi + d / 2) / 2); g.add(sf);
    },
    kmTall: (g, w, d, h, c, def) => {
      const zf = KM.carcass(g, w, d, h, c);
      const sub = def && def.sub;
      if (sub === 'oven') {
        KM.fronts(g, -w / 2, w / 2, 0.1, 0.8, zf, c, 1, [0.5, 0.5]);
        const ov = MATS.metal('#b8babc');
        bx(g, ov, -w / 2 + 0.01, 0.82, zf - 0.01, w / 2 - 0.01, 1.42, zf + 0.012);
        bx(g, MATS.screen(), -w / 2 + 0.04, 0.86, zf + 0.012, w / 2 - 0.04, 1.3, zf + 0.016);
        bx(g, ov, -w / 2 + 0.01, 1.44, zf - 0.01, w / 2 - 0.01, 1.83, zf + 0.012);
        bx(g, MATS.screen(), -w / 2 + 0.04, 1.48, zf + 0.012, w / 2 - 0.12, 1.79, zf + 0.016);
        KM.fronts(g, -w / 2, w / 2, 1.85, h, zf, c, 1, [1], true);
      } else if (sub === 'fridge') {
        KM.fronts(g, -w / 2, w / 2, 0.1, 0.9, zf, c, 1, [1]);
        KM.fronts(g, -w / 2, w / 2, 0.9, 1.85, zf, c, 1, [1]);
        KM.fronts(g, -w / 2, w / 2, 1.85, h, zf, c, 1, [1], true);
      } else {
        KM.fronts(g, -w / 2, w / 2, 0.1, 1.2, zf, c, KM.cols(w), [1]);
        KM.fronts(g, -w / 2, w / 2, 1.2, h, zf, c, KM.cols(w), [1]);
      }
    },
    kmUpper: (g, w, d, h, c) => {
      const m = KM.body(c), zf = d / 2 - 0.02;
      bx(g, m, -w / 2 + 0.002, 0, -d / 2, w / 2 - 0.002, h, zf);
      KM.fronts(g, -w / 2, w / 2, 0, h, zf, c, KM.cols(w), [1]);
      bx(g, MATS.glow('#fff4dc'), -w / 2 + 0.02, -0.004, -d / 2 + 0.04, w / 2 - 0.02, 0, -d / 2 + 0.1);
    },
    kmHood: (g, w, d, h, c, def) => {
      const st = MATS.metal('#b8babc');
      if (def && def.sub === 'built') { // įmontuojamas po spintele
        bx(g, st, -w / 2 + 0.01, 0, -d / 2, w / 2 - 0.01, 0.18, d / 2 - 0.02);
        bx(g, plain('#2a2c30', { roughness: 0.5 }), -w / 2 + 0.03, -0.002, -d / 2 + 0.03, w / 2 - 0.03, 0, d / 2 - 0.05);
        const m = KM.body(c), zf = d / 2 - 0.02;
        bx(g, m, -w / 2 + 0.002, 0.18, -d / 2, w / 2 - 0.002, h, zf);
        KM.fronts(g, -w / 2, w / 2, 0.18, h, zf, c, KM.cols(w), [1]);
        return;
      }
      const isl = def && def.sub === 'island';
      const cw = isl ? 0.3 : 0.26, cz = isl ? 0 : -d / 2 + cw / 2;
      // gaubtas (nupjauta piramidė) ir kaminas iki lubų
      const geo = new T.CylinderGeometry(Math.SQRT1_2, 1, 1, 4, 1, false, Math.PI / 4);
      const cap = new T.Mesh(geo, st); cap.scale.set(w * 0.72, 0.16, d * 0.72); cap.position.set(0, 0.11, isl ? 0 : 0); g.add(cap);
      bx(g, st, -w / 2, 0, -d / 2, w / 2, 0.03, d / 2);
      bx(g, st, -cw / 2, 0.19, cz - cw / 2, cw / 2, Math.max(0.3, h), cz + cw / 2);
    },
    kmFiller: (g, w, d, h, c) => { const m = KM.body(c); bx(g, m, -w / 2, 0.1, -d / 2, w / 2, h, d / 2); bx(g, KM.gapM(), -w / 2, 0, -d / 2, w / 2, 0.1, d / 2 - 0.05); },
    // Ištisinis stalviršis: it.poly (cm, vietinės), it.cut = [[tipas, cx, cy, w, d, rot]] – 'sink' / 'hob'
    kmTop: (g, w, d, h, c, def, it) => {
      const pts = it && it.poly;
      const topM = topMat(c, it && it.tmat, def && def.topColor); // ne it.top – kitaip sąmata stalviršį skaičiuotų dukart
      if (!pts || pts.length < 3) { bx(g, topM, -w / 2, 0, -d / 2, w / 2, h, d / 2); return; }
      const sh = new T.Shape(pts.map((q) => new T.Vector2(q[0] / 100, -q[1] / 100)));
      const cuts = (it.cut || []).map(([t, cx, cy0, cw, cd, rot]) => {
        const a = ((rot || 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
        const loc = [[-cw / 2, -cd / 2], [cw / 2, -cd / 2], [cw / 2, cd / 2], [-cw / 2, cd / 2]].map(([x, y]) => [cx + x * ca - y * sa, cy0 + x * sa + y * ca]);
        return { t, cx: cx / 100, cy: cy0 / 100, w: cw / 100, d: cd / 100, a, loc };
      });
      cuts.forEach((q) => sh.holes.push(new T.Path(q.loc.map((v) => new T.Vector2(v[0] / 100, -v[1] / 100)))));
      const geo = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      g.add(new T.Mesh(geo, topM));
      cuts.forEach((q) => {
        const f = new T.Group();
        f.position.set(q.cx, 0, q.cy); f.rotation.y = -q.a;
        if (q.t === 'sink') {
          const st = MATS.metal('#c7cacc');
          bx(f, st, -q.w / 2, -0.18, -q.d / 2, q.w / 2, -0.17, q.d / 2);
          bx(f, st, -q.w / 2, -0.18, -q.d / 2, -q.w / 2 + 0.008, h, q.d / 2);
          bx(f, st, q.w / 2 - 0.008, -0.18, -q.d / 2, q.w / 2, h, q.d / 2);
          bx(f, st, -q.w / 2, -0.18, -q.d / 2, q.w / 2, h, -q.d / 2 + 0.008);
          bx(f, st, -q.w / 2, -0.18, q.d / 2 - 0.008, q.w / 2, h, q.d / 2);
          cy(f, plain('#5a5d61', { roughness: 0.4 }), 0, -0.169, 0, 0.03, 0.002, null, 20);
          // maišytuvas už dubens
          const ch = MATS.chrome(), tz = -q.d / 2 - 0.045;
          cy(f, ch, 0, h, tz, 0.022, 0.06);
          cy(f, ch, 0, h + 0.06, tz, 0.012, 0.24);
          bx(f, ch, -0.011, h + 0.28, tz, 0.011, h + 0.3, tz + 0.2);
          bx(f, ch, -0.011, h + 0.24, tz + 0.185, 0.011, h + 0.3, tz + 0.205);
        } else if (q.t === 'hob') {
          const glass = plain('#111214', { roughness: 0.08, metalness: 0.25 });
          bx(f, glass, -q.w / 2 - 0.01, h - 0.004, -q.d / 2 - 0.01, q.w / 2 + 0.01, h + 0.006, q.d / 2 + 0.01);
          const ring = plain('#3a3c40', { roughness: 0.3 });
          const zz = q.w > 0.7 ? [[-0.24, -0.1, 0.1], [-0.24, 0.12, 0.08], [0.02, 0, 0.12], [0.26, -0.08, 0.09]] : [[-0.14, -0.1, 0.09], [-0.14, 0.12, 0.07], [0.14, -0.1, 0.08], [0.14, 0.12, 0.09]];
          for (const [x, z, r] of zz) cy(f, ring, x, h + 0.006, z, r, 0.001, r, 28);
        }
        g.add(f);
      });
    },
  });
  /* ================= Interjero katalogo konstruktoriai (N.IK, app/js/interjeras-*.js) =================
     Parametriniai baldų, šviestuvų ir dekoracijų modeliai: tas pats konstruktorius – daug variantų (stilius, matmenys, spalva).
     Parametrai – def.ik.p (iš tipo stiliaus arba tikros prekės pavadinimo / medžiagos); matmenys w × d × h metrais, priekis +z, siena −z.
     Lubiniai šviestuvai: grupės viršus liečia lubas, apačia – žemiausias taškas. Šviečiančios dalys – MATS.glow / cached(emissive), todėl naktį jas ryškina e-view.js.
     Visas atsitiktinumas – rng(hashStr(id)); to paties ID modelis visada vienodas. */
  const ikHex = (c, k) => { const [r, g, b] = hexToRgb(c); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); };
  const ikMix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  /** Spalvinė temperatūra (K) → šviesos spalva (hex), T. Helland aproksimacija. */
  function ikKelvin(K) {
    const t = Math.max(1000, Math.min(12000, K || 3000)) / 100, cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
    const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    return '#' + [cl(r), cl(g), cl(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  const ikLamp = (def) => (def && def.lamp) || {};
  /** Šviečianti medžiaga pagal K; difuzorius (pusiau permatomas) – švelnesnis. */
  const ikGlow = (def, soft) => { const col = ikMix(ikKelvin(ikLamp(def).K || 3000), '#ffffff', soft ? 0.35 : 0.15); return MATS.glow(col); };
  /** Audinio / popieriaus gaubtas, pro kurį prašviečia šviesa (spalva c). */
  const ikShadeMat = (c, def) => cached('ikshade|' + c + '|' + (ikLamp(def).K || 3000), () => new T.MeshStandardMaterial({ color: c, roughness: 0.92, side: T.DoubleSide, emissive: ikMix(ikKelvin(ikLamp(def).K || 3000), c, 0.55), emissiveIntensity: 0.38 }));
  const ikOpal = (def) => cached('ikopal|' + (ikLamp(def).K || 3000), () => new T.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.3, emissive: ikMix(ikKelvin(ikLamp(def).K || 3000), '#ffffff', 0.4), emissiveIntensity: 0.75 }));
  const ikBody = (c, o) => plain(c, Object.assign({ roughness: 0.38, metalness: lum(c) > 0.5 && lum(c) < 0.8 ? 0.55 : 0.25 }, o || {}));
  /** Sukamasis paviršius pagal profilį [[spindulys, y], …]; profilis cache'inamas pagal rakto tekstą. */
  function ikLathe(g, m, pts, x, y, z, seg) {
    const k = 'ikl|' + (seg || 40) + '|' + pts.map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(';');
    if (!GEO.has(k)) GEO.set(k, new T.LatheGeometry(pts.map(([r, yy]) => new T.Vector2(Math.max(r, 0.0005), yy)), seg || 40));
    const o = new T.Mesh(GEO.get(k), m); o.position.set(x || 0, y || 0, z || 0); g.add(o); return o;
  }
  function ikTube(g, m, pts, r, seg) { // vamzdis per taškus (glotni kreivė)
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])));
    const o = new T.Mesh(new T.TubeGeometry(cv, seg || 24, r, 8, false), m); g.add(o); return o;
  }
  function ikRod(g, m, a, b, r, seg) { // strypas tarp dviejų taškų
    const va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]), len = va.distanceTo(vb);
    const o = new T.Mesh(cylGeo(r, r, Math.max(len, 1e-3), seg || 8), m); o.position.copy(va).add(vb).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); g.add(o); return o;
  }
  function ikTorus(g, m, x, y, z, R, r, rotX) {
    const o = new T.Mesh(new T.TorusGeometry(R, r, 8, 40), m); o.position.set(x, y, z); o.rotation.x = rotX == null ? Math.PI / 2 : rotX; g.add(o); return o;
  }
  const ikP = (def, k, dv) => (def && def.ik && def.ik.p && def.ik.p[k] != null ? def.ik.p[k] : dv);

  Object.assign(FURN, {
    /* ---------- LUBINIAI ---------- */
    ikCeilingLight: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'disc'), R = Math.max(0.05, Math.min(w, d) / 2), body = ikBody(c), gl = ikGlow(def, true), op = ikOpal(def);
      const H = Math.max(0.02, Math.min(h, 0.22));
      if (shape === 'disc') {
        cy(g, body, 0, H - 0.018, 0, R, 0.018, R, 48); // lubų plokštė
        cy(g, op, 0, H * 0.28, 0, R * 0.93, H * 0.72 - 0.018, R * 0.9, 48);
        cy(g, gl, 0, H * 0.28 - 0.003, 0, R * 0.86, 0.003, R * 0.86, 48);
        ikTorus(g, body, 0, H * 0.28, 0, R * 0.935, 0.007, Math.PI / 2);
      } else if (shape === 'square') {
        const s = R;
        rb(g, body, -s, H - 0.02, -s, s, H, s, 0.01);
        rb(g, op, -s * 0.95, H * 0.3, -s * 0.95, s * 0.95, H - 0.02, s * 0.95, 0.012);
        bx(g, gl, -s * 0.88, H * 0.3 - 0.003, -s * 0.88, s * 0.88, H * 0.3, s * 0.88);
      } else if (shape === 'drum') {
        const Hd = Math.max(H, 0.14);
        cy(g, body, 0, Hd - 0.015, 0, R * 0.55, 0.015, R * 0.55, 32);
        const sh = ikShadeMat(c === '#2b2b2c' ? '#f2eee4' : c, def);
        cy(g, sh, 0, 0.02, 0, R, Hd - 0.035, R, 56);
        cy(g, gl, 0, 0.017, 0, R * 0.95, 0.003, R * 0.95, 56);
        ikTorus(g, body, 0, 0.02, 0, R, 0.004); ikTorus(g, body, 0, Hd - 0.015, 0, R, 0.004);
      } else if (shape === 'dome') {
        const Hd = Math.max(H, R * 0.62);
        cy(g, body, 0, Hd - 0.012, 0, R * 0.5, 0.012, R * 0.5, 32);
        ikLathe(g, op, [[R, 0.0], [R * 0.97, Hd * 0.22], [R * 0.82, Hd * 0.55], [R * 0.48, Hd * 0.85], [0.012, Hd - 0.012]], 0, 0, 0, 56);
      } else if (shape === 'ring') {
        ikTorus(g, gl, 0, H * 0.4, 0, R * 0.78, Math.max(0.012, R * 0.07), Math.PI / 2);
        cy(g, body, 0, H - 0.012, 0, R * 0.2, 0.012, R * 0.2, 24);
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; bx(g, body, Math.cos(a) * R * 0.38 - 0.003, H * 0.4, Math.sin(a) * R * 0.38 - 0.003, Math.cos(a) * R * 0.38 + 0.003, H - 0.012, Math.sin(a) * R * 0.38 + 0.003); }
      } else if (shape === 'panel') {
        rb(g, body, -R, 0, -R * 0.7, R, 0.025, R * 0.7, 0.004);
        bx(g, gl, -R * 0.95, -0.002, -R * 0.65, R * 0.95, 0.002, R * 0.65);
      } else { // cluster – trys spotai ant plokštės
        const ph = 0.018;
        rb(g, body, -R, H - ph, -R * 0.35, R, H, R * 0.35, 0.008);
        for (let i = -1; i <= 1; i++) {
          const o = new T.Group(); o.position.set(i * R * 0.62, H - ph, 0); o.rotation.z = -i * 0.22; g.add(o);
          cy(o, body, 0, -0.07, 0, 0.026, 0.07, 0.022, 20); cy(o, gl, 0, -0.072, 0, 0.02, 0.003, 0.02, 20);
        }
      }
    },
    ikRecessed: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'round'), R = Math.max(0.025, Math.min(w, d) / 2), body = ikBody(c, { roughness: 0.3 }), gl = ikGlow(def, false), top = Math.max(0.012, Math.min(h, 0.06));
      if (shape === 'square') { rb(g, body, -R, top - 0.008, -R, R, top, R, 0.003); bx(g, MATS.black(), -R * 0.72, top - 0.011, -R * 0.72, R * 0.72, top - 0.008, R * 0.72); bx(g, gl, -R * 0.55, top - 0.014, -R * 0.55, R * 0.55, top - 0.011, R * 0.55); return; }
      if (shape === 'trimless') { cy(g, plain('#f2f2ef', { roughness: 0.8 }), 0, top - 0.004, 0, R * 1.0, 0.004, R * 1.0, 40); cy(g, gl, 0, top - 0.007, 0, R * 0.62, 0.003, R * 0.62, 32); return; }
      cy(g, body, 0, top - 0.008, 0, R, 0.008, R, 40);
      if (shape === 'deep') { cy(g, MATS.black(), 0, top - 0.03, 0, R * 0.72, 0.022, R * 0.78, 32); cy(g, gl, 0, top - 0.034, 0, R * 0.5, 0.003, R * 0.5, 28); return; }
      if (shape === 'gimbal') { const o = new T.Group(); o.position.set(0, top - 0.008, 0); o.rotation.set(0.26, 0, 0); g.add(o); cy(o, MATS.black(), 0, -0.03, 0, R * 0.66, 0.03, R * 0.66, 28); cy(o, gl, 0, -0.032, 0, R * 0.5, 0.003, R * 0.5, 24); return; }
      cy(g, MATS.black(), 0, top - 0.02, 0, R * 0.78, 0.012, R * 0.82, 32); cy(g, gl, 0, top - 0.024, 0, R * 0.58, 0.003, R * 0.58, 28);
    },
    ikTrack: (g, w, d, h, c, def) => {
      const n = ikP(def, 'n', 3), mix = ikP(def, 'mix', 0), body = ikBody(c, { roughness: 0.35 }), gl = ikGlow(def, false), H = Math.max(0.1, h), L = Math.max(0.4, w);
      bx(g, body, -L / 2, H - 0.022, -0.016, L / 2, H, 0.016); bx(g, MATS.black(), -L / 2 + 0.01, H - 0.024, -0.006, L / 2 - 0.01, H - 0.022, 0.006);
      for (let i = 0; i < n; i++) {
        const x = -L / 2 + (L * (i + 0.5)) / n, o = new T.Group(); o.position.set(x, H - 0.024, 0); o.rotation.set(0.35 + (i % 2) * 0.12, 0, (i - (n - 1) / 2) * 0.1); g.add(o);
        bx(o, body, -0.012, -0.03, -0.012, 0.012, 0, 0.012);
        if (mix && i % 2) { cy(o, body, 0, -0.14, 0, 0.032, 0.11, 0.032, 24); cy(o, gl, 0, -0.142, 0, 0.026, 0.003, 0.026, 20); }
        else { cy(o, body, 0, -0.1, 0, 0.034, 0.07, 0.02, 24); cy(o, gl, 0, -0.102, 0, 0.026, 0.003, 0.026, 20); }
      }
    },
    /* ---------- PAKABINAMI ---------- */
    ikPendant: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'dome'), R = Math.max(0.06, Math.min(w, d) / 2), H = Math.max(0.3, h), body = ikBody(c), gl = ikGlow(def, false), op = ikOpal(def), sh = ikShadeMat(c, def);
      const cord = plain('#171819', { roughness: 0.7 });
      const SH = shape === 'globe' ? R * 2 : shape === 'cylinder' ? R * 1.3 : shape === 'cone' ? R * 1.0 : shape === 'bell' ? R * 1.25 : shape === 'bowl' ? R * 0.5 : shape === 'basket' ? R * 1.15 : R * 0.85;
      cy(g, body, 0, H - 0.014, 0, 0.05, 0.014, 0.05, 28); // lubų taurelė
      if (shape === 'cluster') {
        const n = Math.max(2, ikP(def, 'n', 3)), RR = hashStr(def.id || 'pend');
        const rr = rng(RR);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + 0.3, rad = n > 1 ? R * 0.55 : 0, drop = H * (0.35 + 0.5 * (i / n) + rr() * 0.05), gr = Math.max(0.045, R * 0.34);
          const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
          cy(g, cord, x, drop + gr * 2, z, 0.003, H - 0.014 - drop - gr * 2, 0.003, 6);
          sph(g, op, x, drop + gr, z, gr);
          cy(g, body, x, drop + gr * 2 - 0.02, z, 0.014, 0.03, 0.01, 12);
        }
        return;
      }
      if (shape === 'linear') {
        const L = Math.max(0.5, w), y = Math.max(0.15, H * 0.35);
        for (const sx of [-1, 1]) cy(g, cord, sx * L * 0.38, y + 0.04, 0, 0.003, H - 0.014 - y - 0.04, 0.003, 6);
        rb(g, body, -L / 2, y, -0.025, L / 2, y + 0.05, 0.025, 0.006);
        bx(g, gl, -L / 2 + 0.02, y - 0.002, -0.017, L / 2 - 0.02, y + 0.001, 0.017);
        bx(g, op, -L / 2 + 0.02, y + 0.001, -0.017, L / 2 - 0.02, y + 0.008, 0.017);
        return;
      }
      if (shape === 'ringp') {
        const y = Math.max(0.2, H * 0.3);
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; ikRod(g, cord, [Math.cos(a) * R * 0.86, y, Math.sin(a) * R * 0.86], [0, H - 0.014, 0], 0.0028, 6); }
        ikTorus(g, body, 0, y, 0, R, Math.max(0.014, R * 0.07)); ikTorus(g, gl, 0, y - 0.004, 0, R, Math.max(0.008, R * 0.05));
        return;
      }
      const y0 = Math.max(0.02, H - SH - Math.min(0.9, H * 0.55)); // gaubto apačia (pakabos ilgis ne mažesnis nei ~ pusė bendro aukščio)
      const yT = y0 + SH;
      cy(g, cord, 0, yT, 0, 0.003, H - 0.014 - yT, 0.003, 6);
      if (shape === 'globe') { sph(g, op, 0, y0 + R, 0, R); cy(g, body, 0, y0 + R * 2 - 0.012, 0, R * 0.2, 0.03, R * 0.14, 20); }
      else if (shape === 'dome') {
        ikLathe(g, plain(c, { roughness: 0.4, metalness: 0.3, side: T.DoubleSide }), [[R, 0], [R * 0.985, SH * 0.25], [R * 0.86, SH * 0.58], [R * 0.55, SH * 0.88], [R * 0.12, SH]].map((p) => [p[0], p[1]]), 0, y0, 0, 48);
        cy(g, gl, 0, y0 + 0.004, 0, R * 0.8, 0.003, R * 0.8, 40); cy(g, body, 0, yT - 0.012, 0, R * 0.13, 0.03, R * 0.1, 16);
      } else if (shape === 'cone') {
        cy(g, plain(c, { roughness: 0.4, metalness: 0.3, side: T.DoubleSide }), 0, y0, 0, R, SH, R * 0.16, 48);
        cy(g, gl, 0, y0 + 0.004, 0, R * 0.84, 0.003, R * 0.84, 40);
        cy(g, body, 0, yT - 0.01, 0, R * 0.16, 0.026, R * 0.12, 16);
      } else if (shape === 'cylinder') {
        cy(g, sh, 0, y0, 0, R, SH, R, 56); cy(g, gl, 0, y0 + 0.003, 0, R * 0.96, 0.003, R * 0.96, 48); ikTorus(g, body, 0, y0, 0, R, 0.004); ikTorus(g, body, 0, y0 + SH, 0, R, 0.004);
        cy(g, body, 0, yT - 0.01, 0, R * 0.12, 0.03, R * 0.1, 16);
      } else if (shape === 'bowl') {
        ikLathe(g, plain(c, { roughness: 0.4, metalness: 0.2, side: T.DoubleSide }), [[R, SH], [R * 0.97, SH * 0.55], [R * 0.8, SH * 0.12], [R * 0.5, 0], [R * 0.1, 0]].map((p) => [p[0], p[1]]), 0, y0, 0, 48);
        cy(g, gl, 0, y0 + 0.01, 0, R * 0.62, 0.003, R * 0.62, 40); cy(g, body, 0, y0 + SH - 0.004, 0, R * 0.08, 0.03, R * 0.06, 12);
      } else if (shape === 'bell') {
        ikLathe(g, sh, [[R * 0.98, 0], [R * 0.92, SH * 0.2], [R * 0.7, SH * 0.55], [R * 0.4, SH * 0.82], [R * 0.12, SH]].map((p) => [p[0], p[1]]), 0, y0, 0, 48);
        cy(g, gl, 0, y0 + 0.004, 0, R * 0.9, 0.003, R * 0.9, 40); cy(g, body, 0, yT - 0.01, 0, R * 0.12, 0.03, R * 0.1, 16);
      } else { // basket – pintas gaubtas: apvalus rėmas ir daug siaurų lentelių
        const slat = plain('#b99a6b', { roughness: 0.9 }), n = 26;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, rb0 = R, rt = R * 0.3;
          const o = new T.Mesh(boxGeo(0.006, SH * 1.03, 0.012), slat);
          o.position.set(Math.cos(a) * (rb0 + rt) / 2, y0 + SH / 2, Math.sin(a) * (rb0 + rt) / 2); o.rotation.set(0, -a, Math.atan2(rb0 - rt, SH)); g.add(o);
        }
        ikTorus(g, slat, 0, y0 + 0.004, 0, R, 0.005); ikTorus(g, slat, 0, y0 + SH * 0.5, 0, (R + R * 0.3) / 2, 0.004);
        sph(g, op, 0, y0 + SH * 0.4, 0, R * 0.28);
      }
    },
    /* ---------- SIENINIAI ---------- */
    ikWallLight: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'half'), body = ikBody(c), gl = ikGlow(def, false), op = ikOpal(def), sh = ikShadeMat(c === '#2b2b2c' ? '#f2eee4' : c, def);
      const R = Math.max(0.05, Math.min(w, h) / 2), D = Math.max(0.06, d), bz = -d / 2, ru = Math.max(0.04, Math.min(w, 0.3) / 2);
      const back = (r) => { cy(g, body, 0, h / 2 - 0.006, bz + 0.003, r, 0.012, r, 28).rotation.x = Math.PI / 2; };
      if (shape === 'half') { back(0.045); const rr = Math.min(R, D * 0.95); ikLathe(g, op, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI / 2; return [Math.max(0.001, rr * Math.cos(a)), rr * Math.sin(a)]; }), 0, h / 2, bz + 0.008, 36).rotation.x = Math.PI / 2; }
      else if (shape === 'cyl') {
        const r = Math.max(0.035, Math.min(w, d) / 2 * 0.9), HH = Math.max(0.12, h);
        bx(g, body, -0.035, h / 2 - 0.09, bz, 0.035, h / 2 + 0.09, bz + 0.012); cy(g, body, 0, 0, bz + r + 0.012, r, HH, r, 28);
        cy(g, gl, 0, HH - 0.003, bz + r + 0.012, r * 0.82, 0.004, r * 0.82, 24); cy(g, gl, 0, -0.001, bz + r + 0.012, r * 0.82, 0.004, r * 0.82, 24);
      } else if (shape === 'arm') {
        back(0.05); const y = h * 0.55;
        ikTube(g, body, [[0, y, bz + 0.012], [0, y, bz + 0.12], [0.02, y + 0.06, bz + 0.2], [0.02, y + 0.07, bz + Math.max(0.22, D * 0.85)]], 0.008, 20);
        const o = new T.Group(); o.position.set(0.02, y + 0.02, bz + Math.max(0.22, D * 0.85)); o.rotation.x = 0.35; g.add(o);
        cy(o, body, 0, -0.06, 0, 0.07, 0.11, 0.035, 28); cy(o, gl, 0, -0.062, 0, 0.062, 0.003, 0.062, 24);
      } else if (shape === 'shade') {
        back(0.05); const y = h * 0.2; cy(g, body, 0, y, bz + 0.012, 0.012, 0.0, 0.012, 8);
        bx(g, body, -0.018, y + 0.02, bz, 0.018, y + 0.1, bz + 0.03);
        cy(g, sh, 0, y, bz + 0.03 + ru, ru, h * 0.65, ru * 0.8, 40); cy(g, gl, 0, y + 0.002, bz + 0.03 + ru, ru * 0.9, 0.003, ru * 0.9, 32);
      } else if (shape === 'bar') {
        const L = Math.max(0.3, w); bx(g, body, -L / 2, h / 2 - 0.02, bz, L / 2, h / 2 + 0.02, bz + 0.035); bx(g, gl, -L / 2 + 0.01, h / 2 - 0.016, bz + 0.035, L / 2 - 0.01, h / 2 + 0.016, bz + 0.037);
      } else if (shape === 'lantern') {
        const r = Math.max(0.05, Math.min(w, d) / 2 * 0.9), HH = Math.max(0.15, h * 0.8);
        bx(g, body, -0.04, h * 0.1, bz, 0.04, h * 0.1 + HH + 0.04, bz + 0.012); const y = h * 0.1 + 0.02;
        bx(g, body, -r, y, bz + 0.02, r, y + 0.015, bz + 0.02 + r * 2); bx(g, body, -r, y + HH - 0.015, bz + 0.02, r, y + HH, bz + 0.02 + r * 2);
        bx(g, MATS.glass(), -r * 0.92, y + 0.015, bz + 0.03, r * 0.92, y + HH - 0.015, bz + 0.02 + r * 2 - 0.01); bx(g, gl, -r * 0.3, y + HH * 0.35, bz + 0.05, r * 0.3, y + HH * 0.65, bz + 0.05 + r * 0.9);
        for (const sx of [-1, 1]) for (const sz of [0, 1]) bx(g, body, sx * r - 0.004, y, bz + 0.02 + sz * (r * 2 - 0.008), sx * r + 0.004, y + HH, bz + 0.02 + sz * (r * 2 - 0.008) + 0.008);
      } else { // wdome – kupolas, atvertas žemyn
        const r = Math.max(0.06, Math.min(w, 0.3) / 2), HH = Math.max(0.08, Math.min(h * 0.7, r * 1.1)), y = h * 0.28;
        back(0.045); bx(g, body, -0.014, y + HH * 0.5, bz, 0.014, y + HH * 0.5 + 0.1, bz + 0.03);
        ikLathe(g, plain(c, { roughness: 0.4, metalness: 0.3, side: T.DoubleSide }), [[r, 0], [r * 0.97, HH * 0.3], [r * 0.8, HH * 0.65], [r * 0.4, HH * 0.93], [0.012, HH]], 0, y, bz + 0.03 + r, 40);
        cy(g, gl, 0, y + 0.004, bz + 0.03 + r, r * 0.88, 0.003, r * 0.88, 32);
      }
    },
    ikStrip: (g, w, d, h, c, def) => {
      const L = Math.max(0.1, w), prof = ikP(def, 'profile', 0), t = Math.max(0.012, Math.min(0.03, Math.max(d, h)));
      if (prof) { bx(g, plain('#c9cbcf', { roughness: 0.35, metalness: 0.9 }), -L / 2, 0, -t / 2, L / 2, t, t / 2); bx(g, ikGlow(def, true), -L / 2 + 0.002, t - 0.004, -t / 2 + 0.004, L / 2 - 0.002, t, t / 2 - 0.004); }
      else { bx(g, plain('#e9e9e6', { roughness: 0.6 }), -L / 2, 0, -0.005, L / 2, 0.006, 0.005); bx(g, ikGlow(def, false), -L / 2, 0.006, -0.004, L / 2, 0.009, 0.004); }
    },
    /* ---------- TORŠERAI ---------- */
    ikFloorLamp: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'torch'), R = Math.max(0.06, Math.min(w, d) / 2), body = ikBody('#2b2b2c', { metalness: 0.5 }), metal = ikBody(c === '#f2eee4' || c === '#d9c9a8' ? '#d9b26a' : c, { metalness: 0.7, roughness: 0.3 }), sh = ikShadeMat(c, def), gl = ikGlow(def, false);
      if (shape === 'arc') {
        const bw = Math.min(w, 0.32); cy(g, plain('#d8d5ce', { roughness: 0.25 }), 0, 0, -w * 0.25, bw / 2, 0.06, bw / 2, 40);
        ikTube(g, metal, [[0, 0.06, -w * 0.25], [0, h * 0.55, -w * 0.25], [0, h * 0.97, -w * 0.1], [0, h * 0.97, w * 0.25], [0, h * 0.8, w * 0.42]], 0.011, 36);
        const o = new T.Group(); o.position.set(0, h * 0.8, w * 0.42); g.add(o); ikLathe(o, plain(c === '#2b2b2c' ? '#2b2b2c' : '#f2eee4', { roughness: 0.4, metalness: 0.4, side: T.DoubleSide }), [[0.2, -0.14], [0.19, -0.06], [0.1, 0], [0.02, 0.01]], 0, 0, 0, 40); cy(o, gl, 0, -0.139, 0, 0.18, 0.003, 0.18, 32);
      } else if (shape === 'tripod') {
        const top = h * 0.7;
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; ikRod(g, plain('#b88f5d', { roughness: 0.6 }), [Math.cos(a) * R * 0.85, 0, Math.sin(a) * R * 0.85], [0, top, 0], 0.014, 8); }
        const sr = Math.min(0.24, R * 1.0); cy(g, sh, 0, top - 0.02, 0, sr, h - top + 0.02, sr * 0.9, 48); cy(g, gl, 0, top - 0.018, 0, sr * 0.92, 0.003, sr * 0.92, 40);
      } else if (shape === 'reading') {
        cy(g, body, 0, 0, 0, R * 0.7, 0.03, R * 0.7, 36); cy(g, metal, 0, 0.03, 0, 0.011, h * 0.62, 0.011, 12);
        ikTube(g, metal, [[0, h * 0.64, 0], [0.05, h * 0.82, 0.06], [0.1, h * 0.93, 0.17]], 0.008, 16);
        const o = new T.Group(); o.position.set(0.1, h * 0.93, 0.17); o.rotation.x = 0.5; g.add(o); cy(o, plain(c, { roughness: 0.4, metalness: 0.3 }), 0, -0.1, 0, 0.09, 0.1, 0.03, 32); cy(o, gl, 0, -0.102, 0, 0.082, 0.003, 0.082, 28);
      } else if (shape === 'column') {
        cy(g, body, 0, 0, 0, R * 0.55, 0.025, R * 0.55, 32); const sr = Math.max(0.07, Math.min(w, d) / 2);
        cy(g, sh, 0, 0.05, 0, sr, h - 0.05, sr, 48); cy(g, gl, 0, h - 0.004, 0, sr * 0.9, 0.004, sr * 0.9, 40);
      } else { // torch – aukštyn šviečiantis
        cy(g, body, 0, 0, 0, R * 0.7, 0.025, R * 0.7, 36); cy(g, metal, 0, 0.025, 0, 0.012, h - 0.25, 0.012, 12);
        ikLathe(g, plain(c === '#2b2b2c' ? '#2b2b2c' : '#f2eee4', { roughness: 0.45, metalness: 0.3, side: T.DoubleSide }), [[0.02, 0], [0.06, 0.04], [0.15, 0.12], [0.2, 0.22]], 0, h - 0.24, 0, 40); cy(g, gl, 0, h - 0.019, 0, 0.19, 0.003, 0.19, 36);
      }
    },
    ikTableLamp: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'drum'), R = Math.max(0.05, Math.min(w, d) / 2), body = ikBody('#2b2b2c', { metalness: 0.45 }), sh = ikShadeMat(c, def), gl = ikGlow(def, false), metal = ikBody('#d9b26a', { metalness: 0.8, roughness: 0.3 }), op = ikOpal(def);
      if (shape === 'desk') {
        cy(g, body, 0, 0, 0, R * 0.6, 0.02, R * 0.6, 28); ikTube(g, body, [[0, 0.02, 0], [0, h * 0.5, -R * 0.2], [0, h * 0.78, R * 0.25]], 0.007, 16);
        const o = new T.Group(); o.position.set(0, h * 0.78, R * 0.25); o.rotation.x = 0.6; g.add(o); cy(o, plain(c, { roughness: 0.4, metalness: 0.3 }), 0, -0.09, 0, 0.06, 0.09, 0.025, 28); cy(o, gl, 0, -0.092, 0, 0.055, 0.003, 0.055, 24);
      } else if (shape === 'globe') {
        cy(g, metal, 0, 0, 0, R * 0.45, 0.012, R * 0.45, 28); cy(g, metal, 0, 0.012, 0, 0.01, h - 2 * R - 0.012, 0.01, 12); sph(g, op, 0, h - R, 0, R);
      } else if (shape === 'mushroom') {
        cy(g, body, 0, 0, 0, R * 0.5, 0.015, R * 0.5, 28); cy(g, plain(c, { roughness: 0.5 }), 0, 0.015, 0, R * 0.3, h * 0.45, R * 0.22, 24);
        ikLathe(g, ikOpal(def), [[0.001, h], [R * 0.5, h * 0.975], [R * 0.95, h * 0.89], [R, h * 0.79], [R * 0.9, h * 0.71]], 0, 0, 0, 44);
      } else if (shape === 'ceramic') {
        const bh = h * 0.55; ikLathe(g, plain('#e9e6df', { roughness: 0.18 }), [[0.001, 0], [R * 0.55, 0.004], [R * 0.7, bh * 0.35], [R * 0.6, bh * 0.75], [R * 0.2, bh]], 0, 0, 0, 36);
        cy(g, sh, 0, bh - 0.01, 0, R * 0.95, h - bh + 0.01, R * 0.75, 40); cy(g, gl, 0, bh - 0.008, 0, R * 0.85, 0.003, R * 0.85, 32);
      } else { // drum / cone
        const cone = shape === 'cone', bh = h * 0.42;
        cy(g, metal, 0, 0, 0, R * 0.5, 0.012, R * 0.5, 28); cy(g, metal, 0, 0.012, 0, 0.011, bh, 0.011, 12); sph(g, metal, 0, bh * 0.5, 0, 0.026);
        cy(g, sh, 0, bh * 0.8, 0, cone ? R * 1.0 : R * 0.9, h - bh * 0.8, cone ? R * 0.55 : R * 0.9, 44); cy(g, gl, 0, bh * 0.8 + 0.004, 0, (cone ? R * 0.9 : R * 0.85), 0.003, cone ? R * 0.9 : R * 0.85, 36);
      }
    },
    ikBollard: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'post'), R = Math.max(0.04, Math.min(w, d) / 2), body = ikBody(c, { metalness: 0.5, roughness: 0.45 }), gl = ikGlow(def, false);
      if (shape === 'mush') { cy(g, body, 0, 0, 0, R * 0.25, h * 0.7, R * 0.25, 20); ikLathe(g, body, [[0.001, h], [R * 0.95, h * 0.9], [R, h * 0.76], [R * 0.85, h * 0.72]], 0, 0, 0, 40); cy(g, gl, 0, h * 0.71, 0, R * 0.8, 0.004, R * 0.8, 32); return; }
      cy(g, body, 0, 0, 0, R * 0.9, 0.03, R * 0.9, 32); cy(g, body, 0, 0.03, 0, R * 0.7, h * 0.76, R * 0.7, 32);
      const y = h * 0.8; cy(g, gl, 0, y, 0, R * 0.62, h * 0.12, R * 0.62, 32); cy(g, body, 0, h - 0.025, 0, R * 0.8, 0.025, R * 0.8, 32);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bx(g, body, Math.cos(a) * R * 0.62 - 0.003, y, Math.sin(a) * R * 0.62 - 0.003, Math.cos(a) * R * 0.62 + 0.003, y + h * 0.12, Math.sin(a) * R * 0.62 + 0.003); }
    },
  });

  /* ================= BALDAI ================= */
  const ikDark = (c, k) => ikHex(c, k == null ? 0.78 : k);
  const ikWoodLeg = () => MATS.wood('#8a6a46');
  const ikLeg = (g, kind, x, z, hgt, r, c) => { // viena koja: wood / metal
    const m = kind === 'metal' ? plain('#202123', { roughness: 0.35, metalness: 0.8 }) : ikWoodLeg();
    cy(g, m, x, 0, z, r, hgt, r * 0.62, kind === 'metal' ? 10 : 12);
  };
  Object.assign(FURN, {
    ikSofa: (g, w, d, h, c, def) => {
      const arm = ikP(def, 'arm', 'slim'), back = ikP(def, 'back', 'low'), legs = ikP(def, 'legs', 'wood'), corner = ikP(def, 'corner', 0) || (def.ik && def.ik.type === 'sofa-corner'), chaise = ikP(def, 'chaise', 0) || corner;
      const fab = MATS.fabric(c), fabD = MATS.fabric(ikDark(c, 0.9)), seatsP = ikP(def, 'seats', 0);
      const lh = legs === 'plinth' ? 0.045 : legs === 'sled' ? 0.06 : 0.15, seatTop = Math.max(0.36, Math.min(0.46, h * 0.52)), ct = 0.13, deck = seatTop - ct;
      const aw = arm === 'none' ? 0 : arm === 'slim' ? 0.09 : arm === 'wide' ? 0.2 : arm === 'roll' ? 0.17 : 0.1, bt = back === 'low' ? 0.17 : 0.21;
      const mainD = chaise ? Math.min(d, Math.max(0.85, Math.min(0.98, d * 0.55))) : d, W = w, x0 = -W / 2, x1 = W / 2, zb = -d / 2, zf = zb + mainD;
      if (arm === 'tub') { // apvalus fotelis
        const R = Math.min(w, d) / 2;
        cy(g, fab, 0, lh, 0, R, deck - lh, R, 40); cy(g, fabD, 0, deck, 0, R * 0.86, ct, R * 0.86, 40).scale.set(1, 1, 1);
        ikLathe(g, fab, [[R, deck], [R * 1.0, h * 0.7], [R * 0.96, h * 0.95], [R * 0.9, h]].map((p) => [p[0], p[1]]), 0, 0, 0, 40);
        for (const a of [0.7, 2.4, 3.9, 5.5]) ikLeg(g, legs === 'metal' ? 'metal' : 'wood', Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, lh, 0.022);
        return;
      }
      // karkasas
      rb(g, fab, x0, lh, zb, x1, deck + 0.01, zf, 0.03);
      if (chaise) rb(g, fab, x1 - (corner ? 0.95 : 0.82), lh, zb, x1, deck + 0.01, d / 2, 0.03);
      // porankiai
      const armTop = Math.min(h * 0.86, seatTop + (arm === 'wide' ? 0.13 : 0.2));
      const doArm = (xa, xb, depthTo) => {
        if (arm === 'roll') { rb(g, fab, xa, lh, zb, xb, armTop - 0.07, depthTo, 0.03); const o = new T.Mesh(cylGeo(0.085, 0.085, depthTo - zb, 20), fab); o.rotation.x = Math.PI / 2; o.position.set((xa + xb) / 2, armTop - 0.05, (zb + depthTo) / 2); g.add(o); }
        else rb(g, fab, xa, lh, zb, xb, armTop, depthTo, arm === 'wide' ? 0.06 : 0.035);
      };
      if (aw > 0) { doArm(x0, x0 + aw, zf); if (!chaise) doArm(x1 - aw, x1, zf); else if (corner) doArm(x1 - 0.06, x1, d / 2); }
      // atlošas
      const bh = back === 'low' ? seatTop + 0.22 : back === 'tufted' ? h : h;
      const bxa = x0 + (arm === 'none' ? 0 : aw * 0.6), bxb = x1 - (arm === 'none' ? 0 : aw * 0.6);
      rb(g, fab, x0, deck, zb, x1, bh, zb + bt, 0.04);
      // sėdynių pagalvės
      const inner0 = x0 + aw, inner1 = (chaise ? x1 - (corner ? 0.95 : 0.82) : x1 - aw), span = inner1 - inner0;
      const n = seatsP || Math.max(1, Math.round(span / 0.64)), cw = span / n;
      for (let i = 0; i < n; i++) {
        const a = inner0 + i * cw + 0.003, b = inner0 + (i + 1) * cw - 0.003;
        rb(g, fabD, a, deck + 0.005, zb + bt - 0.01, b, seatTop, zf - 0.005, 0.045);
        const bk = rb(g, fab, a + 0.005, seatTop - 0.02, zb + bt * 0.35, b - 0.005, Math.min(h * 0.97, bh + (back === 'low' ? 0.04 : 0.02)), zb + bt + 0.115, 0.06);
        bk.rotation.x = -0.1; bk.position.z -= 0.0; bk.position.y += 0.0;
        if (back === 'tufted') for (let k = 0; k < 3; k++) sph(g, MATS.fabric(ikDark(c, 0.7)), (a + b) / 2 - cw * 0.2 + k * cw * 0.2, (seatTop + bh) / 2 + 0.02, zb + bt + 0.115, 0.012);
      }
      if (chaise) { const a = x1 - (corner ? 0.95 : 0.82) + 0.003; rb(g, fabD, a, deck + 0.005, zf - 0.01, x1 - 0.003 - (corner ? 0 : aw * 0), seatTop, d / 2 - 0.005, 0.045); }
      if (back === 'wing') { rb(g, fab, x0 + aw, seatTop, zb, x0 + aw + 0.07, h * 0.97, zb + 0.3, 0.04); rb(g, fab, x1 - aw - 0.07, seatTop, zb, x1 - aw, h * 0.97, zb + 0.3, 0.04); }
      if (back === 'rattan') for (let i = 0; i < 9; i++) bx(g, plain('#b99a6b', { roughness: 0.9 }), x0 + aw + (i + 0.5) * ((span) / 9) - 0.004, seatTop + 0.08, zb + bt + 0.001, x0 + aw + (i + 0.5) * (span / 9) + 0.004, bh - 0.04, zb + bt + 0.006);
      // kojos
      if (legs === 'plinth') bx(g, MATS.black(), x0 + 0.04, 0, zb + 0.04, x1 - 0.04, lh, zf - 0.04);
      else if (legs === 'sled') for (const sx of [x0 + 0.1, x1 - 0.1]) bx(g, plain('#202123', { metalness: 0.8, roughness: 0.35 }), sx - 0.012, 0.015, zb + 0.05, sx + 0.012, 0.045, zf - 0.05);
      else for (const sx of [x0 + 0.1, x1 - 0.1]) for (const sz of [zb + 0.09, zf - 0.09]) ikLeg(g, legs, sx, sz, lh, 0.024);
      if (n >= 3 && legs !== 'plinth' && legs !== 'sled') ikLeg(g, legs, 0, zf - 0.09, lh, 0.024);
    },
    ikPouf: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'round'), fab = MATS.fabric(c);
      if (shape === 'bench') {
        const woodTop = ikP(def, 'wood', 0), top = woodTop ? MATS.wood(c) : fab, tt = woodTop ? 0.04 : 0.09;
        rb(g, top, -w / 2, h - tt, -d / 2, w / 2, h, d / 2, woodTop ? 0.01 : 0.04);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) ikLeg(g, 'wood', sx * (w / 2 - 0.07), sz * (d / 2 - 0.06), h - tt, 0.024);
      } else if (shape === 'square') { rb(g, fab, -w / 2, 0.03, -d / 2, w / 2, h, d / 2, 0.07); cy(g, MATS.black(), 0, 0, 0, Math.min(w, d) * 0.4, 0.03, Math.min(w, d) * 0.35, 12); }
      else if (shape === 'cyl') { cy(g, fab, 0, 0.03, 0, Math.min(w, d) / 2, h - 0.08, Math.min(w, d) / 2, 36); rb(g, MATS.wood('#d8c8ae'), -w / 2 - 0.004, h - 0.05, -d / 2 - 0.004, w / 2 + 0.004, h, d / 2 + 0.004, 0.02).scale.set(1, 1, 1); }
      else { const R = Math.min(w, d) / 2; ikLathe(g, fab, [[0.001, 0.02], [R * 0.9, 0.03], [R, h * 0.4], [R * 0.97, h * 0.8], [R * 0.7, h * 0.99], [0.001, h]], 0, 0, 0, 40); }
    },
    ikTable: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'rect'), legs = ikP(def, 'legs', '4'), topK = ikP(def, 'top', 'wood'), shelf = ikP(def, 'shelf', 0), drawers = ikP(def, 'drawers', 0), nest = ikP(def, 'nest', 0);
      const type = def.ik && def.ik.type, desk = type === 'desk' || type === 'dressing';
      const wood = MATS.wood(c), top = topK === 'marble' ? plain('#ebe8e2', { roughness: 0.12 }) : topK === 'glass' ? MATS.glass() : topK === 'tray' ? ikBody('#d9b26a', { metalness: 0.7, roughness: 0.3 }) : wood;
      const tt = topK === 'glass' ? 0.012 : topK === 'marble' ? 0.03 : type === 'coffee' || type === 'side' ? 0.035 : 0.03;
      const legM = legs === 'metal4' || legs === 'hairpin' ? plain('#1d1e20', { roughness: 0.35, metalness: 0.8 }) : legs === 'pedestal' && topK === 'marble' ? plain('#1d1e20', { roughness: 0.4 }) : wood;
      const yT = h - tt;
      const mkTop = (W, D, yy, t) => {
        if (shape === 'round') cy(g, top, 0, yy, 0, Math.min(W, D) / 2, t, Math.min(W, D) / 2, 56);
        else if (shape === 'oval') { const o = cy(g, top, 0, yy, 0, D / 2, t, D / 2, 56); o.scale.x = W / D; }
        else rb(g, top, -W / 2, yy, -D / 2, W / 2, yy + t, D / 2, shape === 'square' ? 0.012 : 0.008);
      };
      mkTop(w, d, yT, tt);
      if (topK === 'glass') { if (shape === 'round') ikTorus(g, legM, 0, yT, 0, Math.min(w, d) / 2, 0.006); else { bx(g, legM, -w / 2, yT - 0.012, -d / 2, w / 2, yT, -d / 2 + 0.02); bx(g, legM, -w / 2, yT - 0.012, d / 2 - 0.02, w / 2, yT, d / 2); bx(g, legM, -w / 2, yT - 0.012, -d / 2, -w / 2 + 0.02, yT, d / 2); bx(g, legM, w / 2 - 0.02, yT - 0.012, -d / 2, w / 2, yT, d / 2); } }
      const ins = 0.07;
      if (legs === '4' || legs === 'metal4') { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { if (legs === 'metal4') bx(g, legM, sx * (w / 2 - ins) - 0.014, 0, sz * (d / 2 - ins) - 0.014, sx * (w / 2 - ins) + 0.014, yT, sz * (d / 2 - ins) + 0.014); else cy(g, legM, sx * (w / 2 - ins), 0, sz * (d / 2 - ins), 0.028, yT, 0.019, 12); } }
      else if (legs === '3') { const R = Math.min(w, d) / 2 - ins * 0.8; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + Math.PI / 6; ikRod(g, legM, [Math.cos(a) * R * 1.15, 0, Math.sin(a) * R * 1.15], [Math.cos(a) * R * 0.5, yT, Math.sin(a) * R * 0.5], 0.017, 10); } }
      else if (legs === 'pedestal') { const R = Math.min(w, d) / 2; cy(g, legM, 0, 0, 0, R * 0.42, 0.03, R * 0.42, 40); cy(g, legM, 0, 0.03, 0, R * 0.12, yT - 0.03, R * 0.12, 24); }
      else if (legs === 'trestle') { for (const sx of [-1, 1]) { const x = sx * (w / 2 - 0.12); bx(g, legM, x - 0.025, 0, -d / 2 * 0.55, x + 0.025, yT, d / 2 * 0.55); bx(g, legM, x - 0.025, 0, -d / 2 * 0.6, x + 0.025, 0.04, d / 2 * 0.6); } bx(g, legM, -w / 2 + 0.12, yT - 0.1, -0.02, w / 2 - 0.12, yT - 0.06, 0.02); }
      else if (legs === 'panel') { bx(g, wood, -w / 2 + 0.03, 0, -d / 2 + 0.04, -w / 2 + 0.05, yT, d / 2 - 0.04); if (!drawers) bx(g, wood, w / 2 - 0.05, 0, -d / 2 + 0.04, w / 2 - 0.03, yT, d / 2 - 0.04); }
      if (shelf) { const y = Math.max(0.1, yT * 0.3); if (shape === 'round') cy(g, wood, 0, y, 0, Math.min(w, d) / 2 - ins, 0.02, Math.min(w, d) / 2 - ins, 40); else rb(g, wood, -w / 2 + ins * 0.6, y, -d / 2 + ins * 0.6, w / 2 - ins * 0.6, y + 0.02, d / 2 - ins * 0.6, 0.006); }
      if (drawers) { const bw = legs === 'panel' ? w * 0.38 : w * 0.8, bxa = legs === 'panel' ? w / 2 - 0.04 - bw : -bw / 2, dh = Math.min(0.2, yT * 0.3); const n = Math.min(3, drawers); for (let i = 0; i < n; i++) { const y1 = yT - (i * (legs === 'panel' ? (yT - 0.05) / n : dh)), hh = legs === 'panel' ? (yT - 0.05) / n - 0.01 : dh - 0.01; rb(g, wood, bxa, y1 - hh, d / 2 - 0.06, bxa + bw, y1, d / 2 - 0.04, 0.004); cy(g, ikBody('#b8a58c'), bxa + bw / 2, y1 - hh / 2 - 0.01, d / 2 - 0.035, 0.012, 0.012, 0.012, 10).rotation.x = Math.PI / 2; } if (legs !== 'panel') bx(g, wood, bxa, yT - dh * 1, -d / 2 + 0.06, bxa + bw, yT, d / 2 - 0.06); }
      if (nest) { const w2 = w * 0.66, y2 = h * 0.72; if (shape === 'round') { cy(g, top, w * 0.78, 0, 0, w2 / 2, 0.03, w2 / 2, 40).position.y = y2 - 0.03 + 0.015; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.8; ikRod(g, legM, [w * 0.78 + Math.cos(a) * w2 * 0.38, 0, Math.sin(a) * w2 * 0.38], [w * 0.78 + Math.cos(a) * w2 * 0.3, y2 - 0.03, Math.sin(a) * w2 * 0.3], 0.014, 8); } } }
    },
    ikChair: (g, w, d, h, c, def) => {
      const back = ikP(def, 'back', 'slat'), seatK = ikP(def, 'seat', 'wood'), legs = ikP(def, 'legs', 'tapered'), arms = ikP(def, 'arms', 0), bar = ikP(def, 'bar', 0);
      const sh = back === 'none' ? h : bar ? h * 0.68 : h * 0.54, wood = MATS.wood(c), fab = MATS.fabric(seatK === 'upholstered' ? (lum(c) > 0.7 ? '#cfc9bd' : ikDark(c, 1.15)) : c);
      const frame = legs === 'metal' ? plain('#202123', { roughness: 0.35, metalness: 0.8 }) : wood, hw = w / 2 - 0.025, hd = d / 2 - 0.03, st = seatK === 'upholstered' ? 0.07 : 0.035;
      rb(g, seatK === 'upholstered' ? fab : wood, -w / 2, sh - st, -d / 2, w / 2, sh, d / 2, seatK === 'upholstered' ? 0.03 : 0.012);
      if (seatK === 'upholstered') bx(g, frame, -hw, sh - st - 0.03, -hd, hw, sh - st, hd);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const top = [sx * hw, sh - st, sz * hd], bot = [sx * (hw + 0.025), 0, sz * (hd + 0.035)];
        if (sz < 0 && back !== 'none') ikRod(g, frame, bot, [sx * hw, h - 0.01, -hd - 0.005], legs === 'metal' ? 0.011 : 0.016, 10);
        else ikRod(g, frame, bot, top, legs === 'metal' ? 0.011 : 0.017, 10);
      }
      if (bar) for (const sz of [-1, 1]) ikRod(g, frame, [-hw - 0.02, sh * 0.3, sz * (hd + 0.02)], [hw + 0.02, sh * 0.3, sz * (hd + 0.02)], 0.008, 6);
      const bt = h - sh;
      if (back === 'slat') for (let i = 0; i < 3; i++) bx(g, wood, -hw, sh + bt * (0.45 + i * 0.18), -hd - 0.012, hw, sh + bt * (0.45 + i * 0.18) + 0.05, -hd + 0.006);
      else if (back === 'solid') rb(g, seatK === 'upholstered' ? fab : wood, -hw, sh + bt * 0.35, -hd - 0.02, hw, h, -hd + 0.02, 0.02);
      else if (back === 'bent') { const n = 6, sw = (2 * hw) / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, zc = -hd - 0.012 + 0.05 * (4 * t * t - 0.0); bx(g, wood, -hw + i * sw + 0.001, sh + bt * 0.38, zc - 0.011, -hw + (i + 1) * sw - 0.001, h, zc + 0.011); } }
      else if (back === 'rounded') { const o = new T.Mesh(new T.CylinderGeometry(hw * 1.0, hw * 1.0, bt * 0.55, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), seatK === 'upholstered' ? fab : frame); o.material = (o.material.clone && o.material); o.position.set(0, sh + bt * 0.68, -hd + hw * 0.55); o.rotation.y = 0; g.add(o); const mm = plain(ikDark(c, 1), { side: T.DoubleSide, roughness: 0.7 }); o.material = seatK === 'upholstered' ? new T.MeshStandardMaterial({ color: lum(c) > 0.7 ? '#cfc9bd' : c, roughness: 0.9, side: T.DoubleSide }) : mm; }
      else if (back === 'rattan') { const rt = plain('#b99a6b', { roughness: 0.9 }); bx(g, wood, -hw, sh + bt * 0.38, -hd - 0.012, hw, sh + bt * 0.38 + 0.03, -hd + 0.006); bx(g, wood, -hw, h - 0.03, -hd - 0.012, hw, h, -hd + 0.006); for (let i = 0; i < 6; i++) bx(g, rt, -hw + (i + 0.5) * (2 * hw / 6) - 0.006, sh + bt * 0.38 + 0.03, -hd - 0.008, -hw + (i + 0.5) * (2 * hw / 6) + 0.006, h - 0.03, -hd + 0.002); }
      if (arms) for (const sx of [-1, 1]) { bx(g, wood, sx * (hw + 0.02) - 0.02, sh + 0.17, -hd, sx * (hw + 0.02) + 0.02, sh + 0.2, hd * 0.7); ikRod(g, frame, [sx * (hw + 0.02), sh, hd * 0.65], [sx * (hw + 0.02), sh + 0.17, hd * 0.65], 0.012, 8); }
    },
    ikOfficeChair: (g, w, d, h, c, def) => {
      const back = ikP(def, 'back', 'mesh'), fab = MATS.fabric(lum(c) > 0.8 ? '#8c8f94' : c), blk = plain('#1d1e20', { roughness: 0.45 }), met = plain('#303236', { roughness: 0.35, metalness: 0.8 });
      const sh = Math.min(0.5, h * 0.48), R = Math.min(w, d) / 2;
      cy(g, met, 0, sh - 0.16, 0, 0.022, 0.14, 0.022, 12); cy(g, blk, 0, sh - 0.045, 0, 0.05, 0.025, 0.07, 16);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ikRod(g, blk, [0, 0.06, 0], [Math.cos(a) * R * 0.95, 0.055, Math.sin(a) * R * 0.95], 0.016, 8); sph(g, blk, Math.cos(a) * R * 0.95, 0.03, Math.sin(a) * R * 0.95, 0.028); }
      cy(g, met, 0, 0.06, 0, 0.03, 0.04, 0.03, 12);
      rb(g, fab, -w * 0.4, sh - 0.075, -d * 0.4, w * 0.4, sh, d * 0.42, 0.035);
      const meshMat = back === 'mesh' ? plain('#2a2c30', { roughness: 0.95 }) : fab;
      const bh = back === 'high' ? h - sh - 0.02 : h - sh - 0.1, bz = -d * 0.4;
      rb(g, meshMat, -w * 0.38, sh + 0.08, bz - 0.04, w * 0.38, sh + 0.08 + bh, bz + 0.0, 0.03).rotation.x = -0.07;
      if (back === 'high') rb(g, fab, -w * 0.2, h - 0.2, bz - 0.06, w * 0.2, h - 0.02, bz - 0.02, 0.03);
      bx(g, blk, -0.02, sh - 0.01, bz + 0.02, 0.02, sh + 0.22, bz + 0.05);
      for (const sx of [-1, 1]) { bx(g, blk, sx * w * 0.4 - 0.015, sh + 0.04, -d * 0.1, sx * w * 0.4 + 0.015, sh + 0.2, -d * 0.1 + 0.03); bx(g, blk, sx * w * 0.4 - 0.02, sh + 0.2, -d * 0.2, sx * w * 0.4 + 0.02, sh + 0.225, d * 0.15); }
    },
    ikBed: (g, w, d, h, c, def) => {
      const head = ikP(def, 'head', 'panel'), base = ikP(def, 'base', 'legs'), kids = ikP(def, 'kids', 0), bunk = ikP(def, 'bunk', 0);
      const wood = MATS.wood(lum(c) < 0.25 ? '#6e4a32' : '#c9a27a'), fab = MATS.fabric(c), linen = MATS.fabric('#efece6'), duvet = MATS.fabric(ikMix(c, '#ffffff', 0.55));
      const frameM = head === 'upholstered' || head === 'wing' ? fab : head === 'metal' ? plain('#26272a', { roughness: 0.4, metalness: 0.8 }) : wood;
      const lh = base === 'platform' ? 0.05 : base === 'storage' ? 0.04 : base === 'metal' ? 0.28 : 0.2, mt = base === 'metal' ? 0.2 : 0.22, W = w, zb = -d / 2, zf = d / 2, yM = lh + (base === 'storage' ? 0.28 : base === 'platform' ? 0.14 : 0.13);
      const bedFrame = (y0) => {
        const fw = W - 0.04;
        rb(g, base === 'storage' || base === 'platform' ? frameM : base === 'metal' ? frameM : wood, -fw / 2, y0 - (base === 'storage' ? 0.28 : base === 'platform' ? 0.14 : 0.13), zb + 0.03, fw / 2, y0, zf - 0.03, 0.012);
        if (base === 'legs' || base === 'metal') for (const sx of [-1, 1]) for (const sz of [-1, 1]) ikLeg(g, base === 'metal' ? 'metal' : 'wood', sx * (fw / 2 - 0.04), sz * (zf - 0.08), y0 - 0.13, base === 'metal' ? 0.016 : 0.032);
        rb(g, linen, -fw / 2 + 0.02, y0, zb + 0.07, fw / 2 - 0.02, y0 + mt, zf - 0.04, 0.05);
        rb(g, duvet, -fw / 2 + 0.005, y0 + mt - 0.02, zb + d * 0.32, fw / 2 - 0.005, y0 + mt + 0.045, zf - 0.02, 0.035);
        const np = W > 1.3 ? 2 : 1, pw = np === 2 ? (fw - 0.2) / 2 - 0.02 : Math.min(0.5, fw - 0.2);
        for (let i = 0; i < np; i++) { const cx = np === 2 ? (i ? 1 : -1) * ((pw + 0.04) / 2) : 0; rb(g, linen, cx - pw / 2, y0 + mt - 0.01, zb + 0.1, cx + pw / 2, y0 + mt + 0.1, zb + 0.5, 0.04).rotation.x = -0.08; }
      };
      bedFrame(yM);
      const hb = head === 'none' ? 0 : Math.max(0.4, Math.min(h, head === 'wing' || head === 'upholstered' ? 1.15 : 0.95));
      if (head === 'panel' || head === 'upholstered') rb(g, frameM, -W / 2, 0.05, zb - 0.0, W / 2, hb, zb + (head === 'upholstered' ? 0.09 : 0.04), head === 'upholstered' ? 0.04 : 0.012);
      else if (head === 'slat') { for (let i = 0; i < 9; i++) bx(g, wood, -W / 2 + 0.03 + i * ((W - 0.1) / 8), 0.12, zb, -W / 2 + 0.07 + i * ((W - 0.1) / 8), hb, zb + 0.035); bx(g, wood, -W / 2, hb - 0.05, zb, W / 2, hb, zb + 0.045); }
      else if (head === 'metal') { for (const sx of [-1, 1]) cy(g, frameM, sx * (W / 2 - 0.02), 0.0, zb + 0.02, 0.016, hb, 0.016, 10); for (let i = 1; i < 8; i++) cy(g, frameM, -W / 2 + 0.02 + i * ((W - 0.04) / 8), yM - 0.1, zb + 0.02, 0.008, hb - yM + 0.1, 0.008, 6); bx(g, frameM, -W / 2 + 0.02, hb - 0.03, zb + 0.005, W / 2 - 0.02, hb, zb + 0.035); }
      else if (head === 'wing') { rb(g, frameM, -W / 2 - 0.12, 0.05, zb, W / 2 + 0.12, hb, zb + 0.1, 0.05); for (const sx of [-1, 1]) rb(g, frameM, sx * (W / 2 + 0.05) - 0.06, 0.05, zb, sx * (W / 2 + 0.05) + 0.06, hb * 0.72, zb + 0.5, 0.04); }
      if (bunk || kids === 2) { const y2 = 1.3; bedFrame(y2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wood, sx * (W / 2 - 0.03), 0, sz * (zf - 0.04), 0.025, y2 + 0.5, 0.025, 8); }
      else if (kids) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, wood, sx * (W / 2 - 0.02), 0, sz * (zf - 0.03), 0.02, 1.1, 0.02, 8); for (const sz of [-1, 1]) ikRod(g, wood, [-W / 2 + 0.02, 1.1, sz * (zf - 0.03)], [0, 1.28, sz * (zf - 0.03)], 0.018, 6), ikRod(g, wood, [W / 2 - 0.02, 1.1, sz * (zf - 0.03)], [0, 1.28, sz * (zf - 0.03)], 0.018, 6); }
    },
  });

  /* ---------- spintos, komodos, lentynos ---------- */
  const ikHandle = (g, kind, x, y, z, vertical) => {
    const m = plain('#b8a58c', { roughness: 0.3, metalness: 0.85 });
    if (kind === 'knob') { sph(g, m, x, y, z + 0.012, 0.011); return; }
    const L = 0.12; ikRod(g, m, vertical ? [x, y - L / 2, z + 0.02] : [x - L / 2, y, z + 0.02], vertical ? [x, y + L / 2, z + 0.02] : [x + L / 2, y, z + 0.02], 0.005, 6);
    ikRod(g, m, [x, y, z], [x, y, z + 0.02], 0.004, 6);
  };
  Object.assign(FURN, {
    ikCabinet: (g, w, d, h, c, def) => {
      const doors = ikP(def, 'doors', 0), drawers = ikP(def, 'drawers', 0), cols = ikP(def, 'cols', 1), doorK = ikP(def, 'door', 'flat'), legs = ikP(def, 'legs', 'legs'), open = ikP(def, 'open', 0), tall = ikP(def, 'tall', 0), vanity = def.ik && def.ik.type === 'vanity', basin = ikP(def, 'basin', 0), round = ikP(def, 'round', 0), low = ikP(def, 'low', 0), rail = ikP(def, 'rail', 0);
      const wood = MATS.wood(c), body = wood, dark = plain('#242527', { roughness: 0.5 });
      const lh = legs === 'legs' ? Math.min(0.16, h * 0.18) : legs === 'plinth' ? Math.min(0.08, h * 0.05) : 0, top = h, x0 = -w / 2, x1 = w / 2, zb = -d / 2, zf = d / 2, gap = 0.003, handleKind = tall || doors > 3 ? 'bar' : 'knob';
      if (round) { cy(g, wood, 0, lh, 0, Math.min(w, d) / 2, top - lh, Math.min(w, d) / 2, 40); for (const a of [0.8, 2.4, 4.0, 5.5]) ikLeg(g, 'wood', Math.cos(a) * w * 0.34, Math.sin(a) * w * 0.34, lh, 0.02); sph(g, plain('#b8a58c', { metalness: 0.8, roughness: 0.3 }), 0, top * 0.7, zf + 0.0, 0.015); return; }
      if (legs === 'legs') for (const sx of [-1, 1]) for (const sz of [-1, 1]) ikLeg(g, 'wood', sx * (w / 2 - 0.06), sz * (d / 2 - 0.06), lh, 0.026);
      if (legs === 'plinth') bx(g, dark, x0 + 0.02, 0, zb + 0.02, x1 - 0.02, lh, zf - 0.04);
      const yb = lh, bodyH = top - lh;
      if (open) { // atvira (lentynos)
        const sv = ikP(def, 'shelves', tall ? 5 : 2);
        bx(g, body, x0, yb, zb, x0 + 0.02, top, zf); bx(g, body, x1 - 0.02, yb, zb, x1, top, zf); bx(g, body, x0, yb, zb, x1, yb + 0.02, zf); bx(g, body, x0, top - 0.02, zb, x1, top, zf); bx(g, body, x0, yb, zb, x1, top, zb + 0.008);
        if (rail) { cy(g, plain('#aaa', { metalness: 0.9, roughness: 0.3 }), 0, top - 0.12, 0, 0.01, 0.0, 0.01, 8); const r = new T.Mesh(cylGeo(0.011, 0.011, w - 0.06, 8), plain('#9a9ca0', { metalness: 0.9, roughness: 0.3 })); r.rotation.z = Math.PI / 2; r.position.set(0, top - 0.1, 0); g.add(r); const R = rng(hashStr(def.id || 'rail')); for (let i = 0; i < 9; i++) bx(g, MATS.fabric(['#cfc9bd', '#8c8f94', '#3e4a5c', '#b0623f'][Math.floor(R() * 4)]), -w / 2 + 0.06 + i * ((w - 0.12) / 9), top - 0.95, -0.12, -w / 2 + 0.06 + i * ((w - 0.12) / 9) + 0.03, top - 0.1, 0.12); }
        for (let i = 1; i <= sv; i++) bx(g, body, x0, yb + (bodyH * i) / (sv + 1) - 0.01, zb, x1, yb + (bodyH * i) / (sv + 1) + 0.01, zf);
        return;
      }
      rb(g, body, x0, yb, zb, x1, top, zf - 0.02, 0.008); // korpusas
      if (vanity) { // stalviršis, praustuvas ir maišytuvas
        rb(g, plain('#ecebe7', { roughness: 0.15 }), x0 - 0.01, top - 0.03, zb - 0.01, x1 + 0.01, top + 0.01, zf + 0.012, 0.006);
        const nb = Math.max(1, basin || 1), bw = Math.min(0.5, (w - 0.1) / nb - 0.06);
        for (let i = 0; i < nb; i++) { const cx = nb === 1 ? 0 : (i ? 1 : -1) * w * 0.25; const o = cy(g, MATS.ceramic(), cx, top + 0.005, 0.0, bw / 2, 0.012, bw / 2 * 0.95, 32); o.scale.z = 0.8; cy(g, plain('#cfd2d4', { roughness: 0.1 }), cx, top + 0.017, 0, bw / 2 * 0.78, 0.001, bw / 2 * 0.78, 28).scale.z = 0.8; const ch = MATS.chrome(); cy(g, ch, cx, top + 0.01, zb + 0.06, 0.016, 0.16, 0.012, 12); ikRod(g, ch, [cx, top + 0.17, zb + 0.06], [cx, top + 0.15, zb + 0.14], 0.01, 8); }
      }
      const fy0 = yb + 0.006, fy1 = top - 0.006 - (vanity ? 0.03 : 0), fz = zf - 0.02;
      const doorsN = Math.max(0, doors), mixed = doorsN > 0 && drawers > 0 && cols >= 1;
      const drawerW = mixed ? w * 0.45 : drawers ? w : 0, doorW = w - drawerW;
      if (drawers) { // stalčių stulpeliai
        const cN = mixed ? 1 : Math.max(1, cols), cwid = drawerW / cN, rowsN = Math.max(1, drawers);
        for (let ci = 0; ci < cN; ci++) for (let ri = 0; ri < rowsN; ri++) {
          const fa = x0 + ci * cwid + gap, fb = x0 + (ci + 1) * cwid - gap, ya = fy0 + ((fy1 - fy0) * ri) / rowsN + gap, yb2 = fy0 + ((fy1 - fy0) * (ri + 1)) / rowsN - gap;
          rb(g, wood, fa, ya, fz, fb, yb2, fz + 0.02, 0.004); if (doorK === 'frame') { bx(g, ikBody(ikDark(c, 0.86), { roughness: 0.7 }), fa + 0.04, ya + 0.03, fz + 0.02, fb - 0.04, yb2 - 0.03, fz + 0.0215); }
          ikHandle(g, handleKind === 'bar' ? 'bar' : 'knob', (fa + fb) / 2, (ya + yb2) / 2 + (yb2 - ya) * 0.12, fz + 0.02, false);
        }
      }
      if (doorsN) {
        const xs = x0 + drawerW, dw = doorW / doorsN, sl = doorK === 'slide' || doorK === 'mirror';
        if (sl) { bx(g, dark, x0, top - 0.02, fz - 0.02, x1, top, fz + 0.03); bx(g, dark, x0, yb, fz - 0.02, x1, yb + 0.02, fz + 0.03); }
        for (let i = 0; i < doorsN; i++) {
          const fa = xs + i * dw + (sl ? -0.01 : gap), fb = xs + (i + 1) * dw - (sl ? -0.01 : gap), z0 = sl ? fz - 0.005 + (i % 2) * 0.022 : fz;
          const dm = doorK === 'mirror' ? cached('ikmirror', () => new T.MeshStandardMaterial({ color: '#dde5e9', metalness: 0.55, roughness: 0.06 })) : doorK === 'glass' ? MATS.glass() : wood, ya = fy0 + (sl ? 0.02 : 0), yb2 = fy1 - (sl ? 0.02 : 0);
          if (doorK === 'glass') { bx(g, wood, fa, ya, z0, fa + 0.03, yb2, z0 + 0.02); bx(g, wood, fb - 0.03, ya, z0, fb, yb2, z0 + 0.02); bx(g, wood, fa, ya, z0, fb, ya + 0.03, z0 + 0.02); bx(g, wood, fa, yb2 - 0.03, z0, fb, yb2, z0 + 0.02); bx(g, dm, fa + 0.03, ya + 0.03, z0 + 0.008, fb - 0.03, yb2 - 0.03, z0 + 0.012); }
          else if (doorK === 'slat') { rb(g, dark, fa, ya, z0, fb, yb2, z0 + 0.012, 0.003); const n = Math.max(4, Math.round((fb - fa) / 0.04)); for (let k = 0; k < n; k++) bx(g, wood, fa + k * ((fb - fa) / n) + 0.004, ya + 0.01, z0 + 0.012, fa + (k + 1) * ((fb - fa) / n) - 0.004, yb2 - 0.01, z0 + 0.03); }
          else if (doorK === 'frame') { rb(g, wood, fa, ya, z0, fb, yb2, z0 + 0.02, 0.004); bx(g, ikBody(ikDark(c, 0.88), { roughness: 0.7 }), fa + 0.05, ya + 0.05, z0 + 0.02, fb - 0.05, yb2 - 0.05, z0 + 0.0215); }
          else rb(g, dm, fa, ya, z0, fb, yb2, z0 + 0.02, 0.004);
          if (!sl) ikHandle(g, handleKind, i % 2 ? fa + 0.04 : fb - 0.04, tall ? (ya + yb2) / 2 : yb2 - 0.1, z0 + 0.02, tall);
          else bx(g, plain('#2a2b2e', { metalness: 0.7 }), (i % 2 ? fa + 0.03 : fb - 0.03) - 0.004, (ya + yb2) / 2 - 0.12, z0 + 0.02, (i % 2 ? fa + 0.03 : fb - 0.03) + 0.004, (ya + yb2) / 2 + 0.12, z0 + 0.026);
        }
      }
    },
    ikShelf: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'grid'), wood = MATS.wood(c), n = Math.max(1, ikP(def, 'shelves', 4)), cols = Math.max(1, ikP(def, 'cols', 1)), t = 0.022, R = rng(hashStr(def.id || 'shelf')), x0 = -w / 2, x1 = w / 2, zb = -d / 2, zf = d / 2;
      const books = (xa, xb, y, dep, hmax) => { let x = xa + 0.01; const pal = ['#8c8f94', '#3e4a5c', '#b0623f', '#d8cbb6', '#6f7d5c', '#2d2e30', '#e9e6df', '#c9a27a']; while (x < xb - 0.03) { const bw = 0.02 + R() * 0.025, bh = Math.min(hmax - 0.03, 0.18 + R() * 0.14); if (R() < 0.12) { x += 0.05 + R() * 0.1; continue; } bx(g, plain(pal[Math.floor(R() * pal.length)], { roughness: 0.8 }), x, y, zb + 0.03, x + bw, y + bh, zb + 0.03 + Math.min(dep - 0.06, 0.14 + R() * 0.08)); x += bw + 0.002; } };
      if (kind === 'float') { for (let i = 0; i < n; i++) bx(g, wood, x0, i * (h / n) - 0.0, zb, x1, i * (h / n) + 0.04, zf); return; }
      if (kind === 'bracket') { bx(g, wood, x0, 0.05, zb, x1, 0.075, zf); for (const sx of [-0.7, 0.7]) { const x = sx * w / 2 * 0.8; bx(g, ikBody('#202123'), x - 0.008, 0.0, zb, x + 0.008, 0.05, zb + 0.01); bx(g, ikBody('#202123'), x - 0.008, 0.045, zb, x + 0.008, 0.05, zf - 0.02); } return; }
      if (kind === 'hooks') { rb(g, wood, x0, 0, zb, x1, h, zb + 0.02, 0.006); const hk = Math.max(3, Math.round(w / 0.18)); for (let i = 0; i < hk; i++) { const x = x0 + (i + 0.5) * (w / hk); ikRod(g, ikBody('#202123', { metalness: 0.7 }), [x, h * 0.72, zb + 0.02], [x, h * 0.72, zb + 0.07], 0.007, 6); sph(g, ikBody('#202123'), x, h * 0.72, zb + 0.075, 0.013); } if (ikP(def, 'shelf', 0)) bx(g, wood, x0, h * 0.9, zb, x1, h * 0.9 + 0.025, zb + Math.max(0.12, d * 0.8)); return; }
      if (kind === 'ladder') {
        const lean = Math.min(0.28, d * 0.9);
        for (const sx of [-1, 1]) ikRod(g, wood, [sx * (w / 2 - 0.02), 0, zf - 0.02], [sx * (w / 2 - 0.02), h, zb + 0.02], 0.02, 8);
        for (let i = 0; i < n; i++) { const y = 0.2 + (h - 0.3) * (i / Math.max(1, n - 1)), k = 1 - y / h, dep = Math.max(0.06, (zf - zb) * k * 0.9 + 0.05); bx(g, wood, x0 + 0.01, y, zb + (1 - k) * (zf - zb) * 0 + 0.02 + (y / h) * 0, x1 - 0.01, y + 0.03, zb + 0.02 + Math.min(d, dep)); }
        return;
      }
      if (kind === 'metal') { const m = plain('#1d1e20', { roughness: 0.4, metalness: 0.8 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, m, sx * (w / 2 - 0.015) - 0.013, 0, sz * (d / 2 - 0.015) - 0.013, sx * (w / 2 - 0.015) + 0.013, h, sz * (d / 2 - 0.015) + 0.013); for (let i = 0; i <= n; i++) { const y = 0.05 + (h - 0.07) * (i / n); bx(g, wood, x0, y, zb, x1, y + 0.03, zf); if (i < n) books(x0, x1, y + 0.03, d, (h - 0.07) / n - 0.03); } for (const sz of [-1, 1]) bx(g, m, x0, 0.3, sz * (d / 2 - 0.015) - 0.004, x1, 0.32, sz * (d / 2 - 0.015) + 0.004); return; }
      // grid / book
      bx(g, wood, x0, 0, zb, x0 + t, h, zf); bx(g, wood, x1 - t, 0, zb, x1, h, zf); bx(g, wood, x0, 0.06, zb, x1, 0.06 + t, zf); bx(g, wood, x0, h - t, zb, x1, h, zf); bx(g, wood, x0, 0, zb, x1, h, zb + 0.008);
      bx(g, ikBody('#202123', { roughness: 0.6 }), x0 + t, 0, zb + 0.02, x1 - t, 0.06, zf - 0.04);
      for (let i = 1; i <= cols - 1; i++) bx(g, wood, x0 + (i * w) / cols - t / 2, 0.06, zb, x0 + (i * w) / cols + t / 2, h - t, zf);
      const hh = h - 0.06 - t;
      for (let i = 1; i < n; i++) bx(g, wood, x0 + t, 0.06 + t + (hh * i) / n - t / 2, zb, x1 - t, 0.06 + t + (hh * i) / n + t / 2, zf);
      const doorRows = ikP(def, 'doors', 0) ? 2 : 0;
      for (let i = 0; i < n && ikP(def, 'books', 1); i++) { const y = 0.06 + t + (hh * i) / n + (i ? t / 2 : 0); if (R() < 0.7 || kind === 'book') for (let ci = 0; ci < cols; ci++) if (R() < 0.75) books(x0 + t + (ci * (w - 2 * t)) / cols, x0 + t + ((ci + 1) * (w - 2 * t)) / cols, y, d, hh / n - 0.02); }
      if (doorRows) for (let ci = 0; ci < cols; ci++) { rb(g, wood, x0 + t + (ci * (w - 2 * t)) / cols + 0.003, 0.07, zf - 0.015, x0 + t + ((ci + 1) * (w - 2 * t)) / cols - 0.003, 0.06 + hh * 0.42, zf + 0.005, 0.004); sph(g, plain('#b8a58c', { metalness: 0.8, roughness: 0.3 }), x0 + t + ((ci + 0.5) * (w - 2 * t)) / cols, 0.06 + hh * 0.3, zf + 0.012, 0.011); }
    },
  });

  /* ================= DEKORACIJOS ================= */
  const IK_PAL = [['#d8cbb6', '#b0623f', '#3e4a5c', '#f2efe8', '#6f7d5c'], ['#2b2b2c', '#d9b26a', '#f2efe8', '#8c8f94', '#b0623f'], ['#cfd6d8', '#6e8c8a', '#f2efe8', '#3e4a5c', '#d8cbb6'], ['#e9d8c4', '#c58f6a', '#8a5a4a', '#f2efe8', '#6f7d5c'], ['#f2efe8', '#d9a6a0', '#8c8f94', '#2d2e30', '#d8cbb6'], ['#1f3a5f', '#d8b84a', '#f2efe8', '#6e8c8a', '#b0623f']];
  function ikArtTex(seed, motif, aspect) {
    return cached('ikart|' + seed + '|' + motif + '|' + aspect.toFixed(2), () => {
      const W = 256, Hh = Math.max(64, Math.round(256 / aspect)), cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
      const x = cv.getContext('2d'), R = rng(hashStr(seed + motif)), pal = IK_PAL[Math.floor(R() * IK_PAL.length)], pick = () => pal[Math.floor(R() * pal.length)];
      x.fillStyle = pal[3]; x.fillRect(0, 0, W, Hh);
      if (motif === 'blocks') { const cs = 3 + Math.floor(R() * 2); let xx = 0; for (let i = 0; i < cs; i++) { const ww = (W / cs) * (0.7 + R() * 0.6); let yy = 0; const rs = 2 + Math.floor(R() * 2); for (let j = 0; j < rs; j++) { const hh = (Hh / rs) * (0.7 + R() * 0.6); x.fillStyle = pick(); x.fillRect(xx, yy, ww, hh); yy += hh; } xx += ww; } }
      else if (motif === 'circles') { for (let i = 0; i < 5; i++) { x.fillStyle = pick(); x.globalAlpha = 0.55 + R() * 0.4; x.beginPath(); x.arc(W * (0.15 + R() * 0.7), Hh * (0.2 + R() * 0.6), Hh * (0.14 + R() * 0.28), 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1; }
      else if (motif === 'lines') { x.lineWidth = 3 + R() * 3; for (let i = 0; i < 11; i++) { x.strokeStyle = pick(); x.beginPath(); const y0 = (i + 0.5) * (Hh / 11); x.moveTo(0, y0); for (let k = 0; k <= 8; k++) x.lineTo((k / 8) * W, y0 + Math.sin(k * 0.9 + i) * Hh * 0.05); x.stroke(); } }
      else if (motif === 'land') { const sky = x.createLinearGradient(0, 0, 0, Hh * 0.6); sky.addColorStop(0, pal[3]); sky.addColorStop(1, pal[0]); x.fillStyle = sky; x.fillRect(0, 0, W, Hh); x.fillStyle = pick(); x.globalAlpha = 0.9; x.beginPath(); x.arc(W * (0.3 + R() * 0.4), Hh * 0.42, Hh * 0.13, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; for (let i = 0; i < 4; i++) { x.fillStyle = pal[(i + 1) % 5]; x.beginPath(); x.moveTo(0, Hh); x.lineTo(0, Hh * (0.55 + i * 0.1)); for (let k = 1; k <= 6; k++) x.lineTo((k / 6) * W, Hh * (0.5 + i * 0.1) + Math.sin(k * 1.7 + i * 2) * Hh * 0.06); x.lineTo(W, Hh); x.closePath(); x.fill(); } }
      else if (motif === 'arches') { const n = 4; for (let i = 0; i < n; i++) { x.fillStyle = pick(); const aw = W / (n + 1) * 0.9, ax = (i + 0.6) * (W / (n + 0.4)); x.beginPath(); x.moveTo(ax - aw / 2, Hh * 0.95); x.lineTo(ax - aw / 2, Hh * 0.45); x.arc(ax, Hh * 0.45, aw / 2, Math.PI, 0); x.lineTo(ax + aw / 2, Hh * 0.95); x.closePath(); x.fill(); } }
      else if (motif === 'sun') { const g1 = x.createLinearGradient(0, 0, 0, Hh); g1.addColorStop(0, pal[3]); g1.addColorStop(1, pal[0]); x.fillStyle = g1; x.fillRect(0, 0, W, Hh); x.fillStyle = pal[1]; x.beginPath(); x.arc(W * 0.5, Hh * 0.58, Hh * 0.26, 0, Math.PI * 2); x.fill(); x.fillStyle = pal[2]; x.fillRect(0, Hh * 0.58, W, Hh * 0.42); x.fillStyle = pal[3]; for (let i = 0; i < 4; i++) x.fillRect(W * 0.2, Hh * (0.64 + i * 0.08), W * 0.6, Hh * 0.018); }
      else if (motif === 'dots') { const n = 6, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { x.fillStyle = (i + j) % 3 === 0 ? pal[1] : (i + j) % 3 === 1 ? pal[0] : pal[4]; x.beginPath(); x.arc(W * (i + 0.5) / n, Hh * (j + 0.5) / m, Math.min(W / n, Hh / m) * (0.22 + 0.12 * R()), 0, Math.PI * 2); x.fill(); } }
      else if (motif === 'mountains') { const sky = x.createLinearGradient(0, 0, 0, Hh); sky.addColorStop(0, pal[3]); sky.addColorStop(1, pal[0]); x.fillStyle = sky; x.fillRect(0, 0, W, Hh); [[0.55, pal[4], 0.7], [0.7, pal[2], 0.9], [0.85, pal[1], 1.1]].forEach(([yb, col, a], k) => { x.fillStyle = col; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(0, Hh); let px = -W * 0.1; x.lineTo(px, Hh * yb + 20); while (px < W * 1.1) { const pw = W * (0.2 + R() * 0.25); x.lineTo(px + pw / 2, Hh * (yb - 0.18 * a * (0.6 + R() * 0.6))); x.lineTo(px + pw, Hh * yb + 10); px += pw; } x.lineTo(W, Hh); x.fill(); }); x.globalAlpha = 1; }
      else if (motif === 'bars') { const n = 9; for (let i = 0; i < n; i++) { x.fillStyle = [pal[0], pal[1], pal[2], pal[4]][i % 4]; const bh = Hh * (0.35 + 0.55 * R()); x.fillRect(W * (i + 0.12) / n, Hh - bh - Hh * 0.05, W * 0.76 / n, bh); } }
      else if (motif === 'orbs') { const g1 = x.createLinearGradient(0, 0, W, Hh); g1.addColorStop(0, pal[0]); g1.addColorStop(1, pal[3]); x.fillStyle = g1; x.fillRect(0, 0, W, Hh); for (let i = 0; i < 4; i++) { x.fillStyle = pick(); x.globalAlpha = 0.45; x.beginPath(); x.arc(W * (0.2 + 0.2 * i), Hh * (0.35 + 0.3 * R()), Hh * (0.25 + 0.15 * R()), 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1; }
      else if (motif === 'grid') { x.fillStyle = pal[3]; x.fillRect(0, 0, W, Hh); const xs = [0, W * 0.3, W * 0.62, W], ys = [0, Hh * 0.35, Hh * 0.72, Hh]; [[0, 0, pal[1]], [2, 1, pal[2]], [1, 2, pal[4]], [2, 2, pal[0]]].forEach(([i, j, col]) => { x.fillStyle = col; x.fillRect(xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j]); }); x.fillStyle = pal[3] === '#f2efe8' ? '#2d2e30' : '#2d2e30'; xs.slice(1, -1).forEach((v) => x.fillRect(v - 2, 0, 4, Hh)); ys.slice(1, -1).forEach((v) => x.fillRect(0, v - 2, W, 4)); }
      else if (motif === 'waves') { for (let r = 0; r < 7; r++) { x.fillStyle = [pal[0], pal[2], pal[4], pal[1]][r % 4]; x.beginPath(); x.moveTo(0, Hh); for (let k = 0; k <= 24; k++) x.lineTo(W * k / 24, Hh * (0.25 + r * 0.1) + Math.sin(k * 0.5 + r) * Hh * 0.05); x.lineTo(W, Hh); x.fill(); } }
      else if (motif === 'arcs') { x.fillStyle = pal[3]; x.fillRect(0, 0, W, Hh); for (let i = 5; i >= 1; i--) { x.fillStyle = [pal[0], pal[1], pal[4], pal[2], pal[0]][i - 1]; x.beginPath(); x.arc(W * 0.5, Hh * 1.0, Hh * 0.18 * i, Math.PI, 0); x.fill(); } }
      else { x.strokeStyle = pal[4]; x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.5, Hh); x.quadraticCurveTo(W * 0.45, Hh * 0.5, W * 0.5, Hh * 0.08); x.stroke(); for (let i = 0; i < 8; i++) { const yy = Hh * (0.9 - i * 0.1), sd = i % 2 ? 1 : -1; x.fillStyle = i % 3 ? pal[4] : pal[1]; x.beginPath(); x.ellipse(W * 0.5 + sd * W * 0.12, yy, W * 0.11, Hh * 0.04, sd * 0.5, 0, Math.PI * 2); x.fill(); } }
      const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.MeshStandardMaterial({ map: t, roughness: 0.8 }); return m;
    });
  }
  Object.assign(FURN, {
    ikArt: (g, w, d, h, c, def, it) => {
      const motif = ikP(def, 'motif', 'blocks'), fm = c && lum(c) > 0.9 ? plain('#f2f2ef', { roughness: 0.5 }) : /^#d9b26a$/i.test(c) ? plain('#d9b26a', { roughness: 0.3, metalness: 0.85 }) : plain(c, { roughness: 0.45, metalness: lum(c) > 0.55 && lum(c) < 0.8 ? 0.6 : 0.1 });
      const fw = Math.max(0.018, Math.min(0.05, Math.min(w, h) * 0.06)), dz = Math.max(0.02, Math.min(d, 0.04)), z0 = -d / 2, mat = Math.min(0.05, Math.min(w, h) * 0.08);
      bx(g, fm, -w / 2, 0, z0, w / 2, fw, z0 + dz); bx(g, fm, -w / 2, h - fw, z0, w / 2, h, z0 + dz); bx(g, fm, -w / 2, fw, z0, -w / 2 + fw, h - fw, z0 + dz); bx(g, fm, w / 2 - fw, fw, z0, w / 2, h - fw, z0 + dz);
      bx(g, plain('#f5f3ee', { roughness: 0.9 }), -w / 2 + fw, fw, z0 + 0.003, w / 2 - fw, h - fw, z0 + 0.006);
      const iw = w - 2 * fw - 2 * mat, ih = h - 2 * fw - 2 * mat, tm = ikArtTex((def && def.id) || 'art', motif, iw / ih);
      const o = new T.Mesh(new T.PlaneGeometry(iw, ih), tm); o.position.set(0, h / 2, z0 + 0.0075); g.add(o);
    },
    /* ---------- SANTECHNIKA: praustuvai ir unitazai ---------- */
    ikBasin: (g, w, d, h, c, def) => {
      const st = ikP(def, 'style', 'pedestal'), cer = plain(c || '#f4f3ef', { roughness: 0.12 }), ch = MATS.chrome(), z0 = -d / 2;
      const tap = (x, y, z) => { cy(g, ch, x, y, z, 0.014, 0.12); ikTube(g, ch, [[x, y + 0.11, z], [x, y + 0.17, z + 0.02], [x, y + 0.17, z + 0.1], [x, y + 0.12, z + 0.14]], 0.011, 16); };
      if (st === 'pedestal') {
        const bw = w / 2, top = h;
        ikLathe(g, cer, [[0.001, 0.0], [0.06, 0.0], [0.065, 0.03], [0.045, 0.1], [0.04, top - 0.25], [0.06, top - 0.12], [0.1, top - 0.06]], 0, 0, z0 + 0.12, 28);
        const bowl = bx(g, cer, -bw, top - 0.14, z0, bw, top - 0.015, z0 + d * 0.98); bowl.scale.set(1, 1, 1);
        bx(g, plain('#dcdbd6', { roughness: 0.25 }), -bw + 0.04, top - 0.016, z0 + 0.1, bw - 0.04, top - 0.012, z0 + d * 0.92);
        bx(g, cer, -bw, top - 0.015, z0, bw, top + 0.045, z0 + 0.05);
        cy(g, ch, 0, top - 0.012, z0 + 0.12, 0.022, 0.004);
        tap(0, top + 0.045, z0 + 0.05);
      } else if (st === 'hung') {
        const bw = w / 2, y = h - 0.18;
        bx(g, cer, -bw, y, z0, bw, y + 0.16, z0 + d);
        bx(g, plain('#dcdbd6', { roughness: 0.25 }), -bw + 0.035, y + 0.158, z0 + 0.06, bw - 0.035, y + 0.162, z0 + d - 0.04);
        cy(g, cer, 0, y - 0.12, z0 + 0.07, 0.035, 0.12, 0.045, 14);
        ikTube(g, ch, [[0, y - 0.1, z0 + 0.07], [0, y - 0.18, z0 + 0.1], [0, y - 0.3, z0 + 0.08]], 0.014, 12);
        tap(0, y + 0.16, z0 + 0.04);
      } else if (st === 'vessel') {
        const top = h - 0.12, wood = MATS.wood('#a98763');
        bx(g, wood, -w / 2, top - 0.04, z0, w / 2, top, z0 + d);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, plain('#1d1d1f', { roughness: 0.5 }), a * (w / 2 - 0.04) - 0.012, 0, z0 + (b < 0 ? 0.03 : d - 0.05), a * (w / 2 - 0.04) + 0.012, top - 0.04, z0 + (b < 0 ? 0.05 : d - 0.03)));
        ikLathe(g, cer, [[0.001, 0.0], [0.07, 0.0], [0.15, 0.04], [0.19, 0.1], [0.2, 0.14], [0.185, 0.145], [0.18, 0.11], [0.12, 0.05], [0.001, 0.03]], 0, top, z0 + d * 0.55, 32);
        tap(0, top, z0 + 0.06);
      } else { // 'counter' – siauras sieninis praustuvas su rankšluosčių strype
        const bw = w / 2, y = h - 0.2;
        bx(g, cer, -bw, y, z0, bw, y + 0.2, z0 + d);
        bx(g, plain('#dcdbd6', { roughness: 0.25 }), -bw + 0.04, y + 0.198, z0 + 0.1, bw - 0.04, y + 0.202, z0 + d - 0.04);
        ikRod(g, ch, [-bw + 0.02, y + 0.12, z0 + d + 0.04], [bw - 0.02, y + 0.12, z0 + d + 0.04], 0.008, 8);
        tap(0, y + 0.2, z0 + 0.05);
      }
    },
    ikToilet: (g, w, d, h, c, def) => {
      const st = ikP(def, 'style', 'floor'), cer = plain(c || '#f4f3ef', { roughness: 0.12 }), z0 = -d / 2, btn = plain('#c9ccce', { roughness: 0.2, metalness: 0.6 });
      const bowl = (y0, zc, len) => {
        const b = cy(g, cer, 0, y0 + 0.02, zc, 0.13, 0.36, 0.19, 28); b.scale.z = len / 0.38;
        const rim = cy(g, plain('#ededea', { roughness: 0.2 }), 0, y0 + 0.4 - 0.02, zc, 0.195, 0.03, 0.195, 28); rim.scale.z = len / 0.39;
        cy(g, plain('#e2e1dc', { roughness: 0.25 }), 0, y0 + 0.4 + 0.005, zc, 0.15, 0.004, 0.15, 24).scale.z = len / 0.31;
      };
      if (st === 'floor') { // pastatomas su bakeliu
        bowl(0, z0 + 0.35, 0.52);
        cy(g, cer, 0, 0, z0 + 0.38, 0.1, 0.05, 0.13, 18).scale.z = 1.4;
        bx(g, cer, -0.19, 0.4, z0 + 0.02, 0.19, 0.82, z0 + 0.2);
        bx(g, btn, -0.045, 0.82, z0 + 0.09, 0.045, 0.835, z0 + 0.13);
      } else if (st === 'wall') { // kabinamas su dengtu bakeliu
        bowl(0.18, z0 + 0.35, 0.52);
        bx(g, plain('#eceae5', { roughness: 0.7 }), -0.2, 0, z0, 0.2, 1.0, z0 + 0.14);
        bx(g, plain('#222', { roughness: 0.3 }), -0.1, 0.9, z0 + 0.14, 0.1, 0.98, z0 + 0.145);
      } else { // „back-to-wall“ – pastatomas, bakelis paslėptas
        bowl(0, z0 + 0.35, 0.54);
        bx(g, cer, -0.2, 0, z0 + 0.0, 0.2, 0.4, z0 + 0.5);
        bx(g, cer, -0.2, 0.4, z0, 0.2, 0.86, z0 + 0.16);
        bx(g, btn, -0.045, 0.86, z0 + 0.06, 0.045, 0.875, z0 + 0.12);
      }
    },
    ikMirror: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'rect'), fm = plain(c, { roughness: 0.4, metalness: lum(c) > 0.5 && lum(c) < 0.8 ? 0.7 : 0.15 }), mir = cached('ikmirror', () => new T.MeshStandardMaterial({ color: '#dde5e9', metalness: 0.55, roughness: 0.06 })), fw = 0.022, z0 = -d / 2, dz = Math.max(0.02, d);
      if (shape === 'round' || shape === 'oval') {
        const R = Math.min(w, h) / 2, sx = shape === 'oval' ? w / h : 1, hh = shape === 'oval' ? h / 2 : R;
        const m = new T.Mesh(cylGeo(hh, hh, 0.006, 48), mir); m.rotation.x = Math.PI / 2; m.position.set(0, h / 2, z0 + dz - 0.004); m.scale.x = shape === 'oval' ? w / h : 1; g.add(m);
        const r = new T.Mesh(new T.TorusGeometry(hh, fw / 2, 10, 56), fm); r.position.set(0, h / 2, z0 + dz - 0.01); r.scale.x = shape === 'oval' ? w / h : 1; g.add(r);
        bx(g, plain('#222', { roughness: 0.8 }), -0.001, 0, z0, 0.001, 0.001, z0 + 0.001);
        return;
      }
      const sh = new T.Shape(); const arch = shape === 'arch' || shape === 'floor';
      sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); if (arch) { sh.lineTo(w / 2, h - w / 2); sh.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); } else { sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); } sh.lineTo(-w / 2, 0);
      const hole = new T.Path(); const iw = w / 2 - fw; hole.moveTo(-iw, fw); hole.lineTo(-iw, arch ? h - w / 2 : h - fw); if (arch) hole.absarc(0, h - w / 2, iw, Math.PI, 0, true); else { hole.lineTo(iw, h - fw); } hole.lineTo(iw, fw); hole.lineTo(-iw, fw); sh.holes.push(hole);
      const fr = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false }), fm); fr.position.z = z0 + dz - 0.022; g.add(fr);
      const ms = new T.Shape(); ms.moveTo(-iw, fw); ms.lineTo(iw, fw); if (arch) { ms.lineTo(iw, h - w / 2); ms.absarc(0, h - w / 2, iw, 0, Math.PI, false); } else { ms.lineTo(iw, h - fw); ms.lineTo(-iw, h - fw); } ms.lineTo(-iw, fw);
      const mm = new T.Mesh(new T.ShapeGeometry(ms), mir); mm.position.z = z0 + dz - 0.012; g.add(mm);
      if (shape === 'floor') { bx(g, fm, -w / 2 + 0.03, 0, z0 + dz - 0.03, -w / 2 + 0.05, 0.02, z0 + dz + 0.3); bx(g, fm, w / 2 - 0.05, 0, z0 + dz - 0.03, w / 2 - 0.03, 0.02, z0 + dz + 0.3); }
    },
    ikRug: (g, w, d, h, c, def) => {
      const pat = ikP(def, 'pattern', 'plain'), round = ikP(def, 'round', 0), th = pat === 'shag' ? 0.03 : 0.014, fab = MATS.fabric(c), dk = MATS.fabric(ikDark(c, 0.78)), lt = MATS.fabric(ikMix(c, '#ffffff', 0.45));
      if (round) { const R = Math.min(w, d) / 2; cy(g, fab, 0, 0, 0, R, th, R, 56); if (pat === 'border') { ikTorus(g, dk, 0, th, 0, R * 0.9, 0.012, Math.PI / 2); } else if (pat === 'stripe') for (let i = 1; i <= 4; i++) ikTorus(g, i % 2 ? dk : lt, 0, th, 0, R * (0.2 + i * 0.17), 0.01, Math.PI / 2); return; }
      rb(g, fab, -w / 2, 0, -d / 2, w / 2, th, d / 2, 0.004);
      if (pat === 'border') { const e = 0.07; bx(g, dk, -w / 2 + e, th, -d / 2 + e, w / 2 - e, th + 0.003, -d / 2 + e + 0.025); bx(g, dk, -w / 2 + e, th, d / 2 - e - 0.025, w / 2 - e, th + 0.003, d / 2 - e); bx(g, dk, -w / 2 + e, th, -d / 2 + e, -w / 2 + e + 0.025, th + 0.003, d / 2 - e); bx(g, dk, w / 2 - e - 0.025, th, -d / 2 + e, w / 2 - e, th + 0.003, d / 2 - e); }
      else if (pat === 'stripe') { const n = Math.max(5, Math.round(d / 0.22)); for (let i = 0; i < n; i += 2) bx(g, dk, -w / 2, th, -d / 2 + (i * d) / n, w / 2, th + 0.002, -d / 2 + ((i + 1) * d) / n); }
      else if (pat === 'shag') { const R = rng(hashStr(def.id || 'rug')); for (let i = 0; i < 90; i++) bx(g, lt, -w / 2 + R() * w * 0.96, th, -d / 2 + R() * d * 0.96, -w / 2 + R() * w * 0.96 + 0.05, th + 0.004, -d / 2 + R() * d * 0.96 + 0.05); }
    },
    ikCurtain: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'linen'), z0 = -d / 2, rod = ikBody('#2b2b2c', { metalness: 0.6 });
      const fm = kind === 'sheer' ? new T.MeshStandardMaterial({ color: c, roughness: 0.95, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }) : kind === 'blackout' ? new T.MeshStandardMaterial({ color: ikDark(c, 0.7), roughness: 0.98, side: T.DoubleSide }) : new T.MeshStandardMaterial({ color: c, roughness: 0.95, side: T.DoubleSide });
      const cm = cached('ikcurt|' + kind + '|' + c, () => fm);
      if (kind === 'roller') { cy(g, rod, 0, h - 0.04, z0 + 0.03, 0.022, 0.0, 0.022, 14); const r = new T.Mesh(cylGeo(0.022, 0.022, w, 16), plain('#e9e6df')); r.rotation.z = Math.PI / 2; r.position.set(0, h - 0.03, z0 + 0.03); g.add(r); bx(g, cm, -w / 2, h * 0.28, z0 + 0.04, w / 2, h - 0.04, z0 + 0.044); bx(g, plain('#e9e6df'), -w / 2, h * 0.28 - 0.015, z0 + 0.035, w / 2, h * 0.28 + 0.005, z0 + 0.05); return; }
      if (kind === 'venetian') { const n = Math.round(h / 0.03); for (let i = 0; i < n * 0.8; i++) { const o = bx(g, cm, -w / 2 + 0.01, h - 0.06 - i * 0.03, z0 + 0.02, w / 2 - 0.01, h - 0.06 - i * 0.03 + 0.024, z0 + 0.05); o.rotation.x = 0.35; } bx(g, rod, -w / 2, h - 0.05, z0 + 0.015, w / 2, h, z0 + 0.06); return; }
      if (kind === 'pleat') { const n = Math.round(h * 0.75 / 0.03); for (let i = 0; i < n; i++) { const y = h - 0.06 - i * 0.03; const o1 = bx(g, cm, -w / 2, y - 0.03, z0 + 0.03, w / 2, y, z0 + 0.033); o1.rotation.x = i % 2 ? 0.55 : -0.55; } bx(g, rod, -w / 2, h - 0.05, z0 + 0.015, w / 2, h, z0 + 0.06); return; }
      const rl = new T.Mesh(cylGeo(0.011, 0.011, w + 0.12, 10), rod); rl.rotation.z = Math.PI / 2; rl.position.set(0, h - 0.04, z0 + 0.05); g.add(rl); sph(g, rod, -w / 2 - 0.07, h - 0.04, z0 + 0.05, 0.022); sph(g, rod, w / 2 + 0.07, h - 0.04, z0 + 0.05, 0.022);
      const pw = w * 0.34, n = Math.max(8, Math.round(pw / 0.045));
      for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const t = i / n, x = sd * (w / 2 - t * pw) , amp = 0.03 + 0.012 * Math.sin(i * 1.3), zz = z0 + 0.05 + Math.sin(i * Math.PI * 0.9) * amp; const o = bx(g, cm, x - pw / n * 0.85, 0.02, zz - 0.006, x + pw / n * 0.85, h - 0.05, zz + 0.006); o.position.y += 0.0; }
      if (kind !== 'sheer') for (const sd of [-1, 1]) bx(g, plain(ikDark(c, 0.55), { roughness: 0.9 }), sd * (w / 2 - pw * 0.5) - 0.02, h * 0.42, z0 + 0.0, sd * (w / 2 - pw * 0.5) + 0.02, h * 0.42 + 0.035, z0 + 0.11);
    },
    ikPlant: (g, w, d, h, c, def) => {
      const kind = ikP(def, 'kind', 'ficus'), R = rng(hashStr((def.id || 'plant') + kind)), pr = Math.max(0.08, Math.min(w, d) * (kind === 'cactus' ? 0.32 : 0.3)), ph = Math.min(0.42, h * 0.3), cer = plain(c, { roughness: 0.25 });
      ikLathe(g, cer, [[pr * 0.7, 0], [pr, ph * 0.2], [pr * 1.08, ph * 0.7], [pr * 1.04, ph]], 0, 0, 0, 36); cy(g, MATS.soil(), 0, ph - 0.025, 0, pr * 1.0, 0.02, pr * 1.0, 28);
      const lf = (col) => MATS.leaf(col);
      const leaf = (x, y, z, sx, sy, sz, col, rx, ry, rz) => { const o = sph(g, lf(col), x, y, z, 1, sx, sy, sz, 1); o.rotation.set(rx || 0, ry || 0, rz || 0); return o; };
      const g1 = ['#3e6b2c', '#4f7f35', '#5a8c3a', '#2f5a28'];
      if (kind === 'ficus' || kind === 'olive') {
        const olive = kind === 'olive', tc = olive ? '#6b5a47' : '#5a4330';
        ikTube(g, plain(tc, { roughness: 1 }), [[0, ph - 0.01, 0], [olive ? 0.03 : 0.0, ph + (h - ph) * 0.35, olive ? -0.02 : 0.0], [olive ? -0.03 : 0.02, ph + (h - ph) * 0.65, olive ? 0.03 : 0.0]], olive ? 0.02 : 0.015, 12);
        const n = olive ? 44 : 34, cr = Math.min(w, d) * (olive ? 0.5 : 0.46);
        for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, t = R(), rad = cr * Math.sqrt(R()) * (0.4 + 0.6 * Math.sin(t * Math.PI)), y = ph + (h - ph) * (0.42 + 0.56 * t); const col = olive ? ['#7d8f6b', '#8da079', '#6f8160'][Math.floor(R() * 3)] : g1[Math.floor(R() * 4)]; leaf(Math.cos(a) * rad, y, Math.sin(a) * rad, olive ? 0.07 : 0.11, olive ? 0.02 : 0.045, olive ? 0.03 : 0.07, col, R() * 1.2, R() * 6, R() * 1.2); }
      } else if (kind === 'monstera') {
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + R(), len = (h - ph) * (0.5 + R() * 0.5), tip = [Math.cos(a) * Math.min(w, d) * 0.42 * (0.4 + R() * 0.6), ph + len, Math.sin(a) * Math.min(w, d) * 0.42 * (0.4 + R() * 0.6)]; ikRod(g, plain('#4a6a38', { roughness: 0.9 }), [0, ph, 0], tip, 0.006, 6); const o = sph(g, lf(g1[i % 4]), tip[0], tip[1], tip[2], 1, 0.15, 0.008, 0.12, 1); o.rotation.set(0.5 * (R() - 0.5), a, 0.5 * (R() - 0.5)); }
      } else if (kind === 'snake') {
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + R(), r0 = pr * 0.35 * R(), hh = (h - ph) * (0.5 + R() * 0.5); const o = bx(g, lf(i % 2 ? '#3d6b3a' : '#4d7a3c'), -0.03, 0, -0.006, 0.03, hh, 0.006); o.position.set(Math.cos(a) * r0, ph + hh / 2, Math.sin(a) * r0); o.rotation.set(Math.sin(a) * 0.12, a * 2, -Math.cos(a) * 0.12); }
      } else if (kind === 'palm') {
        ikTube(g, plain('#6b5640', { roughness: 1 }), [[0, ph, 0], [0.02, ph + (h - ph) * 0.5, 0.01], [0.0, h * 0.86, 0]], 0.02, 10);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2, L = Math.min(w, d) * 0.55; ikTube(g, lf('#4f7f35'), [[0, h * 0.86, 0], [Math.cos(a) * L * 0.5, h * 0.93, Math.sin(a) * L * 0.5], [Math.cos(a) * L, h * 0.82, Math.sin(a) * L]], 0.012, 12); const o = sph(g, lf(g1[i % 4]), Math.cos(a) * L * 0.62, h * 0.9, Math.sin(a) * L * 0.62, 1, 0.16, 0.012, 0.045, 1); o.rotation.y = -a; }
      } else { // kaktusas
        const hh = h - ph; const body = new T.Mesh(cylGeo(pr * 0.5, pr * 0.55, hh, 18), lf('#4a7a4a')); body.position.set(0, ph + hh / 2, 0); g.add(body); sph(g, lf('#4a7a4a'), 0, h, 0, pr * 0.5, 1, 0.6, 1, 1);
        for (const sd of [-1, 1]) { ikTube(g, lf('#4a7a4a'), [[sd * pr * 0.5, ph + hh * 0.35, 0], [sd * pr * 1.1, ph + hh * 0.38, 0], [sd * pr * 1.15, ph + hh * 0.7, 0]], pr * 0.22, 12); sph(g, lf('#4a7a4a'), sd * pr * 1.15, ph + hh * 0.7, 0, pr * 0.22); }
      }
    },
    ikCushion: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'square'), fab = MATS.fabric(c);
      if (shape === 'round') { cy(g, fab, 0, 0, 0, Math.min(w, d) / 2, Math.max(h, 0.1), Math.min(w, d) / 2 * 0.96, 32).rotation.x = 0; return; }
      const o = rb(g, fab, -w / 2, 0, -d * 0.2, w / 2, Math.max(h, 0.1), d * 0.2, Math.min(0.05, h * 0.45)); o.rotation.x = -0.2; o.position.y += 0.12;
      bx(g, MATS.fabric(ikDark(c, 0.8)), -w / 2 + 0.01, 0.1 + 0.12 * 0.5, -0.004, w / 2 - 0.01, 0.1 + 0.12 * 0.5 + 0.003, 0.004);
    },
    ikVase: (g, w, d, h, c, def) => {
      const shape = ikP(def, 'shape', 'bottle'), R = Math.min(w, d) / 2, cer = plain(c, { roughness: 0.18 });
      const prof = shape === 'bulb' ? [[R * 0.45, 0], [R * 0.9, h * 0.25], [R, h * 0.45], [R * 0.7, h * 0.7], [R * 0.3, h * 0.82], [R * 0.34, h]] : shape === 'cyl' ? [[R * 0.7, 0], [R * 0.78, h * 0.5], [R * 0.74, h]] : [[R * 0.6, 0], [R * 0.95, h * 0.25], [R * 0.7, h * 0.5], [R * 0.2, h * 0.75], [R * 0.2, h * 0.95], [R * 0.28, h]];
      ikLathe(g, cer, prof, 0, 0, 0, 32);
      const Rr = rng(hashStr(def.id || 'vase')); for (let i = 0; i < 5; i++) { const tip = [(Rr() - 0.5) * R * 1.6, h + 0.25 + Rr() * 0.25, (Rr() - 0.5) * R * 1.2]; ikRod(g, plain('#8a7a5a', { roughness: 1 }), [0, h - 0.02, 0], tip, 0.0035, 5); sph(g, MATS.leaf('#b8a584'), tip[0], tip[1], tip[2], 0.02, 1, 1.6, 1, 0); }
    },
  });

  /* ================= Kelių spindulių sekimo pagalbininkai (C1) =================
     Kraštus išlaikantis triukšmo šalinimas (à-trous / SVGF be laiko istorijos):
     albedo, normalių ir gylio buferiai nupiešiami vieną kartą tuo pačiu kampu, spalva padalijama iš albedo,
     filtruojama 5 kartus didėjančiu žingsniu (1…16 px) su normalės, gylio ir šviesumo/dispersijos svoriais,
     tada vėl padauginama iš albedo. */
  const PTD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // albedo – vienas mėginys pikselio centre (su mip lygiais, kaip PT tekstūros);
  // normalės ir gylis sukaupti iš 8 subpikselinių poslinkių: tN.rgb – supakuotų normalių suma, .a – skaičius;
  // tZ.r – gylio suma, .g – skaičius, .b – (1/gylis)² suma, .a – 1/gylis suma. Iš jų atpažįstami kraštai (pikselyje kelios
  // plokštumos), kur PT vaizdas jau sumaišytas su kraštų glotninimu – ten filtruoto rezultato nenaudojame. 1/gylis plokštumoje
  // kinta tiesiškai, todėl įstrižai matoma siena (didelis gylio gradientas) kraštu nelaikoma.
  const PTD_COMMON = `
    uniform sampler2D tAlb; uniform sampler2D tN; uniform sampler2D tZ; uniform vec2 px; uniform float invJ;
    varying vec2 vUv;
    float lumi(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    vec4 albAt(vec2 q){ return texture2D(tAlb, q); }
    float iz(vec2 q){ vec4 z = texture2D(tZ, q); return z.a / max(z.y, 1e-3); }
    float edgeAt(vec2 q){
      vec4 n = texture2D(tN, q); vec4 z = texture2D(tZ, q);
      float cov = z.y * invJ;
      float nl = length(n.rgb / max(n.a, 1e-3) * 2.0 - 1.0);
      float wc = z.a / max(z.y, 1e-3), ws = sqrt(max(0.0, z.b / max(z.y, 1e-3) - wc * wc));
      // tikėtinas 1/z išsibarstymas pikselyje plokštumoje: vienpusis gradientas × σ(tolygaus poslinkio) = 0,29
      float gx = min(abs(iz(q + vec2(px.x, 0.0)) - wc), abs(wc - iz(q - vec2(px.x, 0.0))));
      float gy = min(abs(iz(q + vec2(0.0, px.y)) - wc), abs(wc - iz(q - vec2(0.0, px.y))));
      float e = (ws - 1.5 * 0.29 * length(vec2(gx, gy))) / max(wc, 1e-6);
      return clamp(max(max((1.0 - cov) * 4.0, (0.995 - nl) * 40.0), (e - 0.004) * 150.0), 0.0, 1.0);
    }
    vec4 geoAt(vec2 q){ vec4 n = texture2D(tN, q); vec2 z = texture2D(tZ, q).rg; return vec4(normalize(n.rgb / max(n.a, 1e-3) * 2.0 - 1.0), z.x / max(z.y, 1e-3)); }
  `;
  // 0: demoduliacija + erdvinė dispersija + pavienių šviesių taškų (fireflies) apkarpymas
  const PTD_DEMOD = PTD_COMMON + `
    uniform sampler2D tColor;
    void main(){
      vec4 a = albAt(vUv);
      vec3 c = texture2D(tColor, vUv).rgb;
      if (a.a < 0.5) { gl_FragColor = vec4(c, 0.0); return; }
      vec4 g = geoAt(vUv);
      vec3 irr = c / max(a.rgb, vec3(0.03));
      float lc = lumi(irr);
      float s1 = 0.0, s2 = 0.0, sw = 0.0, n1 = 0.0, n2 = 0.0, nw = 0.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        vec2 q = vUv + vec2(float(x), float(y)) * px;
        vec4 aq = albAt(q);
        if (aq.a < 0.5) continue;
        vec4 gq = geoAt(q);
        float w = pow(max(0.0, dot(g.xyz, gq.xyz)), 16.0) * exp(-abs(g.w - gq.w) / (0.02 * g.w + 1e-3));
        float l = lumi(texture2D(tColor, q).rgb / max(aq.rgb, vec3(0.03)));
        s1 += w * l; s2 += w * l * l; sw += w;
        if ((x != 0 || y != 0) && abs(x) <= 1 && abs(y) <= 1) { n1 += w * l; n2 += w * l * l; nw += w; }
      }
      float m = s1 / max(sw, 1e-4);
      float v = max(0.0, s2 / max(sw, 1e-4) - m * m);
      // pavienis šviesus taškas: apkarpome iki kaimynų vidurkio + 2,5σ
      if (nw > 0.5) {
        float nm = n1 / nw, ns = sqrt(max(0.0, n2 / nw - nm * nm));
        float lim = nm + 2.5 * ns + 0.02;
        if (lc > lim) { irr *= lim / lc; }
      }
      gl_FragColor = vec4(irr, v);
    }`;
  // 1…5: à-trous žingsnis
  const PTD_ATROUS = PTD_COMMON + `
    uniform sampler2D tIn; uniform float stepW; uniform float sigL;
    void main(){
      vec4 a = albAt(vUv);
      vec4 cp = texture2D(tIn, vUv);
      if (a.a < 0.5) { gl_FragColor = cp; return; }
      vec4 g = geoAt(vUv);
      float lp = lumi(cp.rgb);
      // dispersija – šiek tiek suvidurkinta (kaip SVGF)
      float vs = 0.0, vw = 0.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        float k = (x == 0 ? 0.5 : 0.25) * (y == 0 ? 0.5 : 0.25);
        vs += k * texture2D(tIn, vUv + vec2(float(x), float(y)) * px).a; vw += k;
      }
      float sd = sqrt(max(0.0, vs / vw));
      // 1/gylis plokštumoje kinta tiesiškai: numatome jį kaimyne pagal gradientą (vienpusis – kraštuose nesusimaišo),
      // todėl įstrižai matoma siena filtruojama vienodai visomis kryptimis (be vertikalių ruožų)
      float wp = iz(vUv);
      float gl = wp - iz(vUv - vec2(px.x, 0.0)), gr = iz(vUv + vec2(px.x, 0.0)) - wp;
      float gd = wp - iz(vUv - vec2(0.0, px.y)), gu = iz(vUv + vec2(0.0, px.y)) - wp;
      vec2 gw = vec2(abs(gl) < abs(gr) ? gl : gr, abs(gd) < abs(gu) ? gd : gu);
      vec3 sc = vec3(0.0); float sw = 0.0, sv = 0.0;
      float h[5]; h[0] = 1.0/16.0; h[1] = 1.0/4.0; h[2] = 3.0/8.0; h[3] = 1.0/4.0; h[4] = 1.0/16.0;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
        vec2 o = vec2(float(x), float(y)) * stepW;
        vec2 q = vUv + o * px;
        if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
        vec4 aq = albAt(q);
        if (aq.a < 0.5) continue;
        vec4 cq = texture2D(tIn, q);
        vec4 gq = geoAt(q);
        float wn = pow(max(0.0, dot(g.xyz, gq.xyz)), 64.0);
        float wz = exp(-abs(iz(q) - (wp + dot(gw, o))) / (0.006 * wp + 1e-6));
        float wl = exp(-abs(lp - lumi(cq.rgb)) / (sigL * sd + 1e-3));
        float w = h[x + 2] * h[y + 2] * wn * wz * wl;
        sc += cq.rgb * w; sw += w; sv += w * w * cq.a;
      }
      sw = max(sw, 1e-5);
      gl_FragColor = vec4(sc / sw, sv / (sw * sw));
    }`;
  // pabaiga: vėl padauginame iš albedo
  const PTD_REMOD = PTD_COMMON + `
    uniform sampler2D tIn; uniform sampler2D tColor; uniform float edgeMix; uniform float edgeBlur;
    void main(){
      vec4 a = albAt(vUv);
      vec3 f = texture2D(tIn, vUv).rgb;
      vec3 raw = texture2D(tColor, vUv).rgb;
      float e = a.a < 0.5 ? 0.0 : edgeAt(vUv) * edgeMix;
      if (e > 0.0 && edgeBlur > 0.0) {
        // kraštuose – ne nefiltruota spalva, o švelnus 3×3 vidurkis (≈ kraštų glotninimas, triukšmas ~2,5 karto mažesnis);
        // kai mėginių daug, kraštai jau švarūs – tada vidurkis tik suliestų smulkmenas (edgeBlur → 0)
        vec3 b = vec3(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) b += texture2D(tColor, vUv + vec2(float(x), float(y)) * px).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
        raw = mix(raw, b / 16.0, edgeBlur);
      }
      gl_FragColor = vec4(a.a < 0.5 ? texture2D(tColor, vUv).rgb : mix(f * max(a.rgb, vec3(0.03)), raw, e), 1.0);
    }`;
  const PTD_Z_VS = `
    varying float vD;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const PTD_Z_FS = `varying float vD; void main(){ float w = 1.0 / max(vD, 1e-4); gl_FragColor = vec4(vD, 1.0, w * w, w); }`;

  function ptHalton(i, b) { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; }
  /** Sukuria triukšmo šalintuvą PT vaizdui. view – N.View3D, cam – PT kamera; paslėpti stiklą (pro jį matosi kas už jo). */
  function ptMakeDenoiser(view, r, cam, W, H) {
    const T3 = T;
    const opt = { type: T3.HalfFloatType, depthBuffer: false, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter };
    const nearest = { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter };
    const albRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.HalfFloatType }, nearest));
    const nRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.HalfFloatType }, nearest));
    const zRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.FloatType }, nearest));
    const ping = [new T3.WebGLRenderTarget(W, H, opt), new T3.WebGLRenderTarget(W, H, opt)];
    const outRT = new T3.WebGLRenderTarget(W, H, opt);
    const scene = view.scene;
    const J = 8;
    // --- pagalbiniai buferiai (albedo, normalės, gylis) ---
    const glassMats = new Set([MATS.glass(), view._litGlass].filter(Boolean));
    const isGlass = (m) => glassMats.has(m) || (m.transmission || 0) > 0.5 || (m.transparent && m.opacity < 0.5);
    // sumavimas be daugybos iš alfa (ONE, ONE) – alfa kanale saugoma 1/z suma
    const sumBlend = (m) => Object.assign(m, { blending: T3.CustomBlending, blendEquation: T3.AddEquation, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendSrcAlpha: T3.OneFactor, blendDstAlpha: T3.OneFactor });
    const objs = [], hidden = [], albCache = new Map(), nCache = new Map();
    scene.traverseVisible((o) => {
      if (!(o.isMesh || o.isLine || o.isPoints)) return;
      const m = o.material;
      // linijų ir taškų PT nepiešia, stiklas – permatomas
      if (!o.isMesh || Array.isArray(m) || !m || isGlass(m)) { hidden.push(o); return; }
      let am = albCache.get(m), nm = nCache.get(m);
      if (!am) {
        am = new T3.MeshBasicMaterial({ color: m.color ? m.color.clone() : new T3.Color(1, 1, 1), map: m.map || null, side: m.side, alphaTest: m.alphaTest || 0, alphaMap: m.alphaMap || null });
        am.toneMapped = false;
        albCache.set(m, am);
        // geometrinės normalės (be normalių žemėlapio – jo smulkmenos sustabdytų filtrą)
        nm = new T3.MeshNormalMaterial({ side: m.side, flatShading: !!m.flatShading, alphaTest: m.alphaTest || 0 });
        nCache.set(m, nm);
      }
      objs.push([o, m, am, nm]);
    });
    const oldBg = scene.background, oldOv = scene.overrideMaterial, oldClear = r.getClearColor(new T3.Color()), oldA = r.getClearAlpha();
    const zm = new T3.ShaderMaterial({ vertexShader: PTD_Z_VS, fragmentShader: PTD_Z_FS, side: T3.DoubleSide });
    // kiekvienas poslinkis piešiamas atskirai (gylio testas išsprendžia uždengimą), tada pridedamas prie sumos
    const tmpRT = new T3.WebGLRenderTarget(W, H, Object.assign({ type: T3.FloatType }, nearest));
    const addMat = sumBlend(new T3.ShaderMaterial({ vertexShader: PTD_VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }', uniforms: { t: { value: tmpRT.texture } }, depthTest: false, depthWrite: false }));
    const addScene = new T3.Scene(), addCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const addQuad = new T3.Mesh(new T3.PlaneGeometry(2, 2), addMat);
    addQuad.frustumCulled = false;
    addScene.add(addQuad);
    const accum = (rt, n) => {
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      if (n === 1) { r.render(scene, cam); return; }
      const ac = r.autoClear;
      r.autoClear = false;
      for (let j = 0; j < n; j++) {
        const jx = ptHalton(j + 1, 2) - 0.5, jy = ptHalton(j + 1, 3) - 0.5;
        cam.setViewOffset(W, H, jx, jy, W, H);
        r.setRenderTarget(tmpRT);
        r.clear();
        r.render(scene, cam);
        r.setRenderTarget(rt);
        r.render(addScene, addCam);
      }
      r.autoClear = ac;
      cam.clearViewOffset();
    };
    try {
      scene.background = null;
      hidden.forEach((o) => (o.visible = false));
      objs.forEach(([o, m, am]) => (o.material = am));
      accum(albRT, 1);
      objs.forEach(([o, m, am, nm]) => (o.material = nm));
      accum(nRT, J);
      objs.forEach(([o, m]) => (o.material = m));
      scene.overrideMaterial = zm;
      accum(zRT, J);
    } finally {
      cam.clearViewOffset();
      objs.forEach(([o, m]) => (o.material = m));
      hidden.forEach((o) => (o.visible = true));
      scene.overrideMaterial = oldOv;
      scene.background = oldBg;
      r.setClearColor(oldClear, oldA);
      r.setRenderTarget(null);
      albCache.forEach((x) => x.dispose());
      nCache.forEach((x) => x.dispose());
      zm.dispose();
      tmpRT.dispose();
      addMat.dispose();
      addQuad.geometry.dispose();
    }
    // --- filtras ---
    const px = new T3.Vector2(1 / W, 1 / H);
    const mk = (fs, extra) => {
      const m = new T3.ShaderMaterial({ vertexShader: PTD_VS, fragmentShader: fs, depthTest: false, depthWrite: false, blending: T3.NoBlending, uniforms: Object.assign({ tAlb: { value: albRT.texture }, tN: { value: nRT.texture }, tZ: { value: zRT.texture }, px: { value: px }, invJ: { value: 1 / J } }, extra) });
      m.toneMapped = false;
      return m;
    };
    const mDemod = mk(PTD_DEMOD, { tColor: { value: null } });
    const mAt = mk(PTD_ATROUS, { tIn: { value: null }, stepW: { value: 1 }, sigL: { value: 4 } });
    const mRe = mk(PTD_REMOD, { tIn: { value: null }, tColor: { value: null }, edgeMix: { value: 1 }, edgeBlur: { value: 1 } });
    const qs = new T3.Scene(), qc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), mDemod);
    quad.frustumCulled = false;
    qs.add(quad);
    const pass = (mat, target) => { quad.material = mat; r.setRenderTarget(target); r.render(qs, qc); };
    return {
      albedo: albRT.texture,
      /** Grąžina išvalytą tiesinę spalvą (tekstūra). */
      /** spp – sukauptų mėginių skaičius: kuo jų daugiau, tuo švelnesnis filtras (mažesnis poslinkis nuo tikrojo vaizdo;
          parinkta pagal PSNR/SSIM matavimus, žr. docs/reports/renderis.md). */
      run(src, spp = 8, ov = null) {
        // interjere (lėtai konverguoja, didelės vienspalvės sienos) – daugiau žingsnių (iki 64 px), kad neliktų dėmių
        const walk = view.mode === 'walk';
        const iters = (ov && ov.iters) || (walk ? (spp < 48 ? 7 : spp < 96 ? 5 : 4) : spp >= 48 ? 4 : 5);
        mRe.uniforms.edgeBlur.value = walk ? 1 : Math.min(1, Math.max(0, (64 - spp) / 32));
        const sig0 = (ov && ov.sig) || Math.max(2, 4 * Math.sqrt(8 / Math.max(1, spp)));
        // interjere su labai mažai mėginių (< 24) didesniais žingsniais leidžiama didesnė šviesumo riba – lieka mažiau žemo dažnio dėmių
        // (matuota: 16 spp −0,3 dB PSNR, bet SSIM +0,004 ir vizualiai lygiau)
        const grow = (ov && ov.grow) || (walk && spp < 24 ? 1.25 : 1);
        const sc = r.getScissorTest();
        r.setScissorTest(false);
        mDemod.uniforms.tColor.value = src;
        pass(mDemod, ping[0]);
        let cur = 0;
        for (let i = 0; i < iters; i++) {
          mAt.uniforms.tIn.value = ping[cur].texture;
          mAt.uniforms.stepW.value = 1 << i;
          mAt.uniforms.sigL.value = sig0 * Math.pow(grow, i);
          pass(mAt, ping[1 - cur]);
          cur = 1 - cur;
        }
        mRe.uniforms.tIn.value = ping[cur].texture;
        mRe.uniforms.tColor.value = src;
        pass(mRe, outRT);
        r.setRenderTarget(null);
        r.setScissorTest(sc);
        return outRT.texture;
      },
      dispose() {
        [albRT, nRT, zRT, ping[0], ping[1], outRT].forEach((t) => t.dispose());
        [mDemod, mAt, mRe].forEach((m) => m.dispose());
        quad.geometry.dispose();
      },
    };
  }
  /** Vieno mėginio spinduliuotės riba (fireflies) – įterpiama į bibliotekos šešėliuoklę. */
  function ptPatchClamp(pt, maxRad) {
    const m = pt._pathTracer && pt._pathTracer.material;
    if (!m || !m.fragmentShader || m.fragmentShader.includes('ptMaxRad')) return;
    const key = 'gl_FragColor.a *= opacity;';
    if (!m.fragmentShader.includes(key)) return;
    m.uniforms.ptMaxRad = { value: maxRad };
    m.fragmentShader = m.fragmentShader.replace('uniform float opacity;', 'uniform float opacity; uniform float ptMaxRad;')
      .replace(key, '{ float mx = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (mx > ptMaxRad) gl_FragColor.rgb *= ptMaxRad / mx; }\n' + key);
    m.needsUpdate = true;
  }
  /** Šviesos šaltinio parinkimas pagal galią ÷ atstumą² (pusė tikimybės – tolygiai, kad nė vienas šaltinis neliktų nepaimtas),
      vietoje bibliotekos tolygaus parinkimo. Daug silpnų lempų naktį → kur kas mažiau triukšmo. Iki 16 šaltinių. */
  function ptPatchLightPick(pt) {
    const m = pt._pathTracer && pt._pathTracer.material;
    if (!m || !m.fragmentShader || m.fragmentShader.includes('randomLightSampleU')) return false;
    let fs = m.fragmentShader;
    const head = 'LightRecord randomLightSample( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv ) {';
    const pick = /uint l = uint\( ruv\.x \* float\( lightCount \) \);/;
    const i0 = fs.indexOf(head);
    if (i0 < 0 || !pick.test(fs.slice(i0, i0 + 400))) return false;
    const iArea = fs.indexOf('result = randomAreaLightSample', i0);
    const iRet = fs.indexOf('return result;', iArea);
    const iEnd = fs.indexOf('}', iRet) + 1;
    if (iArea < 0 || iRet < 0 || iEnd <= 0) return false;
    let fn = fs.slice(i0, iEnd);
    fn = fn.replace(head, 'LightRecord randomLightSampleU( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv, uint ptL ) {').replace(pick, 'uint l = ptL;');
    const add = `
	LightRecord randomLightSample( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv ) {
		uint l = min( uint( ruv.x * float( lightCount ) ), lightCount - 1u );
		float pSel = 1.0 / float( lightCount );
		if ( lightCount > 1u && lightCount <= 16u ) {
			float w[ 16 ]; float sum = 0.0;
			for ( uint k = 0u; k < 16u; k ++ ) {
				if ( k >= lightCount ) break;
				Light lk = readLightInfo( lights, k );
				vec3 dd = lk.position - rayOrigin;
				float wk = lk.intensity * dot( lk.color, vec3( 0.2126, 0.7152, 0.0722 ) ) / ( lk.type == DIR_LIGHT_TYPE ? 1.0 : max( dot( dd, dd ), 0.25 ) );
				w[ int( k ) ] = wk; sum += wk;
			}
			if ( sum > 0.0 ) {
				float acc = 0.0; float u = 1.0 / float( lightCount );
				for ( uint k = 0u; k < 16u; k ++ ) {
					if ( k >= lightCount ) break;
					float pk = 0.5 * u + 0.5 * w[ int( k ) ] / sum;
					l = k; pSel = pk; acc += pk;
					if ( ruv.x < acc ) break;
				}
			}
		}
		LightRecord r = randomLightSampleU( lights, iesProfiles, lightCount, rayOrigin, ruv, l );
		// biblioteka daro prielaidą, kad tikimybė = 1 / šaltinių skaičius – pataisome
		r.pdf *= pSel * float( lightCount );
		return r;
	}
`;
    m.fragmentShader = fs.slice(0, i0) + fn + add + fs.slice(iEnd);
    m.needsUpdate = true;
    return true;
  }

  /* ---- Fotografiniai dangūs (HDRI, Poly Haven, CC0 – docs/licencijos.md) spindulių sekimui (REN-03) ----
     Šeši 2k dangūs (RGBE PNG, kiekvienas ≤ 2,3 MB; šaltiniai .hdr – tools/hdri/), įkeliami tik kuriant fotorealistinį vaizdą (ne 3D peržiūrai, ne pradiniam kodui).
     Saulės diskas iš HDRI pašalinamas – saulė lieka mūsų tikras šviestuvas pagal paros laiką, metų laiką ir projekto šiaurę;
     dangus pasukamas taip, kad HDRI saulė (šviesiausias taškas, randamas įkeliant) sutaptų su mūsų saulės azimutu, ir
     pritaikomas prie procedūrinio dangaus šviesumo (× skyK). Debesuotuose dangūse tiesioginė saulė silpnesnė (sunK).
     minAlt – žemiausias saulės aukštis (°), kuriam dangus tinka. */
  const PT_HDRIS = {
    partly: { file: 'kloofendal_48d_partly_cloudy_puresky_2k.rgbe.png', name: 'Saulėta su debesėliais', sunK: 1, skyK: 1, minAlt: 8 },
    clear: { file: 'kloofendal_43d_clear_puresky_2k.rgbe.png', name: 'Giedra', sunK: 1, skyK: 1, minAlt: 8 },
    overcast: { file: 'kloofendal_overcast_puresky_2k.rgbe.png', name: 'Debesuota', sunK: 0.12, skyK: 2.2, minAlt: 2 },
    golden: { file: 'qwantani_sunset_puresky_2k.rgbe.png', name: 'Auksinė valanda', sunK: 1, skyK: 1, minAlt: 0 },
    dusk: { file: 'qwantani_dusk_2_puresky_2k.rgbe.png', name: 'Prieblanda', sunK: 0.3, skyK: 1.2, minAlt: -6 },
    winter: { file: 'snow_field_puresky_2k.rgbe.png', name: 'Žiemos debesuota', sunK: 0.25, skyK: 1.8, minAlt: 2 },
  };
  for (const k in PT_HDRIS) Object.assign(PT_HDRIS[k], { url: 'assets/hdri/' + PT_HDRIS[k].file, sunU: 0.5, data: null, W: 0, H: 0, p: null });
  N.PT_HDRIS = PT_HDRIS;
  /** Dangus pagal saulės aukštį ir mėnesį ('auto') arba pasirinktas; null – procedūrinis (naktis / netinka). */
  function ptHdriPick(view, want) {
    const alt = view.sunPos ? view.sunPos.alt : 45, m = (view.daylight && view.daylight.month) || 6;
    let k = want && want !== 'auto' && PT_HDRIS[want] ? want : null;
    if (!k) k = alt < 2 ? 'dusk' : m === 12 || m <= 2 ? 'winter' : alt < 14 ? 'golden' : 'partly';
    return alt >= PT_HDRIS[k].minAlt ? k : alt >= PT_HDRIS.dusk.minAlt ? 'dusk' : null;
  }
  /** RGBE PNG (*.rgbe.png: R, G, B, E baitai PNG RGBA kanaluose, be nuostolių – tools/hdri-rgbe-png.py) → Float32 RGB.
      PNG iškoduojamas čia (DecompressionStream + eilučių filtrai), ne per drobę: drobė dalintų iš alfa (E) ir prarastų tikslumą. */
  async function ptDecodeRgbePng(buf) {
    const b = new Uint8Array(buf), dv = new DataView(buf);
    if (b[0] !== 137 || b[1] !== 80 || b[2] !== 78 || b[3] !== 71) throw new Error('ne PNG');
    let pos = 8, W = 0, H = 0;
    const idat = [];
    while (pos + 8 <= b.length) {
      const len = dv.getUint32(pos), type = String.fromCharCode(b[pos + 4], b[pos + 5], b[pos + 6], b[pos + 7]);
      if (type === 'IHDR') {
        W = dv.getUint32(pos + 8); H = dv.getUint32(pos + 12);
        if (b[pos + 16] !== 8 || b[pos + 17] !== 6 || b[pos + 20] !== 0) throw new Error('RGBE PNG turi būti 8 bitų RGBA be persipynimo');
      } else if (type === 'IDAT') idat.push(b.subarray(pos + 8, pos + 8 + len));
      else if (type === 'IEND') break;
      pos += 12 + len;
    }
    if (!W || !idat.length || typeof DecompressionStream !== 'function') throw new Error('RGBE PNG neiškoduojamas');
    const raw = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const st = W * 4, px = new Uint8Array(st * H);
    if (raw.length < (st + 1) * H) throw new Error('RGBE PNG per trumpas');
    for (let y = 0, p = 0; y < H; y++) {
      const f = raw[p++], o = y * st, u = o - st;
      for (let x = 0; x < st; x++, p++) {
        const a = x >= 4 ? px[o + x - 4] : 0, up = y ? px[u + x] : 0, c = y && x >= 4 ? px[u + x - 4] : 0;
        let v = raw[p];
        if (f === 1) v += a;
        else if (f === 2) v += up;
        else if (f === 3) v += (a + up) >> 1;
        else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
        px[o + x] = v;
      }
    }
    const out = new Float32Array(W * H * 3);
    for (let i = 0, n = W * H; i < n; i++) {
      const e = px[i * 4 + 3], k = e ? Math.pow(2, e - 136) : 0;
      out[i * 3] = px[i * 4] * k; out[i * 3 + 1] = px[i * 4 + 1] * k; out[i * 3 + 2] = px[i * 4 + 2] * k;
    }
    return { data: out, W, H };
  }
  function ptLoadHdri(key = 'partly') {
    const PT_HDRI = PT_HDRIS[key];
    if (!PT_HDRI) return Promise.resolve(false);
    if (PT_HDRI.data) return Promise.resolve(true);
    if (!PT_HDRI.p) {
      PT_HDRI.p = fetch(PT_HDRI.url).then((r) => { if (!r.ok) throw new Error('HDRI ' + r.status); return r.arrayBuffer(); }).then(ptDecodeRgbePng).then((h) => {
        // HDRI saulės vieta (šviesiausias viršutinio pusrutulio taškas) – pagal ją dangus pasukamas į mūsų saulės azimutą
        // (šviesumu svertinis pikselių, šviesesnių nei pusė maksimumo, centras; u – apskritiminis vidurkis): diskas arba,
        // debesuotame danguje, šviesiausia dangaus vieta
        const d = h.data, n2 = (h.W * h.H) / 2, Lum = new Float32Array(n2);
        let best = 0;
        for (let i = 0; i < n2; i++) { Lum[i] = 0.2126 * d[i * 3] + 0.7152 * d[i * 3 + 1] + 0.0722 * d[i * 3 + 2]; if (Lum[i] > best) best = Lum[i]; }
        let sx = 0, sz = 0, sy = 0, sw = 0;
        for (let i = 0; i < n2; i++) {
          if (Lum[i] < best * 0.5) continue;
          const a = (((i % h.W) + 0.5) / h.W) * 2 * Math.PI, w = Lum[i];
          sx += Math.cos(a) * w; sz += Math.sin(a) * w; sy += (Math.floor(i / h.W) + 0.5) * w; sw += w;
        }
        h.sunU = ((Math.atan2(sz, sx) / (2 * Math.PI)) + 1) % 1;
        h.sunAlt = 90 - (sy / sw / h.H) * 180;
        // saulės disko pašalinimas: šviesumas apribojamas iki 4 (debesų viršūnės ~2–3; diskas ~70 000)
        for (let i = 0; i < d.length; i += 3) {
          const L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if (L > 4) { const k = 4 / L; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
        }
        Object.assign(PT_HDRI, h);
        return true;
      }).catch((e) => { console.warn('HDRI dangus neįkeltas – naudojamas procedūrinis', e); PT_HDRI.p = null; return false; });
    }
    return PT_HDRI.p;
  }
  /** Spindulių sekimo aplinkos žemėlapis iš HDRI (tik dieną). Grąžina null, jei HDRI nėra arba naktis / prieblanda. */
  function ptHdriSky(view, PT, key = 'partly', W = 1024, H = 512) {
    const PT_HDRI = PT_HDRIS[key];
    if (!PT_HDRI || !PT_HDRI.data || !view.sunPos || view.sunPos.alt < PT_HDRI.minAlt) return null;
    const su = view.sky.material.uniforms;
    const U = { top: su.top.value, hor: su.hor.value, gnd: su.gnd.value, sunDir: su.sunDir.value, sunCol: su.sunCol.value, glow: su.glow.value, clouds: su.clouds.value, night: su.night.value };
    const sd = U.sunDir, hd = PT_HDRI.data, HW = PT_HDRI.W, HH = PT_HDRI.H;
    // pasukimas: HDRI saulės azimutas → mūsų saulės azimutas (three.js equirect: u = atan2(z, x) / 2π + 0,5)
    // tikrasis saulės azimutas su projekto šiaure (sunDir po horizontu rodo mėnulį – prieblandos dangui netinka)
    const beta = ((view.sunPos.az + ((view.daylight && view.daylight.north) || 0)) * Math.PI) / 180;
    const rot = Math.atan2(-Math.cos(beta), Math.sin(beta)) / (2 * Math.PI) + 0.5 - PT_HDRI.sunU;
    const look = (dx, dy, dz, c) => {
      let u = Math.atan2(dz, dx) / (2 * Math.PI) + 0.5 - rot;
      u -= Math.floor(u);
      const v = Math.acos(Math.max(-1, Math.min(1, dy))) / Math.PI;
      const x = Math.min(HW - 1, Math.floor(u * HW)), y = Math.min(HH - 1, Math.floor(v * HH)), o = (y * HW + x) * 3;
      c[0] = hd[o]; c[1] = hd[o + 1]; c[2] = hd[o + 2];
      return c;
    };
    // šviesumo pritaikymas: viršutinio pusrutulio vidurkis = procedūrinio dangaus vidurkis
    const c = [0, 0, 0], dir = new T.Vector3();
    let lp = 0, lh = 0;
    for (let i = 0; i < 400; i++) {
      const y = (i % 20 + 0.5) / 20, ph = Math.floor(i / 20) / 20 * 2 * Math.PI, r = Math.sqrt(1 - y * y);
      dir.set(r * Math.cos(ph), y, r * Math.sin(ph));
      skyColJS(dir, U, c); lp += 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      look(dir.x, dir.y, dir.z, c); lh += 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }
    const k = (lh > 0 ? lp / lh : 1) * PT_HDRI.skyK;
    const tex = new PT.ProceduralEquirectTexture(W, H);
    tex.isHdri = key;
    tex.hdriRot = rot; // testams: HDRI saulės azimutas po pasukimo = mūsų saulės azimutas
    tex.generationCallback = (polar, uv, coord, color) => {
      const s = Math.sin(polar.phi);
      dir.set(s * Math.cos(polar.theta), Math.cos(polar.phi), s * Math.sin(polar.theta));
      if (dir.y >= 0.02) { look(dir.x, dir.y, dir.z, c); color.setRGB(c[0] * k, c[1] * k, c[2] * k); return; }
      // žemiau horizonto – procedūrinė žemė, sklandžiai sujungta
      const g = [0, 0, 0];
      skyColJS(dir, U, g);
      if (dir.y > -0.02) { look(dir.x, 0.02, dir.z, c); const t = (dir.y + 0.02) / 0.04; color.setRGB(g[0] + (c[0] * k - g[0]) * t, g[1] + (c[1] * k - g[1]) * t, g[2] + (c[2] * k - g[2]) * t); } else color.setRGB(g[0], g[1], g[2]);
    };
    tex.update();
    tex.needsUpdate = true;
    return tex;
  }
  N._ptHdri = { pick: ptHdriPick, load: ptLoadHdri, sky: ptHdriSky, decode: ptDecodeRgbePng }; // testams (REN-03)

  /* ================= Scenos surinkimas ================= */
  function safe(fn, what) { try { fn(); } catch (e) { console.error('3D: ' + what, e); } }
  function buildScene(p, root) {
    const ctx = { p, root, batch: new Batch(), pick: new Map(), glassPanels: [], roofDoors: [], ownMats: [] };
    const levels = p.levels.map((l) => l.idx).sort((a, b) => a - b);
    for (const li of levels) {
      safe(() => buildWalls(ctx, li), 'sienos ' + li);
      safe(() => buildFloors(ctx, li), 'grindys ' + li);
      safe(() => buildOpenings(ctx, li), 'angos ' + li);
    }
    safe(() => buildSupports(ctx), 'sijos ir kolonos'); // V2-E5 (b2-struct.js)
    safe(() => buildOutdoor(ctx), 'lauko zonos');
    safe(() => buildItems(ctx), 'baldai');
    safe(() => buildRoof(ctx), 'stogas');
    safe(() => buildExposed(ctx), 'atviri stogai');
    safe(() => buildGlassPanels(ctx), 'turėklai');
    safe(() => buildRoofDoors(ctx), 'stogo durys');
    safe(() => buildSite(ctx), 'sklypas');
    safe(() => buildPrep(ctx), 'paruošimas');
    ctx.batch.build(root);
    // sklypas su iškasa – rodomas, kai žiūrima į rūsį
    const bl = p.levels.filter((l) => l.idx < 0).map((l) => l.idx);
    if (bl.length && !ctx.terrainCut) safe(() => {
      const pts = [];
      bl.forEach((li) => N.levelPolys(p, li).forEach((q) => q.forEach((v) => pts.push(v))));
      if (!pts.length) return;
      const b = G.bbox(pts);
      const s = p.site || {};
      const sx = s.x != null ? s.x : -900, sy = s.y != null ? s.y : -700, sw = s.w || 3000, sd = s.d || 2400;
      const hole = G.rectPts(Math.max(sx + 5, b.x0 - 80), Math.max(sy + 5, b.y0 - 80), Math.min(sw - 10, b.w + 160), Math.min(sd - 10, b.h + 160));
      const m = new T.Mesh(flatGeo(G.rectPts(sx, sy, sw, sd), TERRAIN_Y, [hole]), matOf('site-grass'));
      m.receiveShadow = true;
      Object.assign(m.userData, { stage: 'ground', part: 'terraincut', disposable: true });
      m.visible = false;
      root.add(m);
      ctx.terrainCut = m;
    }, 'iškasa');
    return ctx;
  }

  /** Mažiausias atstumas tarp atkarpų ab ir cd (plano cm). */
  function segDist(a, b, c, d) {
    const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = cr(c, d, a), d2 = cr(c, d, b), d3 = cr(a, b, c), d4 = cr(a, b, d);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
    return Math.min(G.proj(c, d, a).d, G.proj(c, d, b).d, G.proj(a, b, c).d, G.proj(a, b, d).d);
  }
  /** V4: apskritimas (spindulys R) prieš pasuktą stačiakampį b – grąžina išstumtą tašką arba null. */
  function boxPush(b, x, y, R) {
    const dx = x - b.c[0], dy = y - b.c[1];
    const lx = dx * b.u[0] + dy * b.u[1], ly = -dx * b.u[1] + dy * b.u[0];
    if (Math.abs(lx) > b.hw + R || Math.abs(ly) > b.hd + R) return null;
    let qx = Math.max(-b.hw, Math.min(b.hw, lx)), qy = Math.max(-b.hd, Math.min(b.hd, ly));
    let ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
    if (d >= R) return null;
    if (d < 1e-6) { // centras viduje – stumiama per artimiausią kraštą
      const px = b.hw - Math.abs(lx), py = b.hd - Math.abs(ly);
      if (px < py) { qx = Math.sign(lx || 1) * b.hw; qy = ly; ex = Math.sign(lx || 1); ey = 0; } else { qx = lx; qy = Math.sign(ly || 1) * b.hd; ex = 0; ey = Math.sign(ly || 1); }
      d = 1;
    }
    const nx = qx + (ex / d) * R, ny = qy + (ey / d) * R;
    return [b.c[0] + nx * b.u[0] - ny * b.u[1], b.c[1] + nx * b.u[1] + ny * b.u[0]];
  }
  /** Ar atkarpa a→c kerta stačiakampį b, išplėstą R (plano cm). */
  function boxHit(b, a, c, R) {
    const loc = (p) => { const dx = p[0] - b.c[0], dy = p[1] - b.c[1]; return [dx * b.u[0] + dy * b.u[1], -dx * b.u[1] + dy * b.u[0]]; };
    const p0 = loc(a), p1 = loc(c), hw = b.hw + R, hd = b.hd + R;
    // Liang–Barsky
    let t0 = 0, t1 = 1; const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    for (const [pp, qq] of [[-dx, p0[0] + hw], [dx, hw - p0[0]], [-dy, p0[1] + hd], [dy, hd - p0[1]]]) {
      if (Math.abs(pp) < 1e-9) { if (qq < 0) return false; continue; }
      const r = qq / pp;
      if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t0 <= t1;
  }
  /** Vaikščiojimo duomenys: sienų atkarpos su durų tarpais, laiptai, kontūrai. */
  function walkData(p) {
    const W = new Map();
    for (const l of p.levels) {
      const li = l.idx;
      const g = N.levelGeom(p, li);
      const segs = [], doors = [], heads = [];
      const lz = N.levelZ(p, li);
      for (const w of g.walls) {
        const Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
        const dz = g.openings.filter((at) => at.wall === w && at.o.kind === 'door');
        const gaps = dz.map((at) => [at.along - at.o.w / 2 + 1, at.along + at.o.w / 2 - 1]).sort((a, b) => a[0] - b[0]); // durų plotis (at.L – sienos ilgis!)
        // E2: durų taškai abipus sienos – maršrutui „spustelėk ir eik“ (pro duris, ne per sieną)
        for (const at of dz) { const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along], n = [-u[1], u[0]], k = w.t / 2 + 45; doors.push({ c, hw: at.o.w / 2 - 1, p: [[c[0] + n[0] * k, c[1] + n[1] * k], [c[0] - n[0] * k, c[1] - n[1] * k]] }); }
        // J2: angos sąrama – trečio asmens kamera virš durų aukščio sienos nepereina (m, absoliutus aukštis)
        for (const at of dz) { const s0 = at.along - at.o.w / 2, s1 = at.along + at.o.w / 2; heads.push({ a: [w.a[0] + u[0] * s0, w.a[1] + u[1] * s0], b: [w.a[0] + u[0] * s1, w.a[1] + u[1] * s1], r: w.t / 2, z: M(lz + (at.o.sill || 0) + (at.o.h || 210)) }); }
        let s = -0;
        const push = (s0, s1) => { if (s1 - s0 > 1) segs.push({ a: [w.a[0] + u[0] * s0, w.a[1] + u[1] * s0], b: [w.a[0] + u[0] * s1, w.a[1] + u[1] * s1], r: w.t / 2 }); };
        for (const gp of gaps) { push(s, gp[0]); s = Math.max(s, gp[1]); }
        push(s, Lw);
      }
      // V4: baldai – kliūtys (stačiakampiai pagal daikto matmenis ir posūkį): ne kilimai, ne laiptai, ne lubiniai / aukštai pakabinti, ne lauko
      const boxes = [];
      for (const it of p.items) {
        if (it.level !== li) continue;
        const def = N.ITEMS[it.cat];
        if (!def || def.stairs || def.ceiling || def.outdoor || it.cat === 'rug' || /rug|kilim|lamp-wall|mirror|picture|curtain/.test(it.cat)) continue;
        if ((def.z || 0) >= 60 || (it.z || 0) >= 60) continue;
        const dd = N.itemDims(it);
        if (dd.h < 25 || dd.w < 15 || dd.d < 15) continue;
        const a = ((it.rot || 0) * Math.PI) / 180;
        boxes.push({ c: [it.x, it.y], u: [Math.cos(a), Math.sin(a)], hw: dd.w / 2, hd: dd.d / 2, id: it.id });
      }
      // V3: laiptai (šio aukšto ir kylantys iš apačios) – „spustelėk ir eik“ maršrutui kliūtis (į kitą aukštą – tik paspaudus kitą aukštą)
      const sboxes = p.items.filter((it) => (it.level === li || it.level === li - 1) && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs).map((it) => { const dd = N.itemDims(it), a = ((it.rot || 0) * Math.PI) / 180; return { c: [it.x, it.y], u: [Math.cos(a), Math.sin(a)], hw: dd.w / 2, hd: dd.d / 2, id: it.id }; });
      W.set(li, { segs, doors, heads, boxes, sboxes, loops: g.loops, rooms: g.rooms, stairs: p.items.filter((it) => it.level === li && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs) });
    }
    return W;
  }

  /* ================= Dangus ================= */
  const SKY_TOP = new T.Color('#5d8fc9'), SKY_HOR = new T.Color('#dfe9f2'), SKY_GND = new T.Color('#a59a86');
  const SKY_GLSL = `
    uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; uniform vec3 sunDir; uniform vec3 sunCol;
    uniform float sunDisc; uniform float glow; uniform float clouds; uniform float night;
    varying vec3 vP;
    float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
    vec3 skyCol(vec3 d){
      float h = d.y;
      vec3 c = h > 0.0 ? mix(hor, top, pow(min(1.0, h * 2.4), 0.5)) : mix(hor, gnd, min(1.0, -h * 6.0));
      float sd = max(0.0, dot(d, sunDir));
      c += sunCol * glow * (0.22 * pow(sd, 8.0) + 0.5 * pow(sd, 64.0));
      if (h > 0.0 && clouds > 0.0) {
        // kamuoliniai debesys: iškreipta fbm forma, šviesesni iš saulės pusės, pilkšvi pagrindai (C1)
        vec2 q = d.xz / (h + 0.12) * 0.9;
        float wp = fbm(q * 0.5 + vec2(7.3, 2.9));
        vec2 qw = q + vec2(3.1, 1.7) + 1.5 * wp;
        float n = fbm(qw);
        float n2 = fbm(qw + sunDir.xz * 0.25);
        float cov = smoothstep(0.5 - 0.25 * clouds, 0.72, n) * smoothstep(0.0, 0.12, h);
        float lit = clamp((n - n2) * 4.0 + 0.55, 0.0, 1.0);
        vec3 base = mix(hor, vec3(1.0), 0.5);
        vec3 cc = mix(base * 0.72, vec3(1.08), lit) * mix(1.0, 0.12, night) + sunCol * glow * (0.12 + 0.3 * lit) * pow(sd, 4.0);
        c = mix(c, cc, cov * 0.95);
      }
      return c;
    }`;
  function skyMaterial() {
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: SKY_TOP }, hor: { value: SKY_HOR }, gnd: { value: SKY_GND },
        sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color('#fff3e2') },
        sunDisc: { value: 0 }, glow: { value: 0 }, clouds: { value: 0 }, night: { value: 0 },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: SKY_GLSL + `
      void main(){
        vec3 d = normalize(vP);
        vec3 c = skyCol(d);
        float sd = dot(d, sunDir);
        if (sunDisc > 0.0) c = mix(c, sunCol * sunDisc, smoothstep(0.99975, 0.99986, sd));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
  }
  /** Ta pati dangaus formulė JS'e (tiesinės spalvos) – kelių spindulių sekimo aplinkos žemėlapiui. */
  function h21(x, y) { x = (x * 233.34) % 1; y = (y * 851.73) % 1; if (x < 0) x += 1; if (y < 0) y += 1; const d = x * (x + 23.45) + y * (y + 23.45); x += d; y += d; const r = (x * y) % 1; return r < 0 ? r + 1 : r; }
  function vn(px, py) {
    const ix = Math.floor(px), iy = Math.floor(py);
    let fx = px - ix, fy = py - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = h21(ix, iy), b = h21(ix + 1, iy), c = h21(ix, iy + 1), d = h21(ix + 1, iy + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  function fbm(x, y) { let a = 0.5, s = 0; for (let i = 0; i < 5; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= 0.5; } return s; }
  function skyColJS(d, U, out) {
    const h = d.y;
    const mixc = (a, b, t) => [a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t];
    let c = h > 0 ? mixc(U.hor, U.top, Math.pow(Math.min(1, h * 2.4), 0.5)) : mixc(U.hor, U.gnd, Math.min(1, -h * 6));
    const sd = Math.max(0, d.x * U.sunDir.x + d.y * U.sunDir.y + d.z * U.sunDir.z);
    const g = U.glow * (0.22 * Math.pow(sd, 8) + 0.5 * Math.pow(sd, 64));
    c = [c[0] + U.sunCol.r * g, c[1] + U.sunCol.g * g, c[2] + U.sunCol.b * g];
    if (h > 0 && U.clouds > 0) {
      // tas pats debesų modelis kaip SKY_GLSL
      const k = 0.9 / (h + 0.12), qx = d.x * k, qz = d.z * k;
      const wp = fbm(qx * 0.5 + 7.3, qz * 0.5 + 2.9);
      const wx = qx + 3.1 + 1.5 * wp, wz = qz + 1.7 + 1.5 * wp;
      const n = fbm(wx, wz), n2 = fbm(wx + U.sunDir.x * 0.25, wz + U.sunDir.z * 0.25);
      const ss = (a, b, x) => { const t = N.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
      const cov = ss(0.5 - 0.25 * U.clouds, 0.72, n) * ss(0, 0.12, h) * 0.95;
      const lit = N.clamp((n - n2) * 4 + 0.55, 0, 1);
      const dim = 1 + (0.12 - 1) * U.night, sg = U.glow * (0.12 + 0.3 * lit) * Math.pow(sd, 4);
      const cl = (hc) => ((hc + (1 - hc) * 0.5) * 0.72 * (1 - lit) + 1.08 * lit) * dim;
      const cc = [cl(U.hor.r) + U.sunCol.r * sg, cl(U.hor.g) + U.sunCol.g * sg, cl(U.hor.b) + U.sunCol.b * sg];
      c = [c[0] + (cc[0] - c[0]) * cov, c[1] + (cc[1] - c[1]) * cov, c[2] + (cc[2] - c[2]) * cov];
    }
    out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
    return out;
  }

  /* ================= Saulė ir paros laikas ================= */
  const D2R = Math.PI / 180;
  const MID_DOY = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];
  /** Saulės padėtis Lietuvoje (55° š. pl., 24° r. ilg.) pagal laikrodžio valandą (vasaros laikas IV–X). */
  function solarPos(hour, month, lat = 55) {
    const m = N.clamp(Math.round(month) || 6, 1, 12);
    if (N.Sun) { const g = N.Sun.site(N.App && N.App.p); return N.Sun.pos(MID_DOY[m - 1], hour, g.lat, g.lon); } // tikslus (sun.js)
    const dec = 23.44 * Math.sin((2 * Math.PI * (284 + MID_DOY[m - 1])) / 365) * D2R;
    const solarHour = hour - (m >= 4 && m <= 10 ? 1.4 : 0.4);
    const H = (solarHour - 12) * 15 * D2R;
    const phi = lat * D2R;
    const alt = Math.asin(N.clamp(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H), -1, 1));
    const azS = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
    return { alt: alt / D2R, az: (azS / D2R + 540) % 360 };
  }
  N.solarPos = solarPos;
  const smooth = (a, b, x) => { const t = N.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const SKY_PAL = {
    day: { top: '#5d8fc9', hor: '#dfe9f2', gnd: '#a59a86', hemiS: '#e4efff', hemiG: '#8d806a', sun: '#fff3e2' },
    gold: { top: '#6a8cc6', hor: '#f6c69a', gnd: '#8f7a64', hemiS: '#ffd9b8', hemiG: '#7a6650', sun: '#ff9a4e' },
    night: { top: '#0a1528', hor: '#26375a', gnd: '#1a1b1d', hemiS: '#5b78b0', hemiG: '#24262a', sun: '#a9bcff' },
  };
  /** Apšvietimo būsena pagal saulės aukštį (laipsniais). */
  function lightState(alt) {
    const night = 1 - smooth(-9, 1, alt);
    const gold = (1 - smooth(3, 22, alt)) * (1 - night);
    const pick = (k) => new T.Color(SKY_PAL.day[k]).lerp(new T.Color(SKY_PAL.gold[k]), gold).lerp(new T.Color(SKY_PAL.night[k]), night);
    return {
      night, gold,
      top: pick('top'), hor: pick('hor'), gnd: pick('gnd'), hemiS: pick('hemiS'), hemiG: pick('hemiG'), sunC: pick('sun'),
      sunI: 2.8 * smooth(-1.5, 8, alt) * (0.75 + 0.25 * smooth(10, 40, alt)),
      hemiI: 0.35 * (1 - night) + 0.42 * night,
    };
  }
  const LAMP_MODELS = { ceilingLight: 'ceil', pendant: 'ceil', floorLamp: 'floor', gardenLamp: 'out' };
  const MAX_LAMPS = 10;
  N.PHOTO_PRESETS = {
    // auto: valanda parenkama taip, kad saulė apšviestų kameros matomą pusę (tikra šiaurės kryptis nekeičiama)
    diena: { name: 'Saulėta diena', auto: 'day', month: 6 },
    saulelydis: { name: 'Auksinė valanda', auto: 'golden', month: 7 },
    vakaras: { name: 'Vakaras', hour: 22.4, month: 10 },
  };
  function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

  /* ================= Fotorealistinio vaizdo kaupimas ================= */
  const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // Kadras + aplinkos užtamsinimas (SSAO) + kaupimas. Kiekvienas kadras – kiti atsitiktiniai mėginiai, todėl triukšmas išsilygina.
  const ACC_FS = `
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tPrev;
    uniform mat4 proj; uniform mat4 invProj; uniform vec2 res; uniform float weight; uniform float frame;
    uniform float radius; uniform float strength; uniform float aoOn; uniform float dbg;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      vec3 col = texture2D(tColor, vUv).rgb;
      float d = texture2D(tDepth, vUv).x;
      float ao = 1.0;
      if (aoOn > 0.5 && d < 0.99999) {
        vec2 px = 1.0 / res;
        vec3 P = viewPos(vUv);
        vec3 pr = viewPos(vUv + vec2(px.x, 0.0)) - P, pl = P - viewPos(vUv - vec2(px.x, 0.0));
        vec3 pu = viewPos(vUv + vec2(0.0, px.y)) - P, pd = P - viewPos(vUv - vec2(0.0, px.y));
        vec3 dx = abs(pr.z) < abs(pl.z) ? pr : pl;
        vec3 dy = abs(pu.z) < abs(pd.z) ? pu : pd;
        vec3 Nn = normalize(cross(dx, dy));
        if (dot(Nn, P) > 0.0) Nn = -Nn;
        float seed = hash(vUv * res + vec2(frame * 7.13, frame * 3.71));
        vec3 t1 = normalize(abs(Nn.y) < 0.9 ? cross(Nn, vec3(0.0, 1.0, 0.0)) : cross(Nn, vec3(1.0, 0.0, 0.0)));
        vec3 t2 = cross(Nn, t1);
        vec3 Pb = P + Nn * (0.004 * abs(P.z));
        float occ = 0.0;
        for (int i = 0; i < 8; i++) {
          float fi = float(i);
          float r1 = fract(seed + fi * 0.618034);
          float r2 = fract(hash(vec2(seed * 17.0, fi + frame)) + fi * 0.381966);
          float ph = 6.2831853 * r2;
          float st = sqrt(r1), ct = sqrt(1.0 - r1);
          vec3 dir = t1 * cos(ph) * st + t2 * sin(ph) * st + Nn * ct;
          float s = fract(seed * 3.7 + fi * 0.137 + frame * 0.071);
          s = mix(0.1, 1.0, s * s);
          vec3 S = Pb + dir * radius * s;
          vec4 c = proj * vec4(S, 1.0);
          vec2 suv = c.xy / c.w * 0.5 + 0.5;
          if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
          float sz = viewPos(suv).z;
          float range = smoothstep(0.0, 1.0, radius / max(1e-4, abs(P.z - sz)));
          occ += (sz >= S.z + 0.012 + 0.004 * abs(P.z) ? 1.0 : 0.0) * range;
        }
        ao = mix(1.0, pow(clamp(1.0 - occ / 8.0, 0.0, 1.0), 1.8), strength);
      }
      vec3 prev = texture2D(tPrev, vUv).rgb;
      if (dbg > 0.5) col = vec3(1.0);
      gl_FragColor = vec4(mix(prev, col * ao, weight), 1.0);
    }`;
  const FINAL_FS = `
    uniform sampler2D tAcc; uniform float vig; uniform vec2 res; uniform float sharp;
    varying vec2 vUv;
    void main(){
      vec2 px = 1.0 / res;
      vec3 c = texture2D(tAcc, vUv).rgb;
      // švelnus ryškinimas – kaupimas šiek tiek suminkština kraštus
      vec3 bl = (texture2D(tAcc, vUv + vec2(px.x, 0.0)).rgb + texture2D(tAcc, vUv - vec2(px.x, 0.0)).rgb + texture2D(tAcc, vUv + vec2(0.0, px.y)).rgb + texture2D(tAcc, vUv - vec2(0.0, px.y)).rgb) * 0.25;
      c = max(vec3(0.0), c + (c - bl) * sharp);
      vec2 q = vUv - 0.5;
      c *= 1.0 - vig * pow(length(q) * 1.35, 2.6);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  N._photoShaders = { QUAD_VS, ACC_FS, FINAL_FS }; // video kokybės režimui (g-video.js)
  const sleep0 = () => new Promise((r) => setTimeout(r, 0));

  /* ================= N.View3D ================= */
  N.View3D = class {
    constructor(container, opts = {}) {
      this.el = container;
      this.opts = opts;
      this.p = null;
      this.focus = 0;
      this.cutaway = false;
      this.mode = 'orbit';
      this.stage = null;
      this.sel = null;
      this.userHeight = 175;
      this.dirty = true;
      this.ctx = null;

      const r = (this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false }));
      pbrHookRenderer(r, true); // a-pbr.js: ne ciklo atvaizdavimas užbaigia fonines tekstūras
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFSoftShadowMap;
      r.toneMapping = toneModeOf(N.View3D.toneMode); // a-tone.js: numatytasis Khronos PBR Neutral (REN-02)
      r.toneMappingExposure = 1.0;
      r.outputColorSpace = T.SRGBColorSpace;
      r.domElement.style.display = 'block';
      r.domElement.style.width = '100%';
      r.domElement.style.height = '100%';
      r.domElement.style.outline = 'none';
      r.domElement.tabIndex = 0;
      container.appendChild(r.domElement);

      const sc = (this.scene = new T.Scene());
      sc.fog = new T.Fog(SKY_HOR.clone(), 120, 600);
      sc.background = SKY_HOR.clone();
      this.sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), skyMaterial());
      this.sky.renderOrder = -1;
      this.sky.frustumCulled = false;
      sc.add(this.sky);
      // aplinkos šviesa (IBL) iš dangaus
      try {
        const es = new T.Scene();
        const em = skyMaterial(); em.uniforms.top.value = new T.Color('#b9c8d8'); em.uniforms.hor.value = new T.Color('#e8e6e0'); em.uniforms.gnd.value = new T.Color('#8f8676');
        es.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), em));
        const pm = new T.PMREMGenerator(r);
        this.envRT = pm.fromScene(es, 0.04);
        sc.environment = this.envRT.texture;
        pm.dispose();
      } catch (e) { console.warn('PMREM', e); }

      this.hemi = new T.HemisphereLight('#e4efff', '#8d806a', 0.35);
      sc.add(this.hemi);
      const sun = (this.sun = new T.DirectionalLight('#fff3e2', 2.6));
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
      sc.add(sun, sun.target);
      this.sunDir = new T.Vector3(-0.55, 0.78, 0.45).normalize();
      this.daylight = { hour: 14, month: 6, north: 0 };
      this.lamps = [];
      this.lampLights = [];
      this.headLamp = new T.PointLight('#fff1dc', 0, 9, 1.6);
      sc.add(this.headLamp);

      this.root = new T.Group();
      sc.add(this.root);
      this.selGroup = new T.Group();
      sc.add(this.selGroup);

      this.cam = new T.PerspectiveCamera(42, 1, 0.1, 2500);
      this.orbit = { target: new T.Vector3(0, 1.5, 0), theta: 0.6, phi: 1.05, radius: 30, vt: 0, vp: 0 };
      this.walk = { x: 0, y: 0, level: 0, yaw: -Math.PI / 2, pitch: 0, fy: 0, keys: new Set(), lastEmit: 0, placed: false, path: null };
      // E2 (KELIONE 7): kameros tipas – 'top' (iš viršaus, orbitinė), 'third' (trečiu asmeniu – už figūrėlės), 'first' (pirmu asmeniu)
      this.camType = 'top';
      this.third = { dist: 3.2, cur: 3.2 }; // trečio asmens kameros atstumas nuo galvos (m) ir dabartinis (po susidūrimų)
      this.figColor = 'yellow';

      this._bind();
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(container);
      this.resize();
      this._t = performance.now();
      const loop = () => { this._raf = requestAnimationFrame(loop); this._tick(); };
      this._raf = requestAnimationFrame(loop);
    }

    /* ---------- Projektas ---------- */
    setProject(p) {
      const first = this.p !== p;
      this.p = p;
      // E2: kitas projektas – figūrėlė iš ankstesnio nerodoma (atšaukimas – tas pats projektas, figūrėlė lieka)
      if (first && p && this._pid !== p.id && this.mode !== 'walk') { this.walk.placed = false; this.walk.path = null; }
      this._pid = p ? p.id : null;
      if (p) {
        const d = p.daylight || {};
        const north = (p.site && p.site.north) || 0;
        const cur = this.daylight;
        if (first || d.hour !== cur.hour || d.month !== cur.month || north !== cur.north) this.setDaylight({ hour: d.hour != null ? d.hour : 14, month: d.month || 6, north });
      }
      clearTimeout(this._deb);
      // pirmas projektas: scena kuriama kitame žingsnyje, kad pirma būtų nupieštas 2D planas (a-pbr.js, greitis-sablonas)
      if (!this.ctx) { if (N.View3D.syncFirstBuild) { this.rebuild(); this.fitView(); } else this._deb = setTimeout(() => { this.rebuild(); this.fitView(); }, 0); return; }
      this._deb = setTimeout(() => this.rebuild(), 120);
    }
    _clearRoot() {
      const ownMats = this.ctx ? this.ctx.ownMats : [];
      this.root.traverse((o) => {
        if (o.userData.disposable && o.geometry) o.geometry.dispose();
        if ((o.isLine || o.isLineSegments) && o.material && !o.material.userData.cached) o.material.dispose();
      });
      ownMats.forEach((m) => m.dispose());
      if (this._fade) this._fade.on.clear();
      this.root.clear();
    }
    rebuild() {
      clearTimeout(this._deb);
      if (!this.p) return;
      const t0 = performance.now();
      this._clearRoot();
      try { this.ctx = buildScene(this.p, this.root); } catch (e) { console.error('3D rebuild', e); this.ctx = { pick: new Map(), ownMats: [] }; }
      try { this.wd = walkData(this.p); } catch (e) { console.error(e); this.wd = new Map(); }
      if (ITEM_CACHE.size > 400) ITEM_CACHE.clear();
      this._fitSun();
      safe(() => this._collectLamps(), 'šviestuvai');
      this._nightMats();
      this._updateVisibility();
      this._updateSel();
      this.buildMs = performance.now() - t0;
      this.dirty = true;
      this._ftN = 0; this._ftBest = null; // kita scena – sparta matuojama iš naujo (pasyviai)
      pbrAfterBuild(this); // a-pbr.js: šešėliuoklės kompiliuojamos dalimis
      if (this.hq && typeof scanPBR === 'function') scanPBR().then(() => { this.dirty = true; }).catch(() => { /* PBR medžiagų paruošimas neprivalomas */ }); // naujoms medžiagoms
    }
    _bbox() {
      const p = this.p;
      if (!p) return { x0: -500, y0: -500, x1: 500, y1: 500, w: 1000, h: 1000 };
      const pts = [];
      p.rooms.filter((r) => !N.isOutdoor(r)).forEach((r) => r.pts.forEach((v) => pts.push(v)));
      if (!pts.length) p.rooms.forEach((r) => r.pts.forEach((v) => pts.push(v)));
      if (!pts.length) return N.houseBBox(p);
      return G.bbox(pts);
    }
    _fitSun() {
      const b = this._bbox();
      const s = this.p && this.p.site;
      const x0 = Math.min(b.x0, s ? s.x : b.x0), y0 = Math.min(b.y0, s ? s.y : b.y0);
      const x1 = Math.max(b.x1, s ? s.x + s.w : b.x1), y1 = Math.max(b.y1, s ? s.y + s.d : b.y1);
      const c = new T.Vector3(M((x0 + x1) / 2), 2, M((y0 + y1) / 2));
      const R = Math.max(10, M(Math.hypot(x1 - x0, y1 - y0)) / 2 + 4);
      const sun = this.sun;
      sun.position.copy(c).addScaledVector(this.sunDir, R * 2);
      sun.target.position.copy(c);
      const sc = sun.shadow.camera;
      // aplink namą tankesni šešėliai
      const hb = M(Math.max(b.w, b.h)) / 2 + 8;
      const RR = Math.min(R, Math.max(hb * 1.6, 16));
      sc.left = -RR; sc.right = RR; sc.top = RR; sc.bottom = -RR;
      sc.near = 0.5; sc.far = R * 4;
      sc.updateProjectionMatrix();
      const hc = new T.Vector3(M((b.x0 + b.x1) / 2), 2, M((b.y0 + b.y1) / 2));
      sun.position.copy(hc).addScaledVector(this.sunDir, R * 2);
      sun.target.position.copy(hc);
      sun.shadow.needsUpdate = true;
    }

    /* ---------- Matomumas ---------- */
    setFocusLevel(idx) { this.focus = idx; this._updateVisibility(); }
    setCutaway(b) {
      this.cutaway = !!b;
      // iš per žemo kampo sienos uždengia vidų – šiek tiek pakeliame kamerą
      if (this.cutaway && this.mode === 'orbit' && !this.orbit.look && this.orbit.phi > 0.9) { this.orbit.phi = 0.85; this._applyOrbit(); }
      this._updateVisibility();
    }
    setStage(st) { this.stage = st || null; this._updateVisibility(); }
    _stageVis(ud) {
      const st = this.stage;
      const key = ud.stage;
      if (!key || key === 'ground') return 1;
      if (!st) return key === 'prep' ? 0 : 1;
      const done = st.done || new Set();
      const cur = st.cur;
      if (key === 'prep') {
        if (done.has('found')) return 0;
        return done.has('prep') || (cur && (cur.key === 'prep' || cur.key === 'found')) ? 1 : 0;
      }
      if (done.has(key)) return 1;
      if (cur && cur.key === key) return Math.max(0.001, N.clamp(cur.progress || 0, 0, 1)) + 1; // >1 – auga
      return 0;
    }
    _updateVisibility() {
      const cut = this.cutaway && this.mode !== 'walk' && !(this.orbit && this.orbit.look); // A16: „Viduje“ akių lygyje lubos lieka
      const f = this.focus;
      for (const o of this.root.children) {
        const ud = o.userData;
        let v = this._stageVis(ud);
        let vis = v > 0;
        if (vis && cut && ud.stage !== 'ground') {
          if (ud.level != null && ud.level > f) vis = false;
          if (ud.part === 'roof') vis = false;
          if (ud.part === 'exproof' && ud.level >= f) vis = false;
          if (ud.part === 'ceil' && ud.level === f) vis = false;
          if (ud.ceilingItem && ud.level === f) vis = false;
          // žemesnių aukštų lauko zonos ir tvora lieka
        }
        // augimas
        o.scale.y = 1;
        if (vis && v > 1) {
          const prog = v - 1;
          if (ud.part === 'wall' || ud.part === 'plinth') o.scale.y = Math.max(0.02, prog);
          else if (ud.pick && (ud.pick.kind === 'item' || ud.pick.kind === 'opening')) vis = (hashStr(ud.pick.id) % 1000) / 1000 < prog;
          else if (ud.part === 'slab' || ud.part === 'floor' || ud.part === 'finish' || ud.part === 'facade') vis = prog > 0.15;
        }
        o.visible = vis;
      }
      // reljefas permatomas, kai žiūrima į rūsį
      const ctx = this.ctx;
      if (ctx && ctx.terrainCut) {
        const under = cut && f < 0;
        ctx.terrainCut.visible = under;
        if (ctx.terrainPlot) ctx.terrainPlot.visible = !under;
      }
      this.dirty = true;
    }

    /* ---------- Pasirinkimas ---------- */
    select(sel) { this.sel = sel || null; this._updateSel(); }
    _updateSel() {
      const g = this.selGroup;
      g.children.forEach((c) => { if (c.geometry && c.userData.own) c.geometry.dispose(); if (c.material && c.userData.ownMat) c.material.dispose(); });
      g.clear();
      this.dirty = true;
      const s = this.sel;
      if (!s || !this.ctx || !this.p) return;
      // GRK-13 (agentas B2): kelių elementų paryškinimas (sąmatos eilutės kiekių pagrindimas) – {kind: 'many', list: [{kind, id}], color}
      if (s.kind === 'many') { const col = new T.Color(s.color || '#e8590c'); (s.list || []).slice(0, 300).forEach((x) => this._selOne(x, g, col)); return; }
      this._selOne(s, g, new T.Color('#2d7ff9'));
    }
    _selOne(s, g, col) {
      if (s.kind === 'room') {
        const r = this.p.rooms.find((x) => x.id === s.id);
        if (!r) return;
        const y = N.isOutdoor(r) && r.level === 0 ? (r.type === 'terrace' ? M(terraceTopCm(this.p, r)) : GY(this.p, ...G.centroid(r.pts))) + 0.05 : M(N.levelZ(this.p, r.level)) + 0.03;
        const m = new T.Mesh(flatGeo(r.pts, y), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false }));
        m.userData.own = m.userData.ownMat = true;
        g.add(m);
        const pts = r.pts.map((q) => new T.Vector3(M(q[0]), y + 0.005, M(q[1])));
        pts.push(pts[0].clone());
        const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: col }));
        ln.userData.own = ln.userData.ownMat = true;
        g.add(ln);
        return;
      }
      if (s.kind === 'wall') {
        for (const l of this.p.levels) {
          const w = N.levelGeom(this.p, l.idx).walls.find((x) => x.id === s.id);
          if (!w) continue;
          const Lw = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw];
          const z0 = M(N.levelZ(this.p, l.idx)), h = M(l.height);
          const geo = new T.BoxGeometry(M(Lw), h + 0.04, M(w.t) + 0.04);
          const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25, depthWrite: false }));
          m.position.set(M((w.a[0] + w.b[0]) / 2), z0 + h / 2, M((w.a[1] + w.b[1]) / 2));
          m.rotation.y = Math.atan2(-u[1], u[0]);
          m.userData.own = m.userData.ownMat = true;
          g.add(m);
          return;
        }
        return;
      }
      const obj = this.ctx.pick.get(s.id);
      if (!obj) return;
      obj.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(obj);
      if (box.isEmpty()) return;
      box.expandByScalar(0.03);
      const h = new T.Box3Helper(box, col);
      h.userData.own = h.userData.ownMat = true;
      g.add(h);
    }

    /* ---------- Režimai ---------- */
    setMode(m) {
      m = m === 'walk' ? 'walk' : 'orbit';
      if (m === this.mode) return;
      this.mode = m;
      this.walk.keys.clear();
      this.walk.path = null;
      if (m === 'walk') {
        if (this.camType === 'top') this.camType = 'first';
        this._plAsked = false;
        this.cam.fov = this.camType === 'third' ? 58 : 70; this.cam.near = 0.1; // (a) z-fighting: artimas planas 0,1 m (G3: kamera prie sienos ne arčiau 0,3 m)
        this.headLamp.intensity = 0.0;
        this.renderer.domElement.focus();
      } else {
        if (document.pointerLockElement === this.renderer.domElement && document.exitPointerLock) document.exitPointerLock();
        this.camType = 'top';
        if (this.orbit.look) { this.orbit.look = false; this._updateVisibility(); } // kritikas 2 (7): „Viduje“ vaizdas baigtas
        this.cam.fov = 42; this.cam.near = 0.1;
        this.headLamp.intensity = 0;
        this._applyOrbit();
      }
      this._applyLight();
      this._nightMats();
      this.cam.updateProjectionMatrix();
      this._updateVisibility();
      this.dirty = true;
    }
    setUserHeight(cm) { if (cm > 50) this.userHeight = cm; this.dirty = true; }
    walkStart(x, y, level, rid) {
      const p = this.p;
      if (!p) return;
      if (level == null) level = this.focus;
      if (!N.getLevel(p, level)) level = 0;
      let yaw = -Math.PI / 2;
      if (x == null || y == null) {
        // kritikas 4 (6): rid – pažymėtas kambarys (pvz. garažas): startas jo viduje, žiūrint į jo centrą; kitaip – didžiausias aukšto kambarys
        const all = p.rooms.filter((r) => r.level === level && !N.isOutdoor(r) && r.pts.length >= 3), one = rid && all.filter((r) => r.id === rid);
        const rooms = one && one.length ? one : all;
        // V10: be pasirinkto kambario – pradžia prie lauko durų (~0,9 m viduje), žiūrint į kambarį (ne prie laiptų, ne į sieną)
        const ent = !rid && this._entrance(level, all);
        if (ent) { x = ent.x; y = ent.y; yaw = ent.yaw; rooms.length = 0; }
        let best = null;
        for (const r of rooms) { const a = Math.abs(G.area(r.pts)); if (!best || a > best.a) best = { r, a }; }
        if (best) {
          let c = G.centroid(best.r.pts);
          if (!G.inPoly(c, best.r.pts)) { const b = G.bbox(best.r.pts); c = [b.x0 + 60, b.y0 + 60]; }
          // pasitraukiame nuo baldų centro į tuščią vietą
          const bb = G.bbox(best.r.pts);
          x = c[0]; y = c[1];
          yaw = bb.w > bb.h ? 0 : -Math.PI / 2;
          // atsitraukiame link kambario krašto, kad matytųsi daugiau
          const back = yaw === 0 ? [-1, 0] : [0, 1];
          const span = (yaw === 0 ? bb.w : bb.h) * 0.3;
          const cand = [x + back[0] * span, y + back[1] * span];
          if (G.inPoly(cand, best.r.pts)) { x = cand[0]; y = cand[1]; }
        } else {
          const d = p.openings.find((o) => o.kind === 'door' && o.level === level) || p.openings.find((o) => o.kind === 'door');
          const b = this._bbox();
          if (level !== 0 && b && isFinite(b.x0)) { x = (b.x0 + b.x1) / 2; y = (b.y0 + b.y1) / 2; yaw = -Math.PI / 2; this.walk.empty = true; } // kritikas 3 (2): tuščias rūsys / aukštas – namo pėdsako viduryje (ne žemėje už namo)
          else if (d) { x = d.x; y = d.y + 150; yaw = -Math.PI / 2; }
          else { x = (b.x0 + b.x1) / 2; y = b.y1 + 300; }
        }
      }
      else {
        // kritikas 3 (5): figūrėlė pastatyta prie sienos – pradinė kryptis į kambario vidų (į centrą), ne į sieną
        const rIn = p.rooms.find((r) => r.level === level && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && G.inPoly([x, y], r.pts));
        if (rIn) {
          let c = G.centroid(rIn.pts);
          if (!G.inPoly(c, rIn.pts)) { const b = G.bbox(rIn.pts); c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; }
          if (Math.hypot(c[0] - x, c[1] - y) > 40) yaw = Math.atan2(c[1] - y, c[0] - x);
        }
      }
      const w = this.walk;
      [x, y] = this._collide(x, y, level);
      w.x = x; w.y = y; w.level = level; w.yaw = yaw; w.pitch = -0.05;
      w.body = yaw; w.vx = w.vy = w.spd = 0; w.turn = null; if (this.third) this.third.piv = null;
      w.fy = this._floorAt(x, y, level).y; w.tfy = null;
      w.lastEmit = 0; w.placed = true; w.path = null;
      if (this.mode !== 'walk') this.setMode('walk');
      this._emitWalk(true);
      this.dirty = true;
    }
    /** V10: lauko durys aukšte → { x, y, yaw }: taškas ~0,9 m į vidų nuo durų, žvilgsnis į to kambario centrą. */
    _entrance(level, rooms) {
      try {
        const g = N.levelGeom(this.p, level);
        const doors = g.openings.filter((at) => at.o.kind === 'door' && at.wall && at.wall.ext);
        for (const at of doors) {
          const w = at.wall, L = G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
          for (const sg of [1, -1]) {
            const q = [c[0] - u[1] * sg * 90, c[1] + u[0] * sg * 90];
            const r = rooms.find((rr) => G.inPoly(q, rr.pts));
            if (!r) continue;
            let cc = G.centroid(r.pts); if (!G.inPoly(cc, r.pts)) cc = q;
            const yaw = Math.hypot(cc[0] - q[0], cc[1] - q[1]) > 60 ? Math.atan2(cc[1] - q[1], cc[0] - q[0]) : Math.atan2(q[1] - c[1], q[0] - c[0]);
            return { x: q[0], y: q[1], yaw };
          }
        }
      } catch (e) { console.warn('entrance', e); }
      return null;
    }
    _emitWalk(force) {
      const now = performance.now(), w = this.walk;
      if (!force && now - w.lastEmit < 100) return;
      w.lastEmit = now;
      if (this.opts.onWalk) { try { this.opts.onWalk(w.x, w.y, w.level, w.yaw); } catch (e) { console.error(e); } }
    }
    /** Pėdos atramos aukštis (m) taške: kaip _floorAt, bet laiptuose – pakopos paviršius (laiptuotas, ne nuožulnus). Figūros pėdoms (J8). */
    treadY(x, y, level) {
      const p = this.p;
      for (const li of [level, level - 1]) {
        const wd = this.wd && this.wd.get(li);
        if (!wd || !N.getLevel(p, li)) continue;
        for (const it of wd.stairs) {
          const t = stairProgress(it, [x, y]);
          if (t == null) continue;
          const z = M(N.levelZ(p, li)), up = N.getLevel(p, li + 1);
          const rise = up ? M(N.levelZ(p, li + 1)) - z : M(N.getLevel(p, li).height + N.getLevel(p, li).slab);
          const g = N.stairGeom ? N.stairGeom(it, p) : null;
          const n = g && g.n ? g.n : Math.max(3, Math.round(rise / 0.175));
          return z + (t <= 0 ? 0 : Math.min(n, Math.floor(t * n) + 1)) * (rise / n); // 3D pakopa i – atkarpoje [i/n, (i+1)/n], aukštyje (i+1)·h
        }
      }
      return this._floorAt(x, y, level).y;
    }
    /** Grindų aukštis (m) ir galimas aukšto pasikeitimas taške. */
    _floorAt(x, y, level) {
      const p = this.p;
      const z = M(N.levelZ(p, level));
      const wd = this.wd && this.wd.get(level);
      // laiptai aukštyn iš šio aukšto
      if (wd) for (const it of wd.stairs) {
        const t = stairProgress(it, [x, y]);
        if (t == null) continue;
        const up = N.getLevel(p, level + 1);
        const rise = up ? M(N.levelZ(p, level + 1)) - z : M(N.getLevel(p, level).height + N.getLevel(p, level).slab);
        if (t > 0.85 && up) return { y: z + t * rise, level: level + 1 };
        return { y: z + t * rise, level };
      }
      // laiptai žemyn (esame viršutiniame aukšte virš angos)
      const wl = this.wd && this.wd.get(level - 1);
      if (wl) for (const it of wl.stairs) {
        const t = stairProgress(it, [x, y]);
        if (t == null) continue;
        const z1 = M(N.levelZ(p, level - 1));
        const rise = z - z1;
        if (t < 0.75) return { y: z1 + t * rise, level: level - 1 };
        return { y: z1 + t * rise, level };
      }
      if (level === 0 && wd) {
        const inside = wd.loops.some((lp) => G.inPoly([x, y], lp)) || wd.rooms.some((r) => G.inPoly([x, y], r.pts));
        if (!inside) {
          const z = p.rooms.find((r) => r.level === 0 && N.isOutdoor(r) && G.inPoly([x, y], r.pts));
          if (z && (z.type === 'terrace')) return { y: M(terraceTopCm(p, z)), level };
          return { y: GY(p, x, y), level };
        }
      }
      return { y: z, level };
    }
    _collide(x, y, level) {
      const wd = this.wd && this.wd.get(level);
      if (!wd) return [x, y];
      const R = 28; // G3: akys / kamera ~0,3 m nuo sienos (28 cm – kad praeitų ir 60 cm durys)
      for (let k = 0; k < 3; k++) {
        for (const b of wd.boxes || []) { const q = boxPush(b, x, y, 20); if (q) { x = q[0]; y = q[1]; } }
        for (const s of wd.segs) {
          const pr = G.proj(s.a, s.b, [x, y]);
          const lim = s.r + R;
          if (pr.d < lim) {
            const q = pr.q;
            let dx = x - q[0], dy = y - q[1];
            let L = Math.hypot(dx, dy);
            if (L < 1e-6) { dx = -(s.b[1] - s.a[1]); dy = s.b[0] - s.a[0]; L = Math.hypot(dx, dy) || 1; }
            x = q[0] + (dx / L) * lim; y = q[1] + (dy / L) * lim;
          }
        }
      }
      return [x, y];
    }
    /** Ar judėjimo klavišas laikomas: paspaustas dabar arba trumpas paspaudimas (≤ 0,25 s) dar „tęsiasi“ – U6: trumpi paspaudimai irgi duoda žingsnį. */
    _key(code) { const w = this.walk; return w.keys.has(code) || (w.tap && w.tap[code] > 0); }
    /** (e) Judėjimas kaip GTA/RDR: greitis su inercija (pagreitis / stabdymas), trečiu asmeniu – kryptis pagal kamerą, kūnas sklandžiai
        sukasi į judėjimo kryptį; pirmu asmeniu – kūnas = žvilgsnis. w.vx, w.vy (cm/s), w.spd, w.body – figūrai (e2-figura.js). */
    _walkStep(dt) {
      const w = this.walk, K = (c) => this._key(c);
      let f = 0, s = 0;
      if (K('KeyW') || K('ArrowUp')) f += 1;
      if (K('KeyS') || K('ArrowDown')) f -= 1;
      if (K('KeyD')) s += 1;
      if (K('KeyA')) s -= 1;
      if (K('ArrowLeft')) w.yaw -= 1.8 * dt;
      if (K('ArrowRight')) w.yaw += 1.8 * dt;
      let moved = K('ArrowLeft') || K('ArrowRight');
      const third = this.camType === 'third';
      if (w.vx == null) { w.vx = 0; w.vy = 0; w.spd = 0; }
      if (w.body == null) w.body = w.yaw;
      const lv0 = w.level, x0 = w.x, y0 = w.y;
      if (f || s) {
        w.path = null; // klavišai nutraukia „spustelėk ir eik“
        const run = w.keys.has('ShiftLeft') || w.keys.has('ShiftRight');
        const vmax = run ? 400 : 150, L = Math.hypot(f, s);
        const fx = Math.cos(w.yaw), fy = Math.sin(w.yaw), rx = -fy, ry = fx; // dešinė (plano y žemyn)
        const tx = ((fx * f + rx * s) / L) * vmax, ty = ((fy * f + ry * s) / L) * vmax;
        // pagreitis: ~0,2 s iki ėjimo greičio, ~0,35 s iki bėgimo; staigus apsisukimas – greičiau (stabdymas + pagreitis)
        const acc = (run ? 1100 : 800) * dt, dvx = tx - w.vx, dvy = ty - w.vy, dl = Math.hypot(dvx, dvy);
        if (dl <= acc) { w.vx = tx; w.vy = ty; } else { w.vx += (dvx / dl) * acc; w.vy += (dvy / dl) * acc; }
        w.lastIn = performance.now();
      } else if (w.spd > 0.5) {
        const dec = 700 * dt, v = Math.hypot(w.vx, w.vy), k = v > dec ? (v - dec) / v : 0; // ~0,2 s sustojimas (nebe „įkalta“)
        w.vx *= k; w.vy *= k;
      } else { w.vx = 0; w.vy = 0; }
      if (Math.hypot(w.vx, w.vy) > 0.5) {
        const ex = w.x, ey = w.y;
        this._walkTry(w.x + w.vx * dt, w.y + w.vy * dt);
        // atsitrenkus į sieną greitis lieka tik palei sieną (nebūna „įsibėgėjimo į sieną“)
        if (dt > 0) { const gx = (w.x - ex) / dt, gy = (w.y - ey) / dt; if (Math.hypot(gx, gy) < Math.hypot(w.vx, w.vy) * 0.98) { w.vx = gx; w.vy = gy; } }
        moved = true;
      } else if (w.path) moved = this._pathStep(dt) || moved;
      w.spd = dt > 0 ? Math.hypot(w.x - x0, w.y - y0) / dt : 0;
      // kūno kryptis: trečiu asmeniu – į judėjimo kryptį (sklandžiai), pirmu – kaip žvilgsnis
      if (third) {
        if (w.spd > 15) {
          const mv = Math.atan2(w.y - y0, w.x - x0);
          let da = mv - w.body; da = Math.atan2(Math.sin(da), Math.cos(da));
          w.body += da * (1 - Math.exp(-dt * (w.spd > 250 ? 7 : 10)));
          moved = true;
        }
      } else w.body = w.yaw;
      const tf = w.tfy != null ? w.tfy : this._floorAt(w.x, w.y, w.level).y;
      if (Math.abs(tf - w.fy) > 0.001) { w.fy += (tf - w.fy) * Math.min(1, dt * 12); moved = true; }
      else w.fy = tf;
      if (w.level > lv0) this._stairTop(); // J5: užlipus – žvilgsnis į laisvą pusę, ne į sieną
      if (w.turn) { // J5: švelnus pasukimas (≈ 0,6 s); pajudinus pelę – nutraukiamas
        let da = w.turn.to - w.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
        w.turn.left -= dt; // modelio laiku – ir lėtuose kadruose pasisuka iki galo
        if (Math.abs(da) < 0.01 || w.turn.left <= 0) { if (w.turn.left <= 0) w.yaw = w.turn.to; w.turn = null; }
        else { w.yaw += da * (1 - Math.exp(-dt * 6)); moved = true; }
      }
      // (e) trečiu asmeniu: einant kamera pamažu grįžta už nugaros (jei pele nesukta ~1,2 s ir einama ne link kameros)
      if (third && w.spd > 60 && performance.now() - (w.lookT || 0) > 1200) {
        let da = w.body - w.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 2.2) { w.yaw += da * (1 - Math.exp(-dt * 1.3)); moved = true; }
      }
      if (w.tap) for (const k in w.tap) if (w.tap[k] > 0) w.tap[k] -= dt; // trumpo paspaudimo „likutis“ – modelio laiku (ir lėtuose kadruose)
      this._stuckCheck(dt, f || s);
      if (moved) this._emitWalk(false);
      return moved;
    }
    /** J5: laiptų viršuje – jei priekyje < 1,2 m laisvos vietos, žvilgsnis sklandžiai pasukamas į laisviausią kryptį (arčiausiai dabartinės). */
    _stairTop() {
      const w = this.walk, R = 26;
      // vertinama nuo laiptų viršutinio galo (ne nuo vietos, kur pasikeitė aukštas – ji dar laiptuose)
      let o = [w.x, w.y];
      const wl = this.wd && this.wd.get(w.level - 1);
      const st = wl && wl.stairs.find((it) => stairProgress(it, [w.x, w.y]) != null);
      const sp = st && N.stairWorldPath ? N.stairWorldPath(st) : null;
      if (sp && sp.length >= 2) o = sp[sp.length - 1];
      const free = (a, d) => this._clearPath(o, [o[0] + Math.cos(a) * d, o[1] + Math.sin(a) * d], w.level, R);
      const reach = (a) => { let d = 0; while (d < 320 && free(a, d + 20)) d += 20; return d; };
      if (reach(w.yaw) >= 200) return;
      // laisviausia kryptis (iki 3,2 m), mažesnis posūkis – geriau
      let best = null;
      for (let i = -8; i < 8; i++) {
        const a = w.yaw + i * (Math.PI / 8), r = reach(a), sc = r - 25 * Math.abs(i);
        if (r >= 120 && (!best || sc > best.sc)) best = { a, sc };
      }
      if (best) w.turn = { to: best.a, left: 0.9 };
    }
    /** J3: įstrigimas – stovima sienoje, ore (aukštesnio aukšto ne grindyse) ar ilgai neina pirmyn nors spaudžiama → automatiškai ištraukiama. */
    _stuckCheck(dt, input) {
      const w = this.walk, now = performance.now();
      if (now - (w.chkT || 0) < 250) return;
      w.chkT = now;
      const bad = this.walkBad();
      if (input) {
        const m = w.st0 ? Math.hypot(w.x - w.st0[0], w.y - w.st0[1]) : 99;
        if (!w.st0 || m > 25) { w.st0 = [w.x, w.y]; w.stT = now; }
      } else { w.st0 = null; }
      const jammed = input && w.st0 && now - w.stT > 2500 && this._onStairs(w.x, w.y, w.level); // laiptuose tarp turėklų
      if (bad || jammed) { w.badN = (w.badN || 0) + 1; if (w.badN >= 3) { w.badN = 0; w.st0 = null; this.walkFree(true); } }
      else w.badN = 0;
    }
    /** J3: ar figūrėlė netinkamoje vietoje: sienoje, ore (aukšte ne virš grindų / laiptų / terasos) – grąžina priežastį arba ''. */
    walkBad() {
      const w = this.walk, p = this.p;
      if (!p || !w.placed) return '';
      const c = this._collide(w.x, w.y, w.level);
      if (Math.hypot(c[0] - w.x, c[1] - w.y) > 8) return 'wall';
      if (w.level !== 0 && !this._insideAt(w.x, w.y, w.level) && !this._onStairs(w.x, w.y, w.level)) {
        const out = p.rooms.some((r) => r.level === w.level && N.isOutdoor(r) && r.pts && G.inPoly([w.x, w.y], r.pts));
        const empty = !p.rooms.some((r) => r.level === w.level && !N.isOutdoor(r));
        if (!out && !empty) return 'air';
      }
      return '';
    }
    /** J3 „Ištrauk mane“: artimiausia laisva grindų vieta (ne sienoje, ne laiptuose), kryptis išlaikoma. auto – iš _stuckCheck. */
    walkFree(auto) {
      const w = this.walk, p = this.p;
      if (!p || !w.placed) return false;
      const R = 30, li = w.level;
      const ok = (x, y) => {
        const c = this._collide(x, y, li);
        if (Math.hypot(c[0] - x, c[1] - y) > 0.5) return false;
        if (this._onStairs(x, y, li)) return false;
        return li === 0 ? true : this._insideAt(x, y, li) || p.rooms.some((r) => r.level === li && N.isOutdoor(r) && r.pts && G.inPoly([x, y], r.pts));
      };
      let got = null;
      for (let r = R; r <= 1500 && !got; r += 15) {
        const n = Math.max(8, Math.round((2 * Math.PI * r) / 30));
        for (let i = 0; i < n; i++) { const a = w.yaw + Math.PI + (i * 2 * Math.PI) / n, x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r; if (ok(x, y)) { got = [x, y]; break; } }
      }
      if (!got) { this.walkStart(undefined, undefined, li); return true; }
      w.x = got[0]; w.y = got[1]; w.vx = w.vy = 0; w.path = null; w.tfy = null;
      w.fy = this._floorAt(w.x, w.y, li).y;
      if (this.third) this.third.piv = null;
      this._emitWalk(true);
      this.dirty = true;
      if (this.opts.onFreed) { try { this.opts.onFreed(!!auto); } catch (e) { console.error(e); } }
      return true;
    }
    /** Vienas žingsnis į (nx, ny): slysta palei sienas (_collide), per aukšto laiptelio (> 60 cm) neleidžia. Grąžina, ar pajudėjo. */
    _walkTry(nx, ny) {
      const w = this.walk;
      [nx, ny] = this._collide(nx, ny, w.level);
      // V1: joks stūmimas (pvz. iš baldo prie sienos) negali perkelti per sienos ašį
      const wd = this.wd && this.wd.get(w.level);
      if (wd && wd.segs.some((sg) => segDist([w.x, w.y], [nx, ny], sg.a, sg.b) < 0.5)) return false;
      const fl = this._floorAt(nx, ny, w.level);
      if (fl.y - w.fy >= 0.6) return false;
      if (w.path && fl.level !== w.level) return false; // V3: maršrutu į kitą aukštą neužlipama netyčia
      const d = Math.hypot(nx - w.x, ny - w.y);
      w.x = nx; w.y = ny; w.level = fl.level; w.tfy = fl.y;
      return d > 0.05;
    }
    /** E2: „spustelėk ir eik“ – figūrėlė eina maršruto taškais (pro duris), sukasi eigos kryptimi; įstrigus – sustoja. */
    _pathStep(dt) {
      const w = this.walk, q = w.path[0];
      const dx = q[0] - w.x, dy = q[1] - w.y, d = Math.hypot(dx, dy);
      if (d < 6) { w.path.shift(); if (!w.path.length) w.path = null; return true; }
      let da = Math.atan2(dy, dx) - w.yaw;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      w.yaw += da * Math.min(1, dt * (this.camType === 'first' ? 4 : 7));
      const st = Math.min(d, 150 * dt), x0 = w.x, y0 = w.y;
      this._walkTry(w.x + (dx / d) * st, w.y + (dy / d) * st);
      const got = Math.hypot(w.x - x0, w.y - y0);
      w.stuck = got < st * 0.25 ? (w.stuck || 0) + dt : 0;
      if (w.stuck > 0.5) { w.path = null; w.stuck = 0; }
      return true;
    }
    /** Ar atkarpa a→b (cm) praeina pro sienas su atstumu R (durų tarpai – laisvi). */
    _clearPath(a, b, level, R) {
      const wd = this.wd && this.wd.get(level);
      if (!wd) return true;
      const x0 = Math.min(a[0], b[0]) - 80, x1 = Math.max(a[0], b[0]) + 80, y0 = Math.min(a[1], b[1]) - 80, y1 = Math.max(a[1], b[1]) + 80;
      for (const s of wd.segs) {
        if (Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[1], s.b[1]) < y0 || Math.min(s.a[1], s.b[1]) > y1) continue;
        if (segDist(a, b, s.a, s.b) < s.r + R) return false;
      }
      if (!this._noBox) for (const bx of wd.boxes || []) if (boxHit(bx, a, b, Math.min(R, 20) - 2)) return false;
      if (this._routing) for (const bx of wd.sboxes || []) if (boxHit(bx, a, b, 4)) return false;
      return true;
    }
    /** Maršrutas nuo figūrėlės iki taško (cm): tiesiai, o jei kelią pastoja siena – per durų taškus (Dijkstra). */
    _route(to) {
      const w = this.walk, li = w.level, R = 24;
      const from = [w.x, w.y];
      this._routing = !this._onStairs(w.x, w.y, li); // jau ant laiptų – laiptai ne kliūtis
      try { return this._routeIn(to, li, R, from); } finally { this._routing = false; }
    }
    _routeIn(to, li, R, from) {
      if (this._clearPath(from, to, li, R)) return [to];
      const wd = this.wd && this.wd.get(li);
      if (!wd || (!wd.doors.length && !(wd.boxes || []).length)) return [to];
      const nodes = [from, to], pair = [null, null];
      wd.doors.forEach((d, i) => { if (d.hw * 2 >= 2 * R + 8) d.p.forEach((q) => { nodes.push(q); pair.push(i); }); });
      // V4: baldų kampai (už kliūties ribos) – maršrutas aplenkia baldus
      for (const bx of wd.boxes || []) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const lx = sx * (bx.hw + 26), ly = sy * (bx.hd + 26), q = [bx.c[0] + lx * bx.u[0] - ly * bx.u[1], bx.c[1] + lx * bx.u[1] + ly * bx.u[0]];
        const cq = this._collide(q[0], q[1], li);
        if (Math.hypot(cq[0] - q[0], cq[1] - q[1]) < 1) { nodes.push(q); pair.push(null); }
      }
      const n = nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
      const edge = (i, j) => (pair[i] != null && pair[i] === pair[j]) || this._clearPath(nodes[i], nodes[j], li, R);
      dist[0] = 0;
      for (;;) {
        let u = -1;
        for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
        if (u < 0 || u === 1) break;
        done[u] = true;
        for (let v = 0; v < n; v++) {
          if (done[v] || v === u) continue;
          const c = dist[u] + G.dist(nodes[u], nodes[v]);
          if (c < dist[v] && edge(u, v)) { dist[v] = c; prev[v] = u; }
        }
      }
      if (prev[1] < 0) return [to];
      const out = [];
      for (let v = 1; v > 0; v = prev[v]) out.unshift(nodes[v]);
      return out;
    }
    /** Eiti į plano tašką (cm) dabartiniame aukšte. */
    walkTo(x, y) {
      if (this.mode !== 'walk' || !this.p) return null;
      const w = this.walk;
      const to = this._collide(x, y, w.level);
      w.path = this._route(to);
      w.stuck = 0;
      this.dirty = true;
      return w.path.slice();
    }
    /** E2: pirmu ar trečiu asmeniu spustelėjus grindis (ar žemę) – figūrėlė nueina ten; spustelėjus sieną ar daiktą – sustoja priešais. */
    _walkClick(e) {
      const h = this._ray(e, true);
      if (!h) return;
      const p = h.point.clone();
      let up = 1;
      if (h.face) { const nn = h.face.normal.clone().transformDirection(h.object.matrixWorld); up = nn.y; }
      let x = p.x * 100, y = p.z * 100;
      if (up < 0.7) { // siena ar daikto šonas – sustojama ~45 cm prieš jį (kameros pusėje)
        const c = this.cam.position, dx = c.x * 100 - x, dy = c.z * 100 - y, L = Math.hypot(dx, dy) || 1;
        x += (dx / L) * 45; y += (dy / L) * 45;
      }
      this.walkTo(x, y);
    }
    /** Vaikštant – kameros padėtis. Trečiu asmeniu (J2, d): sekimo taškas (galva) seka su vėlavimu, kamera atsitraukia iki norimo atstumo,
        bet ne per sienas, durų sąramas, lubas ir stogą (susiduriant pritraukiama iškart, atsitraukiama pamažu); pirmu asmeniu – akys + lengvas
        žingsnio siūbavimas. Grąžina true, jei kamera dar juda link tikslo (reikia kito kadro). */
    _applyWalkCam() {
      const w = this.walk;
      const H = this.userHeight / 100;
      const dt = N.clamp(this._dt || 0.016, 0.001, 0.1);
      // lubos ribojamos tik stovint ant aukšto grindų (ne laiptuose – ten kylama į kitą aukštą)
      const flat = !this._onStairs(w.x, w.y, w.level);
      const inside = flat && this._insideAt(w.x, w.y, w.level);
      const L = N.getLevel(this.p, w.level) || { height: 280 };
      const ceil = inside ? M(N.levelZ(this.p, w.level) + L.height) : Infinity;
      const c = this.cam;
      let busy = false;
      if (this.camType === 'third') {
        const t3 = this.third;
        const head = new T.Vector3(M(w.x), Math.min(w.fy + H * 0.88, ceil - 0.15), M(w.y));
        // sekimo taškas: horizontaliai beveik iškart (figūra neišbėga iš kadro), vertikaliai lėčiau (laiptai – be trūkčiojimo)
        if (!t3.piv || t3.piv.distanceTo(head) > 3) t3.piv = head.clone();
        const kh = 1 - Math.exp(-dt * 18), kv = 1 - Math.exp(-dt * 7);
        t3.piv.x += (head.x - t3.piv.x) * kh; t3.piv.z += (head.z - t3.piv.z) * kh; t3.piv.y += (head.y - t3.piv.y) * kv;
        if (t3.piv.distanceTo(head) > 0.004) busy = true;
        const piv = t3.piv;
        // kamera šiek tiek per petį (dešinėje), kad figūra neuždengtų vaizdo centro
        const el0 = N.clamp(0.3 - w.pitch, -0.15, 1.3);
        const want = t3.dist;
        const mk = (dy, de) => { const e = N.clamp(el0 + de, -0.15, 1.35), a = w.yaw + dy; return new T.Vector3(-Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)); };
        // (d) kaip GTA: jei už nugaros ankšta (< 1,2 m), kamera „nuslysta“ į šoną ar aukščiau, kur laisviau (sklandžiai, t3.off)
        let best = { dy: 0, de: 0, ok: this._thirdFree(piv, mk(0, 0), want, w.level) };
        if (best.ok < Math.min(1.2, want)) {
          for (const [dy, de] of [[0.4, 0], [-0.4, 0], [0, 0.45], [0.8, 0], [-0.8, 0], [0.45, 0.35], [-0.45, 0.35], [1.2, 0.2], [-1.2, 0.2]]) {
            const ok = this._thirdFree(piv, mk(dy, de), want, w.level), sc = ok - 0.35 * Math.abs(dy) - 0.2 * de;
            if (sc > best.ok - 0.35 * Math.abs(best.dy) - 0.2 * best.de + 0.15) best = { dy, de, ok };
          }
        }
        t3.off = t3.off || { dy: 0, de: 0 };
        const ko = 1 - Math.exp(-dt * 5);
        t3.off.dy += (best.dy - t3.off.dy) * ko; t3.off.de += (best.de - t3.off.de) * ko;
        if (Math.abs(best.dy - t3.off.dy) + Math.abs(best.de - t3.off.de) > 0.01) busy = true;
        const dir = mk(t3.off.dy, t3.off.de);
        const ok = this._thirdFree(piv, dir, want, w.level);
        // pritraukiama iškart (sienos nepereina), atsitraukiama pamažu (~0,4 s)
        if (ok < t3.cur) t3.cur = ok;
        else { t3.cur += (ok - t3.cur) * (1 - Math.exp(-dt * 4)); if (ok - t3.cur > 0.01) busy = true; }
        c.position.copy(piv).addScaledVector(dir, t3.cur);
        // vertikaliai: name – tarp grindų ir lubų, lauke – virš žemės
        const ci = flat && this._insideAt(c.position.x * 100, c.position.z * 100, w.level);
        const ceilC = M(N.levelZ(this.p, w.level) + L.height);
        if (ci) c.position.y = N.clamp(c.position.y, M(N.levelZ(this.p, w.level)) + 0.25, ceilC - 0.3);
        else if (w.level === 0) c.position.y = Math.max(c.position.y, GY(this.p, c.position.x * 100, c.position.z * 100) + 0.3);
        // labai arti (figūrėlė prie sienos) – žiūrima pro figūrėlę į priekį (ji tada permatoma, e2-figura.js)
        const near = N.clamp(1 - t3.cur / 0.6, 0, 1);
        // pritraukta kamera (durys, siauras holas) – žiūrima žemiau (į krūtinę), kad kadre liktų visas veikėjas, ne tik galva
        const tgt = piv.clone(); tgt.y -= 0.5 * N.clamp(1 - t3.cur / 1.8, 0, 1);
        c.lookAt(near > 0 ? tgt.add(new T.Vector3(Math.cos(w.yaw), -0.25, Math.sin(w.yaw)).multiplyScalar(near * 1.5 + 0.01)) : tgt);
      } else {
        // žingsnio siūbavimas: tik einant, ~1,5 cm (nekelia supimo)
        const sp = N.clamp((w.spd || 0) / 150, 0, 1.6);
        w.bob = (w.bob || 0) + dt * (sp > 0.05 ? 2 * Math.PI * (1.7 + sp * 0.6) : 0);
        const bob = sp > 0.05 ? Math.sin(w.bob * 2) * 0.008 * Math.min(1, sp) : 0;
        const eye = Math.min(w.fy + H * 0.93 + bob, ceil - 0.12);
        c.position.set(M(w.x), eye, M(w.y));
        const cp = Math.cos(w.pitch);
        c.lookAt(c.position.x + Math.cos(w.yaw) * cp, eye + Math.sin(w.pitch), c.position.z + Math.sin(w.yaw) * cp);
      }
      this.headLamp.position.copy(c.position);
      return busy;
    }
    /** V8: durys ėjimo režime – atsidaro priėjus (≤ 1,3 m), užsidaro nuėjus; E – atidaryti / uždaryti artimiausias (laikoma, kol nuspręsta kitaip). */
    _doorsTick(dt) {
      const ctx = this.ctx;
      if (!ctx) return;
      if (!ctx._doors) {
        ctx._doors = [];
        this.root.traverse((o) => { if (o.userData.doorPivot) { o.updateMatrixWorld(true); const p = new T.Vector3(); o.getWorldPosition(p); ctx._doors.push({ o, p, cur: 0, force: null }); } });
      }
      const walk = this.mode === 'walk' && this.walk.placed, w = this.walk;
      let moved = false;
      for (const d of ctx._doors) {
        const near = walk && Math.abs(d.p.y - w.fy) < 1.5 && Math.hypot(d.p.x * 100 - w.x, d.p.z * 100 - w.y) < 130;
        const want = !walk ? 0 : d.force != null ? d.force : near ? 1 : 0;
        if (Math.abs(want - d.cur) < 1e-3) continue;
        d.cur += Math.sign(want - d.cur) * Math.min(Math.abs(want - d.cur), dt * 2.2);
        const e = d.cur * d.cur * (3 - 2 * d.cur), pv = d.o.userData.doorPivot;
        d.o.rotation.y = pv.base + pv.dir * e * 1.45 * (1 - Math.min(1, Math.abs(pv.base) / 1.45));
        moved = true;
      }
      if (moved) this.dirty = true;
      else if (this._doorsMoved) this._shDirty = true; // judėjimas baigtas – šešėliai perpiešiami vieną kartą
      this._doorsMoved = moved;
    }
    doorToggle() {
      const ctx = this.ctx, w = this.walk;
      if (!ctx || !ctx._doors || this.mode !== 'walk') return false;
      let best = null;
      for (const d of ctx._doors) { const dd = Math.hypot(d.p.x * 100 - w.x, d.p.z * 100 - w.y); if (Math.abs(d.p.y - w.fy) < 1.5 && dd < 200 && (!best || dd < best.dd)) best = { d, dd }; }
      if (!best) return false;
      best.d.force = best.d.cur > 0.5 ? 0 : 1;
      this.dirty = true;
      return true;
    }
    /** (d) Trečiu asmeniu: kas ~0,1 s spinduliai kamera → galva / krūtinė. Užstojantis baldas (atskiras daiktas) tampa permatomas,
        užstojus sienai ar perdangai (sujungta geometrija) – _figOcc: figūros aura rodoma per sienas (e2-figura.js). */
    _occFade(now) {
      const fd = (this._fade = this._fade || { on: new Map(), mats: new Map(), t: 0 });
      const off = () => { for (const [o, m] of fd.on) o.material = m; fd.on.clear(); this._figOcc = false; };
      if (this.mode !== 'walk' || this.camType !== 'third' || !this.walk.placed) { if (fd.on.size || this._figOcc) { off(); this.dirty = true; } return; }
      if (now - fd.t < 100) return;
      fd.t = now;
      const w = this.walk, c = this.cam.position, rc = (this._rcO = this._rcO || new T.Raycaster());
      const H = this.userHeight / 100, want = new Set();
      let blocked = 0;
      for (const hh of [0.9, 0.55]) {
        const P = new T.Vector3(M(w.x), w.fy + H * hh, M(w.y)), d = P.clone().sub(c), L = d.length();
        if (L < 0.35) continue;
        rc.set(c, d.multiplyScalar(1 / L)); rc.far = L - 0.25;
        let hit = false;
        for (const h of rc.intersectObjects(this.root.children, true)) {
          let o = h.object, vis = true, item = null;
          while (o && o !== this.root) { if (!o.visible) { vis = false; break; } if (!item && ((o.userData.pick && o.userData.pick.kind === 'item') || (o.parent === this.root && o.userData.part === 'opening'))) item = o; o = o.parent; } // baldas ar durys / langas (atskiras objektas)
          if (!vis || h.object.isLine || h.object.isLineSegments || h.object.isPoints) continue;
          const m = h.object.material;
          if (m && m.transparent && m.opacity < 0.6 && !fd.on.has(h.object)) continue;
          if (item) { item.traverse((q) => { if (q.isMesh) want.add(q); }); continue; }
          hit = true; break;
        }
        if (hit) blocked++;
      }
      const occ = blocked > 0;
      let ch = occ !== !!this._figOcc;
      this._figOcc = occ;
      for (const [o, m] of fd.on) if (!want.has(o)) { o.material = m; fd.on.delete(o); ch = true; }
      for (const o of want) {
        if (fd.on.has(o) || Array.isArray(o.material) || !o.material) continue;
        const m0 = o.material;
        let fm = fd.mats.get(m0);
        if (!fm) { fm = m0.clone(); fm.transparent = true; fm.opacity = 0.22; fm.depthWrite = false; fm.userData.cached = true; fd.mats.set(m0, fm); }
        fd.on.set(o, m0); o.material = fm; ch = true;
      }
      if (ch) this.dirty = true;
    }
    /** Ar plano taškas (cm) – ant laiptų (šio aukšto ar iš apačios kylančių). */
    _onStairs(x, y, level) {
      for (const li of [level, level - 1]) {
        const wd = this.wd && this.wd.get(li);
        if (wd && wd.stairs.some((it) => stairProgress(it, [x, y]) != null)) return true;
      }
      return false;
    }
    /** Ar plano taškas (cm) – namo viduje (aukšto kontūre ar kambaryje). */
    _insideAt(x, y, level) {
      const wd = this.wd && this.wd.get(level);
      if (!wd) return false;
      return wd.loops.some((lp) => G.inPoly([x, y], lp)) || wd.rooms.some((r) => !N.isOutdoor(r) && G.inPoly([x, y], r.pts));
    }
    /** Trečio asmens kamera: kiek toli (m) nuo galvos kryptimi dir galima atsitraukti, nepereinant sienų (aukšto atkarpos) ir stogo. */
    _thirdFree(head, dir, want, level) {
      const R = 22, steps = Math.max(4, Math.ceil(want / 0.05));
      const hx = head.x * 100, hz = head.z * 100;
      const L = Math.hypot(dir.x, dir.z);
      let best = want;
      if (L > 1e-4) {
        const end = [hx + dir.x * want * 100, hz + dir.z * want * 100];
        const wd = this.wd && this.wd.get(level);
        if (wd) {
          const x0 = Math.min(hx, end[0]) - 60, x1 = Math.max(hx, end[0]) + 60, y0 = Math.min(hz, end[1]) - 60, y1 = Math.max(hz, end[1]) + 60;
          const segs = wd.segs.filter((s) => !(Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[1], s.b[1]) < y0 || Math.min(s.a[1], s.b[1]) > y1));
          // žingsnis 5 cm < sienos storis + 2R – sienos „peršokti“ negalima
          const heads = (wd.heads || []).filter((s) => !(Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[1], s.b[1]) < y0 || Math.min(s.a[1], s.b[1]) > y1));
          for (let i = 1; i <= steps && (segs.length || heads.length); i++) {
            const t = (want * i) / steps, q = [hx + dir.x * t * 100, hz + dir.z * t * 100], qy = head.y + dir.y * t;
            // J2: pro duris – tik žemiau sąramos (su 0,25 m atsarga), aukščiau – siena virš durų
            if (segs.some((s) => G.proj(s.a, s.b, q).d < s.r + R) || heads.some((s) => qy > s.z - 0.25 && G.proj(s.a, s.b, q).d < s.r + R)) { best = (want * (i - 1)) / steps; break; }
          }
        }
      }
      // stogas ir perdangos – spindulys nuo galvos iki kameros
      const roof = this._roofMeshes();
      if (roof.length && best > 0.3) {
        const rc = (this._rc3 = this._rc3 || new T.Raycaster());
        rc.set(head, dir.clone().normalize()); rc.far = best + 0.3;
        const h = rc.intersectObjects(roof, false).find((x) => x.object.visible !== false);
        if (h) best = Math.max(0, h.distance - 0.3);
      }
      return Math.max(0, best);
    }
    _roofMeshes() {
      if (this._roofM && this._roofM.ctx === this.ctx) return this._roofM.list;
      const list = [];
      for (const o of this.root.children) {
        const ud = o.userData;
        if (ud.stage === 'roof' || ud.part === 'roof' || ud.part === 'exproof' || ud.part === 'slab' || ud.part === 'ceil') o.traverse((m) => { if (m.isMesh) list.push(m); });
      }
      this._roofM = { ctx: this.ctx, list };
      return list;
    }

    /* ---------- E2: kameros tipai, sklandūs perėjimai, išsaugoti vaizdai ---------- */
    /** 'top' – iš viršaus (orbitinė), 'third' – trečiu asmeniu (už figūrėlės), 'first' – pirmu asmeniu. Veikia lauke ir viduje. */
    setCamType(t, o = {}) {
      if (!['top', 'third', 'first'].includes(t)) return this.camType;
      const w = this.walk;
      const same = t === this.camType && (t === 'top') === (this.mode !== 'walk');
      if (same && t === 'top' && this.orbit.look) { // kritikas 2 (7): iš „Viduje“ akių lygio – atgal į vaizdą iš viršaus
        if (o.tween !== false) this._twStart(o.dur || 0.6);
        this.fitView();
        if (this.opts.onCamType) { try { this.opts.onCamType(this.camType); } catch (e) { console.error(e); } }
        return t;
      }
      if (same) return t;
      if (o.tween !== false) this._twStart(o.dur || 0.6);
      if (t === 'top') {
        const wasWalk = this.mode === 'walk';
        this.setMode('orbit');
        if (wasWalk && w.placed && o.center !== false) {
          const ob = this.orbit;
          ob.target.set(M(w.x), w.fy + 1, M(w.y));
          ob.theta = Math.atan2(-Math.cos(w.yaw), -Math.sin(w.yaw)); // žiūrima ta pačia kryptimi kaip figūrėlė
          ob.phi = 0.78; ob.radius = N.clamp(ob.radius, 9, 30);
          this._applyOrbit();
        }
      } else {
        const prev = this.camType;
        this.camType = t;
        if (this.mode !== 'walk') {
          this.setMode('walk');
          if (!w.placed || o.fresh || w.level !== this.focus) this.walkStart(o.x, o.y, o.level != null ? o.level : this.focus);
          else { [w.x, w.y] = this._collide(w.x, w.y, w.level); w.tfy = null; this._emitWalk(true); }
        } else if (prev !== t) {
          this.cam.fov = t === 'third' ? 58 : 70;
          this.cam.updateProjectionMatrix();
        }
        if (t === 'third') { this.third.cur = this.third.dist; this.third.piv = null; w.body = w.yaw; }
        this._applyWalkCam();
      }
      this.dirty = true;
      if (this.opts.onCamType) { try { this.opts.onCamType(this.camType); } catch (e) { console.error(e); } }
      return this.camType;
    }
    /** Sklandus kameros perėjimas: nuo dabartinės padėties iki naujos per dur s (be šuolių). */
    _twStart(dur) {
      if (!this.cam) return;
      this._tw = { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), fov: this.cam.fov, t0: performance.now(), dur: dur * 1000 };
    }
    _twApply(now) {
      const tw = this._tw, c = this.cam;
      if (tw.fov1 == null) tw.fov1 = c.fov;
      const k = N.clamp((now - tw.t0) / tw.dur, 0, 1);
      const e = k * k * (3 - 2 * k);
      c.fov = tw.fov + (tw.fov1 - tw.fov) * e;
      c.updateProjectionMatrix();
      if (k >= 1) { this._tw = null; return; }
      const q = c.quaternion.clone();
      c.position.lerpVectors(tw.p, c.position.clone(), e);
      c.quaternion.slerpQuaternions(tw.q, q, e);
      this.dirty = true;
    }
    /** Dabartinis vaizdas projektui (p.views): { name, type, pos: [x, y, h], target: [x, y, h], level } – plano cm, h – aukštis cm. */
    viewState(name) {
      const c = this.cam, w = this.walk;
      const cm = (v) => Math.round(v * 100);
      let tg;
      if (this.mode !== 'walk') tg = this.orbit.target;
      else if (this.camType === 'third') tg = new T.Vector3(M(w.x), w.fy + (this.userHeight / 100) * 0.88, M(w.y));
      else { const cp = Math.cos(w.pitch); tg = c.position.clone().add(new T.Vector3(Math.cos(w.yaw) * cp, Math.sin(w.pitch), Math.sin(w.yaw) * cp)); }
      const v = { name: name || '', type: this.camType, pos: [cm(c.position.x), cm(c.position.z), cm(c.position.y)], target: [cm(tg.x), cm(tg.z), cm(tg.y)] };
      if (this.mode === 'walk') v.level = w.level;
      return v;
    }
    /** Grįžti į išsaugotą vaizdą (sklandžiai). */
    goView(v) {
      if (!v || !Array.isArray(v.pos) || !Array.isArray(v.target)) return false;
      const P = new T.Vector3(M(v.pos[0]), M(v.pos[2]), M(v.pos[1])), Tg = new T.Vector3(M(v.target[0]), M(v.target[2]), M(v.target[1]));
      const type = ['top', 'third', 'first'].includes(v.type) ? v.type : 'top';
      if (type === 'top') {
        this._twStart(0.8);
        if (this.mode === 'walk') this.setCamType('top', { tween: false, center: false });
        this._lookOff();
        const o = this.orbit, d = P.clone().sub(Tg), r = d.length() || 10;
        o.target.copy(Tg); o.radius = r; o.phi = Math.acos(N.clamp(d.y / r, -1, 1)); o.theta = Math.atan2(d.x, d.z);
        this._applyOrbit();
      } else {
        const w = this.walk;
        const lv = v.level != null && N.getLevel(this.p, v.level) ? v.level : 0;
        const fx = type === 'third' ? Tg.x : P.x, fz = type === 'third' ? Tg.z : P.z;
        this._twStart(0.8);
        this.camType = type;
        if (this.mode !== 'walk') this.setMode('walk');
        else { this.cam.fov = type === 'third' ? 58 : 70; this.cam.updateProjectionMatrix(); }
        const dx = Tg.x - P.x, dy = Tg.y - P.y, dz = Tg.z - P.z;
        [w.x, w.y] = this._collide(fx * 100, fz * 100, lv);
        w.level = lv; w.yaw = Math.atan2(dz, dx); w.path = null; w.placed = true;
        const hd = Math.hypot(dx, dz);
        if (type === 'third') { const d = Math.hypot(dx, dy, dz); w.pitch = 0.3 - Math.atan2(-dy, hd); this.third.dist = N.clamp(d, 1.2, 8); this.third.cur = this.third.dist; }
        else w.pitch = N.clamp(Math.atan2(dy, hd), -1.2, 1.2);
        w.fy = this._floorAt(w.x, w.y, lv).y; w.tfy = null;
        this._applyWalkCam();
        this._emitWalk(true);
      }
      this.dirty = true;
      if (this.opts.onCamType) { try { this.opts.onCamType(this.camType); } catch (e) { console.error(e); } }
      return true;
    }

    /* ---------- Orbitinė kamera ---------- */
    _applyOrbit() {
      const o = this.orbit;
      o.phi = N.clamp(o.phi, 0.08, 1.52);
      o.radius = N.clamp(o.radius, o.look ? 0.4 : 2, 400);
      const sp = Math.sin(o.phi);
      this.cam.position.set(o.target.x + o.radius * sp * Math.sin(o.theta), o.target.y + o.radius * Math.cos(o.phi), o.target.z + o.radius * sp * Math.cos(o.theta));
      this.cam.lookAt(o.target);
    }
    fitView() {
      if (this.mode === 'walk') return;
      this._lookOff();
      const p = this.p;
      // tuščias projektas – rodome visą sklypą 3/4 kampu iš viršaus
      if (p && p.site && !p.rooms.some((r) => !N.isOutdoor(r) && r.pts.length >= 3)) {
        const s = p.site;
        const o = this.orbit;
        o.target.set(M(s.x + s.w / 2), 0, M(s.y + s.d / 2));
        o.theta = 0.62; o.phi = 0.92;
        const R = Math.hypot(M(s.w), M(s.d)) / 2;
        const fov = (this.cam.fov * Math.PI) / 180;
        const asp = Math.max(0.5, this.cam.aspect);
        o.radius = (R / Math.sin(fov / 2)) * (asp < 1 ? 1 / asp : 1) * 0.82;
        this._applyOrbit();
        this.dirty = true;
        return;
      }
      const b = this._bbox();
      const top = p ? Math.max(0, ...p.levels.map((l) => l.idx)) : 0;
      const H = p ? M(N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) + 2.5 : 6;
      const cx = M((b.x0 + b.x1) / 2), cz = M((b.y0 + b.y1) / 2);
      const R = Math.max(4, Math.hypot(M(b.w), M(b.h), H) / 2);
      const o = this.orbit;
      o.target.set(cx, Math.min(H * 0.35, 3), cz);
      o.theta = 0.62; o.phi = 1.08;
      // kritikas 2 (16): atvertas 2D langelis – kadruojama pagal likusią matomą 3D dalį (setFrame)
      const fs = this._fsOn(), kh = fs ? N.clamp(fs.h / fs.H, 0.22, 1) : 1; // kritikas 4: namas telpa laisvoje dalyje ir žemame ekrane (anksčiau ≥ 0,5 – 2D langelis dengė namo kampą)
      const fov = 2 * Math.atan(Math.tan((this.cam.fov * Math.PI) / 360) * kh);
      const asp = Math.max(fs ? 0.25 : 0.5, fs ? fs.w / Math.max(1, fs.h) : this.cam.aspect);
      o.radius = (R / Math.sin(fov / 2)) * (asp < 1 ? 1 / asp : 1) * 0.95;
      this._applyOrbit();
      this._fitPose = this._pose(); // kritikas 4: pasikeitus 2D langeliui (setFrame) kamera perkadruojama, jei vartotojas jos nejudino
      this.dirty = true;
    }
    _pose() { const o = this.orbit; return o && o.target ? [o.target.x, o.target.y, o.target.z, o.theta, o.phi, o.radius].map((v) => +(+v).toFixed(3)).join(',') : ''; }
    /** Ekrano taškas → NDC be 2D langelio poslinkio (raycast'ai sutampa su tuo, kas matoma ekrane). */
    _ndc(cx, cy, r) {
      const v = new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      const fs = this._fsOn();
      if (fs) { v.x -= (2 * fs.dx) / fs.W; v.y += (2 * fs.dy) / fs.H; }
      return v;
    }
    /** Kritikas 2 (16): laisva 3D dalis šalia 2D langelio – { dx, dy } (vaizdo centro poslinkis, px; + į dešinę / žemyn),
        { w, h } (laisvos dalies dydis), W, H – 3D drobės dydis (CSS px). null – be poslinkio. Taikoma tik orbitinei kamerai. */
    setFrame(f) {
      const ok = f && isFinite(f.dx) && isFinite(f.dy) && (Math.abs(f.dx) >= 1 || Math.abs(f.dy) >= 1);
      const nf = ok ? { dx: Math.round(f.dx), dy: Math.round(f.dy), w: Math.max(1, f.w), h: Math.max(1, f.h) } : null;
      const same = JSON.stringify(nf) === JSON.stringify(this._fs || null);
      this._fs = nf;
      if (!same) {
        this.dirty = true;
        // kritikas 4: 2D langelis atvertas / suskleistas / pakeistas, ekranas pakeistas – namas perkadruojamas, jei kamera tebėra „pritaikyta“
        if (this.mode === 'orbit' && !this.orbit.look && this._fitPose && this._fitPose === this._pose()) this.fitView();
      }
      return !same;
    }
    frame() { return this._fs ? Object.assign({}, this._fs) : null; }
    _fsOn() {
      const f = this._fs;
      if (!f || this.mode === 'walk' || this._busy) return null;
      const el = this.renderer && this.renderer.domElement, R = el && el.getBoundingClientRect();
      if (!R || !R.width || !R.height) return null;
      return { dx: f.dx, dy: f.dy, w: f.w, h: f.h, W: R.width, H: R.height };
    }
    /** Kritikas 2 (7): „Viduje“ – kamera kambaryje akių lygyje (orbitinė, tempiant – apsidairoma vietoje, ratukas – žengti pirmyn / atgal).
        r – kambarys, eye – akių aukštis virš grindų, cm (figūrėlės ūgis × 0,93). Grąžina true, jei kamera pastatyta. */
    insideView(r, eye) {
      const p = this.p;
      if (!p || !r || !r.pts || r.pts.length < 3) return false;
      if (this.mode === 'walk') this.setMode('orbit');
      const pts = r.pts;
      let c = N.labelPoint ? N.labelPoint(pts) : G.centroid(pts);
      if (!G.inPoly(c, pts)) c = G.centroid(pts);
      // kamera – kambario kampe (toliausia viršūnė, kurios link 0,7 / 0,55 / 0,4 kelio dar kambaryje), žvilgsnis – per kambarį
      const vs = pts.map((v) => [v, G.dist(v, c)]).sort((a, b) => b[1] - a[1]);
      let cam = null;
      for (const k of [0.7, 0.55, 0.4, 0.25]) {
        for (const [v] of vs) { const q = [c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k]; if (G.inPoly(q, pts)) { cam = q; break; } }
        if (cam) break;
      }
      if (!cam) cam = [c[0] + 1, c[1] + 1];
      const fy = this._floorAt ? this._floorAt(c[0], c[1], r.level).y : M(N.levelZ(p, r.level));
      const L = N.getLevel(p, r.level) || { height: 270 };
      const ey = fy + Math.min(N.clamp(eye || 167, 90, 215) / 100, M(L.height) - 0.25);
      const o = this.orbit;
      this._twStart(0.6);
      o.look = true;
      this._updateVisibility();
      o.target.set(M(c[0]), Math.max(fy + 0.6, ey - 0.45), M(c[1]));
      const d = new T.Vector3(M(cam[0]) - o.target.x, ey - o.target.y, M(cam[1]) - o.target.z), rr = Math.max(0.45, d.length());
      o.radius = rr; o.phi = Math.acos(N.clamp(d.y / rr, -1, 1)); o.theta = Math.atan2(d.x, d.z);
      if (this.cam.fov !== 60) { this.cam.fov = 60; this.cam.updateProjectionMatrix(); }
      this._applyOrbit();
      this.dirty = true;
      return true;
    }
    /** Išeinama iš „Viduje“ vaizdo: įprasta orbitinė kamera. */
    _lookOff() {
      const o = this.orbit;
      if (!o || !o.look) return;
      o.look = false;
      this._updateVisibility();
      if (this.mode !== 'walk' && this.cam.fov !== 42) { this.cam.fov = 42; this.cam.updateProjectionMatrix(); }
    }
    inside() { return !!(this.orbit && this.orbit.look); }

    /* ---------- Įvykiai ---------- */
    _bind() {
      const el = this.renderer.domElement;
      const st = { down: false, btn: 0, x: 0, y: 0, moved: 0 };
      this._h = {
        down: (e) => {
          el.focus();
          st.down = true; st.btn = e.button; st.x = e.clientX; st.y = e.clientY; st.moved = 0;
          st.pan = e.button === 2 || e.button === 1 || (e.button === 0 && (e.shiftKey || e.ctrlKey));
          try { el.setPointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
        },
        move: (e) => {
          if (!st.down) return;
          const dx = e.clientX - st.x, dy = e.clientY - st.y;
          st.x = e.clientX; st.y = e.clientY;
          st.moved += Math.abs(dx) + Math.abs(dy);
          if (this.mode === 'walk') {
            const w = this.walk;
            w.yaw += dx * 0.0045; w.pitch = N.clamp(w.pitch - dy * 0.0035, -1.2, 1.2);
            w.lookT = performance.now(); w.turn = null;
            this._emitWalk(false);
          } else if (st.pan) {
            const o = this.orbit;
            const s = (o.radius * 0.0016);
            const right = new T.Vector3().setFromMatrixColumn(this.cam.matrix, 0);
            const fwd = new T.Vector3(Math.sin(o.theta), 0, Math.cos(o.theta));
            o.target.addScaledVector(right, -dx * s).addScaledVector(fwd, -dy * s);
            this._applyOrbit();
          } else if (this.orbit.look) { // kritikas 2 (7): viduje – apsidairoma (kamera stovi, sukasi žvilgsnis)
            const o = this.orbit, c = this.cam.position.clone();
            o.theta -= dx * 0.0042; o.phi = N.clamp(o.phi - dy * 0.0035, 0.08, 1.52);
            const sp = Math.sin(o.phi);
            o.target.set(c.x - o.radius * sp * Math.sin(o.theta), c.y - o.radius * Math.cos(o.phi), c.z - o.radius * sp * Math.cos(o.theta));
            this._applyOrbit();
          } else {
            const o = this.orbit;
            o.theta -= dx * 0.0042; o.phi -= dy * 0.0035; // E1 (kritikas 19): ramesnis sukimas – 200 px ≈ 48° (buvo ≈ 69°)
            this._applyOrbit();
          }
          this.dirty = true;
        },
        up: (e) => {
          if (!st.down) return;
          st.down = false;
          try { el.releasePointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
          if (st.moved < 5 && e.button === 0) { if (this.mode === 'walk') this._walkClick(e); else this._pick(e); }
        },
        wheel: (e) => {
          if (this.mode === 'walk') {
            // E2: trečiu asmeniu ratukas – kameros atstumas nuo figūrėlės (1,2–8 m)
            if (this.camType !== 'third') return;
            e.preventDefault();
            const t3 = this.third;
            t3.dist = N.clamp(t3.dist * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 1.2, 8);
            this.dirty = true;
            return;
          }
          e.preventDefault();
          const o = this.orbit;
          const f = Math.exp((e.deltaY > 0 ? 1 : -1) * Math.min(0.25, Math.abs(e.deltaY) * 0.0015 + 0.05));
          // priartinimas link žymeklio
          const hit = f < 1 ? this._ray(e, true) : null;
          if (hit) o.target.lerp(hit.point, 1 - f);
          o.radius *= f;
          if (o.look && o.radius > 6) this._lookOff();
          this._applyOrbit();
          this.dirty = true;
        },
        dbl: (e) => {
          if (this.mode === 'walk') return;
          // E1.4 (KELIONE 6): dukart paspaudus daiktą – jis pažymimas, atsidaro jo skydelis ir jį galima judinti (N.MoveMode);
          // dukart paspaudus tuščią vietą ar žemę – kamera nukreipiama į tą tašką (kaip anksčiau)
          const pk = this.opts.onPick && N.MoveMode && !this._paint ? this._pickAt(e, true) : null;
          if (pk) { this.opts.onPick(pk); N.MoveMode.on(pk); return; }
          const hit = this._ray(e, true);
          if (hit) { this.orbit.target.copy(hit.point); this._applyOrbit(); this.dirty = true; }
        },
        ctx: (e) => e.preventDefault(),
        kd: (e) => {
          if (this.mode !== 'walk') return;
          const tg = e.target && e.target.tagName;
          if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
          if (e.code === 'KeyE') { if (this.doorToggle()) e.preventDefault(); return; } // V8: E – durys
          if (e.code === 'Escape' && (document.pointerLockElement === el || performance.now() - (this._plOff || 0) < 300)) return; // pirmas Esc – tik atlaisvina pelę
          if (e.code === 'Escape') {
            this.setCamType('top');
            if (this.opts.onExitWalk) this.opts.onExitWalk();
            return;
          }
          if (/^Key[WASD]$/.test(e.code) && e.isTrusted && !navigator.webdriver && this.mouseLook !== false && document.pointerLockElement !== el && el.requestPointerLock && !this._plAsked) { // automatiniuose testuose (webdriver) pelė neužrakinama
            this._plAsked = true; // vieną kartą per ėjimą (Esc atlaisvinus – vėl prašoma tik paspaudus kamerą)
            try { const r = el.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) { /* nepalaikoma – dairomasi tempiant */ }
          }
          if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) { const w = this.walk; if (!w.keys.has(e.code)) { w.tap = w.tap || {}; w.tap[e.code] = 0.25; } w.keys.add(e.code); e.preventDefault(); }
        },
        ku: (e) => this.walk.keys.delete(e.code),
        // V7: vaikštant pradėjus eiti klavišais – pelė valdo kamerą be mygtuko (rodyklės užrakinimas); Esc – atlaisvinti, antras Esc – baigti
        plMove: (e) => {
          if (this.mode !== 'walk' || document.pointerLockElement !== el) return;
          const w = this.walk;
          w.yaw += (e.movementX || 0) * 0.0025; w.pitch = N.clamp(w.pitch - (e.movementY || 0) * 0.002, -1.2, 1.2);
          w.lookT = performance.now(); w.turn = null;
          this.dirty = true; this._emitWalk(false);
        },
        blur: () => this.walk.keys.clear(),
      };
      el.addEventListener('pointerdown', this._h.down);
      el.addEventListener('pointermove', this._h.move);
      el.addEventListener('mousemove', this._h.plMove);
      el.addEventListener('pointerup', this._h.up);
      el.addEventListener('pointercancel', this._h.up);
      el.addEventListener('wheel', this._h.wheel, { passive: false });
      el.addEventListener('dblclick', this._h.dbl);
      el.addEventListener('contextmenu', this._h.ctx);
      window.addEventListener('keydown', this._h.kd);
      window.addEventListener('keyup', this._h.ku);
      window.addEventListener('blur', this._h.blur);
      document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== el) this._plOff = performance.now(); });
    }
    _ray(e, any) {
      const el = this.renderer.domElement;
      const r = el.getBoundingClientRect();
      const v = this._ndc(e.clientX, e.clientY, r);
      const rc = (this._rc = this._rc || new T.Raycaster());
      rc.setFromCamera(v, this.cam);
      const objs = this.root.children.filter((o) => o.visible);
      const hits = rc.intersectObjects(objs, true);
      for (const h of hits) {
        let o = h.object, vis = true;
        while (o && o !== this.root) { if (!o.visible) { vis = false; break; } o = o.parent; }
        if (!vis) continue;
        if (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5 && !any) continue;
        return h;
      }
      return null;
    }
    /** E1.4 (KELIONE 6, kritikas 8): vienas paspaudimas nieko nepažymi (pvz. lubinio šviestuvo) – daiktas pažymimas dukart paspaudus;
        paspaudus tuščią vietą (dangų, žemę) pažymėjimas nuimamas. Dažymo režime paspaudimas dažo (f-edit.js). */
    _pick(e) {
      if (this.opts.onPick && !this._pickAt(e) && N.App && N.App.sel) this.opts.onPick(null);
    }
    /** Kas po žymekliu: { kind, id } (baldas, kambarys, anga, sija…) arba null. exact – siena pažymima pati (savo aukšte), ne patalpa už jos. */
    _pickAt(e, exact) {
      const hits = (() => {
        const el = this.renderer.domElement;
        const r = el.getBoundingClientRect();
        const v = this._ndc(e.clientX, e.clientY, r);
        const rc = (this._rc = this._rc || new T.Raycaster());
        rc.setFromCamera(v, this.cam);
        return rc.intersectObjects(this.root.children.filter((o) => o.visible), true);
      })();
      let sel = null;
      for (const h of hits) {
        let o = h.object, pk = null, vis = true;
        while (o && o !== this.root) { if (!o.visible) vis = false; if (!pk && o.userData.pick) pk = o.userData.pick; o = o.parent; }
        if (!vis) continue;
        const mat = h.object.material;
        if (mat && mat.transparent && mat.opacity < 0.35 && !pk) continue;
        if (!pk) { if (h.object.userData.stage === 'ground') { sel = null; break; } continue; }
        if (pk.kind === 'wallbatch') sel = exact ? this._wallSel(h, pk.level) : this._wallAt(h, pk.level);
        else if (h.object.isInstancedMesh && h.object.userData.instIds && h.instanceId != null) sel = { kind: 'item', id: h.object.userData.instIds[h.instanceId] };
        else if (pk.kind === 'roof' || pk.kind === 'facadeZone') sel = Object.assign({}, pk); // X: c-roof.js / fasado tinkleliai su userData.pick { kind: 'roof', id } arba { kind: 'facadeZone', key, role, level }
        else sel = { kind: pk.kind, id: pk.id };
        if (sel) break;
      }
      return sel;
    }
    /** Siena po žymekliu: { kind:'wall', key, wall, level } (iš patalpų kraštų) arba { kind:'fwall', id, level } (pertvara). */
    _wallSel(h, li) {
      const p = this.p, pt = [h.point.x * 100, h.point.z * 100];
      let best = null;
      for (const w of N.levelGeom(p, li).walls) { const pr = G.proj(w.a, w.b, pt); if (!best || pr.d < best.d) best = { d: pr.d, w }; }
      if (!best) return null;
      return best.w.derived ? { kind: 'wall', key: N.wallKey(best.w), wall: best.w, level: li } : { kind: 'fwall', id: best.w.id, level: li };
    }
    _wallAt(h, li) {
      const p = this.p;
      const pt = [h.point.x * 100, h.point.z * 100];
      const g = N.levelGeom(p, li);
      let best = null;
      for (const w of g.walls) { const pr = G.proj(w.a, w.b, pt); if (!best || pr.d < best.d) best = { d: pr.d, w }; }
      if (!best) return null;
      if (!best.w.derived) return { kind: 'fwall', id: best.w.id };
      // atvaizduojamos sienos (iš patalpų) – grąžiname patalpą, į kurią žiūri kamera
      const cam = [this.cam.position.x * 100, this.cam.position.z * 100];
      const dx = cam[0] - pt[0], dy = cam[1] - pt[1], L = Math.hypot(dx, dy) || 1;
      const q = [pt[0] + (dx / L) * (best.w.t / 2 + 20), pt[1] + (dy / L) * (best.w.t / 2 + 20)];
      const r = p.rooms.find((r) => r.level === li && G.inPoly(q, r.pts));
      return r ? { kind: 'room', id: r.id } : null;
    }

    /* ---------- Atvaizdavimas ---------- */
    _tick() {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this._t) / 1000);
      this._t = now;
      if (this._busy) return;
      if (this.mode === 'walk') {
        // V9: judėjimas pastoviais žingsniais (≤ 50 ms) – ir lėtuose kadruose (iki 0,5 s) nueinama tiek pat, kiek realiu laiku
        const rdt = Math.min(1, (now - (this._tW || now)) / 1000 || dt);
        this._tW = now;
        this._dt = Math.min(0.1, rdt);
        let mv = false;
        for (let rem = rdt; rem > 1e-4; rem -= 0.05) mv = this._walkStep(Math.min(0.05, rem)) || mv;
        if (mv) this.dirty = true;
        if ((this.dirty || this._tw || this._camBusy) && this._applyWalkCam()) { this._camBusy = true; this.dirty = true; } else this._camBusy = false;
        this._occFade(now);
        this._doorsTick(this._dt || dt);
      } else { if (this._tw) this._applyOrbit(); if (this._fade && (this._fade.on.size || this._figOcc)) this._occFade(now); if (this.ctx && this.ctx._doors) this._doorsTick(dt); }
      if (this._tw) this._twApply(now);
      if (this._pbrV !== PBR_V) { this._pbrV = PBR_V; this.dirty = true; } // a-pbr.js: baigta foninė tekstūra
      if (this._ftSync) this._ftPoll();
      if (this._lampBusy) this.dirty = true; // šviestuvų stiprumas dar keičiasi
      if (!this.dirty || this._compiling || this._hold) return; // a-pbr.js: kol kompiliuojama – ankstesnis kadras; _hold – PDF vaizdų serija (tarpinių kadrų nereikia)
      this.dirty = false;
      if (this.lampLights.length && now - (this._lampT || 0) > 250) { this._lampT = now; this._assignLamps(); }
      if (this.lampLights.length && this._lampLerp(dt)) this._lampBusy = true; else this._lampBusy = false;
      this.sky.position.copy(this.cam.position);
      PBR_LOOP = true;
      const tf = performance.now();
      const fig = this._figPre ? this._figPre() : null; // E2: figūrėlė (e2-figura.js) – tik šiame kadre, ne nuotraukose ir video
      const fs = this._fsOn(); // kritikas 2 (16): atvertas 2D langelis – namas likusios 3D dalies centre (tik šiame kadre)
      if (fs) { const c = this.renderer.domElement; this.cam.setViewOffset(c.width, c.height, -fs.dx * c.width / fs.W, -fs.dy * c.height / fs.H, c.width, c.height); }
      try { if (this._renderMain) this._renderMain(); else this.renderer.render(this.scene, this.cam); } finally { PBR_LOOP = false; if (fig) this.scene.remove(fig); if (fs) this.cam.clearViewOffset(); }
      this._ftMark(tf);
    }
    /** Pasyvus spartos matas (nuotraukos trukmės įverčiui): įprasto kadro trukmė iki GPU pabaigos, matuojama WebGL2 „fence“
        žyme be laukimo – papildomų kadrų ir sustingimo nėra (anksčiau benchRasterAsync piešė 4 kadrus atidarius langą). */
    _ftMark(t0) {
      const gl = this.renderer.getContext();
      if (this._ftSync || typeof gl.fenceSync !== 'function' || (this._ftN || 0) >= 24) return;
      this._ftSync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      this._ftT0 = t0;
      gl.flush();
    }
    _ftPoll() {
      const gl = this.renderer.getContext(), st = gl.getSyncParameter(this._ftSync, gl.SYNC_STATUS);
      const ms = performance.now() - this._ftT0;
      if (st !== gl.SIGNALED && ms < 20000) return;
      gl.deleteSync(this._ftSync);
      this._ftSync = null;
      this._ftN = (this._ftN || 0) + 1;
      // pirmieji kadrai dar kompiliuoja šešėliuokles / įkelia tekstūras – imamas mažiausias iš vėlesnių
      if (this._ftN > 2 && st === gl.SIGNALED) {
        const c = this.renderer.domElement, k = Math.sqrt((640 * 360) / Math.max(1, c.width * c.height));
        this._ftBest = Math.min(this._ftBest || Infinity, ms * k);
      }
    }
    resize() {
      const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
      this.renderer.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
      this.dirty = true;
      this._tick();
    }
    snapshot(w, h) {
      const r = this.renderer;
      const old = new T.Vector2();
      r.getSize(old);
      const pr = r.getPixelRatio();
      const asp = this.cam.aspect;
      if (w && h) { r.setPixelRatio(1); r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
      if (this.mode === 'walk') this._applyWalkCam();
      this.sky.position.copy(this.cam.position);
      r.render(this.scene, this.cam);
      const url = r.domElement.toDataURL('image/png');
      if (w && h) { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); this.cam.aspect = asp; this.cam.updateProjectionMatrix(); }
      this.dirty = true;
      return url;
    }
    /* ---------- Paros laikas ir naktinės šviesos ---------- */
    /** {hour 0–24, month 1–12, north – plano šiaurės kryptis, laipsniai pagal laikrodžio rodyklę nuo plano viršaus}. */
    setDaylight(o = {}) {
      const d = this.daylight;
      if (o.hour != null && isFinite(o.hour)) d.hour = N.clamp(+o.hour, 0, 24);
      if (o.month != null && isFinite(o.month)) d.month = N.clamp(Math.round(+o.month), 1, 12);
      if (o.north != null && isFinite(o.north)) d.north = ((+o.north % 360) + 360) % 360;
      const sp = (this.sunPos = solarPos(d.hour, d.month));
      const ls = (this.ls = lightState(sp.alt));
      // kryptis į saulę; kai saulė nusileido – silpna mėnulio šviesa iš kitos pusės
      const moon = sp.alt < -1.5;
      this._moon = moon;
      const alt = moon ? 38 : Math.max(sp.alt, 1.2), az = moon ? (sp.az + 180) % 360 : sp.az;
      const beta = (az + d.north) * D2R, a = alt * D2R;
      this.sunDir.set(Math.cos(a) * Math.sin(beta), Math.sin(a), -Math.cos(a) * Math.cos(beta)).normalize();
      this.sun.color.copy(ls.sunC);
      this.sun.intensity = moon ? 0.8 * ls.night : ls.sunI;
      const u = this.sky.material.uniforms;
      u.top.value = ls.top; u.hor.value = ls.hor; u.gnd.value = ls.gnd;
      u.sunDir.value.copy(this.sunDir);
      u.sunCol.value.copy(moon ? new T.Color('#dfe6ff') : ls.sunC);
      u.sunDisc.value = moon ? 2.5 * ls.night : 40 * smooth(-1.5, 1, sp.alt);
      u.glow.value = moon ? 0.12 : (0.55 + 1.6 * ls.gold) * (1 - ls.night);
      u.clouds.value = d.clouds != null ? d.clouds : 0.55;
      u.night.value = ls.night;
      this.scene.fog.color.copy(ls.hor);
      this.scene.background.copy(ls.hor);
      this.hemi.color.copy(ls.hemiS);
      this.hemi.groundColor.copy(ls.hemiG);
      this._applyLight();
      this._envFor(ls);
      if (this.p) this._fitSun();
      this._setNight(ls.night);
      this.dirty = true;
      return { alt: sp.alt, az: sp.az, night: ls.night };
    }
    /** Kryptis į saulę (3D) duotam laikui, nekeičiant scenos. */
    sunVector(hour, month, north = this.daylight.north) {
      const sp = solarPos(hour, month);
      const beta = (sp.az + north) * D2R, a = sp.alt * D2R;
      return { alt: sp.alt, az: sp.az, v: new T.Vector3(Math.cos(a) * Math.sin(beta), Math.sin(a), -Math.cos(a) * Math.cos(beta)) };
    }
    /** Geriausia valanda nuotraukai: 'day' – saulė aukštai, 'golden' – žemai (rytas arba vakaras); saulė iš kameros pusės, ~40° kampu. */
    bestHour(kind, month) {
      const c = this.cam.position;
      const t = this.mode === 'walk' ? c.clone().add(new T.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion)) : this.orbit.target;
      const back = new T.Vector2(c.x - t.x, c.z - t.z);
      if (back.lengthSq() < 1e-6) back.set(0, 1);
      back.normalize();
      let best = null;
      for (let h = 4; h <= 23.5; h += 0.25) {
        const sv = this.sunVector(h, month);
        const ok = kind === 'golden' ? sv.alt > 5 && sv.alt < 15 : sv.alt > 28;
        if (!ok) continue;
        const sh = new T.Vector2(sv.v.x, sv.v.z).normalize();
        const ang = Math.acos(N.clamp(sh.dot(back), -1, 1));
        const score = Math.cos(Math.abs(ang - 40 * D2R)) + (kind === 'golden' ? -Math.abs(sv.alt - 9) * 0.01 : sv.alt * 0.002);
        if (!best || score > best.s) best = { s: score, h };
      }
      if (best) return best.h;
      return kind === 'golden' ? 19.5 : 13;
    }
    getDaylight() { return Object.assign({}, this.daylight, this.sunPos || {}, { night: this.ls ? this.ls.night : 0 }); }
    _applyLight() {
      const ls = this.ls || lightState(40);
      const walk = this.mode === 'walk';
      this.hemi.intensity = ls.hemiI * (walk ? 0.86 : 1);
      this.renderer.toneMappingExposure = (walk ? 0.85 + 0.35 * ls.night : 1.0 + 0.3 * ls.night) * this._toneK();
      this.dirty = true;
    }
    /** Tonų atvaizdavimo režimas ('neutral' | 'agx' | 'aces') ir ekspozicijos pataisa EV (REN-01, REN-02). */
    setTone(mode, ev) {
      if (mode != null) this.toneMode = N.TONE_MODES.includes(mode) ? mode : 'neutral';
      if (ev != null && isFinite(ev)) this.ev = N.clamp(+ev, -3, 3);
      this.renderer.toneMapping = toneModeOf(this.toneMode || N.View3D.toneMode);
      this._applyLight();
    }
    getTone() { return { mode: this.toneMode || N.View3D.toneMode || 'neutral', ev: this.ev || 0 }; }
    _toneK() { return toneBase(this.toneMode || N.View3D.toneMode || 'neutral') * Math.pow(2, this.ev || 0); }
    /** Paskutinio vaizdo tiesinė (HDR) kopija: tonų atvaizdavimas ir EV keičiami be perrenderinimo (retone). */
    _keepHdr(tex, W, H, u, exp) {
      const r = this.renderer;
      this.dropPhotoHdr();
      const rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false });
      const m = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }', uniforms: { t: { value: tex } }, depthTest: false, depthWrite: false });
      m.toneMapped = false;
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene();
      q.frustumCulled = false; sc.add(q);
      const prev = r.getRenderTarget();
      r.setRenderTarget(rt); r.render(sc, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(prev);
      m.dispose(); q.geometry.dispose();
      this._hdr = { rt, W, H, vig: u.vig.value, sharp: u.sharp.value, exp };
    }
    dropPhotoHdr() { if (this._hdr) { this._hdr.rt.dispose(); this._hdr = null; } }
    /** Tas pats paskutinis vaizdas kitu tonų režimu / EV – tik baigiamasis apdorojimas, be perrenderinimo (REN-02).
        o: {mode, ev, quality}. Grąžina JPEG dataURL arba null, jei vaizdo nėra. */
    retone(o = {}) {
      const h = this._hdr;
      if (!h || this._busy) return null;
      const r = this.renderer;
      const mode = N.TONE_MODES.includes(o.mode) ? o.mode : this.getTone().mode;
      const ev = o.ev != null && isFinite(o.ev) ? N.clamp(+o.ev, -3, 3) : this.getTone().ev;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio(), tm0 = r.toneMapping, ex0 = r.toneMappingExposure;
      const m = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, uniforms: { tAcc: { value: h.rt.texture }, vig: { value: h.vig }, sharp: { value: h.sharp }, res: { value: new T.Vector2(h.W, h.H) } } });
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene();
      q.frustumCulled = false; sc.add(q);
      try {
        r.toneMapping = toneModeOf(mode);
        r.toneMappingExposure = h.exp * toneBase(mode) * Math.pow(2, ev);
        r.setPixelRatio(1); r.setSize(h.W, h.H, false); r.setRenderTarget(null);
        r.render(sc, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1));
        return r.domElement.toDataURL('image/jpeg', o.quality || 0.93);
      } finally {
        r.toneMapping = tm0; r.toneMappingExposure = ex0;
        r.setPixelRatio(oldPR); r.setSize(oldSize.x, oldSize.y, false);
        m.dispose(); q.geometry.dispose();
        this.dirty = true;
      }
    }
    /** Aukšta 3D kokybė: skenuotos (nuotraukinės) PBR medžiagos ir 3D peržiūroje (įkeliamos tik įjungus, a-scan.js). */
    setHighQuality(on) {
      this.hq = !!on;
      if (this.hq && typeof scanPBR === 'function') return scanPBR().then((n) => { this.dirty = true; return n; });
      return Promise.resolve(0);
    }
    /** Aplinkos atspindžiai (stiklas, metalas) – iš to paties dangaus. */
    _envFor(ls) {
      const key = [ls.top, ls.hor, ls.gnd].map((c) => c.getHexString()).join('') + this.sunDir.toArray().map((v) => v.toFixed(2)).join();
      if (key === this._envKey) return;
      this._envKey = key;
      const gen = () => {
        this._envT = 0;
        try {
          const es = new T.Scene();
          const em = skyMaterial();
          const su = this.sky.material.uniforms;
          for (const k of ['sunDir', 'sunCol', 'sunDisc', 'glow', 'clouds', 'night']) em.uniforms[k].value = su[k].value.clone ? su[k].value.clone() : su[k].value;
          em.uniforms.top.value = ls.top.clone().lerp(new T.Color('#c4ccd4'), 0.35 * (1 - ls.night));
          em.uniforms.hor.value = ls.hor.clone();
          em.uniforms.gnd.value = ls.gnd.clone();
          const mesh = new T.Mesh(new T.SphereGeometry(50, 32, 16), em);
          es.add(mesh);
          this._pm = this._pm || new T.PMREMGenerator(this.renderer);
          const rt = this._pm.fromScene(es, 0.04);
          if (this.envRT) this.envRT.dispose();
          this.envRT = rt;
          this.scene.environment = rt.texture;
          mesh.geometry.dispose(); em.dispose();
          this.dirty = true;
        } catch (e) { console.warn('PMREM', e); }
      };
      clearTimeout(this._envT);
      if (this._busy || !this._envOnce) { this._envOnce = true; gen(); } else this._envT = setTimeout(gen, 90);
    }
    _collectLamps() {
      const p = this.p, out = [];
      if (!p) { this.lamps = out; return; }
      const lit = new Set();
      for (const it of p.items) {
        const def = N.ITEMS[it.cat];
        // interjero katalogo šviestuvai (ik* modeliai): def.lamp = { kind, lm, K, W, beam } – rūšis, galia ir spalva iš N.IK (interjeras.md)
        const kind = def && (LAMP_MODELS[def.model] || (def.lamp && N.IK && N.IK.LAMP_KIND && N.IK.LAMP_KIND[def.lamp.kind]));
        if (!kind) continue;
        const lo = def.lamp && N.IK && N.IK.lampOf ? N.IK.lampOf(it) : null;
        const L = N.getLevel(p, it.level);
        if (!L) continue;
        const z0 = M(N.levelZ(p, it.level));
        const h = M(it.h || def.h || 100);
        const y = kind === 'ceil' ? z0 + M(L.height) - 0.4 : kind === 'floor' ? z0 + h - 0.25 : GY(p, it.x, it.y) + h - 0.08;
        const room = p.rooms.find((r) => r.level === it.level && G.inPoly([it.x, it.y], r.pts));
        if (room && kind !== 'out') lit.add(room.id);
        out.push({ x: M(it.x), y, z: M(it.y), level: it.level, kind, power: def.lamp ? Math.max(0.6, def.lamp.lm / 300) : kind === 'out' ? 2.5 : kind === 'floor' ? 3 : 5, color: (lo && lo.color) || null });
      }
      // kambariai be šviestuvų – numanomas lubinis šviestuvas
      for (const r of p.rooms) {
        if (N.isOutdoor(r) || lit.has(r.id) || r.pts.length < 3) continue;
        const L = N.getLevel(p, r.level);
        if (!L) continue;
        let c = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
        if (!G.inPoly(c, r.pts)) c = G.centroid(r.pts);
        const a = Math.abs(G.area(r.pts)) / 1e4;
        out.push({ x: M(c[0]), y: M(N.levelZ(p, r.level)) + M(L.height) - 0.35, z: M(c[1]), level: r.level, kind: 'virt', power: N.clamp(1.5 + a * 0.18, 2, 7) });
      }
      this.spills = [];
      try { this._extLamps(out); } catch (e) { console.warn('Lauko šviestuvai', e); }
      this.lamps = out;
      this._setNight(this._night || 0);
    }
    /** Sieniniai šviestuvai prie lauko durų ir šilta šviesa pro langus ant terasos (žemiausias antžeminis aukštas). */
    _extLamps(out) {
      const p = this.p;
      if (this._fixG) { this.scene.remove(this._fixG); this._fixG.traverse((o) => o.isMesh && o.geometry.dispose()); this._fixG = null; }
      const lvls = p.levels.filter((l) => l.idx >= 0).map((l) => l.idx).sort((a, b) => a - b);
      if (!lvls.length) return;
      const li = lvls[0];
      const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      if (!rooms.length) return;
      const inside = (q) => rooms.some((r) => G.inPoly(q, r.pts));
      const g = N.levelGeom(p, li), z0 = N.levelZ(p, li);
      if (!this._fixMats) {
        this._fixMats = { body: new T.MeshStandardMaterial({ color: '#2b2d31', roughness: 0.5, metalness: 0.3 }), glow: new T.MeshStandardMaterial({ color: '#f3efe6', emissive: new T.Color('#ffd59e'), emissiveIntensity: 0, roughness: 0.4 }) };
      }
      const fg = new T.Group();
      fg.userData.part = 'extlamp';
      let doors = 0;
      for (const at of g.openings) {
        const o = at.o, w = at.wall;
        if (!o || !w) continue;
        const Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
        const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
        const off = w.t / 2 + 15;
        const ip = inside([c[0] + n[0] * off, c[1] + n[1] * off]), inn = inside([c[0] - n[0] * off, c[1] - n[1] * off]);
        if (ip === inn) continue;
        const s = ip ? -1 : 1; // n·s rodo į lauką
        const nx = n[0] * s, ny = n[1] * s;
        const face = w.t / 2;
        if (o.kind === 'door' && doors < 6) {
          // šviestuvas durų rankenos pusėje, ~2,1 m aukštyje (jei vietos nėra – kitoje pusėje)
          let side = o.w / 2 + 30;
          if (at.along + side > Lw - 15) side = -side;
          const lx = c[0] + u[0] * side, ly = c[1] + u[1] * side;
          const y = M(z0 + (o.sill || 0) + Math.min((o.h || 210) + 25, 240));
          const bx = new T.Mesh(new T.BoxGeometry(0.11, 0.22, 0.09), this._fixMats.body);
          const gl = new T.Mesh(new T.BoxGeometry(0.075, 0.15, 0.012), this._fixMats.glow);
          const yaw = Math.atan2(nx, ny);
          bx.position.set(M(lx + nx * (face + 4.5)), y, M(ly + ny * (face + 4.5)));
          gl.position.set(M(lx + nx * (face + 9.2)), y, M(ly + ny * (face + 9.2)));
          bx.rotation.y = gl.rotation.y = yaw;
          fg.add(bx, gl);
          out.push({ x: M(lx + nx * (face + 16)), y: y - 0.12, z: M(ly + ny * (face + 16)), level: li, kind: 'wall', power: 3.5 });
          doors++;
        }
        const glassy = o.kind === 'window' ? (o.h || 0) >= 90 : (o.w || 0) >= 120;
        if (glassy) {
          const y = M(z0 + (o.sill || 0) + (o.h || 120) * 0.62);
          this.spills.push({ x: M(c[0] + nx * (face + 6)), y, z: M(c[1] + ny * (face + 6)), nx, nz: ny, a: (o.w * o.h) / 1e4, door: o.kind === 'door' });
        }
      }
      if (fg.children.length) { this._fixG = fg; this.scene.add(fg); }
    }
    _setNight(n) {
      this._night = n;
      const need = n > 0.12 && this.lamps.length > 0;
      if (need && !this.lampLights.length) {
        for (let i = 0; i < MAX_LAMPS; i++) {
          const L = new T.PointLight('#ffcf98', 0, 9, 2);
          this.scene.add(L);
          this.lampLights.push(L);
        }
        // šviesa pro langus ant terasos ir žolės
        this.spillLights = [];
        for (let i = 0; i < 4; i++) {
          const S = new T.SpotLight('#ffbf82', 0, 8, 1.05, 0.85, 2);
          this.scene.add(S, S.target);
          this.spillLights.push(S);
        }
      } else if (!need && this.lampLights.length) {
        this.lampLights.forEach((L) => { this.scene.remove(L); L.dispose(); });
        this.lampLights = [];
        (this.spillLights || []).forEach((S) => { this.scene.remove(S, S.target); S.dispose(); });
        this.spillLights = [];
      }
      if (this.lampLights.length) this._assignLamps();
      this._nightMats();
    }
    /** Realias šviesas gauna arčiausiai kameros esantys šviestuvai (šviesų skaičius pastovus – nėra šeiderių perkompiliavimo). */
    /** Šviestuvų stiprumo perėjimas (~0,25 s) – grąžina, ar dar keičiasi. */
    _lampLerp(dt) {
      let ch = false;
      for (const L of this.lampLights) {
        const t = L.userData.tgt;
        if (t == null || Math.abs(L.intensity - t) < 1e-3) continue;
        L.intensity += (t - L.intensity) * Math.min(1, dt / 0.25);
        if (Math.abs(L.intensity - t) < 1e-3) L.intensity = t;
        ch = true;
      }
      return ch;
    }
    _assignLamps() {
      const n = this._night || 0;
      const c = this.cam.position;
      const cut = this.cutaway && this.mode !== 'walk';
      const st = this.stage;
      const furnOk = !st || (st.done && st.done.has('furniture'));
      const walkLv = this.mode === 'walk' ? this.walk.level : null;
      // iš lauko (be pjūvio) vidaus šviesos nesimato – jas atstoja šviečiantys langai; kitaip šviesa prasiskverbtų pro sienas
      const outside = this.mode !== 'walk' && !cut;
      const vis = this.lamps.filter((l) => (l.kind === 'wall' || furnOk) && (outside ? l.kind === 'out' || l.kind === 'wall' : !(cut && l.level > this.focus)));
      const d2 = (l) => (l.x - c.x) ** 2 + (l.y - c.y) ** 2 * 4 + (l.z - c.z) ** 2 + (walkLv != null && l.level !== walkLv && l.kind !== 'out' ? 400 : 0);
      vis.sort((a, b) => d2(a) - d2(b));
      this.lampLights.forEach((L, i) => {
        const l = vis[i];
        // I prašymas: šviesos nešokinėja – stiprumas keičiamas sklandžiai (_lampLerp), kitam šviestuvui slotas įsižiebia nuo 0
        if (!l) { L.userData.tgt = 0; return; }
        if (L.userData.lamp !== l) { if (L.userData.lamp) L.intensity = 0; L.userData.lamp = l; if (L.castShadow) L.shadow.needsUpdate = true; }
        L.position.set(l.x, l.y, l.z);
        L.userData.tgt = l.power * n;
        L.color.set(l.color || '#ffcf98');
        L.distance = l.kind === 'out' || l.kind === 'wall' ? 7 : 8;
      });
      // pro langus krintanti šviesa – tik žiūrint iš lauko (viduje ją atstoja tikri šviestuvai)
      const sp = outside && n > 0.05 && furnOk ? (this.spills || []).slice().sort((a, b) => ((a.x - c.x) ** 2 + (a.z - c.z) ** 2) / a.a - ((b.x - c.x) ** 2 + (b.z - c.z) ** 2) / b.a) : [];
      (this.spillLights || []).forEach((S, i) => {
        const w = sp[i];
        if (!w) { S.intensity = 0; return; }
        S.position.set(w.x, w.y, w.z);
        S.target.position.set(w.x + w.nx * 2.2, w.y - 2.2, w.z + w.nz * 2.2);
        S.target.updateMatrixWorld();
        S.intensity = N.clamp(w.a, 0.8, 4) * 3.2 * n;
      });
    }
    /** Naktį langai šviečia iš lauko, šviestuvų kaitinimo dalys ryškesnės. */
    _nightMats() {
      if (!this.ctx) return;
      const n = this._night || 0;
      const walk = this.mode === 'walk';
      const glass = MATS.glass();
      if (!this._litGlass) { this._litGlass = glass.clone(); this._litGlass.emissive = new T.Color('#ffbd70'); }
      const lg = this._litGlass;
      if (this._fixMats) this._fixMats.glow.emissiveIntensity = 0.02 + 5 * n;
      lg.emissiveIntensity = 0.75 * n;
      lg.opacity = 0.3 + 0.45 * n;
      const useLit = n > 0.05 && !walk;
      this.root.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m === glass || m === lg) {
          let q = o, inOpen = false;
          while (q && q !== this.root) { if (q.userData.part === 'opening') { inOpen = true; break; } q = q.parent; }
          if (inOpen) o.material = useLit ? lg : glass;
          return;
        }
        if (m && m.emissive && m.userData.cached && (m.userData.ei0 != null || m.emissiveIntensity > 0)) {
          if (m.userData.ei0 == null) m.userData.ei0 = m.emissiveIntensity;
          m.emissiveIntensity = m.userData.ei0 * (1 + 2.4 * n);
        }
      });
      this.dirty = true;
    }
    _shadowSize(s) {
      const sh = this.sun.shadow;
      if (sh.mapSize.x === s) return;
      sh.mapSize.set(s, s);
      if (sh.map) { sh.map.dispose(); sh.map = null; }
      sh.needsUpdate = true;
    }
    /** Greitas spartos matas: vidutinė vieno 640×360 kadro trukmė (ms) su dabartine scena, laukiant vaizdo plokštės. */
    benchRaster() {
      const r = this.renderer, W = 640, H = 360;
      const rt = new T.WebGLRenderTarget(W, H);
      const asp = this.cam.aspect, px = new Uint8Array(4);
      const loop0 = PBR_LOOP;
      try {
        // be tekstūrų užbaigimo (pbrFlush užtruktų sekundes) – spartai matuoti užtenka ir pakaitalų
        PBR_LOOP = true;
        this.cam.aspect = W / H; this.cam.updateProjectionMatrix();
        r.setRenderTarget(rt);
        r.render(this.scene, this.cam); r.readRenderTargetPixels(rt, 0, 0, 1, 1, px);
        // mažiausias iš 3 kadrų – pirmieji gali dar kompiliuoti šešėliuokles ar laukti kitų darbų
        let best = Infinity;
        for (let i = 0; i < 3; i++) { const t0 = performance.now(); r.render(this.scene, this.cam); r.readRenderTargetPixels(rt, 0, 0, 1, 1, px); best = Math.min(best, performance.now() - t0); }
        this._rasterMs = best * 0.55; // tie patys vienetai kaip benchRasterAsync (kadras ekrane ≈ 0,55 atskiro taikinio)
      } finally {
        PBR_LOOP = loop0;
        r.setRenderTarget(null); rt.dispose();
        this.cam.aspect = asp; this.cam.updateProjectionMatrix();
        this.dirty = true;
      }
      return this._rasterMs;
    }
    /** Tas pats matas dalimis: po vieną kadrą kas ~40 ms, kad langas nesustingtų (pirmas – „apšilimas“, tada 3 matuojami). */
    benchRasterAsync() {
      // jau išmatuota pasyviai (_ftMark) – papildomų kadrų nereikia
      if (this._ftBest) { this._rasterMs = this._ftBest; return Promise.resolve(this._rasterMs); }
      if (this._benchP) return this._benchP;
      // matuojamas įprastas 3D vaizdo kadras ekrane (atskiras taikinys perkompiliuotų visas šešėliuokles). Laukiama ne
      // blokuojančiu readPixels, o WebGL2 „fence“ žymės – langas nestingsta. Trukmė perskaičiuojama į 640×360 atitikmenį.
      const r = this.renderer, gl = r.getContext();
      const fenceOk = typeof gl.fenceSync === 'function';
      let best = Infinity, i = 0;
      this._benchP = new Promise((res) => {
        const done = () => {
          const c = r.domElement, k = Math.sqrt((640 * 360) / Math.max(1, c.width * c.height));
          this._rasterMs = (isFinite(best) ? best : 1000) * k;
          this._benchP = null;
          res(this._rasterMs);
        };
        const step = () => {
          // kol fone ruošiamos tekstūros / šešėliuoklės (a-pbr.js) – palaukti: pirmas kadras jas įkeltų ir užtruktų
          if (this._busy || this._compiling) return setTimeout(step, 250);
          const loop0 = PBR_LOOP;
          let t0, sync = null;
          try {
            PBR_LOOP = true;
            r.setRenderTarget(null);
            t0 = performance.now();
            r.render(this.scene, this.cam);
            if (fenceOk) { sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
          } finally { PBR_LOOP = loop0; this.dirty = true; }
          const fin = () => {
            const ms = performance.now() - t0;
            if (i > 0) best = Math.min(best, ms);
            i++;
            if (i < 4) setTimeout(step, 40); else done();
          };
          if (!sync) return fin();
          const poll = () => {
            const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (st === gl.SIGNALED || performance.now() - t0 > 20000) { gl.deleteSync(sync); fin(); } else setTimeout(poll, 15);
          };
          poll();
        };
        setTimeout(step, 40);
      });
      return this._benchP;
    }
    static perf() { try { return JSON.parse(localStorage.getItem('namas.v3perf') || '{}') || {}; } catch (e) { return {}; } }
    /** Laiko įvertis (s) nuotraukai šiame kompiuteryje. kind 'pt' | 'fast'; o: {w,h,spp|frames,budget,minS}. Be matavimų – pagal benchRaster ir kalibravimą (docs/reports/renderis.md). */
    estimatePhoto(kind, o) {
      // be sinchroninio benchRaster (sustingdytų langą): jei sparta dar nežinoma ir nėra ankstesnių matavimų – null
      const P = N.View3D.perf()[kind], rm = this._rasterMs || this._ftBest || (P && P.raster);
      if (!rm) return null;
      // kalibravimas iš šio kompiuterio matavimų (SwiftShader, seimos-100): pikselių·mėginių/s × rastro ms ir paruošimo ms / rastro ms
      // (2026-12-14, C1b: perkalibruota pasyviam kadro matui _ftMark – SwiftShader, apkrova ~10: greitas 960×540×24 – 23 s,
      // PT 480×270×24 – 161 s, kadras 226 ms; senos konstantos 2,4e7 / 2,6e6 rodė 5 ir 1,7 karto per ilgą laiką)
      const K = { pt: { k: 4.7e6, prep: 44 }, fast: { k: 1.4e8, prep: 4 } }[kind];
      const sc = P && P.raster ? rm / P.raster : 1;
      const pxps = P ? P.pxps / sc : K.k / rm;
      // paruošimas (BVH, scena) daugiausia CPU darbas – bent ~3 s spindulių sekimui
      const prep = (P && P.prepMs != null ? P.prepMs * sc : Math.max(kind === 'pt' ? 3000 : 300, K.prep * rm)) / 1000;
      const n = kind === 'pt' ? o.spp : o.frames;
      let t = (n * o.w * o.h) / pxps;
      if (kind === 'pt' && o.budget) t = Math.min(t, Math.max(o.budget, Math.min(3 * o.budget, ((o.minS || 0) * o.w * o.h) / pxps)));
      return { seconds: prep + t, measured: !!P, spp: kind === 'pt' ? Math.min(n, Math.floor((t * pxps) / (o.w * o.h))) : n };
    }
    /** Išmatuota sparta (pikselių·mėginių per sekundę) – saugoma naršyklėje, kad nuotraukos lange būtų tikras laiko įvertis. */
    _perfSave(kind, x) {
      try {
        const all = N.View3D.perf();
        all[kind] = Object.assign(x, { raster: this._rasterMs || null, at: Date.now() });
        localStorage.setItem('namas.v3perf', JSON.stringify(all));
      } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ }
    }
    _fitSunAt(center, R) {
      const sun = this.sun, sc = sun.shadow.camera;
      sun.target.position.copy(center);
      sun.position.copy(center).addScaledVector(this.sunDir, R * 3);
      sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R;
      sc.near = 0.5; sc.far = R * 6;
      sc.updateProjectionMatrix();
      sun.shadow.needsUpdate = true;
    }

    /* ---------- Fotorealistinis vaizdas ---------- */
    /** Kaupiamasis atvaizdavimas iš dabartinės kameros. o: {w,h,frames,preset,ao,vignette,quality,onProgress,signal}. Grąžina JPEG dataURL. */
    async renderPhoto(o = {}) {
      if (this._busy) throw new Error('busy');
      if (o.scan !== false && typeof scanPBR === 'function') { try { await scanPBR(); } catch (e) { /* PBR medžiagų paruošimas neprivalomas – nuotrauka atvaizduojama su esamomis medžiagomis */ } }
      const r = this.renderer;
      const maxT = Math.min(r.capabilities.maxTextureSize || 4096, 8192);
      const W = Math.min(Math.round(o.w || 1920), maxT), H = Math.min(Math.round(o.h || 1080), maxT);
      const frames = Math.max(1, o.frames || (W * H > 4e6 ? 40 : 64));
      this._busy = true;
      const saved = Object.assign({}, this.daylight);
      const sun = this.sun;
      const oldMap = sun.shadow.mapSize.x;
      const rts = [];
      let quad = null, accMat = null, finMat = null;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
      const t0 = performance.now();
      try {
        if (this.mode === 'walk') this._applyWalkCam(); else this._applyOrbit();
        if (o.preset && N.PHOTO_PRESETS[o.preset]) {
          const pr = N.PHOTO_PRESETS[o.preset];
          this.setDaylight({ hour: pr.auto ? this.bestHour(pr.auto, pr.month) : pr.hour, month: pr.month });
        }
        const cam = this.cam.clone();
        cam.aspect = W / H;
        cam.updateProjectionMatrix();
        // kitoks kraštinių santykis nei ekrane – išlaikome tą patį namo užpildymą
        if (this.mode !== 'walk') {
          const fA = (a) => (a < 1 ? 1 / a : 1);
          const k = fA(cam.aspect) / fA(Math.max(0.3, this.cam.aspect));
          if (Math.abs(k - 1) > 0.02) cam.position.sub(this.orbit.target).multiplyScalar(k).add(this.orbit.target);
        }
        if (this.lampLights.length) this._assignLamps();
        this._shadowSize(Math.min(o.shadow || 4096, maxT)); // o.shadow – mažesnis šešėlių žemėlapis laiko biudžetui (pdf-client.js)
        if (this.mode === 'walk') {
          const b = this._bbox();
          this._fitSunAt(new T.Vector3(M((b.x0 + b.x1) / 2), cam.position.y, M((b.y0 + b.y1) / 2)), Math.max(10, M(Math.max(b.w, b.h)) / 2 + 3));
        }
        const base = sun.position.clone().sub(sun.target.position);
        const dist = base.length();
        const dir0 = base.normalize();
        const uu = new T.Vector3().crossVectors(dir0, Math.abs(dir0.y) < 0.95 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize();
        const vv = new T.Vector3().crossVectors(dir0, uu);
        const mk = (depth) => {
          const t = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: depth, depthTexture: depth ? new T.DepthTexture(W, H) : null });
          rts.push(t);
          return t;
        };
        const fr = mk(true), acc = [mk(false), mk(false)];
        const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        accMat = new T.ShaderMaterial({
          vertexShader: QUAD_VS, fragmentShader: ACC_FS, depthTest: false, depthWrite: false,
          uniforms: {
            tColor: { value: fr.texture }, tDepth: { value: fr.depthTexture }, tPrev: { value: acc[0].texture },
            proj: { value: cam.projectionMatrix }, invProj: { value: cam.projectionMatrixInverse }, res: { value: new T.Vector2(W, H) },
            weight: { value: 1 }, frame: { value: 0 }, radius: { value: this.mode === 'walk' ? 0.55 : 1.1 }, strength: { value: 0.95 }, aoOn: { value: o.ao === false ? 0 : 1 }, dbg: { value: o.debug === 'ao' ? 1 : 0 },
          },
        });
        quad = new T.Mesh(new T.PlaneGeometry(2, 2), accMat);
        quad.frustumCulled = false;
        qs.add(quad);
        const cone = Math.tan(1.3 * D2R);
        for (let i = 0; i < frames; i++) {
          if (o.signal && o.signal.aborted) throw new Error('abort');
          cam.setViewOffset(W, H, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, W, H);
          const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * cone;
          const d = dir0.clone().addScaledVector(uu, Math.cos(a) * rr).addScaledVector(vv, Math.sin(a) * rr).normalize();
          sun.position.copy(sun.target.position).addScaledVector(d, dist);
          sun.shadow.needsUpdate = true;
          this.sky.position.copy(cam.position);
          r.setRenderTarget(fr);
          r.render(this.scene, cam);
          accMat.uniforms.tPrev.value = acc[0].texture;
          accMat.uniforms.weight.value = 1 / (i + 1);
          accMat.uniforms.frame.value = i;
          r.setRenderTarget(acc[1]);
          r.render(qs, qc);
          acc.reverse();
          if (o.onProgress) o.onProgress((i + 1) / frames);
          await sleep0();
        }
        r.setRenderTarget(null);
        finMat = new T.ShaderMaterial({
          vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false,
          uniforms: { tAcc: { value: acc[0].texture }, vig: { value: o.vignette != null ? o.vignette : 0.2 }, sharp: { value: 0.35 }, res: { value: new T.Vector2(W, H) } },
        });
        quad.material = finMat;
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        r.render(qs, qc);
        const url = r.domElement.toDataURL('image/jpeg', o.quality || 0.92);
        if (o.keepHdr !== false) this._keepHdr(acc[0].texture, W, H, finMat.uniforms, r.toneMappingExposure / this._toneK());
        this.lastRenderMs = performance.now() - t0;
        this._perfSave('fast', { pxps: (frames * W * H) / Math.max(0.05, this.lastRenderMs / 1000) });
        return url;
      } finally {
        r.setRenderTarget(null);
        rts.forEach((t) => t.dispose());
        if (quad) quad.geometry.dispose();
        if (accMat) accMat.dispose();
        if (finMat) finMat.dispose();
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        this._shadowSize(oldMap);
        this._busy = false;
        if (o.preset) this.setDaylight(saved);
        else this._fitSun();
        this.dirty = true;
      }
    }

    /* ---------- Kelių spindulių sekimas (path tracing) ---------- */
    canPathTrace() {
      const r = this.renderer;
      return !!(r.capabilities.isWebGL2 && r.extensions.has('EXT_color_buffer_float'));
    }
    /** Dangaus aplinkos žemėlapis su saulės disku: saulės energija normuota, kad apšvieta sutaptų su rasteriu. */
    _ptSky(PT, W = 1024, H = 512, noDisc = false) {
      const su = this.sky.material.uniforms;
      const U = { top: su.top.value, hor: su.hor.value, gnd: su.gnd.value, sunDir: su.sunDir.value, sunCol: su.sunCol.value, glow: su.glow.value, clouds: su.clouds.value, night: su.night.value };
      const tex = new PT.ProceduralEquirectTexture(W, H);
      const dir = new T.Vector3(), c = [0, 0, 0];
      tex.generationCallback = (polar, uv, coord, color) => {
        // tokia pati konvencija kaip bibliotekos equirectUvToDirection (x = sinφ·cosθ, z = sinφ·sinθ)
        const sp = Math.sin(polar.phi);
        dir.set(sp * Math.cos(polar.theta), Math.cos(polar.phi), sp * Math.sin(polar.theta));
        skyColJS(dir, U, c);
        color.setRGB(c[0], c[1], c[2]);
      };
      tex.update();
      // saulės (mėnulio) diskas – ~1,2° spindulio; šviesumas parenkamas pagal tikrąją saulės apšvietą
      const data = tex.image.data;
      const sunI = this.sun.intensity;
      const rad = 1.2 * D2R, cosR = Math.cos(rad);
      const sd = U.sunDir;
      if (sunI > 0.001 && !noDisc) {
        const cells = [];
        let solid = 0;
        for (let y = 0; y < H; y++) {
          const phi = (1 - (y + 0.5) / H) * Math.PI;
          const sinP = Math.sin(phi), cosP = Math.cos(phi);
          if (Math.abs(cosP - sd.y) > Math.sin(rad) + 0.02) continue;
          const dA = (2 * Math.PI / W) * (Math.PI / H) * sinP;
          for (let x = 0; x < W; x++) {
            const th = ((x + 0.5) / W - 0.5) * 2 * Math.PI;
            const dx = sinP * Math.cos(th), dz = sinP * Math.sin(th);
            if (dx * sd.x + cosP * sd.y + dz * sd.z >= cosR) { cells.push(y * W + x); solid += dA; }
          }
        }
        if (cells.length && solid > 0) {
          const L = sunI / solid;
          const col = this.sun.color;
          for (const i of cells) { data[i * 4] = col.r * L; data[i * 4 + 1] = col.g * L; data[i * 4 + 2] = col.b * L; }
        }
      }
      tex.needsUpdate = true;
      return tex;
    }
    /** Fotorealistinis vaizdas su netiesioginiu apšvietimu (GI). o: {w,h,maxSamples,maxSeconds,preset,onProgress({samples,max,preview}),signal,stopSignal}. */
    async renderPathTraced(o = {}) {
      if (this._busy) throw new Error('busy');
      if (!this.canPathTrace()) throw new Error('nopt');
      const PT = await N.View3D.loadPathTracer();
      // skenuotos PBR medžiagos (ambientCG) – įkeliamos tik dabar (a-scan.js)
      if (o.scan !== false && typeof scanPBR === 'function') { try { await scanPBR(); } catch (e) { /* PBR medžiagų paruošimas neprivalomas – nuotrauka atvaizduojama su esamomis medžiagomis */ } }
      const r = this.renderer;
      const W = Math.round(o.w || 1920), H = Math.round(o.h || 1080);
      const maxS = o.maxSamples || 400, maxT = (o.maxSeconds || 180) * 1000;
      this._busy = true;
      const saved = Object.assign({}, this.daylight);
      const restore = [];
      const temp = [];
      let pt = null, sky = null, qs = null, quad = null, finMat = null, aeRT = null, aeMat = null, dnz = null, curTex = null;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
      const t0 = performance.now();
      const setTmp = (obj, key, val) => { restore.push([obj, key, obj[key]]); obj[key] = val; };
      try {
        if (this.mode === 'walk') this._applyWalkCam(); else this._applyOrbit();
        if (o.preset && N.PHOTO_PRESETS[o.preset]) {
          const pr = N.PHOTO_PRESETS[o.preset];
          this.setDaylight({ hour: pr.auto ? this.bestHour(pr.auto, pr.month) : pr.hour, month: pr.month });
        }
        const walk = this.mode === 'walk';
        const cam = this.cam.clone();
        cam.aspect = W / H;
        cam.updateProjectionMatrix();
        if (!walk) {
          const fA = (a) => (a < 1 ? 1 / a : 1);
          const k = fA(cam.aspect) / fA(Math.max(0.3, this.cam.aspect));
          if (Math.abs(k - 1) > 0.02) cam.position.sub(this.orbit.target).multiplyScalar(k).add(this.orbit.target);
        }
        cam.updateMatrixWorld();
        // scena kelių spindulių sekimui: be rasterio pagalbinių šviesų ir dangaus sferos
        setTmp(this.sky, 'visible', false);
        setTmp(this.selGroup, 'visible', false);
        // saulė – tolimas plokščias šviestuvas su ~0,6° kampiniu spinduliu: švelnūs šešėlių kraštai, mažai triukšmo
        // mėnulis – taip pat tikras šviestuvas (tiesioginis mėginių ėmimas): vejos triukšmas naktį ~5 dB mažesnis nei
        // su mėnuliu dangaus žemėlapyje (šviestuvai naktį parenkami pagal galią ÷ atstumą², todėl lempos neprarandamos)
        const sunLight = o.sunLight !== undefined ? o.sunLight : N.View3D.ptSunLight !== false;
        // fotografinis HDRI dangus (REN-03, e-pt.js): parenkamas pagal paros / metų laiką arba vartotojo pasirinkimą, įkeliamas
        // tik dabar; debesuotame danguje saulė silpnesnė (hdri.sunK)
        const hdriKey = o.hdri === false || !sunLight ? null : ptHdriPick(this, o.hdri || this.hdri || 'auto');
        const hdri = hdriKey && (await ptLoadHdri(hdriKey)) ? PT_HDRIS[hdriKey] : null;
        this.lastHdri = hdri ? hdriKey : null;
        setTmp(this.sun, 'visible', false);
        if (sunLight && this.sun.intensity > 0.001) {
          const D = 2000, ctr = this.orbit.target.clone();
          ctr.y = 0;
          const dirS = this.sky.material.uniforms.sunDir.value.clone().normalize();
          const SL = new PT.PhysicalSpotLight(this.sun.color.clone(), this.sun.intensity * (hdri ? hdri.sunK : 1) * D * D, 0, Math.atan(260 / D), 0, 2);
          SL.radius = D * Math.tan((o.sunSoft != null ? o.sunSoft : 0.6) * D2R);
          SL.position.copy(ctr).addScaledVector(dirS, D);
          SL.target.position.copy(ctr);
          this.scene.add(SL, SL.target); temp.push(SL, SL.target);
          SL.updateMatrixWorld(); SL.target.updateMatrixWorld();
        }
        setTmp(this.hemi, 'visible', false);
        setTmp(this.headLamp, 'visible', false);
        this.lampLights.forEach((L) => setTmp(L, 'visible', false));
        (this.spillLights || []).forEach((L) => setTmp(L, 'visible', false));
        // stiklas: plona praleidžianti plėvelė, nemeta šešėlio (saulė patenka į kambarius)
        const glass = MATS.glass();
        for (const g of [glass, this._litGlass].filter(Boolean)) {
          setTmp(g, 'transmission', 1); setTmp(g, 'ior', 1.5); setTmp(g, 'thickness', 0);
          setTmp(g, 'roughness', 0.0); setTmp(g, 'metalness', 0); setTmp(g, 'opacity', 1);
          setTmp(g, 'transparent', false); setTmp(g, 'castShadow', false); setTmp(g, 'emissiveIntensity', 0);
          setTmp(g, 'color', new T.Color('#f4f8fa'));
        }
        // naktį – visi šviestuvai tikri (sienos jų nepraleidžia, todėl ir iš lauko langai šviečia teisingai)
        // dieną viduje – įjungti kambario šviestuvai (kaip interjero fotografijose), kitaip kambarys būna per tamsus ir grūdėtas
        const n = this._night || 0;
        const dayIn = walk && n <= 0.05;
        // įjungtų šviestuvų gaubtai / lemputės – matomai švytintys paviršiai (emiteriai), ne tik nematomi taškiniai šaltiniai
        if (n > 0.05 || dayIn) for (const [key, m] of MAT_CACHE) if (key.startsWith("glow|") && m.emissive) setTmp(m, 'emissiveIntensity', dayIn ? 2.5 : 2.5 + 3 * n);
        if (n > 0.05 || dayIn) {
          const furnOk = !this.stage || (this.stage.done && this.stage.done.has('furniture'));
          const cut = this.cutaway && !walk;
          const cp = cam.position;
          const k = dayIn ? 0.45 : n * 1.15;
          // biblioteka šviestuvą kiekvienam mėginiui renkasi atsitiktinai – viduje paliekame tik šio kambario šviestuvus, lauke – artimiausius 12
          const camRoom = walk && this.p ? this.p.rooms.find((rm) => rm.level === this.walk.level && !N.isOutdoor(rm) && rm.pts.length >= 3 && G.inPoly([cp.x * 100, cp.z * 100], rm.pts)) : null;
          const inRoom = (l) => !camRoom || G.inPoly([l.x * 100, l.z * 100], camRoom.pts);
          this.lamps.filter((l) => (!walk || inRoom(l)) && (furnOk || l.kind === 'wall') && !(cut && l.level > this.focus) && (!dayIn || (l.level === this.walk.level && l.kind !== 'out' && l.kind !== 'wall')))
            .map((l) => ({ l, d: (l.x - cp.x) ** 2 + (l.y - cp.y) ** 2 + (l.z - cp.z) ** 2 + (walk && l.level !== this.walk.level ? 900 : 0) }))
            .sort((a, b) => a.d - b.d).slice(0, 12).map((e) => e.l).forEach((l) => {
            const L = new T.PointLight(dayIn ? '#fff3e4' : l.color || '#ffcf98', l.power * k, 0, 2);
            // šviesa po gaubtu, ne jo viduje – kitaip ji sklinda tik atspindžiais ir vaizdas grūdėtas
            L.position.set(l.x, l.y - (l.kind === 'ceil' ? 0.32 : l.kind === 'floor' ? 0.22 : l.kind === 'virt' ? 0.1 : 0), l.z);
            this.scene.add(L); temp.push(L);
          });
        }
        // biblioteka (0.0.23) neteisingai indeksuoja medžiagų masyvus – tokius tinklus išskaidome pagal grupes
        const multi = [];
        this.scene.traverseVisible((m) => { if (m.isMesh && Array.isArray(m.material)) multi.push(m); });
        for (const m of multi) {
          m.updateMatrixWorld();
          const g = m.geometry, idx = g.index;
          const groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : g.attributes.position.count, materialIndex: 0 }];
          for (const gr of groups) {
            const mat = m.material[gr.materialIndex];
            if (!mat || !mat.visible) continue;
            const total = idx ? idx.count : g.attributes.position.count;
            const end = Math.min(total, gr.start + gr.count);
            if (end <= gr.start) continue;
            const ids = [];
            for (let i = gr.start; i < end; i++) ids.push(idx ? idx.getX(i) : i);
            const sg = new T.BufferGeometry();
            for (const k in g.attributes) sg.setAttribute(k, g.attributes[k]);
            sg.setIndex(ids);
            const sm = new T.Mesh(sg, mat);
            sm.matrixAutoUpdate = false;
            sm.matrix.copy(m.matrixWorld);
            sm.matrixWorld.copy(m.matrixWorld);
            sm.userData.ptTemp = true;
            this.scene.add(sm); temp.push(sm);
          }
          setTmp(m, 'visible', false);
        }
        // biblioteka nepalaiko InstancedMesh (d-furn.js baldų kopijos) – laikinai išskleidžiame į paprastus tinklus,
        // geometrija bendra, scena neperstatoma
        const insts = [];
        this.scene.traverseVisible((m) => { if (m.isInstancedMesh && m.count > 0) insts.push(m); });
        const im4 = new T.Matrix4();
        for (const m of insts) {
          m.updateMatrixWorld();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          if (Array.isArray(m.material)) continue; // tokių d-furn.js nekuria
          // žolės kuokštai (i-site.js, ~1000 mažų neindeksuotų kopijų) bibliotekos geometrijų sujungime lūžta („Invalid typed array length“,
          // ren-spalvos) – kelio sekimo vaizde jie tik paslepiami (smulki dekoracija)
          if (m.userData.part === 'tufts') { setTmp(m, 'visible', false); continue; }
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, im4);
            const sm = new T.Mesh(m.geometry, mats[0]);
            sm.matrixAutoUpdate = false;
            sm.matrix.multiplyMatrices(m.matrixWorld, im4);
            sm.matrixWorld.copy(sm.matrix);
            sm.userData.ptTemp = true;
            sm.userData.ptShared = true;
            this.scene.add(sm); temp.push(sm);
          }
          setTmp(m, 'visible', false);
        }
        // r158 dar neturi šių laukų – bibliotekai pakanka nulinio pasukimo
        if (!('backgroundRotation' in T.Scene.prototype)) { T.Scene.prototype.backgroundRotation = new T.Euler(); T.Scene.prototype.environmentRotation = new T.Euler(); }
        // laukiantis aplinkos atnaujinimas turi įvykti dabar, o ne kelių spindulių sekimo metu
        if (this._envT) { clearTimeout(this._envT); this._envT = 0; this._envKey = null; this._envFor(this.ls || lightState(40)); }
        const oldBg = this.scene.background, oldEnv = this.scene.environment;
        restore.push([this.scene, 'background', oldBg], [this.scene, 'environment', oldEnv]);
        // dieną – fotografinis HDRI dangus (įkeliamas tik dabar), kitaip / jei nepavyko – procedūrinis
        sky = (hdri && ptHdriSky(this, PT, hdriKey, 2048, 1024)) || this._ptSky(PT, 1024, 512, sunLight);
        if (hdri && !sky.isHdri) this.lastHdri = null;
        this.scene.background = sky;
        this.scene.environment = sky;
        if (o.onProgress) o.onProgress({ samples: 0, max: maxS, phase: 'scene' });
        await sleep0();
        pt = new PT.WebGLPathTracer(r);
        pt.renderToCanvas = false;
        pt.synchronizeRenderSize = false;
        pt.rasterizeScene = false;
        // be raster pakaitalo kol kompiliuojama (jis piešdavo stiklą su „transmission“ – rastro šešėliuoklės klaida, be to, gaišo laiką)
        pt.dynamicLowRes = false;
        pt.rasterizeSceneCallback = () => {};
        pt.renderDelay = 0; pt.minSamples = 0; pt.fadeDuration = 0;
        // skenuotos tekstūros 1024 px – dideliam kadrui tokios ir PT tekstūrų atlase
        pt.textureSize.set(W * H >= 1e6 ? 1024 : 512, W * H >= 1e6 ? 1024 : 512);
        pt.bounces = walk ? 6 : 4;
        pt.transmissiveBounces = 6;
        pt.filterGlossyFactor = 0.4;
        pt.multipleImportanceSampling = true;
        // sluoksniuotas atsitiktinių skaičių sąrašas palieka nekintantį „labirinto“ raštą – naudojame PCG
        pt._pathTracer.material.setDefine('RANDOM_TYPE', o.randomType != null ? o.randomType : 0);
        // vieno mėginio spinduliuotės riba – pavieniai labai šviesūs taškai nebeatsiranda (e-pt.js)
        ptPatchClamp(pt, o.maxRadiance != null ? o.maxRadiance : walk || n > 0.3 ? 6 : 40);
        // naktį (daug lempų) – šaltinis parenkamas pagal galią ÷ atstumą²; dieną interjere tai mažina saulės mėginius, todėl ne
        if (o.lightPick != null ? o.lightPick : n > 0.3) ptPatchLightPick(pt);
        pt.tiles.set(W * H > 3e6 ? 3 : 2, W * H > 3e6 ? 3 : 2);
        pt._pathTracer.setSize(W, H);
        pt.setScene(this.scene, cam);
        pt._pathTracer.setSize(W, H);
        if (o.seed) pt._pathTracer.material.seed = o.seed; // nepriklausomas etalonas matavimams
        // kraštus išlaikantis triukšmo šalinimas (e-pt.js): albedo/normalių/gylio buferiai – vieną kartą
        if (o.denoise !== false) dnz = ptMakeDenoiser(this, r, cam, W, H);
        // galutinis apdorojimas: triukšmo mažinimas + tonai + vinjetė
        qs = new T.Scene();
        const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        finMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, uniforms: { tAcc: { value: null }, vig: { value: o.vignette != null ? o.vignette : 0.18 }, sharp: { value: o.sharp != null ? o.sharp : 0.0 }, res: { value: new T.Vector2(W, H) } } });
        quad = new T.Mesh(new T.PlaneGeometry(2, 2), finMat);
        quad.frustumCulled = false;
        qs.add(quad);
        // automatinė ekspozicija viduje ir naktį (kaip fotoaparatas): vidutinis šviesumas → vidutinė pilka
        const autoExp = o.exposure ? false : o.autoExposure != null ? o.autoExposure : walk || n > 0.3 || !!(this.lastHdri && hdri.sunK < 0.5);
        const aeAt = [1, 4, 12, 40];
        const tk = this._toneK(); // režimo pagrindinė ekspozicija × 2^EV
        setTmp(r, 'toneMappingExposure', (o.exposure || 1) * tk);
        const measure = () => {
          if (!aeRT) { aeRT = new T.WebGLRenderTarget(64, 36, { type: T.FloatType, depthBuffer: false }); aeMat = new T.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }', uniforms: { t: { value: null } }, depthTest: false, depthWrite: false }); aeMat.toneMapped = false; }
          aeMat.uniforms.t.value = curTex;
          quad.material = aeMat;
          r.setRenderTarget(aeRT);
          r.render(qs, qc);
          const px = new Float32Array(64 * 36 * 4);
          r.readRenderTargetPixels(aeRT, 0, 0, 64, 36, px);
          const L = [];
          for (let i = 0; i < 64 * 36; i++) L.push(0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]);
          L.sort((a, b) => a - b);
          let sl = 0, c = 0;
          for (let i = Math.floor(L.length * 0.05); i < Math.floor(L.length * 0.97); i++) { sl += Math.log(1e-4 + L[i]); c++; }
          const avg = Math.exp(sl / Math.max(1, c));
          // ribotas stiprinimas, kol mėginių mažai – kitaip ryškinamas ir grūdėtumas
          r.toneMappingExposure = N.clamp((walk ? 0.24 : 0.16) / avg, 1, walk ? Math.min(5, 2.5 + pt.samples / 16) : 4) * tk;
        };
        const post = (toCanvas, cw, ch) => {
          const s = pt.samples;
          curTex = dnz ? dnz.run(pt.target.texture, pt.samples) : pt.target.texture;
          finMat.uniforms.tAcc.value = curTex;
          if (autoExp && aeAt.length && s >= aeAt[0]) { while (aeAt.length && s >= aeAt[0]) aeAt.shift(); measure(); }
          quad.material = finMat;
          r.setRenderTarget(null);
          if (toCanvas) {
            // peržiūra 3D lange, išlaikant kraštinių santykį
            const k = Math.min(cw / W, ch / H), vw = Math.round(W * k), vh = Math.round(H * k);
            r.setScissorTest(false);
            r.setClearColor('#16181c', 1); r.clear();
            r.setViewport((cw - vw) / 2, (ch - vh) / 2, vw, vh);
            r.render(qs, qc);
            r.setViewport(0, 0, cw, ch);
          }
        };
        let last = 0;
        const canvasSize = r.getSize(new T.Vector2());
        const syncPx = new Float32Array(4);
        const captured = new Set();
        // minSamples: interjerui ne mažiau kaip 32 mėginiai (su triukšmo šalinimu tada nebelieka dėmių), net jei viršytas laiko biudžetas
        // (bet ne ilgiau kaip 3× biudžeto; „Baigti dabar“ sustabdo visada)
        const minS = Math.min(maxS, o.minSamples || 0);
        const tLoop = performance.now();
        while (pt.samples < maxS && (performance.now() - t0 < maxT || (pt.samples < minS && performance.now() - t0 < maxT * 3))) {
          if (o.signal && o.signal.aborted) throw new Error('abort');
          if (o.stopSignal && o.stopSignal.aborted && pt.samples >= 1) break;
          pt.renderSample();
          // sinchronizuojame su vaizdo plokšte – kitaip komandos kaupiasi eilėje, laikas ir mėginiai matuojami klaidingai
          try { r.readRenderTargetPixels(pt.target, 0, 0, 1, 1, syncPx); } catch (e) { /* sinchronizavimas su GPU tik laiko matavimui – vaizdui įtakos neturi */ }
          // matavimams: vaizdas be ir su triukšmo šalinimu nurodytais mėginių skaičiais
          if (o.captureAt && Number.isInteger(pt.samples) && o.captureAt.includes(pt.samples) && !captured.has(pt.samples)) {
            captured.add(pt.samples);
            const opr = r.getPixelRatio(), os = r.getSize(new T.Vector2());
            r.setPixelRatio(1); r.setSize(W, H, false);
            quad.material = finMat; r.setRenderTarget(null);
            const res = {};
            finMat.uniforms.tAcc.value = pt.target.texture; r.render(qs, qc); res.raw = r.domElement.toDataURL('image/png');
            if (dnz) { finMat.uniforms.tAcc.value = dnz.run(pt.target.texture, pt.samples); r.render(qs, qc); res.den = r.domElement.toDataURL('image/png'); }
            r.setPixelRatio(opr); r.setSize(os.x, os.y, false);
            if (o.onCapture) await o.onCapture(pt.samples, res);
          }
          const now = performance.now();
          if (now - last > 700) {
            last = now;
            if (pt.samples >= 1) post(true, canvasSize.x, canvasSize.y);
            if (o.onProgress) o.onProgress({ samples: Math.floor(pt.samples), samplesF: pt.samples, max: maxS, phase: pt.samples > 0 ? 'trace' : pt.isCompiling ? 'compile' : 'trace', seconds: (now - t0) / 1000 });
          }
          await sleep0();
        }
        // galutinis vaizdas
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        post(true, W, H);
        const url = r.domElement.toDataURL('image/jpeg', o.quality || 0.93);
        // tiesinis (HDR) kadras – kad tonų režimą ir EV būtų galima keisti be perrenderinimo (REN-02, retone)
        if (o.keepHdr !== false) this._keepHdr(curTex, W, H, finMat.uniforms, r.toneMappingExposure / tk);
        this.lastRenderMs = performance.now() - t0;
        this.lastSamples = Math.floor(pt.samples);
        if (pt.samples >= 2) this._perfSave('pt', { pxps: (pt.samples * W * H) / Math.max(0.05, (performance.now() - tLoop) / 1000), prepMs: tLoop - t0 });
        this.lastExposure = r.toneMappingExposure / tk;
        return url;
      } finally {
        r.setRenderTarget(null);
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        for (let i = restore.length - 1; i >= 0; i--) { const [obj, key, val] = restore[i]; obj[key] = val; }
        temp.forEach((L) => { this.scene.remove(L); if (L.isMesh) { if (!L.userData.ptShared) L.geometry.dispose(); } else if (L.dispose) L.dispose(); });
        try { if (pt) { pt._pathTracer.dispose(); pt._lowResPathTracer.dispose(); pt._quad.dispose(); pt._quad.material.dispose(); } } catch (e) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ }
        if (sky) sky.dispose();
        if (dnz) dnz.dispose();
        if (aeRT) { aeRT.dispose(); aeMat.dispose(); }
        if (finMat) finMat.dispose();
        if (quad) quad.geometry.dispose();
        MATS.glass().needsUpdate = true;
        this._busy = false;
        if (o.preset) this.setDaylight(saved);
        this.dirty = true;
      }
    }

    /* ---------- Video apžiūra ---------- */
    canRecord() {
      return !!(window.MediaRecorder && this.renderer.domElement.captureStream && ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].some((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)));
    }
    /** Įrašo skrydį aplink namą ('orbit') arba apžiūrą lauke ir viduje ('tour'). Grąžina Blob. */
    async recordVideo(o = {}) {
      if (!this.canRecord()) throw new Error('nosupport');
      if (this._busy) throw new Error('busy');
      const W = o.w || 1280, H = o.h || 720, fps = o.fps || 30;
      const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
      const shots = this._tourShots(o.kind || 'tour', o.seconds, W / H);
      if (!shots.length) throw new Error('empty');
      const total = shots.reduce((s, x) => s + x.dur, 0);
      const r = this.renderer, el = r.domElement;
      this._busy = true;
      const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
      const keep = { mode: this.mode, cut: this.cutaway, fov: this.cam.fov, near: this.cam.near, asp: this.cam.aspect, pos: this.cam.position.clone(), q: this.cam.quaternion.clone() };
      let rec = null, stream = null;
      try {
        r.setPixelRatio(1);
        r.setSize(W, H, false);
        this.cam.aspect = W / H;
        this.cutaway = false;
        stream = el.captureStream(fps);
        rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: o.bitrate || (W >= 1900 ? 12e6 : 6e6) });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        const stopped = new Promise((res) => (rec.onstop = res));
        rec.start(1000);
        const t0 = performance.now();
        let cur = null;
        await new Promise((res, rej) => {
          const step = () => {
            if (o.signal && o.signal.aborted) return rej(new Error('abort'));
            let t = (performance.now() - t0) / 1000;
            if (t >= total) return res();
            let k = 0;
            while (k < shots.length - 1 && t >= shots[k].dur) { t -= shots[k].dur; k++; }
            const sh = shots[k];
            if (cur !== sh) {
              cur = sh;
              this.mode = sh.walk ? 'walk' : 'orbit';
              if (sh.walk) this.walk.level = sh.level;
              this.cam.fov = sh.fov; this.cam.near = sh.walk ? 0.05 : 0.1;
              this._updateVisibility(); this._applyLight(); this._nightMats();
            }
            const f = sh.at(N.clamp(t / sh.dur, 0, 1));
            this.cam.position.copy(f.pos);
            this.cam.lookAt(f.look);
            this.cam.updateProjectionMatrix();
            if (this.lampLights.length) this._assignLamps();
            this.sky.position.copy(this.cam.position);
            r.render(this.scene, this.cam);
            if (o.onProgress) o.onProgress(Math.min(1, (performance.now() - t0) / 1000 / total));
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
        rec.stop();
        await stopped;
        return new Blob(chunks, { type: mime.split(';')[0] });
      } finally {
        if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (_) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ } }
        if (stream) stream.getTracks().forEach((t) => t.stop());
        r.setPixelRatio(oldPR);
        r.setSize(oldSize.x, oldSize.y, false);
        this.mode = keep.mode; this.cutaway = keep.cut;
        this.cam.fov = keep.fov; this.cam.near = keep.near; this.cam.aspect = keep.asp;
        this.cam.position.copy(keep.pos); this.cam.quaternion.copy(keep.q);
        this.cam.updateProjectionMatrix();
        this._busy = false;
        this._updateVisibility(); this._applyLight(); this._nightMats();
        this.dirty = true;
      }
    }
    _tourShots(kind, seconds, aspect) {
      const shots = [];
      if (kind === 'orbit') { shots.push(this._orbitShot(seconds || 16, false, aspect)); return shots; }
      const od = 9;
      shots.push(this._orbitShot(od, true, aspect));
      const w = this._walkShot(seconds ? Math.max(6, seconds - od) : 20);
      if (w) shots.push(w);
      return shots;
    }
    _orbitShot(dur, partial, aspect) {
      const p = this.p;
      const b = this._bbox();
      const top = p ? Math.max(0, ...p.levels.map((l) => l.idx)) : 0;
      const H = p ? M(N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) + 2.5 : 6;
      const target = new T.Vector3(M((b.x0 + b.x1) / 2), Math.min(H * 0.35, 3), M((b.y0 + b.y1) / 2));
      const R = Math.max(4, Math.hypot(M(b.w), M(b.h), H) / 2);
      const fov = 42;
      const asp = Math.max(0.5, aspect || this.cam.aspect);
      const rad0 = (R / Math.sin((fov * D2R) / 2)) * (asp < 1 ? 1 / asp : 1) * 0.92;
      const th0 = this.mode === 'orbit' ? this.orbit.theta : 0.62;
      const sweep = partial ? Math.PI * 0.85 : Math.PI * 2;
      return {
        dur, fov, walk: false,
        at: (t) => {
          const e = partial ? t * t * (3 - 2 * t) : t;
          const th = th0 + sweep * e;
          const ph = 1.1 - 0.14 * Math.sin(t * Math.PI);
          const rad = rad0 * (1.04 - 0.1 * t);
          const pos = new T.Vector3(target.x + rad * Math.sin(ph) * Math.sin(th), target.y + rad * Math.cos(ph), target.z + rad * Math.sin(ph) * Math.cos(th));
          return { pos, look: target };
        },
      };
    }
    /** Kelias per kambarius pro duris (pirmas aukštas): nuo įėjimo, aplankant didesnius kambarius. */
    _walkShot(maxDur, li0) {
      const p = this.p;
      if (!p) return null;
      const li = li0 != null ? li0 : N.getLevel(p, 0) ? 0 : this.focus;
      const g = N.levelGeom(p, li);
      const rooms = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3);
      if (!rooms.length) return null;
      const roomAt = (pt) => rooms.find((r) => G.inPoly(pt, r.pts));
      const area = (r) => Math.abs(G.area(r.pts));
      // taikinys kambaryje – laisviausia vieta (toliau nuo baldų ir sienų), ne centras, kur dažnai stovi lova ar stalas
      const freePoint = (r) => {
        let c0 = N.labelPoint ? N.labelPoint(r.pts) : G.centroid(r.pts);
        if (!G.inPoly(c0, r.pts)) c0 = G.centroid(r.pts);
        const its = p.items.filter((it) => {
          const def = N.ITEMS[it.cat];
          return it.level === li && def && !def.ceiling && it.cat !== 'rug' && G.inPoly([it.x, it.y], r.pts);
        });
        const b = G.bbox(r.pts);
        let best = null;
        for (let x = b.x0 + 35; x <= b.x1 - 35; x += 20) for (let y = b.y0 + 35; y <= b.y1 - 35; y += 20) {
          const q = [x, y];
          if (!G.inPoly(q, r.pts)) continue;
          let clr = 1e9;
          for (let i = 0; i < r.pts.length; i++) clr = Math.min(clr, G.proj(r.pts[i], r.pts[(i + 1) % r.pts.length], q).d);
          for (const it of its) {
            const def = N.ITEMS[it.cat];
            const w = it.w || def.w, d = it.d || def.d, a = -((it.rot || 0) * Math.PI) / 180;
            const dx0 = x - it.x, dy0 = y - it.y;
            const lx = dx0 * Math.cos(a) - dy0 * Math.sin(a), ly = dx0 * Math.sin(a) + dy0 * Math.cos(a);
            clr = Math.min(clr, Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(ly) - d / 2)));
          }
          const score = Math.min(clr, 110) - 0.12 * G.dist(q, c0);
          if (!best || score > best.s) best = { s: score, q };
        }
        return best ? best.q : c0;
      };
      const cen = new Map(rooms.map((r) => [r.id, freePoint(r)]));
      const adj = new Map(rooms.map((r) => [r.id, []]));
      let entry = null;
      for (const at of g.openings) {
        if (!at.o || at.o.kind !== 'door' || !at.wall) continue;
        const w = at.wall, Lw = G.dist(w.a, w.b);
        if (Lw < 1) continue;
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1], u[0]];
        const c = [w.a[0] + u[0] * at.along, w.a[1] + u[1] * at.along];
        const off = w.t / 2 + 45;
        const q1 = [c[0] + n[0] * off, c[1] + n[1] * off], q2 = [c[0] - n[0] * off, c[1] - n[1] * off];
        const r1 = roomAt(q1), r2 = roomAt(q2);
        if (r1 && r2 && r1 !== r2) {
          adj.get(r1.id).push({ to: r2, pts: [q1, c, q2] });
          adj.get(r2.id).push({ to: r1, pts: [q2, c, q1] });
        } else if (!!r1 !== !!r2) {
          const rm = r1 || r2;
          if (!entry || /hall|entry/.test(rm.type)) entry = { room: rm, inPt: r1 ? q1 : q2 };
        }
      }
      const small = (r) => area(r) < 5e4 || ['wardrobe', 'storage', 'tech', 'wc', 'hall', 'corridor', 'laundry', 'garage'].includes(r.type);
      const PRI = { living: 3, kitchen: 2.4, dining: 2.2, bedroom: 1.3, kids: 1.2, office: 1.1 };
      const want = (r) => area(r) * (PRI[r.type] || 1);
      let cur = entry ? entry.room : rooms.reduce((a, b) => (area(b) > area(a) ? b : a));
      const route = [];
      if (entry) route.push(entry.inPt);
      route.push(cen.get(cur.id));
      const visited = new Set([cur.id]);
      rooms.forEach((r) => { if (small(r)) visited.add(r.id); });
      const maxLen = maxDur * 100;
      let len = 0;
      const add = (pts) => { for (const q of pts) { len += G.dist(route[route.length - 1], q); route.push(q); } };
      for (let guard = 0; guard < 30 && len < maxLen; guard++) {
        const prev = new Map([[cur.id, null]]);
        let layer = [cur], found = null;
        while (layer.length && !found) {
          const next = [], cands = [];
          for (const r of layer) for (const e of adj.get(r.id)) {
            if (prev.has(e.to.id)) continue;
            prev.set(e.to.id, { from: r, e });
            next.push(e.to);
            if (!visited.has(e.to.id)) cands.push(e.to);
          }
          if (cands.length) found = cands.reduce((a, b) => (want(b) > want(a) ? b : a));
          layer = next;
        }
        if (!found) break;
        const chain = [];
        for (let x = found; prev.get(x.id); x = prev.get(x.id).from) chain.unshift({ e: prev.get(x.id).e, to: x });
        for (const st of chain) { add(st.e.pts); add([cen.get(st.to.id)]); visited.add(st.to.id); }
        cur = found;
      }
      if (route.length < 2) {
        // vienas kambarys – lėtas posūkis jo centre
        const c = route[0];
        route.push([c[0] + 1, c[1]]);
      }
      // glotnus kelias (Catmull-Rom)
      const pts = [];
      for (let i = 0; i < route.length - 1; i++) {
        const p0 = route[Math.max(0, i - 1)], p1 = route[i], p2 = route[i + 1], p3 = route[Math.min(route.length - 1, i + 2)];
        const segL = G.dist(p1, p2);
        const nseg = Math.max(2, Math.ceil(segL / 15));
        for (let k = 0; k < nseg; k++) {
          const t = k / nseg, t2 = t * t, t3 = t2 * t;
          const f = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
          pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
        }
      }
      pts.push(route[route.length - 1]);
      const S = [0];
      for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + G.dist(pts[i - 1], pts[i]));
      const Ltot = S[S.length - 1];
      const single = Ltot < 30;
      // kryptis – žvilgsnis ~1,3 m į priekį, išlyginta
      const yaw = [];
      let j = 0;
      for (let i = 0; i < pts.length; i++) {
        while (j < pts.length - 1 && S[j] - S[i] < 130) j++;
        const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1];
        yaw.push(Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : i ? yaw[i - 1] : 0);
      }
      for (let i = 1; i < yaw.length; i++) { while (yaw[i] - yaw[i - 1] > Math.PI) yaw[i] -= 2 * Math.PI; while (yaw[i] - yaw[i - 1] < -Math.PI) yaw[i] += 2 * Math.PI; }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < yaw.length; i++) yaw[i] = yaw[i - 1] + (yaw[i] - yaw[i - 1]) * 0.25;
        for (let i = yaw.length - 2; i >= 0; i--) yaw[i] = yaw[i + 1] + (yaw[i] - yaw[i + 1]) * 0.25;
      }
      // matomumas: jei žvilgsnis remiasi į sieną arčiau nei ~1,6 m, pasukame į laisvesnę kryptį (iki ±90°, po išlyginimo, tada dar kartą švelniai išlyginama), 2D spinduliai pro durų angas
      if (!single) {
        const gaps = new Map();
        for (const at of g.openings) if (at.wall && at.o && at.o.kind !== 'window') { const hw = (at.o.w || 90) / 2; (gaps.get(at.wall) || gaps.set(at.wall, []).get(at.wall)).push([at.along - hw, at.along + hw]); }
        const segs = g.walls.map((w) => ({ a: w.a, b: w.b, L: G.dist(w.a, w.b), t: w.t || 10, gp: gaps.get(w) || [] })).filter((s) => s.L > 1);
        const free = (q, a) => {
          const dx = Math.cos(a), dy = Math.sin(a);
          let best = 600;
          for (const s of segs) {
            const ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1];
            const den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9) continue;
            const wx = s.a[0] - q[0], wy = s.a[1] - q[1];
            const tr = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
            if (tr <= 0 || u < 0 || u > 1 || tr >= best) continue;
            const al = u * s.L;
            if (s.gp.some(([g0, g1]) => al > g0 + 5 && al < g1 - 5)) continue;
            best = Math.max(0, tr - s.t / 2);
          }
          return best;
        };
        let prev = null; // tęstinumas: nešokinėjame tarp kairės ir dešinės
        for (let i = 0; i < pts.length; i++) {
          const a0 = yaw[i];
          if (free(pts[i], a0) >= 160) { prev = null; continue; }
          let bestA = a0, bestS = -1e9;
          for (let k = -9; k <= 9; k++) {
            const a = a0 + (k * Math.PI) / 18; // 10° žingsnis, iki ±90°
            let dp = 0;
            if (prev != null) { dp = Math.abs(a - prev) % (2 * Math.PI); if (dp > Math.PI) dp = 2 * Math.PI - dp; }
            const sc = Math.min(free(pts[i], a), 400) / 100 - Math.abs(k) * 0.12 - dp * 1.5;
            if (sc > bestS) { bestS = sc; bestA = a; }
          }
          yaw[i] = prev = bestA;
        }
        for (let i = 1; i < yaw.length; i++) { while (yaw[i] - yaw[i - 1] > Math.PI) yaw[i] -= 2 * Math.PI; while (yaw[i] - yaw[i - 1] < -Math.PI) yaw[i] += 2 * Math.PI; }
        for (let i = 1; i < yaw.length; i++) yaw[i] = yaw[i - 1] + (yaw[i] - yaw[i - 1]) * 0.5;
        for (let i = yaw.length - 2; i >= 0; i--) yaw[i] = yaw[i + 1] + (yaw[i] - yaw[i + 1]) * 0.5;
        // sukimosi greičio riba ~180°/s didžiausiu ėjimo greičiu (pirmyn ir atgal – galioja visoms poroms)
        const vMax = (1.15 * Ltot) / N.clamp(Ltot / 100 / 0.95, 6, maxDur * 1.15);
        const lim = (i, k) => ((Math.PI) * G.dist(pts[i], pts[k])) / Math.max(1, vMax);
        for (let i = 1; i < yaw.length; i++) { const D = lim(i, i - 1); yaw[i] = yaw[i - 1] + N.clamp(yaw[i] - yaw[i - 1], -D, D); }
        for (let i = yaw.length - 2; i >= 0; i--) { const D = lim(i, i + 1); yaw[i] = yaw[i + 1] + N.clamp(yaw[i] - yaw[i + 1], -D, D); }
      }
      const eye = M(N.levelZ(p, li)) + 1.58;
      const dur = single ? Math.min(12, maxDur) : N.clamp(Ltot / 100 / 0.95, 6, maxDur * 1.15);
      return {
        dur, fov: 68, walk: true, level: li,
        at: (t) => {
          let s = Ltot * (0.7 * t + 0.3 * t * t * (3 - 2 * t));
          let i = 0;
          while (i < S.length - 2 && S[i + 1] < s) i++;
          const segL = S[i + 1] - S[i] || 1, f = N.clamp((s - S[i]) / segL, 0, 1);
          const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
          let a = yaw[i] + (yaw[i + 1] - yaw[i]) * f;
          if (single) a = yaw[0] + t * Math.PI * 1.6;
          const pos = new T.Vector3(M(x), eye, M(y));
          return { pos, look: new T.Vector3(pos.x + Math.cos(a), eye - 0.08, pos.z + Math.sin(a)) };
        },
      };
    }

    dispose() {
      cancelAnimationFrame(this._raf);
      clearTimeout(this._envT);
      this.lampLights.forEach((L) => { this.scene.remove(L); L.dispose(); });
      this.lampLights = [];
      (this.spillLights || []).forEach((S) => { this.scene.remove(S, S.target); S.dispose(); });
      this.spillLights = [];
      if (this._fixG) { this.scene.remove(this._fixG); this._fixG.traverse((o) => o.isMesh && o.geometry.dispose()); }
      if (this._fixMats) { this._fixMats.body.dispose(); this._fixMats.glow.dispose(); }
      if (this._litGlass) this._litGlass.dispose();
      if (this._pm) this._pm.dispose();
      clearTimeout(this._deb);
      this.ro.disconnect();
      const el = this.renderer.domElement;
      el.removeEventListener('pointerdown', this._h.down);
      el.removeEventListener('pointermove', this._h.move);
      el.removeEventListener('pointerup', this._h.up);
      el.removeEventListener('pointercancel', this._h.up);
      el.removeEventListener('wheel', this._h.wheel);
      el.removeEventListener('dblclick', this._h.dbl);
      el.removeEventListener('contextmenu', this._h.ctx);
      window.removeEventListener('keydown', this._h.kd);
      window.removeEventListener('keyup', this._h.ku);
      window.removeEventListener('blur', this._h.blur);
      this.sel = null; this._updateSel();
      this._clearRoot();
      if (this.envRT) this.envRT.dispose();
      this.sky.geometry.dispose(); this.sky.material.dispose();
      this.renderer.dispose();
      if (el.parentNode) el.parentNode.removeChild(el);
    }
  };
  N.View3D.version = '1.1';
  N.View3D.toneMode = 'neutral';
  /** Kelių spindulių sekimo biblioteka kraunama tik prireikus (atidarius nuotraukos dialogą). */
  let PT_LOADING = null;
  N.View3D.loadPathTracer = () => {
    if (window.THREE_PT) return Promise.resolve(window.THREE_PT);
    if (!PT_LOADING) PT_LOADING = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'vendor/pathtracer.min.js';
      s.onload = () => (window.THREE_PT ? res(window.THREE_PT) : rej(new Error('pt-load')));
      s.onerror = () => { PT_LOADING = null; rej(new Error('pt-load')); };
      document.head.appendChild(s);
    });
    return PT_LOADING;
  };
})();

/* ================= E2 (KELIONE 7) + J8: figūrėlė – žmogaus formos „aura“ su procedūrine eisena =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype. Figūrėlė be lyties ir kultūros ženklų, dalinai šviečianti
 * (savas švytėjimas + permatomas kraštų švytėjimas), spalvos: geltona / balta / juoda; mastelis – pagal ūgį (1,0–2,3 m).
 * Matoma vaizduose „Iš viršaus“ ir „Trečiu asmeniu“, nematoma „Pirmu asmeniu“.
 * Į sceną dedama tik įprastam kadrui (e-view.js _tick → _figPre), todėl nepatenka į nuotraukas, video ir eksportą.
 *
 * J8: kūnas sudalintas (dubuo, pilvas, krūtinė, galva su kaklu, žastai, dilbiai su plaštakomis, šlaunys, blauzdos, pėdos)
 * ir sujungtas procedūriniu skeletu (14 kaulų, be išorinių modelių ir failų). Visos dalys – viena geometrija (sukurta vieną
 * kartą) ir SkinnedMesh: 3 piešimo kvietimai (gylio paruošimas, kūnas, aura).
 * Animacija (kiekvienam kadrui, be naujų objektų):
 *  - eisenos fazė sukasi pagal nueitą atstumą (pėdos neslysta), žingsnio ilgis – pagal greitį (ėjimas → bėgimas sklandžiai);
 *  - pėdos „prikalamos“ prie paviršiaus: aukštis – _figTread (laiptuose – konkrečios pakopos paviršius, kaip nupiešta),
 *    laiptuose žingsnio taikinys perkeliamas, kad pėda būtų ant vienos pakopos (1–2 pakopos žingsniui);
 *  - kojos – dviejų kaulų IK (šlaunis + blauzda), kelias į pėdos pusę; dubuo nuleidžiamas, kad žemesnė pėda pasiektų;
 *    atsispiriant pakyla kulnas;
 *  - dubuo kyla / leidžiasi, sukasi ir svyra; krūtinė sukasi priešingai; rankos mojuoja priešfaziškai kojoms;
 *  - kūnas pasvyra į pagreitį ir į posūkį; sustojus – pėdos pristatomos (žingsnelis), stovint – kvėpavimas, svorio perkėlimas,
 *    galva pasisuka kameros žiūrėjimo kryptimi.
 * Įvestis – this.walk: x, y (cm), fy (m), level, yaw; jei yra – body (kūno kryptis), vx, vy (cm/s); kitaip kryptis ir greitis
 * skaičiuojami iš pozicijos pokyčio tarp kadrų (veikėjas sukasi į judėjimo kryptį). */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (v) => v / 100;

  /** Spalvos: kūnas, savas švytėjimas (stiprumas) ir kraštų aura. */
  const FIG_COLORS = {
    yellow: { name: 'Geltona', body: '#ffd23f', em: '#ffb300', ei: 0.6, aura: '#ffe680' },
    white: { name: 'Balta', body: '#f4f6fa', em: '#ffffff', ei: 0.35, aura: '#ffffff' },
    black: { name: 'Juoda', body: '#17191e', em: '#000000', ei: 0, aura: '#9db2d0' },
  };
  N.FIG_COLORS = FIG_COLORS;

  /* ---------- Proporcijos (ūgio dalimis) ---------- */
  const HIP_Y = 0.53, HIP_W = 0.082, THIGH = 0.245, SHIN = 0.247, LEG = THIGH + SHIN;
  const BALL_X = 0.058, ANKLE_Y = 0.04; // pado „pagalvėlė“ – 5,8 % ūgio priekyje nuo kulkšnies, kulkšnis – 4 % virš pado
  const ABD_Y = 0.075, CHEST_Y = 0.085, SH_Y = 0.116, SH_W = 0.14, NECK_Y = 0.148, UARM = 0.175, FARM = 0.15;
  const B_PEL = 0, B_ABD = 1, B_CHEST = 2, B_HEAD = 3, B_UA = [4, 6], B_FA = [5, 7], B_TH = [8, 11], B_SH = [9, 12], B_FT = [10, 13], NB = 14;

  /* ---------- Aura: išpūstas apvalkalas su kraštų švytėjimu (su skeletu ir logaritminiu gyliu) ---------- */
  const AURA_VS = [
    '#include <common>', '#include <skinning_pars_vertex>', '#include <logdepthbuf_pars_vertex>',
    'uniform float grow; varying vec3 vN; varying vec3 vV;',
    'void main(){',
    '#include <beginnormal_vertex>', '#include <skinbase_vertex>', '#include <skinnormal_vertex>', '#include <begin_vertex>',
    'transformed += normal * grow;',
    '#include <skinning_vertex>',
    'vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vN = normalize(normalMatrix * objectNormal); vV = normalize(-mv.xyz);',
    'gl_Position = projectionMatrix * mv;',
    '#include <logdepthbuf_vertex>',
    '}',
  ].join('\n');
  const AURA_FS = [
    '#include <common>', '#include <logdepthbuf_pars_fragment>',
    'uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV;',
    'void main(){', '#include <logdepthbuf_fragment>',
    'float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(col * f * k, f * k); }',
  ].join('\n');

  /* ---------- Geometrija (vieną kartą) ---------- */
  const _m4 = new T.Matrix4();
  /** Apvalių galų kūgis išilgai Y: nuo y0 (spindulys r0) iki y1 (r1). */
  function taper(y0, r0, y1, r1, seg) {
    const pts = [], n = 5;
    const lo = y1 > y0 ? [y0, r0] : [y1, r1], hi = y1 > y0 ? [y1, r1] : [y0, r0];
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * (Math.PI / 2); pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * lo[1]), lo[0] + Math.sin(a) * lo[1])); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2); pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * hi[1]), hi[0] + Math.sin(a) * hi[1])); }
    return new T.LatheGeometry(pts, seg || 12);
  }
  /** Sukimosi forma pagal profilį [[r, y], ...] (iš apačios į viršų). */
  function lathe(prof, seg) {
    const pts = new T.SplineCurve(prof.map((q) => new T.Vector2(q[0], q[1]))).getPoints(prof.length * 4);
    pts[0].x = 1e-4; pts[pts.length - 1].x = 1e-4;
    return new T.LatheGeometry(pts, seg || 14);
  }
  function ellip(cx, cy, cz, rx, ry, rz, ws, hs) {
    const g = new T.SphereGeometry(1, ws || 14, hs || 10);
    g.applyMatrix4(_m4.makeScale(rx, ry, rz));
    g.applyMatrix4(_m4.makeTranslation(cx, cy, cz));
    return g;
  }
  /** Visos dalys → viena geometrija su skinIndex / skinWeight (kiekviena viršūnė priklauso vienam kaului). */
  function bodyGeo() {
    const parts = [];
    const add = (g, bone, sx, sz) => { if (sx || sz) g.applyMatrix4(_m4.makeScale(sx || 1, 1, sz || 1)); parts.push([g, bone]); };
    add(ellip(0, 0.03, 0, 0.07, 0.068, 0.1, 16, 12), B_PEL);
    add(lathe([[0.001, -0.03], [0.07, -0.025], [0.086, 0.01], [0.088, 0.06], [0.08, 0.1], [0.001, 0.11]]), B_ABD, 0.82, 1.08);
    add(lathe([[0.001, -0.02], [0.08, -0.012], [0.094, 0.04], [0.11, 0.095], [0.108, 0.125], [0.08, 0.145], [0.04, 0.156], [0.001, 0.16]], 16), B_CHEST, 0.74, 1.1);
    add(taper(0, 0.036, 0.07, 0.034, 10), B_HEAD);
    add(ellip(0.01, 0.097, 0, 0.062, 0.07, 0.055, 18, 14), B_HEAD);
    for (let s = 0; s < 2; s++) {
      add(taper(0, 0.03, -UARM, 0.025), B_UA[s]);
      add(taper(0, 0.025, -FARM, 0.018), B_FA[s]);
      add(ellip(0.004, -FARM - 0.042, 0, 0.024, 0.046, 0.014, 10, 8), B_FA[s]);
      add(taper(0, 0.054, -THIGH, 0.037), B_TH[s]);
      add(taper(0, 0.037, -SHIN, 0.023), B_SH[s]);
      add(ellip(0.028, -0.017, 0, 0.078, 0.023, 0.036, 14, 8), B_FT[s]);
    }
    let nv = 0, ni = 0;
    for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let o = 0, oi = 0;
    for (const [g, b] of parts) {
      if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position, nn = g.attributes.normal, c = p.count;
      for (let i = 0; i < c; i++) {
        const k = (o + i) * 3;
        pos[k] = p.getX(i); pos[k + 1] = p.getY(i); pos[k + 2] = p.getZ(i);
        nor[k] = nn.getX(i); nor[k + 1] = nn.getY(i); nor[k + 2] = nn.getZ(i);
        si[(o + i) * 4] = b; sw[(o + i) * 4] = 1;
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.getX(i) + o;
      else for (let i = 0; i < c; i++) idx[oi++] = o + i;
      o += c;
      g.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    geo.setIndex(new T.BufferAttribute(idx, 1));
    return geo;
  }
  const BOX = new T.Box3(new T.Vector3(-0.2, 0, -0.26), new T.Vector3(0.2, 1, 0.26)); // stovinti figūrėlė (ūgio dalimis)
  function buildFigure() {
    const g = new T.Group();
    g.name = 'figura';
    g.userData.fig = true;
    const body = new T.Group(); // mastelis – ūgis (m)
    const bones = [];
    for (let i = 0; i < NB; i++) { const b = new T.Bone(); b.name = 'fig' + i; bones.push(b); body.add(b); }
    const skel = new T.Skeleton(bones, bones.map(() => new T.Matrix4()));
    const geo = bodyGeo();
    const mBody = new T.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb300', emissiveIntensity: 0.6, roughness: 0.55, metalness: 0, transparent: true, opacity: 0.82 });
    // gylio paruošimas: permatomame kūne matomas tik artimiausias paviršius (ranka už liemens nepersišviečia)
    const mDepth = new T.MeshBasicMaterial({ colorWrite: false });
    const mAura = new T.ShaderMaterial({ uniforms: { col: { value: new T.Color('#ffe680') }, k: { value: 1.0 }, grow: { value: 0.009 } }, vertexShader: AURA_VS, fragmentShader: AURA_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    const mk = (m, ro) => { const s = new T.SkinnedMesh(geo, m); s.bind(skel, new T.Matrix4()); s.boundingBox = BOX.clone(); s.renderOrder = ro; body.add(s); return s; };
    mk(mDepth, 1); mk(mBody, 2); const sAura = mk(mAura, 3);
    // žiedas po kojomis su kryptimi (matyti ir iš viršaus) – fiksuoto dydžio
    const mRing = new T.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide, fog: false });
    const ring = new T.Mesh(new T.RingGeometry(0.2, 0.27, 48), mRing);
    ring.rotation.x = -Math.PI / 2;
    const arrowGeo = new T.ShapeGeometry(new T.Shape([new T.Vector2(0.44, 0), new T.Vector2(0.31, 0.08), new T.Vector2(0.31, -0.08)]));
    const arrow = new T.Mesh(arrowGeo, mRing);
    arrow.rotation.x = -Math.PI / 2;
    const marks = new T.Group();
    marks.add(ring, arrow);
    marks.position.y = 0.02;
    ring.renderOrder = arrow.renderOrder = 2;
    g.add(body, marks);
    g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; });
    g.userData.parts = { body, marks, mBody, mAura, mRing, mDepth, bones, skel, sAura };
    return g;
  }

  /* ---------- Laiptų pakopos (kaip d-furn.js buildStairs: pakopa i kelio atkarpoje [i/n, (i+1)/n] – aukštyje (i+1)·h) ---------- */
  const STC = new WeakMap();
  function stairDesc(p, it, li) {
    const def = N.ITEMS[it.cat];
    if (!def || !def.stairs || !N.stairWorldPath) return null;
    const path = N.stairWorldPath(it), lv = N.getLevel(p, li);
    if (!path || path.length < 2 || !lv) return null;
    const dd = N.itemDims(it), z = M(N.levelZ(p, li)), up = N.getLevel(p, li + 1);
    const rise = up ? M(N.levelZ(p, li + 1)) - z : M(lv.height + lv.slab);
    let n = 0;
    try { const g = N.stairGeom ? N.stairGeom(it, p) : null; if (g && g.n && Math.abs(g.H - rise * 100) < 1) n = g.n; } catch (e) { n = 0; }
    if (!n) n = Math.max(3, Math.round(rise / 0.175));
    const segs = [];
    let tot = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const ax = path[i][0], ay = path[i][1], L = Math.hypot(path[i + 1][0] - ax, path[i + 1][1] - ay);
      if (L < 1e-6) continue;
      segs.push({ ax, ay, ux: (path[i + 1][0] - ax) / L, uy: (path[i + 1][1] - ay) / L, L, s: tot });
      tot += L;
    }
    if (!segs.length) return null;
    const a = ((it.rot || 0) * Math.PI) / 180;
    return { cx: it.x, cy: it.y, ca: Math.cos(a), sa: Math.sin(a), hw: dd.w / 2 + 5, hd: dd.d / 2 + 5, R: Math.min(dd.w, dd.d) / 2 + 5, spiral: def.stairs === 'spiral', lu: def.stairs === 'L' || def.stairs === 'U', lim: Math.min(dd.w, dd.d) * 0.4, segs, tot, n, z, rise, go: M(tot / n) };
  }
  function stairsOf(v, li) {
    const wl = v.wd && v.wd.get(li);
    if (!wl || !wl.stairs || !wl.stairs.length) return null;
    let a = STC.get(wl);
    if (!a) { a = wl.stairs.map((it) => stairDesc(v.p, it, li)).filter(Boolean); STC.set(wl, a); }
    return a;
  }
  /** Pažanga laiptais (neribota: < 0 – prieš pirmą pakopą, > 1 – už viršutinės) arba null, jei taškas ne laiptuose. */
  function stairT(d, x, y) {
    const dx = x - d.cx, dy = y - d.cy, lx = dx * d.ca + dy * d.sa, ly = -dx * d.sa + dy * d.ca;
    if (d.spiral) { if (Math.hypot(lx, ly) > d.R) return null; } else if (Math.abs(lx) > d.hw || Math.abs(ly) > d.hd) return null;
    let bd = Infinity, bs = 0;
    for (let i = 0; i < d.segs.length; i++) {
      const s = d.segs[i], px = x - s.ax, py = y - s.ay;
      let tc = px * s.ux + py * s.uy;
      const tcl = tc < 0 ? 0 : tc > s.L ? s.L : tc;
      const qd = Math.hypot(px - s.ux * tcl, py - s.uy * tcl);
      if (qd < bd) { bd = qd; if (!((i === 0 && tc < 0) || (i === d.segs.length - 1 && tc > s.L))) tc = tcl; bs = s.s + tc; }
    }
    if (d.lu && bd > d.lim) return null;
    return bs / d.tot;
  }
  /** Pėdos atramos aukštis (m) plano taške (cm): laiptuose – pakopos paviršius (kaip nupiešta), kitur – grindys / žemė. */
  P._figTread = function (x, y, level) {
    for (let li = level; li >= level - 1; li--) {
      const a = stairsOf(this, li);
      if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const d = a[k], t = stairT(d, x, y);
        if (t == null) continue;
        return t <= 0 ? d.z : d.z + Math.min(d.n, Math.floor(t * d.n) + 1) * (d.rise / d.n);
      }
    }
    return this._floorAt(x, y, level).y;
  };
  /** Laiptai po tašku (aprašas: n, rise, go – pakopos gylis m) arba null. */
  P._figStair = function (x, y, level) {
    for (let li = level; li >= level - 1; li--) {
      const a = stairsOf(this, li);
      if (a) for (let k = 0; k < a.length; k++) { const t = stairT(a[k], x, y); if (t != null && t > 0 && t < 1) return a[k]; }
    }
    return null;
  };

  /* ---------- Pagalbinės ---------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const adiff = (a, b) => { let d = a - b; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
  const frac = (v) => v - Math.floor(v);
  const TAU = Math.PI * 2;
  // laikini objektai (per kadrą naujų nekuriama)
  const _v = new T.Vector3(), _v2 = new T.Vector3(), _hip = [new T.Vector3(), new T.Vector3()], _ank = [new T.Vector3(), new T.Vector3()], _knee = new T.Vector3();
  const _pel = new T.Vector3(), _abd = new T.Vector3(), _chest = new T.Vector3(), _sh = new T.Vector3(), _pole = new T.Vector3(), _u = new T.Vector3();
  const _qP = new T.Quaternion(), _qA = new T.Quaternion(), _qC = new T.Quaternion(), _q = new T.Quaternion(), _e = new T.Euler(), _DOWN = new T.Vector3(0, -1, 0);
  const _snap = { x: 0, z: 0, y: 0 };

  function newFoot() { return { x: 0, z: 0, y: 0, yaw: 0, pa: 0, ly: 0, sw: false, t: 0, dur: 0, lock: false, fx: 0, fz: 0, fy: 0, fyaw: 0, tx: 0, tz: 0, ty: 0, tyaw: 0, rx: 1e9, rz: 1e9 }; }
  function newState() {
    return { init: false, x: 0, y: 0, level: 0, vx: 0, vy: 0, spd: 0, spd0: 0, acc: 0, body: 0, turn: 0, phase: 0, loco: false, mv: 0, run: 0,
      leanF: 0, leanR: 0, pyW: 0, look: 0, armL: 0, armR: 0, time: 0, still: 0, sf: 0.42, stepLen: 0.7, anim: 'idle', stair: null,
      feet: [newFoot(), newFoot()], out: [0, 0], ball: [[0, 0], [0, 0]] };
  }
  /** Laiptuose taikinys perkeliamas, kad pėdos atrama (nuo kulno iki pagalvėlės) būtų ant vienos pakopos. x, z – m. */
  function snapFoot(v, level, x, z, dx, dz, H) {
    const tr = (o) => v._figTread((x + dx * o) * 100, (z + dz * o) * 100, level);
    const a = -0.06 * H, b = 0.035 * H, h0 = tr(0);
    _snap.x = x; _snap.z = z; _snap.y = h0;
    if (Math.abs(tr(a) - h0) < 0.02 && Math.abs(tr(b) - h0) < 0.02) return _snap;
    for (let k = 1; k <= 6; k++) for (let sg = -1; sg <= 1; sg += 2) {
      const o = sg * k * 0.03, h = tr(o);
      if (Math.abs(tr(o + a) - h) < 0.02 && Math.abs(tr(o + b) - h) < 0.02) { _snap.x = x + dx * o; _snap.z = z + dz * o; _snap.y = h; return _snap; }
    }
    return _snap;
  }

  /** Figūrėlės spalva: 'yellow' | 'white' | 'black'. */
  P.setFigColor = function (c) {
    if (!FIG_COLORS[c]) return this.figColor;
    this.figColor = c;
    this._figApplyColor();
    this.dirty = true;
    return c;
  };
  P._figApplyColor = function () {
    const f = this._fig;
    if (!f) return;
    const C = FIG_COLORS[this.figColor] || FIG_COLORS.yellow, pr = f.userData.parts;
    pr.mBody.color.set(C.body); pr.mBody.emissive.set(C.em); pr.mBody.emissiveIntensity = C.ei;
    pr.mAura.uniforms.col.value.set(C.aura); pr.mAura.uniforms.k.value = this.figColor === 'black' ? 0.8 : 1.0;
    pr.mRing.color.set(C.aura);
    f.userData.color = this.figColor;
  };
  /** Ar figūrėlė rodoma: trečiu asmeniu – visada, iš viršaus – jei jau pastatyta (buvo vaikščiota), pirmu asmeniu – ne. */
  P._figWanted = function () {
    const w = this.walk;
    if (!this.p || !w || !w.placed) return false;
    if (this.mode === 'walk') return this.camType === 'third';
    if (this.cutaway && w.level > this.focus) return false;
    return this.figShow !== false;
  };

  /* ---------- Eisena ---------- */
  /** Ramios pėdos vieta (m): po kūnu, per klubų plotį į šoną (side: −1 kairė, 1 dešinė), ahead – į priekį judėjimo kryptimi. */
  function footHome(S, X, Z, side, H, ahead, mdx, mdz) {
    const cb = Math.cos(S.body), sb = Math.sin(S.body);
    _snap.x = X + cb * 0.03 * H + mdx * ahead - sb * side * HIP_W * H;
    _snap.z = Z + sb * 0.03 * H + mdz * ahead + cb * side * HIP_W * H;
    return _snap;
  }
  P._figReset = function (S, H) {
    const w = this.walk;
    S.x = w.x; S.y = w.y; S.level = w.level; S.vx = S.vy = S.spd = S.spd0 = S.acc = S.turn = 0;
    S.body = w.body != null ? w.body : w.yaw;
    S.loco = false; S.mv = S.run = S.leanF = S.leanR = 0; S.phase = 0; S.still = 0;
    const cb = Math.cos(S.body), sb = Math.sin(S.body);
    for (let i = 0; i < 2; i++) {
      const f = S.feet[i], h = footHome(S, M(w.x), M(w.y), i === 0 ? -1 : 1, H, 0, 0, 0);
      const s = snapFoot(this, w.level, h.x, h.z, cb, sb, H);
      f.x = s.x; f.z = s.z; f.y = s.y; f.yaw = S.body; f.sw = false; f.t = 0; f.pa = 0; f.lock = false;
    }
    S.pyW = w.fy + HIP_Y * H;
    S.init = true;
  };
  function startSwing(f, dur) {
    f.sw = true; f.t = 0; f.dur = dur; f.lock = false;
    f.fx = f.x; f.fz = f.z; f.fy = f.y; f.fyaw = f.yaw; f.tx = f.x; f.tz = f.z; f.ty = f.y; f.tyaw = f.yaw; f.rx = f.rz = 1e9;
  }
  /** Vienas kadras: eisenos būsena ir kaulų poza (dt – s). Grąžina, ar figūrėlė juda. */
  P._figAnim = function (dt) {
    const w = this.walk, bones = this._fig.userData.parts.bones;
    const H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    const S = this._figS || (this._figS = newState());
    if (!S.init || !this._figOn || Math.hypot(w.x - S.x, w.y - S.y) > 120 || Math.abs(w.level - S.level) > 1) this._figReset(S, H);
    S.time += dt;
    // --- greitis ir kryptis ---
    const ddx = w.x - S.x, ddy = w.y - S.y, dist = M(Math.hypot(ddx, ddy));
    S.x = w.x; S.y = w.y; S.level = w.level;
    const rvx = w.vx != null ? w.vx : dt > 0 ? ddx / dt : 0, rvy = w.vy != null ? w.vy : dt > 0 ? ddy / dt : 0;
    const kv = Math.min(1, dt * 10);
    S.vx += (rvx - S.vx) * kv; S.vy += (rvy - S.vy) * kv;
    const spd = Math.hypot(S.vx, S.vy);
    S.acc += ((dt > 0 ? (spd - S.spd0) / dt : 0) - S.acc) * Math.min(1, dt * 5); S.spd0 = spd; S.spd = spd;
    const b0 = S.body;
    if (w.body != null) S.body = w.body;
    else if (spd > 25) S.body += adiff(Math.atan2(S.vy, S.vx), S.body) * Math.min(1, dt * 9); // kaip GTA: sukasi į judėjimo kryptį
    S.turn += ((dt > 0 ? adiff(S.body, b0) / dt : 0) - S.turn) * Math.min(1, dt * 6);
    const cb = Math.cos(S.body), sb = Math.sin(S.body);
    const mdx = spd > 5 ? S.vx / spd : cb, mdz = spd > 5 ? S.vy / spd : sb;
    S.mv += (sstep(10, 60, spd) - S.mv) * Math.min(1, dt * 6);
    S.run += (sstep(190, 300, spd) - S.run) * Math.min(1, dt * 4);
    const mv = S.mv, run = S.run, X = M(w.x), Z = M(w.y);
    // --- žingsnio ilgis ir fazė (fazė sukasi pagal nueitą atstumą – pėdos neslysta) ---
    const stair = this._figStair(w.x, w.y, w.level);
    S.stair = stair;
    let stepLen = H * clamp(0.25 + 0.0012 * spd, 0.25, 0.72);
    if (stair && stair.go > 0.12) stepLen = clamp(Math.round(stepLen / stair.go), 1, 2) * stair.go; // 1–2 pakopos žingsniui
    const sf = 0.42 + 0.24 * run; // pėdos ore dalis (bėgant – ilgiau, su skrydžio faze)
    S.sf = sf; S.stepLen = stepLen;
    const loco = spd > 12 && dist > 0;
    const F = S.feet;
    if (loco && !S.loco && !F[0].sw && !F[1].sw) {
      // pradėti eiti: pirmiau žengia labiau atsilikusi pėda
      const d0 = (F[0].x - X) * mdx + (F[0].z - Z) * mdz, d1 = (F[1].x - X) * mdx + (F[1].z - Z) * mdz;
      const lead = d0 <= d1 ? 0 : 1;
      S.phase = lead === 0 ? 0 : 0.5;
      startSwing(F[lead], 0);
    }
    S.loco = loco;
    const dphi = loco ? dist / (2 * stepLen) : 0, ph0 = S.phase;
    S.phase = frac(ph0 + dphi);
    for (let i = 0; i < 2; i++) {
      const f = F[i], o = F[1 - i], side = i === 0 ? -1 : 1;
      if (loco && !f.sw && dphi > 0 && frac(S.phase + 0.5 * i) < frac(ph0 + 0.5 * i)) startSwing(f, 0);
      // per toli nutolusi atraminė pėda (slydimas palei sieną, staigus posūkis) – skubus žingsnis
      if (!f.sw && Math.hypot(f.x - X, f.z - Z) > 0.4 * H) startSwing(f, 0.18);
      if (!f.sw && !loco && !o.sw) {
        // stovint: pėdos pristatomos į ramią padėtį (sustojimo žingsnelis, posūkis vietoje)
        let h = footHome(S, X, Z, side, H, 0, 0, 0);
        const e = Math.hypot(f.x - h.x, f.z - h.z);
        h = footHome(S, X, Z, -side, H, 0, 0, 0);
        const eo = Math.hypot(o.x - h.x, o.z - h.z);
        if ((e > 0.07 * H && e >= eo) || Math.abs(adiff(f.yaw, S.body)) > 0.6) startSwing(f, 0.3);
      }
      if (!f.sw) continue;
      f.t += f.dur > 0 ? dt / f.dur : loco ? dphi / sf : dt / 0.2;
      // taikinys – kur pėda nusileis (paskutiniame trečdalyje nebekeičiamas)
      if (!f.lock) {
        const ahead = f.dur > 0 ? (loco ? (1 - sf) * stepLen * 0.5 : 0) : Math.max(0, 1 - f.t) * sf * 2 * stepLen + (1 - sf) * stepLen;
        const h = footHome(S, X, Z, side, H, ahead, mdx, mdz), tx = h.x, tz = h.z;
        if (Math.hypot(tx - f.rx, tz - f.rz) > 0.01) {
          const s = snapFoot(this, w.level, tx, tz, cb, sb, H);
          f.rx = tx; f.rz = tz; f.tx = s.x; f.tz = s.z; f.ty = s.y;
        }
        f.tyaw = S.body;
        if (f.t > 0.65) f.lock = true;
      }
      if (f.t >= 1) { f.sw = false; f.x = f.tx; f.z = f.tz; f.y = f.ty; f.yaw = f.tyaw; f.t = 0; }
    }
    // --- dubuo: kilimas / leidimasis, sukimas, svyravimas, pasvirimas į pagreitį ir posūkį ---
    const ph = S.phase, phm = (1 + sf) / 2;
    const c2 = Math.cos(2 * TAU * (ph - phm)), c1 = Math.cos(TAU * (ph - phm)), tw = Math.cos(TAU * (ph - sf / 2));
    const idle = 1 - mv, br = Math.sin((TAU * S.time) / 3.8), ws = Math.sin((TAU * S.time) / 7.3);
    S.leanF += (0.04 * mv + 0.14 * run + clamp(S.acc * 0.0003, -0.1, 0.14) - S.leanF) * Math.min(1, dt * 6);
    S.leanR += (clamp(((S.turn * spd) / 100) * 0.08, -0.22, 0.22) - S.leanR) * Math.min(1, dt * 6);
    const lean = S.leanF;
    const twist = -mv * (0.09 + 0.06 * run) * tw;
    const roll = -mv * 0.035 * (1 - run) * tw + S.leanR * 0.5 + idle * 0.025 * ws;
    const sway = -mv * 0.014 * (1 - run) * c1 + idle * 0.011 * ws;
    const bob = mv * (0.011 * (1 - run) - 0.02 * run) * c2 * H;
    const wantY = w.fy + H * (HIP_Y - 0.004 - 0.016 * mv - 0.035 * run) + bob;
    S.pyW += (wantY - S.pyW) * Math.min(1, dt * 12);
    _e.set(roll, twist, -lean * 0.4, 'YXZ'); _qP.setFromEuler(_e);
    // pėdos → kūno koordinatės (ūgio dalimis); atraminės pėdos kulnas kyla, kai dubuo jau toli priekyje
    let py = (S.pyW - w.fy) / H;
    const pyMin = py - 0.2;
    for (let i = 0; i < 2; i++) {
      const f = F[i];
      let bx, by, bz, yaw = f.yaw, pa = 0;
      if (f.sw) {
        const s = clamp(f.t, 0, 1), hs = s * s * (3 - 2 * s), dy = f.ty - f.fy;
        const ve = dy > 0.03 ? sstep(0, 0.6, s) : dy < -0.03 ? sstep(0.35, 1, s) : hs; // aukštyn – pirma pakelti, žemyn – vėliau nuleisti
        const lift = H * (f.dur > 0 ? 0.03 : 0.05 + 0.035 * run) + (Math.abs(dy) > 0.03 ? 0.035 : 0);
        bx = f.fx + (f.tx - f.fx) * hs; bz = f.fz + (f.tz - f.fz) * hs; by = f.fy + dy * ve + lift * Math.sin(Math.PI * s);
        yaw = f.fyaw + adiff(f.tyaw, f.fyaw) * hs;
        pa = Math.sin(Math.PI * s) * (-0.6 * (1 - s) + 0.4 * s) * (f.dur > 0 ? 0.4 : 1);
      } else { bx = f.x; by = f.y; bz = f.z; }
      const dx = bx - X, dz = bz - Z;
      _ank[i].set((dx * cb + dz * sb) / H, (by - w.fy) / H, (-dx * sb + dz * cb) / H);
      const ly = S.body - yaw, fx = Math.cos(ly), fz = -Math.sin(ly);
      _hip[i].set(0, 0, (i === 0 ? -1 : 1) * HIP_W).applyQuaternion(_qP); // klubas dubens atžvilgiu
      if (!f.sw) {
        const behind = (_hip[i].x - _ank[i].x) * fx + (_hip[i].z + sway - _ank[i].z) * fz;
        pa = -clamp((behind - 0.1) / 0.2, 0, 1) * 0.85;
      }
      f.pa = pa; f.ly = ly;
      // kulkšnis = pagalvėlė + pasuktas poslinkis (−BALL_X, ANKLE_Y)
      const c = Math.cos(pa), s2 = Math.sin(pa), ox = -BALL_X * c - ANKLE_Y * s2, oy = -BALL_X * s2 + ANKLE_Y * c;
      _ank[i].x += fx * ox; _ank[i].z += fz * ox; _ank[i].y += oy;
      // dubuo nuleidžiamas, kad atraminė pėda pasiektų
      if (!f.sw) {
        const hx = _hip[i].x - _ank[i].x, hz = _hip[i].z + sway - _ank[i].z, hd = Math.hypot(hx, hz), R = LEG * 0.995;
        if (hd < R) py = Math.min(py, _ank[i].y + Math.sqrt(R * R - hd * hd) - _hip[i].y);
      }
    }
    py = Math.max(py, pyMin);
    S.pyW = w.fy + py * H;
    _pel.set(0, py, sway);
    bones[B_PEL].position.copy(_pel); bones[B_PEL].quaternion.copy(_qP);
    // --- kojos: dviejų kaulų IK (šlaunis + blauzda), kelias – pėdos kryptimi ---
    for (let i = 0; i < 2; i++) {
      const hp = _hip[i].add(_pel), A = _ank[i], f = F[i];
      _u.subVectors(A, hp);
      let L = _u.length();
      if (L < 1e-5) { _u.set(0, -1, 0); L = 1e-5; } else _u.divideScalar(L);
      L = clamp(L, 0.25 * LEG, LEG * 0.9995);
      A.copy(hp).addScaledVector(_u, L);
      const xk = (THIGH * THIGH - SHIN * SHIN + L * L) / (2 * L), hk = Math.sqrt(Math.max(0, THIGH * THIGH - xk * xk));
      _pole.set(Math.cos(f.ly), 0.05, -Math.sin(f.ly) + (i === 0 ? -0.08 : 0.08));
      _pole.addScaledVector(_u, -_pole.dot(_u));
      if (_pole.lengthSq() < 1e-8) _pole.set(1, 0, 0); else _pole.normalize();
      _knee.copy(hp).addScaledVector(_u, xk).addScaledVector(_pole, hk);
      const th = bones[B_TH[i]], sh = bones[B_SH[i]], ft = bones[B_FT[i]];
      th.position.copy(hp); th.quaternion.setFromUnitVectors(_DOWN, _v.subVectors(_knee, hp).normalize());
      sh.position.copy(_knee); sh.quaternion.setFromUnitVectors(_DOWN, _v.subVectors(A, _knee).normalize());
      ft.position.copy(A); _e.set(0, f.ly, f.pa, 'YZX'); ft.quaternion.setFromEuler(_e);
      // tikroji pado pagalvėlės vieta (cm) ir aukštis (m) – figState, testams
      const c = Math.cos(f.pa), s2 = Math.sin(f.pa), bxl = BALL_X * c + ANKLE_Y * s2, byl = BALL_X * s2 - ANKLE_Y * c;
      const lx = A.x + Math.cos(f.ly) * bxl, lz = A.z - Math.sin(f.ly) * bxl;
      S.out[i] = w.fy + (A.y + byl) * H;
      S.ball[i][0] = w.x + (lx * cb - lz * sb) * H * 100; S.ball[i][1] = w.y + (lx * sb + lz * cb) * H * 100;
    }
    // --- liemuo (krūtinė sukasi priešingai dubeniui, kvėpavimas), galva (žiūri kameros kryptimi) ---
    _abd.set(0, ABD_Y, 0).applyQuaternion(_qP).add(_pel);
    _e.set(0, -twist * 0.85, -lean * 0.3, 'YXZ'); _q.setFromEuler(_e); _qA.multiplyQuaternions(_qP, _q);
    bones[B_ABD].position.copy(_abd); bones[B_ABD].quaternion.copy(_qA);
    _chest.set(0, CHEST_Y, 0).applyQuaternion(_qA).add(_abd);
    _e.set(-roll * 0.3, -twist * 0.85, -lean * 0.3 - 0.012 * br * idle, 'YXZ'); _q.setFromEuler(_e); _qC.multiplyQuaternions(_qA, _q);
    const cbn = bones[B_CHEST];
    cbn.position.copy(_chest); cbn.quaternion.copy(_qC); cbn.scale.set(1 + 0.022 * br * idle, 1 + 0.004 * br * idle, 1 + 0.01 * br * idle);
    let look = adiff(S.body, w.yaw);
    look = Math.abs(look) < 1.9 ? clamp(look, -0.75, 0.75) * 0.7 : 0;
    S.look += (look - S.look) * Math.min(1, dt * 4);
    const hb = bones[B_HEAD];
    hb.position.set(0, NECK_Y, 0).applyQuaternion(_qC).add(_chest);
    _e.set(-S.leanR * 0.3 - roll * 0.4, S.look, -0.4 * lean + 0.01 * c2 * mv, 'YXZ'); hb.quaternion.setFromEuler(_e);
    // --- rankos: mojuoja priešfaziškai kojoms (pagal tikrąją pėdų padėtį), bėgant – sulenktos per alkūnes ---
    const amp = mv * (0.42 + 0.33 * run), half = Math.max(0.08, (0.5 * stepLen) / H);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const fl = clamp((_ank[i].x + BALL_X - 0.03) / half, -1, 1);
      const want = -fl * amp + 0.12 * run + idle * 0.02 * br;
      if (i === 0) S.armL += (want - S.armL) * Math.min(1, dt * 12); else S.armR += (want - S.armR) * Math.min(1, dt * 12);
      const sw = i === 0 ? S.armL : S.armR;
      const el = 0.2 + 0.22 * mv * (1 - run) + 1.15 * run + 0.25 * Math.max(0, sw);
      const ab = (0.075 + 0.05 * run + 0.004 * br * idle) * -side;
      _sh.set(0, SH_Y, side * SH_W).multiply(cbn.scale).applyQuaternion(_qC).add(_chest);
      const ua = bones[B_UA[i]], fa = bones[B_FA[i]];
      _v.set(Math.sin(sw), -Math.cos(sw) * Math.cos(ab), -Math.cos(sw) * Math.sin(ab));
      ua.position.copy(_sh); ua.quaternion.setFromUnitVectors(_DOWN, _v);
      _v2.set(Math.sin(sw + el), -Math.cos(sw + el) * Math.cos(ab), -Math.cos(sw + el) * Math.sin(ab));
      fa.position.copy(_sh).addScaledVector(_v, UARM); fa.quaternion.setFromUnitVectors(_DOWN, _v2);
    }
    // --- būsena ---
    const moving = loco || F[0].sw || F[1].sw;
    S.anim = !loco && mv < 0.3 ? 'idle' : stair ? 'stairs' : run > 0.5 ? 'run' : 'walk';
    S.still = moving || mv > 0.02 ? 0 : S.still + dt;
    return moving;
  };
  /** Ar figūrėlei reikia kito kadro: eina, baigia žingsnį ar dar nusistovi; stovint – kvėpavimas ~15 k/s pirmas 15 s. */
  P._figBusy = function () {
    const S = this._figS;
    if (!this._figOn || !S || !S.init || this.mode !== 'walk') return false;
    if (S.loco || S.feet[0].sw || S.feet[1].sw || S.mv > 0.02 || Math.abs(S.leanF) > 0.004 || Math.abs(S.leanR) > 0.004) return true;
    if (S.still > 15) return false;
    const now = performance.now();
    if (now - (this._figIdleT || 0) < 66) return false;
    this._figIdleT = now;
    return true;
  };
  // e-view.js _walkStep grąžina, ar reikia perpiešti – figūrėlės animacijai kadrai prašomi ir stovint vietoje
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) { const r = _ws.call(this, dt); return this._figBusy() || r; };

  /** e-view.js _tick: prieš kadrą – figūrėlė į sceną (grąžinama, kad po kadro būtų išimta). dtSim – tik testams (fiksuotas žingsnis, s). */
  P._figPre = function (dtSim) {
    if (!this._figWanted()) { this._figOn = false; return null; }
    if (!this._fig) { this._fig = buildFigure(); this._figApplyColor(); }
    const f = this._fig, w = this.walk, H = N.clamp(this.userHeight || 175, 100, 230) / 100;
    if (f.userData.color !== this.figColor) this._figApplyColor();
    // trečiu asmeniu kamera prie pat figūrėlės (nugara į sieną) – figūrėlė permatoma, kad neuždengtų vaizdo
    const fade = this.mode === 'walk' && this.third ? N.clamp((this.third.cur - 0.2) / 0.5, 0, 1) : 1;
    if (fade <= 0.02) { this._figOn = false; return null; }
    const pr = f.userData.parts;
    // užstota siena ar daiktu (e-view.js _figOcc) – aura matoma per sienas (rentgeno siluetas), kūnas – kaip įprasta
    const occ = this._figOcc === true;
    pr.mBody.opacity = 0.82 * fade; pr.mRing.opacity = 0.55 * fade; pr.mAura.uniforms.k.value = (this.figColor === 'black' ? 0.8 : 1.0) * fade * (occ ? 1.35 : 1);
    if (pr.mAura.depthTest === occ) { pr.mAura.depthTest = !occ; pr.sAura.renderOrder = occ ? 999 : 3; }
    const now = performance.now();
    const dt = dtSim > 0 ? Math.min(0.1, dtSim) : this._figT ? Math.min(0.1, Math.max(0, (now - this._figT) / 1000)) : 1 / 60;
    this._figT = now;
    try { this._figAnim(dt); } catch (e) { if (!this._figErr) { this._figErr = true; console.warn('figūrėlės animacija', e); } }
    const S = this._figS, body = S && S.init ? S.body : w.yaw;
    f.position.set(M(w.x), w.fy, M(w.y));
    f.rotation.y = -body;
    pr.marks.rotation.y = body - w.yaw; // rodyklė – žiūrėjimo kryptis
    pr.body.scale.setScalar(H);
    f.updateMatrixWorld(true);
    this.scene.add(f);
    this._figOn = true;
    return f;
  };
  /** Testams ir sąsajai: { shown, color, height (m), x, y, level, eye (m), type, anim: 'idle'|'walk'|'run'|'stairs',
   *  feet: [kairė, dešinė] – pado aukštis (m), stance: ar pėda atrama, ball: pado taškas plane (cm), body (rad), spd (cm/s),
   *  xray: aura matoma per sienas (užstota) }. */
  P.figState = function () {
    const w = this.walk, S = this._figS, ok = !!(S && S.init);
    const r3 = (v) => Math.round(v * 1000) / 1000;
    return { shown: this._figWanted(), color: this.figColor, height: Math.round(this.userHeight) / 100, x: Math.round(w.x), y: Math.round(w.y), level: w.level, eye: Math.round(this.userHeight * 0.93) / 100, type: this.camType,
      anim: ok ? S.anim : 'idle', feet: ok ? [r3(S.out[0]), r3(S.out[1])] : [r3(w.fy), r3(w.fy)], stance: ok ? [!S.feet[0].sw, !S.feet[1].sw] : [true, true],
      ball: ok ? S.ball.map((b) => [Math.round(b[0]), Math.round(b[1])]) : null, body: ok ? r3(S.body) : w.yaw, spd: ok ? Math.round(S.spd) : 0, xray: !!(this._fig && !this._fig.userData.parts.mAura.depthTest) };
  };
  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () {
    if (this._fig) {
      const pr = this._fig.userData.parts;
      this._fig.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      if (pr.skel) pr.skel.dispose();
      [pr.mBody, pr.mAura, pr.mRing, pr.mDepth].forEach((m) => m && m.dispose());
    }
    return _dispose.apply(this, arguments);
  };
})();

/* ================= Grafikos kokybė ir realaus laiko apdorojimas (P, 2 dalis) =================
 * Kokybės lygiai „Žema / Vidutinė / Aukšta“ ir „Automatinė“ (pagal vaizdo plokštę ir matuojamą kadrų dažnį):
 *  – Žema: tiesioginis piešimas, raiška 0,75, šešėliai 1024 (paprasti PCF), LOD – daiktai < 7 px ekrane nepiešiami;
 *  – Vidutinė: kadras į HDR tekstūrą → SSAO (pusė raiškos, su glotninimu) → švelnus „bloom“ → ACES / pasirinkti tonai → FXAA;
 *    šešėliai 2048 minkšti + 2-oji kaskada (1024) aplink figūrėlę / kameros tikslą (aštresni šešėliai arti);
 *  – Aukšta: tas pats, raiška iki 2×, šešėliai 4096, stipresnis SSAO, be LOD (Vidutinė – < 3 px).
 * Automatinė: pradinis lygis pagal vaizdo plokštę (programinis WebGL → Žema; integruota (Intel, Mali, Adreno…) → Vidutinė; kita → Aukšta),
 * tada kas 2 s: jei kadrų dažnis < 50 FPS (vaizdas piešiamas nepertraukiamai) – lygis žemyn; jei laikomas ekrano dažnis (~60) 12 s –
 * bandoma aukštyn (ne dažniau kaip kas 60 s ir ne į lygį, nuo kurio ką tik nusileista).
 * Nuotraukos, video, PDF vaizdai piešiami savais keliais (e-view.js) – šis failas jų nekeičia. FXAA – pagal NVIDIA FXAA 3.11
 * (three.js examples/jsm/shaders/FXAAShader.js, MIT), „bloom“ – dvigubo filtro (dual Kawase) schema, SSAO – savas (kaip ACC_FS).
 */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (v) => v / 100;

  const Q = {
    low: { name: 'Žema', pr: 0.75, shadow: 1024, soft: false, post: false, ao: 0, bloom: 0, lodPx: 7 },
    med: { name: 'Vidutinė', pr: 1, shadow: 2048, soft: true, post: true, ao: 0.6, bloom: 0.06, lodPx: 3, near: 7, nearMap: 1024 },
    high: { name: 'Aukšta', pr: 2, shadow: 4096, soft: true, post: true, ao: 0.75, bloom: 0.08, lodPx: 0, near: 9, nearMap: 2048 },
  };
  const ORDER = ['low', 'med', 'high'];
  N.GFX_LEVELS = Q;

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // SSAO: normalė iš gylio, 12 mėginių pusrutulyje, stabilus 4×4 triukšmas (išlyginamas glotninimu)
  const AO_FS = `
    uniform sampler2D tDepth; uniform mat4 proj; uniform mat4 invProj; uniform vec2 res; uniform float radius;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
    float bayer(vec2 p){ p = mod(floor(p), 4.0); return mod(p.x * 4.0 + p.y * 7.0 + p.x * p.y * 3.0, 16.0) / 16.0; }
    void main(){
      float d = texture2D(tDepth, vUv).x;
      if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec2 px = 1.0 / res;
      vec3 Pp = viewPos(vUv);
      vec3 pr = viewPos(vUv + vec2(px.x, 0.0)) - Pp, pl = Pp - viewPos(vUv - vec2(px.x, 0.0));
      vec3 pu = viewPos(vUv + vec2(0.0, px.y)) - Pp, pd = Pp - viewPos(vUv - vec2(0.0, px.y));
      vec3 dx = abs(pr.z) < abs(pl.z) ? pr : pl, dy = abs(pu.z) < abs(pd.z) ? pu : pd;
      vec3 Nn = normalize(cross(dx, dy));
      if (dot(Nn, Pp) > 0.0) Nn = -Nn;
      float seed = bayer(gl_FragCoord.xy);
      vec3 t1 = normalize(abs(Nn.y) < 0.9 ? cross(Nn, vec3(0.0, 1.0, 0.0)) : cross(Nn, vec3(1.0, 0.0, 0.0)));
      vec3 t2 = cross(Nn, t1);
      vec3 Pb = Pp + Nn * (0.003 * abs(Pp.z));
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float r1 = fract(seed + fi * 0.618034), ph = 6.2831853 * fract(seed * 7.0 + fi * 0.381966);
        float st = sqrt(r1), ct = sqrt(1.0 - r1);
        vec3 dir = t1 * cos(ph) * st + t2 * sin(ph) * st + Nn * ct;
        float s = (fi + 1.0) / 12.0; s = mix(0.12, 1.0, s * s);
        vec3 S = Pb + dir * radius * s;
        vec4 c = proj * vec4(S, 1.0);
        vec2 suv = c.xy / c.w * 0.5 + 0.5;
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
        float sz = viewPos(suv).z;
        float range = smoothstep(0.0, 1.0, radius / max(1e-4, abs(Pp.z - sz)));
        occ += (sz >= S.z + 0.01 + 0.003 * abs(Pp.z) ? 1.0 : 0.0) * range;
      }
      float ao = clamp(1.0 - occ / 12.0, 0.0, 1.0);
      gl_FragColor = vec4(ao, ao, ao, 1.0);
    }`;
  // gylį gerbiantis glotninimas (4×4 triukšmui išlyginti), dir – (1,0) arba (0,1)
  const BLUR_FS = `
    uniform sampler2D tAo; uniform sampler2D tDepth; uniform vec2 res; uniform vec2 dir; uniform float near; uniform float far;
    varying vec2 vUv;
    float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
    void main(){
      float z0 = lin(texture2D(tDepth, vUv).x), sum = 0.0, wsum = 0.0;
      for (int i = -3; i <= 3; i++) {
        vec2 uv = vUv + dir * float(i) / res;
        float z = lin(texture2D(tDepth, uv).x);
        float w = exp(-abs(z - z0) / (0.04 * z0 + 0.02)) * (1.0 - abs(float(i)) / 4.5);
        sum += texture2D(tAo, uv).r * w; wsum += w;
      }
      float a = sum / max(wsum, 1e-4);
      gl_FragColor = vec4(a, a, a, 1.0);
    }`;
  // bloom: šviesių vietų atranka (minkštas slenkstis) + dvigubo filtro mažinimas / didinimas
  const PRE_FS = `
    uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv;
    void main(){
      vec3 c = (texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb) * 0.25;
      float l = max(c.r, max(c.g, c.b));
      float k = clamp(l - thr * 0.6, 0.0, thr * 0.8); k = k * k / (4.0 * thr * 0.8 + 1e-4);
      float w = max(k, l - thr) / max(l, 1e-4);
      gl_FragColor = vec4(min(c * w, vec3(30.0)), 1.0);
    }`;
  const DOWN_FS = `
    uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(t, vUv).rgb * 4.0 + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb;
      gl_FragColor = vec4(c / 8.0, 1.0);
    }`;
  const UP_FS = `
    uniform sampler2D t; uniform sampler2D tAdd; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(t, vUv + vec2(-px.x * 2.0, 0.0)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb * 2.0 + texture2D(t, vUv + vec2(0.0, px.y * 2.0)).rgb
        + texture2D(t, vUv + vec2(px.x, px.y)).rgb * 2.0 + texture2D(t, vUv + vec2(px.x * 2.0, 0.0)).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb * 2.0
        + texture2D(t, vUv + vec2(0.0, -px.y * 2.0)).rgb + texture2D(t, vUv + vec2(-px.x, -px.y)).rgb * 2.0;
      gl_FragColor = vec4(c / 12.0 + texture2D(tAdd, vUv).rgb, 1.0);
    }`;
  // sudėjimas: spalva × AO + bloom → tonai (pasirinktas režimas, ekspozicija) → sRGB; švelni vinjetė
  const COMP_FS = `
    #include <tonemapping_pars_fragment>
    uniform sampler2D tColor; uniform sampler2D tAo; uniform sampler2D tBloom; uniform float aoK; uniform float bloomK; uniform float vig; uniform float tm;
    varying vec2 vUv;
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
    void main(){
      vec3 c = texture2D(tColor, vUv).rgb;
      if (aoK > 0.0) { float a = texture2D(tAo, vUv).r; c *= mix(1.0, a, aoK); }
      if (bloomK > 0.0) c += texture2D(tBloom, vUv).rgb * bloomK;
      c = tm < 0.5 ? NamasNeutral(c) : tm < 1.5 ? NamasAgX(c) : ACESFilmicToneMapping(c);
      vec2 q = vUv - 0.5; c *= 1.0 - vig * pow(length(q) * 1.35, 2.6);
      c = srgb(clamp(c, 0.0, 1.0));
      gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); // alfa – šviesis FXAA
    }`;
  // FXAA (NVIDIA FXAA 3.11 „quality“ supaprastinta, pagal three.js FXAAShader, MIT)
  const FXAA_FS = `
    uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    float L(vec2 uv){ return texture2D(t, uv).a; }
    void main(){
      vec4 c = texture2D(t, vUv);
      float lM = c.a, lN = L(vUv + vec2(0.0, px.y)), lS = L(vUv - vec2(0.0, px.y)), lE = L(vUv + vec2(px.x, 0.0)), lW = L(vUv - vec2(px.x, 0.0));
      float mx = max(lM, max(max(lN, lS), max(lE, lW))), mn = min(lM, min(min(lN, lS), min(lE, lW))), rng = mx - mn;
      if (rng < max(0.0312, mx * 0.125)) { gl_FragColor = vec4(c.rgb, 1.0); return; }
      float lNW = L(vUv + vec2(-px.x, px.y)), lNE = L(vUv + px), lSW = L(vUv - px), lSE = L(vUv + vec2(px.x, -px.y));
      float eH = abs(lNW + lNE - 2.0 * lN) + 2.0 * abs(lW + lE - 2.0 * lM) + abs(lSW + lSE - 2.0 * lS);
      float eV = abs(lNW + lSW - 2.0 * lW) + 2.0 * abs(lN + lS - 2.0 * lM) + abs(lNE + lSE - 2.0 * lE);
      bool hor = eH >= eV;
      float l1 = hor ? lS : lW, l2 = hor ? lN : lE;
      float g1 = abs(l1 - lM), g2 = abs(l2 - lM);
      float step = hor ? px.y : px.x;
      float lAvg; if (g1 >= g2) { step = -step; lAvg = 0.5 * (l1 + lM); } else lAvg = 0.5 * (l2 + lM);
      float gS = 0.25 * max(g1, g2);
      vec2 uv = vUv; if (hor) uv.y += step * 0.5; else uv.x += step * 0.5;
      vec2 off = hor ? vec2(px.x, 0.0) : vec2(0.0, px.y);
      vec2 u1 = uv - off, u2 = uv + off;
      float e1 = L(u1) - lAvg, e2 = L(u2) - lAvg; bool r1 = abs(e1) >= gS, r2 = abs(e2) >= gS;
      for (int i = 0; i < 8; i++) {
        if (r1 && r2) break;
        float q = i < 3 ? 1.0 : (i < 6 ? 2.0 : 4.0);
        if (!r1) { u1 -= off * q; e1 = L(u1) - lAvg; r1 = abs(e1) >= gS; }
        if (!r2) { u2 += off * q; e2 = L(u2) - lAvg; r2 = abs(e2) >= gS; }
      }
      float d1 = hor ? vUv.x - u1.x : vUv.y - u1.y, d2 = hor ? u2.x - vUv.x : u2.y - vUv.y;
      bool near1 = d1 < d2; float dm = min(d1, d2), tot = d1 + d2;
      bool lMs = lM < lAvg; bool good = ((near1 ? e1 : e2) < 0.0) != lMs;
      float po = good ? -dm / tot + 0.5 : 0.0;
      float la = (2.0 * (lN + lS + lE + lW) + lNW + lNE + lSW + lSE) / 12.0;
      float sub = clamp(abs(la - lM) / rng, 0.0, 1.0); sub = (-2.0 * sub + 3.0) * sub * sub; sub = sub * sub * 0.75;
      po = max(po, sub);
      vec2 fuv = vUv; if (hor) fuv.y += po * step; else fuv.x += po * step;
      gl_FragColor = vec4(texture2D(t, fuv).rgb, 1.0);
    }`;

  function quadPass(fs, uniforms, defines) {
    const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, defines: defines || {}, depthTest: false, depthWrite: false });
    m.toneMapped = false;
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), m);
    q.frustumCulled = false;
    const sc = new T.Scene(); sc.add(q);
    return { m, sc, u: uniforms };
  }
  const OCAM = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /** Vaizdo plokštės klasė: 'soft' (programinis), 'igpu' (integruota / telefonas), 'gpu'. */
  function gpuClass(r) {
    try {
      const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      const s = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
      if (/swiftshader|llvmpipe|software|softpipe|basic render/.test(s)) return 'soft';
      if (/intel|mali|adreno|powervr|apple gpu|videocore|uhd|iris/.test(s) && !/arc\b/.test(s)) return 'igpu';
      return 'gpu';
    } catch (e) { return 'igpu'; }
  }
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* privatus režimas */ } return null; };

  /** Kokybės nustatymas: 'auto' | 'low' | 'med' | 'high'. Grąžina faktinį lygį. */
  P.setQuality = function (q) {
    if (!['auto', 'low', 'med', 'high'].includes(q)) q = 'auto';
    this.gfxPref = q;
    LS('nk-gfx', q);
    const g = this._gfx || (this._gfx = { iv: [], lastDown: 0, downFrom: null, okT: 0, t: 0 });
    if (q === 'auto') { if (!g.autoLevel) g.autoLevel = { soft: 'low', igpu: 'med', gpu: 'high' }[gpuClass(this.renderer)]; this._applyLevel(g.autoLevel); }
    else this._applyLevel(q);
    return this.gfxLevel;
  };
  P.getQuality = function () { return { pref: this.gfxPref || 'auto', level: this.gfxLevel, name: Q[this.gfxLevel] ? Q[this.gfxLevel].name : '', fps: this._gfx ? Math.round(this._gfx.fps || 0) : 0, gpu: gpuClass(this.renderer) }; };
  P._applyLevel = function (lv) {
    const q = Q[lv] || Q.med, r = this.renderer, prev = this.gfxLevel;
    this.gfxLevel = lv;
    const dpr = window.devicePixelRatio || 1;
    r.setPixelRatio(Math.min(q.pr, lv === 'high' ? Math.max(1, dpr) : q.pr));
    const sun = this.sun;
    if (sun && sun.shadow.mapSize.x !== q.shadow) {
      sun.shadow.mapSize.set(q.shadow, q.shadow);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    const st = q.soft ? T.PCFSoftShadowMap : T.PCFShadowMap;
    if (r.shadowMap.type !== st) {
      r.shadowMap.type = st;
      this._recompile();
    }
    // I prašymas: artimiausias šviestuvas meta šešėlį (tik „Aukšta“; pasikeitus šviestuvui – perpiešiamas)
    const L0 = this.lampLights && this.lampLights[0], ls = lv === 'high';
    if (L0 && L0.castShadow !== ls) { L0.castShadow = ls; if (ls) { L0.shadow.mapSize.set(512, 512); L0.shadow.bias = -0.002; L0.shadow.autoUpdate = false; L0.shadow.needsUpdate = true; } this._recompile(); }
    if (this.setHighQuality && (lv === 'high') !== !!this.hq) this.setHighQuality(lv === 'high'); // R2: nuotraukinės (skenuotos) medžiagos – tik „Aukšta“
    if (prev !== lv && this.opts && this.opts.onQuality) { try { this.opts.onQuality(lv); } catch (e) { console.error(e); } }
    this.resize();
    this.dirty = true;
  };

  /* ---------- LOD: smulkūs daiktai toli – nepiešiami (tik šiame kadre; nuotraukos, video – visi) ---------- */
  P._lodList = function () {
    const ctx = this.ctx;
    if (this._lod && this._lod.ctx === ctx) return this._lod;
    const items = [];
    for (const o of this.root.children) {
      const pk = o.userData && o.userData.pick;
      if (!(pk && pk.kind === 'item') && o.userData.part !== 'item') continue;
      const b = new T.Box3().setFromObject(o);
      if (b.isEmpty()) continue;
      const s = b.getBoundingSphere(new T.Sphere());
      items.push({ o, c: s.center, r: s.radius });
    }
    this._lod = { ctx, items, hide: [], t: 0 };
    return this._lod;
  };
  P._lodPre = function (now) {
    const q = Q[this.gfxLevel];
    if (!q || !q.lodPx || !this.p) return null;
    const L = this._lodList();
    if (now - L.t > 250) {
      L.t = now;
      // ekrano dydžio kriterijus: daiktas, kurio skersmuo ekrane < q.lod pikselių dalies, nepiešiamas (smulkmenos toli)
      const c = this.cam.position, out = [], H = this.renderer.domElement.height || 800;
      const k = H / (2 * Math.tan(((this.cam.fov || 50) * Math.PI) / 360));
      for (const it of L.items) {
        if (!it.o.visible) continue;
        const d = Math.max(0.01, c.distanceTo(it.c) - it.r);
        if ((2 * it.r * k) / d < q.lodPx) out.push(it.o);
      }
      L.hide = out;
    }
    const hid = [];
    for (const o of L.hide) if (o.visible) { o.visible = false; hid.push(o); }
    return hid;
  };

  /* ---------- Kaskadiniai šešėliai (2 kaskados) ----------
   * Kaskada 0 – visas namas ir sklypas (e-view.js _fitSun, saulė); kaskada 1 – aplink figūrėlę ar kameros tikslą (spindulys 7–9 m,
   * didelės raiškos). Antra kryptinė šviesa „sunNear“ (stiprumas 0) tik piešia savo šešėlių žemėlapį; šviesos skaičiavime (lights_fragment_begin)
   * saulės šešėlis imamas iš artimos kaskados, jei taškas joje (kraštuose – sklandus perėjimas), kitaip – iš tolimos. */
  (function patchCascade() {
    const S = T.ShaderChunk, c = S && S.lights_fragment_begin;
    if (!c || c.includes('nkCasc')) return;
    const line = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
    if (!c.includes(line)) { console.warn('Kaskadinių šešėlių šešėliuoklė nepakeista'); return; }
    const rep = `#if NUM_DIR_LIGHT_SHADOWS > 1
		if ( UNROLLED_LOOP_INDEX == 0 && directLight.visible && receiveShadow ) { // nkCasc
			vec4 nkC = vDirectionalShadowCoord[ 1 ]; vec3 nkP = nkC.xyz / nkC.w;
			float nkE = ( nkP.z <= 1.0 && nkP.z >= 0.0 ) ? min( min( nkP.x, 1.0 - nkP.x ), min( nkP.y, 1.0 - nkP.y ) ) : -1.0;
			float nkS;
			if ( nkE > 0.06 ) nkS = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, nkC );
			else {
				nkS = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
				if ( nkE > 0.0 ) nkS = mix( nkS, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, nkC ), nkE / 0.06 );
			}
			directLight.color *= nkS;
		} else if ( UNROLLED_LOOP_INDEX > 1 ) { // 1 – artimos kaskados šviesa (stiprumas 0): šešėlio jai skaičiuoti nereikia
			${line}
		}
		#else
		${line}
		#endif`;
    S.lights_fragment_begin = c.replace(line, rep);
  })();
  P._nearLight = function () {
    if (this.sunNear || !this.sun) return this.sunNear;
    const L = (this.sunNear = new T.DirectionalLight('#ffffff', 0));
    L.castShadow = true;
    L.shadow.bias = this.sun.shadow.bias; L.shadow.normalBias = this.sun.shadow.normalBias * 0.6;
    L.shadow.mapSize.set(2048, 2048);
    L.shadow.autoUpdate = false;
    L.name = 'saule-arti';
    // po saulės – kad būtų antras šešėlį metantis kryptinis šaltinis (indeksas 1)
    const sc = this.scene, i = sc.children.indexOf(this.sun);
    sc.add(L, L.target);
    if (i >= 0) { sc.children.splice(sc.children.indexOf(L), 1); sc.children.splice(i + 1, 0, L); }
    return L;
  };
  P._shadowNear = function () {
    const q = Q[this.gfxLevel], sun = this.sun, L = this.sunNear;
    if (!sun || !L || !this.p) return;
    const on = !!(q && q.near);
    if (L.castShadow !== on) { L.castShadow = on; this._recompile(); }
    if (!on) return;
    const R = q.near;
    const w = this.walk, walk = this.mode === 'walk' && w.placed;
    const ctr = walk ? new T.Vector3(M(w.x), w.fy + 1, M(w.y)) : this.orbit.target.clone();
    // tolimas vaizdas (didelis orbitos spindulys) – kaskada aplink tikslą, bet didesnė
    const RR = walk ? R : N.clamp(this.orbit.radius * 0.45, R, R * 2.5);
    const dir = this.sunDir.clone().normalize();
    if (L.shadow.mapSize.x !== q.nearMap) { L.shadow.mapSize.set(q.nearMap, q.nearMap); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } this._shC = null; }
    // perpiešiama tik nutolus > 1/3 spindulio nuo kaskados centro, pasikeitus dydžiui ar saulės krypčiai (ne kiekvienu žingsniu)
    if (this._shC && this._shC.distanceTo(ctr) < RR / 3 && this._shR === RR && this._shD && this._shD.distanceTo(dir) < 1e-4) return;
    // centras apvalinamas šviesos erdvės tekselio tinkleliu – perpiešiant šešėlių kraštai „nešokinėja“
    const tex = (2 * RR) / L.shadow.mapSize.x;
    const up = Math.abs(dir.y) > 0.99 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const ax = new T.Vector3().crossVectors(up, dir).normalize(), ay = new T.Vector3().crossVectors(dir, ax);
    const u = Math.round(ctr.dot(ax) / tex) * tex, v = Math.round(ctr.dot(ay) / tex) * tex, d = ctr.dot(dir);
    const snapped = ax.multiplyScalar(u).add(ay.multiplyScalar(v)).add(dir.clone().multiplyScalar(d));
    this._shC = ctr.clone(); this._shR = RR; this._shD = dir.clone();
    const sc = L.shadow.camera;
    sc.left = -RR; sc.right = RR; sc.top = RR; sc.bottom = -RR; sc.near = 0.5; sc.far = 150;
    sc.updateProjectionMatrix();
    L.position.copy(snapped).addScaledVector(dir, 70);
    L.target.position.copy(snapped);
    L.target.updateMatrixWorld(); L.updateMatrixWorld();
    L.shadow.needsUpdate = true;
  };
  P._recompile = function () { this.scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true)); }); };

  { const sp = P.setProject; P.setProject = function () { this._nearLight(); return sp.apply(this, arguments); }; }
  /* ---------- Šešėlių žemėlapis – ne kiekvieną kadrą (sparta) ----------
   * Anksčiau šešėliai buvo perpiešiami kiekvienam kadrui (visa scena dar kartą). Dabar – tik kai kas nors pasikeitė: perstatyta scena,
   * šviesa / saulė, matomi aukštai, šešėlių kaskada pasislinko; be to, kol vaizdas keičiasi, ne dažniau kaip kas 0,7 s (daiktų tempimas ir pan.). */
  ['rebuild', '_fitSun', '_updateVisibility', '_applyLight', 'setFocusLevel', 'setCutaway'].forEach((fn) => {
    const o = P[fn];
    if (typeof o !== 'function') return;
    P[fn] = function () { this._shDirty = true; return o.apply(this, arguments); };
  });
  P._shadowSched = function (now) {
    // saulės šešėlis: LightShadow.autoUpdate = false – kitos vietos (nuotraukos, video) pačios nustato sun.shadow.needsUpdate
    const sh = this.sun && this.sun.shadow;
    if (!sh) return;
    if (sh.autoUpdate) sh.autoUpdate = false;
    // ėjimo režime niekas neredaguojama – tik pažymėti pokyčiai (kaskados poslinkis); kitur – dar ir kas 0,7 s (tempimas, statybų eiga)
    if (this._shDirty || this.ctx !== this._shCtx || (this.mode !== 'walk' && now - (this._shT || 0) > 700)) {
      this._shDirty = false; this._shCtx = this.ctx; this._shT = now;
      sh.needsUpdate = true;
    }
  };
  /* ---------- Atspindžiai viduje: aukšto atspindžių zondas (kubinė kamera → PMREM) ----------
   * Lauke aplinkos žemėlapis – dangus (e-view.js). Vaikštant name (Vidutinė / Aukšta) – to aukšto zondas: namo vidus su langais,
   * todėl grindys, stiklas, chromas atspindi kambarį, o ne dangų. Kuriamas vieną kartą aukštui (128 px), perkuriamas pasikeitus
   * scenai ar šviesai. */
  P._probeEnv = function () {
    const q = Q[this.gfxLevel], w = this.walk;
    const sky = this.envRT ? this.envRT.texture : null;
    let want = sky;
    if (q && q.post && this.mode === 'walk' && w.placed && this.p && this._insideAt && this._insideAt(w.x, w.y, w.level)) {
      const key = this.ctx && (this._envKey || '') + '|' + w.level;
      const pr = (this._probes = this._probes || new Map());
      if (this._probeCtx !== this.ctx) { pr.forEach((t) => t.dispose()); pr.clear(); this._probeCtx = this.ctx; }
      let t = pr.get(key);
      if (!t && !this._probeBusy) t = this._probeMake(w.level, key);
      if (t) want = t.texture;
    }
    if (want && this.scene.environment !== want) this.scene.environment = want;
  };
  P._probeMake = function (li, key) {
    const p = this.p, b = this._bbox ? this._bbox() : null;
    if (!b || !isFinite(b.x0)) return null;
    this._probeBusy = true;
    try {
      const r = this.renderer;
      const crt = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType });
      const cc = new T.CubeCamera(0.1, 80, crt);
      cc.position.set(M((b.x0 + b.x1) / 2), M(N.levelZ(p, li)) + 1.5, M((b.y0 + b.y1) / 2));
      const env0 = this.scene.environment, prevT = r.getRenderTarget(), fig = this._fig, fv = fig && fig.visible;
      this.scene.environment = this.envRT ? this.envRT.texture : null;
      if (fig) fig.visible = false; // figūrėlė zonde neatsispindi
      try { cc.update(r, this.scene); } finally { if (fig) fig.visible = fv; }
      this.scene.environment = env0;
      r.setRenderTarget(prevT);
      this._pm = this._pm || new T.PMREMGenerator(r);
      const t = this._pm.fromCubemap(crt.texture);
      crt.dispose();
      for (const [k, v] of this._probes) if (k.endsWith('|' + li)) { v.dispose(); this._probes.delete(k); } // senas to aukšto zondas
      this._probes.set(key, t);
      return t;
    } catch (e) { console.warn('zondas', e); return null; } finally { this._probeBusy = false; }
  };

  /* ---------- Kadrų dažnis ir automatinis lygis ---------- */
  P._gfxTick = function (now) {
    const g = this._gfx;
    if (!g) return;
    const dt = now - (g.last || 0);
    g.last = now;
    if (dt > 0 && dt < 120) { g.iv.push(dt); if (g.iv.length > 90) g.iv.shift(); }
    else { g.iv.length = 0; return; } // pertrauka – vaizdas nebuvo piešiamas nepertraukiamai
    if (g.iv.length < 45 || now - g.t < 2000) return;
    g.t = now;
    const s = g.iv.slice().sort((a, b) => a - b), med = s[s.length >> 1];
    g.fps = 1000 / med;
    if (this.gfxPref !== 'auto') return;
    const i = ORDER.indexOf(this.gfxLevel);
    if (g.fps < 50 && i > 0) {
      g.downFrom = this.gfxLevel; g.lastDown = now; g.okT = 0; g.iv.length = 0;
      g.autoLevel = ORDER[i - 1]; this._applyLevel(g.autoLevel);
    } else if (g.fps >= 57 && i < ORDER.length - 1) {
      g.okT = g.okT || now;
      if (now - g.okT > 12000 && now - g.lastDown > 60000 && ORDER[i + 1] !== g.downFrom) { g.okT = 0; g.iv.length = 0; g.autoLevel = ORDER[i + 1]; this._applyLevel(g.autoLevel); }
    } else g.okT = 0;
  };

  /* ---------- Pagrindinis kadras ---------- */
  P._renderMain = function () {
    const now = performance.now();
    if (!this.gfxLevel) this.setQuality(LS('nk-gfx') || 'auto');
    this._gfxTick(now);
    this._shadowNear();
    this._shadowSched(now);
    this._probeEnv();
    const hid = this._lodPre(now);
    try {
      const q = Q[this.gfxLevel];
      if (this._slowMs) { const t0 = performance.now(); while (performance.now() - t0 < this._slowMs); } // testams: lėtos plokštės imitacija
      if (!q || !q.post || this._noPost) { this.renderer.render(this.scene, this.cam); this._stat(); return; }
      this._post(q);
    } finally { if (hid) for (const o of hid) o.visible = true; }
  };
  /** Paskutinio scenos kadro piešimo kvietimai ir trikampiai (be apdorojimo pasų) – FPS testui ir rodikliui. */
  P._stat = function () { const i = this.renderer.info.render; this._gfxStats = { calls: i.calls, tris: i.triangles }; };
  P._postInit = function (W, H) {
    const pp = this._pp || (this._pp = {});
    if (pp.W === W && pp.H === H) return pp;
    ['rt', 'ao', 'ao2', 'ldr'].forEach((k) => pp[k] && pp[k].dispose());
    (pp.bl || []).forEach((r) => r.dispose());
    pp.W = W; pp.H = H;
    const dt = new T.DepthTexture(W, H); dt.type = T.UnsignedIntType;
    pp.rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthTexture: dt, depthBuffer: true });
    const hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
    pp.ao = new T.WebGLRenderTarget(hw, hh, { type: T.UnsignedByteType, depthBuffer: false });
    pp.ao2 = new T.WebGLRenderTarget(hw, hh, { type: T.UnsignedByteType, depthBuffer: false });
    pp.ldr = new T.WebGLRenderTarget(W, H, { type: T.UnsignedByteType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    pp.bl = [];
    let w = hw, h = hh;
    for (let i = 0; i < 5; i++) { pp.bl.push(new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: T.HalfFloatType, depthBuffer: false })); w >>= 1; h >>= 1; }
    if (!pp.aoP) {
      pp.aoP = quadPass(AO_FS, { tDepth: { value: null }, proj: { value: new T.Matrix4() }, invProj: { value: new T.Matrix4() }, res: { value: new T.Vector2() }, radius: { value: 0.45 } });
      pp.blurP = quadPass(BLUR_FS, { tAo: { value: null }, tDepth: { value: null }, res: { value: new T.Vector2() }, dir: { value: new T.Vector2() }, near: { value: 0.1 }, far: { value: 100 } });
      pp.preP = quadPass(PRE_FS, { t: { value: null }, px: { value: new T.Vector2() }, thr: { value: 1.0 } });
      pp.downP = quadPass(DOWN_FS, { t: { value: null }, px: { value: new T.Vector2() } });
      pp.upP = quadPass(UP_FS, { t: { value: null }, tAdd: { value: null }, px: { value: new T.Vector2() } });
      pp.compP = quadPass(COMP_FS, { tColor: { value: null }, tAo: { value: null }, tBloom: { value: null }, aoK: { value: 0 }, bloomK: { value: 0 }, vig: { value: 0.12 }, tm: { value: 2 }, toneMappingExposure: { value: 1 } });
      pp.fxP = quadPass(FXAA_FS, { t: { value: null }, px: { value: new T.Vector2() } });
      pp.black = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); pp.black.needsUpdate = true;
    }
    return pp;
  };
  P._post = function (q) {
    const r = this.renderer, cam = this.cam;
    const sz = r.getDrawingBufferSize(new T.Vector2());
    const pp = this._postInit(sz.x, sz.y);
    const prevT = r.getRenderTarget(), tm0 = r.toneMapping;
    r.setRenderTarget(pp.rt);
    r.render(this.scene, cam);
    this._stat();
    // SSAO (pusė raiškos) + glotninimas
    const hw = pp.ao.width, hh = pp.ao.height;
    if (q.ao > 0) {
      const u = pp.aoP.u;
      u.tDepth.value = pp.rt.depthTexture; u.proj.value.copy(cam.projectionMatrix); u.invProj.value.copy(cam.projectionMatrixInverse); u.res.value.set(hw, hh);
      u.radius.value = this.mode === 'walk' ? 0.4 : 0.9;
      r.setRenderTarget(pp.ao); r.render(pp.aoP.sc, OCAM);
      const b = pp.blurP.u; b.tDepth.value = pp.rt.depthTexture; b.res.value.set(hw, hh); b.near.value = cam.near; b.far.value = cam.far;
      b.tAo.value = pp.ao.texture; b.dir.value.set(1, 0); r.setRenderTarget(pp.ao2); r.render(pp.blurP.sc, OCAM);
      b.tAo.value = pp.ao2.texture; b.dir.value.set(0, 1); r.setRenderTarget(pp.ao); r.render(pp.blurP.sc, OCAM);
    }
    // bloom
    if (q.bloom > 0) {
      const bl = pp.bl;
      pp.preP.u.t.value = pp.rt.texture; pp.preP.u.px.value.set(1 / sz.x, 1 / sz.y); pp.preP.u.thr.value = 1.0 / Math.max(0.2, r.toneMappingExposure);
      r.setRenderTarget(bl[0]); r.render(pp.preP.sc, OCAM);
      for (let i = 1; i < bl.length; i++) { pp.downP.u.t.value = bl[i - 1].texture; pp.downP.u.px.value.set(1 / bl[i - 1].width, 1 / bl[i - 1].height); r.setRenderTarget(bl[i]); r.render(pp.downP.sc, OCAM); }
      for (let i = bl.length - 1; i > 0; i--) {
        // grandinė: acc(i-1) = didinimas(acc(i)) + bl[i-1]; acc(paskutinis) = bl[paskutinis]
        const src = i === bl.length - 1 ? bl[i] : this._blTmp(pp, i);
        pp.upP.u.t.value = src.texture; pp.upP.u.tAdd.value = bl[i - 1].texture; pp.upP.u.px.value.set(0.5 / src.width, 0.5 / src.height);
        r.setRenderTarget(this._blTmp(pp, i - 1)); r.render(pp.upP.sc, OCAM);
      }
    }
    // sudėjimas → LDR → FXAA į ekraną
    const c = pp.compP.u;
    c.tColor.value = pp.rt.texture; c.tAo.value = q.ao > 0 ? pp.ao.texture : pp.black; c.aoK.value = q.ao;
    c.tBloom.value = q.bloom > 0 ? this._blTmp(pp, 0).texture : pp.black; c.bloomK.value = q.bloom > 0 ? q.bloom : 0;
    const tmode = this.getTone ? this.getTone().mode : 'aces';
    c.tm.value = tmode === 'neutral' ? 0 : tmode === 'agx' ? 1 : 2;
    c.toneMappingExposure.value = r.toneMappingExposure;
    c.vig.value = this.mode === 'walk' ? 0.14 : 0.08;
    r.setRenderTarget(pp.ldr); r.render(pp.compP.sc, OCAM);
    pp.fxP.u.t.value = pp.ldr.texture; pp.fxP.u.px.value.set(1 / sz.x, 1 / sz.y);
    r.toneMapping = T.NoToneMapping;
    r.setRenderTarget(null);
    try { r.render(pp.fxP.sc, OCAM); } finally { r.toneMapping = tm0; r.setRenderTarget(prevT === pp.rt ? null : prevT); }
  };
  /** Bloom didinimo rezultatų tekstūros (atskiros nuo mažinimo grandinės). */
  P._blTmp = function (pp, i) {
    pp.blU = pp.blU || [];
    const src = pp.bl[i];
    let t = pp.blU[i];
    if (!t || t.width !== src.width || t.height !== src.height) { if (t) t.dispose(); t = pp.blU[i] = new T.WebGLRenderTarget(src.width, src.height, { type: T.HalfFloatType, depthBuffer: false }); }
    return t;
  };
  const _dispose = P.dispose;
  P.dispose = function () {
    const pp = this._pp;
    if (pp) { ['rt', 'ao', 'ao2', 'ldr'].forEach((k) => pp[k] && pp[k].dispose()); (pp.bl || []).concat(pp.blU || []).forEach((t) => t && t.dispose()); }
    if (this._probes) { this._probes.forEach((t) => t.dispose()); this._probes.clear(); }
    return _dispose ? _dispose.apply(this, arguments) : undefined;
  };
})();

/* ================= 3D redagavimas: baldų vilkimas, katalogo įmetimas, dažymas, paryškinimas =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype: _bind, rebuild ir _pick apgaubiami,
 * todėl e-view.js lieka nepakeistas. Naudoja tą patį pritraukimą kaip 2D (N.snapItemAt) ir tą pačią
 * istoriją (N.App.commit → hist). Redaguojama tik apžvalgos režimu, kai projektas neužrakintas.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const G = N.G;
  const M = (cm) => cm / 100;
  const P = N.View3D.prototype;
  const HOV = new T.Color('#6aa8ff');
  const GROUP_LT = { wall: 'Sienos', floor: 'Grindys', ceil: 'Lubos', facade: 'Fasadas' };
  const roomName = (r) => (r && (r.name || (N.ROOM_TYPES[r.type] || {}).name)) || 'Patalpa';
  const baseWallMat = (r) => r.wall || (r.type === 'sauna' ? 'ceil-wood-light' : (N.ROOM_TYPES[r.type] || {}).wall || 'paint-white');

  const hostOf = (v) => (N.App && N.App.v3 === v ? N.App : null);
  const editable = (v) => {
    const a = hostOf(v);
    return !!(a && a.p && v.p && v.ctx && !a.locked && v.mode === 'orbit' && !v._busy && a.step !== 'build' && a.step !== 'cost');
  };
  const rayFrom = (v, e) => {
    const r = v.renderer.domElement.getBoundingClientRect();
    const q = v._ndc ? v._ndc(e.clientX, e.clientY, r) : new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); // kritikas 2 (16): su 2D langelio poslinkiu
    const rc = (v._erc = v._erc || new T.Raycaster());
    rc.setFromCamera(q, v.cam);
    return rc;
  };
  const planeHit = (v, e, y) => {
    const rc = rayFrom(v, e);
    const pt = rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), new T.Vector3());
    return pt ? [pt.x * 100, pt.z * 100] : null;
  };
  const overEl = (el, e) => {
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
    const top = document.elementFromPoint(e.clientX, e.clientY);
    return !top || top === el || el.contains(top);
  };
  const levelAtY = (p, ycm) => {
    let best = 0;
    for (const l of [...p.levels].sort((a, b) => a.idx - b.idx)) if (ycm >= N.levelZ(p, l.idx) - 1) best = l.idx;
    return best;
  };
  const roomAtPt = (p, li, pt, indoor) => p.rooms.find((r) => r.level === li && r.pts.length >= 3 && (!indoor || !N.isOutdoor(r)) && G.inPoly(pt, r.pts)) || null;
  const disposeGroup = (g) => {
    g.traverse((o) => { if (o.userData.own) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); } });
    g.clear();
  };

  /* ---------- Paviršiaus po žymekliu nustatymas (bendra vilkimui, paryškinimui ir dažymui) ---------- */
  /** { kind:'item', id } | { kind:'wall', w, sg, li, room, ext } | { kind:'floor'|'ceil', room, li } | null */
  P._surfHit = function (e, wantItems) {
    const p = this.p;
    if (!p || !this.ctx) return null;
    const rc = rayFrom(this, e);
    const hits = rc.intersectObjects(this.root.children.filter((o) => o.visible), true);
    for (const h of hits) {
      let o = h.object, pk = null, vis = true, lvl = null, part = null, stage = null;
      while (o && o !== this.root) {
        if (!o.visible) { vis = false; break; }
        const u = o.userData;
        if (!pk && u.pick) pk = u.pick;
        if (lvl == null && typeof u.level === 'number') lvl = u.level;
        if (!part && u.part) part = u.part;
        if (!stage && u.stage) stage = u.stage;
        o = o.parent;
      }
      if (!vis) continue;
      const mat = h.object.material;
      if (mat && !Array.isArray(mat) && mat.transparent && mat.opacity < 0.35) continue;
      if (pk && pk.kind === 'item') {
        if (!wantItems) continue; // dažant baldai praleidžiami – galima nudažyti sieną už spintos
        const id = h.object.isInstancedMesh && h.object.userData.instIds && h.instanceId != null ? h.object.userData.instIds[h.instanceId] : pk.id;
        return { kind: 'item', id };
      }
      if (stage === 'ground' || !h.face) return null;
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
      if (n.dot(rc.ray.direction) > 0) n.negate(); // BackSide paviršiai (lubos): normalė į kamerą
      const li = lvl != null ? lvl : levelAtY(p, h.point.y * 100);
      const pt = [h.point.x * 100, h.point.z * 100];
      if ((part === 'floor' || part === 'ceil' || (part === 'finish' && stage === 'interior')) && Math.abs(n.y) > 0.7) {
        const room = roomAtPt(p, li, pt, true);
        if (!room) return null;
        return { kind: n.y > 0 ? 'floor' : 'ceil', room, li };
      }
      if ((part === 'wall' || part === 'facade' || (part === 'finish' && stage === 'interior')) && Math.abs(n.y) < 0.3) {
        const g = N.levelGeom(p, li);
        let best = null;
        for (const w of g.walls) {
          if (w.kind === 'fence') continue;
          const pr = G.proj(w.a, w.b, pt);
          if (pr.t < -0.02 || pr.t > 1.02) continue;
          if (!best || pr.d < best.d) best = { d: pr.d, w, pr };
        }
        if (!best || best.d > best.w.t / 2 + 25) return null;
        const w = best.w, Lw = G.dist(w.a, w.b);
        const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], wn = [-u[1], u[0]];
        const sg = n.x * wn[0] + n.z * wn[1] >= 0 ? 1 : -1;
        // kambarys ties spustelėjimo vieta (ilga siena gali ribotis su keliais kambariais)
        const sAt = N.clamp(best.pr.t, 0, 1) * Lw, off = w.t / 2 + 15;
        const at = [w.a[0] + u[0] * sAt, w.a[1] + u[1] * sAt];
        const room = roomAtPt(p, li, [at[0] + wn[0] * off * sg, at[1] + wn[1] * off * sg], false);
        let s0 = 0, s1 = Lw;
        const idx = room ? N.roomSideIdx(room, w.a, w.b) : -1;
        if (idx >= 0) {
          const ea = room.pts[idx], eb = room.pts[(idx + 1) % room.pts.length];
          const ta = (ea[0] - w.a[0]) * u[0] + (ea[1] - w.a[1]) * u[1], tb = (eb[0] - w.a[0]) * u[0] + (eb[1] - w.a[1]) * u[1];
          s0 = Math.max(0, Math.min(ta, tb)); s1 = Math.min(Lw, Math.max(ta, tb));
        }
        return { kind: 'wall', w, sg, li, room, ext: !room || N.isOutdoor(room), s0, s1 };
      }
      return null;
    }
    return null;
  };
  P._instOf = function (id) {
    const out = [];
    for (const m of this.root.children) {
      if (!m.isInstancedMesh || !m.userData.instIds) continue;
      m.userData.instIds.forEach((x, i) => { if (x === id) out.push([m, i]); });
    }
    return out;
  };

  /* ---------- 1. Pažymėto baldo vilkimas 3D ---------- */
  P._dragApply = function () {
    const d = this._drag;
    if (!d) return;
    const g = d.grp;
    if (g) {
      g.position.x = M(d.x); g.position.z = M(d.y);
      g.rotation.y = -(d.rot * Math.PI) / 180;
      g.updateMatrix();
      for (const [m, i] of d.inst) { m.setMatrixAt(i, g.matrix); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; }
    }
    if (this._gz && this._gz.visible) { this._gz.position.x = M(d.x); this._gz.position.z = M(d.y); }
    this.dirty = true;
  };
  P._dragSnap = function (e) {
    const d = this._drag, a = hostOf(this);
    if (!d || !a) return;
    const t0 = performance.now();
    if (e) d.last = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    const ev = d.last;
    const f = ev && planeHit(this, ev, d.yPlane);
    if (!f) return;
    const it = d.it;
    if (!axisMove(d, f, !!ev.altKey)) {
      const r = N.snapItemAt(a.p, d.li, Object.assign({}, it, { rot: d.rot }), [f[0] + d.off[0], f[1] + d.off[1]], !!ev.altKey);
      d.x = r.x; d.y = r.y;
      if (r.rot != null) d.rot = r.rot;
    }
    this._dragApply();
    this._editTip(`${ev.altKey ? 'Laisvai' : 'Pritraukiama'} · Δ ${Math.round(Math.hypot(d.x - d.x0, d.y - d.y0))} cm · ${Math.round(d.rot)}°  —  Alt – be pritraukimo, R – 90°, Shift+R – 15°, Esc – atšaukti`);
    (this._dragStats = this._dragStats || []).push(performance.now() - t0);
    if (this._dragStats.length > 600) this._dragStats.shift();
  };
  P._dragEnd = function (commit) {
    const d = this._drag;
    if (!d) return;
    this._drag = null;
    const a = hostOf(this);
    const el = this.renderer.domElement;
    el.style.cursor = '';
    this.selGroup.visible = true;
    this._editTip(null);
    const moved = d.active && (Math.abs(d.x - d.x0) > 0.05 || Math.abs(d.y - d.y0) > 0.05 || Math.abs(d.rot - d.rot0) > 0.01);
    if (commit && moved && a && a.p.items.includes(d.it)) {
      d.it.x = d.x; d.it.y = d.y; d.it.rot = ((d.rot % 360) + 360) % 360;
      a.commit(); // ta pati istorija kaip 2D – Ctrl+Z atšaukia
      this.rebuild();
      this._afterDrop(d.id);
      return;
    }
    if (d.active) { d.x = d.x0; d.y = d.y0; d.rot = d.rot0; this._drag = d; this._dragApply(); this._drag = null; this._updateSel(); }
  };
  P._editDown = function (e) {
    if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || this._paint || !editable(this)) return;
    const a = hostOf(this);
    const s = a.sel;
    // E3 (kritikas 2): judinimo rankenėlė (rodyklės X / Z, žiedas – laisvai) – tik judinimo režime pažymėtam baldui ar medžiui
    const gz = s && s.kind === 'item' && this._gzHit ? this._gzHit(e) : null;
    // vilkti galima bet kurį baldą be išankstinio pažymėjimo: tempimas prasideda po 4 px, kitaip – tik pažymima;
    // kamera sukasi tik paspaudus tuščią vietą. Lietimu – tik jau pažymėtą (vienas pirštas kitaip suka vaizdą).
    const hit = gz ? { kind: 'item', id: s.id } : this._surfHit(e, true);
    if (!hit || hit.kind !== 'item') return;
    // E1.4 (KELIONE 6): vienu paspaudimu niekas nejuda – baldas ar medis tempiamas tik judinimo režime (dukart paspaudus);
    // kitaip paspaudimas tik pažymi, o tempimas suka kamerą (e-view.js).
    const MM = N.MoveMode, me = { kind: 'item', id: hit.id };
    if (MM) {
      if (!MM.is(me)) MM.press(me, e.clientX, e.clientY);
      if (!MM.is(me)) return;
      if (!(s && s.kind === 'item' && s.id === hit.id)) a.pick3d(me);
    }
    if (e.pointerType === 'touch' && !(s && s.kind === 'item' && s.id === hit.id) && !(MM && MM.is(me))) return;
    const it = a.p.items.find((x) => x.id === hit.id);
    const def = it && N.ITEMS[it.cat];
    if (!def) return;
    const li = it.level || 0;
    const y = M(N.levelZ(a.p, li));
    const f = planeHit(this, e, y);
    if (!f) return;
    e.stopImmediatePropagation(); // e-view.js pasukimas neprasideda
    e.preventDefault();
    const el = this.renderer.domElement;
    el.focus();
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
    this._drag = {
      id: it.id, it, li, yPlane: y, off: [it.x - f[0], it.y - f[1]], sx: e.clientX, sy: e.clientY, active: false,
      x0: it.x, y0: it.y, rot0: it.rot || 0, x: it.x, y: it.y, rot: it.rot || 0,
      grp: this.ctx.pick.get(it.id), inst: this._instOf(it.id), last: { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey },
      axis: gz ? gz.axis : null,
    };
    if (gz) { this._drag.active = true; this.selGroup.visible = false; el.style.cursor = 'grabbing'; } // rankenėlė – tempimas iškart
  };
  const planeY = (d) => d.yPlane;
  P._dragMove = function (e) {
    const d = this._drag;
    if (!d) return false;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return true;
      d.active = true;
      const a0 = hostOf(this);
      if (a0 && !(a0.sel && a0.sel.kind === 'item' && a0.sel.id === d.id)) a0.pick3d({ kind: 'item', id: d.id });
      this.selGroup.visible = false;
      this._hoverSet(null);
      this.renderer.domElement.style.cursor = 'grabbing';
    }
    const t0 = performance.now();
    d.last = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    const f = planeHit(this, d.last, planeY(d));
    if (!f) return true;
    const a = hostOf(this);
    if (!axisMove(d, f, !!e.altKey)) {
      const r = N.snapItemAt(a.p, d.li, Object.assign({}, d.it, { rot: d.rot }), [f[0] + d.off[0], f[1] + d.off[1]], !!e.altKey);
      d.x = r.x; d.y = r.y;
      if (r.rot != null) d.rot = r.rot;
    }
    this._dragApply();
    this._editTip(`${e.altKey ? 'Laisvai' : 'Pritraukiama'} · pastumta ${Math.round(Math.hypot(d.x - d.x0, d.y - d.y0))} cm · ${Math.round(d.rot)}°  —  Alt – be pritraukimo, R – 90°, Shift+R – 15°, Esc – atšaukti`);
    (this._dragStats = this._dragStats || []).push(performance.now() - t0);
    if (this._dragStats.length > 600) this._dragStats.shift();
    return true;
  };
  P._dragRotate = function (deg) {
    const d = this._drag;
    if (!d || !d.active) return;
    d.rot = (((d.rot + deg) % 360) + 360) % 360;
    // pakartotinai pritraukiame su nauja kryptimi
    const ev = d.last;
    const f = ev && planeHit(this, ev, planeY(d));
    if (f) {
      const r = N.snapItemAt(hostOf(this).p, d.li, Object.assign({}, d.it, { rot: d.rot }), [f[0] + d.off[0], f[1] + d.off[1]], !!ev.altKey);
      d.x = r.x; d.y = r.y;
      if (r.rot != null) d.rot = r.rot;
    }
    this._dragApply();
  };
  P._editTip = function (txt) {
    let t = this._tipEl;
    if (!t) {
      t = this._tipEl = document.createElement('div');
      t.className = 'v3etip';
      this.el.parentNode.appendChild(t);
    }
    t.hidden = !txt;
    if (txt) t.textContent = txt;
  };

  /* ---------- 4. Paryškinimas po žymekliu ---------- */
  P._hoverSet = function (hit) {
    const key = !hit ? '' : hit.kind === 'item' ? 'i' + hit.id : hit.kind === 'wall' ? 'w' + (hit.w.id || hit.w.a + hit.w.b) + hit.sg + hit.li + (hit.room ? hit.room.id : '') : hit.kind + hit.room.id;
    const pm = this._paint && this._paint.mat;
    const k2 = key + '|' + (pm || '');
    if (k2 === this._hovKey) return;
    this._hovKey = k2;
    let g = this._hov;
    if (!g) { g = this._hov = new T.Group(); g.renderOrder = 5; this.scene.add(g); }
    disposeGroup(g);
    this.dirty = true;
    const el = this.renderer.domElement;
    const a = hostOf(this);
    el.style.cursor = this._paint ? (hit ? 'crosshair' : 'not-allowed') : hit && hit.kind === 'item' ? 'grab' : '';
    if (!hit || !this.p) return;
    const p = this.p;
    const colr = pm && N.MAT[pm] ? new T.Color(N.MAT[pm].color) : HOV;
    const op = pm ? 0.5 : 0.16;
    const basic = () => new T.MeshBasicMaterial({ color: colr, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (hit.kind === 'item') {
      if (this._paint) return;
      const obj = this.ctx && this.ctx.pick.get(hit.id);
      if (!obj) return;
      obj.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(obj);
      if (box.isEmpty()) return;
      box.expandByScalar(0.015);
      const h = new T.Box3Helper(box, HOV);
      h.userData.own = true;
      g.add(h);
      return;
    }
    if (hit.kind === 'wall') {
      const w = hit.w, Lw = G.dist(w.a, w.b);
      const u = [(w.b[0] - w.a[0]) / Lw, (w.b[1] - w.a[1]) / Lw], n = [-u[1] * hit.sg, u[0] * hit.sg];
      const L = N.getLevel(p, hit.li) || { height: 270, slab: 25 };
      const z0 = M(N.levelZ(p, hit.li)), z1 = z0 + M(hit.ext ? L.height + (L.slab || 0) : L.height);
      const k = w.t / 2 + 0.8;
      const s0 = hit.s0 != null ? hit.s0 : 0, s1 = hit.s1 != null ? hit.s1 : Lw;
      const P0 = [w.a[0] + u[0] * s0 + n[0] * k, w.a[1] + u[1] * s0 + n[1] * k], P1 = [w.a[0] + u[0] * s1 + n[0] * k, w.a[1] + u[1] * s1 + n[1] * k];
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([M(P0[0]), z0, M(P0[1]), M(P1[0]), z0, M(P1[1]), M(P1[0]), z1, M(P1[1]), M(P0[0]), z1, M(P0[1])], 3));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new T.Mesh(geo, basic());
      m.userData.own = true;
      g.add(m);
      const lg = geo.clone(); lg.setIndex(null);
      const ln = new T.LineLoop(lg, new T.LineBasicMaterial({ color: colr }));
      ln.userData.own = true;
      g.add(ln);
      return;
    }
    // grindys / lubos (tik dažant)
    if (!this._paint) return;
    const r = hit.room;
    const L = N.getLevel(p, hit.li) || { height: 270 };
    const y = M(N.levelZ(p, hit.li)) + (hit.kind === 'ceil' ? M(L.height) - 0.02 : 0.03);
    const sh = new T.Shape(r.pts.map((q) => new T.Vector2(M(q[0]), -M(q[1]))));
    const geo = new T.ShapeGeometry(sh);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y, 0);
    const m = new T.Mesh(geo, basic());
    m.userData.own = true;
    g.add(m);
  };
  P._hoverMove = function (e) {
    this._hovEv = e;
    if (this._hovRaf) return;
    this._hovRaf = requestAnimationFrame(() => {
      this._hovRaf = 0;
      const ev = this._hovEv;
      if (!ev || this._drag || !editable(this)) { this._hoverSet(null); return; }
      let hit = this._surfHit(ev, !this._paint);
      if (hit && hit.kind === 'wall' && !this._paint && hit.ext) hit = null; // išorė be dažymo neryškinama
      this._hoverSet(hit);
    });
  };

  /* ---------- 3. Dažymo režimas ---------- */
  P._paintSet = function (on) {
    const a = hostOf(this);
    if (on && !editable(this)) { if (a) a.toast(a.locked ? 'Projektas užrakintas – dažyti negalima.' : 'Dažyti galima tik apžiūros režimu plano ar išorės žingsnyje.'); on = false; }
    const btn = document.getElementById('v3paint');
    const pal = this._palEl;
    if (!on) {
      this._paint = null;
      if (btn) btn.classList.remove('on');
      if (pal) pal.hidden = true;
      this._hoverSet(null);
      return;
    }
    this._paint = this._paint || { group: 'wall', mat: null };
    if (btn) btn.classList.add('on');
    this._palRender();
  };
  P._palRender = function () {
    let pal = this._palEl;
    if (!pal) {
      pal = this._palEl = document.createElement('div');
      pal.className = 'v3pal card';
      pal.id = 'v3pal';
      this.el.parentNode.appendChild(pal);
      pal.addEventListener('click', (e) => {
        const t = e.target.closest('[data-pg],[data-pm],[data-pclose]');
        if (!t) return;
        if (t.dataset.pclose != null) return this._paintSet(false);
        if (t.dataset.pg) { this._paint.group = t.dataset.pg; this._paint.mat = null; }
        if (t.dataset.pm) this._paint.mat = t.dataset.pm;
        this._palRender();
      });
      pal.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    const ps = this._paint;
    const mats = N.matsOf(ps.group);
    if (!ps.mat || !N.MAT[ps.mat]) ps.mat = (mats[0] || {}).id || null;
    const cur = N.MAT[ps.mat];
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const hint = ps.group === 'wall' ? 'Spustelėkite sienos pusę – pasikeis tik ji. Su Shift – visos kambario sienos.'
      : ps.group === 'facade' ? 'Spustelėkite išorinę sieną – pasikeis tik ji. Su Shift – viso aukšto fasadas.'
      : ps.group === 'floor' ? 'Spustelėkite kambario grindis.' : 'Spustelėkite kambario lubas (žiūrint iš apačios ar per pjūvį).';
    pal.innerHTML = `<div class="v3pal-h"><b>Dažymas</b><button class="v3pal-x" data-pclose title="Baigti dažyti (Esc)">×</button></div>
      <div class="v3pal-tabs">${Object.entries(GROUP_LT).map(([k, t]) => `<button data-pg="${k}" class="${k === ps.group ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="v3pal-grid">${mats.map((m) => `<button data-pm="${m.id}" class="v3sw${m.id === ps.mat ? ' on' : ''}" title="${esc(m.name)}" style="background:${m.color}"></button>`).join('')}</div>
      <div class="v3pal-cur">${cur ? `<i style="background:${cur.color}"></i>${esc(cur.name)}` : ''}</div>
      <p class="v3pal-hint">${hint}</p>`;
    pal.hidden = false;
    this._hovKey = null;
  };
  P._paintAt = function (e) {
    const a = hostOf(this), ps = this._paint;
    if (!a || !ps || !ps.mat) return;
    if (a.locked) return a.lockedToast ? a.lockedToast() : null;
    const m = N.MAT[ps.mat];
    const hit = this._surfHit(e, false);
    if (!hit) { a.toast('Spustelėkite sieną, grindis arba lubas.'); return; }
    const p = a.p;
    const want = hit.kind === 'wall' ? (hit.ext ? 'facade' : 'wall') : hit.kind;
    if (want !== ps.group) {
      const need = { wall: 'Sienos', facade: 'Fasadas', floor: 'Grindys', ceil: 'Lubos' }[want];
      a.toast(`Šiam paviršiui pasirinkite medžiagą skirtuke „${need}“.`);
      return;
    }
    let msg;
    if (want === 'wall') {
      const r = hit.room;
      if (e.shiftKey) {
        r.wall = ps.mat; delete r.sideMat;
        msg = `„${m.name}“ – visos sienos: ${roomName(r)}`;
      } else {
        const idx = N.roomSideIdx(r, hit.w.a, hit.w.b);
        if (idx < 0) { r.wall = ps.mat; msg = `„${m.name}“ – visos sienos: ${roomName(r)}`; }
        else {
          const sm = Object.assign({}, r.sideMat || {});
          if (ps.mat === baseWallMat(r)) delete sm[idx]; else sm[idx] = ps.mat;
          if (Object.keys(sm).length) r.sideMat = sm; else delete r.sideMat;
          msg = `„${m.name}“ – viena siena: ${roomName(r)}`;
        }
      }
    } else if (want === 'facade') {
      p.exterior = p.exterior || {};
      const upper = hit.li >= 1 && p.exterior.upper;
      if (e.shiftKey || !N.setWallFacade) {
        if (upper) p.exterior.upper = ps.mat; else p.exterior.facade = ps.mat;
        // viso aukšto fasadas: atskirai nudažytos to aukšto sienos grąžinamos į bendrą
        if (p.exterior.wallFac) { p.exterior.wallFac = p.exterior.wallFac.filter((x) => !!(x.li >= 1 && p.exterior.upper) !== !!upper); if (!p.exterior.wallFac.length) delete p.exterior.wallFac; }
        msg = `„${m.name}“ – viso aukšto fasadas`;
      } else {
        const lvlMat = upper ? p.exterior.upper : p.exterior.facade;
        N.setWallFacade(p, hit.li, hit.w.a, hit.w.b, ps.mat === lvlMat ? null : ps.mat);
        msg = `„${m.name}“ – viena išorinė siena`;
      }
    } else {
      hit.room[want === 'floor' ? 'floor' : 'ceil'] = ps.mat;
      msg = `„${m.name}“ – ${want === 'floor' ? 'grindys' : 'lubos'}: ${roomName(hit.room)}`;
    }
    a.commit();
    this.rebuild();
    this._hovKey = null;
    a.toast(msg);
  };

  /* ---------- 2. Katalogo daikto įmetimas į 3D ---------- */
  P._dropMove = function (cd, e) {
    const a = hostOf(this);
    if (!a || !editable(this)) return this._dropClear();
    const el = this.renderer.domElement;
    if (!overEl(el, e)) { this._dropClear(); return; }
    const def = N.ITEMS[cd.cat];
    if (!def) return;
    const li = def.outdoor ? 0 : a.level;
    const y = M(N.levelZ(a.p, li));
    const f = planeHit(this, e, y);
    if (!f) { this._dropClear(); return; }
    const it = { id: '__drop', cat: cd.cat, rot: cd.rot || 0, level: li };
    const r = N.snapItemAt(a.p, li, it, f, e.altKey);
    cd.x = r.x; cd.y = r.y; cd.snapRot = r.rot; cd.li = li; cd.ok = true;
    let g = this._dropG;
    if (!g || g.userData.cat !== cd.cat) {
      this._dropClear();
      g = N.item3D ? N.item3D(it) : null;
      if (!g) {
        const dm = N.itemDims(it);
        g = new T.Group();
        const b = new T.Mesh(new T.BoxGeometry(M(dm.w), M(dm.h), M(dm.d)), new T.MeshStandardMaterial({ color: '#9fb7d8', transparent: true, opacity: 0.6 }));
        b.position.y = M(dm.h) / 2; b.userData.own = true;
        g.add(b); g.userData.liftCm = 0;
      }
      g.userData.cat = cd.cat;
      const dm = N.itemDims(it);
      const box = new T.Box3(new T.Vector3(-M(dm.w) / 2 - 0.01, 0, -M(dm.d) / 2 - 0.01), new T.Vector3(M(dm.w) / 2 + 0.01, M(dm.h) + 0.01, M(dm.d) / 2 + 0.01));
      const bh = new T.Box3Helper(box, new T.Color('#ff5a1f'));
      bh.userData.own = true;
      g.add(bh);
      this._dropG = g;
      this.scene.add(g);
    }
    const L = N.getLevel(a.p, li) || { height: 270 };
    const lift = g.userData.liftCm == null ? L.height - N.itemDims(it).h : g.userData.liftCm;
    g.position.set(M(cd.x), y + M(lift), M(cd.y));
    g.rotation.y = -(((cd.snapRot != null ? cd.snapRot : cd.rot) || 0) * Math.PI) / 180;
    this.dirty = true;
  };
  P._dropClear = function () {
    const g = this._dropG;
    if (!g) return;
    this._dropG = null;
    this.scene.remove(g);
    g.traverse((o) => { if (o.userData.own) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); } });
    this.dirty = true;
  };
  P._dropEnd = function (cd, e) {
    const a = hostOf(this);
    const ok = cd.ok && this._dropG && overEl(this.renderer.domElement, e);
    this._dropClear();
    if (!ok || !a) return false;
    a.addItem({ cat: cd.cat, x: cd.x, y: cd.y, rot: cd.snapRot != null ? cd.snapRot : cd.rot || 0 }, true);
    this.rebuild();
    if (a.sel && a.sel.kind === 'item') this._afterDrop(a.sel.id);
    return true;
  };

  /* ---------- Baldų patikros (N.FurnCheck) paryškinimas po numetimo ---------- */
  P._issueDraw = function () {
    let g = this._iss;
    if (!g) { g = this._iss = new T.Group(); this.scene.add(g); }
    disposeGroup(g);
    const a = hostOf(this);
    if (!this._issOn || !a || !N.FurnCheck || !this.ctx || !this.p) return [];
    let iss = [];
    try { iss = N.FurnCheck.run(this.p, a.level); } catch (e) { return []; }
    const red = new T.Color('#e5372b');
    const seen = new Set();
    for (const x of iss) {
      if (!x.id || seen.has(x.id)) continue;
      seen.add(x.id);
      const obj = this.ctx.pick.get(x.id);
      if (!obj) continue;
      obj.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(obj);
      if (box.isEmpty()) continue;
      box.expandByScalar(0.02);
      const h = new T.Box3Helper(box, red);
      h.userData.own = true;
      g.add(h);
      const sz = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
      const m = new T.Mesh(new T.BoxGeometry(sz.x, sz.y, sz.z), new T.MeshBasicMaterial({ color: red, transparent: true, opacity: 0.16, depthWrite: false }));
      m.position.copy(c);
      m.userData.own = true;
      g.add(m);
    }
    this.dirty = true;
    return iss;
  };
  /** Po numetimo: įjungiamas patikros sluoksnis ir pranešama apie numesto baldo pastabas. */
  P._afterDrop = function (id) {
    this._issOn = true;
    const iss = this._issueDraw().filter((x) => x.id === id);
    const a = hostOf(this);
    if (iss.length && a) a.toast(iss[0].msg + (iss.length > 1 ? ` (dar ${iss.length - 1})` : ''));
  };

  /* ---------- E3 (kritikas 2): judinimo rankenėlė 3D (judinimo režime pažymėtam baldui ar medžiui) ----------
     Raudona rodyklė – tik X kryptimi, mėlyna – tik Z (plano Y), žiedas – laisvai (su pritraukimu kaip 2D). Matoma per daiktus.
     Rodoma, kai N.MoveMode.is(pažymėtas daiktas) ir redaguoti galima (apžvalga, neužrakinta). */
  /** Ašinis tempimas: true – padėtis nustatyta (be pritraukimo; 1 cm, be Alt – 5 cm žingsnis). */
  function axisMove(d, f, alt) {
    if (!d.axis || d.axis === 'xz') return false;
    const st = alt ? 1 : 5, raw = [f[0] + d.off[0], f[1] + d.off[1]];
    if (d.axis === 'x') { d.x = d.x0 + Math.round((raw[0] - d.x0) / st) * st; d.y = d.y0; }
    else { d.y = d.y0 + Math.round((raw[1] - d.y0) / st) * st; d.x = d.x0; }
    return true;
  }
  const gzMat = (c, o) => new T.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: o == null ? 0.95 : o });
  P._gzBuild = function () {
    const g = new T.Group();
    g.name = 'e3-gizmo';
    const add = (geo, mat, axis, fn) => { const m = new T.Mesh(geo, mat); m.renderOrder = 999; m.userData.gzAxis = axis; if (fn) fn(m); g.add(m); return m; };
    [['x', '#e5484d'], ['z', '#2f6fed']].forEach(([ax, c]) => {
      const rot = (m) => { if (ax === 'x') m.rotation.z = -Math.PI / 2; else m.rotation.x = Math.PI / 2; };
      const sh = add(new T.CylinderGeometry(0.022, 0.022, 1.6, 8), gzMat(c), ax, rot);
      sh.userData.part = 'shaft';
      [-1, 1].forEach((k) => add(new T.ConeGeometry(0.07, 0.18, 14), gzMat(c), ax, (m) => {
        rot(m); if (k < 0) m.rotation[ax === 'x' ? 'z' : 'x'] += Math.PI;
        m.position[ax] = k * 0.86; m.userData.part = 'tip';
      }));
      add(new T.CylinderGeometry(0.1, 0.1, 1.9, 6), gzMat(c, 0), ax, rot).userData.part = 'hit'; // platesnė paspaudimo zona
    });
    add(new T.RingGeometry(0.13, 0.21, 28), gzMat('#f5a524'), 'xz', (m) => { m.rotation.x = -Math.PI / 2; m.material.side = T.DoubleSide; m.userData.part = 'ring'; });
    g.visible = false;
    this.scene.add(g);
    return (this._gz = g);
  };
  /** Rankenėlės matomumas ir vieta pagal pažymėjimą ir judinimo režimą. */
  P._gzUpdate = function () {
    if (!this.scene) return;
    const a = hostOf(this), MMx = N.MoveMode, s = a && a.sel;
    const it = s && s.kind === 'item' && MMx && MMx.is(s) && editable(this) ? a.p.items.find((q) => q.id === s.id) : null;
    const g = this._gz || (it ? this._gzBuild() : null);
    if (!g) return;
    const was = g.visible;
    g.visible = !!it;
    if (it) {
      const dm = N.itemDims ? N.itemDims(it) : { w: 100, d: 100 }, sc = N.clamp ? N.clamp(Math.max(dm.w, dm.d) / 100 * 0.7 + 0.4, 0.6, 3) : 1;
      g.position.set(M(it.x), M(N.levelZ(a.p, it.level || 0)) + 0.06, M(it.y));
      g.scale.setScalar(sc);
    }
    if (was !== g.visible || it) this.dirty = true;
  };
  /** Paspausta rankenėlė: { axis: 'x' | 'z' | 'xz' } arba null. */
  P._gzHit = function (e) {
    const g = this._gz;
    if (!g || !g.visible) return null;
    g.updateMatrixWorld(true);
    const hits = rayFrom(this, e).intersectObjects(g.children, false);
    const h = hits.find((x) => x.object.userData.gzAxis);
    return h ? { axis: h.object.userData.gzAxis } : null;
  };
  const _updSel = P._updateSel;
  if (_updSel) P._updateSel = function () { const r = _updSel.apply(this, arguments); try { this._gzUpdate(); } catch (err) { console.error('3D rankenėlė', err); } return r; };
  const _setMode = P.setMode;
  if (_setMode) P.setMode = function () { const r = _setMode.apply(this, arguments); if (this._gz) this._gzUpdate(); return r; };
  if (N.MoveMode && typeof N.MoveMode.changed === 'function') {
    const _mmc = N.MoveMode.changed;
    N.MoveMode.changed = function () { const r = _mmc.apply(this, arguments); const v = N.App && N.App.v3; if (v && v._gzUpdate) v._gzUpdate(); return r; };
  }

  /* ---------- Apgaubiami e-view.js metodai ---------- */
  const _bind = P._bind;
  P._bind = function () {
    _bind.apply(this, arguments);
    const el = this.renderer.domElement;
    this._eh = {
      down: (e) => this._editDown(e),
      move: (e) => {
        if (this._drag) { this._dragMove(e); return; }
        if (e.buttons === 0) this._hoverMove(e); else if (this._hovKey) this._hoverSet(null);
      },
      up: (e) => {
        const d = this._drag;
        if (!d) return;
        try { el.releasePointerCapture(e.pointerId); } catch (_) { /* rodyklės fiksavimas neprivalomas (pvz. jau atleista ar naršyklė nepalaiko) */ }
        if (!d.active) { this._drag = null; const a = hostOf(this); if (a) a.pick3d({ kind: 'item', id: d.id }); return; }
        this._dragEnd(e.type !== 'pointercancel');
      },
      leave: () => { if (!this._drag) this._hoverSet(null); },
    };
    el.addEventListener('pointerdown', this._eh.down, true); // gaudymo fazė – anksčiau už pasukimą
    el.addEventListener('pointermove', this._eh.move);
    el.addEventListener('pointerup', this._eh.up);
    el.addEventListener('pointercancel', this._eh.up);
    el.addEventListener('pointerleave', this._eh.leave);
  };
  const _rebuild = P.rebuild;
  P.rebuild = function () {
    _rebuild.apply(this, arguments);
    this._hovKey = null;
    if (this._issOn) this._issueDraw();
    if (this._hov) { disposeGroup(this._hov); }
    const d = this._drag;
    if (d && this.ctx) { // perstatyta vilkimo metu – iš naujo susiejame su nauja grupe
      d.grp = this.ctx.pick.get(d.id); d.inst = this._instOf(d.id);
      if (d.active) { this._dragApply(); this.selGroup.visible = false; }
    }
  };
  const _pick = P._pick;
  P._pick = function (e) {
    if (this._paint && editable(this)) return this._paintAt(e);
    return _pick.apply(this, arguments);
  };

  /* ---------- Klaviatūra (gaudymo fazė, kad nesuveiktų bendras R) ---------- */
  window.addEventListener('keydown', (e) => {
    const a = N.App, v = a && a.v3;
    if (!v) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = (e.key || '').toLowerCase();
    if (v._drag && v._drag.active) {
      if (k === 'r') { v._dragRotate(e.shiftKey ? 15 : 90); }
      else if (k === 'escape') v._dragEnd(false);
      else if (k === 'alt') { /* Alt – laisvai */ }
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    if (CD && CD.active && k === 'r') { CD.rot = ((CD.rot || 0) + (e.shiftKey ? 15 : 90)) % 360; if (CD.lastEv) v._dropMove(CD, CD.lastEv); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === 'escape' && v._paint && !(document.getElementById('dlg') || {}).open) { v._paintSet(false); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === 'r' && e.shiftKey && !e.ctrlKey && !e.metaKey && a.sel && a.sel.kind === 'item' && document.activeElement === v.renderer.domElement && editable(v)) {
      a.rotateSel(15); e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    const v = N.App && N.App.v3;
    if (v && v._drag && v._drag.active && e.key === 'Alt') { e.preventDefault(); v._dragSnap({ clientX: v._drag.last.clientX, clientY: v._drag.last.clientY, altKey: false }); }
  }, true);

  /* ---------- Katalogo vilkimas (dokumento lygiu) ---------- */
  let CD = null, FLOAT = null;
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('.ci[data-cat]')) e.preventDefault(); }, true);
  // Lietimu: palaikius pirštą 0,35 s ant kortelės ji „pakeliama“ (iki tol pirštas slenka sąrašą), tada tempiama į 3D ar planą.
  const LONG_MS = 350;
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const b = e.target.closest && e.target.closest('.ci[data-cat]');
    if (!b || !N.App || !N.ITEMS[b.dataset.cat]) return;
    CD = { cat: b.dataset.cat, sx: e.clientX, sy: e.clientY, active: false, rot: 0, btn: b, touch: e.pointerType === 'touch', ready: e.pointerType !== 'touch' };
    if (CD.touch) {
      const c = CD;
      c.timer = setTimeout(() => {
        if (CD !== c) return;
        c.ready = true;
        b.classList.add('v3-lifted');
        if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) { /* vibracija neprivaloma (nepalaikoma ar uždrausta) */ }
        activateCD({ clientX: c.sx, clientY: c.sy });
      }, LONG_MS);
    }
  }, true);
  // pakėlus kortelę sąrašas nebeslenka (touchmove dar atšaukiamas, nes slinkimas neprasidėjo)
  document.addEventListener('touchmove', (e) => { if (CD && CD.touch && CD.ready && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
  document.addEventListener('contextmenu', (e) => { if (CD && CD.touch) e.preventDefault(); }, true);
  function activateCD(e) {
    if (CD.active) return;
    CD.active = true;
    FLOAT = document.createElement('div');
    FLOAT.className = 'v3drag-float';
    const pic = CD.btn.querySelector('img[src]') || CD.btn.querySelector('svg');
    if (pic) FLOAT.appendChild(pic.cloneNode(true));
    const nm = document.createElement('span');
    nm.textContent = (N.ITEMS[CD.cat] || {}).name || '';
    FLOAT.appendChild(nm);
    document.body.appendChild(FLOAT);
    document.body.classList.add('v3-dragging');
    FLOAT.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
  }
  document.addEventListener('pointermove', (e) => {
    if (!CD) return;
    if (CD.touch && !CD.ready) {
      // pirštas pajudėjo anksčiau nei pakėlimas – tai sąrašo slinkimas
      if (Math.hypot(e.clientX - CD.sx, e.clientY - CD.sy) > 8) { clearTimeout(CD.timer); CD = null; }
      return;
    }
    if (!CD.active) {
      if (Math.hypot(e.clientX - CD.sx, e.clientY - CD.sy) < 7) return;
      activateCD(e);
    }
    CD.lastEv = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    FLOAT.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
    const v = N.App && N.App.v3;
    if (v) { v._dropMove(CD, e); FLOAT.classList.toggle('in3d', !!v._dropG); }
  }, true);
  const endCD = (e, cancel) => {
    if (!CD) return;
    const c = CD; CD = null;
    clearTimeout(c.timer);
    if (c.btn) c.btn.classList.remove('v3-lifted');
    if (!c.active) return;
    if (FLOAT) { FLOAT.remove(); FLOAT = null; }
    document.body.classList.remove('v3-dragging');
    const a = N.App, v = a && a.v3;
    // vilkimo pabaigoje nereikalingas paspaudimas (katalogo mygtukas) nuslopinamas
    const kill = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener('click', kill, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', kill, true), 50);
    if (cancel || !a) { if (v) v._dropClear(); return; }
    if (v && v._dropEnd(c, e)) return;
    // numesta 2D plane – dedama ten pat (tas pats pritraukimas)
    const svg = a.plan && a.plan.svg;
    if (svg && overEl(svg, e) && !a.locked) {
      const w = a.plan.toWorld(e);
      const def = N.ITEMS[c.cat];
      const li = def.outdoor ? 0 : a.level;
      const r = N.snapItemAt(a.p, li, { id: '__drop', cat: c.cat, rot: c.rot || 0, level: li }, w, e.altKey);
      a.addItem({ cat: c.cat, x: r.x, y: r.y, rot: r.rot != null ? r.rot : c.rot || 0 }, true);
    }
  };
  document.addEventListener('pointerup', (e) => endCD(e, false), true);
  document.addEventListener('pointercancel', (e) => endCD(e, true), true);

  /* ---------- Mygtukas „Dažyti“ 3D juostoje ---------- */
  const addBtn = () => {
    const bar = document.querySelector('#v3 .v3bar');
    if (!bar || document.getElementById('v3paint')) return;
    const b = document.createElement('button');
    b.id = 'v3paint'; b.className = 'vb';
    b.title = 'Dažyti sienas, grindis ir lubas tiesiai 3D vaizde';
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><rect x="4" y="3" width="14" height="6" rx="1.5"/><path d="M18 6h2v5h-8v3"/><rect x="10.5" y="14" width="3" height="7" rx="1"/></svg><span>Dažyti</span>';
    b.addEventListener('click', () => { const v = N.App && N.App.v3; if (v) v._paintSet(!v._paint); });
    const fit = document.getElementById('v3fit');
    bar.insertBefore(b, fit || null);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();
/* ================= Statybų animacija (E11, K) =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype. Kviečia simui.js: v3.setBuildAnim({ plan, day, speed }) – plan = N.Schedule.animPlan(sim)
 * (etapai su fazėmis ir technika), day – dabartinė darbo diena, speed – darbo dienų per sekundę (0 – sustabdyta; tarpas tarp kadrų užpildomas čia).
 * Kas rodoma (rami grafika: išblukusios spalvos, lėti judesiai, jokių mirgesių ir dalelių):
 *   prieš statybas: nužymėjimas (kuoliukai – buildPrep), kasimas ir lyginimas – ekskavatorius, savivartis, grunto krūvos;
 *   pamatai: klojiniai, betonavimas – pamatai „iškyla“ (horizontali kirpimo plokštuma), betono maišyklė;
 *   sienos ir perdangos: kyla eilėmis (kirpimas kas 25 cm), kranas, dirbantieji, palečių krūvos;
 *   stogas: pirma kyla šviesus karkasas (blyški „šmėkla“), po to ant jo dengiama danga eilėmis nuo karnizo iki kraigo;
 *   langai, fasadas (pastoliai, apdaila kyla aukštyn), vidaus darbai, baldai, aplinka – pagal etapo eigą (_stageVis).
 * Be setBuildAnim viskas veikia kaip anksčiau (setStage). Pašalinus animaciją medžiagos grąžinamos, pagalbiniai objektai pašalinami.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (cm) => cm / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const COL = { soil: '#8b7a5e', ochre: '#b5a272', steel: '#6d7882', dark: '#454b52', concrete: '#bdb9b0', timber: '#c8a46b', vest: '#c99a72', blue: '#5f7f9a', pale: '#d8d2c4', scaff: '#9ba3aa', ghost: '#e2c48f', glass: '#9fb6c4' };
  const MATS = {};
  const mat = (c, o) => MATS[c + (o ? JSON.stringify(o) : '')] || (MATS[c + (o ? JSON.stringify(o) : '')] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.92, metalness: 0.05 }, o || {})));
  const BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 14), SPH = new T.SphereGeometry(1, 12, 8), CONE = new T.ConeGeometry(1, 1, 12);
  /** Dėžė su matmenimis (m) ir centru; shadow – meta šešėlį. */
  const box = (g, w, h, d, x, y, z, m) => { const o = new T.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const cyl = (g, r, h, x, y, z, m, rotZ) => { const o = new T.Mesh(CYL, m); o.scale.set(r, h, r); o.position.set(x, y, z); if (rotZ) o.rotation.z = Math.PI / 2; o.castShadow = true; g.add(o); return o; };

  /* ---------- Kokie 3D raktai kurią etapo fazę rodo (per etapo rūšį anim.kind) ---------- */
  const RISE = { shell: 1, roof: 1, facade: 1, found: 1 }; // šie raktai „kyla“ (kirpimas); kiti – senoji _stageVis logika
  const KEYPH = {
    found: { found: ['pour'] },
    frame: { shell: ['walls', 'slab'], roof: ['roof'] },
    walls: { shell: ['walls', 'lintels'] },
    roof: { roof: ['truss', 'cover'] },
    facade: { facade: ['insul', 'finish'] },
    interior: { interior: ['gk', 'paint', 'floor'], furniture: ['doors'] },
    openings: { openings: ['windows', 'doors'] },
    landscape: { landscape: ['drain', 'paths', 'green'] },
  };
  /** Technika → kuriomis fazėmis rodoma (nėra sąraše – visą etapą). */
  const ACTIVE = { ekskavatorius: ['dig', 'level'], 'betono maišyklė': ['pour'], 'betono siurblys': ['pour'], savivartis: ['dig', 'level', 'drain', 'paths'], volelis: ['paths', 'level', 'green'], 'maišyklė-siurblys': ['screed'] };
  const groupOf = (key) => (/^(shell|slab):/.test(key) ? 'shell' : key);

  /* ---------- Pagalbinės skaičiavimo funkcijos ---------- */
  const ground = (p, x, z) => { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x * 100, z * 100) : -45; return isFinite(g) ? M(g) : -0.45; } catch (e) { return -0.45; } };
  /** Namo ribos metrais: plano kontūras ir karnizo aukštis. */
  P._bHouse = function () {
    if (this._bH) return this._bH;
    const p = this.p;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    try { N.levelGeom(p, 0).loops.forEach((l) => l.forEach((q) => { x0 = Math.min(x0, M(q[0])); x1 = Math.max(x1, M(q[0])); z0 = Math.min(z0, M(q[1])); z1 = Math.max(z1, M(q[1])); })); } catch (e) { /* be kontūro */ }
    if (!isFinite(x0)) { x0 = -5; x1 = 5; z0 = -4; z1 = 4; }
    const sh = new T.Box3();
    for (const o of this.root.children) if (o.userData && groupOf(o.userData.stage || '') === 'shell') sh.expandByObject(o);
    const base = ground(p, (x0 + x1) / 2, (z0 + z1) / 2);
    const top = sh.isEmpty() ? base + 5.5 : sh.max.y;
    return (this._bH = { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, base, top });
  };
  P._bGroupBox = function (g) {
    const c = this._bGB || (this._bGB = {});
    if (c[g]) return c[g];
    const b = new T.Box3();
    for (const o of this.root.children) if (o.userData && o.userData.stage && groupOf(o.userData.stage) === g) b.expandByObject(o);
    return (c[g] = b);
  };

  /* ---------- Kirpimas: objektas „iškyla“ iki plokštumos; medžiagos klonuojamos vieną kartą ---------- */
  const meshesOf = (o) => { const a = []; o.traverse((m) => { if (m.isMesh && !m.userData.ghost && !m.userData.bprop) a.push(m); }); return a; };
  function clipOn(m, plane) {
    if (!m.userData._bOrig) { m.userData._bOrig = m.material; m.userData._bClone = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); }
    m.material = m.userData._bClone;
    (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { x.clippingPlanes = [plane]; x.clipShadows = true; });
  }
  function clipOff(o) {
    o.traverse((m) => {
      if (m.isMesh && m.userData._bOrig) { m.material = m.userData._bOrig; }
      if (m.isMesh && m.userData._bGhost) { m.remove(m.userData._bGhost); m.userData._bGhost = null; }
    });
  }
  const GHOST = () => mat(COL.ghost, { transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  function ghostOn(m, plane) {
    if (!m.userData._bGhost) {
      const gm = new T.Mesh(m.geometry, GHOST().clone());
      gm.userData.ghost = true; gm.castShadow = false; gm.receiveShadow = false;
      m.add(gm); m.userData._bGhost = gm;
    }
    const gm = m.userData._bGhost;
    gm.material.clippingPlanes = [plane];
    gm.visible = true;
  }

  /** Kadras iš plano: kurie etapai baigti, kurie auga ir kokia faze (pagal darbo dieną). */
  P._bFrame = function (day) {
    const a = this.bAnim, p = this.p, done = new Set(), rises = [], act = [];
    let cur = null;
    for (const s of a.plan) {
      const views = s.view || [];
      const keysOf = (vk) => N.stageKeys(p, vk);
      if (day >= s.t1 - 1e-9) { views.forEach((vk) => keysOf(vk).forEach((k) => done.add(k))); continue; }
      if (day < s.t0) continue;
      const phases = s.phases || [];
      const ph = phases.find((f) => day >= f.t0 && day < f.t1) || phases[phases.length - 1] || null;
      act.push({ s, ph, t: ph ? clamp((day - ph.t0) / Math.max(1e-6, ph.t1 - ph.t0), 0, 1) : 0 });
      const tab = KEYPH[s.kind] || {};
      views.forEach((vk, i) => {
        const ids = tab[vk];
        const pf = ids ? phases.filter((f) => ids.includes(f.id)) : [];
        let k0, k1;
        if (pf.length) { k0 = Math.min(...pf.map((f) => f.t0)); k1 = Math.max(...pf.map((f) => f.t1)); } else { const len = (s.t1 - s.t0) / views.length; k0 = s.t0 + i * len; k1 = k0 + len; }
        const ks = keysOf(vk);
        if (day >= k1 - 1e-9) { ks.forEach((k) => done.add(k)); return; }
        if (day < k0) return;
        const pr = clamp((day - k0) / Math.max(1e-6, k1 - k0), 0, 1);
        if (RISE[vk]) {
          ks.forEach((k) => done.add(k));
          const r = { g: vk, pr, f: pr, ghost: 0, cover: pr, kind: s.kind };
          if (vk === 'roof') {
            const tr = phases.find((f) => f.id === 'truss'), cv = phases.find((f) => f.id === 'cover');
            if (tr && cv) { r.ghost = ease((day - tr.t0) / Math.max(1e-6, tr.t1 - tr.t0)); r.cover = ease((day - cv.t0) / Math.max(1e-6, cv.t1 - cv.t0)); } else { r.ghost = ease(pr / 0.5); r.cover = ease((pr - 0.35) / 0.65); }
            r.f = r.cover;
          } else r.f = pr;
          rises.push(r);
        } else {
          const n = ks.length, k = Math.min(n - 1, Math.floor(pr * n));
          ks.slice(0, k).forEach((x) => done.add(x));
          if (!cur) cur = { key: ks[k], progress: pr * n - k };
        }
      });
    }
    return { done, cur, rises, act };
  };

  /** Dabartinė animacijos diena: pagrindas + realus laikas × greitis (tarp simuliacijos atnaujinimų – sklandus judėjimas). */
  P._bDay = function () {
    const a = this.bAnim;
    if (!a) return 0;
    return clamp(a.day + ((performance.now() - a.t0) / 1000) * (a.speed || 0), 0, a.total);
  };

  P.setBuildAnim = function (a) {
    if (!a || !a.plan || !a.plan.length) { this._bOff(); return; }
    const first = !this.bAnim;
    this.bAnim = { plan: a.plan, day: a.day || 0, speed: a.speed || 0, total: a.total || Math.max(...a.plan.map((s) => s.t1)), t0: performance.now() };
    if (first) { this.renderer.localClippingEnabled = true; this._bGB = null; this._bH = null; this._bFit(); }
    this._bStep(true);
  };
  /** Sklypo paruošimo žymėjimas (išžemintas plotas, kuoliukai) lieka, kol pamatai kyla – rūsio / požeminiai pamatai kitaip būtų nematomi. */
  const stageVis0 = P._stageVis;
  P._stageVis = function (ud) {
    if (this.bAnim && ud && ud.stage === 'prep' && this._bF) {
      const F = this._bF;
      if (F.rises.some((r) => r.g === 'found' && r.f < 0.999)) return 1;
    }
    return stageVis0.call(this, ud);
  };
  /** Pirmą kartą paleidus statybas – namas ir sklypas 3/4 kampu iš viršaus; platesniame lange namas pastumiamas į kairę (dešinėje atsidaro „Statybos“ skydelis). */
  P._bFit = function () {
    try {
      if (this.mode === 'walk' || !this.fitView) return;
      this.fitView();
      const o = this.orbit, cv = this.renderer.domElement, cr = cv.getBoundingClientRect();
      const pn = document.getElementById('panel'), pr = pn && pn.getBoundingClientRect();
      const ov = pr && pr.width > 0 && pr.left > cr.left + 80 ? Math.max(0, cr.right - pr.left) : 0; // skydelis uždengia dešinę drobės dalį
      // 2026-12-20: tikslus kadravimas – namo gabaritinės dėžės (pėdsakas × aukštis) kampai projektuojami į kamerą; radiusas – mažiausias, su kuriuo dėžė telpa
      // į matomą (be skydelio) dalį su paraštėmis; taikinys perstumiamas, kad namas būtų matomos dalies viduryje (ilgi / dideli namai nebelieka smulkūs)
      const p = this.p, b = this._bbox && this._bbox();
      if (p && b && cr.width > 300 && cr.height > 200) {
        const top = Math.max(0, ...p.levels.map((l) => l.idx));
        const H = (N.levelZ(p, top) + (N.getLevel(p, top) || { height: 280 }).height) / 100 + 1.5;
        const cs = [];
        [b.x0, b.x1].forEach((x) => [b.y0, b.y1].forEach((z) => [0, H].forEach((y) => cs.push(new T.Vector3(x / 100, y, z / 100)))));
        const vis = Math.max(0.3, (cr.width - ov) / cr.width), availX = 2 * vis * 0.86, availY = 2 * 0.8;
        const ext = (r) => {
          o.radius = r; this._applyOrbit(); this.cam.updateMatrixWorld(true);
          let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
          cs.forEach((c) => { const v = c.clone().project(this.cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
          return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2 };
        };
        let lo = 3, hi = Math.max(10, o.radius * 1.3);
        for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2, e = ext(m); if (e.w <= availX && e.h <= availY) hi = m; else lo = m; }
        const e = ext(hi), wh = 2 * hi * Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect;
        const sh = ((e.cx - -(1 - vis)) / 2) * wh; // matomos dalies vidurys NDC x = −(1 − vis)
        o.target.x += Math.cos(o.theta) * sh; o.target.z -= Math.sin(o.theta) * sh;
      }
      this._applyOrbit();
      this.dirty = true;
    } catch (e) { /* kadravimas neprivalomas */ }
  };
  P._bOff = function () {
    if (!this.bAnim && !this._bGroup) return;
    this.bAnim = null;
    if (this._bCut) { const pv = this._bCut.prev; this._bCut = null; if (this.cutaway !== pv) this.setCutaway(pv); }
    for (const o of this.root.children) clipOff(o);
    if (this._bGroup) { this.scene.remove(this._bGroup); this._bGroup = null; this._bItems = null; }
    this._bGB = null;
    this._bSig = null;
    this.dirty = true;
  };

  /** Vienas animacijos žingsnis: kadras → matomumas → kirpimas → technika. */
  P._bStep = function (force) {
    const a = this.bAnim;
    if (!a || !this.p) return;
    const now = performance.now();
    const day = this._bDay();
    if (!force && now - (this._bLast || 0) < 60) { this._bMove(day, now); return; }
    this._bLast = now;
    const F = this._bFrame(day);
    this._bF = F;
    const sig = [...F.done].length + '|' + (F.cur ? F.cur.key + Math.round(F.cur.progress * 20) : '') + '|' + F.rises.map((r) => r.g + Math.round(r.f * 120) + Math.round(r.ghost * 120)).join(',');
    if (force || sig !== this._bSig) { this._bSig = sig; this.stage = { done: F.done, cur: F.cur, rise: F.rises }; this._updateVisibility(); }
    // vidaus darbų etape automatiškai rodomas pjūvis (be stogo) – kitaip vidaus nesimato; baigus grąžinama ankstesnė vartotojo būsena
    const inside = F.act.some((x) => x.s.kind === 'interior' || x.s.kind === 'screed');
    if (inside && !this._bCut) { this._bCut = { prev: !!this.cutaway }; if (!this.cutaway) this.setCutaway(true); } else if (!inside && this._bCut) { const pv = this._bCut.prev; this._bCut = null; if (this.cutaway !== pv) this.setCutaway(pv); }
    this._bProps(F);
    this._bMove(day, now);
    if (a.speed > 0) this.dirty = true;
  };

  /* ---------- Kirpimo taikymas po originalaus _updateVisibility ---------- */
  const uv0 = P._updateVisibility;
  P._updateVisibility = function () {
    uv0.call(this);
    if (!this.bAnim) return;
    const rises = (this.stage && this.stage.rise) || [];
    const by = {};
    rises.forEach((r) => { by[r.g] = r; });
    const planes = this._bPlanes || (this._bPlanes = {});
    for (const o of this.root.children) {
      const key = o.userData && o.userData.stage;
      const r = key ? by[groupOf(key)] : null;
      if (!r) { if (o.userData && o.userData._bClipped) { clipOff(o); o.userData._bClipped = false; } continue; }
      if (!o.visible) continue;
      const bb = this._bGroupBox(r.g);
      if (bb.isEmpty()) continue;
      const y0 = bb.min.y - 0.05, H = bb.max.y - y0;
      const pl = planes[r.g] || (planes[r.g] = new T.Plane(new T.Vector3(0, -1, 0), 0));
      let yc = y0 + r.f * H;
      if (r.g === 'shell') yc = y0 + Math.ceil((r.f * H) / 0.25) * 0.25; // eilėmis, kas ~25 cm
      pl.constant = yc;
      if (r.g === 'roof') {
        const gp = planes.roofGhost || (planes.roofGhost = new T.Plane(new T.Vector3(0, -1, 0), 0));
        gp.constant = y0 + r.ghost * H;
        meshesOf(o).forEach((m) => { clipOn(m, pl); if (r.cover < 1) { if (r.ghost > 0) ghostOn(m, gp); else if (m.userData._bGhost) m.userData._bGhost.visible = false; } else if (m.userData._bGhost) m.userData._bGhost.visible = false; });
        if (r.cover <= 0.001) o.visible = r.ghost > 0 ? true : false;
      } else meshesOf(o).forEach((m) => clipOn(m, pl));
      o.userData._bClipped = true;
    }
    // objektai, kurių grupė jau nebekyla – originalios medžiagos
    this.dirty = true;
  };

  /* ---------- Technika ir dirbantieji ---------- */
  const MODEL = {
    ekskavatorius() {
      const g = new T.Group(), body = new T.Group();
      box(g, 3.0, 0.55, 1.0, 0, 0.3, 0.55, mat(COL.dark)); box(g, 3.0, 0.55, 1.0, 0, 0.3, -0.55, mat(COL.dark));
      g.add(body);
      box(body, 2.2, 0.8, 1.7, 0, 0.95, 0, mat(COL.ochre)); box(body, 1.0, 1.0, 1.1, -0.3, 1.75, 0.2, mat(COL.glass, { roughness: 0.4 }));
      const boom = new T.Group(); boom.position.set(0.9, 1.1, 0); body.add(boom);
      box(boom, 3.0, 0.32, 0.32, 1.5, 0, 0, mat(COL.ochre));
      const stick = new T.Group(); stick.position.set(3.0, 0, 0); boom.add(stick);
      box(stick, 0.28, 2.0, 0.28, 0, -1.0, 0, mat(COL.ochre));
      box(stick, 0.7, 0.45, 0.7, 0.15, -2.1, 0, mat(COL.steel));
      g.userData.upd = (t) => { body.rotation.y = Math.sin(t * 0.35) * 0.9; boom.rotation.z = -0.45 + Math.sin(t * 0.7) * 0.28; stick.rotation.z = 0.35 + Math.sin(t * 0.7 + 1.1) * 0.4; };
      return g;
    },
    savivartis() {
      const g = new T.Group();
      box(g, 6.2, 0.4, 2.3, 0, 0.9, 0, mat(COL.dark)); box(g, 1.8, 1.5, 2.2, 2.2, 1.9, 0, mat(COL.blue)); box(g, 4.0, 1.2, 2.3, -0.7, 1.7, 0, mat(COL.steel));
      [[-2.2, 1.2], [-2.2, -1.2], [-0.6, 1.2], [-0.6, -1.2], [2.4, 1.2], [2.4, -1.2]].forEach(([x, z]) => cyl(g, 0.55, 0.4, x, 0.55, z, mat('#2c3036'), false).rotation.x = Math.PI / 2);
      return g;
    },
    'betono maišyklė'() {
      const g = MODEL.savivartis();
      g.children.forEach((c, i) => { if (i === 3) c.visible = false; });
      const drum = new T.Group(); drum.position.set(-0.8, 2.2, 0); g.add(drum);
      const d = cyl(drum, 1.0, 3.6, 0, 0, 0, mat(COL.concrete), true); d.rotation.z = Math.PI / 2 - 0.3;
      g.userData.upd = (t) => { d.rotation.y = t * 0.8; };
      return g;
    },
    kranas(h) {
      const g = new T.Group();
      box(g, 0.6, h, 0.6, 0, h / 2, 0, mat(COL.ochre)); box(g, 3, 0.5, 3, 0, 0.25, 0, mat(COL.concrete));
      const sl = new T.Group(); sl.position.y = h; g.add(sl);
      box(sl, 12, 0.4, 0.45, 4.5, 0.4, 0, mat(COL.ochre)); box(sl, 4, 0.5, 0.6, -2.3, 0.4, 0, mat(COL.ochre)); box(sl, 1.2, 1.3, 1.0, -3.6, 0.2, 0, mat(COL.concrete)); box(sl, 1.2, 1.4, 1.2, 0, 1.0, 0, mat(COL.ochre));
      const hook = new T.Group(); hook.position.set(8, 0, 0); sl.add(hook);
      box(hook, 0.04, 1, 0.04, 0, -3, 0, mat(COL.dark)).scale.y = 6; box(hook, 0.4, 0.3, 0.4, 0, -6.1, 0, mat(COL.steel));
      g.userData.upd = (t, base) => { sl.rotation.y = (base || 0) + Math.sin(t * 0.13) * 1.1; hook.position.x = 6 + Math.sin(t * 0.21) * 2.4; };
      return g;
    },
    volelis() {
      const g = new T.Group();
      cyl(g, 0.55, 1.5, 0.9, 0.55, 0, mat(COL.steel), false).rotation.x = Math.PI / 2; cyl(g, 0.45, 1.5, -0.9, 0.45, 0, mat(COL.dark), false).rotation.x = Math.PI / 2;
      box(g, 2.4, 0.9, 1.1, 0, 1.1, 0, mat(COL.ochre));
      return g;
    },
    mixerPump() { const g = MODEL['betono maišyklė'](); return g; },
    pallet() {
      const g = new T.Group();
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(g, 1.1, 0.9, 1.1, i * 1.2, 0.5, j * 1.2, mat(COL.pale));
      return g;
    },
    mound() { const o = new T.Mesh(CONE, mat(COL.soil)); o.scale.set(2.0, 1.1, 2.0); o.position.y = 0.55; o.castShadow = true; const g = new T.Group(); g.add(o); return g; },
    worker() {
      const g = new T.Group();
      cyl(g, 0.2, 0.9, 0, 0.85, 0, mat(COL.vest)); cyl(g, 0.13, 0.8, -0.08, 0.4, 0, mat('#3b4a5c')); cyl(g, 0.13, 0.8, 0.08, 0.4, 0, mat('#3b4a5c'));
      const h = new T.Mesh(SPH, mat('#e8cfb4')); h.scale.setScalar(0.15); h.position.y = 1.5; g.add(h);
      const hat = new T.Mesh(SPH, mat('#e3d35a')); hat.scale.set(0.17, 0.1, 0.17); hat.position.y = 1.62; g.add(hat);
      return g;
    },
    scaffold(H, w, d) {
      const g = new T.Group(), steel = mat(COL.scaff), px = w / 2 + 0.9, pz = d / 2 + 0.9, lv = Math.max(2, Math.ceil(H / 2));
      const side = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.5)), ang = Math.atan2(z1 - z0, x1 - x0);
        for (let i = 0; i <= n; i++) box(g, 0.07, H + 1, 0.07, x0 + ((x1 - x0) * i) / n, (H + 1) / 2, z0 + ((z1 - z0) * i) / n, steel);
        for (let k = 1; k <= lv; k++) {
          const r = box(g, L, 0.05, 0.05, (x0 + x1) / 2, k * 2 - 0.1, (z0 + z1) / 2, steel); r.rotation.y = -ang;
          if (k % 2) { const dk = box(g, L, 0.05, 0.7, (x0 + x1) / 2, k * 2 - 1.95, (z0 + z1) / 2, mat(COL.timber)); dk.rotation.y = -ang; }
        }
      };
      side(-px, -pz, px, -pz); side(px, -pz, px, pz); side(px, pz, -px, pz); side(-px, pz, -px, -pz);
      return g;
    },
    stakes(h) { const g = new T.Group(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => box(g, 0.08, 1.2, 0.08, a * (h.hx + 2.5), 0.6, b * (h.hz + 2.5), mat('#e6a85a'))); return g; },
    forms(h) {
      const g = new T.Group(), pl = mat(COL.timber), ex = 0.35, xs = h.hx + ex, zs = h.hz + ex;
      box(g, 2 * xs, 0.5, 0.05, 0, 0.25, -zs, pl); box(g, 2 * xs, 0.5, 0.05, 0, 0.25, zs, pl); box(g, 0.05, 0.5, 2 * zs, -xs, 0.25, 0, pl); box(g, 0.05, 0.5, 2 * zs, xs, 0.25, 0, pl);
      return g;
    },
  };

  /** Etapo technika → modelių sąrašas su vietomis (pagal namo ribas). */
  function layout(name, H, k) {
    const out = Math.max(H.hx, H.hz) + 6;
    switch (name) {
      case 'ekskavatorius': return { m: MODEL.ekskavatorius(), x: H.cx + H.hx * 0.35, z: H.cz, rot: 0, ground: true };
      case 'savivartis': return { m: MODEL.savivartis(), path: [[H.cx - out * 1.8, H.cz + H.hz + 5], [H.cx - H.hx - 4, H.cz + H.hz + 5]], ground: true };
      case 'betono maišyklė': case 'betono siurblys': case 'maišyklė-siurblys': return { m: MODEL['betono maišyklė'](), path: [[H.cx + out * 1.6, H.cz - H.hz - 5], [H.cx + H.hx + 4, H.cz - H.hz - 5]], ground: true, rotY: Math.PI };
      case 'kranas': return { m: MODEL.kranas(H.top - H.base + 4), x: H.cx + H.hx + 5, z: H.cz - H.hz - 5, ground: true, crane: true };
      case 'volelis': return { m: MODEL.volelis(), x: H.cx - H.hx, z: H.cz + H.hz + 3, ground: true, roll: true };
      case 'pastoliai': return { m: MODEL.scaffold(H.top - H.base, 2 * H.hx, 2 * H.hz), x: H.cx, z: H.cz, ground: true, scaff: true };
      default: return null;
    }
  }

  /** Aktyvių etapų technika / dirbantieji: kuriama tik pasikeitus etapui ar fazei. */
  P._bProps = function (F) {
    if (!this._bGroup) { this._bGroup = new T.Group(); this._bGroup.name = 'build-anim'; this.scene.add(this._bGroup); this._bItems = []; }
    if (!this._bGroup.parent) this.scene.add(this._bGroup);
    const sig = F.act.map((x) => x.s.key + ':' + (x.ph ? x.ph.id : '')).join('|');
    if (sig === this._bPSig) return;
    this._bPSig = sig;
    this._bItems.forEach((it) => this._bGroup.remove(it.m));
    this._bItems = [];
    this._bGB = null; this._bH = null;
    const H = this._bHouse(), p = this.p;
    const add = (it) => { it.m.traverse((c) => { if (c.isMesh) c.userData.bprop = true; }); this._bGroup.add(it.m); this._bItems.push(it); };
    const seen = new Set();
    F.act.forEach(({ s, ph }) => {
      (s.machines || []).forEach((name) => {
        const only = ACTIVE[name];
        if (only && ph && !only.includes(ph.id)) return;
        if (seen.has(name)) return;
        seen.add(name);
        const it = layout(name, H);
        if (it) { it.name = name; add(it); }
      });
      const id = ph ? ph.id : '';
      if (s.kind === 'prep' && id === 'setout') add({ m: MODEL.stakes(H), static: true });
      if (s.kind === 'prep' && (id === 'dig' || id === 'level')) { [[-1, -1.2], [1.1, -1.5]].forEach(([a, b], i) => add({ m: MODEL.mound(), x: H.cx + a * (H.hx + 3.5), z: H.cz + b * (H.hz + 2.6), ground: true, static: true })); }
      if (s.kind === 'found' && id === 'form') add({ m: MODEL.forms(H), x: H.cx, z: H.cz, ground: true, static: true });
      if ((s.kind === 'frame' || s.kind === 'walls') && (id === 'walls' || id === 'slab' || id === 'lintels')) add({ m: MODEL.pallet(), x: H.cx - H.hx - 4, z: H.cz + H.hz + 2.5, ground: true, static: true });
      const n = clamp(Math.round(s.workers || 0), 0, 6);
      for (let i = 0; i < n; i++) add({ m: MODEL.worker(), wk: i, n, ring: s.kind === 'facade' || s.kind === 'frame' || s.kind === 'walls' || s.kind === 'roof', inside: s.kind === 'interior' || s.kind === 'screed', ground: true });
    });
    // pastoliai fasado etape stovi ir prieš tai, kai jau pradėti darbai prie sienų – tik fasado fazėje (aukščiau)
    this._bGroup.visible = true;
  };

  /** Judesys: kiekvienas kadras (pagal realų laiką). */
  /** Labai lėtas kameros dreifas aplink namą statybų metu (tik kol eina laikas ir vartotojas kameros nejudina) – kad matytųsi visos pusės; sklandus, be šuolių. */
  P._bDrift = function (now) {
    const a = this.bAnim;
    if (!a || !(a.speed > 0) || this.mode === 'walk') { this._bDT = 0; return; }
    if (!this._bUserHook) {
      this._bUserHook = true;
      const stamp = () => { this._bUser = performance.now(); };
      ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach((ev) => this.renderer.domElement.addEventListener(ev, stamp, { passive: true }));
    }
    const dt = this._bDT ? Math.min(0.1, (now - this._bDT) / 1000) : 0;
    this._bDT = now;
    if (!dt || now - (this._bUser || 0) < 6000 || this.orbitTween) return;
    this.orbit.theta += dt * 0.022; // ≈ 1,3 °/s
    this._applyOrbit();
    this.dirty = true;
  };
  P._bMove = function (day, now) {
    this._bDrift(now);
    if (!this._bItems || !this._bItems.length) return;
    const H = this._bH || this._bHouse(), p = this.p, t = now / 1000;
    const F = this._bF, rise = F && F.rises.find((r) => r.g === 'shell' || r.g === 'roof' || r.g === 'facade');
    this._bItems.forEach((it) => {
      const m = it.m;
      if (it.path) { // važinėja pirmyn atgal: atvažiuoja, stovi, išvažiuoja
        const [a, b] = it.path, c = (Math.sin(t * 0.18 + (it.name === 'savivartis' ? 0 : 2)) + 1) / 2, u = ease(clamp(c * 1.4 - 0.2, 0, 1));
        m.position.x = a[0] + (b[0] - a[0]) * u; m.position.z = a[1] + (b[1] - a[1]) * u;
        m.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        m.position.y = ground(p, m.position.x, m.position.z);
      } else if (it.wk != null) { // dirbantys lėtai vaikšto aplink namą
        const sp = 0.05 + it.wk * 0.011, ph = (it.wk / Math.max(1, it.n)) * Math.PI * 2 + t * sp;
        const rx = it.inside ? H.hx * 0.55 : H.hx + (it.ring ? 1.4 : 5), rz = it.inside ? H.hz * 0.5 : H.hz + (it.ring ? 1.4 : 4.5);
        const x = H.cx + Math.cos(ph) * rx, z = H.cz + Math.sin(ph) * rz;
        m.position.set(x, ground(p, x, z) + (it.inside ? 0.35 : 0) + Math.abs(Math.sin(t * 2.2 + it.wk)) * 0.04, z);
        m.rotation.y = -ph - Math.PI / 2;
        if (it.ring && rise && rise.g !== 'facade') m.position.y = Math.max(m.position.y, H.base + 0.0 + (rise.f || 0) * (H.top - H.base) * (rise.g === 'shell' ? 1 : 0.8));
      } else if (it.roll) { m.position.x = it.x + Math.sin(t * 0.3) * 4; m.position.z = it.z; m.position.y = ground(p, m.position.x, m.position.z); m.rotation.y = Math.cos(t * 0.3) > 0 ? 0 : Math.PI; } else if (it.x != null && !it.placed) { m.position.set(it.x, it.ground ? ground(p, it.x, it.z) : 0, it.z); if (it.static) it.placed = true; m.rotation.y = it.rot || 0; }
      if (it.scaff) m.position.y = H.base;
      if (m.userData.upd) m.userData.upd(t, it.crane ? Math.atan2(H.cz - m.position.z, H.cx - m.position.x) : 0);
    });
  };

  // kol animacija valdo etapus, senas setStage (simui / app.js kas 250 ms) jų nekeičia
  const ss0 = P.setStage;
  P.setStage = function (st) { if (this.bAnim) return; return ss0.call(this, st); };

  // jei vaizdas perkuriamas (rebuild) – talpyklos nebegalioja, o animacija tęsiasi
  const rb0 = P.rebuild;
  if (rb0) {
    P.rebuild = function (...a) {
      const r = rb0.apply(this, a);
      this._bGB = null; this._bH = null; this._bPSig = null; this._bPlanes = null;
      if (this.bAnim) this._bStep(true);
      return r;
    };
  }
  const tick0 = P._tick;
  P._tick = function () {
    if (this.bAnim) { try { this._bStep(false); } catch (e) { if (!this._bErr) { this._bErr = 1; console.warn('statybų animacija: ' + e.message); } this.bAnim = null; } }
    return tick0.call(this);
  };
})();
/* ================= Video apžiūra: kadras po kadro (WebCodecs + WebM) =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype.
 * Kai naršyklė turi VideoEncoder, video kuriamas ne realiu laiku, o kadras po kadro: kiekvienas kadras
 * gauna tikslų laiko žymą, todėl lėtame kompiuteryje vaizdas nestringa ir kadrų nepraleidžiama,
 * galima 4K ir 60 kadrų/s. Kitaip lieka ankstesnis įrašas per MediaRecorder.
 * Maršrutai: 'orbit', 'tour' (apskridimas + visi aukštai), 'sun' (diena nuo ryto iki vakaro), 'keys' (savi kadrai).
 * Užrašai kadre: pradžioje projekto pavadinimas ir plotas, pabaigoje – preliminari kaina.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const G = N.G;
  const M = (cm) => cm / 100;
  const P = N.View3D.prototype;
  const t_ = (s, v) => (N.t ? N.t(s, v) : s);

  /* ---------- Maršrutai ---------- */
  const origShots = P._tourShots;
  const indoorLevels = (p) => p.levels.map((l) => l.idx)
    .filter((i) => p.rooms.some((r) => r.level === i && !N.isOutdoor(r) && r.pts && r.pts.length >= 3))
    .sort((a, b) => a - b);
  P._tourShots = function (kind, seconds, aspect) {
    const p = this.p;
    if (!p) return [];
    if (kind === 'orbit') return origShots.call(this, kind, seconds, aspect);
    if (kind === 'sun') {
      const sh = this._orbitShot(seconds || 20, false, aspect);
      const at = sh.at;
      const h0 = this.daylight.month >= 4 && this.daylight.month <= 9 ? 5.5 : 8.2, h1 = this.daylight.month >= 4 && this.daylight.month <= 9 ? 21.8 : 16.6;
      return [Object.assign({}, sh, { at: (t) => Object.assign(at(t), { hour: h0 + (h1 - h0) * t }) })];
    }
    if (kind === 'build') { // statybų laiko skritulys (E11): apskriejama aplink namą, o statybos eina nuo pirmos iki paskutinės dienos (g-statyba.js)
      const sim = N.App && N.App.p === p && p.sim;
      if (!sim || !sim.stages || !N.Schedule || !N.Schedule.animPlan || !this.setBuildAnim) return [];
      const plan = N.Schedule.animPlan(sim), total = sim.total || Math.max(...plan.map((x) => x.t1));
      this._bTmp = !this.bAnim; this._bVid = true;
      this.setBuildAnim({ plan, day: 0, speed: 0, total });
      const sh = this._orbitShot(seconds || 36, false, aspect), at = sh.at;
      return [Object.assign({}, sh, { at: (t) => Object.assign(at(t), { day: total * t }) })];
    }
    if (kind === 'keys') return this._keyShots(p.camKeys || [], seconds);
    // 'tour': dalinis apskridimas ir ėjimas per kiekvieną aukštą su kambariais
    const shots = [this._orbitShot(9, true, aspect)];
    const lv = indoorLevels(p).filter((i) => i >= 0).concat(indoorLevels(p).filter((i) => i < 0));
    const per = seconds ? Math.max(6, (seconds - 9) / Math.max(1, lv.length)) : lv.length > 1 ? 16 : 20;
    for (const li of lv.slice(0, 4)) { const w = this._walkShot(per, li); if (w) shots.push(Object.assign(w, { cut: true })); }
    return shots;
  };

  /** Dabartinis vaizdas kaip kadras saviems maršrutams (metrai). */
  P.captureKey = function () {
    const c = this.cam.position;
    const walk = this.mode === 'walk';
    const look = walk ? c.clone().add(new T.Vector3(0, 0, -2).applyQuaternion(this.cam.quaternion)) : this.orbit.target.clone();
    return { pos: [c.x, c.y, c.z].map((v) => +v.toFixed(3)), look: [look.x, look.y, look.z].map((v) => +v.toFixed(3)), fov: Math.round(this.cam.fov), walk, level: walk ? this.walk.level : null };
  };
  /** Savi kadrai → glotnus kelias (Catmull-Rom per padėtis ir žiūrėjimo taškus), trukmė pagal atstumą. */
  P._keyShots = function (keys, seconds) {
    if (!keys || keys.length < 2) return [];
    const V = (a) => new T.Vector3(a[0], a[1], a[2]);
    const posC = new T.CatmullRomCurve3(keys.map((k) => V(k.pos)), false, 'centripetal');
    const lookC = new T.CatmullRomCurve3(keys.map((k) => V(k.look)), false, 'centripetal');
    const n = keys.length - 1;
    const segLen = [];
    for (let i = 0; i < n; i++) segLen.push(Math.max(V(keys[i].pos).distanceTo(V(keys[i + 1].pos)), 0.35 * V(keys[i].look).distanceTo(V(keys[i + 1].look)), 0.5));
    const walkSp = 1.0, flySp = 4.5;
    let durs = segLen.map((L, i) => Math.max(2, L / (keys[i].walk && keys[i + 1].walk ? walkSp : flySp)));
    const sum = durs.reduce((a, b) => a + b, 0);
    if (seconds) durs = durs.map((d) => (d * seconds) / sum);
    const shots = [];
    for (let i = 0; i < n; i++) {
      const a = keys[i], b = keys[i + 1];
      const walk = !!(a.walk && b.walk && a.level === b.level);
      shots.push({
        dur: durs[i], walk, level: a.level, fov: a.fov || (walk ? 68 : 42),
        at: (t) => {
          const e = n === 1 ? t * t * (3 - 2 * t) : i === 0 ? t * t * (2 - t) * 0.5 + t * 0.5 : i === n - 1 ? t * 0.5 + (1 - (1 - t) * (1 - t) * (1 + t)) * 0.5 : t;
          const u = (i + e) / n;
          return { pos: posC.getPoint(u), look: lookC.getPoint(u), fov: (a.fov || 42) + ((b.fov || 42) - (a.fov || 42)) * e };
        },
      });
    }
    return shots;
  };

  /* ---------- Užrašai kadre ---------- */
  function projectFacts(p) {
    const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts && r.pts.length >= 3);
    let area = rooms.reduce((s, r) => s + Math.abs(G.area(r.pts)) / 1e4, 0);
    try { const A = N.Norms && N.Norms.areas && N.Norms.areas(p); if (A && A.naud > 0) area = A.naud; } catch (e) { N.reportError('video.plotas', e); }
    const beds = rooms.filter((r) => /bed|kids/.test(r.type)).length;
    let price = null;
    try { const e = N.estimate && N.estimate(p); if (e && e.total > 0) price = e.total; } catch (e) { N.reportError('video.samata', e); }
    if (price && N.Pro && N.Pro.on && N.Pro.client) { try { price = N.Pro.client(price); } catch (e) { N.reportError('video.klientoKaina', e); } }
    return { name: p.name || t_('Mano namas'), area, beds, levels: indoorLevels(p).filter((i) => i >= 0).length, price };
  }
  const fmtN = (v, d = 0) => (N.fmtN ? N.fmtN(v, d) : (+v).toFixed(d));
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function overlay(ctx, W, H, t, total, F, titles) {
    const u = H / 1080;
    if (titles) {
      // pradžia: pavadinimas apačioje kairėje
      const short = total < 9;
      const a1 = ease(0.4, 1.0, t) * (1 - ease(short ? total - 1.2 : 3.2, short ? total - 0.6 : 3.8, t));
      if (a1 > 0.001) {
        ctx.save();
        ctx.globalAlpha = a1;
        const g = ctx.createLinearGradient(0, H * 0.62, 0, H);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)');
        ctx.fillStyle = g; ctx.fillRect(0, H * 0.62, W, H * 0.38);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
        ctx.font = `700 ${Math.round(64 * u)}px Inter, system-ui, sans-serif`;
        ctx.fillText(F.name, 80 * u, H - 140 * u);
        const sub = [`${fmtN(F.area, 1)} m²`, F.beds ? t_('{n} miegamieji', { n: F.beds }) : null, F.levels > 1 ? t_('{n} aukštai', { n: F.levels }) : null].filter(Boolean).join(' · ');
        ctx.font = `500 ${Math.round(34 * u)}px Inter, system-ui, sans-serif`;
        ctx.globalAlpha = a1 * 0.92;
        ctx.fillText(sub, 80 * u, H - 84 * u);
        if (F.price && short) { ctx.textAlign = 'right'; ctx.font = `600 ${Math.round(38 * u)}px Inter, system-ui, sans-serif`; ctx.fillText('≈ ' + (N.fmtE ? N.fmtE(Math.round(F.price / 1000) * 1000) : Math.round(F.price) + ' €'), W - 80 * u, H - 84 * u); }
        ctx.restore();
      }
      // pabaiga: kaina viduryje
      const a2 = short ? 0 : ease(total - 3.4, total - 2.6, t);
      if (a2 > 0.001) {
        ctx.save();
        ctx.globalAlpha = a2;
        ctx.fillStyle = 'rgba(10,14,24,0.58)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
        ctx.font = `700 ${Math.round(72 * u)}px Inter, system-ui, sans-serif`;
        ctx.fillText(F.name, W / 2, H / 2 - 30 * u);
        ctx.font = `500 ${Math.round(38 * u)}px Inter, system-ui, sans-serif`;
        const line = F.price ? t_('{a} m² · preliminari kaina ≈ {p}', { a: fmtN(F.area, 1), p: (N.fmtE ? N.fmtE(Math.round(F.price / 1000) * 1000) : Math.round(F.price) + ' €') }) : `${fmtN(F.area, 0)} m²`;
        ctx.fillText(line, W / 2, H / 2 + 40 * u);
        ctx.globalAlpha = a2 * 0.7;
        ctx.font = `400 ${Math.round(26 * u)}px Inter, system-ui, sans-serif`;
        ctx.fillText(t_('Sukurta su Namo konfigūratoriumi'), W / 2, H - 70 * u);
        ctx.restore();
      }
    }
  }

  /* Kambario pavadinimas apačioje kairėje einant pro kambarius */
  function roomCaption(ctx, W, H, cap, a) {
    if (!cap || a < 0.002) return;
    const u = H / 1080;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `600 ${Math.round(46 * u)}px Inter, system-ui, sans-serif`;
    const w1 = ctx.measureText(cap.name).width;
    ctx.font = `400 ${Math.round(30 * u)}px Inter, system-ui, sans-serif`;
    const w2 = ctx.measureText(cap.sub).width;
    const x = 64 * u, y = H - 70 * u, pad = 26 * u, bw = Math.max(w1, w2) + pad * 2 + 8 * u, bh = 128 * u;
    ctx.fillStyle = 'rgba(12,16,26,0.55)';
    ctx.fillRect(x, y - bh, bw, bh);
    ctx.fillStyle = '#e8b04a'; ctx.fillRect(x, y - bh, 8 * u, bh);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${Math.round(46 * u)}px Inter, system-ui, sans-serif`;
    ctx.fillText(cap.name, x + pad + 8 * u, y - bh + 58 * u);
    ctx.globalAlpha = a * 0.85;
    ctx.font = `400 ${Math.round(30 * u)}px Inter, system-ui, sans-serif`;
    ctx.fillText(cap.sub, x + pad + 8 * u, y - 26 * u);
    ctx.restore();
  }
  function roomFinder(p) {
    const cache = new Map();
    return (li, xm, zm) => {
      if (!cache.has(li)) cache.set(li, p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts && r.pts.length >= 3));
      const q = [xm * 100, zm * 100];
      const r = cache.get(li).find((rm) => G.inPoly(q, rm.pts));
      if (!r) return null;
      const nm = r.name || (N.ROOM_TYPES[r.type] || {}).name || t_('Patalpa');
      return { id: r.id, name: nm, sub: `${fmtN(Math.abs(G.area(r.pts)) / 1e4, 1)} m²` };
    };
  }

  /* Aukšta kokybė: kiekvienas video kadras = K sukauptų sub-kadrų (glotnūs kraštai + aplinkos užtamsinimas, kaip nuotraukoje).
     Mėginių seka ta pati kiekvienam kadrui, todėl triukšmas nemirga. */
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  function makeHQ(view, W, H, K) {
    const S = N._photoShaders;
    if (!S || K < 2) return null;
    const mk = (depth) => new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: depth, depthTexture: depth ? new T.DepthTexture(W, H) : null });
    const fr = mk(true), acc = [mk(false), mk(false)];
    const cam = view.cam;
    const accMat = new T.ShaderMaterial({
      vertexShader: S.QUAD_VS, fragmentShader: S.ACC_FS, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: fr.texture }, tDepth: { value: fr.depthTexture }, tPrev: { value: acc[0].texture },
        proj: { value: cam.projectionMatrix }, invProj: { value: cam.projectionMatrixInverse }, res: { value: new T.Vector2(W, H) },
        weight: { value: 1 }, frame: { value: 0 }, radius: { value: 1.1 }, strength: { value: 0.7 }, aoOn: { value: 1 }, dbg: { value: 0 },
      },
    });
    const finMat = new T.ShaderMaterial({
      vertexShader: S.QUAD_VS, fragmentShader: S.FINAL_FS, depthTest: false, depthWrite: false,
      uniforms: { tAcc: { value: acc[0].texture }, vig: { value: 0.15 }, sharp: { value: 0.3 }, res: { value: new T.Vector2(W, H) } },
    });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), accMat);
    quad.frustumCulled = false;
    const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    qs.add(quad);
    return {
      K,
      render(walk) {
        const r = view.renderer;
        accMat.uniforms.radius.value = walk ? 0.55 : 1.1;
        let a = acc;
        const sm = r.shadowMap, au = sm.autoUpdate; // šešėlių žemėlapis – vieną kartą kadrui, ne K kartų
        sm.autoUpdate = false; sm.needsUpdate = true;
        for (let i = 0; i < K; i++) {
          cam.setViewOffset(W, H, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, W, H);
          accMat.uniforms.proj.value = cam.projectionMatrix; accMat.uniforms.invProj.value = cam.projectionMatrixInverse;
          r.setRenderTarget(fr);
          r.render(view.scene, cam);
          quad.material = accMat;
          accMat.uniforms.tPrev.value = a[0].texture;
          accMat.uniforms.weight.value = 1 / (i + 1);
          accMat.uniforms.frame.value = i;
          r.setRenderTarget(a[1]);
          r.render(qs, qc);
          a = [a[1], a[0]];
        }
        sm.autoUpdate = au;
        cam.clearViewOffset();
        r.setRenderTarget(null);
        quad.material = finMat;
        finMat.uniforms.tAcc.value = a[0].texture;
        r.render(qs, qc);
      },
      dispose() { fr.dispose(); acc.forEach((t) => t.dispose()); accMat.dispose(); finMat.dispose(); quad.geometry.dispose(); },
    };
  }

  /* ---------- Įrašas kadras po kadro ---------- */
  const vp9Level = (w, h) => (w * h > 2.3e6 ? '51' : w * h > 1e6 ? '41' : '31');
  const avcLevel = (w, h) => (w * h > 2.3e6 ? '33' : w * h > 1e6 ? '28' : '1f');
  /** MP4 (H.264) – kai naršyklė jį koduoja (Chrome, Edge, Safari): tinka telefonams, PowerPoint, socialiniams tinklams. Kitaip WebM (VP9/VP8). */
  async function pickCodec(W, H, fps, bitrate, want) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || !window.isSecureContext) return null;
    const list = [];
    if (want !== 'webm') list.push([`avc1.64${avcLevel(W, H)}`, 'mp4', { avc: { format: 'avc' }, latencyMode: 'realtime' }], [`avc1.4d${avcLevel(W, H)}`, 'mp4', { avc: { format: 'avc' }, latencyMode: 'realtime' }]);
    list.push([`vp09.00.${vp9Level(W, H)}.08`, 'V_VP9', { latencyMode: 'quality' }], ['vp8', 'V_VP8', { latencyMode: 'quality' }]);
    for (const [codec, id, extra] of list) {
      const cfg = Object.assign({ codec, width: W, height: H, bitrate, framerate: fps }, extra);
      try { const s = await VideoEncoder.isConfigSupported(cfg); if (s && s.supported) return { cfg, id }; } catch (e) { /* kodeko konfigūracija nepalaikoma – bandoma kita */ }
    }
    return null;
  }
  P.canRecordFrames = function () { return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && !!window.isSecureContext; };
  const origCan = P.canRecord;
  P.canRecord = function () { return this.canRecordFrames() || origCan.call(this); };
  const origRecord = P.recordVideo;
  P.recordVideo = async function (o = {}) {
    const W = (o.w || 1280) & ~1, H = (o.h || 720) & ~1, fps = o.fps || 30;
    const bitrate = o.bitrate || Math.round(Math.min(40e6, (W * H * fps) / (1920 * 1080 * 30) * 10e6));
    const pick = o.realtime ? null : await pickCodec(W, H, fps, bitrate, o.format);
    if (!pick) {
      if (W > 1920 || fps > 30) { o = Object.assign({}, o, { w: Math.min(W, 1920), h: Math.min(H, 1080), fps: 30 }); }
      return origRecord.call(this, o);
    }
    if (this._busy) throw new Error('busy');
    const shots = this._tourShots(o.kind || 'tour', o.seconds, W / H);
    if (!shots.length) throw new Error(o.kind === 'keys' ? 'keys' : 'empty');
    const total = shots.reduce((s, x) => s + x.dur, 0);
    const nFrames = Math.max(1, Math.round(total * fps));
    const F = projectFacts(this.p);
    const findRoom = roomFinder(this.p);
    const r = this.renderer, el3 = r.domElement;
    // muzika generuojama prieš vaizdą (greita, < 1 s), kad klaida neišmestų jau sugaišto vaizdo
    let audio = null;
    if (o.music && o.music !== 'none' && N.VideoMusic) {
      try { audio = await N.VideoMusic.encode(await N.VideoMusic.render(total, { mood: o.music }), { want: pick.id === 'mp4' ? 'mp4' : 'webm' }); } catch (e) { console.warn('muzika', e); audio = null; }
    }
    this._busy = true;
    const oldSize = r.getSize(new T.Vector2()), oldPR = r.getPixelRatio();
    const keep = { mode: this.mode, cut: this.cutaway, fov: this.cam.fov, near: this.cam.near, asp: this.cam.aspect, pos: this.cam.position.clone(), q: this.cam.quaternion.clone(), level: this.walk.level, hour: this.daylight.hour };
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { alpha: false });
    const chunks = [];
    let err = null, avcC = null;
    const enc = new VideoEncoder({
      output: (chunk, meta) => {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !avcC) { const ds = meta.decoderConfig.description; avcC = new Uint8Array(ds.buffer ? ds.buffer.slice(ds.byteOffset || 0, (ds.byteOffset || 0) + ds.byteLength) : ds); }
        const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); chunks.push({ ts: chunk.timestamp / 1000, key: chunk.type === 'key', d });
      },
      error: (e) => { err = e; },
    });
    const stats = { frames: 0, t0: performance.now() };
    let hq = null;
    try {
      enc.configure(pick.cfg);
      r.setPixelRatio(1);
      r.setSize(W, H, false);
      this.cam.aspect = W / H;
      this.cutaway = false;
      hq = o.quality === 'fast' ? null : makeHQ(this, W, H, o.samples || 8);
      let cur = null, lastHour = null;
      const capOn = o.titles !== false && o.roomTitles !== false;
      let cap = null, capT = -9, capCand = null, capCandT = 0;
      const starts = [];
      { let s = 0; for (const sh of shots) { starts.push(s); s += sh.dur; } }
      for (let i = 0; i < nFrames; i++) {
        if (o.signal && o.signal.aborted) throw new Error('abort');
        if (err) throw err;
        const tg = i / fps;
        let k = 0;
        while (k < shots.length - 1 && tg >= starts[k + 1]) k++;
        const sh = shots[k], tl = tg - starts[k];
        if (cur !== sh) {
          cur = sh;
          this.mode = sh.walk ? 'walk' : 'orbit';
          if (sh.walk) this.walk.level = sh.level;
          this.cam.fov = sh.fov; this.cam.near = sh.walk ? 0.05 : 0.1;
          this._updateVisibility(); this._applyLight(); this._nightMats();
        }
        const f = sh.at(N.clamp(tl / sh.dur, 0, 1));
        if (f.hour != null && (lastHour == null || Math.abs(f.hour - lastHour) >= 0.08)) { this.setDaylight({ hour: f.hour }); lastHour = f.hour; }
        if (f.day != null && this.bAnim) { this.bAnim.day = f.day; this.bAnim.speed = 0; this.bAnim.t0 = performance.now(); this._bStep(true); }
        if (f.fov) this.cam.fov = f.fov;
        this.cam.position.copy(f.pos);
        this.cam.lookAt(f.look);
        this.cam.updateProjectionMatrix();
        if (this.lampLights.length) this._assignLamps();
        this.sky.position.copy(this.cam.position);
        if (hq) hq.render(!!sh.walk); else r.render(this.scene, this.cam);
        ctx.drawImage(el3, 0, 0, W, H);
        overlay(ctx, W, H, tg, total, F, o.titles !== false);
        if (capOn) {
          // kambario užrašas: rodomas, kai kamera kambaryje išbūna 0,4 s; 2,6 s, su įėjimu ir išėjimu
          const rm = sh.walk ? findRoom(sh.level, f.pos.x, f.pos.z) : null;
          if (!sh.walk) { cap = null; capCand = null; }
          else if (rm && (!cap || rm.id !== cap.id)) {
            if (!capCand || capCand.id !== rm.id) { capCand = rm; capCandT = tg; }
            else if (tg - capCandT >= 0.4) { cap = rm; capT = tg; capCand = null; }
          }
          if (cap) {
            const left = sh.dur - tl;
            const endA = total < 9 ? 0 : ease(total - 3.6, total - 3.0, tg); // pabaigos užrašas – kambario užrašą paslepiame
            const a = ease(capT, capT + 0.35, tg) * (1 - ease(capT + 2.6, capT + 3.0, tg)) * Math.min(1, left / 0.4) * (1 - endA);
            roomCaption(ctx, W, H, cap, a);
          }
        }
        // perėjimai per juodą: pradžia, pabaiga ir tarp aukštų
        let black = 1 - ease(0, 0.6, tg);
        black = Math.max(black, ease(total - 0.6, total - 1 / fps, tg));
        if (sh.cut && k > 0) black = Math.max(black, 1 - ease(0, 0.35, tl));
        if (k < shots.length - 1 && shots[k + 1].cut) black = Math.max(black, ease(sh.dur - 0.35, sh.dur, tl));
        if (black > 0.002) { ctx.fillStyle = `rgba(0,0,0,${black.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
        const vf = new VideoFrame(cv, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
        enc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
        vf.close();
        stats.frames++;
        while (enc.encodeQueueSize > 4) await new Promise((res) => setTimeout(res, 2));
        if (o.onProgress) o.onProgress((i + 1) / nFrames, { frame: i + 1, frames: nFrames, shot: k, walk: !!sh.walk, level: sh.level });
        if (i % 2 === 1) await new Promise((res) => setTimeout(res, 0));
      }
      await enc.flush();
      if (err) throw err;
      let blob;
      if (pick.id === 'mp4') blob = N.MP4.build(chunks, { w: W, h: H, fps, avcC, audio }); // dekodavimo tvarka (be B kadrų – realtime režimas)
      else { chunks.sort((a, b) => a.ts - b.ts); blob = N.WebM.build(chunks, { w: W, h: H, fps, codecId: pick.id, durMs: total * 1000, audio: audio && audio.kind === 'opus' ? audio : null }); }
      stats.ms = performance.now() - stats.t0;
      this.lastVideoStats = Object.assign(stats, { w: W, h: H, fps, codec: pick.cfg.codec, seconds: total, bytes: blob.size, shots: shots.length, audio: audio ? audio.kind : null, samples: hq ? hq.K : 1 });
      return blob;
    } finally {
      if (this._bVid) { this._bVid = false; if (this._bTmp) { this._bTmp = false; this._bOff(); } else if (N.App && N.App.v3 === this && N.App.applyStage) N.App.applyStage(); } // grąžinama simuliacijos diena
      if (hq) { try { hq.dispose(); } catch (e) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ } this.cam.clearViewOffset(); }
      try { if (enc.state !== 'closed') enc.close(); } catch (e) { /* atlaisvinimas ar sustabdymas – objektas jau gali būti uždarytas; skaičiavimų tai neveikia */ }
      r.setPixelRatio(oldPR);
      r.setSize(oldSize.x, oldSize.y, false);
      this.mode = keep.mode; this.cutaway = keep.cut; this.walk.level = keep.level;
      this.cam.fov = keep.fov; this.cam.near = keep.near; this.cam.aspect = keep.asp;
      this.cam.position.copy(keep.pos); this.cam.quaternion.copy(keep.q);
      this.cam.updateProjectionMatrix();
      if (this.daylight.hour !== keep.hour) this.setDaylight({ hour: keep.hour });
      this._busy = false;
      this._updateVisibility(); this._applyLight(); this._nightMats();
      this.dirty = true;
    }
  };
})();
/* ================= Inžinerija 3D: vamzdynai, ortakiai, šildymas, kabeliai ir kolizijos =================
 * Atskiras failas (savas IIFE), išplečia N.View3D.prototype: rebuild ir _updateVisibility apgaubiami.
 * Geometrija – iš N.Eng.mep3d (engineering.js; tos pačios plano linijos ir tikri skersmenys), kolizijos – N.Eng.clashes.
 * Greitis: kiekvienai sistemai ir aukštui – vienas InstancedMesh (cilindrai) ir vienas sujungimams (sferos),
 * todėl piešimo kvietimų skaičius nepriklauso nuo vamzdžių kiekio. „Rentgenas“ – pastatas permatomas.
 */
(() => {
  'use strict';
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const M = (cm) => cm / 100;
  const V3 = (q) => new T.Vector3(M(q[0]), M(q[2]), M(q[1]));
  const UP = new T.Vector3(0, 1, 0);
  const JOINT = new Set(['sup', 'ext', 'fresh', 'exh', 'sewer', 'stack', 'nat', 'cold', 'hot', 'heat']);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pl = (n, a, b, c) => (N.Eng && N.Eng.pl ? N.Eng.pl(n, a, b, c) : c);

  let GEO = null;
  const geos = () => GEO || (GEO = { cyl: new T.CylinderGeometry(1, 1, 1, 10, 1, false), sph: new T.SphereGeometry(1, 10, 6), box: new T.BoxGeometry(1, 1, 1) });
  const MATS = new Map();
  const matOf = (col, o = {}) => {
    const k = col + JSON.stringify(o);
    if (!MATS.has(k)) { const m = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.55, metalness: 0.08 }, o)); m.userData.cached = true; MATS.set(k, m); }
    return MATS.get(k);
  };
  const state = (v) => v.mep || (v.mep = { on: false, xray: true, L: { water: true, sewer: true, vent: true, heat: true, cable: true }, grp: null, hl: null, xr: new Map(), stats: null, clashes: [] });

  /** Sluoksnio grupės išvalymas (geometrijos bendros, medžiagos talpykloje – neišmetamos). */
  const clearGroup = (g) => { if (!g) return; g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); } }); g.clear(); };

  P._mepBuild = function () {
    const S = state(this);
    if (!S.grp) { S.grp = new T.Group(); S.grp.name = 'mep'; this.scene.add(S.grp); }
    clearGroup(S.grp);
    S.stats = null; S.clashes = []; S.act = null;
    if (!S.on || !this.p || !N.Eng) { this.dirty = true; return; }
    const t0 = performance.now();
    const d = N.Eng.view(this.p);
    const geo = d && N.Eng.mep3d(this.p, d);
    if (!geo) { this.dirty = true; return; }
    let R = { list: [] };
    try { R = N.Eng.clashes(this.p, d, geo); } catch (e) { console.error('kolizijos', e); }
    S.clashes = R.list;
    const SUB = N.Eng.MEP_SUB, CC = N.Eng.CABLE_COL;
    const G0 = geos();
    // kibirai: sistema (| kabelių grupė); egzemplioriai surikiuoti pagal aukštą – „Be stogo“ režime
    // aukštesni aukštai nupjaunami per InstancedMesh.count, todėl piešimo kvietimų skaičius nepriklauso nuo aukštų
    const bk = new Map();
    const put = (k, o) => { if (!bk.has(k)) bk.set(k, []); bk.get(k).push(o); };
    geo.segs.forEach((s) => put(s.s + '|' + (s.g || ''), s));
    const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), pos = new T.Vector3(), dir = new T.Vector3();
    let inst = 0, meshes = 0;
    const byLv = (arr) => arr.sort((a, b) => a.li - b.li);
    const levelsOf = (arr) => arr.map((o) => o.li);
    const mk = (geoU, mat, arr, set, info, sub) => {
      byLv(arr);
      const im = new T.InstancedMesh(geoU, mat, arr.length);
      arr.forEach((o, i) => im.setMatrixAt(i, set(o)));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.userData = { mep: info.L, sub, lv: levelsOf(arr) };
      im.castShadow = false; im.receiveShadow = false;
      S.grp.add(im); meshes++; inst += arr.length;
      return im;
    };
    for (const [k, arr] of bk) {
      const [sub, g] = k.split('|');
      const info = SUB[sub] || { L: 'water', col: '#888' };
      const col = sub === 'cable' ? CC[g] || info.col : info.col;
      const mat = matOf(col, sub === 'diff' ? { roughness: 0.4 } : sub === 'dhw' ? { metalness: 0.3, roughness: 0.35 } : {});
      mk(G0.cyl, mat, arr, (s) => {
        const a = V3(s.a), b = V3(s.b);
        dir.subVectors(b, a);
        const L = dir.length();
        q.setFromUnitVectors(UP, dir.normalize());
        pos.addVectors(a, b).multiplyScalar(0.5);
        sc.set(M(s.r), L, M(s.r));
        return m4.compose(pos, q, sc);
      }, info, sub);
      if (JOINT.has(sub)) {
        // sujungimai (alkūnės): sfera kiekviename taške, kuriame susieina ≥ 2 atkarpos
        const seen = new Map();
        arr.forEach((s) => [s.a, s.b].forEach((v) => { const kk = v.map((x) => Math.round(x)).join(','); const r = seen.get(kk); if (!r) seen.set(kk, { v, r: s.r, n: 1, li: s.li }); else { r.n++; r.r = Math.max(r.r, s.r); r.li = Math.min(r.li, s.li); } }));
        const pts = [...seen.values()].filter((x) => x.n > 1);
        if (pts.length) mk(G0.sph, mat, pts, (x) => { sc.setScalar(M(x.r)); return m4.compose(V3(x.v), q.identity(), sc); }, info, sub);
      }
    }
    const bb = new Map();
    geo.boxes.forEach((b) => { if (!bb.has(b.s)) bb.set(b.s, []); bb.get(b.s).push(b); });
    const eu = new T.Euler();
    for (const [sub, arr] of bb) {
      const info = SUB[sub] || { L: 'water', col: '#888' };
      mk(G0.box, matOf(info.col, sub === 'rad' ? { roughness: 0.35 } : {}), arr, (b) => {
        q.setFromEuler(eu.set(0, (-(b.ang || 0) * Math.PI) / 180, 0));
        sc.set(M(b.w), M(b.h), M(b.d));
        return m4.compose(V3(b.c), q, sc);
      }, info, sub);
    }
    S.stats = { meshes, inst, segs: geo.segs.length, boxes: geo.boxes.length, ms: performance.now() - t0, geoMs: geo.ms, clashMs: R.ms || 0 };
    this._mepVis();
    this._mepXray();
    this._mepUI();
    this.dirty = true;
  };

  /** Matomumas: sluoksniai ir „Be stogo“ (aukštesni aukštai paslepiami). */
  P._mepVis = function () {
    const S = state(this);
    if (!S.grp) return;
    const cut = this.cutaway && this.mode !== 'walk';
    S.grp.visible = S.on;
    S.grp.children.forEach((o) => {
      const u = o.userData;
      let n = u.lv.length;
      if (cut) { n = 0; while (n < u.lv.length && u.lv[n] <= this.focus) n++; }
      o.count = n;
      o.visible = S.L[u.mep] !== false && n > 0;
    });
    if (S.hl) S.hl.visible = S.on;
    this.dirty = true;
  };

  /** Rentgenas: pastato medžiagos permatomos (originalios reikšmės saugomos ir atstatomos). */
  P._mepXray = function () {
    const S = state(this);
    const want = S.on && S.xray;
    if (!want) {
      for (const [m, o] of S.xr) { m.transparent = o.t; m.opacity = o.o; m.depthWrite = o.w; m.needsUpdate = true; }
      S.xr.clear();
      if (S.shadow) { S.shadow.forEach((v, o) => (o.castShadow = v)); S.shadow = null; }
      this.dirty = true;
      return;
    }
    S.shadow = S.shadow || new Map();
    this.root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      if (!S.shadow.has(o)) { S.shadow.set(o, o.castShadow); o.castShadow = false; }
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (S.xr.has(m)) return;
        S.xr.set(m, { t: m.transparent, o: m.opacity, w: m.depthWrite });
        m.transparent = true; m.opacity = Math.min(m.opacity, 0.16); m.depthWrite = false; m.needsUpdate = true;
      });
    });
    this.dirty = true;
  };

  P.mepSet = function (o = {}) {
    const S = state(this);
    if (o.on != null) S.on = !!o.on;
    if (o.xray != null) S.xray = !!o.xray;
    if (o.L) Object.assign(S.L, o.L);
    const btn = document.getElementById('v3mep');
    if (btn) btn.classList.toggle('on', S.on);
    if (o.on != null || o.rebuild) this._mepBuild();
    else { this._mepVis(); this._mepXray(); this._mepUI(); }
    if (!S.on) this._mepHL(null);
  };

  /** Paryškinimas: raudona permatoma sfera ir žiedas (matomi per sienas). */
  P._mepHL = function (c) {
    const S = state(this);
    if (S.hl) { clearGroup(S.hl); this.scene.remove(S.hl); S.hl = null; }
    cancelAnimationFrame(this._mepPulse || 0);
    if (!c) { this.dirty = true; return; }
    const g = (S.hl = new T.Group());
    const at = V3(c.at), r = M(c.r || 30);
    const s = new T.Mesh(new T.SphereGeometry(r, 24, 16), new T.MeshBasicMaterial({ color: '#e5372b', transparent: true, opacity: 0.28, depthTest: false, depthWrite: false }));
    s.position.copy(at); s.renderOrder = 10; s.userData.own = true;
    const ring = new T.Mesh(new T.TorusGeometry(r * 1.25, Math.max(0.012, r * 0.06), 8, 48), new T.MeshBasicMaterial({ color: '#e5372b', depthTest: false, depthWrite: false }));
    ring.position.copy(at); ring.rotation.x = Math.PI / 2; ring.renderOrder = 11; ring.userData.own = true;
    g.add(s, ring);
    this.scene.add(g);
    const t0 = performance.now();
    const pulse = () => {
      const t = (performance.now() - t0) / 1000;
      const k = 1 + 0.18 * Math.sin(t * 6);
      ring.scale.setScalar(k);
      s.material.opacity = 0.2 + 0.12 * (0.5 + 0.5 * Math.sin(t * 6));
      this.dirty = true;
      if (t < 4) this._mepPulse = requestAnimationFrame(pulse); else { ring.scale.setScalar(1); s.material.opacity = 0.28; }
    };
    this._mepPulse = requestAnimationFrame(pulse);
  };

  /** Kamera nuskrenda į koliziją (orbitos centras – kolizijos taškas, ~4,5 m atstumu). */
  P.mepFocus = function (c) {
    const S = state(this);
    if (!S.on) this.mepSet({ on: true });
    this._mepHL(c);
    S.min = true;
    this._mepUI(c.id);
    if (this.mode === 'walk') { this.dirty = true; return; }
    const o = this.orbit;
    const from = { t: o.target.clone(), r: o.radius, ph: o.phi, th: o.theta };
    const to = { t: V3(c.at), r: 6, ph: c.k === 'rafter' || c.k === 'roof' ? 1.0 : 0.9, th: o.theta };
    const t0 = performance.now(), dur = 850;
    cancelAnimationFrame(this._mepFly || 0);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      o.target.lerpVectors(from.t, to.t, e);
      o.radius = from.r + (to.r - from.r) * e;
      o.phi = from.ph + (to.ph - from.ph) * e;
      this._applyOrbit();
      this.dirty = true;
      if (k < 1) this._mepFly = requestAnimationFrame(step);
    };
    this._mepFly = requestAnimationFrame(step);
  };

  /* ---------- Skydelis 3D vaizde ---------- */
  P._mepUI = function (activeId) {
    const S = state(this);
    const host = this.el && this.el.closest ? this.el.closest('#v3') || this.el.parentNode : null;
    if (!host) return;
    let pop = host.querySelector('.v3mep');
    if (!S.on) { if (pop) pop.remove(); return; }
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'v3mep';
      host.appendChild(pop);
      pop.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mep]');
        if (!b) return;
        const k = b.dataset.mep;
        if (k === 'close') return this.mepSet({ on: false });
        if (k === 'xray') return this.mepSet({ xray: !S.xray });
        if (k === 'min') { S.min = !S.min; return this._mepUI(); }
        if (k.startsWith('L:')) { const L = k.slice(2); return this.mepSet({ L: { [L]: !S.L[L] } }); }
        if (k.startsWith('c:')) {
          const c = S.clashes.find((x) => x.id === k.slice(2));
          if (!c) return;
          if (N.App && N.App.v3 === this && N.Eng.focusClash) N.Eng.focusClash(N.App, c); else this.mepFocus(c);
        }
      });
    }
    const SUB = N.Eng.MEP_SUB, LY = N.Eng.MEP_LAYERS;
    const dot = { water: SUB.cold.col, sewer: SUB.sewer.col, vent: SUB.sup.col, heat: SUB.heat.col, cable: SUB.cable.col };
    const C = S.clashes;
    const lv = (li) => (N.levelName ? N.levelName(li) : li + ' aukštas');
    let h = `<div class="v3mep-h"><b>Inžinerija 3D</b><button class="v3mep-x" data-mep="close" title="Uždaryti" aria-label="Uždaryti">×</button></div>`;
    h += `<div class="v3mep-ly">${Object.entries(LY).map(([k, t]) => `<button class="chip${S.L[k] ? ' on' : ''}" data-mep="L:${k}"><i class="engdot" style="background:${dot[k]}"></i>${esc(t)}</button>`).join('')}</div>`;
    h += `<label class="v3mep-xr"><input type="checkbox" data-mep="xray"${S.xray ? ' checked' : ''}> Rentgenas – permatomas pastatas</label>`;
    h += `<div class="v3mep-k"><b>${C.length ? C.length + ' ' + pl(C.length, 'kolizija', 'kolizijos', 'kolizijų') : 'Kolizijų nerasta'}</b>${C.length ? (S.min ? ` · <button class="lnk" data-mep="min">Rodyti sąrašą</button>` : ` – paspauskite, kad nuskristumėte. <button class="lnk" data-mep="min">Slėpti</button>`) : ''}</div>`;
    if (activeId !== undefined) S.act = activeId;
    const act = S.min && C.find((c) => c.id === S.act);
    if (act) h += `<div class="v3mep-c on"><span>${esc(lv(act.li))} · ${esc(act.kind)}</span>${esc(act.msg)}</div>`;
    if (C.length && !S.min) h += `<div class="v3mep-l">${C.map((c) => `<button class="v3mep-c${c.id === S.act ? ' on' : ''}" data-mep="c:${c.id}"><span>${esc(lv(c.li))} · ${esc(c.kind)}</span>${esc(c.msg)}</button>`).join('')}</div>`;
    pop.innerHTML = h;
  };

  /* ---------- Apgaubiami e-view.js metodai ---------- */
  const _rebuild = P.rebuild;
  P.rebuild = function () {
    const S = state(this);
    if (S.xr.size) { for (const [m, o] of S.xr) { m.transparent = o.t; m.opacity = o.o; m.depthWrite = o.w; m.needsUpdate = true; } S.xr.clear(); S.shadow = null; }
    _rebuild.apply(this, arguments);
    if (S.on) this._mepBuild();
  };
  const _vis = P._updateVisibility;
  P._updateVisibility = function () {
    _vis.apply(this, arguments);
    if (this.mep && this.mep.grp) this._mepVis();
  };

  /* ---------- Mygtukas „Inžinerija“ 3D juostoje ir stiliai ---------- */
  const css = `.v3mep{position:absolute;right:8px;top:52px;z-index:3;width:300px;max-height:calc(100% - 64px);display:flex;flex-direction:column;gap:8px;padding:10px;background:var(--card);color:var(--ink);border-radius:12px;box-shadow:0 6px 24px var(--shadow);font-size:13px}
.v3mep-h{display:flex;align-items:center;justify-content:space-between}.v3mep-x{border:0;background:none;font-size:20px;line-height:1;cursor:pointer;color:var(--mut);padding:0 4px}
.v3mep-ly{display:flex;flex-wrap:wrap;gap:4px}.v3mep .chip{min-height:28px;padding:0 9px;font-size:12px;cursor:pointer;color:var(--ink)}.v3mep .chip.on{border-color:var(--acc);background:var(--soft)}.v3mep-xr{display:flex;align-items:center;gap:6px;color:var(--ink2)}
.v3mep-k{color:var(--ink2)}.v3mep-l{display:flex;flex-direction:column;gap:4px;overflow:auto;min-height:0}
.v3mep-c{text-align:left;border:1px solid var(--line);border-left:3px solid #e5372b;border-radius:8px;background:var(--card);color:var(--ink);padding:6px 8px;font:inherit;font-size:12px;line-height:1.35;cursor:pointer}
.v3mep-c span{display:block;font-weight:600;color:var(--mut);font-size:11px}.v3mep-c:hover,.v3mep-c.on{background:var(--soft)}`;
  const addBtn = () => {
    if (!document.getElementById('v3mep-css')) { const st = document.createElement('style'); st.id = 'v3mep-css'; st.textContent = css; document.head.appendChild(st); }
    const bar = document.querySelector('#v3 .v3bar');
    if (!bar || document.getElementById('v3mep')) return;
    const b = document.createElement('button');
    b.id = 'v3mep'; b.className = 'vb';
    b.title = 'Inžinerinės sistemos 3D: vanduo, kanalizacija, vėdinimas, šildymas, kabeliai ir kolizijos';
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h8a3 3 0 0 1 3 3v11"/><path d="M3 12h5a2 2 0 0 1 2 2v7"/><path d="M14 4h7M17.5 4v6"/></svg><span>Inžinerija</span>';
    b.addEventListener('click', () => { const v = N.App && N.App.v3; if (v) v.mepSet({ on: !(v.mep && v.mep.on) }); });
    const fit = document.getElementById('v3fit');
    bar.insertBefore(b, fit || null);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();

/* ================= V2-E8 aplinkos objektai 3D (core/site.js, agentas S4) =================
 * Atskiras failas (savas IIFE): po kiekvieno N.View3D.rebuild prideda laisvų aplinkos objektų (p.site.objects be ref) generatorius pagal rūšį.
 * Susieti v1 objektai (sklypo tvora, lauko zonos, lauko daiktai) jau piešiami c-roof.js / b-build.js / d-furn.js – čia nedubliuojami.
 * Augalai, šviestuvai ir baldai – tas pats d-furn.js modelis (N.item3D), todėl atrodo kaip katalogo daiktai.
 * Plokšti objektai (veja, gėlynas, danga, terasa, baseinas) – išspaustas poligonas virš reljefo; linijos (tvora, gyvatvorė, sienutė) – dėžės. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype, _rebuild = P.rebuild;
  const M = (cm) => cm / 100;
  const MATS = new Map();
  const mat = (col, o) => {
    const k = col + JSON.stringify(o || {});
    if (!MATS.has(k)) { const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(col), roughness: 0.85, metalness: 0 }, o || {})); m.userData.cached = true; MATS.set(k, m); }
    return MATS.get(k);
  };
  const ground = (p, x, y) => { try { const g = N.Terrain && N.Terrain.ground ? N.Terrain.ground(p, x, y) : -45; return isFinite(g) ? g : -45; } catch (e) { return -45; } };
  const COL = { lawn: '#6f9a4a', bed: '#5b4632', paving: '#b9b4aa', deck: '#a07850', pool: '#4aa3d0', wall: '#9a9a96', hedge: '#4f7a3a' };
  const matCol = (id, fb) => ((N.MAT || {})[id] || {}).color || fb;
  const tag = (o, ud) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (ud.disposable) m.userData.disposable = true; } }); Object.assign(o.userData, { stage: 'landscape', level: 0, part: 'siteobj' }, ud.pick ? { pick: ud.pick } : {}); return o; };

  /** Gyvatvorės matmenys (cm): su rūšimi – pagal lapą „Augalų augimas“ ir metus (plotis 40–150), kitaip cfg.h ir 70 cm. */
  function hedgeDims(p, o) {
    const S = N.Core.site, c = o.cfg || {};
    if (c.species && S.sheetOf(c.species)) { try { const d = S.plantDims(p, o); if (d && d.h > 0) return { h: Math.max(30, Math.round(d.h)), w: Math.max(40, Math.min(150, Math.round(d.w || 70))) }; } catch (e) { /* be augimo – numatyta */ } }
    return { h: c.h || 160, w: 70 };
  }
  /** Poligonas (plano cm) → išspaustas tinklas: viršus h0 + t (m), apačia h0. */
  function slab(pts, y0, t, m) {
    const sh = new T.Shape(pts.map((q) => new T.Vector2(M(q[0]), M(q[1]))));
    const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(0.005, t), bevelEnabled: false });
    geo.rotateX(Math.PI / 2); // (x, y, z) → (x, −z, y): plano y → three z, išspaudimas žemyn
    const me = new T.Mesh(geo, m);
    me.position.y = y0 + t;
    me.userData.disposable = true;
    return me;
  }
  /** Dėžė tarp dviejų plano taškų: storis th (cm), aukštis nuo y0 iki y1 (m). */
  function bar(a, b, th, y0, y1, m) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const geo = new T.BoxGeometry(M(L), Math.max(0.01, y1 - y0), M(th));
    const me = new T.Mesh(geo, m);
    me.position.set(M((a[0] + b[0]) / 2), (y0 + y1) / 2, M((a[1] + b[1]) / 2));
    me.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    me.userData.disposable = true;
    return me;
  }
  /** Juosta (siena / gyvatvorė / tvoros skydas), sekanti žemę: pjūvis kas ≤ step cm, viršus = žemė + h, apačia = žemė + yb (m).
      list: [{ a, b, th (cm), yb, h }] → vienas tinklas (be apačios; galai uždengti). */
  function strips(p, list, m, step) {
    const pos = [], st = step || 60;
    const quad = (A, B, C, D) => { pos.push(...A, ...B, ...C, ...A, ...C, ...D); };
    list.forEach((s) => {
      const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy);
      if (L < 1) return;
      const ux = dx / L, uy = dy / L, nx = -uy * s.th / 2, ny = ux * s.th / 2, n = Math.max(1, Math.ceil(L / st));
      const sec = [];
      for (let k = 0; k <= n; k++) {
        const cx = s.a[0] + ux * L * k / n, cy = s.a[1] + uy * L * k / n, g = M(ground(p, cx, cy)), y0 = g + s.yb, y1 = g + s.h;
        sec.push({ l: [M(cx + nx), M(cy + ny)], r: [M(cx - nx), M(cy - ny)], y0, y1 });
      }
      for (let k = 0; k < n; k++) {
        const A = sec[k], B = sec[k + 1], v = (q, w, y) => [q[w][0], y, q[w][1]];
        quad(v(A, 'l', A.y0), v(B, 'l', B.y0), v(B, 'l', B.y1), v(A, 'l', A.y1)); // kairė
        quad(v(B, 'r', B.y0), v(A, 'r', A.y0), v(A, 'r', A.y1), v(B, 'r', B.y1)); // dešinė
        quad(v(A, 'l', A.y1), v(B, 'l', B.y1), v(B, 'r', B.y1), v(A, 'r', A.y1)); // viršus
      }
      const E0 = sec[0], E1 = sec[n], v = (q, w, y) => [q[w][0], y, q[w][1]];
      quad(v(E0, 'r', E0.y0), v(E0, 'l', E0.y0), v(E0, 'l', E0.y1), v(E0, 'r', E0.y1));
      quad(v(E1, 'l', E1.y0), v(E1, 'r', E1.y0), v(E1, 'r', E1.y1), v(E1, 'l', E1.y1));
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const me = new T.Mesh(geo, m); me.userData.disposable = true; me.userData.followsGround = true;
    return me;
  }
  const centroid = (pts) => [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length];
  const segs = (pts, closed) => { const r = []; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) r.push([pts[i], pts[(i + 1) % pts.length]]); return r; };

  /** Generatoriai pagal rūšį: (p, o, D) → THREE.Object3D. D – išvesti kiekiai (core/site.js derive). */
  const GEN = {
    light: (p, o) => item(p, o, o.cfg.cat || 'lamp-out'),
    furniture: (p, o) => item(p, o, o.cfg.cat || 'bench'),
    lawn: (p, o) => flat(p, o, 0.02, mat(COL.lawn)),
    bed: (p, o) => {
      const g = new T.Group(), c = centroid(o.geom.pts), y = M(ground(p, c[0], c[1]));
      g.add(slab(o.geom.pts, y, 0.08, mat(COL.bed)));
      segs(o.geom.pts, true).forEach(([a, b]) => g.add(bar(a, b, 6, y, y + 0.1, mat('#8d8a84'))));
      return g;
    },
    paving: (p, o) => flat(p, o, 0.04, mat(matCol(o.cfg.mat, COL.paving))),
    deck: (p, o) => flat(p, o, M(o.cfg.h || 30), mat(matCol(o.cfg.mat, COL.deck))),
    pool: (p, o) => {
      const g = new T.Group(), c = centroid(o.geom.pts), y = M(ground(p, c[0], c[1]));
      g.add(slab(o.geom.pts, y - 0.12, 0.02, mat(COL.pool, { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 })));
      segs(o.geom.pts, true).forEach(([a, b]) => g.add(bar(a, b, 30, y - 0.02, y + 0.04, mat('#d9d6cf'))));
      return g;
    },
    /** Takas: juosta virš reljefo (sekama žemė kas ≤ 60 cm), po ja – tamsesnis kraštelis; spalva – dangos (N.MAT). */
    path: (p, o) => {
      const g = new T.Group(), P = o.geom.pts, w = o.cfg.w || 100, col = matCol(o.cfg.mat, '#cfc9bd');
      const S = []; // atrama: taškai kas ≤ 60 cm
      for (let i = 0; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.ceil(L / 60)); for (let k = 0; k < n; k++) S.push([P[i][0] + ((P[i + 1][0] - P[i][0]) * k) / n, P[i][1] + ((P[i + 1][1] - P[i][1]) * k) / n]); }
      S.push(P[P.length - 1]);
      const ribbon = (half, y, m) => {
        const pos = [], idx = [];
        S.forEach((q, i) => {
          const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
          let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
          [[q[0] - dy * half, q[1] + dx * half], [q[0] + dy * half, q[1] - dx * half]].forEach((v) => pos.push(M(v[0]), M(ground(p, v[0], v[1])) + y, M(v[1])));
          if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
        });
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
        geo.setIndex(idx);
        const me = new T.Mesh(geo, m); me.receiveShadow = true; me.userData.disposable = true;
        return me;
      };
      const edge = ribbon(w / 2 + 4, 0.012, mat('#7b766b', { side: T.DoubleSide })), top = ribbon(w / 2, 0.026, mat(col, { side: T.DoubleSide }));
      g.add(edge, top);
      return g;
    },
    /** Lietaus nuvedimas (požeminis vamzdis): ant žemės – plona mėlyna žymė; po žeme vamzdis nerodomas. */
    raindrain: (p, o) => { const g = new T.Group(); g.add(strips(p, segs(o.geom.pts, false).map(([a, b]) => ({ a, b, th: 10, yb: 0.005, h: 0.02 })), mat('#2f7fc1', { side: T.DoubleSide }), 40)); return g; },
    /** Įkasta nuovaža: žemė koridoriuje jau yra nuovažos paviršius (N.Terrain.ground) – danga klojama kaip takas, bet 300 cm pločio. */
    ramp: (p, o) => GEN.path(p, Object.assign({}, o, { cfg: Object.assign({ w: 300 }, o.cfg) })),
    /** Tvenkinys: akmeninis kraštas (kraštinėmis juostomis) + permatomas vandens paviršius. */
    pond: (p, o) => {
      const g = new T.Group(), P = o.geom.pts, c = centroid(P);
      let lo = Infinity; P.forEach((q) => { lo = Math.min(lo, ground(p, q[0], q[1])); });
      const y = M(lo);
      g.add(slab(P, y + 0.015, 0.02, mat('#2c4a52', { roughness: 0.9 })));
      g.add(slab(P.map((q) => [c[0] + (q[0] - c[0]) * 0.97, c[1] + (q[1] - c[1]) * 0.97]), y + 0.05, 0.015, mat('#3f8db5', { roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.88 })));
      segs(P, true).forEach(([a, b]) => g.add(bar(a, b, 26, y - 0.02, y + 0.11, mat('#9a948a', { roughness: 0.95 }))));
      return g;
    },
    /** Girlianda: laisvai nusvirusi styga (parabolė tarp taškų, įlinkis ~ 3 % ilgio) su švytinčiomis lemputėmis kas ~40 cm. */
    garland: (p, o) => {
      const g = new T.Group(), P = o.geom.pts, hh = M(o.cfg.h || 250), bulb = new T.MeshStandardMaterial({ color: '#fff2c4', emissive: '#ffcf6b', emissiveIntensity: 1.4, roughness: 0.4 });
      const bg = new T.SphereGeometry(0.035, 8, 6), pos = [], bulbs = [];
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 20)), sag = Math.min(0.9, M(L) * 0.03);
        const ya = M(ground(p, a[0], a[1])) + hh, yb = M(ground(p, b[0], b[1])) + hh;
        for (let k = 0; k <= n; k++) {
          const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = ya + (yb - ya) * t - sag * 4 * t * (1 - t);
          pos.push(M(x), y, M(z));
          if (k < n && k % 2 === 0) bulbs.push([M(x), y - 0.03, M(z)]);
        }
        pos.push(NaN, NaN, NaN); // skirtukas tarp atkarpų
      }
      const segs2 = []; for (let i = 0; i + 5 < pos.length; i += 3) { if (isNaN(pos[i]) || isNaN(pos[i + 3])) continue; segs2.push(pos[i], pos[i + 1], pos[i + 2], pos[i + 3], pos[i + 4], pos[i + 5]); }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(segs2, 3));
      const line = new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#222222' })); line.userData.disposable = true; g.add(line);
      if (bulbs.length) { const im = new T.InstancedMesh(bg, bulb, bulbs.length), m4 = new T.Matrix4(); bulbs.forEach((b, i) => { m4.makeTranslation(b[0], b[1], b[2]); im.setMatrixAt(i, m4); }); im.userData.disposable = true; im.castShadow = false; g.add(im); g.userData.bulbs = bulbs.length; }
      return g;
    },
    wall: (p, o) => {
      const g = new T.Group(), h = M(o.cfg.h || 60);
      g.add(strips(p, segs(o.geom.pts, !!o.geom.closed).map(([a, b]) => ({ a, b, th: 20, yb: -0.1, h })), mat(COL.wall, { side: T.DoubleSide })));
      return g;
    },
    /** Gyvatvorė: aukštis ir plotis pagal rūšį ir laiko slankiklio metus (setTime perstato), sezono spalva. */
    hedge: (p, o) => {
      const g = new T.Group(), d = hedgeDims(p, o), m = new T.MeshStandardMaterial({ color: COL.hedge, roughness: 1, side: T.DoubleSide });
      g.add(strips(p, segs(o.geom.pts, false).map(([a, b]) => ({ a, b, th: d.w, yb: -0.05, h: M(d.h) })), m, 50));
      Object.assign(g.userData, { hedgeRef: o, hedgeKey: Math.round(d.h) + '|' + Math.round(d.w), hedgeMat: m });
      return g;
    },
    fence: (p, o, D) => {
      const g = new T.Group(), F = (N.FENCES || {})[o.cfg.family] || {}, h = M(o.cfg.h || 150), pr = o.cfg.product && N.Core.site.fenceProd ? N.Core.site.fenceProd.row(o.cfg.product) : null, pc = pr && (pr.colors || []).find((c) => c.hex), fcol = (pc && pc.hex) || F.color || '#3b3f45', pm = mat(fcol, { metalness: 0.3, roughness: 0.5 });
      if (F.style === 'hedge') return GEN.hedge(p, Object.assign({}, o, { geom: { pts: o.geom.pts }, cfg: { h: o.cfg.h } }));
      const q = (D && D.q) || {}, pts = o.geom.pts, closed = !!o.geom.closed;
      (q.postsAt || []).forEach((v) => { const y = M(ground(p, v[0], v[1])); g.add(bar([v[0] - 4, v[1]], [v[0] + 4, v[1]], 8, y - 0.05, y + h + 0.05, pm)); });
      // segmentai tarp gretimų stulpų; tarpas, kurio vidurys patenka į ruožą be tvoros (vartai), – be segmento
      const S = q.postsS || [], Ltot = (q.len || 0) * 100, inRun = (m) => (q.runs || []).some(([s0, s1]) => (m >= s0 && m <= s1) || (m - Ltot >= s0 && m - Ltot <= s1));
      const panel = mat(fcol, { transparent: true, opacity: 0.55, metalness: 0.3, roughness: 0.5, side: T.DoubleSide });
      const pl = [];
      for (let i = 0; i < S.length - (closed ? 0 : 1); i++) {
        const s0 = S[i], s1 = i + 1 < S.length ? S[i + 1] : S[0] + Ltot, m = (s0 + s1) / 2;
        if (!inRun(m)) continue;
        const a = N.Core.site.pointAt(pts, closed, s0), b = N.Core.site.pointAt(pts, closed, s1 % Ltot);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) continue;
        pl.push({ a, b, th: 3, yb: 0.05, h });
      }
      if (pl.length) g.add(strips(p, pl, panel, 60));
      return g;
    },
  };
  function flat(p, o, t, m) { const c = centroid(o.geom.pts); return slab(o.geom.pts, M(ground(p, c[0], c[1])), t, m); }
  function item(p, o, cat) {
    const v = o.geom.pts[0];
    const g = N.item3D ? N.item3D({ id: o.id, cat, x: v[0], y: v[1], rot: o.cfg.rot || 0, w: o.cfg.w, d: o.cfg.d, h: o.cfg.h, color: o.cfg.color }) : null;
    if (!g) return null;
    g.position.set(M(v[0]), M(ground(p, v[0], v[1])), M(v[1]));
    g.rotation.y = -((o.cfg.rot || 0) * Math.PI) / 180;
    return g;
  }

  /* ---- Augalai: InstancedMesh pagal rūšį ir spalvą; laiko slankiklis keičia tik matricas (Modulis B: 200 augalų ≤ 100 ms) ---- */
  const LEAF = (m) => { const c = m.color; return c && c.g > c.r * 1.05 && c.g > c.b * 1.05; };
  const SEASON = { spring: 0x9ccc65, summer: null, autumn: 0xd08a2e, winter: null };
  /** Laisvų augalų grupės: viena InstancedMesh kiekvienai šablono daliai; plants[i] – { o, x, y, rot, H, W } (brandus dydis). */
  function buildPlants(view, D) {
    const p = view.p, groups = new Map(), out = [];
    D.objs.filter((o) => !o.linked && o.kind === 'plant').forEach((o) => {
      const cat = o.cfg.cat || 'tree', col = o.cfg.color || '';
      const k = cat + '|' + col;
      if (!groups.has(k)) groups.set(k, { cat, col, list: [] });
      groups.get(k).list.push(o);
    });
    groups.forEach((g) => {
      const c = (N.ITEMS || {})[g.cat] || {};
      const tw = c.w || 200, th = c.h || 300;
      const tpl = N.item3D ? N.item3D({ id: 'tpl-' + g.cat, cat: g.cat, w: tw, d: tw, h: th, color: g.col || undefined }) : null;
      if (!tpl) return;
      tpl.updateMatrixWorld(true);
      const parts = [];
      tpl.traverse((m) => { if (m.isMesh) parts.push(m); });
      const n = g.list.length;
      const meshes = parts.map((m) => {
        const mat = m.material.clone(); mat.userData.cached = true; mat.userData.leaf = LEAF(m.material); mat.userData.baseColor = m.material.color ? m.material.color.getHex() : null;
        const im = new T.InstancedMesh(m.geometry, mat, n);
        im.castShadow = true; im.receiveShadow = true;
        im.userData.local = m.matrixWorld.clone();
        Object.assign(im.userData, { stage: 'landscape', level: 0, part: 'siteobj', sitePlants: true });
        view.root.add(im);
        return im;
      });
      const plants = g.list.map((o) => ({ o, x: o.geom.pts[0][0], y: o.geom.pts[0][1], rot: o.cfg.rot || 0, deciduous: !!(N.Core.site.plantSpec(o).species || {}).deciduous, gz: M(ground(p, o.geom.pts[0][0], o.geom.pts[0][1])) }));
      out.push({ tw, th, meshes, plants });
    });
    view._sitePlants = out;
    return out.reduce((t, g) => t + g.plants.length, 0);
  }
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3(), _y = new T.Vector3(0, 1, 0);
  /** Laiko slankiklis: augalų dydžiai pagal p.site.time.year (laisvi – InstancedMesh matricos, susieti v1 daiktai – mastelis) ir sezonas. */
  function setTime(view) {
    const p = view.p;
    if (!p || !N.Core || !N.Core.site) return 0;
    const S = N.Core.site, t0 = performance.now(), season = S.seasonOf(p);
    let n = 0;
    (view._sitePlants || []).forEach((g) => {
      const winterHide = season === 'winter';
      g.plants.forEach((pl, i) => {
        const d = S.plantDims(p, pl.o);
        _s.set(d.w / g.tw, d.h / g.th, d.w / g.tw);
        _p.set(M(pl.x), pl.gz, M(pl.y));
        _q.setFromAxisAngle(_y, -(pl.rot * Math.PI) / 180);
        _m.compose(_p, _q, _s);
        g.meshes.forEach((im) => { const mm = _m.clone().multiply(im.userData.local); if (winterHide && pl.deciduous && im.material.userData.leaf) mm.scale(_s.set(0, 0, 0)); im.setMatrixAt(i, mm); });
        n++;
      });
      g.meshes.forEach((im) => {
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere();
        const mt = im.material;
        if (mt.userData.leaf && mt.color) { const sc = SEASON[season]; mt.color.setHex(sc != null ? sc : mt.userData.baseColor); }
      });
    });
    // susieti v1 augalai (d-furn.js): grupė arba InstancedMesh matrica mastelyje (nubraižytas dydis = brandus)
    const ctx = view.ctx || {};
    if (ctx.pick) {
      const idx = view._instIdx || (view._instIdx = (() => { const m = new Map(); view.root.children.forEach((o) => { if (o.isInstancedMesh && o.userData.instIds) o.userData.instIds.forEach((id, k) => { if (!m.has(id)) m.set(id, []); m.get(id).push([o, k]); }); }); return m; })());
      S.objects(p).filter((o) => o.linked && o.kind === 'plant' && o.item).forEach((o) => {
        const sc = S.plantDims(p, o).scale, grp = ctx.pick.get(o.item.id);
        const ims = idx.get(o.item.id);
        if (ims && ims.length) ims.forEach(([im, k]) => {
          if (!im.userData.orig) im.userData.orig = [];
          if (!im.userData.orig[k]) { const b = new T.Matrix4(); im.getMatrixAt(k, b); im.userData.orig[k] = b; }
          im.setMatrixAt(k, im.userData.orig[k].clone().multiply(_m.makeScale(sc, sc, sc)));
          im.instanceMatrix.needsUpdate = true;
        });
        else if (grp) grp.scale.setScalar(sc);
        n++;
      });
    }
    // sezonas ir v1 augalams (d-furn.js modeliai): lapų medžiagos – sezono spalva, žiemą lapuočių lapai paslepiami (tik augalų dalys)
    if (ctx.pick) {
      const idx = view._instIdx;
      const plantObjs = S.objects(p).filter((o) => o.linked && o.kind === 'plant' && o.item);
      const decid = new Set(), ever = new Set();
      const partsOf = (id) => { const out = []; const ims = idx && idx.get(id); if (ims && ims.length) ims.forEach(([im]) => out.push(im)); const grp = ctx.pick.get(id); if (grp && !(ims && ims.length)) grp.traverse((m) => { if (m.isMesh) out.push(m); }); return out; };
      const byItem = plantObjs.map((o) => { const dec = !!(S.plantSpec(o).species || {}).deciduous; const parts = partsOf(o.item.id).filter((m) => m.material && !Array.isArray(m.material) && (m.material.userData.leaf != null ? m.material.userData.leaf : LEAF(m.material))); parts.forEach((m) => (dec ? decid : ever).add(m.material)); return { dec, parts }; });
      byItem.forEach(({ dec, parts }) => parts.forEach((m) => {
        const mt = m.material;
        if (mt.userData.leaf == null) mt.userData.leaf = true;
        if (mt.userData.baseColor == null && mt.color) mt.userData.baseColor = mt.color.getHex();
        const sc = SEASON[season];
        if (mt.color && decid.has(mt) && !ever.has(mt)) mt.color.setHex(sc != null ? sc : mt.userData.baseColor); // bendra su spygliuočiais medžiaga – nespalvinama
        if (m.userData.seasonHidden == null) m.userData.seasonHidden = false;
        const hide = season === 'winter' && dec;
        if (hide !== m.userData.seasonHidden) { m.visible = !hide; m.userData.seasonHidden = hide; }
      }));
      view._seasonLinked = byItem.reduce((t, x) => t + x.parts.length, 0);
    }
    // gyvatvorės (perstatomos tik pasikeitus matmenims) ir sezono spalvos; žolė, kuokštai
    SEASON_NOW = season;
    view.root.traverse((g) => {
      const o = g.userData && g.userData.hedgeRef; if (!o) return;
      const d = hedgeDims(p, o), key = Math.round(d.h) + '|' + Math.round(d.w);
      if (key !== g.userData.hedgeKey) {
        g.children.slice().forEach((c) => { g.remove(c); if (c.geometry) c.geometry.dispose(); });
        g.add(strips(p, segs(o.geom.pts, false).map(([a, b]) => ({ a, b, th: d.w, yb: -0.05, h: M(d.h) })), g.userData.hedgeMat, 50));
        g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        g.userData.hedgeKey = key; n++;
      }
      const dec = !!((S.plantSpec(o).species || {}).deciduous), sc = dec ? { spring: 0x9ccc65, autumn: 0xd08a2e, winter: 0x7d6f55 }[season] : null;
      g.userData.hedgeMat.color.setHex(sc != null ? sc : parseInt(COL.hedge.slice(1), 16));
    });
    view.root.children.forEach((o) => { if (o.userData && o.userData.part === 'tufts') { o.material.color.setHex(TUFT_TINT[season] != null ? TUFT_TINT[season] : 0xffffff); o.visible = season !== 'winter'; } });
    view.seasonNow = season;
    view.dirty = true;
    view.siteTimeMs = performance.now() - t0;
    return n;
  }

  /** Laisvi aplinkos objektai į sceną. Grąžina sukurtų objektų skaičių (testams). */
  function buildSiteObjects(view) {
    const p = view.p;
    view._instIdx = null; view._sitePlants = [];
    if (!p || !N.Core || !N.Core.site) return 0;
    const D = N.Core.site.derive(p);
    let n = buildPlants(view, D);
    D.objs.filter((o) => !o.linked && o.kind !== 'plant').forEach((o) => {
      const fn = GEN[o.kind];
      if (!fn) return;
      try {
        const obj = fn(p, o, o);
        if (!obj) return;
        tag(obj, { pick: null });
        obj.userData.siteId = o.id;
        view.root.add(obj);
        n++;
      } catch (e) { console.error('3D aplinkos objektas', o.id, e); }
    });
    view.siteObjCount = n;
    return n;
  }
  /** Oro tarpas po namu (N.Terrain.airGap): permatomi gintaro spalvos stulpeliai nuo žemės iki grindų konstrukcijos apačios (p.site.gapView === false – išjungta). */
  function buildAirGap(view) {
    const p = view.p, s = (p && p.site) || {};
    if (!p || !N.Terrain || !N.Terrain.airGap || s.gapView === false) return 0;
    const g = N.Terrain.airGap(p);
    if (!g || g.max < 15 || !g.cells.length) return 0;
    const geo = new T.BoxGeometry(1, 1, 1), m = new T.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.38, depthWrite: false });
    const im = new T.InstancedMesh(geo, m, g.cells.length), mx = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3();
    g.cells.forEach((c, i) => {
      const h = M(c.gap);
      ps.set(M(c.x), M(g.bottom) - h / 2, M(c.y)); sc.set(M(40) * 0.98, h, M(40) * 0.98);
      mx.compose(ps, q, sc); im.setMatrixAt(i, mx);
    });
    im.instanceMatrix.needsUpdate = true;
    im.userData.disposable = true; im.userData.airGap = true; im.castShadow = false; im.receiveShadow = false; im.renderOrder = 5;
    view.root.add(im);
    view.airGapCells = g.cells.length;
    return g.cells.length;
  }

  /* ================= Tikroviškas reljefas (7 užduotis): žolės spalvų lopai, šlaitų gruntas, žolės kuokštai, sienučių antdėklai, įėjimo laiptai =================
   * Ramus stilius: be vėjo animacijos, be pilnų žolės plotų – tik švelnūs pokyčiai ir smulki detalė. Viskas – po P.rebuild; X failo (c-roof.js) reljefo tinklas nekeičiamas.
   * Išjungimas: p.site.detail3d === false. Kuokštų skaičius ≤ TUFT_MAX. */
  const G = N.G;
  const TUFT_MAX = 5000, TUFT_DENS = 0.9; // kuokštų / m²
  const rng = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash2 = (ix, iy) => { let h = (ix * 374761393 + iy * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  const fbm = (x, y) => 0.6 * vnoise(x, y) + 0.3 * vnoise(x * 2.3 + 11, y * 2.3 + 5) + 0.1 * vnoise(x * 5.1 + 3, y * 5.1 + 9);
  const EARTH = new T.Color('#9a7d5c');
  const vcMats = new Map();
  const SYNC = ['map', 'normalMap', 'roughnessMap', 'aoMap', 'bumpMap', 'envMapIntensity', 'roughness', 'metalness', 'normalScale', 'bumpScale'];
  /** Sezono atspalvis žolei ir gruntui (p.site.time.season): [spalva, maišymo dalis]. */
  const GRASS_TINT = { spring: [0x8fd05a, 0.18], summer: null, autumn: [0xb89a4a, 0.5], winter: [0xe3e8ec, 0.6] };
  const TUFT_TINT = { spring: 0xe8ffd0, summer: 0xffffff, autumn: 0xe6b860, winter: 0xf0f3f5 };
  let SEASON_NOW = 'summer';
  const _tc = new T.Color(), _tt = new T.Color();
  const vcSync = (m, src) => { let ch = false; for (const k of SYNC) if (m[k] !== src[k]) { m[k] = src[k]; ch = true; } _tc.copy(src.color); const tn = GRASS_TINT[SEASON_NOW]; if (tn) _tc.lerp(_tt.setHex(tn[0]), tn[1]); if (!m.color.equals(_tc)) { m.color.copy(_tc); ch = true; } if (ch) m.needsUpdate = true; };
  const vcMat = (src) => { // žolės medžiaga su viršūnių spalvomis (viena kopija kiekvienai pagrindinei; tekstūros sinchronizuojamos – jos įkeliamos vėliau)
    if (src.vertexColors) return src;
    if (!vcMats.has(src.uuid)) {
      const m = src.clone(); m.vertexColors = true; m.userData.cached = true; m.userData.vcSrc = src;
      m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey;
      vcMats.set(src.uuid, m);
    }
    const m = vcMats.get(src.uuid); vcSync(m, src);
    return m;
  };
  /** Viršūnių spalvos: lėtai kintantys žolės lopai (±10 %), stati dalis (> 22°) pereina į gruntą. Visi reljefo tinklai dalijasi tomis pačiomis viršūnėmis. */
  function terrainColors(view) {
    const ctx = view.ctx, meshes = [ctx && ctx.terrain, ctx && ctx.terrainPlot, ctx && ctx.terrainCut].filter(Boolean);
    if (!meshes.length) return 0;
    const g0 = meshes[0].geometry, pos = g0.getAttribute('position'), nor = g0.getAttribute('normal');
    if (!pos || !nor) return 0;
    const n = pos.count, col = new Float32Array(n * 3), c = new T.Color(), hv = !!(view.p.site && view.p.site.heightViz);
    let steep = 0, ymin = Infinity, ymax = -Infinity;
    if (hv) for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
    const hr = Math.max(0.3, ymax - ymin), hc = new T.Color();
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), z = pos.getZ(i), ny = Math.max(-1, Math.min(1, nor.getY(i)));
      const ang = Math.acos(ny) * 180 / Math.PI, fv = fbm(x * 0.35, z * 0.35), v = 0.84 + 0.3 * fv;
      const e = Math.max(0, Math.min(1, (ang - 22) / 18)); // 0 – žolė, 1 – gruntas
      if (e > 0.5) steep++;
      c.setRGB(v * (1 + 0.08 * (fv - 0.5)), v, v * (1 - 0.14 * (fv - 0.5))).lerp(EARTH, e * 0.65);
      if (hv) { hypso((pos.getY(i) - ymin) / hr, hc); c.lerp(hc, 0.85); } // aukščio spalvos (įjungiamos p.site.heightViz)
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const A = new T.BufferAttribute(col, 3);
    meshes.forEach((m) => { const src = m.material; m.geometry.setAttribute('color', A); m.material = vcMat(src); const vm = m.material; if (vm.userData.vcSrc) m.onBeforeRender = () => vcSync(vm, vm.userData.vcSrc); });
    // lengvo šlaito matomumas: apšvietimo normalės pagrąžinamos (geometrija nekeičiama) – šešėliavimas ryškesnis, kai nuolydis nedidelis
    meshes.forEach((m) => { const nn = m.geometry.getAttribute('normal'); if (!nn || m.geometry.userData.nExag) return; for (let i = 0; i < nn.count; i++) { const x = nn.getX(i) * 2.6, z = nn.getZ(i) * 2.6, y = nn.getY(i), l = Math.hypot(x, y, z) || 1; nn.setXYZ(i, x / l, y / l, z / l); } nn.needsUpdate = true; m.geometry.userData.nExag = true; });
    view.terrainSteep = steep;
    return n;
  }
  /** Hipsometrinė skalė: 0 (žemiausia) – mėlsva, žalia, geltona, oranžinė, ruda (aukščiausia). */
  const HYP = ['#3f7fbf', '#5aa860', '#c4cc5a', '#e0a23c', '#a0602f'].map((h) => new T.Color(h));
  function hypso(t, out) { const k = Math.max(0, Math.min(0.9999, t)) * (HYP.length - 1), i = Math.floor(k); return out.copy(HYP[i]).lerp(HYP[i + 1], k - i); }
  /** Horizontalės 3D: linijos ant žemės kas N.Terrain.contours žingsnį (spalva pagal aukštį) + aukščio užrašai (≤ 14). */
  function buildContours3D(view) {
    const p = view.p;
    if (!(p.site && p.site.heightViz)) return 0;
    const C = N.Terrain.contours(p);
    if (!C || !C.segs || !C.segs.length) return 0;
    const pos = [], col = [], cc = new T.Color(), zr = Math.max(1, C.zmax - C.zmin);
    C.segs.forEach(([a, b, lv]) => { hypso((lv - C.zmin) / zr, cc); cc.multiplyScalar(0.55); [a, b].forEach((q) => { pos.push(M(q[0]), M(ground(p, q[0], q[1])) + 0.045, M(q[1])); col.push(cc.r, cc.g, cc.b); }); });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const ln = new T.LineSegments(geo, new T.LineBasicMaterial({ vertexColors: true }));
    Object.assign(ln.userData, { disposable: true, stage: 'ground', part: 'contours' });
    view.root.add(ln);
    const lv = []; C.segs.forEach((sg) => { if (!lv.includes(sg[2])) lv.push(sg[2]); });
    const stepL = Math.max(1, Math.ceil(lv.length / 14)); let labels = 0;
    lv.sort((x, y) => x - y).forEach((l, i) => {
      if (i % stepL) return;
      const sgs = C.segs.filter((sg) => sg[2] === l); if (!sgs.length) return;
      const hr0 = N.Terrain.houseRect(p), hcx = hr0 ? (hr0.x0 + hr0.x1) / 2 : 0, hcy = hr0 ? (hr0.y0 + hr0.y1) / 2 : 0;
      const sg = sgs.slice().sort((a, b) => Math.hypot((b[0][0] + b[1][0]) / 2 - hcx, (b[0][1] + b[1][1]) / 2 - hcy) - Math.hypot((a[0][0] + a[1][0]) / 2 - hcx, (a[0][1] + a[1][1]) / 2 - hcy))[Math.min(sgs.length - 1, Math.floor(sgs.length * 0.15))], q = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[1][1]) / 2]; // užrašai toliau nuo namo
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48;
      const cx = cv.getContext('2d'); cx.fillStyle = 'rgba(255,255,255,0.85)'; cx.fillRect(0, 0, 128, 48); cx.fillStyle = '#222'; cx.font = 'bold 30px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(N.Terrain.fmtZ(l), 64, 26);
      const tx = new T.CanvasTexture(cv), sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: true, transparent: true }));
      sp.scale.set(1.3, 0.49, 1); sp.position.set(M(q[0]), M(ground(p, q[0], q[1])) + 0.3, M(q[1])); sp.renderOrder = 5; sp.userData.label = true; if (view.ctx && view.ctx.ownMats) view.ctx.ownMats.push({ dispose() { tx.dispose(); sp.material.dispose(); } });
      Object.assign(sp.userData, { stage: 'ground', part: 'contours' });
      view.root.add(sp); labels++;
    });
    view.contourLabels = labels; view.contourSegs = C.segs.length;
    return C.segs.length;
  }
  const edgeNear = (pts, x, y, d) => { for (let i = 0; i < pts.length; i++) { const pr = G.proj(pts[i], pts[(i + 1) % pts.length], [x, y]); if (pr.d < d) return true; } return false; };
  /** Taškas ne žolei: namas (+60 cm), kietos dangos / baseinas / gėlynas / sienutė, lauko zonos, išskyrus veją. */
  function noGrassTest(p, D) {
    const polys = [];
    p.levels.forEach((l) => { if (l.idx <= 0) N.levelPolys(p, l.idx).forEach((q) => polys.push({ pts: q, pad: 60 })); });
    p.rooms.forEach((r) => { if (N.isOutdoor && N.isOutdoor(r) && r.type !== 'lawn' && r.pts && r.pts.length >= 3) polys.push({ pts: r.pts, pad: 15 }); });
    ((D && D.objs) || []).forEach((o) => { if (['paving', 'deck', 'pool', 'pond', 'bed', 'wall'].includes(o.kind) && o.geom && o.geom.pts && o.geom.pts.length >= 3) polys.push({ pts: o.geom.pts, pad: 10 }); else if ((o.kind === 'path' || o.kind === 'ramp') && o.geom && o.geom.pts && o.geom.pts.length >= 2) polys.push({ pts: N.Core.site.stripPoly(o.geom.pts, ((o.cfg && o.cfg.w) || (o.kind === 'ramp' ? 300 : 100)) + 10), pad: 5 }); });
    // P nuovažos (p.ramps, nuovaza.js): įkasta juosta tarp sienučių – žolės kuokštų ten nebūna
    (p.ramps || []).forEach((r) => {
      try {
        const NV = N.Nuovaza, ax = r.pts && r.pts.length >= 2 ? r.pts : NV.path(r), h = (r.width || 300) / 2 + 30;
        polys.push({ pts: NV.offset(ax, h).concat(NV.offset(ax, -h).reverse()), pad: 30 });
      } catch (e) { /* be nuovažos */ }
    });
    const boxes = polys.map((q) => ({ b: G.bbox(q.pts), q }));
    return (x, y) => boxes.some(({ b, q }) => x >= b.x0 - q.pad && x <= b.x1 + q.pad && y >= b.y0 - q.pad && y <= b.y1 + q.pad && (G.inPoly([x, y], q.pts) || edgeNear(q.pts, x, y, q.pad)));
  }
  /** Žolės kuokštas: 5 susiaurėjantys lapeliai, spalva nuo tamsios šaknies iki šviesios viršūnės. */
  function tuftGeo() {
    const pos = [], col = [], dark = new T.Color('#3e5f2a'), light = new T.Color('#9bc06a');
    const blade = (ang, lean, h) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), w = 0.016;
      const P = (u, y, k) => [ca * u + sa * lean * k, y, sa * u - ca * lean * k];
      pos.push(...P(-w, 0, 0), ...P(w, 0, 0), ...P(0, h, 1)); col.push(dark.r, dark.g, dark.b, dark.r, dark.g, dark.b, light.r, light.g, light.b);
    };
    [[0, 0.04, 0.22], [1.05, 0.05, 0.18], [2.1, 0.03, 0.25], [0.5, -0.04, 0.15], [1.6, -0.05, 0.2]].forEach(([a, l, h]) => blade(a, l, h));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  let TUFT_M = null;
  function buildTufts(view, D) {
    const p = view.p, S = N.Terrain.siteOf(p), poly = N.siteIsPoly && N.siteIsPoly(p) ? N.sitePolygon(p) : null;
    const area = (poly ? G.absArea(poly) : S.w * S.d) / 1e4;
    const cnt = Math.min(TUFT_MAX, Math.round(area * TUFT_DENS));
    if (cnt < 5) return 0;
    const bad = noGrassTest(p, D), R = rng(Math.round(S.w * 7 + S.d * 13 + (p.site && p.site.points ? p.site.points.length : 0)));
    const mx = [], q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), e = new T.Euler();
    for (let tries = 0; tries < cnt * 3 && mx.length < cnt; tries++) {
      const x = S.x + R() * S.w, y = S.y + R() * S.d, patch = fbm(x * 0.012, y * 0.012);
      if (R() > 0.25 + patch) continue; // kuokštai telkiasi lopais
      if (poly && !G.inPoly([x, y], poly)) continue;
      if (bad(x, y)) continue;
      const z = ground(p, x, y), dz = Math.abs(ground(p, x + 40, y) - z) + Math.abs(ground(p, x, y + 40) - z);
      if (dz > 55) continue; // per statu – gruntas
      const k = 1 + R() * 1.1;
      e.set((R() - 0.5) * 0.25, R() * 6.283, (R() - 0.5) * 0.25); q.setFromEuler(e);
      ps.set(M(x), M(z) - 0.01, M(y)); sc.set(k, k * (0.8 + R() * 0.7), k);
      mx.push(new T.Matrix4().compose(ps, q, sc));
    }
    if (!mx.length) return 0;
    if (!TUFT_M) { TUFT_M = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1, metalness: 0 }); TUFT_M.userData.cached = true; }
    const im = new T.InstancedMesh(tuftGeo(), TUFT_M, mx.length);
    mx.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false; im.receiveShadow = true;
    Object.assign(im.userData, { disposable: true, stage: 'ground', part: 'tufts' });
    view.root.add(im);
    view.tuftCount = mx.length;
    return mx.length;
  }
  /** Pamato (cokolio) sienelė žemyn iki žemės ten, kur po 1 aukšto siena nėra rūsio, o žemė žemiau cokolio (rūsio namas šlaite su išėjimu į kiemą):
      b-build.js cokolį su rūsiu leidžia tik iki −45 cm, todėl dalinio rūsio namo siena kabėtų ore. Brėžiama tik šlaite, kai yra bent vienas rūsys. */
  function buildSkirt(view) {
    const p = view.p;
    if (!N.Terrain || N.Terrain.isFlat(p)) return 0;
    const bp = []; (p.levels || []).forEach((l) => { if (l.idx < 0) N.levelPolys(p, l.idx).forEach((q) => bp.push(q)); });
    if (!bp.length) return 0;
    let g0; try { g0 = N.levelGeom(p, 0); } catch (e) { return 0; }
    const covered = (q, t) => bp.some((pg) => G.inPoly(q, pg) || edgeNear(pg, q[0], q[1], t + 15));
    const seg = [];
    ((g0 && g0.walls) || []).filter((w) => w.ext && G.dist(w.a, w.b) > 1).forEach((w) => {
      const L = G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], nn = [-u[1], u[0]], t = w.t || 30, k = Math.max(1, Math.ceil(L / 25)), ln = L / k;
      for (let i = 0; i < k; i++) {
        const sm = (i + 0.5) * ln, c = [w.a[0] + u[0] * sm, w.a[1] + u[1] * sm];
        if (covered(c, t)) continue;
        const o = t / 2 + 8, g = Math.min(ground(p, c[0] + nn[0] * o, c[1] + nn[1] * o), ground(p, c[0] - nn[0] * o, c[1] - nn[1] * o));
        if (g > -60) continue;
        seg.push({ c, u, ln: ln + 1, t: t * 0.98, bot: g - 5 });
      }
    });
    if (!seg.length) return 0;
    const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat((p.exterior && p.exterior.plinth) || '#55595f', { roughness: 0.85 }), seg.length);
    const q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    seg.forEach((s, i) => {
      const top = -45, h = (top - s.bot) / 100;
      q.setFromAxisAngle(up, -Math.atan2(s.u[1], s.u[0]));
      ps.set(M(s.c[0]), M((top + s.bot) / 2), M(s.c[1])); sc.set(M(s.ln), h, M(s.t));
      im.setMatrixAt(i, new T.Matrix4().compose(ps, q, sc));
    });
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true;
    Object.assign(im.userData, { disposable: true, stage: 'found', part: 'skirt' });
    view.root.add(im);
    return seg.length;
  }
  /** Atraminių sienučių viršaus antdėklas (28 cm, +5 cm) ir pamato juosta – ta pati geometrija kaip c-roof.js sienutė, tik papildoma detalė. */
  function buildCoping(view) {
    const p = view.p, rw = N.Terrain.retainingWalls(p);
    if (!rw.length) return 0;
    const cm = mat('#b9b5ab', { roughness: 0.9 }), fm = mat('#6f6c66', { roughness: 1 });
    let n = 0;
    for (const w of rw) {
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if (L < 5) continue;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], nn = [-u[1], u[0]], sg = w.n ? (w.n[0] * nn[0] + w.n[1] * nn[1] > 0 ? 1 : -1) : 1;
      const off = sg * 11, top = Math.max(...w.top), bot = Math.min(...w.bot);
      const A = [w.a[0] + nn[0] * off - u[0] * 2, w.a[1] + nn[1] * off - u[1] * 2], B = [w.b[0] + nn[0] * off + u[0] * 2, w.b[1] + nn[1] * off + u[1] * 2];
      const cap = bar(A, B, 28, M(top) + 0.08, M(top) + 0.13, cm), ft = bar(A, B, 34, M(bot) - 0.12, M(bot) + 0.02, fm);
      [cap, ft].forEach((o) => { o.castShadow = true; o.receiveShadow = true; Object.assign(o.userData, { stage: 'landscape', level: 0, part: 'retain' }); view.root.add(o); n++; });
    }
    view.copingCount = n;
    return n;
  }
  /** Įėjimo laiptai (N.Terrain.entranceStairs): aikštelė + pakopos iš betono, kiekviena – dėžė nuo žemės iki pakopos viršaus. */
  function buildStairs(view) {
    const p = view.p, S = N.Terrain.entranceStairs && N.Terrain.entranceStairs(p);
    if (!S) return 0;
    const m = mat('#aaa79f', { roughness: 0.92 }), m2 = mat('#c3c0b7', { roughness: 0.9 });
    const g = new T.Group(), n = S.n, ang = -Math.atan2(n[1], n[0]);
    const box = (d0, d1, topZ, mm) => { // d0..d1 – atstumas nuo sienos išorės į lauką (cm); topZ cm
      const cx = S.x + n[0] * (S.t + (d0 + d1) / 2), cy = S.y + n[1] * (S.t + (d0 + d1) / 2), gz = Math.min(ground(p, cx, cy), topZ - 5);
      const me = new T.Mesh(new T.BoxGeometry(M(d1 - d0), M(topZ - gz) + 0.05, M(S.w)), mm);
      me.position.set(M(cx), M((topZ + gz) / 2) - 0.025, M(cy)); me.rotation.y = ang;
      me.castShadow = true; me.receiveShadow = true; me.userData.disposable = true;
      g.add(me);
    };
    box(-S.t + 2, S.landing, -2, m2);
    for (let k = 1; k < S.steps; k++) box(S.landing + (k - 1) * S.tread, S.landing + k * S.tread, -k * S.riser, k % 2 ? m : m2);
    if (S.rail) { // turėklai (kritimas > 50 cm): stulpeliai ir sklandus rankenos strypas abiejose pusėse
      const rm = mat('#2f3338', { roughness: 0.5, metalness: 0.4 }), x0 = S.landing, x1 = S.landing + (S.steps - 1) * S.tread, y0 = -2, y1 = -(S.steps - 1) * S.riser;
      const L = Math.hypot(x1 - x0, y1 - y0), pitch = Math.atan2(y0 - y1, x1 - x0), hh = 90;
      [-1, 1].forEach((sd) => {
        const off = sd * (S.w / 2 - 4), at = (d) => [S.x + n[0] * (S.t + d) - n[1] * off, S.y + n[1] * (S.t + d) + n[0] * off];
        const mid = at((x0 + x1) / 2), rail = new T.Mesh(new T.BoxGeometry(M(L), 0.04, 0.04), rm);
        rail.rotation.order = 'YXZ'; rail.rotation.y = ang; rail.rotation.z = -pitch;
        rail.position.set(M(mid[0]), M((y0 + y1) / 2 + hh), M(mid[1]));
        const post = (d, z) => { const q = at(d), ph = y0 + hh + ((y1 - y0) * (d - x0)) / (x1 - x0) - z - 2, pm = new T.Mesh(new T.BoxGeometry(0.04, M(ph), 0.04), rm); pm.position.set(M(q[0]), M(z + ph / 2), M(q[1])); /* X/G3: stulpelis baigiasi ties porankiu (rankena pasvirusi, stulpelis – iki jos linijos) */ pm.castShadow = true; pm.userData.disposable = true; g.add(pm); };
        rail.castShadow = true; rail.userData.disposable = true; g.add(rail);
        post(x0, y0); post(x1, y1); for (let k = 1; k < S.steps - 1; k += 2) post(x0 + (k - 0.5) * S.tread, -k * S.riser);
      });
    }
    Object.assign(g.userData, { stage: 'landscape', level: 0, part: 'siteobj', stairs: true, pick: { kind: 'siteobj', id: '@stairs' } });
    view.root.add(g);
    view.stairsInfo = S;
    return S.steps;
  }
  function buildGroundDetail(view) {
    const p = view.p;
    view.tuftCount = 0; view.copingCount = 0; view.stairsInfo = null; view.groundDetail = null;
    if (!p || !N.Terrain || (p.site && p.site.detail3d === false)) return;
    const D = N.Core && N.Core.site ? N.Core.site.derive(p) : null;
    view.contourSegs = 0; view.contourLabels = 0;
    view.groundDetail = { contours: buildContours3D(view), colors: terrainColors(view), tufts: buildTufts(view, D), coping: buildCoping(view), stairs: buildStairs(view), skirt: buildSkirt(view) };
  }
  P.rebuild = function (...a) {
    const r = _rebuild.apply(this, a);
    try {
      const n = buildSiteObjects(this);
      buildAirGap(this);
      buildGroundDetail(this);
      setTime(this); // metai / sezonas: augalai, gyvatvorės, žolė (be objektų – pigu)
      if (n) this._updateVisibility();
      this.dirty = true;
    } catch (e) { console.error('3D aplinka', e); }
    return r;
  };
  N.Site3D = { GEN, build: buildSiteObjects, setTime, airGap: buildAirGap, detail: buildGroundDetail };
})();
  /* ================= X / Išorė (G5): LOD – toli supaprastintas fasadas / stogas =================
     c-roof.js smulkias detales (stogo dangos eilės ir siūlės, kraigo kepurių juostos, apskardos, langų apvadai) pažymi userData.lod = 1 | 2.
     Prieš kiekvieną perpiešiamą kadrą (View3D._tick) detalė, kurios artimiausia dalis toliau nei riba, išjungiama kameros sluoksnyje 0
     (o.layers) – ne o.visible, todėl nesikerta su P statybos etapais / pjūviu; išjungta detalė nepiešiama ir šešėlių perėjime.
     Ribos (m, nuo kameros iki artimiausios detalės dalies): 1 – 55, 2 – 90, 3 (smulkios langų dalys) – 40. Išjungti: N.View3D.isoreLod.enabled = false. */
  (function isoreLod() {
    const N = window.N, T = window.THREE;
    if (!N || !T || !N.View3D || N.View3D.prototype._isoreLodOn) return;
    const LOD = N.View3D.isoreLod = { enabled: true, limit: { 1: 55, 2: 90, 3: 40 }, hidden: 0, total: 0 };
    const C = new T.Vector3();
    function inOpening(o) { for (let q = o.parent; q; q = q.parent) { if (q.userData && q.userData.part === 'opening') return true; } return false; }
    /** Surenka LOD detales: c-roof.js žymėtos (userData.lod) + smulkios langų / durų dalys (rankenėlės, vyriai – spindulys < 7 cm; riba 3). */
    function collect(v) {
      const a = [];
      v.root.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.userData) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.userData.lod) a.push(o);
        else if (o.geometry.boundingSphere.radius < 0.07 && inOpening(o)) { o.userData.lod = 3; a.push(o); }
      });
      return a;
    }
    function apply(v) {
      const now = performance.now();
      if (!v._isoreLodList || v._isoreLodN !== v.root.children.length || now - (v._isoreLodT || 0) > 2500) { v._isoreLodList = collect(v); v._isoreLodN = v.root.children.length; v._isoreLodT = now; }
      const cp = v.cam.position, lim = LOD.limit, off = LOD.enabled === false || v.mode === 'walk';
      let hid = 0;
      for (const o of v._isoreLodList) {
        let hide = false;
        if (!off) {
          const bs = o.geometry.boundingSphere;
          C.copy(bs.center).applyMatrix4(o.matrixWorld);
          hide = cp.distanceTo(C) - bs.radius > (lim[o.userData.lod] || 60);
        }
        if (hide) hid++;
        if (hide === !!o.userData._lodOff) continue;
        o.userData._lodOff = hide;
        if (hide) o.layers.disable(0); else o.layers.enable(0);
      }
      LOD.hidden = hid; LOD.total = v._isoreLodList.length;
    }
    const tick = N.View3D.prototype._tick;
    N.View3D.prototype._tick = function () {
      if (this.dirty && !this._busy && this.root && this.cam) { try { apply(this); } catch (e) { /* LOD neprivalomas */ } }
      return tick.apply(this, arguments);
    };
    N.View3D.prototype._isoreLodOn = true;
    LOD.apply = apply;
  })();
