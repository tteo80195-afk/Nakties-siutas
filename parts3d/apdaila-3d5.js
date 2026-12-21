  /* ================= APDAILA (A): oro sąlygos medžiagoms =================
     LIETUS (wet 0..1): lauko dangos, stogas ir fasadas tamsėja ir blizga (spalva × kc, šiurkštumas × kr – a-pbr.js wetClass; medžiagos pažymėtos userData.apWet).
     ŠERKŠNAS (frost 0..1): ledo sluoksnis ant langų stiklo kraštų (a-pbr.js pbrGlass šešėliuoklė, uniformas N.apWx.frost).
     Šaltinis: N.GL.weather (GRAFIKA-L; toleruojami laukai type/kind: rain|snow|frost|clear, intensity|level, rain, wet, snow, frost, temp), kitaip rankinis
     N.apWeather.force = { wet, frost } (N.Apdaila.setWeather), žiemą (N.Core.site.seasonOf = 'winter') – šerkšnas 0,7. Be oro – jokio poveikio ir jokių sąnaudų. */
  (function () {
    const W = (N.apWeather = N.apWeather || { force: null, wet: 0, frost: 0 });
    const num = (x, d) => (typeof x === 'number' && isFinite(x) ? Math.max(0, Math.min(1, x)) : d);
    W.set = (o) => { W.force = o || null; };
    W.read = (v) => {
      const g = N.GL && N.GL.weather, f = W.force;
      let wet = 0, frost = 0;
      if (g && typeof g === 'object') {
        const t = String(g.type || g.kind || g.state || g.name || '').toLowerCase(), k = num(g.intensity, num(g.level, num(g.amount, 1)));
        wet = Math.max(num(g.wet, 0), num(g.rain, 0), /rain|lietus|storm|audr|drizzle/.test(t) ? k : 0);
        frost = Math.max(num(g.frost, 0), /frost|šerkšn|serksn/.test(t) ? k : 0, /snow|snieg/.test(t) ? Math.max(0.6, k) : 0, num(g.snow, 0) > 0 ? Math.max(0.6, num(g.snow, 0)) : 0);
        if (typeof g.temp === 'number' && g.temp <= 0) frost = Math.max(frost, 0.8);
      }
      let winter = false; try { winter = !!(v.p && N.Core && N.Core.site && N.Core.site.seasonOf(v.p) === 'winter'); } catch (e) { /* be sezono */ }
      if (winter) frost = Math.max(frost, 0.7);
      if (f) { if (f.wet != null) wet = num(f.wet, 0); if (f.frost != null) frost = num(f.frost, 0); }
      return { wet, frost };
    };
    const SEEN = new Set();
    function applyWet(v, wet) {
      const seen = new Set();
      v.root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        for (const m of [].concat(o.material)) {
          if (!m || seen.has(m) || !m.userData || !m.userData.apWet) continue; seen.add(m);
          const u = m.userData, c = u.apWet; if (!u.apW0) u.apW0 = { c: m.color.clone(), r: m.roughness, e: m.envMapIntensity == null ? 1 : m.envMapIntensity };
          const k = 1 - (1 - c.kc) * wet, kr = 1 - (1 - c.kr) * wet;
          m.color.copy(u.apW0.c).multiplyScalar(k); m.roughness = u.apW0.r * kr; if (m.envMapIntensity != null) m.envMapIntensity = u.apW0.e * (1 + ((c.ke != null ? c.ke : 1.5) - 1) * wet);
          SEEN.add(m);
        }
      });
      // sausas: sugrąžinti anksčiau sušlapintas (jau nebe scenoje esančios – taip pat)
      if (wet === 0) { for (const m of SEEN) { const u = m.userData; if (u.apW0) { m.color.copy(u.apW0.c); m.roughness = u.apW0.r; if (m.envMapIntensity != null) m.envMapIntensity = u.apW0.e; } } SEEN.clear(); }
    }
    function frame(v) {
      if (!v.root) return;
      const w = W.read(v), h = v.daylight ? +v.daylight.hour : 13;
      const day = Math.max(0, Math.sin((Math.PI * (h - 6)) / 14));
      N.apWx.frost.value = w.frost; N.apWx.rain.value = w.wet; N.apWx.light.value = 0.25 + 0.75 * (isFinite(day) ? day : 0.5);
      const sig = w.wet.toFixed(2) + '|' + (v._apWxB || 0);
      if (v._apWxSig === sig) return;
      if (w.wet === 0 && !v._apWxSig && !SEEN.size) { v._apWxSig = sig; return; }
      v._apWxSig = sig; W.wet = w.wet; W.frost = w.frost;
      applyWet(v, w.wet);
      v.dirty = true;
    }
    window.addEventListener('load', () => {
      const P = N.View3D && N.View3D.prototype;
      if (!P || P._apWx) return; P._apWx = true;
      const rb = P.rebuild; if (typeof rb === 'function') P.rebuild = function () { this._apWxB = (this._apWxB || 0) + 1; return rb.apply(this, arguments); };
      const o = P._renderMain; if (typeof o === 'function') P._renderMain = function () { try { frame(this); } catch (e) { console.error('3D: oras', e); } return o.apply(this, arguments); };
    });
    if (N.Apdaila) N.Apdaila.setWeather = W.set;
  })();
