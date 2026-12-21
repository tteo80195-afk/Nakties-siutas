/* ================= GRAFIKA-L 9: orai ir paros laikas (GRAFIKA LAUKAS) =================
 * Atskiras failas (savas IIFE). API (pasirinkimas sąsajoje – → EKRANAS):
 *   N.GL.weather.set({ sky: 'giedra' | 'debesuota' | 'lietus', snow: true | false })  – išsaugoma localStorage 'nk-gl-orai'
 *   N.GL.weather.sunset()  – saulėlydis šiam mėnesiui (saulė ~4° virš horizonto: oranžinis horizontas, ilgi šešėliai)
 *   N.GL.weather.get(), N.GL.weather.OPTIONS – pavadinimai sąsajai.
 * Apsiniaukę / lietus: pilkas dangus su ištisiniais debesimis (dangaus šeiderio uOvc), saulė silpnesnė (minkšti, beveik nematomi šešėliai),
 * daugiau išsklaidytos šviesos, tirštesnė pilka migla. Lietus ir sniegas – žr. žemiau (dalelės, šlapi paviršiai, sniegas).
 * Žema: tik apšvietimas ir dangus (be dalelių ir perdangų). Taikoma po P / GRAFIKA VIDUS setDaylight ir _applyLight. */
(function () {
  const N = window.N, T = window.THREE;
  if (!N || !T || !N.View3D) return;
  const P = N.View3D.prototype;
  const KEY = 'nk-gl-orai';
  const load = () => { try { return Object.assign({ sky: 'giedra', snow: false }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { sky: 'giedra', snow: false }; } };
  const OVC = { giedra: 0, debesuota: 0.85, lietus: 1 };
  const GREY = new T.Color('#c3c8cf');
  function wx(view) { return view._glWx || (view._glWx = load()); }
  /** Po setDaylight: saulė, dangus, migla. */
  function applySky(view) {
    const w = wx(view), o = N.GL_ORAI_OFF ? 0 : OVC[w.sky] || 0;
    const u = view.sky && view.sky.material && view.sky.material.uniforms;
    if (u && u.uOvc) { u.uOvc.value = o; if (u.clouds) u.clouds.value = Math.max(u.clouds.value, 0.35 + 0.6 * o); }
    if (view.sun && o > 0) view.sun.intensity *= 1 - 0.8 * o;
    const f = view.scene && view.scene.fog;
    if (f && o > 0) { f.color.lerp(GREY.clone().multiplyScalar(view.ls ? 1 - 0.85 * view.ls.night : 1), 0.6 * o); if (f.isFogExp2) f.density *= 1 + 1.6 * o; else { f.near *= 1 - 0.4 * o; f.far *= 1 - 0.45 * o; } if (view.scene.background && view.scene.background.isColor) view.scene.background.copy(f.color); }
    view.dirty = true;
  }
  /** Po _applyLight: išsklaidyta šviesa (hemisfera) stipresnė ir pilkesnė. */
  function applyAmb(view) {
    const w = wx(view), o = N.GL_ORAI_OFF ? 0 : OVC[w.sky] || 0;
    if (view.hemi && o > 0) { view.hemi.intensity *= 1 + 0.75 * o; view.hemi.color.lerp(GREY, 0.5 * o); view.hemi.groundColor.lerp(new T.Color('#6e6a62'), 0.3 * o); }
  }
  const sd0 = P.setDaylight;
  P.setDaylight = function () { const r = sd0.apply(this, arguments); try { applySky(this); } catch (e) { console.error('GRAFIKA-L orai', e); } return r; };
  const al0 = P._applyLight;
  if (al0) P._applyLight = function () { const r = al0.apply(this, arguments); try { applyAmb(this); } catch (e) { console.error('GRAFIKA-L orai', e); } return r; };
  const lv0 = P._applyLevel;
  if (lv0) P._applyLevel = function () { const r = lv0.apply(this, arguments); try { const f = this.scene && this.scene.fog, o = OVC[wx(this).sky] || 0; if (f && f.isFogExp2 && o > 0) f.density *= 1 + 1.6 * o; } catch (e) { /* */ } return r; };
  function view() { return N.App && N.App.v3; }
  function set(o) {
    const v = view(); if (!v) return null;
    const w = Object.assign(wx(v), o || {});
    try { localStorage.setItem(KEY, JSON.stringify({ sky: w.sky, snow: !!w.snow })); } catch (e) { /* */ }
    v.setDaylight(Object.assign({}, v.daylight || {}));
    (N.GL.weatherHooks || []).forEach((f) => { try { f(v, w); } catch (e) { console.error('GRAFIKA-L orai', e); } });
    v.dirty = true;
    return w;
  }
  /** Saulėlydis: valanda, kai saulė ~4° virš horizonto (vakare) šį mėnesį. */
  function sunset() {
    const v = view(); if (!v || !N.solarPos) return null;
    const d = v.daylight || {}, m = d.month || 6;
    let best = 20, bd = 1e9;
    for (let h = 14; h <= 23.5; h += 0.05) { const a = N.solarPos(h, m).alt; if (Math.abs(a - 4) < bd && a > 0) { bd = Math.abs(a - 4); best = h; } }
    v.setDaylight({ hour: best, month: m });
    return best;
  }
  N.GL = N.GL || { hooks: [] };
  N.GL.weatherHooks = N.GL.weatherHooks || [];
  N.GL.weather = {
    set, sunset, get: () => { const v = view(); return v ? Object.assign({}, wx(v)) : load(); },
    OPTIONS: { sky: [['giedra', 'Giedra'], ['debesuota', 'Apsiniaukę'], ['lietus', 'Lietus']], snow: 'Sniegas (žiema)', sunset: 'Saulėlydis' },
    ovc: (v) => OVC[wx(v).sky] || 0, wx,
  };
})();
