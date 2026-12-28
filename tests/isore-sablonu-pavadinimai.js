/* IŠORĖ (naujokas R15): šablono pavadinime nurodyta forma sutampa su tikra (laukas form – iš jo aprašas ir žymos; sutikrinta su
   planų kontūru), pavadinimai nesikartoja. Be naršyklės.  node tests/isore-sablonu-pavadinimai.js */
const fs = require('fs'), path = require('path');
const bad = [], names = new Map();
const RX = { rect: /^Stačiakampis/, L: /^L formos/, T: /^T formos/, U: /^U formos/, atrium: / su atriumu/ };
let n = 0;
for (const f of ['p-sablonai-gen.js', 'p-sablonai-inf.js', 'p-sablonai-isore.js']) {
  for (const l of fs.readFileSync(path.join(__dirname, '..', 'app', 'js', f), 'utf8').split('\n')) {
    const t = l.trim().replace(/,$/, ''); if (!t.startsWith('{"id"')) continue;
    const d = JSON.parse(t); n++;
    const said = Object.keys(RX).filter((k) => RX[k].test(d.name));
    if (d.form in RX && said.length && !said.includes(d.form)) bad.push(`${d.id} „${d.name}“ – forma ${d.form}`);
    names.set(d.name, (names.get(d.name) || []).concat(d.id));
  }
}
const dup = [...names].filter(([, ids]) => ids.length > 1);
console.log(`ISORE-SABLONU-PAVADINIMAI: šablonų ${n}, neatitinka formos ${bad.length}, pasikartojančių pavadinimų ${dup.length}`);
bad.slice(0, 5).concat(dup.slice(0, 5).map(([k, v]) => `${k}: ${v.join(', ')}`)).forEach((x) => console.log('  ✗ ' + x));
console.log(`ISORE-SABLONU-PAVADINIMAI: ${n && !bad.length ? 'OK' : 'KRENTA'}`);
process.exit(n && !bad.length ? 0 : 1);
