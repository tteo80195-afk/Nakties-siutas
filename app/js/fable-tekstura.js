/* [FABLE] Procedūrinės paviršių tekstūros – be išorinių failų, be priklausomybių.
 * Veikia naršyklėje (window.FableTekstura) ir Node (module.exports).
 * generuoti(rastas, {spalva, spalva2}, kokybe, seed) -> {plotis, aukstis, duomenys: Uint8ClampedArray RGBA}
 * Visi raštai kartojasi be siūlių (galima dėti RepeatWrapping). Rezultatas deterministinis pagal seed.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FableTekstura = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KOKYBE = { zema: 128, vidutine: 256, auksta: 512 };
  // kartojimas_m – kiek metrų tikrovėje atitinka viena tekstūros plytelė (UV kartojimui)
  var RASTAI = {
    lygus: { kartojimas_m: 2.0 }, metalikas: { kartojimas_m: 2.5 }, dribsniai: { kartojimas_m: 0.6 },
    teracas: { kartojimas_m: 0.8 }, betonas: { kartojimas_m: 2.0 }, mikrocementas: { kartojimas_m: 2.0 },
    kamstis: { kartojimas_m: 0.5 }, guma: { kartojimas_m: 0.5 }, tinkas: { kartojimas_m: 1.5 },
    kilimas: { kartojimas_m: 0.4 }, lentos: { kartojimas_m: 0.84 }, lentjuostes: { kartojimas_m: 0.32 },
    plytos: { kartojimas_m: 1.0 }, kasetes: { kartojimas_m: 1.2 }
  };

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hex(h) { h = String(h || '#888888').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function sviesa(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function ss(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function mod(a, n) { return ((a % n) + n) % n; }

  // Periodinis vertės triukšmas: u,v ∈ [0,1), gardelė per×per (kartojasi be siūlių)
  function triuksmas(seed) {
    var N = 256, tab = new Float32Array(N * N), r = rng(seed);
    for (var i = 0; i < N * N; i++) tab[i] = r();
    function v(u, w, perX, perY) {
      var x = u * perX, y = w * perY, x0 = Math.floor(x), y0 = Math.floor(y), fx = ss(x - x0), fy = ss(y - y0);
      var xa = mod(x0, perX), xb = mod(x0 + 1, perX), ya = mod(y0, perY), yb = mod(y0 + 1, perY);
      var a = tab[(ya % N) * N + (xa % N)], b = tab[(ya % N) * N + (xb % N)], c = tab[(yb % N) * N + (xa % N)], d = tab[(yb % N) * N + (xb % N)];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    function fbm(u, w, perX, perY, okt) {
      var s = 0, amp = 0.5, norm = 0;
      for (var o = 0; o < okt; o++) { s += amp * v(u + o * 0.137, w + o * 0.291, perX, perY); norm += amp; amp *= 0.5; perX *= 2; perY *= 2; }
      return s / norm; // ~[0,1]
    }
    return { v: v, fbm: fbm };
  }

  function generuoti(rastas, sp, kokybe, seed) {
    if (!RASTAI[rastas]) rastas = 'lygus';
    var S = typeof kokybe === 'number' ? kokybe : (KOKYBE[kokybe] || KOKYBE.vidutine);
    seed = (seed === undefined ? 1 : seed) | 0;
    var c1 = hex(sp && sp.spalva), c2 = hex((sp && sp.spalva2) || (sp && sp.spalva));
    var turi2 = !!(sp && sp.spalva2);
    var R = rng(seed * 7919 + 13), T = triuksmas(seed + 101);
    var buf = new Float32Array(S * S * 3);
    function kiekvienas(f) { for (var y = 0, i = 0; y < S; y++) for (var x = 0; x < S; x++, i += 3) { var c = f(x / S, y / S, x, y); buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; } }
    function taskas(x, y, c, a) { var i = (mod(y, S) * S + mod(x, S)) * 3; buf[i] += (c[0] - buf[i]) * a; buf[i + 1] += (c[1] - buf[i + 1]) * a; buf[i + 2] += (c[2] - buf[i + 2]) * a; }
    // Daugiakampis (taškai 0..1 koordinatėmis), piešiamas su apvyniojimu per kraštus
    function daugiakampis(tsk, c, a) {
      var minX = 9, maxX = -9, minY = 9, maxY = -9, n = tsk.length, k;
      for (k = 0; k < n; k++) { minX = Math.min(minX, tsk[k][0]); maxX = Math.max(maxX, tsk[k][0]); minY = Math.min(minY, tsk[k][1]); maxY = Math.max(maxY, tsk[k][1]); }
      for (var py = Math.floor(minY * S); py <= Math.ceil(maxY * S); py++) for (var px = Math.floor(minX * S); px <= Math.ceil(maxX * S); px++) {
        var u = (px + 0.5) / S, w = (py + 0.5) / S, vid = false;
        for (var i = 0, j = n - 1; i < n; j = i++) { var xi = tsk[i][0], yi = tsk[i][1], xj = tsk[j][0], yj = tsk[j][1]; if ((yi > w) !== (yj > w) && u < (xj - xi) * (w - yi) / (yj - yi) + xi) vid = !vid; }
        if (vid) taskas(px, py, c, a);
      }
    }
    function gabalas(cx, cy, rad, kamp, nelyg) { var t = [], f0 = R() * 6.283; for (var k = 0; k < kamp; k++) { var f = f0 + k / kamp * 6.283, rr = rad * (1 - nelyg + R() * nelyg); t.push([cx + Math.cos(f) * rr, cy + Math.sin(f) * rr]); } return t; }
    function skritulys(cx, cy, rad, c, a) { var r = rad * S; for (var py = Math.floor(cy * S - r); py <= cy * S + r; py++) for (var px = Math.floor(cx * S - r); px <= cx * S + r; px++) { var d = Math.hypot(px + 0.5 - cx * S, py + 0.5 - cy * S); if (d < r) taskas(px, py, c, a * Math.min(1, r - d)); } }

    if (rastas === 'lygus') {
      kiekvienas(function (u, w) { return sviesa(c1, 0.985 + 0.03 * T.fbm(u, w, 4, 4, 3)); });
    } else if (rastas === 'metalikas') {
      kiekvienas(function (u, w) {
        var q1 = T.fbm(u, w, 3, 3, 4), q2 = T.fbm(u + 0.37, w + 0.61, 3, 3, 4);
        var t = T.fbm(u + q1 * 0.55, w + q2 * 0.55, 2, 2, 5);
        var gysl = Math.abs(Math.sin((t * 5 + q1 * 2) * 3.14159));
        var k = ss((t - 0.32) * 2.6) * 0.75 + (1 - gysl) * 0.25;
        var c = mix(c1, c2, k);
        return sviesa(c, 0.92 + 0.16 * Math.pow(1 - gysl, 3));
      });
    } else if (rastas === 'dribsniai') {
      kiekvienas(function (u, w) { return sviesa(c1, 0.97 + 0.06 * T.fbm(u, w, 8, 8, 2)); });
      var pal = [c2, mix(c2, [255, 255, 255], 0.55), mix(c1, c2, 0.5), mix(c2, [0, 0, 0], 0.4), [238, 238, 232]];
      var kiek = 520;
      for (var d = 0; d < kiek; d++) daugiakampis(gabalas(R(), R(), 0.008 + R() * 0.016, 4, 0.5), pal[(R() * pal.length) | 0], 0.95);
    } else if (rastas === 'teracas') {
      kiekvienas(function (u, w) { return sviesa(c1, 0.96 + 0.08 * T.fbm(u, w, 6, 6, 3)); });
      var pal2 = [c2, mix(c2, [255, 255, 255], 0.35), mix(c2, [0, 0, 0], 0.3), mix(c1, c2, 0.45), mix(c1, [128, 128, 128], 0.5)];
      for (var g = 0; g < 26; g++) daugiakampis(gabalas(R(), R(), 0.035 + R() * 0.035, 6, 0.45), pal2[(R() * pal2.length) | 0], 0.97);
      for (g = 0; g < 120; g++) daugiakampis(gabalas(R(), R(), 0.012 + R() * 0.016, 5, 0.5), pal2[(R() * pal2.length) | 0], 0.97);
      for (g = 0; g < 380; g++) daugiakampis(gabalas(R(), R(), 0.004 + R() * 0.006, 4, 0.5), pal2[(R() * pal2.length) | 0], 0.9);
    } else if (rastas === 'betonas') {
      kiekvienas(function (u, w) { return sviesa(c1, 0.9 + 0.2 * T.fbm(u, w, 3, 3, 5)); });
      if (turi2) for (var a2 = 0; a2 < 700; a2++) daugiakampis(gabalas(R(), R(), 0.003 + R() * 0.007, 5, 0.5), mix(c2, c1, R() * 0.5), 0.8);
      for (var p = 0; p < 260; p++) skritulys(R(), R(), 0.0015 + R() * 0.003, sviesa(c1, 0.62), 0.7);
    } else if (rastas === 'mikrocementas') {
      kiekvienas(function (u, w) {
        var q = T.fbm(u, w, 2, 2, 3);
        var t = T.fbm(u + q * 0.3, w + q * 0.12, 2, 7, 4), sm = T.fbm(u, w, 24, 24, 2);
        return sviesa(c1, 0.9 + 0.17 * t + 0.03 * sm);
      });
    } else if (rastas === 'kamstis') {
      var G = Math.max(16, Math.round(S / 7)), tx = new Float32Array(G * G * 3);
      for (var gi = 0; gi < G * G; gi++) { tx[gi * 3] = R(); tx[gi * 3 + 1] = R(); tx[gi * 3 + 2] = R(); }
      kiekvienas(function (u, w) {
        var gx = u * G, gy = w * G, ix = Math.floor(gx), iy = Math.floor(gy), d1 = 9, d2 = 9, tonas = 0;
        for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
          var k = (mod(iy + oy, G) * G + mod(ix + ox, G)) * 3, dd = Math.hypot(ix + ox + tx[k] - gx, iy + oy + tx[k + 1] - gy);
          if (dd < d1) { d2 = d1; d1 = dd; tonas = tx[k + 2]; } else if (dd < d2) d2 = dd;
        }
        var krastas = ss((d2 - d1) * 5);
        return sviesa(c1, (0.8 + 0.36 * tonas) * (0.72 + 0.28 * krastas));
      });
    } else if (rastas === 'guma') {
      kiekvienas(function (u, w, x, y) { return sviesa(c1, 0.9 + 0.2 * T.v(u, w, S / 2, S / 2)); });
      if (turi2 && (c2[0] !== c1[0] || c2[1] !== c1[1] || c2[2] !== c1[2])) for (var s2 = 0; s2 < 900; s2++) daugiakampis(gabalas(R(), R(), 0.004 + R() * 0.007, 5, 0.6), mix(c2, c1, R() * 0.25), 0.95);
    } else if (rastas === 'tinkas') {
      kiekvienas(function (u, w) {
        var q = T.fbm(u, w, 2, 2, 4), t = T.fbm(u + q * 0.4, w + q * 0.4, 3, 3, 5);
        return sviesa(mix(c1, c2, ss((t - 0.3) * 2.2)), 0.97 + 0.06 * T.fbm(u, w, 12, 12, 2));
      });
    } else if (rastas === 'kilimas') {
      kiekvienas(function (u, w) { return sviesa(c1, 0.8 + 0.3 * T.v(u, w, S / 2, S / 2) + 0.1 * T.fbm(u, w, 4, 4, 2)); });
    } else if (rastas === 'lentos') {
      var LN = 6, tonai = []; for (var l = 0; l < LN; l++) tonai.push([0.86 + R() * 0.26, R()]);
      kiekvienas(function (u, w) {
        var li = Math.floor(w * LN), fv = w * LN - li, tn = tonai[li];
        var gr = T.fbm(u + tn[1], w * 0.5 + tn[1], 2, 48, 4);
        var siule = Math.min(fv, 1 - fv) < 0.035 ? 0.45 : 1;
        var galas = mod(u + tn[1], 1) < 0.004 ? 0.5 : 1;
        return sviesa(c1, tn[0] * (0.84 + 0.3 * gr) * siule * galas);
      });
    } else if (rastas === 'lentjuostes') {
      var JN = 8, jt = []; for (var j2 = 0; j2 < JN; j2++) jt.push([0.92 + R() * 0.16, R()]);
      kiekvienas(function (u, w) {
        var ji = Math.floor(u * JN), fu = u * JN - ji;
        // švelnus perėjimas tarp lentjuostės ir tarpo (be aštraus krašto – iš tolo mažiau moiré; APDAILA prašymas)
        var tarpas = sviesa(c2, 0.85 + 0.3 * T.v(u, w, S / 2, S / 2));
        if (fu > 0.7) return tarpas;
        var gr = T.fbm(u * 0.5 + jt[ji][1], w + jt[ji][1], 64, 2, 4);
        var apv = 0.72 + 0.28 * ss(Math.min(fu, 0.66 - fu) * 14);
        var k = Math.max(ss((fu - 0.6) / 0.1), 1 - ss(fu / 0.06));
        return mix(sviesa(c1, jt[ji][0] * (0.84 + 0.3 * gr) * Math.max(0.72, apv)), tarpas, k);
      });
    } else if (rastas === 'plytos') {
      var EIL = 8, ST = 4, pt = []; for (var b = 0; b < EIL * ST; b++) pt.push(0.8 + R() * 0.38);
      kiekvienas(function (u, w) {
        var e = Math.floor(w * EIL), fv = w * EIL - e, uu = mod(u * ST + (e % 2) * 0.5, ST), k = Math.floor(uu), fu = uu - k;
        var sm = T.fbm(u, w, 16, 16, 3);
        if (fv < 0.09 || fu < 0.045) return sviesa(c2, 0.88 + 0.22 * sm);
        var seselis = fv < 0.16 ? 0.86 : 1;
        return sviesa(c1, pt[e * ST + k] * (0.82 + 0.34 * sm) * seselis);
      });
    } else if (rastas === 'kasetes') {
      var KN = 4;
      kiekvienas(function (u, w) {
        var fu = u * KN - Math.floor(u * KN), fv = w * KN - Math.floor(w * KN), d = Math.min(fu, 1 - fu, fv, 1 - fv);
        var t = ss(d / 0.16), virs = (fv < fu && fv < 1 - fu) ? 1.06 : (1 - fv < fu && 1 - fv < 1 - fu) ? 0.9 : 0.98;
        var c = mix(c2, c1, t);
        return sviesa(c, (d < 0.16 ? virs : 1) * (d < 0.012 ? 0.6 : 1) * (0.97 + 0.06 * T.fbm(u, w, 16, 16, 2)));
      });
    }
    var out = new Uint8ClampedArray(S * S * 4);
    for (var i = 0, o = 0; i < S * S * 3; i += 3, o += 4) { out[o] = buf[i]; out[o + 1] = buf[i + 1]; out[o + 2] = buf[i + 2]; out[o + 3] = 255; }
    return { plotis: S, aukstis: S, duomenys: out, kartojimas_m: RASTAI[rastas].kartojimas_m };
  }

  // Patogumui naršyklėje: grąžina <canvas> (tinka THREE.CanvasTexture ir bet kuriam kitam varikliui)
  function drobe(rastas, sp, kokybe, seed) {
    var t = generuoti(rastas, sp, kokybe, seed), c = document.createElement('canvas');
    c.width = t.plotis; c.height = t.aukstis;
    c.getContext('2d').putImageData(new ImageData(t.duomenys, t.plotis, t.aukstis), 0, 0);
    c.kartojimas_m = t.kartojimas_m; return c;
  }
  return { KOKYBE: KOKYBE, RASTAI: RASTAI, generuoti: generuoti, drobe: drobe };
});
