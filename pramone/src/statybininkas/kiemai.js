// Atviras kiemas: anga ar lauko zona aukšto kontūre, virš kurios nėra nei plokštės, nei stogo, nei stiklo. Jam neskaičiuojamas nei stogas, nei jo apkrova.
import { ribos, viduje, plotas } from './geom.js';
const RUSYS = new Set(['perdanga', 'stogas', 'langas', 'iranga', 'skydas']);
// stiklas – ar stiklinis atriumo stogas laikomas danga (apkrovai – taip, plokščio stogo plotui – ne, nes jis skaičiuojamas atskirai)
export function atviriKiemai(m, { stiklas = true } = {}) {
  const sviesstogis = stiklas && (m.elementai || []).some((e) => e.meta?.sviesstogis || e.meta?.tinklinisKupolas);
  const deng = (m.elementai || []).filter((e) => RUSYS.has(e.rusis) && e.sluoksnis !== 'aplinka' && !(e.meta?.paskirtis === 'fasadas' && !/kupolas/.test(e.modelis || '')) /* fasado oda kiemo neuždengia */ && (e.kontura?.length > 2 || (e.pos && e.dydis?.[0] * e.dydis?.[1] > 4))), yraPlokste = deng.some((e) => e.rusis === 'perdanga' || e.rusis === 'stogas');
  const dengtas = (c, z) => deng.some((e) => (e.kartoti || [[0, 0, 0]]).some((k) => {
    const v = (e.pos?.[2] || 0) + (k[2] || 0) + (e.storis || (e.kontura ? 0 : e.dydis?.[2]) || 0); if (v < z - 1.6) return false;
    const q = [c[0] - (k[0] || 0), c[1] - (k[1] || 0)]; if (e.kontura) return viduje(q, e.kontura) && !(e.skyles || []).some((h) => viduje(q, h));
    const r = Math.max(e.dydis[0], e.dydis[1]) / 2; return Math.abs(q[0] - e.pos[0]) < r && Math.abs(q[1] - e.pos[1]) < r; }));
  const vidurys = (k) => { const r = ribos(k); return [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]; };
  // o – aukšto įrašas iš apimtys(): { a, z, h, zonos }
  return (o) => (!yraPlokste || sviesstogis ? [] : [...(o.a.skyles || []), ...o.zonos.filter((z) => z.z.lauke).map((z) => z.z.kontura)].filter((h, i, V) => h?.length > 2 && Math.abs(plotas(h)) > 6 && viduje(vidurys(h), o.a.kontura || []) && !V.slice(0, i).some((g) => g?.length > 2 && viduje(vidurys(h), g)) && !dengtas(vidurys(h), o.z + o.h)));
}
