/* VARIANTAI: importo logika su sintetiniais CSV (be tinklo, be repozitorijos duomenų): trūkstami laukai, dublikatai, senos kainos,
   id stabilumas, kainų lygiai, CSV kabutės. */
'use strict';
const L = require('../tools/variantai-lib.js');
const { validate } = require('../tools/json-schema-lite.js');
const fs = require('fs'), path = require('path');
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('KLAIDA: ' + m); } };
const H = 'sritis;kategorija;pavadinimas;gamintojas;serija;matmenys (mm);spalva/variantai;medžiaga;kaina €;vienetas;nuoroda;data;patikrinta (taip/ne)';
const row = (kat, pav, dim, sp, kaina, vnt, url, data, pat, gam) => ['Langai', kat, pav, gam || 'G', '', dim, sp, 'PVC', kaina, vnt, url, data, pat].join(';');

/* 1. CSV: kabutės, kabliataškis kabutėse, dviguba kabutė */
const c = L.parseCsv('a;b;c\n"x;y";"he said ""hi""";3\r\n1;2;3\n', ';');
ok(c.length === 3 && c[1][0] === 'x;y' && c[1][1] === 'he said "hi"' && c[2][2] === '3', 'CSV kabutės');
ok(L.parseCsv('\uFEFFa,b\n1,2', ',')[0][0] === 'a', 'BOM nuimamas');

/* 2. laukai */
ok(L.parseNum('85,00') === 85 && L.parseNum('1.39') === 1.39 && L.parseNum('') === null && L.parseNum('kaina nerodyta') === null, 'parseNum');
ok(L.parseDate('2026-12-20 (saugota kopija)').neaiski === true && L.parseDate('2026-12-20').neaiski === false && L.parseDate('2026 (n/d)').data === null && L.parseDate('2026-02-31').data === null, 'parseDate');
ok(L.parseUnit('€/m² (Ermitažas)').vienetas === 'm²' && L.parseUnit('€/2 vnt. komplektą (Varle)').vienetas === 'kompl. (2 vnt.)' && L.parseUnit('EUR/vnt').vienetas === 'vnt.' && L.parseUnit('kaina nerodyta').vienetas === null, 'parseUnit');
ok(JSON.stringify(L.parseDims('1200×1500×82').mm) === '[1200,1500,82]' && L.parseDims('') === null && !L.parseDims('be matmenų').mm, 'parseDims');
ok(L.spalvaHex('antracito (RAL 7016)') === '#3a3d41' && L.spalvaHex('x #AABBCC') === '#aabbcc' && L.spalvaHex('') === null, 'spalvaHex');

/* 3. importas: trūkstami laukai, dublikatai, senumas */
const eil = [H];
for (let i = 0; i < 12; i++) eil.push(row('PVC langas', 'PVC langas ' + (500 + i * 100) + '×' + (600 + i * 100), (500 + i * 100) + '×' + (600 + i * 100), 'balta', String(80 + i * 20).replace('.', ',') + ',00', '€/vnt.', 'https://pigu.lt/a' + i, '2026-12-19', 'taip'));
eil.push(row('PVC langas', 'PVC langas 500×600', '500×600', 'balta', '81,00', '€/vnt.', 'https://pigu.lt/a0', '2026-12-10', 'taip'));      // dublikatas (senesnė data)
eil.push(row('PVC langas', 'Be kainos', '900×900', 'balta', '', '', 'https://pigu.lt/x', '2026-12-19', 'taip'));                            // nėra kainos
eil.push(row('PVC langas', 'Sena kaina', '800×800', 'balta', '99,00', '€/vnt.', 'https://pigu.lt/y', '2026-06-01', 'ne'));                // sena + nepatikrinta
eil.push(row('PVC langas', 'Be nuorodos ir datos', '', 'balta', '90,00', '€/vnt.', '', '', 'taip'));                                         // trūksta nuorodos/datos/matmenų
eil.push(row('PVC langas', 'X', '', '', '1', '', '', '', ''));                                                                              // per trumpas pavadinimas – praleidžiama
const R = L.importuok({ 'langai.csv': eil.join('\n') }, { now: '2026-12-21' });
const lang = R.kategorijos.langai;
ok(lang && lang.length === 15, 'importuota 15 (12 + be kainos + sena + be nuorodos), yra ' + (lang && lang.length));
ok(R.ataskaita.dublikatai === 1, 'dublikatų 1, yra ' + R.ataskaita.dublikatai);
ok(R.ataskaita.failai['langai.csv'].praleista === 1, 'praleista 1 (per trumpas pavadinimas)');
const pagal = (p) => lang.find((x) => x.pavadinimas === p);
ok(pagal('Be kainos').ispejimai.includes('nera-kainos') && pagal('Be kainos').kaina.tipas === 'nera' && pagal('Be kainos').kaina.eur === null && pagal('Be kainos').kainosLygis === null, 'nėra kainos → tipas nera, be lygio');
ok(pagal('Sena kaina').ispejimai.includes('kaina-sena') && pagal('Sena kaina').ispejimai.includes('nepatikrinta'), 'sena (>90 d.) ir nepatikrinta pažymėta');
const be = pagal('Be nuorodos ir datos');
ok(be.ispejimai.includes('nera-nuorodos') && be.ispejimai.includes('nera-datos') && be.ispejimai.includes('nera-matmenu'), 'trūkstami laukai pažymėti');
const dup = lang.filter((x) => x.pavadinimas === 'PVC langas 500×600');
ok(dup.length === 1 && dup[0].saltinis.data === '2026-12-19' && dup[0].ispejimai.includes('dublikatas-pasalintas'), 'dublikatas – paliekama naujausia');
ok(!pagal('PVC langas 500×600').ispejimai.includes('kaina-sena'), 'šviežia kaina nepažymėta sena');
ok(lang.every((x) => x.kainosLygis == null || [1, 2, 3].includes(x.kainosLygis)) && lang.some((x) => x.kainosLygis === 1) && lang.some((x) => x.kainosLygis === 3), 'lygiai 1–3 priskirti');
const l1 = lang.filter((x) => x.kainosLygis === 1), l3 = lang.filter((x) => x.kainosLygis === 3);
ok(Math.max(...l1.map((x) => x.kaina.eur)) < Math.min(...l3.map((x) => x.kaina.eur)), 'lygis 1 pigesnis už lygį 3');

/* 4. senumas keičiasi su „now“; id stabilūs */
const R2 = L.importuok({ 'langai.csv': eil.join('\n') }, { now: '2027-06-01' });
ok(R2.kategorijos.langai.filter((x) => x.saltinis.data).every((x) => x.ispejimai.includes('kaina-sena')), 'po 5 mėn. visos datuotos kainos senos');
ok(L.importuok({ 'medziagos.csv': 'grupe,medziaga,specifikacija,vienetas,kaina_su_pvm,kaina_be_pvm,min,max,saltinis,nuoroda,data,patikrinta,pastaba\nBlokeliai,Blokelis,10 cm,EUR/vnt,1.39,1.1,1,2,x,paslaugos.lt (nuoroda neissaugota),2026-12-20,taip,' }, { now: '2026-12-21' }).kategorijos.medziagos[0].ispejimai.includes('nera-nuorodos'), 'ne-URL nuoroda → nera-nuorodos');
ok(R.kategorijos.langai.map((x) => x.id).join() === R2.kategorijos.langai.map((x) => x.id).join(), 'id nepriklauso nuo importo datos');
ok(new Set(lang.map((x) => x.id)).size === lang.length, 'id unikalūs');
ok(L.arSena(pagal('Sena kaina'), '2026-12-21') && !L.arSena(pagal('PVC langas 600×700'), '2026-12-21'), 'arSena (runtime)');

/* 5. visi įrašai atitinka schemą */
const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/katalogas/schema.json'), 'utf8'));
const e = validate(schema, { versija: 1, kategorija: 'langai', irasai: lang });
ok(e.length === 0, 'schema: ' + e.slice(0, 3).join(' | '));
ok(validate(schema, { versija: 1, kategorija: 'langai', irasai: [{ id: 'blogas' }] }).length > 0, 'schema atmeta blogą įrašą');

console.log(bad ? 'VARIANTAI importas: ' + bad + ' klaidų' : 'VARIANTAI importas: OK');
process.exit(bad ? 1 : 0);
