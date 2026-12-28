// Kur dingsta laikas: node scripts/greitis.mjs [tipas] – sukurk / D dalys / patikra, ms (mediana iš 5)
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { sukurkModeli } from '../src/branduolys/modelis.js';
import { isvesk, papildykRadiniais } from '../src/branduolys/isvesk.js';
await pakrauk(); const med = (fn) => { const L = []; for (let i = 0; i < 5; i++) { const t = performance.now(); fn(); L.push(performance.now() - t); } return L.sort((a, b) => a - b)[2]; };
for (const t of visiTipai({ suPavyzdziu: true })) if (!process.argv[2] || t.id === process.argv[2]) for (const s of t.sablonai) {
  // kiekvienam matavimui – naujas modelis, nes sritys savo skaičiavimus laiko atmintyje pagal modelį
  const m = sukurkModeli(t.id, s.param), V = Array.from({ length: 5 }, () => sukurkModeli(t.id, s.param)), DD = []; let i = 0, j = 0;
  const a = med(() => sukurkModeli(t.id, s.param)), b = med(() => DD.push(isvesk(V[i++], { patikra: false }))), c = med(() => papildykRadiniais(V[j], DD[j++]));
  console.log(`${`${t.id}/${s.id}`.padEnd(32)} sukurk ${a.toFixed(0).padStart(4)}  D ${b.toFixed(0).padStart(4)}  patikra ${c.toFixed(0).padStart(4)}  elementų ${m.elementai.length}, dalių ${m.elementai.reduce((q, e) => q + (e.kartoti?.length || 1), 0)}`);
}
