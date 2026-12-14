# Agentas B2: „Pataisyti visus“, GRK-13 kiekių pagrindimas, GRK-14 konstrukcijų patikra, GRK-06 kainų neapibrėžtumas

Data: 2026-12-14. Testai: `tests/pataisyti-visus.js`, `tests/kiekiu-pagrindimas.js`, `tests/plotai-vienodi.js` (papildytas), `tests/konstrukcijos.js`, `tests/kainu-neapibreztumas.js`, `tests/scenarijai.js SCN-01`.

## 1. „Pataisyti visus“ (SCN-01: 43 → 25 veiksmai)

- **Normų skydelyje ir sąmatos santraukoje** – mygtukas „Pataisyti visus (N)“. Pritaikomi tik saugūs pataisymai (virtuvė, trūkstamos durys, trūkstami langai, langų didinimas, stoglangiai, evakuacinis langas, palangė / aptvaras, durų matmenys, lubų aukštis, rekuperacija, laiptų plotis ir turėklai, EI 30 durys, dūmų detektoriai, apšvietimas). Nepritaikoma: energijos patobulinimai (kainuoja), sklypo poslinkis ir kaimyno sutikimas, stogo nuolydis, laiptų ilgis.
- Keli praėjimai (vienas pataisymas gali atverti kitą), **vienas `app.commit()` – vienas Ctrl+Z**. Santrauka skydelyje: kas pataisyta, kiek liko, mygtukas „Atšaukti“.
- **„Pridėti trūkstamas duris“** (radiniai „Nėra įėjimo“, „Į patalpą nėra durų“, „Nepasiekiama patalpa“): vienas įėjimas – geriausioje patalpoje (prieškambaris → koridorius → bendros erdvės), vidaus durys – pigiausiais keliais (Dijkstra): praėjimas per holą ar koridorių nemokamas, per miegamąjį ar vonią – brangus; garažas – ne į miegamąjį, į namą – EI 30 durys, jei vidinės jungties nėra – lauko durys. Jau pasiekiamoms patalpoms durų nepridedama.
- **„Pridėti langą“** patalpai be langų – ilgiausioje laisvoje išorinės sienos atkarpoje, dydis pagal šviesos poreikį (1:8).
- **Langas įrankiu „Langas“** – numatytasis dydis padidinamas iki patalpos šviesos poreikio (90×140 → 150×150 → 240×150 → iki 300 cm), kol naudotojas pats nepasirinko dydžio.
- **„Nėra virtuvės“** → „Svetainę paversti virtuve su svetaine“ (didžiausia svetainė ≥ 20 m²).

SCN-01 (su gidu, tik tikri spustelėjimai): **25 / 25 veiksmai** (buvo 43). Naujoko kelias: 4 gido žingsniai, 2 nutolinimai, 8 kambariai, garažo tipas iš karto jo skydelyje, 2 gido „Toliau“, prieškambaris (2), 4 langai (jau pakankamo dydžio), „Sąmata“ → „Pataisyti visus“ (pataisyta: virtuvė su svetaine, 8 durys su įėjimu). 0 STR klaidų. Viena SCN-01 eilutė nepavyksta ne dėl B2: „Stogas automatiškai per abu tūrius – virš garažo: ne“ (stogo modelis nedengia garažo ir be B2 pakeitimų – patikrinta per API).

`tests/pataisyti-visus.js`: **18/18** – 0 klaidų po paspaudimo, 8 durys nesikerta, įėjimas į prieškambarį, garažas ne per miegamąjį, langai ≥ 1:8, vienas Ctrl+Z grąžina tikslią būseną, 29 šablonuose „Pataisyti visus“ klaidų nepadidina (pataisyta 4 radiniai 4 šablonuose).

**„Arti sklypo ribos“ peržiūra** (kito agento kodas norms.js): raudona klaida su šaltiniu ir dviem mygtukais veikia (stačiakampis ir laisvos formos sklypas – klaida dingsta). Rasta ir pataisyta: „Pastumti iki normos“ pastumdavo sklypo poligoną, bet ne LKS-94 ribų taškų plano koordinates (`site.lks.pts`) – PP situacijos plane dingdavo koordinatės. Neliečiama (savininko sprendimas): lauko zonos ir medžiai lieka vietoje namo atžvilgiu; kaimyno sutikimo žyma dar nerodoma PP kontroliniame sąraše (agentas A).

## 2. GRK-13 Kiekių pagrindimas

- Kiekviena `N.estimate` eilutė turi `b = {f: formulė, el: elementai}` (estimate.js): patalpos (grindys, sienos, lubos, plytelės, hidroizoliacija), sienos (ilgis × aukštis − angos), perdangos, pamatai, sąramos, langai ir durys, stogas (iš RoofGeo), fasadas, cokolis, reljefas, aplinka. Fiksuotiems kiekiams (projektas, įvadai) – paaiškinimas.
- Sąmatoje (etapo eilutės) **paspaudus eilutę** rodoma formulė su skaičiais, susiję elementai **paryškinami plane** (oranžinis sluoksnis) **ir 3D** (`v3.select({kind: 'many'})`), „Užverti“ nuima paryškinimą. Ekranas: `kiekiu-pagrindimas.png`.
- **Kryžminė patikra**: plano užraše dabar rodomas tas pats plotas kaip plotų lentelėje ir PDF patalpų žiniaraštyje (`N.Norms.roomArea` – mansardoje be dalies < 1,6 m); sąmatos grindų eilutė = patalpos plotas + dalis žemiau 1,6 m (grindys įrengiamos), ir tai parašyta formulėje. `plotai-vienodi.js`: **29 šablonai, 346 patalpos – 0 neatitikimų** (plano užrašai, PDF žiniaraštis 346 eil., sąmata; 29 patalpos mansardose), visas testas 12/12.
- **Eksportas**: PDF „Kiekių pagrindimas“ (mygtukas eilutės pagrindime; 12 psl. 120 m² namui) ir XLSX lapas „Pagrindimas“ (formulė ir elementai kiekvienai eilutei).
- `tests/kiekiu-pagrindimas.js`: **9/9** – 29 šablonuose 8267 eilutės: visos su formule, 6624 su plano elementais, 1400 iš inžinerijos planų, 238 fiksuoti kiekiai; nuorodos į elementus galioja.

## 3. GRK-14 Konstrukcijų patikra („Patikrinti konstruktoriui“)

- `app/js/structcheck.js`, lentelė `data/rules/structure/lt-konstrukcijos.json` (= `app/js/struct-data.js`). Visos ribos pažymėtos TODO-patikrinti (vartotojui – „prielaida – tikslinama“): sąramos atrama 15 / 20 / 25 cm pagal angos plotį; perdangos tarpatramis PER-01 kanalinės plokštės 150–320 mm → 5,4–10,8 m, PER-02 medinės sijos 175–250 mm → 3,5–5,0 m (konstrukcinis storis = aukšto perdanga − 80 mm grindų); laikančių sienų ašių poslinkis ≤ 10 cm, ≥ 90 % ilgio.
- Tikrinama: sąramų atrama laikančiose sienose (siauri stulpai tarp angų – viena ištisinė sąrama, tikrinami jos galai); perdangos tarpatramis (spinduliai iki laikančių sienų, be laiptų angų); viršutinė laikanti siena be atramos (virš rūsio – už jo kontūro remiasi į pamatus; jei apačioje tik pertvara – tai pasakoma); vamzdis per medinę siją ir ortakis / vamzdis per sąramos zoną (inžinerijos kolizijos).
- Radiniai – įspėjimai su žyma „Patikrinti konstruktoriui“: normų sąraše (paspaudus – vieta plane ir 3D), PDF normų lape, PP pakete (10 skyrius per kontrolinį sąrašą) ir leidimo ZIP kontroliniame sąraše. Nauja taisyklė kontroliniame sąraše „Konstrukcijos – patikrinti konstruktoriui“ (LT ir EN).
- 29 šablonai: **16 radinių 12 šablonų** (daugiausia 2 šablonui): 12 × didelis perdangos tarpatramis (šablonuose nėra vidinių laikančių sienų ≥ 15 cm, todėl perdanga per visą namą 7,8–13,4 m > 7,2 m 220 mm plokštėms), 4 × viršutinė išorinė siena virš pertvaros. Peržiūrėta – visi atitinka modelio geometriją, **klaidingų 0** (lentelė `konstrukcijos.md`). Sąramų radinių šablonuose nėra.
- `tests/konstrukcijos.js`: **14/14** (po teigiamą ir neigiamą atvejį kiekvienai taisyklei).

## 4. GRK-06 Kainos neapibrėžtumas ir rezervas

- `app/js/price-unc.js`, lentelė `data/rules/prices/lt-kainu-neapibreztumas.json`. Eilutės būsena paveldima iš kainų katalogo (`status: „Užpildyta“` = patikrinta; „Reikia patikrinti“ ir įvertinimai be katalogo eilutės – nepatikrinta).
- Sąmatos viršuje: **„Patikrintos kainos: X % sumos“**, intervalas min – tikėtina – max (patikrintoms ±5 %, katalogo nepatikrintoms −10…+20 %, preliminarioms −15…+30 % – prielaidos), **siūlomas rezervas** = max(5 %, (max − tikėtina) ÷ tikėtina). Nepatikrintos eilutės pažymėtos („kaina nepatikrinta“ / „preliminari kaina“). Pvz., su-garazu-120: patikrinta 81 % sumos, 181 894 – 193 824 – 209 843 T, rezervas 9 %.
- Statybininko PDF – lapas **„Prielaidų ir nepatikrintų kainų sąrašas“**; XLSX – kainos būsena („rinkos kaina – patikrinta / reikia patikrinti“).
- `tests/kainu-neapibreztumas.js`: **10/10**, tarp jų: visos eilutės patikrintos → rezervas = 5 % (bazinis), intervalas ±5 %.

## Atviri klausimai (savininkui)

1. GRK-14 ribos (sąramų atrama, perdangų tarpatramiai, poslinkis) – prielaidos, reikia konstruktoriaus patvirtinimo arba gamintojo lentelių.
2. Šablonuose nėra vidinių laikančių sienų – 12 šablonų rodo „Didelis perdangos tarpatramis“. Ar šablonuose kai kurias pertvaras paversti laikančiomis (≥ 15 cm, su pamatu)? Tai keistų pamatų kiekius (T26).
3. GRK-06 intervalų pločiai ir 5 % bazinis rezervas – prielaidos (tikslinti su rangovu).
4. „Pataisyti visus“ keičia svetainę į virtuvę su svetaine, kai virtuvės nėra – ar palikti tarp saugių pataisymų?
