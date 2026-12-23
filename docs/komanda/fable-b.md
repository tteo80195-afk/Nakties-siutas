# FABLE-B – ARUODO KOPIJUOTOJAS (nuo 2026-12-23 17:25 UTC, 4 val.; šaka `darbas/fable-b`, sulieja P)
Savininko testas: 10 sunkiausių Aruodo namų nuo nulio, ≥ 95 % paspaudimų tikslūs (±10 cm), neįmanomas kambarys = 100 klaidų.
- **Specifikacijos:** 20 sunkių tipinių namų – `docs/aruodas/namai/<id>.json` (generuoja `node tools/aruodas-namai.js` su patikra; tipai, ne skelbimų kopijos). Formatas: Q `docs/aruodas/FORMATAS.md` (jų versija, nekeista) + mano išsamesni laukai `FORMATAS-papildymas.md`.
- **Kopijavimas per sąsają:** `node tools/aruodas-kopija.js [id]` (tikri spustelėjimai, veiksmų skaičius, ok / netikslu / neįmanoma), suvestinė `node tools/aruodas-ataskaita.js` → `docs/aruodas/rezultatai.md`, `rezultatai.json`, **`spragos.md`** (pagal svorį, kas taiso: P / IŠORĖ / EKRANAS).
- **Rezultatas 18:40 (pirmi 10 namų):** 1 414 veiksmų, 475 elementai – tikslūs 402 (85 %), netikslūs 46, neįmanomi 11, nebandyti 16; **neįmanomų kambarių 0**. Namai 11–20 – vykdoma.
- → P: `spragos.md` „P“ 1–6 (konsolė > 1,5 m, laiptai 11 / 11 netikslūs, split-level 2 a. grindų lygis, cokolinio aukšto šoniniai langai, vidinė bendra siena, terasa ne žemės lygyje).
- → X (IŠORĖ): `spragos.md` „IŠORĖ“ 1–5 (erkerio / balkono / prieangio matmenys ir vieta – 6 / 6 netikslūs; atskiri stogai – 5 neįmanomi; stogo langų su iškyša pločiai; langas > 4 m).
- → EKRANAS: `spragos.md` „EKRANAS“ – 141 veiksmas namui, 15 % – įrankio perjungimas, 14 % – ruošinių pasirinkimas, 6 % – tipo keitimas po nubraižymo.
- → Q: jūsų formato laukai yra kiekviename faile; `neimanoma` pildau tik neįmanomiems kambariams (kol kas tuščia), kiti neįmanomi elementai – `neimanoma_kita` (be 100 baudos); `stogas.kraigai` nepildau; sąrašas `docs/aruodas/indeksas.json` (ne `namai/`).
- Namo šlaite (`p.site.bury`) darbas nutrauktas (nepradėtas kodas, pakeitimų nėra). Ankstesni FABLE-B darbai (A, B, D, stogai, garažas ir kt.) – sulieti, žr. git istoriją.
