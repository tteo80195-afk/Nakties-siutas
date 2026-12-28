// Modelis → THREE.Group: elementai, fasadai pagal aukštų kraštus, stogas, patalpų grindys.
import * as THREE from 'three';
import { krastai, dezute, plotas } from '../branduolys/geom.js';
import { aukstoRaktas } from '../branduolys/modelis.js';
import { M } from './medziagos.js';
import { Surinktuvas } from './surinktuvas.js';
import { dekElementa, DEZE, matrica, modelioDalys, plokstesGeom } from './geometrija.js';
import { fasadasPagal } from './registrai.js';

export const PASKIRTIES_SPALVA = [
  [/vestib|holas|atrium|lobby|registrat|laukiam/, '#e4dccb'], [/korid|pravaz|eism|kelias/, '#dcdcd8'], [/laiptin/, '#c9cfd4'], [/lift|sacht|šacht/, '#b9c0c6'], [/wc|tualet|san|dus|vonia|persireng/, '#cfdadb'],
  [/basein|spa|hamam|garin/, '#a9d3dc'], [/saun|pirt/, '#d8b48a'], [/poils|terasa|balkon|lodz/, '#d5e0c2'], [/miegam/, '#d9d3e6'], [/svet|gyven|butas|virtuv/, '#ecdcc0'], [/biur|konfer|susirink/, '#d2d3cf'],
  [/techn|serv|elektr|vedin/, '#cfc8bd'], [/sandel|gamyb|cech|angar/, '#d9d6cd'], [/park|viet/, '#d2d4d6'], [/kavin|restor|preky/, '#eed3c0'],
];
export const paskirtiesSpalva = (p) => PASKIRTIES_SPALVA.find(([re]) => re.test(String(p || '').toLowerCase()))?.[1] || '#e2e0da';

export function statyk(m, { sluoksniai = null } = {}) {
  const S = new Surinktuvas();
  for (const el of m.elementai) if (!sluoksniai || sluoksniai.includes(el.sluoksnis)) dekElementa(S, el, M);
  if (!sluoksniai || sluoksniai.includes('fasadas')) for (const f of m.fasadai) dekFasada(S, m, f);
  if (m.stogas && (!sluoksniai || sluoksniai.includes('stogas'))) dekStoga(S, m);
  if (!sluoksniai || sluoksniai.includes('zonos')) dekZonas(S, m);
  return S.baik();
}

const ap = (v) => Math.round(v * 200) / 200; // 5 mm: vienodi kraštai kartojasi
export function dekFasada(S, m, f) {
  let sis = fasadasPagal(f.sistema);
  if (!sis) sis = fasadasPagal('stiklo-siena');
  const auk = m.aukstai.filter((a) => a.nr >= Math.min(f.nuo, f.iki) && a.nr <= Math.max(f.nuo, f.iki) && !a.stogas).sort((a, b) => a.nr - b.nr);
  auk.forEach((a, q) => {
    const virs = m.aukstai.find((x) => x.nr === a.nr + 1);
    for (const k of krastai(a.kontura)) {
      if (k.ilgis < 0.05 || (Array.isArray(f.krastas) && !f.krastas.includes(k.i))) continue;
      const L = ap(k.ilgis), h = ap(a.h), kr = { ilgis: L, h, i: k.i, aukstas: { nr: a.nr, h, paskirtis: a.paskirtis }, pirmas: q === 0, paskutinis: q === auk.length - 1 };
      const r = `f|${f.id}|${f.sistema}|${f.medz}|${JSON.stringify(f.modulis || 0)}|${JSON.stringify(f.param || 0)}|${L}|${h}|${a.paskirtis}|${+kr.pirmas}${+kr.paskutinis}${sis.pagalKrasta ? `|${k.i}|${a.nr}` : ''}`;
      const dalys = S.atmF(r, () => { const x = sis.sukurk(kr, f, M); return !x ? [] : Array.isArray(x) ? x : modelioDalys(r, () => x, M).map((d) => ({ ...d, tikra: true })); });
      // pagrindas: x – palei kraštą, y – aukštyn (nuožulniam – link viršutinio aukšto krašto), z – į lauką
      const ux = (k.b[0] - k.a[0]) / k.ilgis, uy = (k.b[1] - k.a[1]) / k.ilgis, sx = k.ilgis / L;
      let vx = 0, vy = 0;
      if (f.param?.nuozulnus && virs && virs.kontura.length === a.kontura.length) {
        const n = a.kontura.length, p0 = virs.kontura[k.i], p1 = virs.kontura[(k.i + 1) % n];
        vx = ((p0[0] + p1[0]) / 2 - (k.a[0] + k.b[0]) / 2) / a.h; vy = ((p0[1] + p1[1]) / 2 - (k.a[1] + k.b[1]) / 2) / a.h;
      }
      const B = new THREE.Matrix4().set(ux * sx, vx, k.isorine[0], k.a[0], 0, 1, 0, a.z, uy * sx, vy, k.isorine[1], k.a[1], 0, 0, 0, 1);
      const sluoksnis = 'fasadas', el = f;
      dalys.forEach((d, i) => {
        if (d.tikra) { S.dek(sluoksnis, `${r}#${i}`, d.geom, d.medz, B, el); return; }
        const [px, py, pz] = d.pos, g = d.geom || DEZE, [w, hh, t] = d.geom ? d.mastelis || [1, 1, 1] : d.dydis;
        if (!(w > 0 && hh > 0 && t > 0)) return;
        const loc = matrica(px, pz, py, d.kampas || 0, w, t, hh);
        S.dek(sluoksnis, d.geom ? d.geom.uuid : 'deze', g, M(d.medz), loc.premultiply(B), el);
      });
    }
  });
}

function dekStoga(S, m) {
  const st = m.stogas; if (!st || ['nera', 'savas', 'elementai'].includes(st.rusis)) return;
  if (!['plokscias', 'zalias', 'eksploatuojamas', 'terasa'].includes(st.rusis)) return; // šlaitinius tipai pateikia elementais (plokstuma)
  // dangą gauna ir pakopos: kiekvieno aukšto dalis, kurios neuždengia viršutinis
  const auk = m.aukstai.filter((a) => a.nr >= 0 && !a.stogas).sort((a, b) => a.z - b.z), p = st.param?.parapetas ?? 0.6, md = M(st.medz || 'bitumas'), mp = M(st.param?.parapetoMedz || 'aliuminis');
  auk.forEach((a, i) => {
    const v = auk[i + 1], virsus = !v; if (!virsus && plotas(v.kontura) > plotas(a.kontura) * 0.97) return;
    if (!virsus && !st.param?.pakopos && st.param?.pakopos !== undefined) return;
    const z = a.z + a.h, o = a.kontura[0], k = a.kontura.map((q) => [q[0] - o[0], q[1] - o[1]]);
    if (virsus) S.dek('stogas', `st${i}`, S.atm(`st${i}`, () => plokstesGeom(k, 0.06)), md, matrica(o[0], o[1], z, 0), st);
    if (p > 0) for (const q of krastai(a.kontura)) {
      if (q.ilgis < 0.05) continue;
      const kk = (Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]) * 180) / Math.PI, cx = (q.a[0] + q.b[0]) / 2 - q.isorine[0] * 0.1, cy = (q.a[1] + q.b[1]) / 2 - q.isorine[1] * 0.1;
      S.dek('stogas', 'deze', DEZE, mp, matrica(cx, cy, z, kk, q.ilgis, 0.24, p), st);
    }
  });
}

const zonuMedz = new Map();
function dekZonas(S, m) {
  for (const z of m.zonos) {
    const a = aukstoRaktas(m, z.aukstas); if (!a) continue;
    const sp = paskirtiesSpalva(z.paskirtis);
    if (!zonuMedz.has(sp)) { const x = new THREE.MeshStandardMaterial({ color: sp, roughness: 0.7 }); x.name = 'zona'; zonuMedz.set(sp, x); }
    const o = z.kontura[0], k = z.kontura.map((p) => [p[0] - o[0], p[1] - o[1]]), r = `z|${k.map((p) => p.map((q) => Math.round(q * 100)))}|${(z.skyles || []).length}`;
    const sk = (z.skyles || []).map((s) => s.map((p) => [p[0] - o[0], p[1] - o[1]]));
    S.dek('zonos', r, S.atm(r, () => plokstesGeom(k, 0.015, sk)), zonuMedz.get(sp), matrica(o[0], o[1], (z.z ?? a.z) + 0.002, 0), z);
  }
}
const elementoVirsus = (e) => { let k = 0; for (const q of e.kartoti || []) k = Math.max(k, q[2] || 0); return k + (e.kelias ? Math.max(...e.kelias.map((p) => p[2] || 0)) : (e.pos?.[2] || 0) + (e.dydis?.[2] || 0)); };
export function modelioDezute(m) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const a of m.aukstai) { const d = dezute(a.kontura); x0 = Math.min(x0, d.x0); y0 = Math.min(y0, d.y0); x1 = Math.max(x1, d.x1); y1 = Math.max(y1, d.y1); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z + a.h); }
  // stiebai, kupolai ir stogo įranga kyla virš paskutinio aukšto
  for (const e of m.elementai) if (e.sluoksnis !== 'aplinka' && e.rusis !== 'medis' && e.rusis !== 'zmogus') z1 = Math.max(z1, elementoVirsus(e));
  return { x0, y0, x1, y1, z0, z1 };
}
