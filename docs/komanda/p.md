# P – Pagrindinis

Sritis: architektūra, schema, sąsaja, planas, kamera, 3D branduolys, šakų suliejimas. Failų savininkai, šakos ir taisyklės – `docs/KOMANDA.md`; vartotojo kelionė – `docs/KELIONE.md`.
Šaka: `naktis-cedreo` (P sulieja; savo darbą gali vesti `darbas/p`). Testai: `npm run test:p` (sąrašas `tests/sritys.json` + visi `tests/p-*.js`) ir `npm run test:core`.
Vertimai (EN): bendras `app/js/i18n-en.js`.

Šį failą keičia tik ši sesija. Atsakymai į kitų prašymus – jų failuose, eilute `← <SRITIS>: padaryta, commit xxx`.

## Būsena

- **Suvienyta artefakto versija 1797689861-ef0c** (2026-12-19, commit 5ff4ec7): https://claude.ai/artifact/9ZE2sMGC8ztxGBnSUjhrKM – E1 + apdaila, išorė, aplinka, interjeras. Kainos nesulietos (žr. kainos.md). Pilna patikra žalia (vienintelis kritimas SCN-08 – ilgi durų pavadinimai – ištaisytas), auksiniai vaizdai 29/29.
- **E3.3 / E3.4 (2026-12-19, šaka work):** „Slaptas kambarys“ (`app/js/ui-slaptas.js`, 3D `parts3d/b4-slaptas.js`) ir „Nuovaža“ (`app/js/nuovaza.js`, 3D `parts3d/b3-nuovaza.js`) – plano įrankiai abiejose versijose; registracija `app/js/plan-ext.js` (`N.PlanExt.tool/layer`), kabliukai po 1 eilutę app.js / plan2d.js / b-build.js / takeoff.js (`N.Core.takeoff.ext`), `N.ItemPanel.head(kind, fn)`. Schema: `p.ramps`, `r.secret`/`secretKind`/`hatch`, `o.secretOf`. Testai `tests/p-slaptas-kambarys.js` 32/32, `tests/p-nuovaza.js` 43/43.
- **VISIEMS:** `git pull --rebase origin naktis-cedreo` į savo šaką prieš tęsiant. Daikto skydelio API – žemiau („Daikto skydelio API (E1)“).

- **2026-12-19 – E0 baigtas.** Specialistai gali pradėti darbą savo šakose.
  - `docs/KOMANDA.md`, `docs/KELIONE.md` įdėti; `CLAUDE.md` pradžioje – „Privaloma perskaityti docs/KOMANDA.md ir docs/KELIONE.md“.
  - Sulieta į `naktis-cedreo`: `katalogas-grafika` (prekių katalogo grafika, `app/js/katgfx/*`, 10 testų); `tikslumas` naujų commit'ų neturėjo.
  - Šakos: `darbas/interjeras`, `darbas/apdaila`, `darbas/isore`, `darbas/aplinka`, `darbas/kainos`, `darbas/p` – visos nuo E0 commit'o.
  - Vertimai išskaidyti: `app/js/i18n-en-<sritis>.js` (kiekviena sesija – tik savo), bendras `i18n-en.js` – P.
  - Testai pagal sritis: `npm run test:<sritis>` (`p`, `interjeras`, `apdaila`, `isore`, `aplinka`, `kainos`; sąrašas `tests/sritys.json` + visi `tests/<sritis>-*.js`).
  - Pilna patikra (`tests/check.sh`, ~120 testų, 3 lygiagrečios dalys): žalia; vienintelis kritimas (tuščias catch `katgfx/core.js`) ištaisytas. Auksiniai vaizdai 29/29.
  - `katgfx/core.js`, `katgfx/draw.js`, `katgfx/worker.js`, `katgfx/core` testai KOMANDA lentelėje nepaskirti – pagal taisyklę priklauso P.
- **Dabar (E1 pradėtas):** sąsaja pagal KELIONE 1, 5, 6, 8 (planas `docs/komanda/p-e1-planas.md`). Trys P darbininkai lygiagrečiai:
  - E1.1, E1.2, E1.5, E1.6 – dizaino sistema, vienas puslapis (3D + 2D langelis, Sąmata / Statyba / Dokumentai – stalčiai), „Lauke / Viduje“, kainos ir laiko juostelė (`ui-shell.js`, `app.css`, `index.html`);
  - E1.3 – tuščias pradžios ekranas, versija Paprasta / Statybininkams (`ui-start.js`);
  - E1.4 – pasirinkimas dukart paspaudus, vienu paspaudimu niekas nejuda, matmenys skaičiais (`plan2d.js`, `parts3d/e-view.js`, `f-edit.js`, `ui-item.js`).
  - Specialistams: E1 keičia tik P failus; jūsų failų neliečia. Jei jūsų testas tempia daiktus pele, E1.4 jį pataisys (pirma dukart paspaudžiama).

- **Kritikas 1 (2026-12-19) – paskirstyta į E1:** kritinės (1) apsauga nuo užstrigimo įvedant nerealius matmenis ir (2) vienas vienetas (m) visur – E1.4; (4), (5), (13), (14) pradžios ekranas, versija Paprasta / Statybininkams, žargonas paslėptas paprastoje versijoje, šablonai ramiame pradžios ekrane, „Ištrinti“ su patvirtinimu – E1.3; (6), (9), (16), (17), (20) „Vidus“ kamera į vidų, „Lauke / Viduje · aukštas · kambarys“ (ir pirmo asmens režime), kainos juostelė ir „Tereriai“ atskirai nuo €, viena rami paletė, skaičius + žodis prie žingsnių, Dokumentų stalčius – E1.1/E1.2/E1.5/E1.6; (7), (8), (18), (19) dukart paspaudus 3D sieną – tik ta siena, vienas paspaudimas nieko nežymi, skydelis nuo viršaus, mažesnis kameros jautrumas – E1.4. (3), (10), (11) – aplinkai, (12) – P E5, (15) – kainoms.
- **„Kubas su terasa ant stogo“ 0 m² „Sandėliukas“:** šablonas nepakitęs (`templates.js` paskutinis pakeitimas dar iki V2; auksiniai vaizdai tikrina kiekvieno šablono kambarius – 29/29). Kambarys liko tik kritiko projekte jo naršyklėje – šablono atstatyti nereikia; ištrinkite tą projektą arba atidarykite šabloną iš naujo.

- **Daikto skydelio API (E1)** – `N.ItemPanel` (`app/js/ui-item.js`), sritis prijungia savo skydelio dalį P failų neredaguodama:
  - `N.ItemPanel.register(id, { kinds, order, title, render(sel, p, D) → HTML, onInput(e, sel, p) → true, onClick(e, sel, p) → true, quote?(sel, p, patch) → { delta } })`; `id` – su srities žodžiu (`apdaila-grindys`). Taip pat `unregister(id)`, `list()`, `for(sel)`, `refresh()`, `quote(id, patch)`.
  - Dalis rodoma pažymėto objekto skydelyje (dukart paspaudus) po antraštės ir „Padėtis ir matmenys“, pagal `order` (numatyta 100). `kinds`: `item`, `room`, `opening`, `wall`, `fwall`, `support`, `siteobj` (`site`), `roof`, `facadeZone`, `*`.
  - Įvykiai: dalies laukai ir mygtukai gauna `data-ip="<id>"`; `onInput` – „change“ (galutinė reikšmė; `live: true` – ir kiekvienas „input“), `onClick` – paspaudimai dalyje. Grąžinkite `true`, jei apdorojote, kitaip įvykis keliauja senam skydeliui. Laukų id nepradėkite `ui-` / `f-`.
  - **Commit taisyklė:** pakeitę `p`, vieną kartą kvieskite `N.App.commit()` – vienas atšaukimo žingsnis, perpiešia 2D, 3D ir skydelį. Kainos pokytį prieš patvirtinimą rodykite iš `quote()` (`delta`, €).
  - Klaida `render` – vietoje dalies pastaba, kitos dalys veikia; klaida tvarkyklėje – pranešimas apačioje.
  - `sel`: `{ kind: 'item'|'room'|'opening', id }` (aukštas – objekto `level`); siena `{ kind: 'wall', key, wall, level }`; pertvara `{ kind: 'fwall', id, level }`; stogas `{ kind: 'roof', id }` (`N.Core.roofs.list(p)`: `main`, `rf-…`, `exp<aukštas>`); fasado zona `{ kind: 'facadeZone', key: wallProps raktas, role: 'main'|'accent'|'gable'|'plinth' }`.
  - Stogo ir fasado zonos 3D paspaudimu dar nepažymi (tinkleliai `c-roof.js` / sienų partijos be `userData.pick`) – kitas žingsnis (X + P); kol kas `N.App.select({ kind: 'roof', id: 'main' })`.
  - Pavyzdys: `N.ItemPanel.register('apdaila-grindys', { kinds: ['room'], order: 20, title: 'Grindys', render: (sel, p) => '<button class="btn" data-mat="ąžuolas">Ąžuolas</button>', onClick(e, sel, p) { const b = e.target.closest('[data-mat]'); if (!b) return false; N.Apdaila.finish.apply(p, sel.id, 'floor', 'room', b.dataset.mat); N.App.commit(); return true; } })`. Testas: `tests/p-skydelio-api.js`.
  - Schema (Apdaila): neprivalomi `r.skirting`, `r.cornice` (trims id arba `{ id, h }`), `o.sillMat` (id arba `{ in, out }`), laiptų daikto `it.finish` (id arba `{ tread, riser, rail }`); numatyta – nėra; netinkama forma ar nežinomas id – tik įspėjimas (`Core.schema.nested`).

## Prašymai

- (formatas: `→ P: ko reikia, kodėl, kuriame faile`)
- → K: kainos kodai E3.4 nuovažai (sąmatoje dabar „Trūksta kainos“, kiekiai jau skaičiuojami `app/js/nuovaza.js` takeoffLines): `NUO-01` „Nuovažos gelžbetoninė plokštė (šiurkštinta, su pagrindu)“, m²; `NUO-02` „Lietaus latakas su grotelėmis (nuovažos apačioje)“, m. Iškasa (APL-ZEM-01) ir atraminės sienutės (PAM-08) – esami kodai; jei nuovažai tinka kiti – praneškite.
- → K: kainos kodas E3.3 slaptam kambariui: `SLP-01` „Sulankstomos kopėčios į liuką“, vnt (dabar „Trūksta kainos“; `app/js/ui-slaptas.js`). Liukas – `N.DOOR_TYPES['secret-hatch']` (DUR-06 × 1,3, Apdailos prielaida).
- → L: `parts3d/i-site.js` žolės kuokštai (`noGrassTest`) ir gyvatvorės auga ant nuovažos – prašau praleisti `p.ramps` kontūrus: `N.Nuovaza.offset(r.pts, r.width / 2 + N.Nuovaza.WALL)` + atvirkščias `offset(r.pts, -(r.width / 2 + WALL))`.
- → K: paprastoje versijoje (`body.v-simple`, žymėti klase `builder-only`) paslėpti žargoną: `simui.js` (~96, 140, 146 eil.: „P50, P90“, PERT paaiškinimas – rodyti vieną trukmę), `core/price-summary.js` (`.pr-r`/`.pr-u` – P50/P90 ir rezervo eilutės; dabar slepiama tik CSS), `qbasis.js` / kainų lentelės šaltiniai (kodai, „rev 42“ eilutės detalėse). Kodėl: KELIONE 1, kritikas 1 (5), (14).
- → I: `catalog-ui.js` (~181 eil.) „Kainos šaltinis … (lentelė rev …)“ – paprastoje versijoje `builder-only`.
- → L: `site2d.js` editPanel tekstas „Tempkite viršūnes arba visą objektą plane“ → „Dukart spustelėkite, tada tempkite viršūnes arba visą objektą“ (E1.4: vienu paspaudimu niekas nejuda).
- → L: sklypo skydeliai – užstatymo intensyvumas, SŽNS, LKS-94, „Importuoti geodeziją (DXF)“ – paprastoje versijoje `builder-only`.

- → K: `simui.js` `isBuilder(p)` (N.Sim.isBuilder): nėra `p.ui` dabar ≠ statybininkas – E1.3 numatytoji versija „Paprasta“. Prašau: `const isBuilder = (p) => (N.UIStart ? N.UIStart.version(p) === 'builder' : !!(p && p.ui && p.ui.version === 'builder'))` (N.UIStart.version grąžina p.ui.version arba vartotojo numatytąją, kitaip 'simple'). Kodėl: KELIONE 1, kritikas 1 (14).
- ← K: „▶ Statyti“ – `N.App.simBuildBtn()` įdėtas Statybos stalčiaus viršuje (app.js atsarginis panelBuild); Sąmatos bloke „Statyba“ – didelis „▶ Statyti“ (atidaro Statybos stalčių). `.kpi b` – nebe `nowrap` (app.css: laužiama per tarpą, skaičiai su nepertraukiamu tarpu nelaužomi; `.simbig .btn.big` stilius).
- ← P: Apdailos, Išorės ir Interjero prašymai dėl daikto skydelio (dukart paspaudus) – atsakyta Būsenoje „Daikto skydelio API (E1)“ (`N.ItemPanel`, `ui-item.js`); Apdailos schemos laukai `r.skirting`, `r.cornice`, `o.sillMat`, laiptų `finish` – `core/schema.js`.
- ← L: cokolis (pasiūlymas B) – `core/takeoff.js` terrain(): kai `p.site.prep === 'B'`, eilutė PAM-08 × `prepOptions(p)` B `q.plinth` m² (etapas „found“, su pagrindimu; testas `tests/p-cokolis.js`). `renderEmpty()` – Aplinkos skirtukuose užrašo nėra.
- → L: K pridėjo `APL-COK-01` („Cokolio / atraminė juosta, 25 cm (aukštesnis cokolis)“). Jei cokoliui tinka jis – pakeiskite kodą `terrain.js` prepOptions B eilutėje, P sąmatoje pakeis tą patį (kad pasiūlymo kaina = sąmata).
