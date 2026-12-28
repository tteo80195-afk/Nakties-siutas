// Numatytasis sklypas: žolė, danga aplink pastatą, įvažiavimas su gatve, keli medžiai ir žmonės masteliui.
import * as THREE from 'three';
import { dezute, viduje, atstumasIkiKrasto, sekla, atitraukta } from '../branduolys/geom.js';
import { Surinktuvas } from './surinktuvas.js';
import { dekElementa, forma } from './geometrija.js';

export function sukurkSklypa(pastatai, M) {
  const g = new THREE.Group(), S = new Surinktuvas(), D = pastatai.map((p) => dezute(p.sklypas.length > 2 ? p.sklypas : p.kontura));
  const d = { x0: Math.min(...D.map((q) => q.x0)), y0: Math.min(...D.map((q) => q.y0)), x1: Math.max(...D.map((q) => q.x1)), y1: Math.max(...D.map((q) => q.y1)) };
  const pagrindas = (k, sk, y, m) => { const geo = new THREE.ShapeGeometry(forma(k, sk)).rotateX(Math.PI / 2), i = geo.index.array; for (let q = 0; q < i.length; q += 3) { const t = i[q]; i[q] = i[q + 1]; i[q + 1] = t; } geo.computeVertexNormals(); const x = new THREE.Mesh(geo, M(m)); x.position.y = y; x.receiveShadow = true; x.userData.savaGeom = true; g.add(x); };
  // žemė su anga pastatui (rūsiams, pjūviui)
  const R = 1400, isor = [[-R, -R], [R, -R], [R, R], [-R, R]].map(([x, y]) => [x + (d.x0 + d.x1) / 2, y + (d.y0 + d.y1) / 2]);
  const kont = pastatai.map((p) => p.kontura).filter((k) => k.length > 2);
  const skl = pastatai.map((p) => p.sklypas).filter((k) => k.length > 2);
  // baseinų ir kitos duobės lauke (esančias po pastatu jau apima pastato anga)
  const lauko = (p) => (p.duobes || []).filter((k) => k.length > 2 && !k.some((q) => kont.some((c) => viduje(q, c))));
  pagrindas(isor, skl.length ? skl : [...kont, ...pastatai.flatMap(lauko)], -0.12, 'zole');
  for (const [i, p] of pastatai.entries()) if (p.sklypas.length > 2) pagrindas(p.sklypas, [...kont, ...lauko(p)].filter((k) => k.every((q) => viduje(q, pastatai[i].sklypas))), -0.06, 'trinkeles');
  // gatvė palei priekinį kraštą
  const yG = d.y1 + 9; S.dek('aplinka', 'g', new THREE.BoxGeometry(1200, 0.1, 9), M('asfaltas'), new THREE.Matrix4().makeTranslation((d.x0 + d.x1) / 2, -0.13, yG));
  const zym = []; for (let x = d.x0 - 200; x < d.x1 + 200; x += 9) zym.push([x, yG, 0, 0]);
  dekElementa(S, { id: 'zym', pos: [0, 0, -0.078], dydis: [3, 0.14, 0.012], medz: 'linija', kartoti: zym, sluoksnis: 'aplinka' }, M);
  const iv = pastatai.flatMap((p) => p.ivaziavimai || []);
  for (const [i, v] of iv.entries()) if (Math.abs(v[1] - d.y1) < 3) dekElementa(S, { id: `iv${i}`, pos: [v[0], (d.y1 + yG - 4.4) / 2, -0.14], dydis: [7, yG - 4.4 - d.y1 + 0.2, 0.09], medz: 'asfaltas', sluoksnis: 'aplinka' }, M);
  if (!pastatai.some((p) => p.modelis.elementai.some((e) => e.rusis === 'medis'))) {
    const r = sekla(7), med = [[], []], tinka = (p) => !kont.some((k) => viduje(p, k) || atstumasIkiKrasto(p, k) < 5) && Math.abs(p[1] - yG) > 7 && !iv.some((v) => Math.abs(v[0] - p[0]) < 7 && p[1] > v[1] - 4);
    const ilg = d.x1 - d.x0;
    for (let x = d.x0 + 4; x < d.x1; x += 9) { const p = [x + r() * 2, d.y1 - 2.5]; if (tinka(p)) med[r() > 0.5 ? 1 : 0].push([p[0], p[1], 0, r() * 360]); }
    for (let i = 0; i < 46; i++) { const p = [d.x0 - 40 + r() * (ilg + 80), d.y0 - 6 - r() * 45]; if (tinka(p)) med[r() > 0.5 ? 1 : 0].push([p[0], p[1], 0, r() * 360]); }
    for (let i = 0; i < 16; i++) { const s = r() > 0.5; const p = [s ? d.x0 - 5 - r() * 30 : d.x1 + 5 + r() * 30, d.y0 + r() * (d.y1 - d.y0)]; if (tinka(p)) med[r() > 0.5 ? 1 : 0].push([p[0], p[1], 0, r() * 360]); }
    med.forEach((k, i) => k.length && dekElementa(S, { id: `med${i}`, modelis: 'medis', pos: [0, 0, -0.1], dydis: i ? [5.4, 5.4, 9] : [4.2, 4.2, 6.6], kartoti: k, sluoksnis: 'aplinka' }, M));
  }
  if (!pastatai.some((p) => p.modelis.elementai.some((e) => e.rusis === 'zmogus' && e.sluoksnis === 'aplinka'))) {
    const r = sekla(3), z = [[], [], []]; for (let i = 0; i < 40 && z.flat().length < 12; i++) { const p = [d.x0 + r() * (d.x1 - d.x0), d.y1 - 3 - r() * Math.min(16, (d.y1 - d.y0) * 0.3)]; if (!kont.some((k) => viduje(p, k) || atstumasIkiKrasto(p, k) < 1.5)) z[i % 3].push([p[0], p[1], 0, r() * 360]); }
    z.forEach((k, i) => k.length && dekElementa(S, { id: `zm${i}`, modelis: 'zmogus', pos: [0, 0, -0.06], dydis: [0.5, 0.4, 1.68 + i * 0.05], medz: ['audinys', 'balta', 'juoda'][i], kartoti: k, sluoksnis: 'aplinka' }, M));
  }
  g.add(S.baik()); return g;
}
export { atitraukta };
