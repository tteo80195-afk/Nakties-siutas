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

/* 4b. formatai pagal antraštę, ne pagal failo vardą (informatoriai prideda naujų failų) */
ok(L.formatas(H.split(';')) === 'A' && L.formatas('grupe,medziaga,specifikacija,vienetas,kaina_su_pvm,nuoroda'.split(',')) === 'M' && L.formatas('darbas,vienetas,kaina_su_pvm'.split(',')) === null && L.formatas('id;pavadinimas;saltinis'.split(';')) === null, 'formatas(): A / M / ne prekės');
const B = 'kategorija,gamintojas,modelis,tipas,matmenys_galia,spalvos_variantai,kaina_su_pvm,lojalumo_kaina,vienetas,kaina_uz_m2_su_pvm,montavimas,segmentas,parduotuve,nuoroda,data,patikrinta,pastaba\n' +
  'aplinka,Betono Mozaika,Prizma 5,grindinio trinkele,20x10x5 cm,pilka,0.24,0.19,EUR/vnt,12.00,"klojimas nuo 15 EUR/m2, vienas teikejas",pigus,Senukai,https://x.lt/a,2026-12-21,dalinai,pastaba\n' +
  'aplinka,Betono Mozaika,Prizma 5,grindinio trinkele,20x10x5 cm,raudona,0.29,0.23,EUR/vnt,14.50,,pigus,Senukai,https://x.lt/b,2026-12-21,taip,';
const RB = L.importuok({ 'nauja-lentele.csv': B, 'darbai.csv': 'sritis,darbas,vienetas\nx,y,z' }, { now: '2026-12-21' });
ok(RB.kategorijos.aplinka && RB.kategorijos.aplinka.length === 2 && RB.ataskaita.dublikatai === 0, 'B formatas: dvi spalvos nelaikomos dublikatais');
ok(RB.kategorijos.aplinka[0].kaina.vienetas === 'vnt.' && RB.kategorijos.aplinka.every((x) => x.kaina.eur > 0) && RB.ataskaita.praleistiFailai.includes('darbai.csv'), 'B formatas: vienetas, kaina; ne prekių failas praleistas');
const san = L.importuok({ 'santechnika.csv': H + '\nSantechnika;Praustuvas;Praustuvas Creya 60;Creya;;600×450;balta;keramika;59,00;€/vnt.;https://e.lt/p;2026-12-21;taip\nVirtuvė;Virtuvės spintelė;Spintelė X;Y;;;chromas;;39,00;€/vnt.;https://e.lt/q;2026-12-21;taip\nSienų apdaila;Sienų dažai;Dažai Z 2,5 l;Z;;;balta;;19,00;€/vnt.;https://e.lt/r;2026-12-21;taip\nLubos;Lubų dažai;Lubų dažai 5 l;Z;;;balta;;21,00;€/vnt.;https://e.lt/s;2026-12-21;taip' }, { now: '2026-12-21' });
ok(['vonios', 'virtuves', 'sienos', 'lubos'].every((k) => san.kategorijos[k] && san.kategorijos[k].length === 1), 'kategorija pagal stulpelį „sritis“, ne failo vardą', Object.keys(san.kategorijos));

/* 4c. priedai – atskiros kategorijos (kad langų / laiptų / vonių / virtuvių sąraše matytųsi gaminiai) */
const pr = L.importuok({ 'p.csv': H + '\nLangai;Medinė palangė (ąžuolas);Palangė 200;G;;2000×200;ąžuolas;;50,00;€/vnt.;https://a.lt/1;2026-12-21;taip\nLangai;PVC langas;PVC langas 900×1200;G;;900×1200;balta;;120,00;€/vnt.;https://a.lt/2;2026-12-21;taip\nApdaila;Laiptų pakopa (mediena);Pakopa 1000;G;;1000×300;ąžuolas;;25,00;€/vnt.;https://a.lt/3;2026-12-21;taip\nApdaila;Sraigtiniai laiptai (komplektas);Sraigtiniai 140;G;;1400;juoda;;900,00;€/kompl.;https://a.lt/4;2026-12-21;taip\nSantechnika;Praustuvo maišytuvas;Maišytuvas A;G;;;chromas;;60,00;€/vnt.;https://a.lt/5;2026-12-21;taip\nVirtuvė;Virtuvinis maišytuvas;Maišytuvas B;G;;;chromas;;70,00;€/vnt.;https://a.lt/6;2026-12-21;taip\nBaldai;Virtuvės technika: Orkaitė;Orkaitė C;G;;;juoda;;300,00;€/vnt.;https://a.lt/7;2026-12-21;taip' }, { now: '2026-12-21' }).kategorijos;
ok(pr['langai'] && pr['langai'].length === 1 && pr['langu-priedai'].length === 1 && pr['laiptai'].length === 1 && pr['laiptu-priedai'].length === 1 && pr['vonios-priedai'].length === 1 && pr['virtuves-priedai'].length === 2, 'priedai atskirose kategorijose', Object.fromEntries(Object.entries(pr).map(([k, v]) => [k, v.length])));

/* 5. visi įrašai atitinka schemą */
const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/katalogas/schema.json'), 'utf8'));
const e = validate(schema, { versija: 1, kategorija: 'langai', irasai: lang });
ok(e.length === 0, 'schema: ' + e.slice(0, 3).join(' | '));
ok(validate(schema, { versija: 1, kategorija: 'langai', irasai: [{ id: 'blogas' }] }).length > 0, 'schema atmeta blogą įrašą');

console.log(bad ? 'VARIANTAI importas: ' + bad + ' klaidų' : 'VARIANTAI importas: OK');
process.exit(bad ? 1 : 0);
