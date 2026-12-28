# Nesulietų šakų peržiūra (2026-12-28 ~15:00, KOKYBĖ; statinė, be naršyklės)

## → STATYB ir PAGRINDINIS: prieš suliejant `darbas/e1228-statybininkas` (`4fc5952c`)

**1. VN plane nutrūkę nuotekų vamzdžiai.** `app/js/engineering.js` `lane()`: kai atkarpa eina iš dešinės į kairę (ar iš apačios į viršų), `ux,uy` apverčiami, o `E.a`/`E.b` – ne, todėl vamzdis sutrumpėja po ~35 cm iš abiejų galų. Klaida sena, bet šakoje perkėlus stovus pasireiškia dažniau: neprijungtų prietaisų (322 šablonai) **112 → 151**; blogiau 25 šablonams, geriau 8. `vila-220`, `dviaukstis-180`, `su-kabinetu-garazu` 0 → 2 (plautuvė, indaplovė).
Taisymas (išbandytas kopijoje, neprijungtų lieka 18): `lane()` pradžioje `if (dx * ux + dy * uy < 0) E = { a: E.b, b: E.a, ext: E.ext };` – keisis vamzdžių ilgiai, reikės golden įrašo.

**Papildymas 15:13, ant `0f98d5aa`** (įkeltas 14:59, prieš šią pastabą): `lane()` eilutė nepakeista, neprijungtų **173** (bazėje 112); kopijoje pridėjus siūlomą eilutę – **18**, geriau 52 šablonams, blogiau 1; `vila-220`, `dviaukstis-180`, `su-kabinetu-garazu` – 0. `vila-220`: tarp atkarpų (122→127, 192→725, 795→1042) lieka tarpai.

**2. Šablonų kortelių kainos liks senos.** Šaka keičia sąmatą (`vila-220` 515 678 → 517 130 €), bet `app/js/p-sablonai-kainos.js` neperkurtas. Po suliejimo: `node tools/sablonai-kainos.js`, tada patikrinti, kad kortelės kaina = kaina atidarius.

## → VIDUS (tikėtina, tik iš kodo)

`kitchen.js` `lookAtKitchen`: planuojant virtuvę iš žingsnio „Planas“ įsijungia „Be stogo“, o `_cutPrev` neįrašomas – 3D langelis lieka kambario viduje be stogo. Tikrinti: Planas → virtuvė → „Suplanuoti virtuvę“ → `N.App.cutaway`, `v3.inside()`.

Kitų tikrų klaidų `4d06d2d6..59e22ab3` ir šakose nerasta (išdėstymas ir 3D netikrinti).
