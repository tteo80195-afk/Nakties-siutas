/* Saulės padėtis (Astronominio almanacho algoritmas, NOAA refrakcija ir saulėtekio formulė) ir LKS-94 → WGS84.
   N.Sun.pos(doy, hour, lat, lon) – hour: Lietuvos laikrodžio laikas (EET, vasaros laikas – EU taisyklė pagal metus).
   N.Sun.day(doy, lat, lon) – saulėtekis, saulėlydis, dienos ilgis (h).
   N.Sun.site(p) – sklypo platuma/ilguma (p.site.geo arba Vilnius). */
(function () {
  const N = (window.N = window.N || {});
  const D2R = Math.PI / 180;
  const YEAR = 2027;
  const VILNIUS = { lat: 54.6872, lon: 25.2797 };

  /** Paskutinis mėnesio sekmadienis (metų diena). */
  function lastSunday(year, month) {
    const d = new Date(Date.UTC(year, month, 0)); // paskutinė mėnesio diena
    const back = d.getUTCDay();
    const day = d.getUTCDate() - back;
    return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 864e5);
  }
  const DST = { from: lastSunday(YEAR, 3), to: lastSunday(YEAR, 10) };
  const utcOffset = (doy) => (doy >= DST.from && doy < DST.to ? 3 : 2);

  /** Astronominio almanacho žemo tikslumo algoritmas (~0,01°): deklinacija (rad) ir laiko lygtis (min). */
  const JD0 = Date.UTC(YEAR, 0, 0) / 864e5 + 2440587.5; // metų „0-oji“ diena 0 h UTC
  function solarTerms(doy, utcHour) {
    const n = JD0 + doy + utcHour / 24 - 2451545.0;
    const L = (280.46 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * D2R;
    const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D2R;
    const eps = (23.439 - 0.0000004 * n) * D2R;
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / D2R;
    const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    let e = L - ra; e = ((e + 180) % 360 + 360) % 360 - 180;
    return { dec, eot: 4 * e };
  }

  /** Saulės aukštis ir azimutas (° nuo šiaurės pagal laikrodžio rodyklę). */
  function pos(doy, hour, lat = VILNIUS.lat, lon = VILNIUS.lon) {
    const off = utcOffset(doy);
    const utc = hour - off;
    const { dec, eot } = solarTerms(doy, utc);
    const tst = utc * 60 + eot + 4 * lon; // tikrasis saulės laikas, min
    const H = (tst / 4 - 180) * D2R;
    const phi = lat * D2R;
    const cz = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
    const zen = Math.acos(Math.max(-1, Math.min(1, cz)));
    let alt = 90 - zen / D2R;
    // atmosferos refrakcija (NOAA aproksimacija)
    if (alt > -0.575) {
      const te = Math.tan(alt * D2R);
      const r = alt > 5 ? 58.1 / te - 0.07 / te ** 3 + 0.000086 / te ** 5 : alt > -0.575 ? 1735 + alt * (-518.2 + alt * (103.4 + alt * (-12.79 + alt * 0.711))) : -20.772 / te;
      alt += r / 3600;
    }
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
    return { alt, az: (az / D2R + 540) % 360 };
  }

  /** Saulėtekis ir saulėlydis (vietos laikrodžio valandos), dienos ilgis. */
  function day(doy, lat = VILNIUS.lat, lon = VILNIUS.lon) {
    const off = utcOffset(doy);
    const phi = lat * D2R;
    const calc = (sign) => {
      let t = 12 + sign * 6; // iteruojama, nes deklinacija ir laiko lygtis priklauso nuo valandos
      for (let i = 0; i < 4; i++) {
        const { dec, eot } = solarTerms(doy, t - off);
        const c = (Math.cos(90.833 * D2R) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
        if (c > 1) return null; // poliarinė naktis
        if (c < -1) return NaN; // poliarinė diena
        const ha = Math.acos(c) / D2R;
        const utcMin = 720 - 4 * (lon - sign * ha) - eot;
        t = utcMin / 60 + off;
      }
      return t;
    };
    const rise = calc(-1), set = calc(1);
    return { rise, set, hours: rise != null && set != null ? set - rise : 0, utcOffset: off };
  }

  /** LKS-94 (TM, 24° ašinis meridianas, k0 = 0,9998, GRS80) → WGS84 platuma/ilguma. x – šiaurė, y – rytai (m). */
  function lks2wgs(x, y) {
    const a = 6378137, f = 1 / 298.257222101, k0 = 0.9998, lon0 = 24 * D2R, FE = 500000;
    const e2 = f * (2 - f), n = f / (2 - f);
    const A = (a / (1 + n)) * (1 + n * n / 4 + n ** 4 / 64);
    const xi = x / (k0 * A), eta = (y - FE) / (k0 * A);
    const b1 = n / 2 - (2 / 3) * n * n + (37 / 96) * n ** 3, b2 = (1 / 48) * n * n + (1 / 15) * n ** 3, b3 = (17 / 480) * n ** 3;
    let xp = xi, ep = eta;
    [[1, b1], [2, b2], [3, b3]].forEach(([j, b]) => { xp -= b * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); ep -= b * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); });
    const chi = Math.asin(Math.sin(xp) / Math.cosh(ep));
    const d1 = 2 * n - (2 / 3) * n * n - 2 * n ** 3, d2 = (7 / 3) * n * n - (8 / 5) * n ** 3, d3 = (56 / 15) * n ** 3;
    const lat = chi + d1 * Math.sin(2 * chi) + d2 * Math.sin(4 * chi) + d3 * Math.sin(6 * chi);
    const lon = lon0 + Math.atan2(Math.sinh(ep), Math.cos(xp));
    void e2;
    return { lat: lat / D2R, lon: lon / D2R };
  }

  const site = (p) => {
    const g = p && p.site && p.site.geo;
    return g && isFinite(g.lat) && isFinite(g.lon) ? g : VILNIUS;
  };

  N.Sun = { pos, day, lks2wgs, site, utcOffset, VILNIUS, DST };
})();
