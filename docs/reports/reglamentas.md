# Sklypo reglamento patikros (CED-03)

Tikrinama, ar namas atitinka **savo sklypo** reglamentą (detaliojo plano ar specialiųjų architektūros reikalavimų ribas), o ne tik bendrąsias STR normas. Rodikliai skaičiuojami iš modelio ir rodomi visada – net kai ribos neįvestos.

## Kur ir kas

- **Įvedimas:** „Išorė ir aplinka“ → **„Sklypo reglamentas (iš detaliojo plano / specialiųjų reikalavimų)“** (`app/js/reglamentas.js`).
  - Laukai:
    - max užstatymo tankis, %;
    - max užstatymo intensyvumas;
    - max aukštis iki kraigo ir (ar) iki karnizo, m;
    - max aukštų skaičius;
    - min atstumas iki sklypo ribos, m;
    - statybos linija nuo gatvės ribos, m, su varnele „privaloma“;
    - stogo nuolydis nuo ir iki, °;
    - priklausomųjų želdynų min, %.
  - Tuščias laukas – „nenustatyta“: taikomos bendrosios STR normos.
  - Po kiekvienu lauku rodoma dabartinė projekto reikšmė ir STR riba.
  - Ribos saugomos `p.site.reg` ir patenka į projektą bei atšaukimo istoriją.
- **Patikra:** „Sąmata → Normos“ (`app/js/norms.js`: `siteReg`, `regChecks`, `siteInfoHTML`).
  - Lentelė **„Sklypo rodikliai“**: reikšmė projekte, taikoma riba (reglamento arba „STR“) ir ✓ / ✕.
  - Pažeidimai rodomi normų sąraše su paaiškinimu ir šaltiniu.
  - 7 naujos taisyklės ir atnaujinta „Užstatymo tankis“ įtrauktos į normų ataskaitą (CSV, HTML).

![Įvedimas](reglamentas-skydelis.png) ![Rodikliai normų skydelyje](reglamentas-normos.png)

## Kaip skaičiuojama

| Rodiklis | Formulė (iš modelio) | Riba, kai reglamentas nenustato | Šaltinis |
|---|---|---|---|
| Užstatymo tankis | užstatymo plotas (pirmo aukšto išorinis kontūras) / sklypo plotas | STR 2.02.12:2026 1 priedo 1 lentelė: ≤ 400 m² – 45 %, ≤ 600 – 40 %, ≤ 900 – 35 %, ≤ 1 500 – 30 %, ≤ 2 500 – 25 %, didesnis – 20 % | STR 2.02.12:2026 23 p., 1 priedas (patikrinta pagal oficialų tekstą) |
| Užstatymo intensyvumas | antžeminių aukštų bendrasis plotas / sklypo plotas | 0,4 | STR 2.02.12:2026 1 priedo 3 p. (patikrinta); sąvoka – Teritorijų planavimo įstatymas (punktas – patikrinti) |
| Aukštis iki kraigo / karnizo | aukščiausias stogo taškas / pagrindinio stogo karnizas (RoofGeo plokštumos) − žemiausia žemė 1 m nuo namo (reljefas) | — (patarimas „> 8,5 m“ lieka) | detalusis planas; matavimo tvarka – prielaida, punktas – patikrinti |
| Aukštų skaičius | antžeminiai aukštai su patalpomis, įskaitant mansardą | — | detalusis planas; prielaida, punktas – patikrinti |
| Atstumas iki ribų | kiekvienai sklypo kraštinei: nuo sienos išorinio paviršiaus (sienos ašis + ½ storio, kampas pastumiamas tiksliai) iki kraštinės atkarpos | 3 m (esama patikra „Arti sklypo ribos“) | STR 2.02.12:2026 10 p. |
| Statybos linija | atstumas iki gatvės kraštinės (gatvės pusė – `p.site.street`, kitaip pagal įvažiavimą); privaloma – fasadas ant linijos ±0,5 m | — | detalusis planas; STR 1.04.04:2017 (punktas – patikrinti) |
| Stogo nuolydis | pagrindinio stogo nuolydis, atskirų šlaitų ir atskirų stogų (priestatų) nuolydžiai | — | detalusis planas, specialieji reikalavimai |
| Želdynai | (sklypas − užstatymas − kietosios dangos sklype) / sklypas; kietosios dangos: terasa, trinkelės, įvažiavimas, žvyras, baseinas (apkerpama sklypo riba); veja – žalia | — | Priklausomųjų želdynų normos (D1-694; punktas – patikrinti); STR 2.02.12:2026 24 p. |

**Svarbumas:**
- Viršyta reglamento riba – **klaida**.
- Viršyta bendroji STR tankio ar intensyvumo riba – **įspėjimas**, nes ji taikoma tik tada, kai sklypui nėra detaliojo plano. Įspėjime siūloma įvesti detaliojo plano reikšmę.

**„Pataisyti“:**
- Tik vienareikšmiškais atvejais: stogo nuolydis nustatomas į artimiausią leistiną. Tai taikoma pagrindiniam stogui, šlaitams ir priestatų stogams; tai vienas atšaukimo žingsnis.
- Plokščias stogas, kai leidžiamas tik šlaitinis, taip pat aukštis, atstumai, tankis ir želdynai neturi vieno teisingo sprendimo, todėl automatinio taisymo jiems nėra.

**Kartu pataisyta:**
- Laisvos formos sklypo plotas tankiui imamas iš sklypo kontūro (`N.siteArea`), ne iš gaubiančio stačiakampio.
- Bendroji patikra „Arti sklypo ribos“ laisvos formos sklype matuoja iki kiekvienos kraštinės.
- Senas patarimas „Didelis užstatymo tankis (> 30 %)“ pakeistas tikslia STR lentele.

## Testas su žinomais skaičiais

`node tests/reglamentas.js` (įtrauktas į `check.sh`) – 35 patikros.

**Ranka sudarytas sklypas:** 20 × 30 m = 600 m², gatvė pietuose.
- Namas – patalpa 10 × 8 m sienų ašimis, siena 40 cm.
- Dvišlaitis stogas 35°, iškyša 0,5 m.
- Terasa 4 × 3 m.
- Įvažiavimas 3 × 6 m, iš jo 2 m už sklypo ribos.
- Veja.

| Dydis | Rankinis skaičiavimas | Programa |
|---|---|---|
| Sklypo plotas | 600 m² | 600,00 |
| Užstatymo plotas | 10,4 × 8,4 = 87,36 m² | 87,36 |
| Tankis | 87,36 / 600 = 14,56 % | 14,56 % |
| Bendrasis plotas | 9,6 × 7,6 = 72,96 m² | 72,96 |
| Intensyvumas | 72,96 / 600 = 0,1216 | 0,1216 |
| Atstumai V / R / Š / P | 4,80 / 4,80 / 9,80 / 11,80 m | 4,80 / 4,80 / 9,80 / 11,80 |
| Kietosios dangos | 12 + 3 × 4 = 24 m² | 24,00 |
| Želdynai | 600 − 87,36 − 24 = 488,64 m² = 81,44 % | 488,64 / 81,44 % |
| Kraigas − karnizas | (8,4 / 2 + 0,5) · tg 35° = 3,291 m | 3,291 |
| STR tankio riba 600 m² sklypui | 40 % | 40 % |
| Laisvos formos sklypas (nuožulni P riba (0; 24)–(20; 30)) | plotas 540 m²; kampas (4,8; 18,2): \|4,8·6 − (18,2 − 24)·20\| / √(20² + 6²) = 6,935 m | 540,00; 6,935 |

**Kitos patikros:**
- Ribos ties pat reikšme (14,56 %, 0,1216, 4,8 m, 11,8 m privaloma, 81,44 %, 30–35°) – pažeidimų nėra.
- Ribos šiek tiek griežtesnės – kiekvienas pažeidimas aptinkamas tiksliai:
  - atstumas 5 m – tik rytų ir vakarų pusės;
  - linija 12 m;
  - nuolydis 40–45° su taisymu į 40°;
  - želdynai 85 %;
  - aukštis.
- Privaloma linija 10 m, kai fasadas 11,8 m – pažeidimas.
- Plokščias stogas, kai leidžiama 30–45°, – pažeidimas be taisymo.
- Skydelis: įvedimas per laukus įrašo `p.site.reg`; santrauka rodo ribų ir pažeidimų skaičių.
- Normų skydelyje yra lentelė; „Pataisyti“ nustato 40°, atšaukimas grąžina 35°.
- 28 šablonai be reglamento neturi klaidų.
- Vienintelis įspėjimas – **miesto-3**: intensyvumas 0,63 > 0,4 (3 aukštai 371 m² sklype). Tai tikras radinys: toks namas galimas tik jei sklypo detalusis planas leidžia didesnį intensyvumą.

## Ribos

- Užstatymo plotas – pirmo aukšto išorinis kontūras. Stogo iškyšos, terasos ir ūkiniai pastatai (jų modelyje nėra) neįskaičiuojami; detalieji planai užstatymo plotą kartais apibrėžia kitaip.
- Aukštis matuojamas nuo žemiausios žemės 1 m atstumu nuo namo (8 taškai). Detaliojo plano aukščio atskaitos taškas gali būti kitas (pvz., vidutinis žemės lygis ar gatvės altitudė) – punktas pažymėtas „patikrinti“.
- Kietųjų dangų sankirtos tarpusavyje ar su namu neatimamos. Apkirpimas sklypo riba tikslus iškiliam sklypui.
- Statybos linija laikoma lygiagrečia gatvės kraštinei; kreivos ar laužytos linijos nepalaikomos.
- Normų PDF puslapis sklypo rodiklių lentelės dar neturi (yra normų skydelyje ir HTML/CSV ataskaitoje kaip taisyklės).
