/* Namo konfigūratorius – STATYB 9 ratas: KOKYBĖS KONTROLĖ STATYBOJE (tik statybininko versijoje).
   Kiekvienam grafiko etapui – patikros punktai, kuriuos verta atlikti prieš kitą darbą (kol dar matyti ir galima taisyti):
   ką tikrinti, kada, kas tikrina (siūloma) ir kokius dokumentus ar nuotraukas išsaugoti. Punktą galima pažymėti „atlikta“
   (su data ir pastaba), sąrašą – atsisiųsti PDF ar CSV (sukuriama naršyklėje, be išorinių paslaugų).
   Tai kontrolinis sąrašas, o ne teisinė išvada ir ne techninės priežiūros pakaitalas – „pasitarkite su technine priežiūra“.
   Etapai ir datos – iš to paties grafiko kaip darbų žiniaraštis ir statybos eiga (N.Statyb.progress → N.Schedule.simulate; čia tik skaitoma).
   Duomenys: p.statyb.qc = { punktoId: { d: 'YYYY-MM-DD', n: 'pastaba' } } (d – atlikimo data; be d – neatlikta). Sąmatos, energijos ir golden nekeičia.
   API: N.Statyb.qc(p), qcSet(p, id, atlikta, data?), qcNote(p, id, tekstas), qcCSV(p), qcPdf(p), QC_ROLES, QC_ITEMS. */
(function (root) {
  'use strict';
  const N = (root.N = root.N || {});
  const S = (N.Statyb = N.Statyb || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dstr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : typeof c === 'string' ? N.Statyb.tr(c) : c).replace(/"/g, '""') + '"').join(';')).join('\r\n') + '\r\n';
  const REVIEW = 'Neperžiūrėta specialisto – tik pagalbinė priemonė.';
  const ADVICE = REVIEW + ' Kontrolinis sąrašas – ne teisinė išvada ir ne statybos techninės priežiūros pakaitalas. Kurie punktai, aktai ir bandymai privalomi jūsų statybai – pasitarkite su technine priežiūra.';

  const ROLES = { sv: 'statybos vadovas', tp: 'techninė priežiūra', ko: 'konstruktorius', ge: 'geodezininkas', uz: 'užsakovas', in: 'sistemos rangovas', ma: 'matavimų specialistas', op: 'tinklų operatorius' };
  const q = (id, text, when, who, ev, cond) => ({ id, text, when, who: who.split(' '), ev, cond: cond || null });
  /* Punktai pagal grafiko etapo rūšį (K: schedule-data anim.kind). cond – kada punktas taikomas (žr. ctx). */
  const ITEMS = {
    prep: [
      q('prep-asys', 'Pastato ašys ir aukščių atžymos nužymėtos pagal projektą', 'prieš kasimą', 'ge sv', 'nužymėjimo schema, nuotraukos su atžymomis'),
      q('prep-tinklai', 'Esami požeminiai tinklai (elektra, dujos, vanduo, ryšiai) pažymėti vietoje', 'prieš kasimą', 'sv op', 'tinklų schema, operatorių suderinimai'),
      q('prep-dugnas', 'Iškasos dugnas sausas, neperkastas ir neišpurentas; augalinis gruntas nuimtas', 'prieš pamatų pagrindą', 'sv tp', 'nuotraukos'),
      q('prep-gruntas', 'Gruntas iškasoje atitinka geologinių tyrimų prielaidas (nėra durpių, piltinio grunto, vandens)', 'prieš pamatus', 'ko tp', 'nuotraukos, įrašas statybos darbų žurnale'),
    ],
    found: [
      q('found-klojiniai', 'Klojinių ašys, matmenys ir viršaus aukštis pagal projektą', 'prieš betonavimą', 'sv tp', 'nuotraukos su matavimo juosta'),
      q('found-armatura', 'Armatūra: skersmenys, žingsnis, užlaidos ir apsauginis betono sluoksnis (fiksatoriai iš apačios ir šonų)', 'prieš betonavimą', 'tp ko', 'paslėptų darbų aktas, nuotraukos su liniuote'),
      q('found-idetines', 'Įvadų angos ir įdėtinės detalės (vanduo, nuotekos, elektra, įžeminimo kontūras) pagal projektą', 'prieš betonavimą', 'sv in', 'nuotraukos, schema su matmenimis'),
      q('found-betonas', 'Betono klasė pagal projektą; pristatymo dokumentai išsaugoti', 'betonuojant', 'sv tp', 'važtaraščiai, eksploatacinių savybių deklaracija'),
      q('found-prieziura', 'Betonas prižiūrimas (drėkinimas, apsauga nuo šalčio ir saulės); klojiniai nuimami tik pasiekus stiprį', 'po betonavimo', 'sv', 'įrašai statybos darbų žurnale'),
      q('found-hidro', 'Hidroizoliacija ištisinė ir nepažeista: horizontali po sienomis ir vertikali cokolio', 'prieš mūrijant ir užpilant gruntu', 'tp', 'paslėptų darbų aktas, nuotraukos'),
      q('found-siltinimas', 'Pamatų ir cokolio šiltinimas priklijuotas be tarpų, siūlės perrištos', 'prieš užpilant gruntu', 'tp', 'nuotraukos'),
      q('found-rusys', 'Rūsio sienų hidroizoliacija, drenažinė membrana ir drenažas įrengti ir apžiūrėti', 'prieš užpilant gruntu', 'tp ko', 'paslėptų darbų aktas, nuotraukos', 'base'),
      q('found-uzpylimas', 'Užpilama sluoksniais ir tankinama; grindų pagrindas sutankintas', 'prieš grindų pagrindo sluoksnius', 'sv tp', 'nuotraukos, tankinimo įrašai'),
      q('found-kontrole', 'Pamatų ašys ir aukščiai patikrinti kontroline nuotrauka', 'prieš sienas', 'ge', 'kontrolinė geodezinė nuotrauka'),
    ],
    walls: [
      q('walls-pirma', 'Pirmoji mūro eilė: horizontalumas, ašys, hidroizoliacija po ja', 'prieš mūrijant aukščiau', 'sv tp', 'nuotraukos su gulsčiuku'),
      q('walls-muras', 'Mūro perrišimas, siūlių užpildymas ir sienų vertikalumas tikrinami kas kelias eiles', 'mūrijant', 'sv', 'nuotraukos'),
      q('walls-angos', 'Langų ir durų angų vietos ir matmenys pagal projektą', 'prieš sąramas', 'sv tp', 'nuotraukos su matavimo juosta'),
      q('walls-saramos', 'Sąramos: tipas ir atrėmimo ilgis kiekvienoje pusėje pagal projektą', 'prieš mūrijant virš angų', 'tp ko', 'nuotraukos su liniuote'),
      q('walls-rysiai', 'Pertvarų ryšiai su laikančiomis sienomis ir mūro armavimas, jei numatyta projekte', 'mūrijant', 'sv tp', 'nuotraukos'),
      q('walls-kanalai', 'Vėdinimo ir dūmų kanalai, nišos ir angos inžinerinėms sistemoms paliktos', 'prieš perdangą', 'sv in', 'nuotraukos'),
      q('walls-virsus', 'Sienų viršaus aukštis ir lygumas patikrinti', 'prieš žiedą ir perdangą', 'sv tp', 'niveliavimo įrašas'),
    ],
    frame: [
      q('frame-mediena', 'Konstrukcinės medienos stiprumo klasė ir drėgnis pagal projektą', 'prieš montuojant', 'tp sv', 'deklaracijos, drėgmės matavimo nuotraukos'),
      q('frame-apacia', 'Apatinis rėmas: hidroizoliacija nuo pamato ir inkaravimas pagal projektą', 'prieš statant sienas', 'tp', 'nuotraukos'),
      q('frame-statramsciai', 'Statramsčių žingsnis, angų rėmai ir sąramos pagal projektą', 'prieš apkalant', 'tp ko', 'nuotraukos su matavimo juosta'),
      q('frame-standumas', 'Standumo plokštės ir vėjo ryšiai: tvirtinimo žingsnis pagal projektą', 'prieš šiltinant', 'tp ko', 'nuotraukos'),
      q('frame-jungtys', 'Jungtys ir tvirtinimo detalės (kampuočiai, varžtai, inkarai) pagal projektą', 'prieš uždarant konstrukciją', 'ko tp', 'nuotraukos'),
      q('frame-stogas', 'Stogo konstrukcija: gegnių skerspjūvis, žingsnis ir tvirtinimas pagal projektą', 'prieš dengiant stogą', 'tp ko', 'nuotraukos'),
      q('frame-danga', 'Difuzinė plėvelė, vėdinamas tarpas ir stogo danga įrengti pagal gamintojo nurodymus', 'prieš vidaus darbus', 'tp', 'nuotraukos'),
    ],
    ring: [
      q('ring-armatura', 'Žiedo ir monolitinių ruožų armatūra, užlaidos ir apsauginis betono sluoksnis', 'prieš betonavimą', 'tp ko', 'paslėptų darbų aktas, nuotraukos su liniuote'),
      q('ring-atremimas', 'Perdangos elementų atrėmimo ilgis ir išdėstymas pagal perdangos planą', 'montuojant', 'tp ko', 'nuotraukos'),
      q('ring-angos', 'Angos perdangoje (laiptams, stovams, kaminui) pagal projektą', 'prieš betonuojant sandūras', 'sv in', 'nuotraukos'),
      q('ring-sanduros', 'Sandūros užpildytos, inkaravimas atliktas', 'prieš kraunant perdangą', 'tp', 'nuotraukos'),
      q('ring-atramos', 'Laikinos atramos ir klojiniai nuimami tik betonui pasiekus stiprį', 'prieš tęsiant darbus aukščiau', 'sv ko', 'įrašai statybos darbų žurnale'),
    ],
    roof: [
      q('roof-murlotas', 'Murlotai inkaruoti, po jais – hidroizoliacija', 'prieš gegnes', 'tp', 'nuotraukos', 'pitched'),
      q('roof-gegnes', 'Gegnės: skerspjūvis, žingsnis, tvirtinimas; mediena – stiprumo klasė, drėgnis, apsauga', 'prieš plėvelę', 'tp ko', 'deklaracijos, nuotraukos su matavimo juosta', 'pitched'),
      q('roof-plevele', 'Difuzinė plėvelė: užlaidos, sandarinimas prie perėjimų; vėdinamas tarpas (kontrlotos)', 'prieš dangą', 'tp', 'nuotraukos', 'pitched'),
      q('roof-danga', 'Lotų žingsnis pagal dangą; danga, kraigas, slėniai ir skardinimas pagal gamintojo nurodymus', 'dengiant', 'sv tp', 'nuotraukos', 'pitched'),
      q('roof-plokscias', 'Plokščias stogas: nuolydis, hidroizoliacijos sluoksniai, įlajos ir parapetų sandarinimas', 'prieš apkraunant stogą', 'tp', 'paslėptų darbų aktas, nuotraukos', 'flat'),
      q('roof-bandymas', 'Plokščio stogo sandarumas patikrintas (užliejimo bandymas arba apžiūra po lietaus)', 'prieš vidaus darbus', 'tp sv', 'bandymo įrašas, nuotraukos', 'flat'),
      q('roof-perejimai', 'Perėjimai per stogą (kaminas, vėdinimas, stoglangiai) užsandarinti', 'prieš vidaus darbus', 'tp', 'nuotraukos'),
      q('roof-lietus', 'Latakai su nuolydžiu, lietvamzdžiai nuveda vandenį nuo pamatų', 'baigus dangą', 'sv', 'nuotraukos'),
      q('roof-siltinimas', 'Stogo šiltinimas be tarpų, sluoksnių siūlės perdengtos', 'prieš garo izoliaciją', 'tp', 'nuotraukos'),
      q('roof-garas', 'Garo izoliacija ištisinė: užlaidos suklijuotos, perėjimai ir sandūros su sienomis sandarūs', 'prieš uždarant gipso kartonu', 'tp', 'paslėptų darbų aktas, nuotraukos'),
    ],
    openings: [
      q('open-angos', 'Angos paruoštos; langų ir durų žymėjimas atitinka specifikaciją (Uw, stiklo paketas)', 'prieš montuojant', 'sv tp', 'deklaracijos, nuotraukos'),
      q('open-tvirtinimas', 'Tvirtinimas: žingsnis ir atstumai nuo kampų pagal gamintojo nurodymus', 'prieš sandarinant', 'tp', 'nuotraukos'),
      q('open-juostos', 'Sandarinimo juostos: vidinė – garui nelaidi, išorinė – difuzinė; siūlė užpildyta', 'prieš angokraščių apdailą', 'tp', 'nuotraukos'),
      q('open-veikimas', 'Varstymas ir reguliavimas; stiklo paketai ir profiliai nepažeisti', 'prieš apdailą', 'sv uz', 'apžiūros įrašas'),
      q('open-palanges', 'Išorinės palangės: nuolydis ir sandarinimas prie rėmo', 'prieš fasado apdailą', 'sv', 'nuotraukos'),
    ],
    insul: [
      q('insul-vejas', 'Vėjo izoliacija ištisinė, siūlės suklijuotos', 'prieš fasado apdailą', 'tp', 'nuotraukos'),
      q('insul-vata', 'Šiltinimas tarp statramsčių be tarpų ir nesuspaustas', 'prieš garo izoliaciją', 'tp', 'nuotraukos'),
      q('insul-garas', 'Garo izoliacija ištisinė: užlaidos suklijuotos, perėjimai (rozetės, vamzdžiai) užsandarinti', 'prieš uždarant sienas', 'tp', 'paslėptų darbų aktas, nuotraukos'),
      q('insul-tarpas', 'Instaliacinis tarpas įrengtas taip, kad garo izoliacija nebūtų pažeista', 'prieš uždarant sienas', 'tp in', 'nuotraukos'),
    ],
    facade: [
      q('fac-pagrindas', 'Pagrindas sausas ir lygus; cokolinis profilis horizontalus', 'prieš klijuojant šiltinimą', 'sv', 'nuotraukos'),
      q('fac-plokstes', 'Šiltinimo plokštės: klijavimo plotas, perrišimas, be tarpų; angų kampuose – be siūlių', 'prieš smeiges', 'tp', 'nuotraukos'),
      q('fac-smeiges', 'Smeigės: skaičius ir įgilinimas pagal sistemos gamintojo nurodymus', 'prieš armavimą', 'tp', 'nuotraukos'),
      q('fac-armavimas', 'Armavimo sluoksnis: tinklelio užlaidos, įstriži tinklelio lopai angų kampuose', 'prieš apdailos sluoksnį', 'tp', 'nuotraukos'),
      q('fac-sanduros', 'Sandūros su langais, palangėmis ir stogu užsandarintos; deformacinės siūlės pagal projektą', 'prieš apdailos sluoksnį', 'tp', 'nuotraukos'),
      q('fac-apdaila', 'Apdailos sluoksnis dengiamas tinkamu oru (temperatūra, be lietaus); spalva vientisa', 'dengiant', 'sv uz', 'apžiūros įrašas'),
    ],
    mep: [
      q('mep-slegis', 'Vandentiekio ir šildymo vamzdynų slėgio bandymas', 'prieš uždarant ir užliejant', 'in tp', 'bandymo aktas (slėgis, trukmė)'),
      q('mep-nuotekos', 'Nuotekų vamzdžių nuolydžiai, sandarumas ir revizijos', 'prieš uždarant', 'in tp', 'nuotraukos, pralaidumo bandymo įrašas'),
      q('mep-grindinis', 'Grindinio šildymo kontūrai: žingsnis ir ilgiai pagal projektą, liejant palaikomas slėgis', 'prieš liejant grindų pagrindą', 'in tp', 'nuotraukos su matmenimis, slėgio įrašas'),
      q('mep-elektra', 'Elektros instaliacija: kabelių skerspjūviai ir trasos pagal projektą; trasos nufotografuotos', 'prieš tinkuojant', 'in', 'nuotraukos su matmenimis'),
      q('mep-matavimai', 'Elektros matavimai: izoliacijos varža, įžeminimo varža, nuotėkio relių patikra', 'prieš įjungiant', 'ma', 'matavimų protokolai'),
      q('mep-vedinimas', 'Vėdinimo ortakiai sandarūs, šaltose zonose apšiltinti', 'prieš uždarant', 'in tp', 'nuotraukos'),
      q('mep-rekup', 'Rekuperacinė sistema subalansuota, oro kiekiai išmatuoti', 'prieš apdailą', 'in ma', 'balansavimo protokolas', 'recup'),
      q('mep-dujos', 'Dujų sistema išbandyta ir priimta', 'prieš paleidžiant', 'op in', 'bandymo ir priėmimo dokumentai', 'gas'),
      q('mep-siurblys', 'Šilumos siurblys paleistas pagal gamintojo nurodymus', 'prieš šildymo sezoną', 'in', 'paleidimo aktas', 'hp'),
      q('mep-perejimai', 'Vamzdžių ir kabelių perėjimai per sandarų sluoksnį užsandarinti', 'prieš sandarumo bandymą', 'tp', 'nuotraukos'),
    ],
    test: [
      q('test-tarpinis', 'Tarpinis sandarumo bandymas (n50), kol sandarų sluoksnį dar galima taisyti', 'prieš vidaus apdailą', 'ma tp', 'bandymo protokolas'),
      q('test-nesandarumai', 'Rasti nesandarumai užsandarinti ir patikrinti pakartotinai', 'prieš vidaus apdailą', 'sv tp', 'nuotraukos, įrašas protokole'),
    ],
    plaster: [
      q('pl-instaliacija', 'Instaliacijos po tinku nufotografuotos ir išbandytos', 'prieš tinkuojant', 'in sv', 'nuotraukos su matmenimis'),
      q('pl-pagrindas', 'Pagrindas gruntuotas; tinklelis ant skirtingų medžiagų sandūrų; kampų profiliai', 'prieš tinkuojant', 'sv', 'nuotraukos'),
      q('pl-sandarumas', 'Tinkas ištisinis nuo grindų iki lubų, sandūros su langais sandarios', 'prieš sandarumo bandymą', 'tp', 'nuotraukos'),
      q('pl-lygumas', 'Tinko lygumas patikrintas liniuote', 'prieš glaistant', 'sv uz', 'apžiūros įrašas'),
      q('pl-dziuvimas', 'Tinkas išdžiūvęs, patalpos vėdinamos', 'prieš glaistant ir dažant', 'sv', 'drėgmės matavimo įrašas'),
    ],
    screed: [
      q('scr-pagrindas', 'Šiltinimo sluoksnis lygus, plėvelė ir kraštinė juosta paklotos', 'prieš liejant', 'sv tp', 'nuotraukos'),
      q('scr-vamzdziai', 'Grindinio šildymo vamzdžiai su slėgiu; išdėstymas nufotografuotas', 'prieš liejant', 'in tp', 'nuotraukos su matmenimis'),
      q('scr-siules', 'Deformacinės siūlės ir sluoksnio storis virš vamzdžių pagal projektą', 'liejant', 'sv tp', 'nuotraukos'),
      q('scr-prieziura', 'Sluoksnis prižiūrimas (apsauga nuo skersvėjų ir per greito džiūvimo)', 'po liejimo', 'sv', 'įrašai statybos darbų žurnale'),
      q('scr-sildymas', 'Grindinio šildymo įšildymas pagal gamintojo nurodymus', 'prieš dangą', 'in', 'įšildymo protokolas'),
      q('scr-dregme', 'Likutinė pagrindo drėgmė išmatuota', 'prieš klojant dangą', 'ma sv', 'matavimo protokolas'),
    ],
    interior: [
      q('int-sandarumas', 'Tarpinis sandarumo bandymas (n50), kol sandarų sluoksnį dar galima taisyti', 'prieš vidaus apdailą', 'ma tp', 'bandymo protokolas', 'masonry'),
      q('int-hidro', 'Drėgnų patalpų hidroizoliacija (dušas, vonia): ištisinė, kampai ir perėjimai sustiprinti', 'prieš klijuojant plyteles', 'tp', 'nuotraukos', 'wet'),
      q('int-gk', 'Gipso kartono konstrukcijos: karkaso žingsnis, sutvirtinimai kabinamiems daiktams', 'prieš uždarant plokštėmis', 'sv', 'nuotraukos'),
      q('int-pagrindai', 'Paviršiai nuglaistyti, nušlifuoti ir gruntuoti', 'prieš dažant', 'sv uz', 'apžiūros įrašas'),
      q('int-plyteles', 'Plytelių nuolydis į trapą, siūlės ir kampų sandarinimas', 'prieš montuojant santechnikos prietaisus', 'sv', 'nuotraukos', 'wet'),
      q('int-danga', 'Grindų danga klojama tik pagrindui išdžiūvus; palikti deformaciniai tarpai', 'klojant dangą', 'sv', 'nuotraukos'),
      q('int-prietaisai', 'Santechnikos prietaisų pajungimai sandarūs; durys ir langai sureguliuoti', 'prieš perduodant namą', 'sv uz', 'apžiūros įrašas'),
    ],
    landscape: [
      q('land-tinklai', 'Lauko tinklai: gylis, pagrindas, signalinė juosta', 'prieš užpilant tranšėjas', 'tp ge', 'išpildomoji nuotrauka, nuotraukos'),
      q('land-pagrindai', 'Dangų pagrindai sutankinti sluoksniais', 'prieš klojant dangą', 'sv', 'nuotraukos'),
      q('land-nuogrinda', 'Nuogrinda ir dangos su nuolydžiu nuo namo', 'baigus dangas', 'sv', 'nuotraukos'),
      q('land-lietus', 'Lietaus vanduo nuvedamas toliau nuo pamatų', 'baigus aplinkos darbus', 'sv', 'nuotraukos'),
    ],
    final: [
      q('fin-sandarumas', 'Galutinis sandarumo bandymas (n50)', 'prieš energinio naudingumo sertifikatą', 'ma', 'bandymo protokolas'),
      q('fin-sertifikatas', 'Energinio naudingumo sertifikatas', 'prieš statybos užbaigimą', 'ma uz', 'sertifikatas'),
      q('fin-nuotraukos', 'Pastato ir tinklų išpildomosios nuotraukos, kadastriniai matavimai', 'prieš statybos užbaigimą', 'ge', 'išpildomosios nuotraukos, kadastro byla'),
      q('fin-dokumentai', 'Paslėptų darbų aktai, bandymų protokolai, deklaracijos, įrenginių pasai ir garantijos surinkti', 'prieš perduodant namą', 'sv tp uz', 'dokumentų segtuvas'),
      q('fin-defektai', 'Defektų sąrašas sudarytas apžiūrint kartu su užsakovu, defektai pašalinti', 'prieš perduodant namą', 'uz sv tp', 'defektų sąrašas su parašais'),
      q('fin-uzbaigimas', 'Statybos užbaigimo tvarka ir reikalingi dokumentai aptarti', 'prieš statybos užbaigimą', 'tp uz', 'techninės priežiūros nurodytas dokumentų sąrašas'),
    ],
  };
  const ORDER = { masonry: ['prep', 'found', 'walls', 'ring', 'roof', 'openings', 'mep', 'facade', 'plaster', 'screed', 'interior', 'landscape', 'final'], frame: ['prep', 'found', 'frame', 'openings', 'insul', 'facade', 'mep', 'test', 'screed', 'interior', 'landscape', 'final'] };
  const STEP = { prep: 'Sklypo paruošimas', found: 'Pamatai', walls: 'Sienos', frame: 'Karkasas ir stogas', ring: 'Perdangos', roof: 'Stogas', openings: 'Langai ir durys', insul: 'Šiltinimas', facade: 'Fasadas', mep: 'Inžinerija', test: 'Sandarumo bandymas', plaster: 'Vidaus tinkas', screed: 'Grindų pagrindas', interior: 'Vidaus apdaila', landscape: 'Aplinka', final: 'Baigiamieji darbai' };

  /** Projekto požymiai punktų taikymui. */
  let ctxC = null;
  function ctxOf(p) {
    const sig = (p && p._rev) || 0;
    if (ctxC && ctxC.p === p && ctxC.sig === sig) return ctxC.ctx;
    const ctx = ctxRaw(p);
    ctxC = { p, sig, ctx };
    return ctx;
  }
  function ctxRaw(p) {
    let e = null, flat = false;
    try { e = N.Norms && N.Norms.energy ? N.Norms.energy(p) : null; } catch (x) { e = null; }
    try { flat = !!(S.roofStruct && (S.roofStruct(p) || {}).flat); } catch (x) { flat = false; }
    const frame = ((p && p.exterior) || {}).structure === 'SIE-04';
    return { base: !!(S.kindsOf && S.kindsOf(p).includes('base')), flat, pitched: !flat, recup: !!(e && e.recup), hp: !!(e && e.hp), gas: !!(e && /duj/i.test(e.heatName || '')),
      wet: ((p && p.rooms) || []).some((r) => ['bath', 'wc', 'shower', 'laundry', 'sauna'].includes(r.type)), masonry: !frame, frame };
  }
  const store = (p) => (p && p.statyb && p.statyb.qc) || {};
  /** Kontrolės sąrašas: etapai grafiko tvarka su punktais ir atlikimo būsena. */
  function qc(p) {
    if (!p) return null;
    const ctx = ctxOf(p), st = store(p);
    let P = null;
    try { P = S.progress ? S.progress(p) : null; } catch (e) { P = null; }
    const src = P ? P.stages.slice().sort((a, b) => a.t0 - b.t0).map((s) => ({ key: s.key, kind: s.kind, step: s.step, name: s.name, d0: s.d0, d1: s.d1 }))
      : (ORDER[ctx.frame ? 'frame' : 'masonry']).map((k) => ({ key: k, kind: k, step: STEP[k], name: STEP[k], d0: '', d1: '' }));
    const stages = src.map((s, i) => {
      const items = (ITEMS[s.kind] || []).filter((it) => !it.cond || ctx[it.cond]).map((it) => { const r = st[it.id] || {}; return { id: it.id, text: it.text, when: it.when, who: it.who.map((k) => ROLES[k] || k), ev: it.ev, done: !!r.d, date: r.d || '', note: r.n || '' }; });
      return Object.assign({}, s, { next: src[i + 1] ? src[i + 1].step : null, items, n: items.length, done: items.filter((x) => x.done).length });
    }).filter((s) => s.n);
    return { stages, n: stages.reduce((a, s) => a + s.n, 0), done: stages.reduce((a, s) => a + s.done, 0), advice: ADVICE, reviewed: false, review: REVIEW, scheduled: !!P };
  }
  const known = (id) => Object.keys(ITEMS).some((k) => ITEMS[k].some((it) => it.id === id));
  function slot(p, id) { if (!p || !known(id)) return null; if (!p.statyb || typeof p.statyb !== 'object') p.statyb = {}; if (!p.statyb.qc || typeof p.statyb.qc !== 'object') p.statyb.qc = {}; return p.statyb.qc; }
  const clean = (p, id) => { const m = p.statyb.qc, r = m[id]; if (r && !r.d && !r.n) delete m[id]; if (!Object.keys(m).length) delete p.statyb.qc; if (!Object.keys(p.statyb).length) delete p.statyb; };
  /** Pažymi punktą atliktu (su data; numatyta – šiandien) arba atžymi. */
  function qcSet(p, id, done, date) {
    const m = slot(p, id); if (!m) return false;
    const r = m[id] || (m[id] = {});
    if (done) r.d = /^\d{4}-\d\d-\d\d$/.test(String(date || '')) ? String(date) : dstr(new Date()); else delete r.d;
    clean(p, id);
    return true;
  }
  function qcNote(p, id, text) {
    const m = slot(p, id); if (!m) return false;
    const r = m[id] || (m[id] = {}), t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 200);
    if (t) r.n = t; else delete r.n;
    clean(p, id);
    return true;
  }
  function qcCSV(p) {
    const Q = qc(p), rows = [['Etapas', 'Patikros punktas', 'Kada', 'Kas tikrina (siūloma)', 'Dokumentai ir nuotraukos', 'Atlikta', 'Data', 'Pastaba']];
    if (!Q) return csv(rows);
    Q.stages.forEach((s) => s.items.forEach((it) => rows.push([s.step, it.text, it.when, it.who.join(', '), it.ev, it.done ? 'taip' : 'ne', it.date, it.note])));
    rows.push([]);
    rows.push([ADVICE]);
    return csv(rows);
  }
  /** PDF lapai (A4 gulsčias): kiekvienam etapui – lentelė su žymimais langeliais, data ir vieta parašui. Grąžina lapų skaičių. */
  function qcPdfPages(doc, p, lt0) {
    const Q = qc(p); if (!Q) return 0;
    const asc = (s) => String(s).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/·/g, ' ').replace(/→/g, '->').replace(/–/g, '-').replace(/[„“”]/g, '"').replace(/×/g, 'x').replace(/[  ]/g, ' ');
    const lt = (s) => { s = String(s); let t = N.Statyb.tr(s); if (t === s) t = N.Statyb.tr(asc(s)); return (lt0 || ((x) => x))(asc(t)); };
    const W = 297, M = 14, ink = () => doc.setTextColor(17, 19, 23), mut = () => doc.setTextColor(93, 101, 115);
    const X = { box: 0, text: 7, when: 112, who: 152, ev: 192, date: 236, sign: 256 }, CW = { text: 102, when: 38, who: 38, ev: 42 };
    let y = 0, pages = 0;
    const head = (cont) => {
      doc.addPage(); pages++;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); ink(); doc.text(lt('Kokybės kontrolės lapas' + (cont ? ' (tęsinys)' : '')), M, 16);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); mut(); doc.splitTextToSize(lt(ADVICE), W - 2 * M).slice(0, 2).forEach((ln, i) => doc.text(ln, M, 21.5 + i * 3.6));
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.6); ink();
      [['Patikros punktas', X.text], ['Kada', X.when], ['Kas tikrina (siūloma)', X.who], ['Dokumentai ir nuotraukos', X.ev], ['Data', X.date], ['Parašas', X.sign]].forEach(([t, x]) => doc.text(lt(t), M + x, 32));
      doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.2); doc.line(M, 33.5, W - M, 33.5); doc.setFont('helvetica', 'normal'); y = 38;
    };
    head(false);
    Q.stages.forEach((s) => {
      if (y > 182) head(true);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.6); ink();
      doc.text(lt(s.step + (s.d0 ? ' · ' + s.d0 + ' – ' + s.d1 : '') + ' · ' + 'atlikta ' + s.done + ' iš ' + s.n), M, y); y += 5;
      s.items.forEach((it) => {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4);
        const a = doc.splitTextToSize(lt(it.text + (it.note ? ' (' + it.note + ')' : '')), CW.text), b = doc.splitTextToSize(lt(it.when), CW.when), c = doc.splitTextToSize(lt(it.who.join(', ')), CW.who), d = doc.splitTextToSize(lt(it.ev), CW.ev);
        const n = Math.max(a.length, b.length, c.length, d.length), h = n * 3.5 + 2.2;
        if (y + h > 196) head(true);
        doc.setDrawColor(60, 66, 76); doc.setLineWidth(0.25); doc.rect(M + X.box, y - 2.8, 3.4, 3.4);
        if (it.done) { doc.setLineWidth(0.5); doc.line(M + 0.7, y - 1.1, M + 1.5, y - 0.1); doc.line(M + 1.5, y - 0.1, M + 2.9, y - 2.3); }
        ink(); a.forEach((ln, i) => doc.text(ln, M + X.text, y + i * 3.5));
        mut(); b.forEach((ln, i) => doc.text(ln, M + X.when, y + i * 3.5)); c.forEach((ln, i) => doc.text(ln, M + X.who, y + i * 3.5)); d.forEach((ln, i) => doc.text(ln, M + X.ev, y + i * 3.5));
        ink(); if (it.date) doc.text(it.date, M + X.date, y);
        doc.setDrawColor(200, 204, 210); doc.setLineWidth(0.15); doc.line(M + X.date, y + 1, M + X.date + 17, y + 1); doc.line(M + X.sign, y + 1, W - M, y + 1);
        y += h;
      });
      y += 2.5;
    });
    return pages;
  }
  async function qcPdf(p) {
    const L = N._pdfLib;
    if (!L || !L.loadPdf) return null;
    await L.loadPdf();
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii || ((x) => x);
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni || ((x) => x); } catch (e) { /* be šrifto – lotyniškos raidės */ }
    const setFont = doc.setFont.bind(doc), addPage = doc.addPage.bind(doc);
    doc.setFont = (f, st, w) => setFont(f === 'helvetica' ? FN : f, st, w);
    let first = true;
    doc.addPage = () => { if (first) { first = false; return doc; } return addPage('a4', 'landscape'); }; // pirmas lapas jau yra
    const n = qcPdfPages(doc, p, lt), total = doc.getNumberOfPages(), today = dstr(new Date());
    for (let i = 1; i <= total; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(93, 101, 115); doc.text(lt((p.name || 'Mano namas') + ' · ' + N.Statyb.tr('kokybės kontrolė') + ' · ' + today), 14, 204); doc.text(i + ' / ' + total, 283, 204, { align: 'right' }); }
    qcPdf.last = { pages: total, sections: n };
    return doc.output('blob');
  }
  Object.assign(S, { qc, qcSet, qcNote, qcCSV, qcPdfPages, qcPdf, QC_ROLES: ROLES, QC_ITEMS: ITEMS });

  /* ---------- skirtukas „Kontrolė“ ---------- */
  let openKeys = null;
  if (S.tab) S.tab({ id: 'qc', name: 'Kontrolė', html(p) {
    const Q = qc(p);
    if (!Q) return '<p class="mu">Kontrolės sąrašo sudaryti nepavyko.</p>';
    let h = `<p class="mu">Kiekvienam statybos etapui – patikros punktai, kuriuos verta atlikti prieš kitą darbą, kol dar matyti ir galima taisyti: ką tikrinti, kas tikrina ir kokius dokumentus ar nuotraukas išsaugoti.</p>
      <div class="st-pre" data-qc-review><span class="st-flag">neperžiūrėta specialisto – tik pagalbinė priemonė</span> <b>Kontrolinis sąrašas, ne teisinė išvada.</b> Punktų turinio netikrino nei statybos techninė priežiūra, nei konstruktorius. Jis nepakeičia statybos techninės priežiūros. Kurie punktai, aktai ir bandymai privalomi jūsų statybai – pasitarkite su technine priežiūra.</div>
      <div class="st-act"><button type="button" class="btn sm" data-sx="qcPdf">Atsisiųsti PDF</button><button type="button" class="btn sm" data-sx="qcCsv">Kontrolės sąrašas (CSV)</button><span class="mu" data-qc-sum>Atlikta ${Q.done} iš ${Q.n} patikrų</span></div>`;
    const firstOpen = Q.stages.findIndex((s) => s.done < s.n), keep = openKeys; // po žymėjimo lieka atverti tie patys etapai
    Q.stages.forEach((s, i) => {
      h += `<details data-qc="${esc(s.key)}"${(keep ? keep.includes(s.key) : i === (firstOpen < 0 ? 0 : firstOpen)) ? ' open' : ''}><summary><b>${esc(s.step)}</b>${s.d0 ? ` <span class="mu">· ${esc(s.d0)} – ${esc(s.d1)}</span>` : ''} · <span class="${s.done === s.n ? 'st-flag ok' : 'mu'}" data-qc-n>atlikta ${s.done} iš ${s.n}</span></summary>
        <table data-qc-t><thead><tr><th>Patikros punktas</th><th>Kada</th><th>Kas tikrina (siūloma)</th><th>Dokumentai ir nuotraukos</th><th>Atlikta</th></tr></thead><tbody>${s.items.map((it) => `<tr data-qc-i="${esc(it.id)}"${it.done ? ' class="qc-done"' : ''}><td><label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-sx="qc" data-id="${esc(it.id)}"${it.done ? ' checked' : ''} style="margin-top:2px;flex:none"><span>${esc(it.text)}</span></label></td><td>${esc(it.when)}</td><td>${esc(it.who.join(', '))}</td><td class="mu">${esc(it.ev)}</td><td style="min-width:150px">${it.done ? `<b>${esc(it.date)}</b>` : '<span class="mu">—</span>'}<input type="text" data-sx="qcNote" data-id="${esc(it.id)}" value="${esc(it.note)}" maxlength="200" placeholder="Pastaba" aria-label="Pastaba" style="display:block;width:100%;margin-top:3px;font-size:12px;min-height:26px"></td></tr>`).join('')}</tbody></table></details>`;
    });
    return h;
  }, act(el, app, ev) {
    const a = el.dataset.sx, p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' '), dl = S.download || (() => {});
    const remember = () => { if (typeof document !== 'undefined') openKeys = [...document.querySelectorAll('.statyb details[data-qc][open]')].map((d) => d.dataset.qc); };
    if (a === 'qc') { if (ev !== 'change') return null; remember(); qcSet(p, el.dataset.id, el.checked); return true; }
    if (a === 'qcNote') { if (ev !== 'change') return null; remember(); qcNote(p, el.dataset.id, el.value); return true; }
    if (a === 'qcCsv') dl(base + ' – ' + S.tr('kokybės kontrolė.csv'), qcCSV(p), 'text/csv;charset=utf-8');
    if (a === 'qcPdf') { el.disabled = true; el.textContent = S.tr('Kuriamas PDF…'); qcPdf(p).then((b) => { if (b) dl(base + ' – ' + S.tr('kokybės kontrolė.pdf'), b, 'application/pdf'); }).catch((e) => { if (N.reportError) N.reportError('statyb.qc.pdf', e); }).then(() => { el.disabled = false; el.textContent = S.tr('Atsisiųsti PDF'); }); }
    return null;
  } });
})(typeof window !== 'undefined' ? window : globalThis);
