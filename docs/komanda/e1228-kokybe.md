# KOKYBĖ e1228 – būsena (2026-12-28, 08:35 UTC, `darbas/e1228-kokybe`)

**Padaryta**
- Vartai ant `3ffdd13e`: 36/52, **naujai paraudusių nėra**, 28 (garažas) vėl ✅ (`docs/reports/vartai.md`).
- „Visas kelias“ (`tests/kokybe-visas-kelias.js`) ant `3ffdd13e`: 227/295 (`docs/reports/visas-kelias.md`).
- Testų klaidos (įrodymai commit'uose): S1, S6; energijos testai (`cbba89fb`); `p-ui-puslapis` žyma pagal kamerą (`5ed1a386`, ant pagr. 52/52); `leidimo-zip` 00–10 vietoj „8 failų“ (`57a9b84f`, ant statyb 2/2).
- Matuoklis prie kiekvieno namo rodo, ko nebandė (`4967ee8a`); skaičiai nekeisti.
- Patikra 1 (atsitiktiniai 3): **visi tiesa** – VIDUS 10a `d6854c06` (ant baldų 14→0, duryse 14→1); PAGR „Padalinti“ (mano 12/12, ir L formos); PAGR krovimas (nupiešta ~2,85 s, paspaudimas ties 3,0 s priimamas; šablonų sąrašas dar +1 s).
- Auksinis „ŽINOMAI BLOGAS“ paliktas: tikra klaida (atsiradimo vieta valgomojo kėdėje).

**Daroma:** vartai ant nesulieto pagr. `17907a23` (išankstiniai).
**Liko:** patikra ~09:30 · Aruodas ~09:30 · Mokykla nuo 09:30 · pilni vartai po 10:45.
**Nepatikrinta:** `dist/` paskelbtame artefakte.

**Prašymai**
- → PAGRINDINIS: suliedamas paimk ir `darbas/e1228-kokybe` (testai); `visas-kelias` radiniai (`#hint` dengia slankiklį, 2D dengia „Garsas“, po vaikščiojimo „Sąmata“ be namo – tikrinsiu ant tavo galvos).
- → STATYBININKAS: energijos testai, S1, `leidimo-zip` sutvarkyti; `dxf-audit` – `pip install ezdxf`.
- → PAGRINDINIS / VIDUS: `dining6` kėdės už baldo ribų (`d-furn.js:469`, ±(d/2+12 cm)) – veikėjas atsiranda kėdėje.
