# Žodynas ir pirmo paleidimo gidas

Šaltinis – kainų pokalbio parengta lentelė „Žodynas ir pirmo paleidimo gidas“: 86 terminai ir 10 žingsnių. Ji pritaikyta tikrai programai:
- `lt.json` failo programoje nėra. Lietuviški tekstai yra kode ir verčiami per `t()`, o angliški vertimai – `app/js/i18n-en.js`.

Testas: `node tests/zodynas-gidas.js` (prievadas 8162) – **OK**. `tests/misija.js` pritaikytas naujam gidui ir taip pat **OK**.

## Žodynas – `app/js/glossary.js`

- **Duomenys.** `N.GLOSSARY` – 86 įrašai `{ id, term, def, where }` (G01–G86).
  - `where` – tikri skilčių pavadinimai (žr. lentelę žemiau). Pirma skiltis ta, kurioje „?“ rodomas visada.
- **Skaičiai iš kodo.**
  - G60: C1 < {c1}, C2 ≤ {c2}; G61: n50 ≤ {n50}. Imama iš `N.STR_ENERGY` (norms.js, STR 2.01.02:2016) – tos pačios ribos, kuriomis programa skaičiuoja klasę.
  - G78: PVM {vat} % iš `N.VAT_RATE`. Konstantos anksčiau nebuvo, todėl ji sukurta (0,21; visos kainos prices.js jau su PVM).
  - G03 („ne senesnė nei 3 metai“) ir G15 („iki 80 m²“) konstantų kode neturi – tekstas paliktas kaip šaltinyje.
- **Kalbos taisymai.** G55, G66, G67: „…, saugantis“ pataisyta į „sauganti“ (derinama su „atrama“, „plėvelė“).
- **„?“ ženklas.**
  - Tai mygtukas be teksto: simbolis piešiamas CSS, todėl antraščių tekstas nesikeičia ir kiti testai, kurie skaito antraštes, nelūžta. Turi `aria-label` („Kas yra „…“?“) ir `aria-describedby="gtip"`.
  - Kur terminas jau parašytas antraštėje ar užraše (h2, h3, label, KPI ir pan.), „?“ dedamas prie jo.
  - Kitur – eilutėje „Sąvokos:“ tos skilties gale.
  - Ženklai atnaujinami po kiekvieno skydelio perpiešimo (MutationObserver).
- **Paaiškinimas.** Rodomas užvedus pelę arba sufokusavus klaviatūra (`role="tooltip"`). Modaliniame lange (PDF, LKS-94) paaiškinimas dedamas lango viduje, nes kitaip jo nebūtų matyti.
- **„Pagalba“** (mygtukas „?“ antraštėje arba klavišas „?“): „Žodynas“, „Pirmo paleidimo gidas“ ir spartieji klavišai.
- **Žodyno langas.**
  - Paieška ignoruoja lietuviškas raides ir didžiąsias: „uzstatymo“ randa „Užstatymo tankis / intensyvumas / plotas“, „ZIEMOS“ – „Žiemos priemonės“.
  - Prie kiekvieno termino – „Kur rodoma“ nuorodos, kurios atidaro tą skiltį ir sufokusuoja „?“.

### Skiltys: lentelės pavadinimas → tikras pavadinimas

| Lentelėje | Programoje | „?“ (pirminių terminų) |
|---|---|---|
| Sklypas | Išorė ir aplinka › Sklypas | 12 / 12 |
| Sklypas › Importas | Išorė ir aplinka › Sklypas › Ribų taškai LKS-94 (langas) | 1 / 1 |
| Stogas | Išorė ir aplinka › Stogas | 10 / 10 |
| Fasadai | Išorė ir aplinka › Fasadas; Projektas › Brėžiniai | 1 / 1 |
| Konstrukcija | Išorė ir aplinka › Fasadas › Konstrukcija (+ „Pamatai ir įšalas“, „Pamatų palyginimas“) | 14 / 14 |
| Inžinerija | Išorė ir aplinka › Inžinerija | 7 / 7 |
| Planas | Planas | 9 / 9 |
| Planas › Laiptai | Planas › Laiptai (pasirinkti laiptai) | 2 / 2 |
| Sąmata | Sąmata | 4 / 4 |
| Perspėjimai, Energija | Sąmata › Normos ir energija | 9 / 9 |
| Statyba | Statyba | 7 / 7 |
| Leidimų paketas, Eksportas | Projektas › Atsisiųsti PDF (yra „Statybos leidimo paketas (PP)“) | 8 / 8 |
| Pjūviai | Projektas › Brėžiniai | 1 / 1 |
| 3D | – (G23 „Pastato aukštis“ rodomas skiltyje „Normos ir energija“) | – |
| Visur (žymė „A“) | – | – |

Iš viso „?“ yra prie **85 iš 86** terminų.

**Praleistas – G85 „Autopilotas“:** programoje nėra „A“ žymės ar autopiloto pasiūlymų. Terminas yra žodyne ir paieškoje, bet be „?“ sąsajoje.

![Sklypas – „?“ prie antraštės ir eilutė „Sąvokos“](zodynas-gidas/zenklai-Sklypas.jpg)
![Normos ir energija](zodynas-gidas/zenklai-Normos-ir-energija.jpg)
![PDF langas – leidimų paketo ir eksporto sąvokos](zodynas-gidas/zenklai-Atsisiusti-PDF.jpg)
![Žodynas: paieška „uzstatymo“](zodynas-gidas/zodynas.jpg)

## Pirmo paleidimo gidas – `app/js/mission.js`

10 žingsnių gidas įjungtas į esamą CED-32 vedlį „Pastatyk savo pirmą namą“, atskiro vedlio nėra. T8 elgsena palikta:
- kiekvienas žingsnis turi „Atidaryti …“;
- kortelė neuždengia paryškinto valdiklio;
- pradžios ekrane kortelė prisitvirtina apačioje.

| # | Žingsnis | Ką atidaro pats | Laukia veiksmo |
|---|---|---|---|
| 1 | Sveiki! | – (visas langas) | ne |
| 2 | Nuo ko pradėti? | Pradžios ekranas, šablonų sąrašas | pasirinkimas: šablonas arba „Tuščias lapas“ |
| 3 | Jūsų sklypas | Išorė ir aplinka › Sklypas | ne (pakeitus sklypo dydį ar įkėlus ribas – pereina pats) |
| 4 | Sienos | Planas, įrankis „Kambarys“ | nubrėžtos sienos; „Parodyk už mane“ animuotai nubrėžia kambarį |
| 5 | Kambariai | Planas, „Žymėti“ | pasirinktas kambarys; „Parodyk už mane“ jį pažymi ir parodo tipus |
| 6 | Langai ir durys | Planas, įrankis „Langas“ | įdėta anga; „Parodyk už mane“ animuotai įdeda langą ilgiausioje išorinėje sienoje |
| 7 | Stogas ir 3D | Išorė ir aplinka › Stogas | ne (pakeitus stogą – pereina pats) |
| 8 | Perspėjimai | Sąmata › Normos ir energija | ne |
| 9 | Kaina ir statyba | Sąmata (paryškinta „Statyba“) | ne |
| 10 | Paketas statybininkui | Meniu „Projektas“ (paryškinta „Atsisiųsti PDF“) | ne (atsisiuntus PDF – baigiama) |

**Tekstai pritaikyti programai.** Lentelėje aprašytas Cedreo stiliaus sienų brėžimas, bet programoje sienos brėžiamos kitaip:
- 4 žingsnis: kambarys su keturiomis sienomis brėžiamas tempiant pele įrankiu „Kambarys“, pavienė siena – įrankiu „Pertvara“.
- 5 žingsnis: kambarys atsiranda iš karto, todėl tekstas „kai sienos uždaro plotą“ pakeistas.
- 2 žingsnis: programoje nėra „įkelti savo sklypą“ pradžios ekrane – sklypas įkeliamas 3 žingsnyje (LKS-94).
- 9 žingsnis: PVM {vat} % imamas iš `N.VAT_RATE`.

**Klaviatūra.**
- Enter – „Toliau“; sufokusuotas mygtukas spaudžiamas pats.
- Esc – „Praleisti gidą“. Jei tuo metu piešiama, vaikščiojama ar parinktas kitas įrankis, Esc pirmiausia gauna programa.
- Pereinant į naują žingsnį, fokusas perkeliamas į kortelę, bet tik tada, kai naudotojas jo nenaudoja kitur (pvz., nerašo į laukelį).

**Kiti mygtukai.** Kiekviename žingsnyje: „Toliau“, „Atgal“, „Praleisti gidą“. 2 ir 4–6 žingsniuose dar yra „Praleisti žingsnį“. „×“ – tęsti vėliau.

**Prieinamumas.** Antraštė ir tekstas yra `aria-live="polite"` srityje. Kortelė turi `role="dialog"` ir `aria-describedby`.

**„Nebeberodyti“.**
- Varnelė 1 žingsnyje, išsaugoma `localStorage["nk-mission-off"]`.
- Pažymėjus pasiūlymas pradžios ekrane nebe rodomas.
- „Pagalba“ → „Pirmo paleidimo gidas“ ir meniu „Projektas“ → „Pirmo paleidimo gidas“ paleidžia gidą iš naujo ir žymę panaikina.

**Gidas savaime nepasileidžia.** Jis siūlomas pradžios ekrane (kaip ir CED-32). Jei pasileistų savaime, kortelė ir Enter/Esc trukdytų visiems kitiems testams, kurie atidaro programą su tuščia saugykla.

![1 žingsnis](zodynas-gidas/gidas-1.jpg)
![4 žingsnis po „Parodyk už mane“](zodynas-gidas/gidas-4-parodyk.jpg)
![7 žingsnis – stogas](zodynas-gidas/gidas-7.jpg)
![Pabaiga](zodynas-gidas/gidas-pabaiga.jpg)

## EN

`i18n-en.js` papildytas 299 eilutėmis:
- visi 86 terminai ir apibrėžimai;
- 13 skilčių pavadinimų;
- žodyno sąsaja;
- 10 gido žingsnių ir mygtukai;
- virtuvės planuotojo tekstai. Patikrų pranešimai perkelti į `t('… {x} …', {x})`, kad būtų verčiami ir su skaičiais.

11 raktų jau turėjo vertimus (pvz., „Užstatymo tankis“ – „Plot coverage“) – jie palikti nepakeisti. Testas tikrina, kad EN režime išversti visi terminai, apibrėžimai ir gido tekstai, o paieška veikia.

![Žodynas EN](zodynas-gidas/zodynas-en.jpg)

## `tests/zodynas-gidas.js` rezultatai

- 86 terminai G01–G86, visi su terminu, apibrėžimu ir vieta. Skaičiai iš kodo konstantų.
- „?“ yra prie 85 iš 85 terminų, kurių skiltis yra sąsajoje. Kiekviena skiltis atidaroma tikrai ir skaičiuojami ženklai.
- Paaiškinimas rodomas ir užvedus pelę, ir sufokusavus klaviatūra.
- Paieška be lietuviškų raidžių veikia; neradus nieko – pranešimas; Esc uždaro žodyną.
- Gidas pereitas tik klaviatūra: Tab iki „Pradėti“, toliau tik Enter.
  - Visi 10 žingsnių patys atidarė savo skiltį.
  - 4–6 žingsniuose „Toliau“ neaktyvus, kol veiksmas neatliktas; „Parodyk už mane“ jį atlieka.
  - aria-live yra; paskutinę kortelę Enter uždaro.
- Gidas paleidžiamas iš „Pagalba“. Esc jį praleidžia, „Nebeberodyti“ išsaugoma, po perkrovimo pasiūlymo nėra.
- Konsolės klaidų – 0.
