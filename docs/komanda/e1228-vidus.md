# e1228 VIDUS – būsena (2026-12-28, atnaujinta po 20:40 UTC suliejimo)
**→ PAGRINDINIS: sulieti `darbas/e1228-vidus`** (jame įlieta `naktis-cedreo` 6ae4e82a). Golden 29/29, `test:core` 7/7. **Keičiasi 6+1 šablonų auksiniai vaizdai** – `docs/golden-changes.md`.
**Padaryta po 17:22** (prieš → po)
- Suktų (L/U su pakopomis) laiptų turėklai – kliūtis vaikštančiam (`4576149f`).
- Automobilis nebestovi prie vidaus durų ir nebedingsta atidarius šabloną (8 namai → 0) (`7167748e`, `3894aad7`, `3aff5844`).
- Perstumiami baldai: ne prie stiklinės sienos, virtuvė ne plačioje angoje (`62612a25`); nebeatitraukiami nuo sienos – „pakibusių“ 20 → 0, per didelis dušas → 80 cm (`ece8f78d`). 3 šablonuose lova 180 → 160 cm prie sienos (−198 € už lovą).
- `interjeras-aruodas`: namų su pažeidimais 6 → 3.
**Liko krentantys**
- `aruodas` 04 (vonia su 3 durimis), 31 (WC ~70 × 90 cm), 33 (vonia 160 × 160): su šiais dydžiais algoritmas išdėstymo neranda.
- `interjeras-technine` 1: `g-1-0-5-5` → PAGRINDINIS: garažo kolona prie vartų neleidžia automobiliui privažiuoti.
- → KOKYBĖ: `kritika-baldai-ne-vietoje` darbastalį vadina biuro stalu pagal `model:'desk'`, nors 3D piešiamas darbastalis (`workbenchInto`); `apdaila-turekliai-visi` `miesto-3` 4 taškai – tai užlipimas į kitą laiptų maršą (testas nežino dviejų maršų vienas virš kito).
- Krito ir prieš mano pakeitimus: `apdaila-atspindys` 8/9, `variantai-aprepitis`/`-katalogas`; → PAGRINDINIS: `p-laiptai-tipai` 14/15, `laiptai` 1, `p-laiptai-durys` 1/3.
**R47** (suskleistas 2D planas – tuščia juosta): `ekranas-r47` 0/3 → 3/3, kiti 2D langelio testai žali (98/98, 25/25).
**R51** („Pridėti“ kataloge be patvirtinimo – pranešimas buvo po langu): `ekranas-r51` 0/2 → 2/2, `ekranas-kiemas` 56/56.
**R48** (katalogo baseinas ne toks, kaip kortelėje): vandens paviršius ir gylis kaip kortelėje, netelpant – sumažinama ir pasakoma, o niekur netelpant nededama (anksčiau 12 × 6 m atsidurdavo ant terasos ir už sklypo); kortelėje „Namo sąmatoje: +X €“. `ekranas-r48` 4/18 → 16/16; `ekranas-kiemas` 56/56, golden 29/29.
**→ KAINOS:** `sk-baseinas` sąmata nepriklauso nuo tipo (karkasinis ar betoninis) ir šildymo (šildymo siurblys įskaičiuotas visada), todėl nesutampa su katalogo intervalu (`core/pricebook.js`).
**Nepatikrinta:** `ekranas-aruodas-kelias` (>900 s); tikras telefonas; telefone 3D pažymėjimas ir ženkleliai kataloge (senas likutis). R28 – → FABLE (žemiau).
**→ KOORD (piniginiai, nedariau):** (1) `finishLines` (grindjuostės, zonos, laiptai, turėklai) neįeina į bendrą sumą – `estimate.js`; (2) katalogo duomenys atsilikę nuo kainyno (626 kainos).
**Prašymai → PAGRINDINIS:** telefone „Įrankiai → Baldai“ be sąrašo (`p-ekranai.js`); `restore`/`setStep` be `v3.select(null)`; `ui-variantai.js` rodo kito gaminio vardą; „W A S D“ telefone; `app.js` `min="180"`; `colPlaces` neatmeta durų angų. → FABLE: „Įranga ir poilsis“ dukart.
Pamokos: `Mokykla`, `darbas/pamokos`, `docs/komanda/pamokos.md`.
