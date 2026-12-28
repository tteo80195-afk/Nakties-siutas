# KOKYBĖ e1228 – būsena (2026-12-28, 10:57 UTC, `darbas/e1228-kokybe`)

**10:31, `naktis-cedreo` `0338ccf6`:** abi NESKELBTI priežastys sutvarkytos – A++ 311/311, sraigtiniai laiptai: 22 = 90,7, 28 = 98,1, 35 = 100 %.
**NAUJA KLAIDA: trikampis namas su dvišlaičiu stogu – stogo visai nėra** (`node tests/kokybe-kritika31.js`: 13/14; `3ffdd13e` 14/14). Priežastis įrodyta: `be7113df`, `roofgeo.js` ~617 `if (tanE && tanE <= Math.tan(60 * DEG))`; su sena sąlyga (riba 74°) – 14/14. Siūlymas: kai be galinių šlaitų neliktų nė vienos plokštumos, juos statyti kaip anksčiau.
**Pasiekiamumas – ne nauja:** tais pačiais 16 šablonų 69 nepasiekiami kambariai ir ant `3ffdd13e`, ir ant `0338ccf6` (liko klaida: `g-15-1-3-2` visas 2 a.).
**Vartai (sulieta galva iki `17907a23`):** nauja raudona – 6 (b), ta pati A++ (`docs/reports/vartai.md`).

**Padaryta**
- „Visas kelias“ ant `b5cba5ba`: **126/145** – liko tik uždengimai (`#hint` dengia slankiklį, 2D dengia „Garsas“, „+ − ⛶“ dengia planą).
- Testų klaidos su įrodymais: S1, S6, energija, `p-ui-puslapis`, `leidimo-zip`; matuoklis rodo, ko nebandė (`4967ee8a`).
- Patikros 1 (08:30): 3/3 tiesa. 2 (09:10): rozetės angose 0 – tiesa (`kritika-virtuve-pilna` 4/4 ant `f371e9b4`).
- **Atšaukiu „BAIGTA 9 dar ne“ – ji padaryta.** Mano testo klaida: šablono `inf-ma-0r-1m-02` kataloge nebėra, `openTpl` tai prarydavo ir sraigtinius laiptus įstatydavo į `miesto-3`. Dabar `g-15-0-1-2` (tikri sraigtiniai) – (4) praeina; `openTpl` dingusį šabloną rodo kaip klaidą.
- Patikra 3: „daiktai nebe sienose“ – tiesa, (d) 311/311 ant `f371e9b4`. Ten pat (e) 4/311: `tech-shelf` kyšo per stogą (`g-15-1-3-5`, `g-15-1-4-2/3`, `g-15-1-5-4`).
- Plačioje imtyje: (3) `miesto-3` veikėjo nematyti 2/784; (5) `g-15-0-1-2` „spustelėk ir eik“ sustoja 57 cm prieš tikslą (1/52).
- PAGR nurodytos 4 testų klaidos patikrintos ir pataisytos (`ed90b1d0`): D1, `p-kamera` (32/32), fuzz trikampis, `t27` (iki galo nepatikrintas – renderis > 5 min).
- Mokykla (`darbas/kokybe`): rasta E1 kritinė saugos klaida → ištaisyta (`3cd5cb8`), radiniai 5/5; S1, E1 galima skelbti.

**Aruodas ant `b5cba5ba`:** A 94,0 % (vidurkis 93,9) – riba 96 % **nepasiekta**; <85 %: 19, 22, 33, 34, 36.
**Vartai ant `17e88295`:** 42 žalios; naujai raudonos 5a, 6 (e), k31 (`docs/reports/vartai.md`).
**Daroma:** pilnas Aruodas ant `0338ccf6`; vartai ant `11bea946` (bazė – `3ffdd13e`).
**Liko:** pilni vartai po 10:45; Mokykla naršyklėje po 10:45.
**Nepatikrinta:** `dist/` paskelbtame artefakte.

**Prašymai**
- → PAGRINDINIS: prieš skelbiant – / IŠORĖ: trikampio dvišlaitis stogas (nauja). `g-15-1-3-2` laiptai – sena, ne kliūtis.
- → VIDUS: `tech-shelf` per stogą 4 šablonuose (`node tests/kokybe-sablonai.js` su `KOKYBE_VISI=1`).
- → PAGRINDINIS: suliedamas paimk `darbas/e1228-kokybe` (testai).
- → PAGRINDINIS / VIDUS: `dining6` kėdės už baldo ribų (`d-furn.js:469`) – veikėjas atsiranda kėdėje.
