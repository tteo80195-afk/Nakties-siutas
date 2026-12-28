// Visų šablonų klaidos ir įspėjimai vienoje vietoje, su tuo, kas dabar sulieta: node scripts/suvestine.mjs [tipas…]
import { pakrauk } from '../src/branduolys/pakrauk.js';
import { visiTipai } from '../src/tipai/registras.js';
import { sukurkModeli } from '../src/branduolys/modelis.js';
import { isvesk } from '../src/branduolys/isvesk.js';
await pakrauk(); const tik = process.argv.slice(2); let n = 0, kl = 0, per = 0;
for (const t of visiTipai()) if (!tik.length || tik.includes(t.id)) for (const s of t.sablonai) {
  const b = isvesk(sukurkModeli(t.id, s.param || {})).radiniai.filter((r) => r.lygis !== 'info'); n++; kl += b.filter((r) => r.lygis === 'klaida').length;
  if (b.some((r) => /išnaudojimas (1\d\d|[2-9]\d\d|\d{4,}) %/.test(r.tekstas) && !/išnaudojimas 100 %/.test(r.tekstas))) per++;
  if (b.length) console.log(`${t.id}/${s.id}\n${b.map((r) => `  ${r.lygis}: ${r.tekstas}`).join('\n')}`);
}
console.log(`Šablonų ${n}, klaidų ${kl}, šablonų su > 100 % dalimis ${per}`);
