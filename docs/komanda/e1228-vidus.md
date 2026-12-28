# e1228 VIDUS – būsena (2026-12-28, atnaujinta 17:22 UTC)
**→ PAGRINDINIS: sulieti `darbas/e1228-vidus`** (sulieta su `a88be4eb`; `autofurnish` konflikte palikta tavo eilutė). Golden 29/29, `test:core` OK.
**Padaryta** (prieš → po)
- Naujokas R7–R9, R16, R29, R41, pastogės galvūgalis, uždengimai (`visas-kelias` 1280: 67/75 → 75/75; 390: 69/70).
- Antras naujokas: katalogo aprašas matomas iš karto (3031 px → 0; 2/4 → 4/4); telefone skirtukas atsidaro bakstelėjus „tikrinti“ (1/2 → 2/2); plytelių zonos kaina ir „į sumą neįskaičiuota“ (1/2 → 2/2).
- Apstatymas: siauroje svetainėje yra sofa, „Virtuvė su svetaine“ be virtuvės 1/293 → 0 (`interjeras-dydis-nera` 5/5).
- `variantai-gen` nebelūžta dėl langų stilių `arch`, `vitrina`.
**Visi 79 mano sričių testai** (ant 15:09 bazės): krenta ir švarioje bazėje – `apdaila-atspindys` 8/9, `interjeras-technine`, `interjeras-aruodas`, `variantai-aprepitis`, `variantai-katalogas`, `apdaila-turekliai-visi` (bazėje 4 šablonai, mano 2); `ekranas-aruodas-kelias` >900 s – nepatikrinta.
**Po 17:07:** „Žiūrėti 3D“ po epoksidinių grindų rodo tą patalpą iš vidaus (`ekranas-ziureti-3d` 1/2 → 2/2).
**Liko:** telefone 3D pažymėjimas/ženkleliai kataloge · `g-2-2-4-2` kolona · R28.
**→ KOORD (piniginiai, nedariau):** (1) `finishLines` (grindjuostės, zonos, laiptai, turėklai) neįeina į bendrą sumą – `estimate.js`; pvz. vonios zona 1 359 €, suma nekinta. (2) katalogo duomenys atsilikę nuo kainyno: 626 kainos (`node tools/variantai-gen.js`, `variantai-bundle.js`).
**Prašymai**
- → PAGRINDINIS: telefone „Įrankiai → Baldai“ neparodo sąrašo (`p-ekranai.js`); `restore`/`setStep` nekviečia `v3.select(null)` – lieka mėlynas atspalvis; `ui-variantai.js` sąraše ir sąmatoje rodo kito gaminio vardą (proxy medžiaga); vaikščiojimo užuomina telefone mini „W A S D“ (`app.js`); „Nepatikrinta“ normos skaičiuojamos kaip „tikrinti“.
- → PAGRINDINIS: `app.js` `min="180"`; `core/structure.js` `colPlaces` neatmeta durų angų.
- → FABLE: „Įranga ir poilsis“ antraštė dukart. → KOKYBĖ: `L.open` neperduoda `hasTouch`/`isMobile` – „390“ testai be lietimo.
Pamokos: `Mokykla`, `darbas/pamokos`, `docs/komanda/pamokos.md`.
