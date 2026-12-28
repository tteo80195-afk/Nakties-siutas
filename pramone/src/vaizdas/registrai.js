// Vaizdo registrai: modeliai, fasadai, aplinka. Tas pats raktas registruotas vėliau – pakeičia ankstesnį.
import * as THREE from 'three';
import { registruokMedziaga, M } from './medziagos.js';
import { B_LOGIKA } from '../branduolys/registrai.js';
const modeliai = new Map(), fasadai = new Map(), aplinkos = new Map();
export const registruokModeli = (k, fn) => modeliai.set(k, fn);
export const registruokFasada = (k, a) => fasadai.set(k, a);
export const registruokAplinka = (k, a) => aplinkos.set(k, a);
export const modelisPagal = (k) => modeliai.get(k);
export const fasadasPagal = (k) => fasadai.get(k);
export const aplinkaPagal = (k) => aplinkos.get(k);
export const visosAplinkos = () => [...aplinkos.entries()].map(([id, a]) => ({ id, ...a }));
export const visiFasadai = () => [...fasadai.entries()].map(([id, a]) => ({ id, ...a }));
export const visiModeliai = () => [...modeliai.keys()];
export const B_VAIZDAS = { ...B_LOGIKA, THREE, M, registruokModeli, registruokFasada, registruokAplinka, registruokMedziaga };
