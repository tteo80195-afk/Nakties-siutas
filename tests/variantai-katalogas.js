/* VARIANTAI: įrašytas katalogas (data/katalogas/*.json) – schema, unikalūs id, indeksas, licencijų/šaltinių taisyklės. */
'use strict';
const fs = require('fs'), path = require('path');
const { validate } = require('../tools/json-schema-lite.js');
const L = require('../tools/variantai-lib.js');
const D = path.join(__dirname, '../data/katalogas');
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; if (bad < 30) console.log('KLAIDA: ' + m); } };
const schema = JSON.parse(fs.readFileSync(path.join(D, 'schema.json'), 'utf8'));
const failai = fs.readdirSync(D).filter((f) => f.endsWith('.json') && !['schema.json', 'indeksas.json', 'import-ataskaita.json', 'medziagos-papildomos.json'].includes(f));
ok(failai.length > 0, 'nėra katalogo failų');
const ids = new Set(); let viso = 0;
failai.forEach((f) => {
  const j = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
  const e = validate(schema, j);
  ok(e.length === 0, f + ': schema – ' + e.slice(0, 2).join(' | '));
  ok(f.replace(/(-variantai)?\.json$/, '') === j.kategorija, f + ': kategorija ≠ failo vardas');
  j.irasai.forEach((r) => {
    viso++;
    ok(!ids.has(r.id), f + ': pasikartoja id ' + r.id); ids.add(r.id);
    ok(r.kategorija === j.kategorija, f + ' ' + r.id + ': kategorija');
    ok(r.id.startsWith(r.saltinis.tipas === 'informatorius' ? 'PK-' : 'PV-'), f + ' ' + r.id + ': id priešdėlis ≠ šaltinio tipas');
    ok(r.id.slice(3, 6) === L.PREFIKSAS[r.kategorija] || r.id.slice(3, 7) === L.PREFIKSAS[r.kategorija], f + ' ' + r.id + ': kategorijos kodas');
    ok(r.kaina.tipas !== 'rinka' || (typeof r.kaina.eur === 'number' && r.kaina.eur > 0), f + ' ' + r.id + ': rinkos kaina turi būti > 0');
    ok(r.kaina.tipas !== 'nera' || (r.kaina.eur == null && r.kainosLygis == null && r.ispejimai.includes('nera-kainos') || r.saltinis.tipas === 'procedurinis'), f + ' ' + r.id + ': „nėra kainos“ be įspėjimo');
    ok(r.saltinis.tipas !== 'informatorius' || r.kaina.tipas !== 'prielaida', f + ' ' + r.id + ': informatoriaus kaina negali būti prielaida');
    ok(r.saltinis.tipas !== 'informatorius' || r.vizualas.pbr == null, f + ' ' + r.id + ': parduotuvės produktas be PBR (vaizdas procedūrinis)');
    ok(r.saltinis.tipas !== 'informatorius' || !r.saltinis.nuoroda || /^https?:\/\//.test(r.saltinis.nuoroda), f + ' ' + r.id + ': nuoroda');
    ok(!/\b(todo|fixme)\b/i.test(JSON.stringify(r)), f + ' ' + r.id + ': kūrėjų žyma tekste');
  });
});
const idx = JSON.parse(fs.readFileSync(path.join(D, 'indeksas.json'), 'utf8'));
ok(idx.failai.length === failai.length && idx.failai.every((x) => failai.includes(x.failas)), 'indeksas nesutampa su failais');
idx.failai.forEach((x) => { const j = JSON.parse(fs.readFileSync(path.join(D, x.failas), 'utf8')); ok(j.irasai.length === x.irasai, 'indeksas: ' + x.failas + ' įrašų skaičius'); });
/* programos duomenų paketai (app/js/variantai-data/*.js) = data/katalogas */
const sp = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '../tools/variantai-bundle.js'), '--check'], { encoding: 'utf8' });
ok(sp.status === 0, 'app/js/variantai-data pasenęs – node tools/variantai-bundle.js', (sp.stderr || '').split('\n').slice(0, 3).join(' | '));
console.log(bad ? 'VARIANTAI katalogas: ' + bad + ' klaidų' : 'VARIANTAI katalogas: OK (' + viso + ' įrašų, ' + failai.length + ' failų)');
process.exit(bad ? 1 : 0);
