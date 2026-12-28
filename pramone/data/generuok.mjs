// data/*.json → src moduliai (naršyklei nereikia skaityti JSON). Paleisti: node data/generuok.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join, dirname } from 'node:path';
const R = dirname(fileURLToPath(import.meta.url)), sk = (f) => JSON.parse(readFileSync(join(R, f), 'utf8')), G = '// Generuota: node data/generuok.mjs – ranka netaisyti.\n';
// Klientui rodomas tekstas – be darbinių pastabų (kaip ieškota, kas neatsidarė). Pati abejonė lieka: „nepatikrinta“, „tikslinama“ ir `ok: 0`. Išsamiai – data/*.json.
export const klientui = (s) => s && String(s)
  .replace(/Lietuvos Respublikos valstybė \(lrvalstybe\.lt\), straipsnis/, 'Portalo lrvalstybe.lt (ne valstybės institucija) straipsnis')
  .replace(/ \(matytas tik paieškos ištraukoje\)/, '').replace(/ \((?:[a-z0-9-]+\.)+[a-z]{2,}(?:, (?:[a-z0-9-]+\.)+[a-z]{2,})*(?:, kitas)?\)/, '')
  .replace(/Akto teksto atidaryti nepavyko:[^.]*(?:\.[a-z][^.]*)*\./, 'Su akto tekstu nesutikrinta – nepatikrinta, tikslinama.').replace(/ \(ištrauktame tekste\)/, '')
  .replace(/iš projektų dokumentų ir paieškos ištraukų/, 'iš projektų dokumentų, nepatikrinta').replace(/neatidarytas\)/, 'nepatikrinta)').replace(/neatidaryta/, 'nepatikrinta')
  .replace(/kuriame tokios eilutės neradau/, 'kuriame tokia eilutė nerasta').replace(/neradau/, 'nerasta').replace(/todėl skaičiaus nerašau/, 'todėl skaičius nerodomas');
const akt = [], url = [], id = (a, x) => { let i = a.indexOf(x); if (i < 0) i = a.push(x) - 1; return i; };
const N = {}; for (const x of sk('normos-saltiniai.json')) N[x.kodas] = { d: x.dydis, vnt: x.vnt, t: klientui(x.reikalavimas), s: klientui(x.salyga) || '', a: id(akt, x.aktas), p: x.punktas, u: id(url, x.url), r: x.redakcija, ok: x.patikrinta ? 1 : 0, ...(x.pastaba ? { past: klientui(x.pastaba) } : {}) };
for (const f of ['pirtys_baseinai_wc', 'gaisrine_sauga', 'liftai']) for (const x of sk(`zinios/${f}.json`)) if (/^(PIRTIS|BASEIN|PARK-SPRINK|LIFT-HC|LIFT-INT)/.test(x.kodas)) N[x.kodas] = { d: x.reiksme, vnt: x.vienetas, t: klientui(x.taikymas), s: '', a: id(akt, x.saltinis), p: x.punktas, u: id(url, x.url), r: x.data, ok: x.patikrinta === 'taip' ? 1 : 0 };
writeFileSync(join(R, '../src/normos/saltiniai.js'), `${G}export const AKTAI = ${JSON.stringify(akt)};\nexport const URL = ${JSON.stringify(url)};\nexport const NORMOS = ${JSON.stringify(N)};\n`);
if (existsSync(join(R, 'kainos-saltiniai.json'))) { const K = {}; for (const x of sk('kainos-saltiniai.json')) K[x.kodas] = { pav: x.pav, kaina: x.kaina, min: x.min ?? null, max: x.max ?? null, vnt: x.vnt, pvm: x.pvm, salis: x.salis, metai: x.metai, trumpai: `${klientui(x.saltinis.replace(/, atidaryta [\d-]+/, ''))}${x.salis ? ` (${x.salis}, ${x.metai})` : ''}`, url: x.url, ok: x.patikrinta ? 1 : 0 };
  for (const x of sk('zinios/kainos.json')) if (x.reiksme != null) K[x.kodas] = { pav: klientui(x.taikymas), kaina: x.reiksme, vnt: x.vienetas, trumpai: klientui(x.saltinis), url: x.url, ok: x.patikrinta === 'taip' ? 1 : 0 };
  writeFileSync(join(R, '../src/kainos/saltiniai.js'), `${G}export const SALTINIAI = ${JSON.stringify(K)};\n`); }
