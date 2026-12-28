import { SISTEMOS, fasadoDalys } from './sistemos.js';
import { kupstoGeometrija } from '../aplinka/augalai.js';

export default (B) => {
  const kesas = {}, geometrija = (id) => (kesas[id] ||= kupstoGeometrija(B.THREE, +id.slice(-1) * 13 + 7));
  for (const [id, x] of Object.entries(SISTEMOS)) {
    B.registruokFasada(id, { pav: x.pav, kaina: x.kaina, U: x.U, uSaltinis: x.uSaltinis, param: x.param, medz: x.medz, modulis: x.modulis, numMedz: x.numMedz,
      sukurk: (krastas, fas) => fasadoDalys(id, krastas, fas).map(({ geomId, ...q }) => (geomId ? { ...q, geom: geometrija(geomId) } : q)) });
  }
  // lenkta oda (sukti ir smailėjantys pastatai) piešiama vienu elementu pačiame tipe; čia – tik kaina ir savybės
  B.registruokFasada('lenkta-oda', { pav: 'Lenkta stiklo oda', kaina: 'fas-lenkta-oda', U: 1.2, uSaltinis: SISTEMOS['stiklo-siena'].uSaltinis, param: [], sukurk: () => [] });
};
