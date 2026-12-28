#!/usr/bin/env node
/* KOKYBĖ (e1228): ar PASKELBTAS artefaktas yra tas pats kaip surinktas kodas. Skelbiant tik pakeistus failus, seni lieka serveryje ir niekas to nemato
   (2026-12-28: 19 data/katalogas/*-variantai.json pasenę, 1 661 katalogo įrašo trūko).
   Paleidimas: node tools/surinkti.js app <dist>; artefakto list_files atsakymą (JSON su files[].path, sha256) įrašyti į failą;
   node tests/kokybe-artefaktas.js <sarasas.json> <dist> */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [listFile, dist] = process.argv.slice(2);
if (!listFile || !dist) { console.error('naudojimas: node tests/kokybe-artefaktas.js <sarasas.json> <dist>'); process.exit(2); }
const raw = fs.readFileSync(listFile, 'utf8'), pub = new Map(JSON.parse(raw.slice(raw.indexOf('{'))).files.map((f) => [f.path, f.sha256]));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(dist, path.join(d, e.name))]));
const local = walk(dist);
// nepublikuojami tyčia: atskiros šablonų miniatiūros (yra lapai), bandomasis puslapis, variantai-data (programa katalogą ima iš data/katalogas)
const SKIP = /^(img\/sablonai\/(?!lapas-)[^/]+\.jpg|test3d\.html|js\/variantai-data\/[^/]+\.js)$/;
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(dist, p))).digest('hex');
const need = local.filter((p) => !SKIP.test(p));
const missing = need.filter((p) => !pub.has(p)), stale = need.filter((p) => pub.has(p) && pub.get(p) && pub.get(p) !== sha(p));
const extra = [...pub.keys()].filter((p) => !local.includes(p));
console.log(`artefakte ${pub.size} failų, rinkinyje reikalingų ${need.length}`);
console.log(`trūksta ${missing.length}${missing.length ? ': ' + missing.slice(0, 10).join(', ') : ''}`);
console.log(`pasenę ${stale.length}${stale.length ? ': ' + stale.join(', ') : ''}`);
if (extra.length) console.log(`tik artefakte (seni likučiai, ne klaida) ${extra.length}: ${extra.slice(0, 5).join(', ')}`);
const ok = !missing.length && !stale.length;
console.log(`KOKYBE-ARTEFAKTAS: ${ok ? 'OK' : 'NEPRAĖJO'}`);
process.exit(ok ? 0 : 1);
