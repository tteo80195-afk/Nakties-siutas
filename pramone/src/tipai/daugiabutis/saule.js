// Insoliacija lygiadienį (deklinacija 0°): tiesioginės saulės valandos į langą. Be DOM ir three.
// Planas: šiaurė – plano viršuje (−y), kai siaure = 0; siaure – kiek laipsnių pagal laikrodį šiaurė pasukta nuo viršaus.
export const PLATUMA = 54.9;                                      // Vidurio Lietuva
const rad = Math.PI / 180;
/** Saulės kryptys kas `min` min.: [{ d:[dx,dy], tg, val }] – d vienetinis plano vektorius Į saulę, tg – aukščio tangentas. */
export function saulesKelias(siaure = 0, min = 10, platuma = PLATUMA) {
  const o = [];
  for (let t = -6 * 60; t <= 6 * 60; t += min) {
    const H = (t / 4) * rad, f = platuma * rad, sinA = Math.cos(f) * Math.cos(H), alt = Math.asin(Math.max(-1, Math.min(1, sinA)));
    if (alt < 5 * rad) continue;                                  // žemiau 5° saulę užstoja aplinka
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f)) + Math.PI + siaure * rad; // nuo šiaurės pagal laikrodį
    o.push({ d: [Math.sin(az), -Math.cos(az)], tg: Math.tan(alt), val: min / 60, laikas: 12 + t / 60 });
  }
  return o;
}
/**
 * Lango saulės valandos. langas = { p:[x,y], n:[nx,ny] (į lauką), z }, uzstoja = [{ k:kontūras, z1 }] – pastato sparnai ir kaimynai.
 */
export function langoValandos(langas, kelias, uzstoja = []) {
  let v = 0;
  for (const s of kelias) {
    if (langas.n[0] * s.d[0] + langas.n[1] * s.d[1] < 0.17) continue; // spindulys beveik palei sieną (< 10°) neskaičiuojamas
    if (!uzstoja.some((u) => kerta(langas, s, u))) v += s.val;
  }
  return Math.round(v * 10) / 10;
}
function kerta(l, s, u) {
  const o = [l.p[0] + l.n[0] * 0.05, l.p[1] + l.n[1] * 0.05];
  for (let i = 0; i < u.k.length; i++) {
    const a = u.k[i], b = u.k[(i + 1) % u.k.length], ex = b[0] - a[0], ey = b[1] - a[1], det = s.d[0] * ey - s.d[1] * ex; if (Math.abs(det) < 1e-9) continue;
    const t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / det, w = ((a[0] - o[0]) * s.d[1] - (a[1] - o[1]) * s.d[0]) / det;
    if (t > 0.2 && w >= 0 && w <= 1 && l.z + t * s.tg < u.z1) return true;
  }
  return false;
}
