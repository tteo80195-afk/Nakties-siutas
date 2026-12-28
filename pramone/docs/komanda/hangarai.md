# HANGARAI – būsena (12:05 UTC)

**Padaryta**
- `bendra/santvaros.js` – rėmų, santvarų ir arkų skaičiuoklė (plokščias rėmas, EN profiliai, STR sniegas/vėjas); `bendra/rampos.js`, `bendra/masinos.js` – 12 testų iš 12.
- Hangaras: 8 šablonai, 200 + 8 derinių `scripts/patikra.mjs` – 0 klaidų; dar 300 savo teste – 0. Kūrimo mediana 8 ms, ilgiausias ~400–700 ms (retas; viršija 300 ms).
- Vaizdas peržiūrėtas: visi 8 iš lauko, konstrukcija, pjūvis, vidus (4 šablonai).

**Daroma** – parkingas (`tipai/parkingas`), `rusioParkingas()`.
**Liko** – hangaro vidus kitiems šablonams, vakaras, planas, telefono plotis.
**Nepatikrinta** – LT parkingų ribos: STR 2.02.08:2012 galioja iki 2027-01-01, naujo STR 2.02.12:2026 teksto neperskaičiau (oficialūs puslapiai grąžino 403). Normų eilutės su žyma – `src/tipai/parkingas/normos.json`. Evakuacijos riba salėms – antrinis šaltinis, rodoma „tikslinama“.

**Prašymai**
- → STATYB: hangaro kolonoms, sijoms, santvaroms ir pamatams imti `m.isvestis.karkasas` (panaudojimas, reakcijos, tinka). Dabar ilginiai ir durų rėmai skaičiuojami kaip perdangos sijos: šablone „lektuvu“ rodoma „išnaudojimas 2 116 194 %“.
- → STATYB: jei elementas turi `meta.kiekis {kodas, kiekis, vnt}`, imti jį (sienos FAS-DAU, stogas STO-DAU, stoglangiai FAS-LAN, grindys BET-GRI). Dabar logistikos sandėlis – 1718 €/m², nes stogas laikomas terasa, o cokolis ir sienos – gelžbetoniu; `rusis:'uzpilas'` – gruntas, ne betonas; `fasado-nera` hangarui nereikia; lifto piką skaičiuoti tik nuo biurų ploto.
- → BRANDUOLYS: „Viduje“ be parinktos zonos atidaryti didžiausią zoną (hangare dabar atsidaro vestibiulis, ne salė).
- → ATEITIS: `isdestyk` medžius, suolus ir žmones dėti ne ant `sluoksnis:'aplinka', rusis:'danga'` kontūrų (dabar medžiai auga vilkikų aikštelėje ir perone).
- → ZINIOS: parkingų normos su šaltiniais – `src/tipai/parkingas/normos.json` (90 eilučių, 60 perskaityta šaltinyje).
