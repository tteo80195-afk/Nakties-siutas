/* KatGfx bendri piešimo įrankiai (K.R): triukšmas, medienos rievės, apšvietimo gradientai, apvalūs stačiakampiai, šešėliai.
   Visi deterministiniai: atsitiktinumas – tik per R.rng (pagal prekės ID). */
(function () {
  const K = window.N.KatGfx, R = K.R;
  R.mix = K.mix; R.shade = K.shade; R.lum = K.lum;
  /** Vertės triukšmas [0..1] tinklelyje (seed – skaičius). */
  R.noise2 = (seed) => { const H = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const sm = (t) => t * t * (3 - 2 * t);
    return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi); const a = H(xi, yi), b = H(xi + 1, yi), c = H(xi, yi + 1), d = H(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; }; };
  R.fbm = (n, x, y, oct = 4) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * n(x * f, y * f); f *= 2; a *= 0.5; } return v; };
  R.rrect = (ctx, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  /** Fonas su švelniu „studijos“ gradientu. */
  R.studio = (ctx, s, top = '#f7f6f3', bottom = '#e6e3dd') => { const g = ctx.createLinearGradient(0, 0, 0, s); g.addColorStop(0, top); g.addColorStop(1, bottom); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s); };
  /** Šešėlis po daiktu (elipsė). */
  R.floorShadow = (ctx, cx, cy, rx, ry, a = 0.25) => { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.translate(-cx, -cy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  /** Vertikalus „apšvietimo“ gradientas per spalvą (šviesa iš viršaus kairės). */
  R.litFill = (ctx, hex, x, y, w, h, k = 0.18) => { const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h); g.addColorStop(0, K.shade(hex, k)); g.addColorStop(1, K.shade(hex, -k)); return g; };
  /** Medienos rievės stačiakampyje (kryptis – išilgai w). */
  R.wood = (ctx, x, y, w, h, hex, rng, scale = 1) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = hex; ctx.fillRect(x, y, w, h);
    const n = R.noise2((rng() * 1e6) | 0), lines = Math.max(6, Math.round(h / (3 * scale)));
    for (let i = 0; i < lines; i++) {
      const yy = y + (i + rng()) * (h / lines);
      ctx.strokeStyle = K.shade(hex, (rng() - 0.6) * 0.25); ctx.lineWidth = 0.6 + rng() * 1.2 * scale; ctx.globalAlpha = 0.55;
      ctx.beginPath(); for (let xx = 0; xx <= w; xx += 4) { const d = (n(xx / (40 * scale), i * 0.7) - 0.5) * 4 * scale; xx === 0 ? ctx.moveTo(x + xx, yy + d) : ctx.lineTo(x + xx, yy + d); } ctx.stroke();
    }
    ctx.restore();
  };
  /** Medžiagos klasė iš teksto: 'matt' | 'gloss' | 'satin' | 'wood' | 'metal' | 'stone' | 'fabric' | 'glass' | 'concrete'. */
  R.matClass = (m) => { m = String(m || '').toLowerCase();
    if (/blizg|gloss|poliruot|polished|lak/.test(m)) return 'gloss';
    if (/pusiau|satin|šilk|silk|eggshell/.test(m)) return 'satin';
    if (/medi|ąžuol|uosis|beržas|wood|oak|riešut|bamb|faner/.test(m)) return 'wood';
    if (/metal|plien|chrom|žalvar|aliumin|steel|brass|vari|copper|nerūd/.test(m)) return 'metal';
    if (/marmur|granit|akmen|stone|marble|travert|terrazzo|teraco/.test(m)) return 'stone';
    if (/audin|lin|medvil|vilna|aksom|fabric|cotton|wool|velvet|poliest|kilim/.test(m)) return 'fabric';
    if (/stikl|glass/.test(m)) return 'glass';
    if (/beton|cement|concrete|mikrocement/.test(m)) return 'concrete';
    return 'matt'; };
})();
