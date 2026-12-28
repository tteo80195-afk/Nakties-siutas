/* KOKYBĖ: nepriklausomas U skaičiavimas testams – LST EN ISO 6946 (vienalyčiai sluoksniai) ir LST EN ISO 13370 (gruntas).
   Įvestis – TIK projekto sluoksniai (D.constructions.<rūšis>.layers: name, t mm, lam) ir geometrija; programos U čia nenaudojamas.
   Prielaidos tos pačios kaip programoje (jos – „tikslinama“): grunto λ = 2,0 W/(m·K), Rse į gruntą 0,04, rūsio gylis = aukštis + perdanga − 0,45 m cokolio. */
const LG = 2.0, RSEG = 0.04, PLINTH = 0.45;
/* paviršiaus varža + sluoksniai; membranos ir vėdinamas tarpas (lam null) praleidžiami; nuo pirmo grunto / vėdinamo sluoksnio – nebeskaičiuojama */
function rLayers(layers, rsi, rse) {
  const stop = layers.findIndex((l) => /sm[ėe]lis|skalda|užpilas|vėdinamas oro tarpas/i.test(l.name));
  const act = stop < 0 ? layers : layers.slice(0, stop);
  const vent = stop >= 0 && /vėdinamas/i.test(layers[stop].name);
  if (act.some((l) => +l.frac > 0 && +l.frac < 1)) throw new Error('karkaso sluoksnis – šis testas skaičiuoja tik vienalyčius');
  return rsi + (vent ? rsi : rse) + act.reduce((s, l) => s + (l.lam ? l.t / 1000 / l.lam : 0), 0);
}
const uAir = (layers, rsi, rse) => 1 / rLayers(layers, rsi, rse);
const depth = (height, slab) => Math.max(0.3, (height + slab) / 100 - PLINTH);
/* grindys ant grunto (A m², P m, z m gylis, w m sienos storis) */
function uFloor(layers, A, P, w, z = 0) {
  const B = A / (0.5 * P), dt = w + LG * (rLayers(layers, 0.17, 0) + RSEG) + z / 2;
  return dt < B ? (2 * LG) / (Math.PI * B + dt) * Math.log(Math.PI * B / dt + 1) : LG / (0.457 * B + dt);
}
/* rūsio siena grunte */
function uBase(layers, floorLayers, w, z) {
  const dw = LG * (rLayers(layers, 0.13, 0) + RSEG), dt = Math.min(w + LG * (rLayers(floorLayers, 0.17, 0) + RSEG), dw);
  return (2 * LG) / (Math.PI * z) * (1 + 0.5 * dt / (dt + z)) * Math.log(z / dw + 1);
}
module.exports = { rLayers, uAir, uFloor, uBase, depth };
