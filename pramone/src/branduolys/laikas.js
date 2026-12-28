// Laiko saugiklis: surinkimo metu (scripts/surink.mjs) į skaičiavimo ciklus įterpiama tik(). Kai modelis kuriamas per ilgai,
// tik() nutraukia darbą klaida, o sąsaja palieka ankstesnį pastatą. Už `suRiba` ribų tik() nieko nedaro.
let iki = Infinity, n = 0;
export class PerIlgai extends Error { constructor() { super('skaičiuojama per ilgai'); this.name = 'PerIlgai'; } }
export function tik() { if (!(++n & 255) && performance.now() > iki) throw new PerIlgai(); return true; }
export function suRiba(ms, fn) { const buvo = iki; iki = Math.min(buvo, performance.now() + ms); try { return fn(); } finally { iki = buvo; } }

/** Įterpia tik() į `while`, trijų dalių `for` ir funkcijų su skliaustais pradžią. Kodo eilučių nekeičia. */
export function iterpkTik(kodas, vardas = '__tik') {
  let s = kodas.replace(/\bwhile \(/g, `while (${vardas}(), `).replace(/=> \{(?!\s*['"]use )/g, `=> { ${vardas}();`), is = '', nuo = 0;
  for (const m of s.matchAll(/\bfor \(/g)) { // „for (a; b; c)“ – į sąlygą; „for (x of y)“ – kūne beveik visada yra kiti ciklai ar funkcijos
    let g = 1, i = m.index + m[0].length; for (; i < s.length && g; i++) { const c = s[i]; if ('([{'.includes(c)) g++; else if (')]}'.includes(c)) g--; else if (c === ';' && g === 1) break; }
    if (g !== 1 || s[i] !== ';' || i < nuo) continue; const tuscia = /^\s*;/.test(s.slice(i + 1)); is += `${s.slice(nuo, i + 1)} ${vardas}()${tuscia ? '' : ','}`; nuo = i + 1;
  }
  return is + s.slice(nuo);
}
