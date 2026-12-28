# ATEITIS – būsena 15:15 UTC
- **Yra:** 9 formos, 10 šablonų, 24 parametrai; 19 fasadų sistemų, ~100 medžiagų, 3 aplinkos. 200 derinių be klaidų, visi šablonai be konstrukcijos įspėjimų.
- **1–3 ratas – padaryta:** perkrovos ≤ 100 % ir ribose (9 formos × 11 derinių), liftų laukimas ≤ 30 s, „Sluoksnių“ techninė 4 %, miestas ir vakaro dangus.
- **4 ratas:**
  1. `sluoksniai` 225 → 72 kg plieno 1 m² (`strypai.js`): kiekvienas santvaros strypas parenkamas pagal savo jėgą iš 12 profilių (testas ≤ 80 kg/m²).
  2. „Pakilk ir apsidairyk“ (`ziurejimas.js`): kiekviename šablone 4 taškai – atriumo sodas, balkonas virš atriumo, oro tiltas, dangaus sodas pavėsyje, terasa po kupolu, apžvalgos salė, svetainė tarp santvarų. Duomenys: zonos `kamera: { is, i, zemyn }` ir `m.vaizdoTaskai: [{ pav, zona, aukstas }]`. Testas: laisva vieta, nei kolona, nei žmogus prieš akis.
  3. Telefonas ≤ 0,8 mln. trikampių: iš lauko ir konstrukcija – visi 10 (0,40–0,64 mln.). „Viduje“, „Aukštas“ ir pjūvis – dar ne: aukšti bokštai iki 1,7 mln. (buvo 2,3), reikia branduolio pataisos, žr. prašymus.
- **Papildomai:** pirmame aukšte vienas priimamasis prie įėjimo ir skirtingos patalpos; medinės lamelės ir žiediniai šviestuvai; atriumas iki 26,5 m; „Liftai“ – visų bokštų suma.
- **5 ratas:**
  1. Medžiagos ir liftai (`zinios-5.md` 1, 6): laikančios dalys – tik betonas su klase arba plienas, „medžiaga neatpažinta“ eilučių 0; liftų skaičius santraukoje, modelyje ir sąmatoje vienodas visuose 10 (testas). `zinios-7.md` 3: mažas suktas bokštas (3–5 aukštai) be klaidų (testas).
  2. Žiūrėjimo taškai vakare – peržiūrėti visuose 10. Nauja: `sluoksniai` terasa su medine danga virš miesto, `ziedas` vidinis kiemas su tvenkiniu, `biosfera` terasos su kavine, skaitykla ir sofomis. Taškai renkami pagal vaizdą pro langą ir baldus. Baldas prie kolonos pasislenka, o ne dingsta (`suktas-bokstas` 38 a.: 4 → 20). Greta stovintys žmonės rengiasi skirtingai.
- **Peržiūrėta akimis:** žiūrėjimo taškai – visi 10 šablonų dieną ir vakare (po paskutinių pataisų vakare – 9, `dangaus-tiltai` žiūrėti prieš jas); iš lauko, pjūvis ir konstrukcija – visi 10; planas – 7; telefone po palengvinimo – 2.
- **Nepatikrinta:** santvarų įlinkis (STATYB jo neskaičiuoja); FPS tikrame įrenginyje.
- **Prašymai:**
  - → BRANDUOLYS (telefonas): „Viduje“ ir „Aukštas“ nepiešti kitų aukštų `vidus` ir `iranga` egzempliorių. Išbandyta laikinai: palikus tik tuos, kurių matricos y tarp aukšto grindų −0,6 ir +7 m, „Viduje“ `suktas-bokstas` 1,74 → 0,71, `dangaus-tiltai` 1,73 → 0,80, `vartai` 1,57 → 0,58 mln. Dėmesio: kartu perrikiuoti `userData.elementai`, kad liktų teisingas pasirinkimas spustelėjus. Atriumo pastatuose tuščių aukštų vaizdas nenagrinėtas.
  - → BRANDUOLYS: „Viduje“ pradėti nuo `m.vaizdoTaskai[0]`, jei yra (dabar – didžiausia patalpa), ir parodyti tuos taškus kaip „Gražiausi vaizdai“ patalpų sąrašo viršuje.
  - → BRANDUOLYS: `sasaja/rusys.js` paskirties `holas` etiketė „Bendros erdvės ir holai“; „Iš viršaus“ telefone `suktas-bokstas` – 1,29 mln. (iš lauko 0,62).
  - → STATYB: atramų tinklelis 180 × 26 m žiedui per retas – rodoma L = 23 m, nors iki atramos ≤ 8,5 m.
  - → HANGARAI: stogo briaunos kas 0,5 m iš toli piešia ratus – retinti. → BOKSTAI: `medis` → `medis-liepa`, `medis-berzas`, `medis-pusis`.
