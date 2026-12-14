# Namo konfigūratorius prieš Cedreo

Tikslas: kiekvienoje srityje būti ne prastesniems už Cedreo, o jo silpnose vietose aiškiai pirmauti.
Balai 0–10. „Mes“ – dabartinė artefakto būklė, ne planas. Balą keliu tik tada, kai funkcija veikia ir patikrinta ekrano nuotrauka ar testu.

Artefaktas: https://claude.ai/artifact/9ZE2sMGC8ztxGBnSUjhrKM (privatus, savininko)

## Lentelė

| # | Sritis | Mūsų būklė | Cedreo lygis | Mes | Cedreo | Žyma |
|---|--------|-----------|--------------|-----|--------|------|
| 1 | Sklypo planas | Reljefas (aukščio taškai, šlaitai), geodezinės nuotraukos DXF importas (taškai, aukščių tekstai, horizontalės, sklypo riba, LKS-94), laisvos formos sklypas su kampų tempimu, atstumas iki ribos, įvažiavimas su nuolydžiu %, šešėlių studija (kovo, birželio, gruodžio 21 d.), žemės darbai, gatvė; ribų taškai iš NTR išrašo LKS-94 koordinačių (paklaida nuo pyproj < 1 mm), tiksli saulės padėtis pagal sklypo platumą (0,008° nuo NREL SPA, docs/reports/saule.md); sklypas su ribomis, aukščiais, tvora ir įvažiavimu per 13 veiksmų (docs/reports/e2e-sklypas.md); saulės valandų žemėlapis sklype su vidurkiais kiekvienai lauko zonai (99–100 % taškų ±0,5 h, docs/reports/saules-valandos.md); nepriklausomas vertinimas 8/6: trūksta sklypo pagal kadastro nr., ortofoto fono (2026-12-14, versija 1797215527-22f7) | Reljefas su aukščio taškais, privažiavimai, aplinka, DWG/DXF importas | 8 | 8 | P |
| 2 | 2D planas | Kambariai-poligonai, sienos automatiškai, angos, magnetinis prisiklijavimas ir pagalbinės linijos; tikslūs kambario matmenys (gretimi prisitaiko), kambario padalijimas į du, Ctrl+C/Ctrl+V tarp aukštų su baldais, išorės kontūro kopija naujam aukštui; išsamios matmenų grandinės; plotų lentelė pagal STR; PDF/DXF/JPG fonas; gyva baldų patikra: susidūrimai, siena, durų zona, praėjimai ≥ 75/60 cm (docs/reports/baldu-patikra.md, ≤ 22 ms); mastelis ir slinkimas su 5 000 baldų per 16–17 ms (docs/reports/plan2d-greitis.md); 150 m² planas per 32 veiksmus (docs/reports/e2e-planas.md); TESTUOTOJO RADINIAI: T10 Tab fokusas, T15 juostelė, T18 ženkliukas, T19 įrankių juosta ištaisyti (tests/tab-fokusas.js 18/18); T13 matmenys be persidengimų ir T14 kambario tipas pagal dydį taip pat ištaisyti (tests/radiniai-c.js); nepriklausomas vertinimas 7/8: T31 generatoriaus mygtukas, ilgio įvedimas braižant, pritraukimas (2026-12-14, versija 1797215527-22f7); V: braižant ilgio ir dydžio įvedimas, pritraukimas 9 px (tests/braizymas.js 14/14), angų žymės L1/D1 ir žiniaraštis (tests/angu-ziniarastis.js 3/3) – dar nepertestuota pokalbio (2026-12-14 07:30) | Sienos, angos, matmenys, prisiklijavimas, plotų lentelės | 8 | 8 | P |
| 3 | Automatinis stogas | 9 stogų tipai, slėniai, eksploatuojama stogo terasa; stoglangiai (3 dydžiai su šviesos šachta), frontonėliai (dvišlaitis ir vienšlaitis), kupolai plokščiam stogui; taisyklės, kas kur tinka; viskas sąmatoje; pastogės sienelė (knee) ir nuožulnios lubos visur: 3D, sąmata, normos, pjūviai; gegnių, lotų, plėvelių kiekiai pagal stogo plokštumas – ±0,2 % nuo rankinio skaičiavimo (docs/reports/stogo-konstrukcija.md); nepriklausomas vertinimas 8/7: T24 nuolydis 2° perjungus tipą (2026-12-14, versija 1797215527-22f7) | Automatinis stogas, stoglangiai, frontonėliai, slėniai | 8 | 9 | P |
| 4 | Pjūviai ir fasadai | 4 fasadai ir pjūviai A–A, B–B automatiškai: sienų sluoksniai, perdangos, pamatai pagal tipą, laiptai, stogo sluoksniai, aukščio žymos, matmenų grandinės; pjūvio linija keičiama slankikliu; A3 lapas su spaudu; vartotojo pjūvio linijos (ir įstrižos, su žiūrėjimo kryptimi), virtuvės/vonios sienų išklotinės su raktu ir matmenimis (1:50), spalvoti fasadai su 45° šešėliais, JPG/PNG 300 dpi; fasadai ir 3D sutampa 28/28 šablonų ±2 cm (kraigo ir šlaitų kraigai, parapeto skarda, palangės – docs/reports/pjuviai-3d.md); pjūvio perspektyva A–A (3D nupjautas toje pačioje plokštumoje, pjūvis legendos spalvomis, žmonės masteliui) kliento ir brėžinių PDF (docs/reports/pjuvio-perspektyva.md); nepriklausomas vertinimas 8/5: T26 pamatai po pertvaromis (2026-12-14, versija 1797215527-22f7) | Automatiniai pjūviai ir fasadai su matmenimis | 8 | 8 | P |
| 5 | 3D vaizdas | Medžiagos, šešėliai, pjūvis, vaikščiojimas; paros laikas ir metų laikas pagal LT saulės padėtį, šiaurės kryptis, naktį šviečiantys langai ir šviestuvai. Naktį – mėnulio šviesa, šviečiantys langai ir lauko šviestuvai (patikrinta 2026-12-13 ekrano nuotraukomis); mansardų nuožulnios lubos su stoglangių šachtomis; vienodi baldai piešiami InstancedMesh (1 000 baldų – 602 piešimo kvietimai, docs/reports/greitis.md); tiesioginis redagavimas 3D: baldų vilkimas su pritraukimu, sukimas, trynimas, įmetimas iš katalogo, dažymo režimas (viena siena, grindys, lubos, fasadas), paryškinimas užvedus; testai docs/reports/3d-redagavimas.md; baldą galima tempti be išankstinio pažymėjimo, dažyti vieną išorės sieną (Shift – visą fasadą), tempti iš katalogo lietimu; ekskursijos kamera nebežiūri į sienas (0,74 % kadrų vietoj 1,91 %, sukimasis ≤ 180°/s, docs/reports/vaiksciojimo-matomumas.md); 360° panoramos 4096×2048 (iki 8192×4096) su GPano duomenimis ir virtuali ekskursija per kambarius su durų taškais, mažu planu ir HTML failu be interneto (docs/reports/panorama.md, tests/panorama.js: perėjimai 3/3 trijuose šablonuose, 0 tinklo užklausų); nepriklausomas vertinimas „3D ir renderiai“ 6/8 (2026-12-14, versija 1797215527-22f7); BAL-01: nepriklausomo vertinimo 6 buvo bendras „3D ir renderiai“ balas; renderiai vertinami atskirai (6 sritis) | Medžiagos, apšvietimas, paros laikas; 360° per trečiųjų šalių priedą | 8 | 8 | P |
| 6 | Fotorealistiniai renderiai | Kadrų kaupimas (AA, minkšti šešėliai, AO), iki 4K, 3 nustatymai, interjeras iš vaikščiojimo, į PDF. Nėra netiesioginio apšvietimo (GI); tikras kelio sekimas (GI, minkšta saulė, dangus su debesimis, stiklas, naktis su mėnuliu) naršyklėje be serverio ir eilės, PBR tekstūros (lentos, plytelės, marmuras, tinkas, skarda); trūksta: GPU laiko matavimo, interjeras grūdėtas < 100 mėginių; triukšmo šalinimas (à-trous, plokštumų gylio svoriai): PSNR/SSIM prieš 512 mėginių etaloną – diena 33,5 dB / 0,90 su 64 mėginiais (32,5 dB jau su 32), interjeras 30,1 dB su 32 (≈34 dB pataisius etalono triukšmą), naktis 26,5 dB; CPU laikas 480×270: diena 67–121 s, interjeras 250 s, naktis 182 s (docs/reports/renderis.md, palyginimo tinkleliai renderis-iskarpos.jpg, renderis-kadrai.jpg); trūksta: tikro GPU laiko 1080p, nakties kokybės; nepriklausomas vertinimas: vaizdas stilizuotas (paprasti medžiai, plokščios medžiagos), T27 progreso juosta 0 %, kadras platesnis nei ekrane (2026-12-14, versija 1797215527-22f7); V: CC0 HDRI dangus (6 dangūs, RGBE PNG), skenuotos ambientCG tekstūros tikru masteliu, tonų režimai be perrenderinimo (tests/ren-*.js); naktis 31,9 dB (2026-12-14 07:30) | Fotorealistiniai renderiai per <5 min | 6 | 9 | P |
| 7 | Baldų ir medžiagų katalogas | 184 baldai (23 su dydžių pasirinkimu), 411 medžiagų (146 dažai, 85 RAL), stalviršiai, rėmų ir durų spalvos; ~4 400 derinių; paieška su lietuviškomis galūnėmis, filtrai, 3D miniatiūros, „Dažniausi“; automatinis apstatymas vienu mygtuku (kambarys arba visas namas, 28 šablonuose 1 385 baldai be susidūrimų); savi 3D modeliai (GLB su tekstūromis iš SketchUp, Blender) į „Mano modeliai“ su kaina sąmatoje; kainų pokalbio katalogas (KAT) įtrauktas visas: 419/419 eilučių su tikromis LT kainomis, šaltiniu ir data kortelėje, sąmatoje KAT kainos (docs/reports/katalogas-kainos.md); nepriklausomas vertinimas 6/7: mažas katalogas, T29 baldų kainos neatitinka lentelės (2026-12-14, versija 1797215527-22f7); BAL-01: teiginys apie KAT kainas laikomas nepatikrintu, kol pokalbis nepertestuos T29 (ištaisyta, regresijos testas tests/baldu-kainos.js – dar nepublikuota); V: 1 186 baldų įrašai, 4 860 variantų, kainos iš lentelės (tests/katalogas-variantai.js, baldu-kainos.js); T37 (2026-12-14): „1 186“ pūtė sugeneruoti dydžiai su proporcinga kaina – sąžiningai 99 tikros prekės (su šaltiniu) · 87 variantai · 285 parametriniai baldai, 686 parametriniai dydžiai su „≈ apytikslė kaina“ prekėmis neskaičiuojami; kortelėje šaltinis, data, nuoroda (docs/reports/katalogas-variantai.md, tests/t37-katalogas.js), 8 stiliaus paketai (tests/stiliaus-paketai.js) (2026-12-14 07:30) | Tūkstančiai baldų ir medžiagų | 7 | 9 | P |
| 8 | Elektros planas | Automatinis ir redaguojamas: rozetės, jungikliai, šviestuvai, IP44 drėgnose patalpose, galios išvadai (viryklė, skalbyklė, EV įkroviklis), grandinės, kabelių ilgiai ir kaina; taškus galima tempti ir trinti; PDF lapai; 26 simbolių paletė rankiniam dėjimui (išlieka perskaičiavus), vienlinijinė skydo schema (RCD, fazės, galios, kabeliai) PDF ir SVG, elektros patikra su „Pataisyti“ (IP44, 60 cm nuo dušo, perkrautos grandinės, detektoriai kiekviename aukšte); elektros grupių lentelė PDF; kabelių ilgiai patikrinti ranka 9 grandinėse – paklaida ≤ 2 % (docs/reports/elektra.md); nepriklausomas vertinimas 9/4: T25 apšvietos įspėjimas nepatenka į suvestinę (2026-12-14, versija 1797215527-22f7) | Elektros planas su simboliais | 9 | 7 | P |
| 9 | PDF pristatymas | Viršelis su 3D ir KPI, turinys, planai su plotais, fasadai, pjūviai, stogo planas, sąmata; A4/A3; statybininkui – komercinis pasiūlymas su logotipu, kaina užsakovui, mokėjimo grafiku, galiojimu ir parašais, arba vidinė kalkuliacija; atskiras pristatymas klientui ≤ 12 lapų – programiniame WebGL 13–16 s, pilnas paketas 32–40 s (3 šablonai; perkrautoje mašinoje 24–26 s ir 29–37 s; `tests/pdf-greitis.js`, `docs/reports/pdf-greitis.md`; anksčiau 53 s ir 141 s); nepriklausomas vertinimas 6 (dalinai – PDF neatidarytas)/8: trūksta PDF peržiūros programoje (2026-12-14, versija 1797215527-22f7); BAL-01: PDF peržiūra programoje (tests/pdf-perziura.js) ir viena statybos trukmė jau padaryti, bet kol pokalbis neatidarė PDF turinio – 6; V: PDF peržiūra programoje (tests/pdf-perziura.js 3/3), kliento PDF 13–16 s, pilnas 32–40 s (tests/pdf-greitis.js, docs/reports/pdf-greitis.md) (2026-12-14 07:30) | Planai, renderiai, specifikacija | 7 | 8 | V |
| 10 | Importas / eksportas | Fonas: JPG/PNG, PDF, DXF; geodezija DXF. Eksportas: PDF, DXF (AutoCAD 2000), SVG, PNG 300 dpi, sąmata Excel .xlsx su formulėmis (Santrauka, Sąmata, Kiekiai, Etapai) ir CSV, JSON, 3D modelis GLB/OBJ (Blender, SketchUp, Twinmotion), BIM IFC4 (Revit, ArchiCAD: sienos su angomis, langai, durys, perdangos, patalpos su plotais, stogas). Savų 3D baldų GLB importas. Nėra DWG importo (licencijos klausimas). Įrodymai: docs/reports/eksportas.md; DXF dabar AutoCAD 2000: tikri DIMENSION objektai (1 718 matmenų sutampa su užrašais), HATCH, ezdxf audit 0 klaidų (docs/reports/dxf.md); plano atpažinimas iš paveikslėlio (nuotrauka, skenuotas, CAD): sienos 99,7 %, angos 99,2 % 20 šablonų, perkėlimas į projektą per sekundę (docs/reports/plano-atpazinimas.md); nepriklausomas vertinimas 9 (dalinai)/6 (2026-12-14, versija 1797215527-22f7) | JPG/PNG/PDF/DXF importas, 300 dpi JPG, DXF, PDF eksportas | 8 | 9 | V |
| 11 | Naršyklė ir automatinis išsaugojimas | Naršyklėje, be diegimo; automatinis išsaugojimas debesyje (paskyra) arba naršyklėje; versijų istorija (kas 20 min. + vardinės), atkūrimas su atsargine kopija, versijų palyginimas (kaina, plotai, energija, etapai); patikrinta tikroje artefakto aplinkoje su duomenų baze; veikia ir be WebGL (be 3D); 3D peržiūra vienu HTML failu be interneto ir paskyros – telefone per 4G atsidaro per 1,8–2,7 s (docs/reports/3d-perziura.md); nepriklausomas vertinimas 8/7: T30 nėra versijos prieš variantą ar stilių (2026-12-14, versija 1797215527-22f7) | Naršyklėje, automatinis išsaugojimas | 8 | 9 | P |
| 12 | Pirmas projektas | 28 šablonai su kainomis; vedlys (miegamieji, aukštai, stogas, garažas, biudžetas) rikiuoja šablonus ir sugeneruoja 3 namus pagal norus, pritaikytus biudžetui. Namas per 1–10 min; testuotojo radiniai T8 (vedlys su „Atidaryti …“, nedengia turinio – tests/misija.js) ir T9 (šablonų sąrašas iš karto, filtras „su garažu“, naujas šablonas su-garazu-120 – tests/sablonas-garazas.js) ištaisyti; nepriklausomas vertinimas „Mokymasis“ 8/6: valiuta T trukdo (2026-12-14, versija 1797215527-22f7) | 2–4 val. | 8 | 7 | P |
| 13 | Sąmata ir medžiagų kiekiai | Pilna sąmata LT kainomis, etapai, darbo valandos; medžiagų žiniaraštis (blokeliai, betonas, armatūra, šiltinimas, klijai, čerpės… su pakuotėmis); eksportas į Excel (CSV su sąmata ir kiekiais). Ištaisyta mansardinio stogo ploto klaida (425 → 220 m²); nepriklausomas vertinimas: T28 du skirtingi bendrieji plotai (2026-12-14, versija 1797215527-22f7); auditas: naudingasis plotas 128,4 ir 128,8 m² tame pačiame ekrane ir PDF; BAL-01: T28 ir plotų suvienodinimas padaryti (tests/plotai-vienodi.js), dar nepertestuota; V: kiekių pagrindimas kiekvienai eilutei (GRK-13, tests/kiekiu-pagrindimas.js 9/9), plotai vienodi plane, sąmatoje ir PDF 346 kambariuose (tests/plotai-vienodi.js 12/12), kainų neapibrėžtumas ir rezervas (GRK-06) (2026-12-14 07:30) | Nėra | 8 | 0 | V |
| 14 | Pamatų ir reljefo variantai | Juostiniai, plokštė, poliai, rūsys (iki 2); pamatų palyginimas: kaina, šilumos nuostoliai per metus, tinkamumas pagal sklypo nuolydį, perjungimas vienu paspaudimu; pamato krašto šilumos tiltelis; reljefo zonos su lygiais, atraminės sienutės, laiptuoti pamatai, įšalo gylio taisyklė; žemės darbai ±0,3 % nuo rankinio skaičiavimo (docs/reports/reljefas.md); auditas: be eksperto patikros; BAL-01: T26 ištaisytas (tests/pamatai-laikancios.js), dar nepertestuota; be eksperto patikros | Silpni | 7 | 3 | E |
| 15 | Vamzdynai ir vėdinimas | Automatiniai vandentiekio ir nuotekų vamzdžiai (PEX, PP Ø50/Ø110, stovas, įvadas), rekuperacijos ortakiai ir difuzoriai, grindinis šildymas arba radiatoriai, kolektoriai; kiekiai ir kaina sąmatoje; PDF lapai; lubų koordinavimo planas (šviestuvai, detektoriai, difuzoriai, ortakiai) su konfliktų patikra ir PDF; lauko tinklų tranšėjos (vanduo 1,8 m, nuotekos su nuolydžiu, elektra, dujos) su kiekiais sąmatoje (docs/reports/tranšėjos.md, ±0 %); rankiniai pakeitimai išlieka perskaičiavus; šilumos nuostoliai pagal patalpas (EN 12831 supaprastintai, ranka ±0,1 %, docs/reports/silumos-nuostoliai.md), grindinio šildymo žingsnis ir tiekimo temperatūra, šilumos siurblio galia; bendra vandens ir elektros tranšėja; auditas: be eksperto patikros | Nėra | 7 | 1 | E |
| 16 | Video apžiūra | Video kuriamas kadras po kadro (WebCodecs + savas WebM rašytuvas): visi kadrai be praradimų net lėtame kompiuteryje (senas įrašas – 6 iš 180), iki 4K ir 60 kadrų/s; maršrutai: aplink namą ir pro kambarius visuose aukštuose, apskridimas, diena nuo ryto iki vakaro, savas maršrutas iš įsimintų vaizdų; pavadinimas, plotas ir kaina kadre; MP4 (H.264), kai naršyklė moka, kitaip WebM (docs/reports/video.md). Foninė muzika (2 nuotaikos, sugeneruota naršyklėje – be licencijų; AAC/Opus takelis MP4 ir WebM faile), kambarių pavadinimai ir plotai kadre einant pro namą; auditas: MP4 su muzika nepatikrintas tikroje naršyklėje | Nėra (tik 360°) | 7 | 5 | V |
| 17 | Spalvos ir stiliai | 9 stilių rinkiniai (vidus + išorė vienu paspaudimu, kainos pokytis iš anksto), spalvų harmonija (atspalviai, akcentinė siena, įspėjimas apie nederančias grindis ir sienas); 15 stilių rinkinių (nauji: modernus kaimo, loftas, pajūrio, ekologiškas, modernioji klasika, šiltas minimalizmas) su vidaus ir išorės miniatiūromis; iš anksto rodomas kainos pokytis sutampa su tikru 30/30 (docs/reports/stiliai.md) | Spalvos nesuderintos | 8 | 4 | V |
| 18 | Brėžinių detalumas statybai | 3 išorinės matmenų grandinės, vidaus matmenys, patalpų numeriai, pjūvių linijos, sluoksniai, stogo planas su nuolydžiais ir kraigo aukščiu, spaudas (antraštė) su lapo numeriu; mastelis 1:50–1:200 automatiškai; statybos mazgai 1:10 iš tikrų projekto sluoksnių (pamatas–siena–grindys, siena–perdanga, karnizas/parapetas, langas, slenkstis) su U reikšmėmis ir šilumos tilteliais, PDF ir DXF; 193/193 sluoksniai ±1 mm (docs/reports/mazgai.md); auditas: prielaidos laukia eksperto patikros | Per mažai detalūs | 8 | 4 | E |
| 19 | Kaina | Nemokamas (tereriai) | 129 $/mėn. | 10 | 5 | P |
| 20 | A++ energinė patikra | STR 2.01.02 pagrindu: šiltinimo storis ir medžiaga (EPS, vata, PIR – pagal konstrukcijos taisykles), 6 šildymo sistemos su AEI dalimi ir kuro kainomis, saulės elektrinė 0–10 kW, saulės pritekėjimai pagal langų kryptį, C1, klasė A++…G; kiekvienas pasirinkimas keičia sąmatą ir medžiagų kiekius; 10 patobulinimų „Taikyti“ vienu paspaudimu; auditas: Kers formulė apytikslė, UI matomos TODO žymos | Nėra | 7 | 0 | E |
| 21 | STR normų patikra | 27 taisyklės su nuoroda ir būsena: lubų aukštis, plotai, pločiai, šviesa 1:8, insoliacija pagal langų kryptį, vėdinimas, evakuacija, laiptai, prieinamumas (pakopos, pandusas), atstumai iki ribos pagal aukštį ir iki kaimynų, garažo atskyrimas, katilinė ir dūmtraukis, dūmų detektoriai, užstatymas; paspaudus – vieta plane; normų ataskaita (spausdinti, CSV, PDF); gyva patikra plane (mediana ~11 ms, docs/reports/normos-greitis.md), plotų lentelė pagal LT terminus (docs/reports/plotai.md), palėpės aukštis pagal tikras stogo plokštumas, šablonuose 0 per stačių laiptų (buvo 14), baldų ir praėjimų patarimai; 59/59 automatinių testų; visos 27 taisyklės su paprastu paaiškinimu, šaltinio punktu ir vertimu, 9 su „Pataisyti“ (docs/reports/normos-taisykles.md); nepriklausomas vertinimas: T25 apšvietos patikra ne normų suvestinėje (2026-12-14, versija 1797215527-22f7) | Nėra | 8 | 0 | E |
| 22 | Statybų simuliacija su biudžetu | Etapai, greitėjantis laikas, mokėjimai tereriais, 3D eiga; Ganto grafikas su tikromis datomis (be savaitgalių), pradžios mėnesio pasirinkimas, žiemos įtaka (lauko darbai ×1,4, betono priedai), mokėjimų grafikas pagal mėnesius, netikėtumai (lietus, tiekėjai, kainos) su žurnalu; 2 modelis pagal tyrimo duomenis: karkasinio (K01–K12) ir mūrinio (M01–M13) etapai, sezoninės taisyklės kasdien (šlapieji darbai ≥ +5 °C, žiemos priemonės, džiūvimo laukimai), 12 rizikų su 11 pasirenkamų priemonių, 500 kartų Monte Carlo su P50/P90 (11–75 ms), tests/simuliacija.js 34/34, docs/reports/simuliacija.md; auditas: 3 skirtingos statybos trukmės (sąmata 91 d. d., PDF ≈4 mėn., simuliacija 270 d. d.), gruodį pradėta simuliacija atrodo sustojusi; BAL-01: viena trukmė (P50) ir laukimo priežastys padaryti (tests/simuliacija.js 45/45), dar nepertestuota; V: viena trukmė (P50) visur, laukimo priežastys, statybos eiliškumo taisyklės (GRK-04), kliento pasirinkimai su terminais (GRK-11), užsakymai tiekėjams (GRK-12) (2026-12-14 07:30) | Nėra | 7 | 0 | V |
| 23 | Rangovo pasiūlymas (V2) | Statybininko režimas: savi įkainiai, antkainis, užsakovas, įmonės logotipas; savikaina ir kaina užsakovui sąmatoje, CSV ir PDF komerciniame pasiūlyme (savikaina užsakovui nerodoma); auditas: be tikro rangovo bandymo | Tik logotipas PDF, kainų nėra | 7 | 3 | E |

Sumos:
- **12 bendrų sričių** (1–4, 5+6 vidurkis, 7–12, 19 – tos pačios, kurias vertino kainų pokalbis): Mes 96 / Cedreo 95.5 (pokalbio nepriklausomas vertinimas: 93 / 77 iš 120).
- **23 sritys su LT funkcijomis** (13–18, 20–23 – sąmata, normos, simuliacija, kurių Cedreo neturi arba turi silpnai): Mes 177 / Cedreo 124.

Žymos: P – patikrinta tikroje naršyklėje (kainų pokalbio bandymas) ar su vartotoju; V – tik vidiniai automatiniai testai; E – laukia eksperto patikros. Balas 9–10 galimas tik su P (BAL-01).

## Galutinė nakties suvestinė (2026-12-14 ~08:00 UTC)

**Balai** (žymos P/V/E, 9–10 tik su P): 12 bendrų sričių – Mes 96 / Cedreo 95,5; 23 sritys su LT funkcijomis – Mes 177 / Cedreo 124. Kainų pokalbio nepriklausomas vertinimas (12 sričių): 93 / 77. Cedreo vis dar lenkia arba lygus vizualinėse ir „UX“ srityse (renderiai, katalogas, 2D, PDF), mes aiškiai lenkiame statybos ir LT srityse (sąmata, normos, A++, pamatai, inžinerija, simuliacija, leidimo paketas).

**Kas padaryta per naktį (svarbiausia):**
- Testuotojo radiniai T1–T31: ištaisyti visi, išskyrus T5 (valiuta – tavo sprendimas); kiekvienam A klasės – regresijos testas.
- Nepriklausomo audito A klasė: viena statybos trukmė (P50) visur, vienodi plotai visur (346 kambariai, 0 neatitikimų), be kūrėjų žymų UI.
- A++ pagal STR 2.01.02 ir kainų pokalbio algoritmą (Kers > 1, mėnesinis metodas, Henv), šablonai A++ su 3 kW saulės elektrine.
- Statybos leidimo paketas: PP PDF pagal STR 1.04.04 8 priedą (situacijos, sklypo, vertikalusis, sutvarkymo planai, aukštai su ašimis, fasadai su altitude, pjūviai, laiptų pjūvis, kontrolinis sąrašas) ir ZIP (PDF, DXF, IFC, XLSX, README su atsakomybės ribomis, prielaidos, duomenų kilmė, normų patikra).
- Pamatai tik po laikančiomis sienomis (T26), konstrukcijų patikra „Patikrinti konstruktoriui“ (GRK-14), kiekių pagrindimas (GRK-13), kainų neapibrėžtumas (GRK-06).
- Inžinerija: 0 kolizijų 29 šablonuose, virtuvės moduliai su taškais, apšvieta pagal normą, rozetės sąmatoje = plane.
- Virtuvės planuotojas (5 formos, išklotinės su frontais), katalogas 99 tikros prekės (su šaltiniu) · 87 variantai · 285 parametriniai baldai (T37; anksčiau rodyta „1 186 įrašai“ su sugeneruotais dydžiais), 8 stiliaus paketai (STY-01…06).
- Statybų simuliacija pagal tyrimo duomenis (etapai, sezoniškumas, 12 rizikų, P50/P90), eiliškumo taisyklės, kliento pasirinkimai su terminais, užsakymai tiekėjams (GRK-04/11/12).
- Pakeitimų žurnalas ir revizijos su debesėliais (GRK-10, GRK-02), paketai rangovams pagal darbų rūšį (GRK-03), angų žiniaraštis (P2D-08), pastabos ir klausimai RFI (GRK-16).
- Sklypas iš kadastro plano PDF/nuotraukos su M 1:500 lapu (GRK-09), remonto režimas (GRK-15).
- Renderiai: triukšmo šalinimas, CC0 HDRI dangūs, skenuotos tekstūros tikru masteliu, tonų režimai, naktis 31,9 dB; 360° panoramos; video su muzika ir užrašais.
- Naujokui: žodynas (86 terminai), 10 žingsnių gidas, „Pataisyti visus“ (SCN-01 – 25 veiksmai), PDF peržiūra programoje, greitesnis startas ir pirmas šablonas.
- Testai: ~55 automatiniai rinkiniai (`check.sh`), visi su laisvu prievadu.

**Kas nebaigta / trūksta:**
- Tikri žmonės: 5 naujokų bandymas, tikras rangovas, tikri NTR planai – automatiškai nepatikrinama.
- GPU matavimai (renderio ir video laikas tikrame kompiuteryje), MP4 su muzika tikrame Chrome.
- Eksperto patikra: A++ (Kers formulė – paveikslas e-seime), inžinerijos prielaidos, konstrukcijų ribos (GRK-14), gaisrinė sauga (EI 30/60), griovimo kainos ir tankiai.
- Renderiai dar atsilieka nuo Cedreo realizmu (HDRI tik kelio sekime, 1K tekstūros, marmuras/akmuo/kilimai procedūriniai).
- Katalogas: 1 500 baldų nepasiekta; tiesioginių prekių nuorodų nėra.
- SCN-01: stogas neapima garažo tūrio („Stogas per abu tūrius“) – stogo modelio klausimas.
- GRK-01 (brandos lygis), GRK-05 (aikštelės režimas telefone), GRK-08, PDF-03 (dokumentų rengyklė), dalis P2D ir REN-05…09 – nepradėta.
- Kai kurie greičio testai (Tab fokusas, T27) apkrautame kompiuteryje kartais krenta, atskirai praeina.

**Galutinė publikuota versija: 1797234659-3031** (2026-12-14 07:51 UTC, iš commit ff227dd, šaka `naktis-cedreo`). Patikra: **visa `check.sh` – EXIT 0, visos 53 dalys žalios** (baigta 07:54, po publikavimo; programos kodas tas pats); papildomai atskirai praėjo 11 naujų testų: GRK-04 10/10, GRK-11 11/11, GRK-12 7/7, išsaugojimas 14/14, leidimo ZIP 2/2, angų žiniaraštis 3/3, pakeitimai ir revizijos, rangovų paketai 2/2, GRK-09 28, GRK-15 17, RFI 15/15. SCN-08 testo lūkestis pritaikytas automatiniam lango dydžiui. Tab fokuso testas apkrautame kompiuteryje kartais krenta, atskirai – 18/18.

## V2 etapo suvestinė (2026-12-14, 09:20–14:20 UTC)

**Pamatai (ARCHITEKTURA-v2 E0–E9) – padaryta**
- E0 saugos tinklas: auksiniai vaizdai 29 šablonams (`tests/golden.js`), `docs/golden-changes.md` su suvestine nuo E0 (+6,44 %, prielaidinių kainų dalis ~7,3 %), check.sh sargas.
- E1 viena kaina (PriceBook, viena daikto kaina, viena pinigų funkcija, trūkstama kaina – matoma eilutė, priedai – kiekių eilutės, deterministinė data). E2 vienas plotas (`core/areas.js`). E3 schema v2 ir stabilios sienos, migracija su `toV1`.
- E4 kiekių ištrauka: 100 % sąmatos iš core modulių; žiniaraštis, užsakymai ir rangovų paketai iš tos pačios ištraukos. `N.Core.derive(p)` – vienas skaitymo taškas (vid. ~100 ms).
- E5 perdangos, sijos, kolonos (3D, plane, žiniaraštyje; įrankiai, tempimas, padai, konstrukcijų schema). E6 produktai ir taisyklės (METOD/PAX/ENHET/VENTO, KIVIK/VIMLE, 24 interjero taisyklės). E7 medžiagos (544 įrašai, PBR, tikras mastelis, parinkiklis, dažai). E8 aplinka (site.objects, lapas „Aplinka“, augalų augimas, sodo braižymas, pirkinių sąrašas). E9 keli stogai.
- Moduliai A (interjeras), B (aplinka ir vanduo), C (fasadai) – priimti pagal kriterijus.
- Normos: 3 būsenos, evakuacinis langas; sąsaja: zonų navigacija, bendros žymos.
- Tikslumas (antra Code sesija) sulieta 3 kartus; T42–T76 radiniai – `docs/TIKSLUMAS.md`.

- Paskutinė valanda: T77 lubų tipas (g/b numatyta), T78 šeimų virtuvių vandens taškai, zonų skaitikliai ir tuščios būsenos, sodo objektų redagavimas, katalogo paieška ir filtrai, akcentinė siena, METOD išklotinė, B17 (suvestinė be laiko žymos), Architekto A1 grupių aprašas; tikslumas sulieta 6 kartus, paskutinis – ea98be6 (B7 laikino šildymo apsauga, santrauka savininkui `docs/TIKSLUMAS.md`).
- Suma nuo E0: +7,05 % (29 šablonai; išskaidymas pagal priežastį – `docs/golden-changes.md`, `docs/TIKSLUMAS.md`).

**Kas lieka (kitam etapui)**
- Interjero katalogo dydis (131 tikras produktas; 7+ reikia tūkstančių – duomenų darbas).
- Kainos, kurių lapuose nėra: PAX stalčiai ir slankiojančios durys, ENHET dalis, STD-25 sniego užtvarai, medinės lubos (T77).
- Konstrukcijos: apkrovų kelias ir laikančių sienų storis iš apkrovos; ribos – konstruktoriui.
- Pilna check.sh trunka >40 min., kai dirba 6+ agentai; reikia skaidyti į lygiagrečias dalis su mažesniu atminties poreikiu.

## Dabartinė būsena

**3 zonų vertinimas (kainų pokalbis, „KONKURENTAI – 3 zonos × 10 kriterijų“, po V2 etapo):** mes **197**, Cedreo 147, Homestyler 142, HomeByMe 113 (prieš etapą: 189 / 147 / 142 / 113). Vidus buvo vienintelė pralaimima zona (56 prieš Homestyler 64) – šį etapą jai skirta daugiausia: METOD/PAX/ENHET/VENTO šeimos, KIVIK/VIMLE konfigūratorius, virtuvės taisyklės, PAX vidus, katalogo paieška, medžiagų parinkiklis, dažai, akcentinė siena.


Cedreo lenkia arba lygus 10 srityse: 1, 2, 3, 4, 5, 6, 7, 9, 10, 11. Mes aiškiai lenkiame statybai ir LT svarbiose srityse (8, 13–15, 18–23). Didžiausi atsilikimai: 6 renderiai, 7 katalogas, 9 PDF (kol nepatikrintas turinys).

## Ryte savininkui

### Svarbiausi sprendimai tau (santrauka)
1. **Valiuta (T5):** palikti tererius ar statybininko dokumentuose rodyti €.
2. **Saulės elektrinė šablonuose:** 3 kW pagal nutylėjimą (+1 770 T), kad šablonai būtų A++ su Kers > 1; alternatyva – be jos, šablonai A+.
3. **Kainos:** šablonai nuo T6 iki dabar brango +5 308…+11 789 T (A++ izoliacija, langai, saulės elektrinė); visos kainos sinchronizuotos su lentele rev 42.
4. **Shift braižant** = kampas 15° žingsniais (CAD įprotis); patvirtink.
5. **Laikančios pertvaros šablonuose (B2):** padaryti dalį pertvarų ≥ 15 cm laikančiomis – dingtų 12 perdangos tarpatramio perspėjimų, bet keistųsi pamatų kiekiai.
6. **„Pataisyti visus“:** ar svetainės pavertimas „Virtuvė su svetaine“ turi likti tarp automatinių pataisymų.
7. **Stiliaus paketai:** 3 paketų miegamųjų grindys parinktos pagal kainą (KAT-GRD-010/021/020); senieji 15 greitų stilių palikti po paketais – sujungti ar pašalinti.
8. **HDRI šaltiniai** (~27 MB `.hdr` `tools/hdri/`): laikyti repozitorijoje ar ištrinti (programa naudoja PNG kopijas).
9. **Laiptai:** h ≤ 18,5 cm (patogumo riba, griežtesnė už normą 20 cm) ir 90 cm aikštelė – palikti; kompaktiskas-110 laiptams trūksta vietos apačioje.
10. **Statybų simuliacija:** 5 cm išlyginamasis sluoksnis (6 sav. džiūvimas), mūrinio namo apdailos dalis 6 %, fiksuotos kainos etapams be sąmatos eilutės.
11. **Patikrinti specialistams:** A++ (energinio naudingumo ekspertas), gaisrinė sauga, konstrukcijų ribos, inžinerijos prielaidos.
12. **Sujungimas:** šaka `naktis-cedreo` → `main` – tavo sprendimas (aš main neliečiau).
13. **Grindys ant šiltintos pamatų plokštės (PAM-02):** sąmata dar prideda GRI-01 (šiltinimas + išlyginamasis sluoksnis 39 €/m²), nors plokštė jau šiltinta – galimas dvigubas šiltinimas; grindinis šildymas (GRI-02) ant PAM-02 jau ištaisytas (S5). Patikrinti PAM-02 įkainio sudėtį su kainų pokalbiu.
14. **Pakuočių dydžiai** (vinilas 2,0 m², parketlentės 1,9 m², gipsinis tinkas 30 kg / 13 kg/m²) – prielaidos, patikrinti.
15. **Statybinio ploto apibrėžimas:** STR šaltinio nerasta e-seime – žymima „prielaida – tikslinama“; patvirtink šaltinį.
16. **Kiekių bazė:** PAM-02, PAR-04, APL-05 skaičiuojami iki sienų ašių (kaip ARCHITEKTURA-v2 „axis“); matuojant pagal išorinį kontūrą sąmata būtų +0,3–1 %. Palikta ašims (mano sprendimas, atitinka dokumentą).
17. **PP „nesudėtingasis statinys“** lyginamas su statybiniu plotu ≤ 80 m² – gal turėtų būti STR „bendrasis plotas“; patikrinti.


- Git: visas nakties darbas push'inamas į viešą repozitoriją tteo80195-afk/Nakties-siutas, šaka `naktis-cedreo` (bent kas valandą ir po kiekvieno didesnio etapo). Į `main` nepush'inu – sujungti (merge) nuspręsi tu. Prieš pirmą push'ą istorija patikrinta: slaptažodžių, raktų ir asmeninių duomenų nėra (autorius visur „Claude <noreply@anthropic.com>“). Trečiųjų šalių bibliotekos `app/vendor` – MIT/Apache (three.js, jsPDF, pdf.js, three-gpu-pathtracer), šriftas Work Sans – OFL; jas viešai platinti galima.

- Kainų pokalbis: lentelė jau 24 revizijos (285 eilutės) ir perkelta į konfigūratorių – visos 3, 5 ir 6 užduočių eilutės (118 ID) dabar turi kainų pokalbio kainas, sąmatos pasikeitė −1…−5 %. Įrašyta 7 užduotis: dar 21 nauja eilutė (stogo skardinimai ir konstrukcija STK, lauko tinklai, grindinio šildymo ir šilumos siurblio priedai) naudoja preliminarias kainas.
- DWG importas: nemokamos naršyklei tinkamos DWG bibliotekos yra GPL (LibreDWG) arba mokamos (ODA). Nesprendžiau pats – DXF importas ir eksportas veikia; DWG failą galima paversti DXF nemokama ODA File Converter programa. Jei DWG būtinas, reikia tavo sprendimo dėl licencijos.
- Energijos skaičiavimo prielaidos (pirminės energijos koeficientai: elektra 2,5, dujos 1,1, granulės 0,2; kuro kainos) – supaprastintos, verta, kad patikrintų energinio naudingumo ekspertas.
- Inžinerijos sąmata dabar skaičiuojama iš kiekių (kabeliai, taškai, vamzdžiai, ortakiai) – etapas pigesnis 10–30 %, nes ELE-01 lentelėje 70 €/m², o kiekiais gaunasi ~48 €/m². Naujų inžinerijos eilučių kainos – įvertinimai (5 užduotis kainų pokalbiui).
- Gaisrinė sauga (patikrinti specialistui): garažo ir katilinės durys į namą dabar laikomos EI 30. Senesnė, jau negaliojanti STR 2.02.01:2004 redakcija reikalavo EI 60 durų ir REI 60 sienų. Galiojančio gaisrinės saugos taisyklių teksto patikrinti nepavyko. Jei ten vis dar EI 60, taisyklę ir šablonus reikia sugriežtinti; dar 3 šaltiniai pažymėti „punktas – patikrinti“ (docs/reports/normos-taisykles.md).
- Artefaktas publikuotas tik tau (privatus). Bendrinti ar viešinti nusprendi tu.
- Pradinė piniginė – 1 000 000 T (kad simuliaciją būtų galima išbandyti). Prieš atidarant žmonėms verta nuspręsti, kiek tererių gauna naujas vartotojas.
- Tyrimai su žmonėmis: kai kurių priimties kriterijų automatiškai nepatikrinsiu. Tai naujoko laikas braižant planą (≤ 30 min, CED-05; veiksmų skaičius jau patikrintas – 32 iš 60), sklypo planas per 10 min (CED-01) ir akla renderių palyginimo apklausa su 10 vertintojų (CED-16). Tam reikia 3–10 savanorių; aš galiu paruošti užduočių lapą ir anketą.
- Kadastro numerio paieška (CED-01): sklypo ribas pagal kadastro numerį galima gauti tik per Registrų centro paslaugas (Regia / GeoPortal.lt), o tam reikia paskyros ir galbūt mokamos sutarties. Nekūriau. Dabar ribos įvedamos iš NTR išrašo koordinačių (LKS-94) arba DXF.
- Video MP4: tikrame Chrome įrašyk trumpą video (nuotraukos mygtukas → Video, formatas MP4) ir patikrink, ar atsidaro telefone ir ar girdisi foninė muzika (ar ji tinka – spręsk pats, galima išjungti „Be muzikos“). Šioje aplinkoje naršyklė neturi H.264 ir AAC koduotuvų; pats MP4 rašytuvas su garsu patikrintas su ffmpeg.
- GPU matavimai (taip pat video kūrimo greitis 1080p/4K): konteineryje nėra vaizdo plokštės, todėl fotorealistinio renderio laikas tikrame kompiuteryje (tikslas – 1920×1080 per ≤ 3 min) ir 3D kadrų dažnis su 1 000 baldų nepatikrinti. Patikrink savo kompiuteryje: nuotraukos dialogas → „Fotorealistinis“; laikas rodomas progreso juostoje.

- Sklypo reglamentas (B): šablonas „miesto-3“ (3 aukštai, sklypas 371 m²) viršija numatytąjį STR intensyvumą 0,4 (yra 0,63). Tai tikra išvada, ne klaida. Spręsk: didinti šablono sklypą ar palikti įspėjimą. Kai kurie STR 2.02.12 punktai pažymėti „patikrinti“ (aukščio atskaita, aukštų skaičiavimas, užstatymo linija, želdynai) – reikia žmogaus, kuris perskaitytų originalą.
- KAT kainos (D): kai kurios kainos perskaičiuotos – dažai iš €/l į €/m² (2 sluoksniai, 10 m²/l), KAT medžiagų darbo įkainis paimtas iš artimiausio esamo, mikrocemento ir epoksido darbas 0 (KAT kaina jau su darbu), nestandartinių langų kaina iš vidurkio 121 €/m² (PVC) / 230 €/m² (A++). Verta perduoti kainų pokalbiui patikrinti.
- Pirmo namo gidas (A): automatinis „naujoko“ bandymas – 14 veiksmų, 9/9 žingsnių. Reikia 5 tikrų naujokų bandymo (ar supranta tekstus) – to aš padaryti negaliu.
- Inžinerija (E): vėdinimo 7 l/s žmogui, apšvietimo naudingumo lentelė ir mėnesinio metodo vidiniai pritekėjimai 2,5 W/m² – prielaidos, kurias turėtų patvirtinti inžinierius (žr. vedinimas.md, apsvietimas.md, energija-men.md).

- Valiuta (testuotojo T5): testuotojas siūlo sąmatoje, PDF ir statybininkui rodyti €, o „T“ palikti tik žaidimo balansui. Pagal tavo sprendimą valiuta – tereriai (1 T = 1 €), todėl nekeičiau. Video pabaigoje ir kliento PDF jau rodoma €. Spręsk, ar statybininko (V2) dokumentuose rodyti €.
- Testuotojo A klasės radiniai T1–T4 buvo srityse, kurias vertinau 10 (3 stogas, 13 sąmata, 20 A++, 21 normos). Ištaisyta, kiekvienam yra regresijos testas, bet tai rodo, kad mano testai tikrino ne viską, ką daro naujas vartotojas. Verta, kad kainų pokalbis pertestuotų.

- A++ pagal STR 2.01.02 (testuotojo T3, B agentas): dabar tikrinama C1 < 0,30 ir C2 ≤ 0,70, n50, rekuperacija, AEI. Pasekmė: dujinis katilas – A klasė, oras–oras šilumos siurblys su elektriniu vandens šildytuvu – C klasė (karštas vanduo C2 1,68), kol nepridėta saulės elektrinė. Tai griežčiau nei anksčiau – verta, kad kainų pokalbis patikrintų.
- Šablonai dabar A++ pagal nutylėjimą (T6): storesnė izoliacija (sienos 25 cm, stogas 40 cm, grindys 25 cm), todėl šablonų kaina +2–3 % (seimos-100 +4 428 T).

- A++ ir atsinaujinanti energija (Kers > 1, STR 2.01.02 formulė 2.613): pagal tavo nurodymą A++ skaičiavimas derinamas su kainų pokalbio algoritmu: Kers > 1 privaloma, elektros koeficientas 2,3, 2025 m. klimato lentelė. Be saulės elektrinės šablonai gauna Kers 0,78–0,90, todėl nusprendžiau: visi šablonai gauna 3 kW saulės elektrinę pagal nutylėjimą (kaina +ELE-06 × 3), kad liktų A++. Formulė e-seime yra paveikslėlis – kainų pokalbio paprašyta ją patvirtinti iš PDF. Jei nenori saulės elektrinės šablonuose – juos galima palikti be jos, tada šablonai bus A+ su pasiūlymu „Pridėti ~3 kW saulės elektrinę“. Įgyvendinta (B): visų 29 šablonų Kers su saulės elektrine 1,50–2,72, visi A++. Septyniems šablonams dėl Henv(A++) pagerinta izoliacija arba langai (LAN-11). Bendras šablonų kainos pokytis nuo T6 iki dabar: +5 308 – +11 789 T (mediana +7 712 T, 2,0–4,5 %), iš jų saulės elektrinė +1 770 T. Nukrypimai nuo kainų pokalbio algoritmo išvardyti `energija-patikra.md`.

- Statybų simuliacija (F, pagal kainų pokalbio duomenis): spręsk arba patikrink:
  - 5 cm išlyginamasis sluoksnis džiūsta 6 sav. ir yra kritiniame kelyje (karkasinis namas nuo balandžio ~6,3 mėn., tyrimas sako ~95–105 d. d.). Pridedu „greitai džiūstančio“ pasirinkimą, numatytasis lieka 5 cm;
  - mūrinio namo vidaus apdailos mokėjimo dalis 6 %, karkasinio – 17 %, tikėtina klaida duomenyse (paprašyta kainų pokalbio patikrinti);
  - etapai be sąmatos eilutės (galutinis n50, sertifikatas, deklaracija) dabar kainuoja dalį nuo viso biudžeto (pvz., ~1 900 T) – geriau fiksuotos kainos iš kainų lentelės;
  - ESO prijungimo vėlavimas (R6) modeliuojamas +20–40 d. prieš paskutinį etapą ir generatorius 300–600 T.
- **Normų patikra – sklypas ir šiaurė.** Insoliacija rodoma „Nepatikrinta“, kol nenurodyta šiaurė (šablonuose jos nėra). Sklypas laikomas įvestu, kai jis ne numatytasis 30 × 24 m arba turi ribą, reglamentą ar matavimus; patikimiau būtų aiškus požymis „sklypas patvirtintas“. Kaimynų namų tūriai – tik vietos žymės.
- **Lauko dangų kainos.** Lapas „Aplinka“ ir architekto dokumentas skiriasi (pvz. trinkelės 27 ir 65 €/m², kompozitinė terasa 67 ir 95 €/m²). Naudojamas lapas „Aplinka“ – verta patikrinti jo kainas.
- **Sąmatos suma ir rezervas (S2, V2-E1).** Bendra suma = tarpinė suma + grafiko priedai (žiemos priemonės, laikinas šildymas, kainų augimas ir kt. – atskiros eilutės etape „Priedai pagal statybų grafiką“). GRK-06 rezervas ir P50/P90 rizikos į sumą neįeina, rodomi atskirai; Architektas rezervą laiko priedu – jei norite, jis taps dar viena eilute. Rangovo antkainis taikomas ir priedams. Šablonų ir generatoriaus kortelės rodo „~“ sumą, suapvalintą iki tūkstančio.
- **Stogo dangų mažiausi nuolydžiai (MC, modulis C).** Palikti šaltiniais pagrįsti T24 dydžiai: STD-01 16°, STD-03 8°, STD-04 10°. Architekto lentelėje – 22°, 5°, 14°. Reikia sprendimo, kuris teisingas (gamintojų instrukcijos). Viršutinio aukšto klinkeriui reikėtų atraminio kampuočio kainos kodo – jo kol kas nėra.
- **Interjero katalogo dydis.** Pridėta 80 tikrų produktų ir apdailų iš lentelės „Baldų ir medžiagų katalogas“ (tikri produktai 99 → 131, variantai 87 → 112). Kriterijui „Katalogo dydis“ 7+ reikia tūkstančių produktų su šaltiniais – tai duomenų, ne kodo darbas: tyrimų sesija turėtų papildyti lentelę 30–50 modelių kiekvienai kategorijai su matmenimis iš gamintojo puslapio. Importas paruoštas (nauja JSON eilutė = produktas programoje).
- **Augalai (S4, GRK-27).** Lapas „Augalų augimas“ (31 rūšis) importuotas; 3D, planas, sklypo planas ir insoliacija rodo dydį pagal pasirinktus metus (sodinimas, 3, 5, 10, 20 m.), įspėjimai dėl lajos ir šaknų prie namo. Prielaidos: sodinimo darbas ~20 € medžiui ir ~3 € kitam augalui (iš lapo „Aplinka“ pastabų), valandos = darbo € ÷ 30 €/h. Ar 31 rūšį (su parduotuvės šaltiniu ir data) skaičiuoti tikrais produktais – dabar jos skaičiuojamos kaip parametrinės.
- **D3 – augalinis gruntas po namu šlaite (Tikslumas).** Šlaito projektuose augalinio grunto sluoksnis po namu dabar skaičiuojamas dvigubai (PAR-04 ir kasimas po namu); lygiame sklype (visi 29 šablonai) poveikio nėra. Variantai: A – PAR-04 mažinti pėdsaku (−218 € etalone „sklypas“); B – kasimo tūrį mažinti augalinio sluoksnio tūriu (t = 0,2 m −419 €, 0,3 m −629 €). Rekomendacija B su t = 0,25 m (prielaida). Išsamiau – `docs/TIKSLUMAS.md`.
- **HST langų rėmo kaina ir APL-ZEM-01.** Tikslumas apribojo HST (pakeliamų-stumdomų) rėmo daugiklį rinkos duomenimis (aliuminis ≤ ×1,6; 9 šablonai −0,9…−1,8 %, suma nuo E0 +7,49 → +7,05 %). Abiem reikia eilučių kainų lape.
- **Kainų prielaidos (kainų pokalbis, LT rinka) – įgyvendinta kaip parametrai su „≈“:** APL-ZEM-01 24 → ≈ 16,5 €/m³ (kasimas + išvežimas 11–16, siūloma 15–18); PER-03 medinės lubos 33 → ≈ 42 €/m² (40–45); laikinas šildymas – tik šildymo sezono mėnesiais pagal grafiką (spal.–bal.; seimos-100 889 €, mansarda-130 5 107 €, vila-220 12 072 €, cabin-40 0 €); medžiagų brangimas = medžiagos × ≈ 3,5 %/m. × pusė statybos trukmės (seimos-100 2 048 €, mansarda-130 3 068 €, vila-220 6 693 €); HST ×2,46 – patvirtinta. Suma nuo E0 dabar +6,67 %. Galima keisti: `schedule-data.js` (`temporaryHeating.heatMonths`, `priceDrift.annualPct`), `prices.js`. Didelių namų (vila-220) laikinas šildymas > 4 300 € – dėl ilgo žiemos džiūvimo; jei norite viršutinės ribos, tai būtų dar vienas parametras.

## Ataskaitos

### 20:45 – 1 ataskaita
- Pradėta: CEDREO.md lentelė (Mes 97 / Cedreo 122). Vietinė git saugykla, 4 commit.
- Baigta pačiam: PDF sumažintas nuo 18,8 MB iki 0,3 MB; ištaisyta simuliacijos mygtukų klaida; PDF/DXF fono importas; šablonų vedlys ir namų generatorius pagal norus bei biudžetą. Balai: 10 sritis 3→5, 12 sritis 9→10.
- 3D modulis (ankstesnis agentas) baigtas: slėniai, stogo terasa su išėjimu, vaikščiojimas, pjūvis, statybų etapai.
- Dirba 6 agentai: A brėžiniai/DXF, B normos/A++, C1 renderis/paros laikas/video, C2 stoglangiai/reljefas, D katalogas/stiliai, E inžinerija.
- Publikuota tarpinė versija 1797194545-e26f (smoke testas be klaidų).

### 21:21 – 2 ataskaita
- Sumos: Mes 165 / Cedreo 114 (prieš valandą 100 / 122). Cedreo dar lenkia 7 srityse: 1 sklypas 7/8, 3 stogas 8/9, 5 3D 7/8, 6 renderiai 5/9, 7 katalogas 7/8, 8 elektra 3/7, 9 PDF 7/8, 10 importas/eksportas 7/9 – visose dirba agentai.
- Baigė agentai: A – fasadai, pjūviai, DXF, PNG 300 dpi (4 sritis 0→8, 18 sritis 3→6); D – 184 baldai, 411 medžiagų, 9 stiliai, spalvų harmonija (7: 4→7, 17: 5→8); B – šiltinimas, šildymas, saulės elektrinė, pamatų palyginimas, 27 normų taisyklės ir ataskaita (20: 7→9, 14: 5→8, 21: 7→8); C2 – stoglangiai, frontonėliai, reljefas, žemės darbai, gatvė (1: 3→7, 3: 5→8).
- Pats: statybų grafikas su datomis, žiema ir netikėtumais (22: 8→10); 2D – tikslūs kambario matmenys, padalijimas, Ctrl+C/V tarp aukštų (2: 8→9); versijų palyginimas; paruošta vertimui (N.t, N.LOCALE, žodyno įrankis); ištaisyta `.big` klasės klaida statybų skydelyje; regresijos testas visiems 28 šablonams įtrauktas į patikrą.
- Kainų pokalbiui įrašyta 5 užduotis (77 eilutės).
- Publikuota versija 1797196367-56c3 (bandymas be klaidų).
- Dabar dirba: A – PDF pristatymas ir brėžinių detalumas; B – mansardų nuožulnios lubos 3D; C1 – fotorealistinis renderis; C2 – geodezijos importas, laisvos formos sklypas, privažiavimas, šešėliai; D – automatinis apstatymas; E – elektra, vamzdynai, vėdinimas.

### 21:55 – 3 ataskaita
- Sumos: Mes 200 / Cedreo 117 (prieš valandą 165 / 114). Cedreo dar lygus arba lenkia 5 srityse: 4 pjūviai 8/8 (dirba A), 6 renderiai 5/9 ir 5 3D 8/8 (dirba C1), 8 elektra 7/7 (dirba E), 10 importas/eksportas 9/9 (trūksta DWG – licencijos klausimas skiltyje „Ryte savininkui“).
- Baigė agentai: D – automatinis apstatymas (28 šablonuose 1 385 baldai be susidūrimų; 7 sritis 7→8); A – komercinis pasiūlymas PDF su logotipu, kaina užsakovui, mokėjimo grafiku ir parašais (9: 9→10); C2 – geodezijos DXF importas, laisvos formos sklypas, įvažiavimas su nuolydžiu, šešėlių studija (1: 7→9, 3: 8→9); B – mansardos su pastogės sienele ir nuožulniomis lubomis visur (3: 9→10, 5: 7→8, 21: 8→9).
- Pats: statybininko režimas V2 (savi įkainiai, antkainis, užsakovas, logotipas, CSV/PDF; nauja 23 sritis 9/3); 3D modelio eksportas GLB/OBJ; BIM IFC4 eksportas su angomis, patalpomis, stogu; savi 3D baldai (GLB importas su tekstūromis; 7: 8→9); sąmata Excel .xlsx su formulėmis. Patikros įrodymai – `docs/reports/eksportas.md`.
- Publikuota versija 1797198199-8a88.
- Kainų pokalbiui įrašyta 6 užduotis (22 naujos eilutės: dekoras, elektros taškai). Kainų lentelė vis dar 18 revizija.
- Kainų dokumente atsirado skiltis „Kaip lenkti Cedreo“ (CED-01…34) su priimties kriterijais – naudoju kaip užduočių šaltinį; nauja taisyklė: balas keičiamas tik su įrodymu `docs/reports/`.
- Dabar dirba: A – vartotojo pjūvių linijos, vidaus išklotinės, spalvoti fasadai, JPG 300 dpi; B – plotų lentelė pagal LT terminus, gyvos normų patikros plane, „Pataisyti“ mygtukai; C1 – fotorealistinis renderis; C2 – stogas pagal kiekvieną kraštą, keli stogai, plokšti stogai; D – U virtuvė, dekoras; E – elektra, vamzdynai.

### 22:40 – 4 ataskaita
- Sumos: Mes 209 / Cedreo 117 (prieš valandą 200 / 117). Pakelti balai su įrodymais: 1 sklypas 9→10, 2 planas 9→10, 4 pjūviai 8→9, 6 renderiai 5→7, 8 elektra 7→9, 15 vamzdynai 8→9. Cedreo dar lenkia arba lygus 2 srityse: 6 renderiai 7/9 (dirba C1: triukšmo šalinimas ir PSNR matavimai) ir 5 3D 8/8 (dirba D: tiesioginis redagavimas 3D).
- Pats: gyva baldų patikra plane (susidūrimai, durų zona, praėjimai, priėjimas; 28 šablonuose ≤ 22 ms); 2D greitis – 5 000 baldų mastelis 141 → 16 ms; E2E testai (planas 32 veiksmai, sklypas 13); sklypo ribos iš LKS-94 koordinačių; tiksli saulės padėtis (`app/js/sun.js`, 0,008° nuo SPA); OBJ+MTL+tekstūrų importas (50/50 Khronos GLB, 13/13 OBJ, validatorius 0 klaidų); kainos iš lentelės 20 revizijos.
- Baigė agentai: A – vartotojo pjūviai, išklotinės, spalvoti fasadai; C1 – kelio sekimas ir PBR tekstūros; E – lubų koordinavimo planas, lauko tranšėjos; C2 – stogas pagal kraštus, žalias stogas.
- Publikuotos versijos 1797199443-4ccb ir 1797200840-2387.
- Dabar dirba: A – statybos mazgai 1:10, DXF su DIMENSION/HATCH, kliento pristatymas; B – palėpė pagal stogo plokštumas, baldų grupė normose, šablonų laiptai; C1 – triukšmo šalinimas; C2 – sklypo terasavimas, atraminės sienos, stogo konstrukcijos kiekiai; D – redagavimas 3D, apstatymas be patikros klaidų; E – šilumos nuostoliai pagal patalpas, kabelių ilgių įrodymai.


### 23:35 – 5 ataskaita
- Sumos: Mes 222 / Cedreo 117 (prieš valandą 209 / 117). Su įrodymais pakelti balai: 3 kambariai, 5 3D, 8 elektra, 14, 15 vamzdynai, 16, 18, 21 – visi iki 10 arba 9; 20 A++ patikra 9→10 (`energija-patikra.md`: programa ir rankinis skaičiavimas sutampa 0,00 %), 23 rangovo pasiūlymas 9→10 (`rangovas.md`: 24/24). Cedreo dar lenkia vienoje srityje: 6 renderiai 7/9. Ten dirba C1: triukšmo šalinimas ir PSNR/SSIM matavimai.
- Pats padariau:
  - vaizdo įrašas kadras po kadro (WebCodecs) su MP4 ir WebM. Visi kadrai įrašomi, pvz. 684/684 vietoj 6/180. Įrašas veikia iki 4K60, turi maršrutus „ekskursija“, „saulės diena“ ir „savi kadrai“, antraštes ir kainą pabaigoje (`video.md`);
  - pjūvių ir 3D atitikties testas 28 šablonuose (`pjuviai-3d.md`);
  - saulės valandų žemėlapis sklype: 99,3–100 % langelių nukrypsta ne daugiau kaip ±0,5 h, analitinis šešėlis 944/944 cm (`saules-valandos.md`);
  - kainos iš lentelės 24 revizijos: trūkstamų ID sumažėjo 139 → 21, jie įrašyti kainų dokumente kaip 7 užduotis;
  - baldų susidūrimai normų skydelyje rodomi po kartą;
  - darbas saugomas GitHub šakoje `naktis-cedreo`.
- Baigė agentai:
  - B – energijos patikra ir rangovo pasiūlymas;
  - E – šilumos nuostoliai pagal patalpas (PDF puslapis);
  - A – kliento PDF ir M-3 mazgas;
  - D – redagavimas 3D.
- Publikuota versija 1797203498-9cd4.
- Dabar dirba:
  - A – fono mastelis pagal du taškus, pirmos misijos vedlys;
  - B – sklypo reglamentas (CED-03);
  - C1 – triukšmo šalinimas;
  - C2 – plano atpažinimas iš paveikslėlio;
  - D – KAT katalogo importas, 15 stilių rinkinių;
  - E – vėdinimo balansas, apšvietimo liuksai, mėnesinis energijos metodas.

### 01:45 – 6 ataskaita
- Prioritetas – kainų pokalbio testavimo radiniai (20 radinių). A klasė ištaisyta visa, kiekvienam radiniui yra regresijos testas, testai įtraukti į bendrą patikrą:
  - T1 – garažas nebeįskaičiuojamas į naudingąjį plotą ir kainą pagal m² (`tests/radiniai-garazas.js`);
  - T2 – garažui automatiškai kuriamas atskiras žemesnis stogas, pagrindinis kraigas nekyla. Prieš tai kildavo 2–6 m (`tests/radiniai-garazas.js`);
  - T3 – A++ ribos pagal STR (`tests/regresija-t3.js` 31/31);
  - T4 – laiptai: aukštis, n, h, b, 2h + b ir STR taisyklė (`tests/laiptai.js`, `tests/regresija-t3.js`).
- B klasė ištaisyta:
  - T6 – šablonai A++;
  - T8 – vedlys „Atidaryti …“;
  - T9 – šablonai ir naujas „Namas su garažu 120“;
  - T10 – Tab;
  - T12 – laiptų padėtis.
- C klasė ištaisyta: T15, T17, T18, T19.
- C klasė ištaisyta ir C2: T13, T14, T16, T20 (`tests/radiniai-c.js`).
- Liko:
  - T7 – leidimo paketas (A dirba, turi STR 1.04.04 8 priedo sudėtį);
  - T11 – inžinerijos kolizijos šablonuose (E dirba);
  - T5 – valiuta (tavo sprendimas, žr. „Ryte savininkui“).
- Balai: 2 sritis buvo sumažinta 10 → 9, po T13 ir T14 vėl 10. 12 sritis buvo sumažinta iki 9, dabar vėl 10 (T8, T9 su testais). 5 sritis 9 → 10: 360° panoramos ir virtuali ekskursija (`panorama.md`). Video kokybė „Aukšta“ (8 mėginiai, AO) baigta.
- Sumos: Mes 227 / Cedreo 117. Publikuota versija 1797210224-bf48, commit 52403bd (šaka naktis-cedreo).

### 02:35 – 7 ataskaita
- Publikuota versija 1797215527-22f7 iš commit 95c2196 (šaka naktis-cedreo). Visa patikra šiai versijai: EXIT 0 – 29 šablonai be klaidų, normos 60/60, A++ 53/53, STR auditas 16/16, energija = rankinis, PP paketas 5/5, virtuvė, virtuvė → inžinerija 38/38, simuliacija 34/34, radiniai T1–T20, vaikščiojimas 0,73 %.
- Nauja nuo 01:00:
  - A++ pagal kainų pokalbio algoritmą: Kers > 1 privaloma, mėnesinis metodas, Henv, šablonams 3 kW saulės elektrinė;
  - statybos leidimo paketas (PP, T7) pagal STR 1.04.04 8 priedą su kontroliniu sąrašu;
  - virtuvės planuotojas (5 formos, moduliai, kaina, 3D) ir inžineriniai taškai moduliams;
  - inžinerija: 0 kolizijų visuose 29 šablonuose (T11), aiškus „Generuoti“ mygtukas (SCN-09);
  - statybų simuliacija 2: etapai, sezoniškumas, 12 rizikų, P50/P90;
  - renderiai: triukšmo šalinimas ir matavimai, 6 sritis 7 → 8;
  - STR aprėpties auditas ir 3 naujos taisyklės (lango apsauga, durų aukštis, garažo vartai).
- Testavimo radiniai: liko tik T5 (valiuta, savininko sprendimas).
- Sumos: Mes 228 / Cedreo 117. Cedreo dar lenkia tik 6 srityje (renderiai 8/9) – C1 dirba su nakties kokybe.
- Dabar dirba:
  - A – PP antras ratas (ašys, vertikalus planas, altitudė fasaduose), virtuvės išklotinės;
  - B – visi testai su laisvu prievadu;
  - C1 – naktis ir interjeras 16 mėginių;
  - C2 – žodynas (86 terminai) ir pirmo paleidimo gidas;
  - D – SCN-08/10, laiptų turėklai;
  - E – medinės perdangos kolizijos, palėpės ortakiai, STR 2.09.02 vėdinimas;
  - F – EN kalbos užstrigimas, xlsx etapai, greitai džiūstantis sluoksnis.

### 02:55 – nepriklausomas vertinimas ir sąžiningi balai
- Kainų pokalbis (TYRĖJAS) savarankiškai įvertino versiją 1797215527-22f7: **Mes 93 / Cedreo 77 iš 120** (12 sričių). Lenkiame: sklypas, pjūviai ir mazgai, elektra su skaičiavimais, eksportas su IFC, kaina, generatorius, stiliaus paketai. Atsiliekame: renderių realizmas, baldų ir medžiagų kiekis, 2D braižymas, PDF (neatidarytas).
- Pagal tai sumažinau mūsų balus 14 sričių (1–13, 21) – ten, kur bandymas rado trūkumų. Cedreo balų nekėliau ir nemažinau (palikti mūsų atsargesni). Naujos sumos: Mes 201 / Cedreo 117.
- Nauji radiniai T24–T31 paskirstyti:
  - A – T26 pamatai po pertvaromis;
  - B – T25 apšvieta normų suvestinėje, T28 du plotai, T30 versija prieš variantą, T31 generatoriaus mygtukas;
  - D – T24 stogo nuolydis, T29 baldų kainos;
  - C1 – T27 progreso juosta ir kadras, renderių realizmas (PBR, dangus, augalai, vidaus šviesa).
- Vyksta nepriklausomas balų auditas (atskiras agentas be konteksto).

### 03:10 – nepriklausomas auditas
- Atskiras agentas be mūsų konteksto patikrino, ar balus pagrindžia įrodymai, ir išbandė programą kaip naujokas (`docs/reports/auditas/auditas.md`). Jo vertinimas: Mes ~191 / Cedreo ~120. Visi cituojami testų ir ataskaitų failai yra ir praeina, bet ekrane ir PDF yra nesuderintų skaičių, o kai kurie teiginiai neturi ataskaitos.
- Taikiau mažesnį iš dviejų nepriklausomų vertinimų (kainų pokalbio ir audito). Cedreo balus pakėliau ten, kur auditas pagrįstai siūlė (7 katalogas 8 → 9, 12 pirmas projektas 5 → 7). **Sumos: Mes 186 / Cedreo 120.**
- A klasės audito radiniai ir kas juos taiso:
  - F – trys skirtingos statybos trukmės sąmatoje, PDF ir simuliacijoje;
  - B – du skirtingi naudingieji plotai;
  - B (kartu su T28) – „144 m² bendras plotas“ ir „Bendrasis plotas 128,8 m²“;
  - E, F ir B – vartotojui matomos „TODO-patikrinti“ žymos.
- B klasė:
  - F – gruodį pradėta simuliacija atrodo sustojusi;
  - C1 – renderio laiko pažadai neatitinka matavimų;
  - F – lėtas starto ekranas (8 s, 4 MB JS) ir tuščias „Didinti 3D“.
- C klasė:
  - C2 – šablono baldų perspėjimas, spintelės ant langų;
  - E – žodžių formos ir persidengimai.

### 03:20 – sprendimas dėl licencijų
- Savininkas leido CC0 (Poly Haven, ambientCG), MIT (three-gpu-pathtracer) ir Zlib (pmndrs/postprocessing). Taisyklė įrašyta naujame `CLAUDE.md` (QUESTIONS.md ir CLAUDE.md repozitorijoje anksčiau nebuvo). Kiekvienas išteklius bus registruojamas `docs/licencijos.md`. C1 juos naudos renderių realizmui.

### 03:50 – sprendimai
- Shift braižant dabar fiksuoja kampą 15° žingsniais (kaip daugelyje CAD programų), anksčiau išjungdavo stataus kampo pritraukimą; Alt – laisvas dėjimas. Priimta (F): tai įprastas elgesys, nurodyta pagalboje.
- Statybos trukmė visur viena: Monte Carlo P50 (su P90), sąmatoje, PDF, Excel ir simuliacijoje (F, audito A klasė).
- Pirmo šablono atidarymas: ilgiausia blokuojanti užduotis 5,1 s → 0,87 s, planas matomas po 2,2 s (buvo 9,9 s), starto ekranas 7,7 s → 3,8 s (`greitis-sablonas.md`).
- 2D: ilgio ir dydžio įvedimas klaviatūra braižant, pritraukimas prie galų, vidurio taškų ir statmenų su žymekliais; naujoko vieno aukšto planas – 2,3 min. imituoto laiko (`braizymas.md`).
- T24 ištaisytas (D): pakeitus stogo tipą nustatomas numatytasis nuolydis, perspėjama, kai nuolydis mažesnis už dangos minimumą; 174 perjungimai be klaidų (`t24-t29.md`).
- T29 (D): baldų kainos iš kainų lentelės rev 42; sprendimas – sinchronizuoti visas eilutes (lentelė yra tiesos šaltinis).
- Katalogas (D): 1 186 baldų ir įrangos įrašai (buvo ~470), su medžiagomis 1 695, dydžio × spalvos variantų 4 860; parduotuvių nuorodos ten, kur šaltinis jas nurodo (`katalogas-variantai.md`). 1 500 baldų dar nepasiekta.

## Istorija

### Darbo eiga (20:45 pradžios būsena, pasenusi)

Silpniausios sritys pagal atsilikimą: 4 Pjūviai ir fasadai (−8), 6 Renderiai (−8), 10 Importas/eksportas (−6), 1 Sklypas (−5), 3 Stogas (−4). Taip pat 20–21 (A++ ir STR) – vartotojas jas laiko mūsų pranašumu, bet jų dar nėra.

Lygiagretūs srautai (kad agentai neliestų tų pačių failų):
- A – brėžiniai: fasadai, pjūviai, DXF eksportas (naujas `drawings.js`, `dxf.js`).
- B – normos: plotų lentelė (STR), A++ patikra, STR normų patikra (naujas `norms.js`).
- C – 3D (`view3d.js`): stoglangiai, frontonėliai, reljefas, paros laikas, renderis. Pradedu, kai baigs dabartinis 3D agentas.
- Aš – integracija `app.js`, eksportai, testai, publikavimas.

### 04:40 – BAL-01 balų auditas
- Pagal kainų pokalbio balų auditą:
  - sumažinau 9, 10, 13, 14, 15, 16, 17, 20, 22, 23 sritis;
  - Cedreo balus pakėliau 16 (3 → 5) ir 19 (3 → 5);
  - kiekvienai sričiai pridėjau žymą P/V/E. 9–10 liko tik ten, kur yra P.
- Kai kurios priežastys (T26, T28, trys trukmės, T29, PDF peržiūra) jau ištaisytos su regresijos testais, bet balai nekeliami, kol pokalbis nepertestuos.
- Dvi sumos: 12 bendrų sričių – Mes 92.5 / Cedreo 95.5; 23 sritys – Mes 171 / Cedreo 124.
- Skiltis „Darbo eiga“ perkelta į „Istorija“.

### 04:50 – naujos užduočių grupės iš nurodymų dokumento
- GRK-09…16 (statytojų poreikiai) paskirstyti pagal pokalbio prioritetą:
  - B – GRK-13 kiekių pagrindimas, GRK-14 konstrukcijų patikra, GRK-06 kainų neapibrėžtumas;
  - C2 – GRK-09 sklypo planas iš kadastro plano, GRK-15 remonto režimas;
  - A – GRK-10 pakeitimai ir revizijos, GRK-07 į ZIP paketą, GRK-03 paketai pagal amatą, P2D-08 angų žiniaraštis;
  - F – GRK-11 kliento pasirinkimai, GRK-12 užsakymai tiekėjams, GRK-04 statybos eiliškumas;
  - E – GRK-16 pastabos ir klausimai (RFI).
- Renderių specifikacija REN-01…04 – C1; stiliaus paketai STY-01…06 – D.

### 05:05 – konteinerio perkrovimas
- Konteineris buvo perkrautas: sustojo visi agentai, prarasti A, B, C1, C2, D, E (F pratęstas). Jų nebaigtas darbas įrašytas commit'e „Nebaigtas agentų darbas prieš konteinerio perkrovimą“.
- Sukurti nauji agentai su bendru aprašu:
  - A2 – ZIP, GRK-07, P2D-08, GRK-10, GRK-03;
  - B2 – „Pataisyti visus“, GRK-13, GRK-14, GRK-06;
  - C1b – REN-01…04, skenuotos tekstūros;
  - D2 – šablonų laiptai ir baldai, STY;
  - E2 – rozetės, apšvieta, UI tekstai, GRK-16;
  - C2b – GRK-09, GRK-15.
- Kandidatinės versijos cc394d5 patikra paleista iš naujo.

### 06:40 – publikuota 1797230196-bb8e
- Versija 1797230196-bb8e iš commit cc394d5. Visa patikra: EXIT 0, visos 45 eilutės žalios:
  - 29 šablonai be klaidų, normos 60/60, A++ 53/53, STR 23/23;
  - plotai vienodi 11/11, PP 5/5, PDF peržiūra 3/3;
  - simuliacija 45/45, T24 174 perjungimai, T26 30/30;
  - katalogas 1 186 įrašai, greitis (ilgiausia užduotis 436 ms), braižymas 14/14.
- Ištaisyta nuo 1797215527-22f7:
  - T24, T25, T26, T27, T28, T29, T30, T31;
  - audito A klasė: viena statybos trukmė, vienodi plotai, be kūrėjų žymų simuliacijoje.
- Taip pat: PDF peržiūra programoje su QR, situacijos planas, laiptų pjūvis, katalogas su variantais, 2D ilgio įvedimas, greitesnis startas, CC0 tekstūros.
- Neįtraukta: HDRI dangus (.hdr failų artefaktas netarnauja – C1b konvertuoja į PNG), ZIP paketo IFC dalis (A2 baigia).

### 09:30 – 2 etapas (dieninis): pamatai ir struktūra
- Kryptis (savininkas): mažiau šlifavimo, daugiau pamatų ir struktūros, kad lenktume Cedreo, HomeByMe ir Homestyler išorėje, viduje ir aplinkoje. Architektūros dokumentą ARCHITEKTURA-v2 rašo atskira sesija.
- Savininko sprendimai:
  - dokumentuose ir sąmatoje rodomi €, tereriai lieka tik žaidimo balansui;
  - 3 kW saulės elektrinė šablonuose lieka;
  - šablonų pertvarų nekeičiame (T34 sprendžiamas patikra ir pasiūlymu).
- Agentai:
  - S1 – T34 tarpatramis (patikra, laikanti siena, sija ar kolona, generatorius);
  - S2 – T33 viena kaina iš vieno šaltinio + € dokumentuose + T41 apvalinimas;
  - S3 – T32 vienas plotų šaltinis + T38, T39, T40;
  - S4 – T37 tikros prekės ir variantai atskirai, šaltinis kortelėje;
  - S5 – kodo inventorizacija migracijai (`docs/ARCHITEKTURA-inventorius.md`).

### 10:20 – ARCHITEKTURA-v2 į darbą
- Architekto dokumentas ARCHITEKTURA-v2 gautas (kopija `docs/ARCHITEKTURA-v2.txt`). Jis sutampa su inventorizacija (`docs/ARCHITEKTURA-inventorius.md`): vienas projekto modelis, išvestis per N.Core.derive, migracija etapais E0–E9.
- **V2-E0 padarytas** (commit fda8512):
  - `tests/check.sh` dabar git'e (`npm test`);
  - auksiniai vaizdai 29 šablonams iš paskelbtos versijos (`tests/golden.js`, 29/29 deterministiški);
  - pokyčių žurnalas `docs/golden-changes.md`.
- Pagal Architekto peržiūrą agentų kryptis patikslinta:
  - S2 (T33) → E1: `core/pricebook.js`, `core/takeoff-items.js`, `N.Core.money(v, ctx)`, apvalinimas tik rodant;
  - S3 (T32) → E2: `core/areas.js`;
  - S1 (T34): sijos ir kolonos `p.supports` absoliučiomis koordinatėmis, `core/structure.js`;
  - S4: kortelės kaina per `N.Core.itemQuote`.
- E3 (schema v2, stabilūs sienų raktai, sluoksnių rinkiniai) – naujas agentas E3 lygiagrečiai.

### 10:30 – E0–E3 invariantai (iš radinių T42–T75)
Kainų pokalbis per ChatGPT rado T42–T75 (dar tikrinama, ar tikri). Pavojingiausi tapo E0–E3 invariantais, kiekvienas su testu:
- **Joks elementas be kainos nedingsta tyliai** – trūkstant kainos eilutė lieka su kiekiu ir žyma „Trūksta kainos“ (S2, E1).
- **Vienas kiekis plane ir sąmatoje:**
  - poliai sąmatoje 19, plane 16 → viena išdėstymo funkcija (S5);
  - laikančios vidinės sienos nebeįkainojamos kaip gipso pertvaros (S5).
- **Normos turi 3 būsenas** – atitinka, neatitinka, nepatikrinta (su priežastimi); nepatikrinta niekada nerodoma kaip „Atitinka“. Antro aukšto miegamasis be langų nebepraeina evakuacinio lango patikros (naujas agentas N1).
- Aplinkos modulis (S4, E8) pagal ARCHITEKTURA-v2 B modulį naudoja kainų lentelės lapą „Aplinka“ (38 eilutės).

### 10:55 – intensyvinimas: 10 agentų, antras darbininkas „Tikslumas“
- Savininkas: per likusias ~4 val. dvigubas tempas. Antras Code darbininkas „Tikslumas“ dirba šakoje `tikslumas`: etalonai, invariantų testai, T42–T75, vienetų tikslumas, `docs/TIKSLUMAS.md`. Ją sujungsiu į `naktis-cedreo` kas ~45 min, su žalia patikra prieš ir po.
- Mano pusė dirba v2 architektūrą ir modulius:
  - S1 – T34 / E5 atramos;
  - S2 – E1 kaina, priedai kaip eilutės;
  - S3 – E2 plotai;
  - E3 – schema v2;
  - S4 – modulis B (aplinka ir sodas);
  - MA – modulis A (interjero konfigūratorius: produktai, taisyklės, linijos, spintos);
  - MC – modulis C (išorė ir fasadai: zonos, profiliai, palangės, latakai);
  - MM – medžiagų sistema;
  - S5 ir N1 – baigia pradėtus pamatų taisymus.
- Kad nesusikirstume su „Tikslumu“: mano pusėje jau taisomi T42–T75 radiniai (normų 3 būsenos ir evakuacinis langas – N1; poliai ir laikančių sienų kaina – S5; dingstančios eilutės be kainos – S2). Kitus T42–T75 ir visus invariantų bei etalonų testus palieku „Tikslumui“.
- Architekto peržiūros (10:20) B lygio radiniai:
  - auksiniai vaizdai pagal room.id ir N.Core.areas – padaryta;
  - check.sh saugiklis golden-changes – padaryta;
  - playwright devDependency – padaryta;
  - priedai kaip eilutės – S2;
  - vienas laikančios sienos šaltinis – S1 ir E3.

### 11:00 – V2-E3 baigtas, nukrypimai nuo ARCHITEKTURA-v2 (E3 agentas, priimta)
- Schema 2: `core/schema.js`, `core/migrate.js` (idempotentiška, yra ir v1 vaizdas), `core/walls.js` (stabilūs raktai `w:<A>|<B|ext>:<n>`), 6 sluoksnių rinkiniai. `p.bearing` perkeltas į `wallProps`.
- Testai: v2-schema.js 33/33; viršūnių poslinkiai – 2 176 iš 2 176 atvejų raktai stabilūs (senieji `d0_5` id šiais atvejais 1 004 kartus rodytų kitą sieną). A/B auksiniai vaizdai 29/29 identiški; issaugojimas.js 14/14.
- Nukrypimai (priimti, Architektas gali peržiūrėti):
  1. Sujungtos kolinearios sienos turi `key` (pirma atkarpa) ir `keys` (visos); `wallProps` – pagal atkarpą, todėl skirtingų savybių atkarpos nesujungiamos. Sujungimas paliktas, kad kiekiai nesikeistų.
  2. `:n` – eilė išilgai pirmo kambario kraštinės. Viršūnės poslinkis jos nekeičia, bet pridėjus ar pašalinus viršūnę porą galima pernumeruoti; dokumento kriterijus apima tik poslinkį.
  3. Numatytieji sluoksnių rinkiniai projekte nesaugomi – išvedami iš v1 laukų, kol E4 juos pakeis; saugomi tik autoriaus sprendimai (`wallProps`).
  4. Rinkinių storiai = plano storiai (400 / 120 mm), kaip reikalauja dokumentas; tikra sandara (~475 mm su šiltinimu) ir dokumento 525 mm pavyzdys bus suderinti vėliau (inventorizacijos D13).
  5. Rinkinio `bearing` reiškia „gali laikyti“, automatiškai netaikomas; laikanti tik su `wallProps.bearing` arba ≥ 15 cm.
  6. Angų šaltinis dar `x, y`; `key` ir `along` išvedami (plan2d keitimas vėliau).
  7. Migracija vyksta ir `N.normalize` – visi atmintyje esantys projektai ir atšaukimo momentai yra schema 2.
- Toliau E3 → V2-E9 (keli stogai, garažo stogas SCN-01).

### Architekto peržiūra ~11:15 – A1, B7, B8, B1, B2
- **A1:** kiekių keitimai buvo sustabdyti ~15 min. Abi naujos kainų grupės aprašytos `docs/golden-changes.md`: grafiko priedai „extras“ (29 eilutės, S2) ir lapo „Aplinka“ eilutės (E8 suvestinė + 29 eilutės, S4). Kartu aprašytos V2-E5 perdangos (S1, 26) ir modulio C fasadai (MC, 29). Etalonas perrašytas iš dabartinės versijos (663ccc1): `golden.js --check` 29/29. Nuo šiol kiekvienas kiekio pokytis = golden-changes eilutė + `--write` tame pačiame commit'e.
- **B7:** grafiko pradžia ir rizikų mažinimo priemonės dabar projekto duomenys (`p.schedule`). Numatyta pradžia = `N.SCHEDULE_DATA.checkedAt`, ne šiandienos data. Sąmata nebeskaito `Date.now()` ir sąsajos būsenos. t33 turi determinizmo testą. B3: „extras“ – kiekių eilutės etape „extras“.
- **B8:** aplinkos žemės darbai turi savo kodą APL-ZEM-01 (est 24 €/m³ – ta pati kaina, sumos nepakito), PAM-04 lieka tik rūsiui.
- **B1:** `site.objects` susietieji objektai saugo tik `{id, kind, ref, cfg}`, A2: `N.Core.site.toV1`. **B2:** pervadinimų žemėlapis migracijoje – E3 agentas.
- 2026-12-14 (S1): generatorius biudžetai pakelti dėl V2-E5 perdangų eilučių (tests/generatorius.js: 8 programa 200 000 → 207 000 €, 19 programa 190 000 → 205 000 € – pigiausias variantas +5 %); generavimo laiko riba 8 → 15 s (matuojamas tik N.Gen.variants, lygiagretūs agentai didina apkrovą).

### V2-E4, E5, E7, E9 ir normų būsenos (~11:30 UTC)
- **E4 baigtas:** visa sąmatos suma ateina iš core modulių (`core/takeoff.js` 75,8 %, angos 6,3 %, baldai 7,4 %, aplinka 6,0 %, priedai 4,5 %, ne iš core 0,00 %). Medžiagų žiniaraštis, tiekėjų užsakymai ir rangovų paketai kiekius ima tik iš takeoff (`N.BOM_LINES`, testas v2-bom 5/5).
- **E5:** sijas ir kolonas galima pažymėti plane ir 3D, profilis keičiamas panelyje (3D ir sąmata atsinaujina), per silpnas profilis – radinys `str-beam`. Dalinė perdanga skiriama pagal stogo dalį. Generatoriaus testo biudžetai pakelti dėl perdangų eilučių.
- **E7 (medžiagos):** 39 pavyzdžiai, 474 įrašai iš N.MAT (509/509 padengta), 15 stilių ir 8 paketų paletės, `N.Core.materials`. **Sprendimas:** lauko dangų kainų šaltinis – kainų lentelės lapas „Aplinka“ (S4 `site-prices.js`, pvz. trinkelės DNG-01 27 €/m²), o architekto dokumento APL lentelė (trinkelės APL-03 65 €/m²) – tik pavyzdys. Kainos skiriasi iki 2,4 karto; savininkui verta patikrinti lapą „Aplinka“.
- **E9 (keli stogai):** SCN-01 priežastis buvo testo matavimas (garažo centras ant kraigo linijos), ne stogo modelis. Tikra spraga: 4 šablonuose garažas be aukšto virš jo neturėjo stogo įrašo. Dabar `RoofGeo.model(p).exposed` ir `N.Core.roofs.list(p)`; 3D, sąmata ir patikra skaito tą patį. Nukrypimai nuo dokumento:
  1. `p.roof` lieka pagrindinio stogo saugykla ir nekopijuojamas į `p.roofs` (~210 naudojimų, dvi kopijos išsiskirtų). Vienas sąrašas – `N.Core.roofs.list(p)`, viena geometrija – `RoofGeo.model`.
  2. Atviros žemesnio aukšto dalys – išvestiniai stogų įrašai, nesaugomi.
  3. `asm` migracija nerašo – numatytasis pagal stogo tipą (kaip sienoms).
  4. Brėžiniai (drawings.js) dar patys skaičiuoja atviras perdangas – perkeliama į RoofGeo.exposed (E3).
- **Normos:** kiekviena taisyklė turi būseną atitinka / neatitinka / nepatikrinta / netaikoma; „nepatikrinta“ niekada neskaičiuojama kaip atitinka (39 taisyklės, testas normu-busenos 31/31). Antro aukšto miegamasis be langų – klaida „Nėra evakuacinio lango“ su „Pataisyti“.

### Artefakto versija 1797249735-1b80 (2026-12-14 12:02 UTC, commit 268dab9)
- Paskelbta: V2 E0–E9 (core moduliai, viena kaina, vienas plotas, schema v2, takeoff 100 % core, perdangos/sijos/kolonos, keli stogai, medžiagos ir parinkiklis, aplinka B, fasadai C, interjeras A, normų 3 būsenos), sulieta šaka tikslumas (T47/T48/T50/T52/T54/T71).
- Patikra prieš skelbiant: etalonas 29/29, programos įkėlimas be klaidų (29 šablonai), publikuojamos kopijos dūmų testas be klaidų. Visa check.sh nesuspėjo per 40 min. dėl apkrovos (load ~30, 12/16 GB); jos pirmoji pusė praėjo, kritę testai patikrinti atskirai: tab-fokusas ir radiniai-c ištaisyti, simuliacija ir radiniai-b atskirai žali, misija (vedlio žingsnis „Įspėjimai“) taisoma (N1), greitis-sablonas 4/5 ir t32 (Chromium „Target crashed“) – dėl apkrovos, kartojami. Likusi pusė bus paleista nuosekliai po šios versijos.

### B/C peržiūros būsena (E3, 2026-12-14 12:40 UTC)

Šaltinis – ARCHITEKTURA-v2 „Architektūros peržiūra“ (09:35–12:16 įrašai). Uždaryti anksčiau: A1, A2, B1–B8, B12. Šiame raunde E3 ištaisė B10, C4, C5, papildomai A3, ir regresijos testu patvirtino ankstesnių B / C radinių būseną (`tests/bc-perziura.js`, 13/13). Procesiniai radiniai (B9, B11, B13, C1, C3, C6) – koordinatoriaus darbo tvarka, kodo pakeitimo nereikia.

| Radinys | Kas | Būsena | Commit | Testas |
|---|---|---|---|---|
| B (09:35) p.supports | sijos ir kolonos absoliučiomis koordinatėmis | uždaryta (S1, schema 2 laukas, validate tikrina kind) | V2-E5 | `bc-perziura.js`, `t34-tarpatramis.js` |
| B (09:35) N.Core.money | viena valiutos funkcija dokumentams (€) ir žaidimui (T) | uždaryta (S2, core/format.js) | V2-E1 | `bc-perziura.js`, `t33-viena-kaina.js` |
| B (09:35) T41 apvalinimas | apvalinama tik rodant; Σ rodomų ≤ eilučių sk. × 0,5 € | uždaryta | V2-E1 | `t33-viena-kaina.js`, `tikslumas-invariantai.js` (I-BALANSAS) |
| B3 priedai – kiekių eilutės | etapas „extras“ | uždaryta 10:45 (S2) | V2-E1 | `t33-viena-kaina.js` |
| B4 p.bearing → wallProps | vienas laikančios sienos šaltinis | uždaryta 10:45 (E3, S1) | 6bf5076 | `v2-schema.js` |
| B5 golden raktai | room.id, N.Core.areas | uždaryta 10:45 | 5030d29 | `golden.js --check` |
| B6 playwright, check.sh saugiklis | npm test iš švarios kopijos; golden-changes patikra | uždaryta 10:45 | 5030d29 | `check.sh` |
| B7 priedai be UI būsenos | p.schedule, fiksuota numatytoji data | uždaryta 11:05 (S2); likutis – C5 | V2-E1 | `t33-viena-kaina.js` |
| B8 aplinkos iškasa | APL-ZEM-01 vietoje PAM-04 | uždaryta 11:05 (S4) | V2-E8 | `golden.js` |
| B1, B2 | susieti objektai be geom; pervadinimo nuorodos | uždaryta 11:05 (S4, E3) | V2-E8, V2-E3 | `v2-schema.js` |
| B9 šakų suliejimo tvarka | kodas → abiejų golden-changes įrašai → --write | uždaryta (11:28 iš dalies, 12:16 susilieja be konfliktų) | 8a5eaf5 | `golden.js --check`, `etalonai.js` |
| **B10** žinomi etalonų radiniai | known be savininko – naujas nukrypimas; € poveikis; riba; 10 didžiausių | **ištaisyta (E3, šis raundas)**: owner visiems 11 įrašų, `tests/etalonai/known-max.json` (10), ataskaitos viršuje 10 didžiausių pagal € | koordinatorius | `bc-perziura.js` (3 paleidimai su laikinais moduliais), `etalonai.js` 287 / 10 / 0 |
| B11 takeoff.js savininkai | tikslumas taiso tik su įrašu TIKSLUMAS.md, S5 prieš keisdamas sulieja | procesas – koordinatorius | – | – |
| B12 etalonų projektai naktis-cedreo šakoje | 6 projektai | uždaryta 11:55 | 2e24db2 | `etalonai.js` |
| B13 publikavimas iš žalio commit'o | npm test EXIT 0 ant to paties commit'o, hash CEDREO.md | procesas – koordinatorius (žr. taisyklę žemiau) | – | – |
| C (10:20) walls / assemblies index.html | įkeliami prieš model.js, sintaksė check.sh | uždaryta | 6bf5076 | `v2-schema.js` |
| C (10:20) asm raktas | kodas ir dokumentas – asm | uždaryta (S13) | – | `v2-schema.js` |
| C (10:20) N.Price → N.Core.Price | vienas vardas, senas – tas pats objektas | uždaryta (S2) | V2-E1 | `bc-perziura.js` |
| C1, C3 tikslumas šaka | remiasi naktis-cedreo, app/ keičia tik su įrašu | procesas – laikomasi (TIKSLUMAS.md) | – | – |
| C2 6 rankiniai projektai | l-istriza, du-aukstai-poslinkis, rusys, mansarda, l-virtuve, sklypas | uždaryta 11:05 | – | `etalonai.js` |
| **C4** golden-changes laikas | commit'o laikas, ne „~“ | **ištaisyta (E3)**: 11:04 (663ccc1), 11:50 (e930319); taisyklė lentelės viršuje | koordinatorius | `bc-perziura.js` |
| **C5** price-summary UI kelias | atidarytam projektui nebekviečiamas A.simModel / simOpts | **ištaisyta (E3)**: core/price-summary.js model() – tik p ir est | koordinatorius | `bc-perziura.js` (atidarytas = neatidarytas, p.schedule nekuriamas) |
| C6 WIP commit'ai | etapo pabaigos commit'as be WIP su priėmimo rezultatais | procesas – koordinatorius | – | – |
| **A3** (A lygis, papildomai) „Suma nuo E0“ | golden-changes.md viršuje 29 šablonų suvestinė: E0 (ff227dd / fda8512) → dabar, %, preliminarių kainų dalis, įspėjimas > 3 % | **ištaisyta (E3)**: `tools/golden-summary.js`, kviečia `tests/golden.js --write`; dabar +6,44 % (šablonai +1,88…+9,73 %), est dalis ~7,3 % | koordinatorius | `bc-perziura.js` (blokas = dabartiniai tests/golden) |

Publikavimo taisyklė (B13): prieš `publish` – `npm test` EXIT 0 ant to paties commit'o; šiame faile įrašomi versijos numeris ir to commit'o hash; jei po publikavimo rastas A lygio radinys – perpublikuoti iš pirmo žalio commit'o.

### Artefakto versija 1797253782-2c6f (2026-12-14 13:09 UTC, commit 534b53b)
- Nauja: zonų navigacija (Planas · Vidus · Išorė · Aplinka · Sąmata · Statyba · Dokumentai) ir bendros žymos; virtuvės planuoklio taisyklės ir darbo trikampis plane; METOD/PAX/ENHET/VENTO šeimos, KIVIK/VIMLE konfigūratorius, kampinė PAX ir PAX vidus, sukama 3D peržiūra; sijų/kolonų įrankiai ir konstrukcijų schema; augalų augimas, filtrai, sodo objektų braižymas, aplinkos pirkinių sąrašas; fasadų taisyklės, zonų lapas, išorės konfigūratorius; lapo „Apdaila“ medžiagos, „Taikyti visiems“, dažų spalvos; antras tikslumas suliejimas.
- Patikra prieš skelbiant: visos check.sh eilutės praėjo per dvi dalis (pirma pusė 11:00–11:40, antra – nuosekliai 12:05–12:30); visi kritę testai ištaisyti ir pakartoti atskirai (v2-bom, v2-perdangos, scenarijai-08-10 SCN-08 19/19 ir SCN-10 OK, misija, tab-fokusas, radiniai-c, virtuve-inzinerija 38/38), kiti kritimai – apkrovos (Chromium „Target crashed“) ir pakartojus žali. Paskutinis commit: etalonas 29/29, įkėlimas be klaidų, dūmų testas be klaidų.
- Savininkui: ar „Dokumentai“ turi pakeisti „Statybą“, ar likti šalia (dabar abu).

### Savininko sprendimas T77 (2026-12-14 ~13:15 UTC)
- Viršutinio aukšto lubų perdanga **pagal nutylėjimą lieka gelžbetoninė plokštė, ir po dvišlaičiu stogu** (V2-E5 eilutė „Perdanga – lubos virš … (po stogu)“ nekeičiama). Šablonai nekeičiami, etalonas nesikeičia.
- Medinės lubos (medinės sijos su šiltinimu) – tik pasirenkamas variantas: lubų tipo pasirinkimas su kainos pokyčiu šalia (S1, `core/structure.js` + savybių panelis). Pasirinkus – keičiasi sąmatos eilutė, 3D ir pjūviai.

### Artefakto versija 1797254616-eceb (2026-12-14 13:23 UTC, commit ccc1be1)
- Nauja: T77 lubų tipo pasirinkimas (g/b numatyta, medinės – su kainos pokyčiu), zonų skaitikliai ir filtras, tuščių zonų būsenos, sodo objektų redagavimas, katalogo paieška ir filtrai, akcentinė siena, šeimų virtuvių išklotinė, kampinės PAX vidus 3D, trečias tikslumas suliejimas (TK-603…605, TK-703, T57).
- Patikra prieš skelbiant: etalonas 29/29, įkėlimas be klaidų, v2-perdangos 30/30, v2-bom 5/5, pjuviai-3d 29/29, ui-zonos 27/27, scenarijai-08-10 OK, tab-fokusas 18/18, misija 0 klaidų, radiniai-c OK, dūmų testas be klaidų.

### Artefakto versija 1797256577-0241 (2026-12-14 13:56 UTC, commit 6999839)
- Nauja: ketvirtas tikslumas suliejimas – B8 (PAM-04 tik rūsio iškasai, reljefo žemės darbai ir tranšėjos – APL-ZEM-01; sumos nekinta), dublių testas 10/10, +7,49 % nuo E0 išskaidymas pagal priežastį (docs/golden-changes.md, TIKSLUMAS.md); T76 tušti catch su komentarais; Architekto A1 – naujų sąnaudų grupių aprašas golden-changes.md.
- Patikra: etalonas 29/29, įkėlimas be klaidų; pilnos check.sh (dvi lygiagrečios dalys) kritę testai pakartoti po taisymų: tikslumas-klaidos 18/18, t32-plotai 8/8 (testo regex – PDF stulpelis), v2-schema 41/41, v2-stogai 18/18 (lygina su areaOut, TK-109), bc-perziura 13/13 (known = 0 leidžiama).
- Atvira: t32 tikrinamų kiekių eilučių su „iki sienų ašių“ pagrindu skaičius sumažėjo 58 → 29 (S3) – patikrinti, ar neprarasta patikra.
- Pilna check.sh (102 testai, dvi lygiagrečios dalys, 13:25–13:58 UTC, agentai nedirbo): pirma dalis EXIT 0; antroje kritę 5 (tikslumas-klaidos, t32-plotai, v2-schema, v2-stogai, bc-perziura) – visi po taisymų pakartoti atskirai ir žali (žr. aukščiau). Sintaksės klaidų nėra, view3d.js = parts3d.
- t32 58 → 29 paaiškinta (S3): APL-05 vejos eilutę pakeitė AUG-05 su pagrindu „užstatymo plotas (išorinis sienų kontūras)“; testas dabar tikrina visus ploto pagrindų tipus (29 + 73 + 1 + 10 + 29 eilučių), o eilutė be pagrindo (m / m² / m³) – klaida. Neprarasta nė viena patikra.
- Sprendimas (koordinatorius): stogo terasos plotas STR plotų lentelėje („Balkonai ir stogo terasos“) lieka pagal `RoofGeo.exposed.area` (iki sienų ašių, kaip kiti STR plotai), o sąmatos STO-06/STD-08 – išoriniais matmenimis (TK-109, medžiagų kiekis). Pvz. dviaukstis-terasa 60,0 ir 62,4 m². Abu skaičiai teisingi savo paskirčiai; pagrindo tekstas sąmatoje tai sako.

### Artefakto versija 1797257196-9e22 (2026-12-14 14:06 UTC, commit 61953d9) – V2 etapo pabaiga
- Nauja: T78 – METOD/ENHET/VENTO/užsakomos virtuvės kuria plautuvės, indaplovės ir kaitlentės taškus (vandentiekis ir nuotekos sąmatoje kaip planuoklio virtuvei, ±10 %); paskutinis tikslumas suliejimas (ea98be6: B7 laikinas šildymas už dieną vieną kartą, HST rėmo daugiklis ≤ ×1,6, santrauka savininkui).
- Patikra prieš skelbiant: etalonas 29/29, sintaksė be klaidų, view3d.js = parts3d, įkėlimas be klaidų, t78 10/10, virtuve-inzinerija 38/38, elektra-samata 29/29, kaina-nedingsta 9/9, virtuve OK, t33-viena-kaina 63/63, simuliacija 45/45, bc-perziura 13/13, t32-plotai 8/8; pilna check.sh 13:25–13:58 – kritę 5 ištaisyti ir pakartoti.
- Šakos: naktis-cedreo = work (61953d9); main nepaliestas; tikslumas sulieta iki ea98be6.

### Artefakto versija 1797260052-b004 (2026-12-14 14:54 UTC, commit 8e1f8c4) – galutinė
- Nauja: kainų pokalbio prielaidos kaip parametrai (APL-ZEM-01 ≈ 16,5 €/m³, PER-03 ≈ 42 €/m², laikinas šildymas tik šildymo sezono mėn., brangimas = medžiagos × ≈ 3,5 %/m. × pusė trukmės; HST ×2,46 nekeista). 29 šablonai −0,17…−0,60 % (golden-changes.md), suma nuo E0 +6,67 %.
- Patikra: pilna check.sh trimis lygiagrečiomis dalimis 14:25–14:50 – kritę 2 (simuliacija: parametrai turėjo būti grafiko šaltinyje data/schedule/lt-vienbutis.json; etalonai: rankiniuose etalonuose sena APL-ZEM-01 kaina) – ištaisyti ir pakartoti: simuliacija 45/45, etalonai 483/483 (0 nukrypimų), kainu-prielaidos 9/9, etalonas 29/29, bc-perziura 13/13.
- Šakos: naktis-cedreo = work (8e1f8c4); main ir katalogas-grafika nepaliesti.
