// Bendri pirčių bandymai: atsitiktiniai parametrai ir geometrijos patikra (naudoja *.test.js)
import pirtis from './index.js'; import { kampai, dengiasi, suk, viduje, atstKrasto } from '../../vidus/geom.js';
export function atsitiktiniai(sekla) { let s = sekla >>> 0; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }; return Object.fromEntries(pirtis.parametrai.map((q) => [q.id, q.rusis === 'skaicius' ? q.min + Math.floor(r() * ((q.max - q.min) / q.zingsnis + 1)) * q.zingsnis : q.rusis === 'jungiklis' ? r() < 0.5 : q.pasirinkimai[Math.floor(r() * q.pasirinkimai.length)].v])); }
const kopijos = (e) => (e.kartoti || [[0, 0, 0, 0]]).map((k) => ({ x: e.pos[0] + k[0], y: e.pos[1] + k[1], z: e.pos[2] + k[2], w: e.dydis[0], d: e.dydis[1], h: e.dydis[2], k: e.kampas + (k[3] || 0), e }));
export function klaidos(m) {
  const b = pirtis.tikrink(m).filter((r) => r.lygis === 'klaida').map((r) => `${r.kodas}: ${r.tekstas}`);
  const t = JSON.stringify(m, (k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) b.push(`NaN ties ${k}`); return v; }); if (t.includes('null') && /"(pos|dydis|kontura)":[^{}]*null/.test(t)) b.push('null geometrijoje');
  const ids = new Set(); for (const e of m.elementai) { if (ids.has(e.id)) b.push(`dvigubas id ${e.id}`); ids.add(e.id); if (e.dydis.some((v) => !(v > 0))) b.push(`dydis ${e.id} ${e.dydis}`); }
  const Z = new Map(m.zonos.map((z) => [z.id, z])), dur = m.elementai.filter((e) => e.rusis === 'durys');
  const by = new Map(); for (const e of m.elementai) if (e.zona && ['vidus', 'iranga'].includes(e.sluoksnis) && e.rusis !== 'baseinas') for (const k of kopijos(e)) (by.get(e.zona) || by.set(e.zona, []).get(e.zona)).push(k);
  for (const [zi, L] of by) {
    const z = Z.get(zi);
    for (const a of L) { if (!kampai(a).every((q) => viduje(q, z.kontura) || atstKrasto(q, z.kontura) < 0.02)) b.push(`${a.e.modelis} išlenda iš ${zi}`);
}
    // Vieta priešais kiekvienas duris: kvadratas 0,5 m per 0,45 m nuo durų statmenai sienai
    for (const d of z.durys) { let g = null, gd = 0; for (let k = 0; k < 360; k += 15) { const q = suk([0.45, 0], k), t = [d.pos[0] + q[0], d.pos[1] + q[1]]; if (viduje(t, z.kontura)) { const s = atstKrasto(t, z.kontura); if (s > gd + 1e-6) { gd = s; g = { x: t[0], y: t[1], w: 0.5, d: 0.5, k }; } } } if (g && gd > 0.3) for (const a of L) if (a.z - z.z < 2 && dengiasi(a, g, 0.03)) b.push(`${a.e.modelis} užstoja duris ${zi}→${d.i}`); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j]; if (Math.min(p.z + p.h, q.z + q.h) - Math.max(p.z, q.z) > 0.02 && dengiasi(p, q, 0.02) && !(/kede/.test(p.e.modelis + q.e.modelis))) b.push(`${zi}: ${p.e.modelis} kertasi su ${q.e.modelis}`); }
  }
  if (!dur.length) b.push('nėra durų'); return [...new Set(b)];
}
export function serija(nuo, iki) {
  const bl = [];
  for (let i = nuo; i <= iki; i++) { const p = atsitiktiniai(i * 7919); let k; try { k = klaidos(pirtis.sukurk(p)); } catch (e) { k = [e.stack.split('\n').slice(0, 3).join(' ')]; } if (k.length) bl.push(`#${i} ${p.kompozicija} ${p.lankytojai}: ${k.length} – ${k.slice(0, 4).join('; ')}`); }
  return bl;
}
