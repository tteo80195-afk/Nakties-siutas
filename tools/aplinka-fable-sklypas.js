/* Atnaujina FABLE bloką parts3d/i-sklypas-daiktai.js iš app/data/katalogas/fable-saltinis.json (kai FABLE šaka sulieta).
   Naudojimas: node tools/aplinka-fable-sklypas.js [kelias/į/fable-saltinis.json] */
const fs = require('fs'), path = require('path');
const src = process.argv[2] || path.join(__dirname, '..', 'app', 'data', 'katalogas', 'fable-saltinis.json');
const dst = path.join(__dirname, '..', 'parts3d', 'i-sklypas-daiktai.js');
const IDS = ['baseinas-lauko', 'grindys-terasine-lenta', 'pergola', 'lauko-virtuve', 'ev-ikrovimo-stotele', 'kubilas-lauko', 'lauzaviete', 'siltnamis', 'zaidimu-aikstele', 'robotas-vejapjove'];
const d = JSON.parse(fs.readFileSync(src, 'utf8')), out = {};
for (const e of d.irasai) if (IDS.includes(e.id)) out[e.id] = { n: e.pavadinimas, k: [e.kainos.ekonominis, e.kainos.vidutinis, e.kainos.premium], v: e.variantai.map((v) => [v.pavadinimas, v.spalva, v.spalva2 || null]), m: (e.modelis || {}).matmenys_m || null, u: e.vienetas };
const miss = IDS.filter((i) => !out[i]); if (miss.length) { console.error('trūksta: ' + miss.join(', ')); process.exit(1); }
let s = fs.readFileSync(dst, 'utf8');
s = s.replace(/const FABLE = \{.*\};\n/, 'const FABLE = ' + JSON.stringify(out) + ';\n');
fs.writeFileSync(dst, s); console.log('FABLE blokas atnaujintas (' + IDS.length + ' įrašų)');
