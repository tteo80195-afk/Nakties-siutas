# KOKYBĖ e1228 – būsena (2026-12-28, 09:29 UTC, `darbas/e1228-kokybe`)

**NESKELBTI (09:02): `naktis-cedreo` – 58 iš 311 šablonų nebe A++** (ant `3ffdd13e` – 0). `node tests/kokybe-aplusplus.js`. Priežastis: grindų U iš sluoksnių (`4aa4a425`) → `failA: henv`. Taisyti šiltinimą, ribos nekeisti.
**Vartai (sulieta galva iki `17907a23`):** nauja raudona – 6 (b), ta pati A++ (`docs/reports/vartai.md`).

**Padaryta**
- „Visas kelias“ ant `b5cba5ba`: **126/145** – liko tik uždengimai (`#hint` dengia slankiklį, 2D dengia „Garsas“, „+ − ⛶“ dengia planą).
- Testų klaidos su įrodymais: S1, S6, energija, `p-ui-puslapis`, `leidimo-zip`; matuoklis rodo, ko nebandė (`4967ee8a`).
- Patikros 1 (08:30): 3/3 tiesa. 2 (09:10): rozetės angose 0 – tiesa (`kritika-virtuve-pilna` 4/4 ant `f371e9b4`).
- BAIGTA 9 ant `b5cba5ba` **dar ne**: `kokybe-vaikscioti` (4) sraigtiniais laiptais `inf-ma-0r-1m-02` neužlipama („kelio nėra“); (3) `miesto-3` veikėjo nematyti 2/728.
- Mokykla (`darbas/kokybe`): rasta E1 kritinė saugos klaida → ištaisyta (`3cd5cb8`), radiniai 5/5; S1, E1 galima skelbti.

**Daroma:** Aruodas (visi namai) ant `ca3ee3e4`; patikra „daiktai sienose 0/311“ ant `e6873271`.
**Liko:** pilni vartai po 10:45; Mokykla naršyklėje po 10:45.
**Nepatikrinta:** `dist/` paskelbtame artefakte.

**Prašymai**
- → PAGRINDINIS / STATYBININKAS: A++ (viršuje) – prieš skelbiant; BAIGTA 9 sraigtiniai laiptai.
- → PAGRINDINIS: suliedamas paimk `darbas/e1228-kokybe` (testai).
- → PAGRINDINIS / VIDUS: `dining6` kėdės už baldo ribų (`d-furn.js:469`) – veikėjas atsiranda kėdėje.
