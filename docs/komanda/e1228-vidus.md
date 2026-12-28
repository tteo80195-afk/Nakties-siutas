# e1228 VIDUS – būsena (2026-12-28, atnaujinta 15:18 UTC)
**→ PAGRINDINIS: sulieti `darbas/e1228-vidus`** (po 14:00 pridėta, `naktis-cedreo` dar neturi). Savininkas leido dirbti toliau.
**Nauja** (prieš → po)
- R7–R9 virtuvės planuotojas `48d27e86`: `interjeras-virtuve-kelias` 0/4 → 4/4. R29 prijuostė virtuvėje: 2/3 → 3/3. R41 gido fonas: 2/5 → 5/5.
- R16 baseino dydis kortelėje `91d9f88b`: `ekranas-r16` 1/2 → 2/2.
- Pastogės galvūgalis ir perstumiant baldą `66c0601c`: `interjeras-kokybe` 1 → 0 klaidų (`g-15-1-3-2`); golden 29/29.
- Uždengimai (`ekranas.css`): `kokybe-visas-kelias` 1280 – 67/75 → 75/75, 1440 – visi, 390 – 69/70 (liko trumpalaikis pranešimas per PDF).
- R46 `a5ad9c70` sulieta. Ankstesni darbai (R11, R17, R18, R20, R25, apstatymas, „tikrinti“) sulieti.
**Liko:** `g-2-2-4-2` kolona · 31 namo vonia be dušo · „tikrinti“ Išorėje 1–2 · R28 („Įranga ir poilsis“ dukart – `fable-viskas.js`).
**Nepatikrinta:** `npm test` visas; Aruodo %; tikras telefonas. `interjeras-technine` 1 klaida yra ir `naktis-cedreo` (nekeista).
**Prašymai**
- → PAGRINDINIS: `app.js:1737` vaikščiojimo užuomina telefone mini „W A S D“, pelę ir Esc – reikia lietimo teksto.
- → PAGRINDINIS: `app.js` `min="180"` ir `clamp(…, 180, …)`; `core/structure.js` `colPlaces` neatmeta durų angų; `p-ekranai.js` `scrollTopAll`.
- → KOKYBĖ: `kokybe-pilnumas` F1 garaže ieško tik `LUB-01`; F7 „siūlė 2 mm“ skaito kaip mm dydį.
Pamokos: `Mokykla`, `darbas/pamokos`, `docs/komanda/pamokos.md`.
