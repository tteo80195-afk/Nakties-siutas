import { SISTEMOS, fasadoDalys } from './sistemos.js';
import { MEDZIAGOS } from '../medziagos/duomenys.js';
import { kupstoGeometrija } from '../aplinka/augalai.js';

/** Stiklo lakštas vienetinėje dėžėje (kaip DEZE: apačia y=0). uv žymi, kuri pusė lauko – žr. medziagos/seideris.js. */
export function stikloGeometrija(THREE) {
  const g = new THREE.BufferGeometry(), P = [], N = [], U = [];
  const q = (pp, n, u0) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...pp[i]); N.push(...n); U.push(u0 + [0.01, 0.99, 0.99, 0.01][i], [0, 0, 1, 1][i]); } };
  q([[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5]], [0, 0, 1], 0); q([[0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5]], [0, 0, -1], 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}
const LANGAS = new Set(Object.keys(MEDZIAGOS).filter((k) => MEDZIAGOS[k].rastas === 'langas'));

export default (B) => {
  const kesas = {}, geometrija = (id) => (kesas[id] ||= id === 'stiklas' ? stikloGeometrija(B.THREE) : kupstoGeometrija(B.THREE, +id.slice(-1) * 13 + 7));
  for (const [id, x] of Object.entries(SISTEMOS)) {
    B.registruokFasada(id, { pav: x.pav, kaina: x.kaina, U: x.U, uSaltinis: x.uSaltinis, param: x.param, medz: x.medz, modulis: x.modulis, numMedz: x.numMedz,
      sukurk: (krastas, fas) => fasadoDalys(id, krastas, fas).map(({ geomId, ...q }) => { const g = geomId || (LANGAS.has(q.medz) && 'stiklas'); return g ? { ...q, geom: geometrija(g), mastelis: q.dydis } : q; }) });
  }
  // lenkta oda (sukti ir smailėjantys pastatai) piešiama vienu elementu pačiame tipe; čia – tik kaina ir savybės
  B.registruokFasada('lenkta-oda', { pav: 'Lenkta stiklo oda', kaina: 'fas-lenkta-oda', U: 1.2, uSaltinis: SISTEMOS['stiklo-siena'].uSaltinis, param: [], sukurk: () => [] });
};
