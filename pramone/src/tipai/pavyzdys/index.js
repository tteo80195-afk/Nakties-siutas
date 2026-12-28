// Pavyzdinis tipas: paprastas karkasinis paviljonas. Skirtas branduoliui išbandyti ir kaip pavyzdys kitoms sesijoms.
import { staciakampis } from '../../branduolys/geom.js';

export default {
  id: 'pavyzdys', pavyzdys: true, pav: 'Paviljonas (pavyzdys)', aprasymas: 'Karkasinis 1–5 aukštų pastatas branduolio bandymams',
  parametrai: [
    { id: 'ilgis', pav: 'Ilgis', grupe: 'Tūris', rusis: 'skaicius', min: 12, max: 72, zingsnis: 6, numatyta: 30, vienetas: 'm' },
    { id: 'plotis', pav: 'Plotis', grupe: 'Tūris', rusis: 'skaicius', min: 10, max: 30, zingsnis: 1, numatyta: 16, vienetas: 'm' },
    { id: 'aukstai', pav: 'Aukštai', grupe: 'Tūris', rusis: 'skaicius', min: 1, max: 5, zingsnis: 1, numatyta: 3, vienetas: '' },
    { id: 'h', pav: 'Aukšto aukštis', grupe: 'Tūris', rusis: 'skaicius', min: 3, max: 5, zingsnis: 0.1, numatyta: 3.6, vienetas: 'm' },
    { id: 'zingsnis', pav: 'Kolonų žingsnis', grupe: 'Konstrukcija', rusis: 'skaicius', min: 5, max: 9, zingsnis: 0.5, numatyta: 6, vienetas: 'm', statybininkui: true },
    { id: 'medz', pav: 'Karkasas', grupe: 'Konstrukcija', rusis: 'pasirinkimas', numatyta: 'plienas', pasirinkimai: [{ v: 'plienas', pav: 'Plienas' }, { v: 'gelzbetonis', pav: 'Gelžbetonis' }] },
    { id: 'fasadas', pav: 'Fasadas', grupe: 'Fasadas', rusis: 'jungiklis', numatyta: true },
  ],
  sablonai: [
    { id: 'mazas', pav: 'Mažas', aprasymas: '18 × 10 m, 1 aukštas', param: { ilgis: 18, plotis: 10, aukstai: 1 } },
    { id: 'vidutinis', pav: 'Vidutinis', aprasymas: '30 × 16 m, 3 aukštai', param: {} },
  ],
  sukurk(p) {
    const L = p.ilgis, W = p.plotis, k = staciakampis(0, 0, L, W), n = Math.max(2, Math.round(L / p.zingsnis)), zy = Math.max(1, Math.round(W / 8));
    const x = Array.from({ length: n + 1 }, (_, i) => 0.3 + (i * (L - 0.6)) / n), y = Array.from({ length: zy + 1 }, (_, i) => 0.3 + (i * (W - 0.6)) / zy);
    const plienas = p.medz === 'plienas', prof = plienas ? 'HEB260' : '400x400', medz = plienas ? 'plienas-S355' : 'gelzbetonis-C30', tp = 0.25, sh = plienas ? 0.36 : 0.45;
    const aukstai = [], elementai = [], zonos = [], tinklas = x.flatMap((a) => y.map((b) => [a - x[0], b - y[0], 0]));
    elementai.push({ id: 'pamatas', rusis: 'pamatas', aukstas: 'a0', sluoksnis: 'konstrukcija', pos: [x[0], y[0], -1.2], dydis: [1.6, 1.6, 0.95], medz: 'gelzbetonis-C25', kartoti: tinklas });
    elementai.push({ id: 'grindys', rusis: 'perdanga', aukstas: 'a0', sluoksnis: 'konstrukcija', kontura: k, storis: tp, pos: [0, 0, -tp], medz: 'gelzbetonis-C25' });
    for (let i = 0; i < p.aukstai; i++) {
      const id = `a${i}`, z = i * p.h, virs = z + p.h - tp;
      aukstai.push({ id, nr: i + 1, z, h: p.h, paskirtis: 'biurai', kontura: k, skyles: [], pasukta: 0 });
      elementai.push({ id: `kol-${id}`, rusis: 'kolona', aukstas: id, sluoksnis: 'konstrukcija', profilis: prof, kelias: [[x[0], y[0], z], [x[0], y[0], virs]], medz, kartoti: tinklas });
      elementai.push({ id: `sx-${id}`, rusis: 'sija', aukstas: id, sluoksnis: 'konstrukcija', profilis: plienas ? 'IPE360' : '300x450', kelias: [[x[0], y[0], virs - sh / 2], [x[1], y[0], virs - sh / 2]], medz, kartoti: x.slice(0, -1).flatMap((a) => y.map((b) => [a - x[0], b - y[0], 0])) });
      elementai.push({ id: `sy-${id}`, rusis: 'sija', aukstas: id, sluoksnis: 'konstrukcija', profilis: plienas ? 'IPE360' : '300x450', kelias: [[x[0], y[0], virs - sh / 2], [x[0], y[1], virs - sh / 2]], medz, kartoti: x.flatMap((a) => y.slice(0, -1).map((b) => [a - x[0], b - y[0], 0])) });
      elementai.push({ id: `perd-${id}`, rusis: 'perdanga', aukstas: id, sluoksnis: 'konstrukcija', kontura: k, storis: tp, pos: [0, 0, virs], medz: 'gelzbetonis-C30' });
      const t = 0.12, kx = Math.min(5, L / 3);
      zonos.push({ id: `z1-${id}`, aukstas: id, paskirtis: i ? 'poilsis' : 'vestibiulis', pav: i ? 'Poilsio kampas' : 'Vestibiulis', kontura: staciakampis(0.2, 0.2, kx, W - 0.2) });
      zonos.push({ id: `z2-${id}`, aukstas: id, paskirtis: 'biurai', pav: 'Biuras', kontura: staciakampis(kx + t, 0.2, L - 0.2, W - 0.2) });
      const w1 = W / 2 - 0.55, hs = virs - z;
      elementai.push({ id: `pert-${id}`, rusis: 'pertvara', aukstas: id, sluoksnis: 'vidus', pos: [kx + t / 2, w1 / 2 + 0.1, z], dydis: [t, w1 - 0.2, hs], medz: 'gipsas-baltas', kartoti: [[0, 0, 0], [0, W - w1 - 0.2, 0]] });
      elementai.push({ id: `dur-${id}`, rusis: 'durys', aukstas: id, sluoksnis: 'vidus', pos: [kx + t / 2, W / 2, z], dydis: [0.06, 1.0, 2.1], medz: 'medis-azuolas' });
    }
    return {
      v: 1, tipas: 'pavyzdys', param: p, pav: 'Paviljonas', sklypas: { kontura: staciakampis(-15, -15, L + 15, W + 20), ivaziavimai: [[L / 2, W + 20]] }, asys: { x, y },
      aukstai, branduoliai: [], zonos, elementai,
      fasadai: p.fasadas ? [{ id: 'f', nuo: 1, iki: p.aukstai, krastas: 'visi', sistema: 'stiklo-siena', modulis: [1.5, p.h], medz: 'stiklas-pilkas' }] : [],
      stogas: { rusis: 'plokscias', nuolydis: 2, medz: 'bitumas', param: { parapetas: 0.6 } }, vartotojo: {},
    };
  },
  tikrink: () => [],
};
