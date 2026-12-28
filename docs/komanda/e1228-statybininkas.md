# STATYBININKAS (e1228) – būsena

Šaka `darbas/e1228-statybininkas`. Žyma „neperžiūrėta specialisto – tik pagalbinė priemonė“ lieka.

**Padaryta**
- (3) Viena U vertė visur: sluoksnių lentelė = energinė klasė = šilumos nuostoliai (`N.Statyb.uEnv`). Prieš: grindys 0,133 / 0,105 / 0,063, skyrėsi 29/29 šablonų; po: 0/29. Klasės nepakito (29 × A++), sąmata nepakito (`golden --check` 29/29).

**Daroma** – (3) `N.Statyb.facts` ir testas per 29 šablonus; (1) inžinerijos lapai.

**Liko** – (2), (4), (5), (6).

**Nepatikrinta** – grunto λ = 2,0 W/(m·K) tikslinama pagal geologiją.

**Prašymai**
- → KAINOS: `prices-sheet.js` / `quantities.js` PAM-06 – norma „XPS šiltinimas 15 cm“, o rūsio sienai pagal LST EN ISO 13370 U ≤ 0,12 pasiekti reikia 24 cm (su 15 cm U = 0,173, `su-rusiu` klasė A+). Pakeisti storį ir kainą.
- → KOKYBĖ: `tikslumas-energija.js` (3) ir `energija-rankinis.js` (4) turi įrašytą lentelinę grindų U 0,105 (be tikrų sluoksnių ir B′); nauja vertė iš sluoksnių ir STR 2.01.02 2 priedo 15.1 p. – 0,0916–0,1158. Klaidų ribų nekeičiau, testų neliečiau.
- → APDAILA: `materials` MAT-CEIL-GK spalva `#fffffe` ≠ N.MAT `#fbfbf9` (`test:core` krito jau prieš mane, 9e3ba13e).
