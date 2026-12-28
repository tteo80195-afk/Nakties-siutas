// Įėjimas: prijungia tipus ir sritis, tada paleidžia sąsają.
import { tipai, logika, vaizdai, sasajos } from 'virtualu:prijungta';
import { registruokTipa } from '../tipai/registras.js';
import { B_LOGIKA } from '../branduolys/registrai.js';
import { B_VAIZDAS } from '../vaizdas/registrai.js';
import { prijunkNumatytus } from '../vaizdas/numatyta.js';
import { paleisk } from './programa.js';

const triktys = [];
const bandyk = (fn) => { try { fn(); } catch (e) { triktys.push(e); console.error('Nepavyko prijungti dalies:', e); } };
for (const t of tipai) bandyk(() => registruokTipa(t));
prijunkNumatytus();
for (const f of logika) bandyk(() => typeof f === 'function' && f(B_LOGIKA));
for (const f of vaizdai) bandyk(() => typeof f === 'function' && f(B_VAIZDAS));
for (const f of sasajos) bandyk(() => typeof f === 'function' && f(B_VAIZDAS));
paleisk(document.getElementById('app'), { triktys });
