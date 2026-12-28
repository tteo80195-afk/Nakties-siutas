// 3D vaizdas PDF viršeliui: tas pats variklis, tik iš lauko ir nustatyto dydžio; vartotojo kamera ir režimas grąžinami nepakeisti.
/** V – vaizdas/scena.js variklis. Grąžina { url, w, h } (JPEG) arba null, jei 3D nėra (pvz., telefone atidarytas tik planas). */
export function nuotrauka(V, { ilgis = 1900 } = {}) {
  if (!V?.akt || !V.r || !V.kur) return null;
  const r = V.r, b = V.dezute(), d = { x: b.max.x - b.min.x, y: b.max.y - b.min.y, z: b.max.z - b.min.z }, auksta = d.y > Math.max(d.x, d.z) * 1.15, w = auksta ? Math.round(ilgis * 0.62) : ilgis, h = auksta ? ilgis * 0.96 | 0 : Math.round(ilgis / 2.36);
  const buv = { rez: V.rez, param: V.param, p: V.kam.position.clone(), q: V.kam.quaternion.clone(), t: V.v.target.clone(), ziur: V.ziur && { ...V.ziur }, vZ: V.vZ, zona: V.zonaId, pasl: V.pasleptiSluoksniai, pr: r.getPixelRatio(), max: V.v.maxDistance, kadroD: V.kadroD, anim: V.anim };
  let url = null;
  try {
    V.pasleptiSluoksniai = null; r.setPixelRatio(1); r.setSize(w, h, false); V.kam.aspect = w / h; V.kam.updateProjectionMatrix(); V.rezimas('is-lauko', {}, 'iskart'); V.piesk(true);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0, w, h); url = c.toDataURL('image/jpeg', 0.88); // kopijuojama tame pačiame kadre – buferis dar neišvalytas
  } catch (e) { console.warn('Viršelio vaizdo nėra:', e); } finally {
    V.pasleptiSluoksniai = buv.pasl; r.setPixelRatio(buv.pr); V.rezimas(buv.rez, buv.param, false); V.anim = buv.anim; V.kam.position.copy(buv.p); V.kam.quaternion.copy(buv.q); V.v.target.copy(buv.t); V.v.maxDistance = buv.max; V.kadroD = buv.kadroD; if (buv.ziur) V.ziur = buv.ziur; V.vZ = buv.vZ; V.zonaId = buv.zona; V.dydis(); V.piesk(true);
  }
  return url && url.length > 5000 ? { url, w, h, auksta } : null;
}
export const jpegBaitai = (url) => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
