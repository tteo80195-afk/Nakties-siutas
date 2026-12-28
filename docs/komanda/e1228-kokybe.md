# KOKYBĖ e1228 – būsena (2026-12-28, 10:05 UTC, `darbas/e1228-kokybe`)

**NESKELBTI (09:02): `naktis-cedreo` – 58 iš 311 šablonų nebe A++** (ant `3ffdd13e` – 0). `node tests/kokybe-aplusplus.js`. Priežastis: grindų U iš sluoksnių (`4aa4a425`) → `failA: henv`. Taisyti šiltinimą, ribos nekeisti.
**NESKELBTI (10:04): sraigtiniai laiptai (`b5cba5ba`) numušė Aruodo 22 → 84,5 %, 28 → 95,2 %, 35 → 87,2 %** (buvo 90,7 / 98,1 / 100). `stairs.js` `stairPlace` pasuka kas 45°; be tos eilutės skaičiai grįžta. `docs/reports/aruodo-kopija.md`.
**Vartai (sulieta galva iki `17907a23`):** nauja raudona – 6 (b), ta pati A++ (`docs/reports/vartai.md`).

**Padaryta**
- „Visas kelias“ ant `b5cba5ba`: **126/145** – liko tik uždengimai (`#hint` dengia slankiklį, 2D dengia „Garsas“, „+ − ⛶“ dengia planą).
- Testų klaidos su įrodymais: S1, S6, energija, `p-ui-puslapis`, `leidimo-zip`; matuoklis rodo, ko nebandė (`4967ee8a`).
- Patikros 1 (08:30): 3/3 tiesa. 2 (09:10): rozetės angose 0 – tiesa (`kritika-virtuve-pilna` 4/4 ant `f371e9b4`).
- **Atšaukiu „BAIGTA 9 dar ne“ – ji padaryta.** Mano testo klaida: šablono `inf-ma-0r-1m-02` kataloge nebėra, `openTpl` tai prarydavo ir sraigtinius laiptus įstatydavo į `miesto-3`. Dabar `g-15-0-1-2` (tikri sraigtiniai) – (4) praeina; `openTpl` dingusį šabloną rodo kaip klaidą.
- Patikra 3: „daiktai nebe sienose“ – tiesa, (d) 311/311 ant `f371e9b4`. Ten pat (e) 4/311: `tech-shelf` kyšo per stogą (`g-15-1-3-5`, `g-15-1-4-2/3`, `g-15-1-5-4`).
- Plačioje imtyje: (3) `miesto-3` veikėjo nematyti 2/784; (5) `g-15-0-1-2` „spustelėk ir eik“ sustoja 57 cm prieš tikslą (1/52).
- Mokykla (`darbas/kokybe`): rasta E1 kritinė saugos klaida → ištaisyta (`3cd5cb8`), radiniai 5/5; S1, E1 galima skelbti.

**Aruodas ant `b5cba5ba`:** A 94,0 % (vidurkis 93,9) – riba 96 % **nepasiekta**; <85 %: 19, 22, 33, 34, 36.
**Daroma:** vartai ant naujausios PAGR galvos.
**Liko:** pilni vartai po 10:45; Mokykla naršyklėje po 10:45.
**Nepatikrinta:** `dist/` paskelbtame artefakte.

**Prašymai**
- → PAGRINDINIS / STATYBININKAS: A++ ir sraigtinių laiptų posūkis (viršuje) – prieš skelbiant.
- → VIDUS: `tech-shelf` per stogą 4 šablonuose (`node tests/kokybe-sablonai.js` su `KOKYBE_VISI=1`).
- → PAGRINDINIS: suliedamas paimk `darbas/e1228-kokybe` (testai).
- → PAGRINDINIS / VIDUS: `dining6` kėdės už baldo ribų (`d-furn.js:469`) – veikėjas atsiranda kėdėje.
