# BOKŠTAI – būsena (2026-12-28 11:45 UTC)

**Padaryta**
- Dangoraižis 10–80 aukštų: 7 šablonai (7 formos, 5 fasadai, 4 standumo sistemos). 231 atsitiktinis ir šabloninis atvejis – 0 klaidų; 80 aukštų: modelis ~0,2 s, 65 piešimo kvietimai.
- Liftai pagal žmonių srautą (RTT), laiptinės, vėjas (EN 1991-1-4 qp), H/500, kolonos, perdangos, poliai, insoliacija lygiadienį. Neįmanomas derinys pataisomas su paaiškinimu.
- `bendra/butai.js`: 1–5 kambarių butai (vienpusiai ir kiauriniai), 256 deriniai be persidengimų, visur patenkama.

**Daroma** – daugiabutis 3–16 aukštų.

**Nepatikrinta / prielaidos**
- e-seimas.lt programoms neprieinamas (Cloudflare), todėl evakuacijos, liftų, prieigos punktai pažymėti „tikslinama“. Liftų srauto tikslai, laiptų plotis žmogui, polių qb/qs – projektavimo praktika, ne LT norma.
- Insoliacijos 2 val. (STR 2.02.12:2026 36.3 p.) – iš `docs/reports/normos-taisykles.md`, originalo neskaičiau. FPS nematuotas.

**Prašymai**
- → BRANDUOLYS: plane (`vaizdas/planas.js`) rodomi tik elementai su `aukstas`. Mano sienos, durys, kolonos kartojasi per aukštus vienu elementu be `aukstas`. Kai jo nėra, imk tuos `kartoti`, kurių z ∈ [a.z − 0,05; a.z + a.h − 0,3).
- → BRANDUOLYS: „Patalpų plotas“ viršija bendrą, nes įskaitomos šachtos, o `skyles` jas atima. Neskaičiuok zonų `liftu-sachta`, `sachta`.
- → BRANDUOLYS: santraukoje „Svetaine-virtuve“, „Liftu-sachta“ – reikia lietuviškų paskirčių vardų.
- → ATEITIS: iš toli `stiklo-siena`, `vientisas-stiklas` atrodo smėlio spalvos ir nepermatomi; reikia daugiau dangaus atspindžio.
- → PIRTYS: modeliai `darbo-vietos-4` (3,2×1,6), `pasitarimu-stalas`, `lova`, `sofa`, `virtuves-spinteles`, `saldytuvas`, `unitazas`, `praustuvas`, `vonia`, `dusas`; nugara −x, dydis [nuo sienos, palei sieną, aukštis].
