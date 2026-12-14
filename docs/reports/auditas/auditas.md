# Nepriklausomas auditas: „Namo konfigūratorius“ prieš Cedreo (docs/CEDREO.md)

Data: 2026-12-14 (03:00–03:35). Auditorius: nepriklausomas agentas, repozitorijos nekeičiau.
Ekrano nuotraukos ir PDF failai yra aplanke `/tmp/claude-0/s/863756687820/scratchpad/audit/`. Skriptai yra `.../audit/scripts/s1.js–s27.js`.

## Kaip tikrinta ir ribotumai

- Programa paleista per savo statinį serverį (`listen(0)`), Playwright Chromium, 1440×900, deviceScaleFactor 1. Veiksmai atlikti kaip naujoko: spaudžiau, tempiau ir rašiau į laukus. `N.*` naudojau tik skaičiams nuskaityti.
- **Aplinka be GPU** (SwiftShader, piešiama procesoriumi). Visi laikai yra šio konteinerio. Tikrame kompiuteryje 3D, renderiai ir PDF bus greitesni, bet *kiek* – niekas nėra išmatavęs (tą pripažįsta ir `greitis.md`, `renderis.md`, „Ryte savininkui“).
- **Kodas keitėsi audito metu** (kiti agentai redagavo `estimate.js`, `view3d.js`, `photo.js` ir kt.). Pvz., „Šeimos namo“ kaina tarp mano paleidimų pakito nuo 187 772 T iki 180 811 T. Tai **ne** programos klaida, o lygiagretūs pakeitimai. Skaičiai žemiau yra momentinės nuotraukos. Vieno paleidimo viduje kaina stabili, šablono kortelės kaina sutampa su atidaryto projekto kaina (5/5 šablonų).
- Paleisti repozitorijos testai: `tests/simuliacija.js` 38/38 OK, `tests/tab-fokusas.js` 18/18 OK. Visi CEDREO.md cituojami ataskaitų ir testų failai **egzistuoja**.
- Konsolės klaidų (pageerror, console.error) per visus 27 scenarijus: **0**. Buvo tik three.js įspėjimai.

## Lentelė: balai pagal įrodymus

| # | Sritis | Mūsų balas (CEDREO.md) | Mano balas | Kodėl (failas, testas, nuotrauka) |
|---|---|---|---|---|
| 1 | Sklypo planas | 10 | 9 | Įrodymai stiprūs (`saule.md`, `e2e-sklypas.md` 13 veiksmų, `saules-valandos.md`). Bet naujoko laikas nematuotas (pačios ataskaitos pastaba), kadastro paieškos nėra. Plane užrašai persidengia: tranšėjų užrašai užlenda ant „Gatvės pusė…“ (`10-zingsnis-ext.png`), sklypo gylis rodomas „33.5“ su tašku. |
| 2 | 2D planas | 10 | 8 | `e2e-planas.js` mastelį nustato programiškai (`pl.view.s = 0.26`), koordinatės užkoduotos, naujoko laikas nematuotas. Tas pats namas plane ir skydelyje rodo **128,4 m²**, o tekste šalia – **128,8 m²** (`03-sablonas-atidarytas.png`). Patalpų pavadinimai nukerpami („Tėvų miegam…“, „Vaikų k…“). Šablonas atsidaro jau su įspėjimu „Praėjimas Vaikų kambarys: už durų < 60 cm“. |
| 3 | Automatinis stogas | 10 | 9 | Veikia ir greitai: 1,2–1,9 s perjungimas, `13-stogas-*.png`. Kiekiai patikrinti mano ranka: 214,7 m², 44 gegnės × 6,47 m, ~650 m lotų – sutampa. Minusai: UI tekstas „Įvertinimas, ne konstrukcinis skaičiavimas – **TODO-patikrinti** su konstruktoriumi“ (`12-stogas-skydelis.png`). |
| 4 | Pjūviai ir fasadai | 10 | 10 | Pilname PDF yra 4 fasadai, A–A ir B–B pjūviai, pjūvio perspektyva, stogo planas su matmenimis (`32-pdf-f-apzvalga.png`, `33-pdf-stogo-planas-06.png`). Testas `pjuviai-3d.md` 28/28. Pagrįsta. |
| 5 | 3D vaizdas | 10 | 8 | 3D paprastas, „low-poly“ (`14-3d-didelis.png`, `17-3d-vaikscioti-pirmyn.png`). FPS su tikra GPU nematuotas (`greitis.md`). Numatytas kampas nukerpa namą dešinėje (`03`). Mažas planas dengia 3D apatinį kairį kampą. Paspaudus „Didinti 3D“ ~5 s po šablono atidarymo, vaizdas lieka tuščias, kol nepatempi pele, ir krovimo ženklo nėra (`51-big-seimos-100.png`, `51-big-kubas-160.png`; po 12 s laukimo veikia – `52-big-2000.png`). |
| 6 | Fotorealistiniai renderiai | 8 | 5 | `renderis.md`: matuota tik 480×270 su CPU (67–250 s). 1080p su GPU nematuotas. Kokybė lyginta su savo 512 spp etalonu, ne su Cedreo. Vaizdas (`docs/reports/renderis-kadrai.jpg`) toli nuo Cedreo: plokščia žolė, nėra dangaus ir žmonių. UI žada „Fotorealistinis (1–3 min.)“ ir „Greitas (apie 20 s)“ (`18-foto-dialogas.png`). Čia „Greitas“ 1280 px per 120 s nebaigė (`45-foto-eiga-fast.png`). |
| 7 | Baldų ir medžiagų katalogas | 10 | 6 | 184 baldai ir 411 medžiagų (~600 įrašų). „~4 400 derinių“ – išpūstas skaičius. Cedreo viešai skelbia >7 000 objektų ir medžiagų. UI matyti vidiniai kodai: „PVC biudžetinis (KAT)“, „Pilki matiniai (KAT)“. Stalviršiai kartojasi: „Laminuotas – ąžuolas“ ir „Ąžuolas · laminuotas“ (`08-durys-langai.png`, `42-virtuve-suplanuota.png`, `48-baldu-katalogas.png`). Čia Cedreo turi būti aukščiau, ne žemiau. |
| 8 | Elektros planas | 10 | 9 | `elektra.md` su rankiniu kabelių patikrinimu ≤ 2 %. PDF yra elektros, skydo schemos ir grupių lapai (`32-pdf-f-apzvalga.png`). Rankiniu būdu giliau netikrinau. |
| 9 | PDF pristatymas | 10 | 8 | Teiginiui „≤ 12 lapų per 15–17 s“ **nėra ataskaitos** docs/reports. Čia kliento PDF užtruko 40 s (8 lapai), pilnas – 137 s (45 lapai). Tame pačiame kliento PDF 5 lape „Iš viso 128,4“, 6 lape „Naudingasis 128,81“. Pilno PDF viršelyje „≈ 4 mėn.“, o simuliacija rodo 12,4 mėn. Dialogo antraštė „Klientui skirtas dokumentas“, bet numatytas pasirinkimas – „Pilnas paketas (statybai)“ (`30-pdf-dialogas.png`). Lapai tvarkingi (`32-pdf-c-apzvalga.png`). |
| 10 | Importas / eksportas | 10 | 9 | `eksportas.md` ir `dxf.md` stiprūs (IFC validatorius, ezdxf 0 klaidų). DWG nėra. Plano atpažinimo 99,7 % gauta iš **savų šablonų sintetinių atvaizdų** (`plano-atpazinimas.md` 45 eil.), ne iš tikrų žmonių nuotraukų. |
| 11 | Naršyklė ir išsaugojimas | 10 | 8 | Teiginiams „debesyje“, „patikrinta tikroje artefakto aplinkoje“ ir versijų palyginimui ataskaitos nėra. Yra tik `3d-perziura.md` (HTML peržiūrai). Pirmas atidarymas: šablonai matomi po 8,1 s, atsisiunčiama 4 MB, 72 užklausos (s25.js, be GPU). |
| 12 | Pirmas projektas | 10 (Cedreo 5) | 8 (Cedreo 7) | Šablonai ir generatorius veikia: 3 variantai per 2,5 s (`54-generatorius-rezultatai.png`). Bet „namas per 1–10 min.“ yra šablono atidarymas, ne projektavimas. Naujoko laikas nematuotas (pačių „Ryte savininkui“). Cedreo irgi turi šablonus, o jo „namas per 2 val.“ – tai pilnas projektas nuo nulio, todėl Cedreo 5 per žemas. |
| 13 | Sąmata ir kiekiai | 10 | 8 | Sąmata išsami (`10-zingsnis-cost.png`, PDF). Bet: „91 d. d. statybos trukmė“ prieš 270 d. d. simuliacijoje. KPI „144 m² bendras plotas“, o lentelėje iškart po juo „Bendrasis plotas 128,8 m²“. 3 % kainų preliminarios, KAT perskaičiavimai laukia kainų pokalbio patikros. Atskiros sąmatos tikslumo ataskaitos nėra. |
| 14 | Pamatai ir reljefas | 10 | 9 | `reljefas.md` ±0,3 %. UI tekste „įšalo gylis … – TODO-patikrinti“ (Fasadas skiltis, `visas-tekstas.txt` 1410 eil.). |
| 15 | Vamzdynai ir vėdinimas | 10 | 9 | Įrodymai yra (`tranšėjos.md`, `silumos-nuostoliai.md`). Prielaidos (7 l/s, 2,5 W/m²) dar laukia inžinieriaus patvirtinimo („Ryte savininkui“). |
| 16 | Video apžiūra | 10 | 8 | MP4 (H.264/AAC) tikroje naršyklėje nepatikrintas – tai pripažįsta pats „Ryte savininkui“. Garsas patikrintas tik su ffmpeg. |
| 17 | Spalvos ir stiliai | 10 | 10 | 15 stilių su kainos pokyčiu matau UI (`10-zingsnis-finish.png`). `stiliai.md` 30/30. Pagrįsta. |
| 18 | Brėžinių detalumas statybai | 10 | 8 | Mazgai 1:10 yra PDF (`32-pdf-f-apzvalga.png`). Bet gegnių skerspjūvis yra „įvertinimas … TODO-patikrinti su konstruktoriumi“, o tai nėra statybai tinkamas konstrukcinis sprendinys. „Statybai“ formuluotė per stipri. |
| 19 | Kaina | 10 | 10 | Nemokamas. Pastaba: tai verslo, ne kokybės balas. Pradinė piniginė 1 000 000 T dar nespręsta. |
| 20 | A++ energinė patikra | 10 | 8 | Prielaidos supaprastintos, reikia eksperto („Ryte savininkui“). Kers formulė „e-seime paskelbta paveikslu“ – šis tekstas rodomas **pačiame UI** (`25-normos.png`). Šalia vienas kito rodoma „97 % atsinaujinanti energija“ ir „Kers ≈ 2“, naujokas nesupras. Daug žargono (Henv, C1/C2, fPRn). |
| 21 | STR normų patikra | 10 | 8 | Gaisrinė sauga (EI 30 ar EI 60) neišspręsta, 3 šaltiniai „punktas – patikrinti“. UI: „Patikrinta 21 taisyklių, 20 atitinka“ (gramatika ir neatitikimas su 27/30 lentelėje, `normos-panel.txt` 160 eil.). Viršuje „Klaidų nerasta“, o plane tuo pačiu metu rodomas baldų įspėjimas. Testai pagrįsti (60/60). |
| 22 | Statybų simuliacija | 10 | 7 | Trys skirtingos trukmės: sąmatoje 91 d. d., simuliacijos skydelyje 270 d. d. / 12,4 mėn., testo pabaigoje 211 d. d. Pabaigos datos: „apie 2027-12-27“, bet P50 2028-02-08 (`10-zingsnis-build.png`). Pradėjus gruodį, ~2,5 simuliuoto mėnesio niekas nevyksta: „išleista 0 T“, 3D – tuščia žolė (`36-sim-eiga-3.png`). Daugiau nei 30 prielaidų turi užvedimo tekstą „Šaltinis: TODO-patikrinti – skaičius be patikimo šaltinio“. Atviri duomenų klausimai (mokėjimo dalys 6 % ir 17 %). Testas 34/34 (dabar 38/38) tikrina mechaniką, ne skaičių teisingumą. |
| 23 | Rangovo pasiūlymas | 10 | 9 | `rangovas.md` 24/24. Valiuta (T ar €) statybininko dokumentuose dar nespręsta (T5). |
| | **Suma** | **228** | **191** | Cedreo, mano vertinimu, ~120 (7 sritis 8→9, 12 sritis 5→7). |

## 10 svarbiausių problemų naujokui (pagal poveikį)

Svarba: **A** – neteisingas skaičius arba teisinė rizika; **B** – stabdo naujoką; **C** – kosmetika.

### 1. [A] Trys skirtingos statybos trukmės ir pabaigos datos
- Kartojimas: atidaryti „Šeimos namas“ → 4 „Sąmata“: **„91 d. d. statybos trukmė“**. → 5 „Statyba“: **„270 d. d. 12,4 mėn. kalendoriuje“**, „pabaiga apie 2027 m. gruodžio 27 d.“, bet „P50 2028 vas. 8 d.“. Pilno PDF viršelyje ir santraukoje: „91 darbo d. (≈ 4 mėn.)“. `tests/simuliacija.js` baigiasi per 211 d. d.
- Klientas gauna PDF, kuriame žadama 4 mėn., nors pats modelis (pagal tyrimo duomenis) skaičiuoja ~12–14 mėn.
- Nuotraukos: `10-zingsnis-cost.png`, `10-zingsnis-build.png`, `pdf-full.pdf` (1 ir 3 lapai).

### 2. [A] Naudingasis plotas rodomas dviem reikšmėmis (128,4 ir 128,8 m²) toje pačioje programoje ir tame pačiame PDF
- Kartojimas: atidaryti „Šeimos namas“. Aukšto kortelėje ir didžiajame KPI rodoma **128,4 m²**, tekste po juo – „Viso namo naudingasis plotas **128,8 m²**“. Kliento PDF 5 lape (planas) „Iš viso 128,4“, 6 lape (Plotai) „128,81“.
- Priežastis: `plotai.md` aprašo, kad senoji formulė `N.roomNetArea` (model.js:306) kampus atima dukart (−0,2…0,7 %), bet ji vis dar naudojama app.js:322, 686, 695, export.js:444/468/487, ifc.js:178, estimate.js:530, drawings.js:1631/2411. Pataisyta tik `N.areaTable`.
- Nuotraukos: `03-sablonas-atidarytas.png`, `32-pdf-c-apzvalga.png`.

### 3. [A] „Bendras plotas 144 m²“ ir „Bendrasis plotas 128,8 m²“ viename ekrane
- Kartojimas: 4 „Sąmata“. KPI plytelėje „144 m² bendras plotas“ (tai plotas pagal sienų ašis, app.js:891), o lentelėje žemiau „Bendrasis plotas 128,8 m²“ (STR sąvoka). Dvi beveik vienodos sąvokos su skirtingais skaičiais. Naujokas ar bankas paims ne tą.
- Nuotrauka: `10-zingsnis-cost.png`.

### 4. [A] UI rodomi kūrėjų žymekliai ir nepatikrinti normų šaltiniai
- „Išorė ir aplinka“ → „Stogas“: „Įvertinimas, ne konstrukcinis skaičiavimas – TODO-patikrinti su konstruktoriumi“ (`12-stogas-skydelis.png`).
- „Fasadas“: „…LST EN 1997-1, 6.4 p.) – TODO-patikrinti“.
- „Statyba“: >30 prielaidų turi užvedimo tekstą „Šaltinis: TODO-patikrinti – skaičius be patikimo šaltinio“ (`visas-tekstas.txt` 1269–1308 eil.).
- „Normos ir energija“: „…2.613 formulė e-seime paskelbta paveikslu“ (`25-normos.png`).
- Tai normų ir energijos kontekste: teisinė ir pasitikėjimo rizika. Be to, CEDREO.md lentelė apie šias spragas nutyli, nors „Ryte savininkui“ jas pripažįsta (EI 30/EI 60, 3 punktai „patikrinti“).

### 5. [B] Simuliacija, pradėta gruodį, ilgai „miršta“
- Kartojimas: 5 „Statyba“ → „Pradėti statybas“ (numatyta „Dabar“ = gruodis). Esant ×1, po 32 s rodoma 9 diena, „išleista 0 T“, 3D – tuščia žolė. Esant ×20, pirmi mokėjimai prasideda tik ~31 dieną, pamatai – kovą. Vykstant simuliacijai matomoje dalyje nepaaiškinta, kodėl niekas nevyksta (įspėjimas apie šaltį buvo tik prieš pradedant).
- Be to, UI žada „viena darbo diena trunka sekundę ar mažiau“, o čia esant ×1 buvo ~3,5 s/d., esant ×20 – ~3,5 d./s (be GPU).
- Nuotraukos: `37-sim-virsus.png`, `36-sim-eiga-3.png`, `38-sim-x20.png`.

### 6. [B] Renderio laiko pažadai nepatikrinti
- Kartojimas: 3D → fotoaparato mygtukas. Dialoge „Fotorealistinis – tikras šviesos atspindėjimas (1–3 min.)“, „Greitas … (apie 20 s)“. Šioje aplinkoje „Greitas“ 1280 px per 120 s pasiekė tik 64 % (`45-foto-eiga-fast.png`). `renderis.md` matavo tik 480×270 su CPU (67–250 s). 1080p su GPU niekas nematavo („Ryte savininkui“).
- Nuotraukos: `18-foto-dialogas.png`, `45-foto-eiga-fast.png`.

### 7. [B] Lėti žingsniai (> 2 s) ir PDF laikas neatitinka teiginio
- Matuota be GPU: pradžios ekranas 8,1 s (4 MB JS), šablono atidarymas 8,9 s, „Tuščias projektas“ 4,9 s, „Vaikščioti“ 3,1 s, „Apdaila“ 2,1 s, „Statyba“ 2,2 s, kliento PDF **40 s** (CEDREO.md: 15–17 s, ataskaitos nėra), pilnas PDF 137 s.
- Dalis laiko tenka aplinkai be GPU, bet 15–17 s teiginio niekas nedokumentavo.
- Skriptai: `s2.js`, `s3.js`, `s4.js`, `s12.js`, `s25.js`. Nuotrauka: `31-po-pdf-client.png`.

### 8. [B] Padidintas 3D lieka tuščias
- Kartojimas: atidaryti šabloną, po ~5 s spausti „Didinti 3D vaizdą (3)“. Mėlynas tuščias laukas be krovimo ženklo, kol nepatempi pele (seimos-100). Su kubas-160 vaizdas tuščias ir po tempimo (03:16 paleidime). Jei prieš didinant palaukti 12 s, veikia.
- Gali būti lėtos aplinkos ir lygiagrečių `view3d.js` pakeitimų pasekmė, bet naujokui tai atrodo kaip sugedęs 3D.
- Nuotraukos: `51-big-seimos-100.png`, `51-big-kubas-160.png`, `50-kubas-3d-6000.png`; veikiantis atvejis `52-big-2000.png`.

### 9. [C] Šablono defektai, kuriuos naujokas pamato pirmiausia
- „Šeimos namas“ atsidaro su įspėjimu „Praėjimas Vaikų kambarys: už durų mažiau nei 60 cm“ (`03`).
- Šablono virtuvės viršutinės spintelės uždengia du šiaurinės sienos langus: einant 3D, langų nesimato (`17-3d-vaikscioti-pirmyn.png`). Paspaudus „Suplanuoti virtuvę“, langai atsiranda tose pačiose vietose (`44-virtuve-3d.png`). Nauja balta virtuvė ant baltos sienos 3D beveik nematoma.

### 10. [C] Tekstai, žodžiai ir persidengimai
- Pradžios filtre eilutėje „Stogas“ yra „Reikia garažo“ (`01-start.png`).
- Gide „Nebe**be**rodyti gido pradžios ekrane“ (`24-gidas.png`).
- „Patikrinta 21 taisyklių“.
- Generatorius sako „Parašykite, ko reikia“, bet tai mygtukų forma (`53-generatorius.png`).
- Sklypo gylis „33.5“ su tašku (`10-zingsnis-ext.png`).
- Vidiniai kodai „(KAT)“ prie langų, fasadų ir stalviršių (`08-durys-langai.png`, `42-virtuve-suplanuota.png`).
- Durų tipai rašomi nevienodai: „lygios“, „filenginės“ mažąja, „Stumdomos durys“ didžiąja (`07-duru-irankis.png`).
- Projekto pavadinimas nukerpamas („Kubas su terasa ant st“, `48`).
- Persidengimai: virtuvės matmenys ant patalpos pavadinimo (`42`), tranšėjų užrašai ant gatvės užrašo (`10-zingsnis-ext.png`), terasos stalas ant ploto skaičiaus.
- Žodyne paieška „U reikšmė“ nieko neranda, nors sąvoka yra kaip „U vertė“.
- Angliškų žodžių UI neradau (`visas-tekstas.txt`: 0 `the/and/Save/Cancel`; 27 „to“ buvo tik lietuviškame žodyje „aukšto“). Žodynas veikia, paieška be diakritikų veikia (`22-zodynas-paieska.png`).

## Palyginimas su Cedreo (viešai žinomos stiprybės)

- **2D→3D greitis:** lygu. Kambarys tempiant iškart virsta 3D su stogu (`06-kambarys-nubreztas.png`).
- **Automatinis stogas:** lygu arba geriau. Yra 9 tipai ir kiekiai (gegnės, lotos, čerpės), kurių Cedreo neskaičiuoja.
- **Katalogas:** mes aiškiai silpnesni (~600 ir >7 000).
- **Fotorealistiniai renderiai:** mes aiškiai silpnesni. Cedreo serverio renderis daromas per kelias minutes, su augmenija, dangumi ir žmonėmis. Mūsų – naršyklės kelio sekimas, kurio greitis su tikra GPU nežinomas, vaizdas paprastas.
- **Nugludinta UI:** Cedreo pranašesnis. Mūsų skydeliai labai tankūs, žargonas (Henv, C1/C2, fPRn, Kers, PERT, P50/P90) matomas naujokui, užrašai persidengia.
- **Pristatymo lapai:** mūsų PDF turinio prasme gausesnis (45 lapai su brėžiniais, mazgais, inžinerija), bet su skaičių prieštaravimais (1–3 problemos).
- **Mūsų tikri pranašumai** (Cedreo jų neturi): sąmata, STR ir A++ patikra, statybų simuliacija, inžinerija, LKS-94 ir DXF sklypas. Tik juose reikia sutvarkyti skaičių nuoseklumą ir pašalinti „TODO“, kitaip pranašumas virsta rizika.

## Sritys, kurių balą siūlau mažinti

6 (8→5), 7 (10→6), 22 (10→7), 2, 5, 9, 11, 12, 13, 16, 18, 20, 21 (10→8), 1, 3, 8, 10, 14, 15, 23 (10→9). Be pakeitimų lieka 4, 17, 19. Suma 228 → **191**.
