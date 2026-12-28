// Loginė patikra be naršyklės: node scripts/patikra.mjs [tipas|visi] [kiek=200] [--pilnai]
// Tikrina visus šablonus ir atsitiktinius parametrus (tarp jų kraštutinius): klaidos, NaN, kabančios dalys, persidengimai, pakartojamumas, laikas.
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai, tipas } from '../src/tipai/registras.js';
import { sukurkModeli, reiksme } from '../src/branduolys/modelis.js';
import { isvesk } from '../src/branduolys/isvesk.js';
import { sekla } from '../src/branduolys/geom.js';
import { fileURLToPath } from 'node:url';

export function atsitiktinis(t, r) {
  const p = {};
  for (const a of t.parametrai) {
    const u = r();
    if (a.rusis === 'skaicius') {
      const min = a.min ?? 0, max = a.max ?? min + 100, z = a.zingsnis || 1, n = Math.floor((max - min) / z + 1e-9);
      p[a.id] = u < 0.08 ? min : u > 0.92 ? max : +(min + Math.round(r() * n) * z).toFixed(4);
    } else if (a.rusis === 'pasirinkimas') p[a.id] = reiksme(a.pasirinkimai[Math.min(a.pasirinkimai.length - 1, Math.floor(u * a.pasirinkimai.length))]);
    else p[a.id] = u > 0.5;
  }
  return p;
}
export function tikrinkTipa(id, kiek = 200, { seklos = 1 } = {}) {
  const t = tipas(id), r = sekla(seklos), kl = new Map(), S = { atvejai: 0, blogi: 0, maxMs: 0, ltMs: null, isp: new Map() };
  const vienas = (vardas, param) => {
    S.atvejai++; let rad;
    try {
      const t0 = performance.now(), m = sukurkModeli(id, param), ms = performance.now() - t0; if (ms > S.maxMs) { S.maxMs = ms; S.lt = vardas; }
      const D = isvesk(m); rad = D.radiniai;
      if (S.atvejai % 10 === 1 && JSON.stringify(sukurkModeli(id, param)) !== JSON.stringify(m)) rad = [...rad, { lygis: 'klaida', kodas: 'nepakartojama', tekstas: 'Tas pats įėjimas davė kitą modelį' }];
    } catch (e) { rad = [{ lygis: 'klaida', kodas: 'luzo', tekstas: String(e.stack || e).split('\n').slice(0, 3).join(' | ') }]; }
    const b = rad.filter((x) => x.lygis === 'klaida'); if (b.length) S.blogi++;
    for (const x of rad) { const M = x.lygis === 'klaida' ? kl : x.lygis === 'ispejimas' ? S.isp : null; if (!M) continue; const q = M.get(x.kodas) || { n: 0, pvz: x.tekstas, param: vardas }; q.n++; M.set(x.kodas, q); }
  };
  for (const s of t.sablonai) vienas(`šablonas ${s.id}`, s.param);
  for (let i = 0; i < kiek; i++) { const p = atsitiktinis(t, r); vienas(JSON.stringify(p), p); }
  return { ...S, klaidos: kl };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { klaidos } = await pakrauk(); for (const k of klaidos) { console.log(`NEĮKELTA ${k.failas}: ${k.klaida.stack.split('\n').slice(0, 3).join(' | ')}`); process.exitCode = 1; }
  const [kas = 'visi', n = 200] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
  for (const t of visiTipai({ suPavyzdziu: true })) if (kas === 'visi' || kas === t.id) {
    const s = tikrinkTipa(t.id, +n); if (s.blogi) process.exitCode = 1;
    console.log(`${s.blogi ? 'BLOGAI' : 'GERAI '} ${t.id}: ${s.atvejai} atvejų, su klaidomis ${s.blogi}, šablonų ${t.sablonai.length}, ilgiausias kūrimas ${s.maxMs.toFixed(0)} ms`);
    for (const [k, q] of s.klaidos) console.log(`   klaida ${k} ×${q.n}: ${q.pvz}\n      ${q.param.slice(0, process.argv.includes('--pilnai') ? 4000 : 260)}`);
    for (const [k, q] of s.isp) console.log(`   įspėjimas ${k} ×${q.n}: ${q.pvz}`);
  }
}
