# ATEITIS – būsena 16:19 UTC
- **Yra:** 9 formos, 10 šablonų, 24 parametrai; 19 fasadų sistemų, ~100 medžiagų, 3 aplinkos. 200 derinių be klaidų, visi šablonai be konstrukcijos įspėjimų.
- **1–3 ratas – padaryta:** perkrovos ≤ 100 % ir ribose (9 formos × 11 derinių), liftų laukimas ≤ 30 s, „Sluoksnių“ techninė 4 %, miestas ir vakaro dangus.
- **4 ratas:**
  1. `sluoksniai` 225 → 72 kg plieno 1 m² (`strypai.js`): kiekvienas santvaros strypas parenkamas pagal savo jėgą iš 12 profilių (testas ≤ 80 kg/m²).
  2. „Pakilk ir apsidairyk“ (`ziurejimas.js`): kiekviename šablone 4 taškai – atriumo sodas, balkonas virš atriumo, oro tiltas, dangaus sodas pavėsyje, terasa po kupolu, apžvalgos salė, svetainė tarp santvarų. Duomenys: zonos `kamera: { is, i, zemyn }` ir `m.vaizdoTaskai: [{ pav, zona, aukstas }]`. Testas: laisva vieta, nei kolona, nei žmogus prieš akis.
  3. Telefonas (390 px): viskas ≤ 0,75 mln. trikampių visuose 10, tik pjūvis dar iki 1,39 mln. (`dangaus-tiltai`), 1,22 (`vartai`), ~0,87 (`suktas-bokstas`, `ziedas`). Baldų nematomi paviršiai nepiešiami, žmonės 40 % lengvesni (testas); 6 kadrai prieš ir po – skirtumo nematyti.
- **Papildomai:** pirmame aukšte vienas priimamasis prie įėjimo ir skirtingos patalpos; medinės lamelės ir žiediniai šviestuvai; atriumas iki 26,5 m; „Liftai“ – visų bokštų suma.
- **5 ratas:**
  1. Medžiagos ir liftai (`zinios-5.md` 1, 6): laikančios dalys – tik betonas su klase arba plienas, „medžiaga neatpažinta“ eilučių 0; liftų skaičius santraukoje, modelyje ir sąmatoje vienodas visuose 10 (testas). `zinios-7.md` 3: mažas suktas bokštas (3–5 aukštai) be klaidų (testas).
  2. Žiūrėjimo taškai vakare – peržiūrėti visuose 10. Nauja: `sluoksniai` terasa su medine danga ir lauko baldais, `ziedas` vidinis kiemas su tvenkiniu, `biosfera` terasos su kavine, skaitykla ir sofomis. Taškai renkami pagal vaizdą pro langą ir baldus. Baldas prie kolonos pasislenka, o ne dingsta (`suktas-bokstas` 38 a.: 4 → 20). Greta stovintys žmonės rengiasi skirtingai.
  3. Pastaba: `ziedas` 36 liftai, `tyrimu-centras` 20 – daug, bet taip parinkta: branduolys kas ~42 m evakuacijai ir po 4 liftus, kad laukti tektų ≤ 30 s. Mažinti – savininko sprendimas.
- **6 ratas:** priešgaisrinės durys – kiekvienoje laiptinėje kiekviename aukšte, visuose 10 (6 → 8 „Biosferoje“, kur viršutinei terasai trūko laiptinių ir liftų durų; kituose 20–152), modelis = sąmata (testas). Liftai modelyje = sąmatoje = inžinerijoje, visi 10 (testas). `suktas-bokstas` su 3 aukštais – be klaidų. Viešbučio numerių ir skydinių durys sąmatoje paprastos: patikrinto normos punkto `gaisrine_sauga.json` nėra, reikalavimo neišgalvojau.
- **7 patikra (pirtys):** 5 radiniai su nuotraukomis – `docs/kritika/kryzmine-pirtys.md`. Svarbiausia → STATYB: `hamamas` ir `rotonda` PDF fasade nėra kupolo ir stogo, aukštis 6,42 vietoj 10,73 m ir 6,57 vietoj 8,13 m; brėžiniui užtenka vienos sąlygos `kunai.js:14` (išbandyta kopijoje, dokumentų testai 24/24), aukščiui – `apimtys.js:82`. Savo srityje klaidų nerasta, kodo nekeičiau.
- **Peržiūrėta akimis:** žiūrėjimo taškai dieną ir vakare – visi 10 po paskutinių pataisų; iš lauko, pjūvis ir konstrukcija – visi 10; planas – 7; telefone – 2.
- **Nepatikrinta:** santvarų įlinkis (STATYB jo neskaičiuoja); FPS tikrame įrenginyje.
- **Prašymai:**
  - → BRANDUOLYS: pjūvyje telefone neparodomų aukštų baldus slėpti taip pat, kaip „Viduje“.
  - → BRANDUOLYS (klaida): apie 900 px pločio lange `dangaus-tiltai` „Viduje“, C · 19 aukštas, patalpų sąrašas išlenda už juostos (dešinys kraštas 801 px, juostos 592 px) ir jo nepasieksi. Telefone (390) ir kompiuteryje (1280) gerai.
  - → STATYB: atramų tinklelis 180 × 26 m žiedui per retas – rodoma L = 23 m, nors iki atramos ≤ 8,5 m.
  - → HANGARAI: stogo briaunos kas 0,5 m iš toli piešia ratus – retinti. → BOKSTAI: `medis` → `medis-liepa`, `medis-berzas`, `medis-pusis`.
