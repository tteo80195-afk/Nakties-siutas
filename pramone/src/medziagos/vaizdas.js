import { MEDZIAGOS } from './duomenys.js';
import { bendri } from '../vaizdas/medziagos.js';
import { seiderioParametrai } from './seideris.js';

/** Bendras branduolio vakaro stipris (0 – diena, 1 – vakaras). */
export const VAKARAS = bendri.uVakaras;

/** Pilni MeshPhysicalMaterial parametrai vienai medžiagai. */
export function pilnaMedziaga(id) {
  const d = MEDZIAGOS[id]; if (!d) return null;
  const { pav, grupe, rastas, f0, artiAlfa, ...likes } = d;
  const p = { ...likes, ...seiderioParametrai(d, VAKARAS) };
  if (rastas === 'langas') Object.assign(p, { stiklas: true, langai: false, transparent: true, depthWrite: true, side: 0 });
  if (rastas === 'skaidrus') Object.assign(p, { stiklas: true, langai: false, transparent: true, depthWrite: false });
  return p;
}

export default (B) => { for (const id of Object.keys(MEDZIAGOS)) B.registruokMedziaga(id, pilnaMedziaga(id)); };
