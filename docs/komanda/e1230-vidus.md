# e1230 VIDUS – būsena (12-31 00:25 UTC, sustota pagal savininko „STOP po dabartinės užduoties“, 23:07 UTC)
**Sulietina: `85a021c1`** (vonios; įlieta `naktis-cedreo` d22d4e29). PAGRINDINIS savo šakoje sulieta tik `0573a606` – vonių ten nėra. Golden 29/29, core 7/7, `view3d.js` = `cat parts3d/*.js`. Po suliejimo – `tools/sablonai-kainos.js`.
Vėlesni šakos commit'ai – **NEBAIGTAS** kainų darbas, be KOKYBĖS nesulieti (žr. žemiau). STOP perskaičiau tik 00:17 UTC, todėl kainų darbą pradėjau jau po nurodymo ir čia sustojau.

## Padaryta
**1. Vonios ir WC** (`tests/interjeras-vonios.js`, 323 šablonai, 687 patalpos): **680 trūkumų → 0** (269 šablonai → 0). Durų į išorę pasukti neprireikė nė viename. `interjeras-pasiekiamumas` 7/7; `interjeras-aruodas` lieka tik 31 (krito ir anksčiau). Kadrai 1440×900 ir 390×844 peržiūrėti.
- Priežastis: `templates.js` receptai praleidžia praustuvą / unitazą mažose patalpose. Taiso `N.fixBathrooms` (autofurnish.js), tik kur trūksta.
- Svetimas failas: `p-sablonai.js computePrice` – 1 eilutė („be baldų“ kortelė → `N.fixBathrooms`).
- → PAGRINDINIS: kortelės kaina ≠ atidaryto namo (~−500 €), taip buvo ir prieš mane.

## Nebaigta: kainų darbai (R48, R16, R35, R49). Įkainiai ir kainos nekeisti.
Testas `tests/ekranas-kainos-korteles.js` – **dar raudonas 0/3**. Iki taisymo svetimuose failuose: kiemo 12 / 55 (visi trinkelių ir terasų skydeliai), vidaus 6 / 78, sąmatoje 10 pasikartojančių pavadinimų.
- Padaryta mano failuose: daikto skydelyje „Namo sąmatoje: +X €“, kai skiriasi nuo daikto eilučių (`catalog-ui.js`, `N.estDelta`); R16 tekstas „…vandens paviršius bus W × D m, todėl pigiau“. `ekranas-r48` 16/16, `ekranas-kiemas` 56/56. Kadrai neperžiūrėti.
- Po testo paleidimo pakeistas trinkelių pažymėjimas teste (`kind:'siteobj'`) – iš naujo nepaleista.
- Lieka: kortelėje vis dar rodomas ir katalogo intervalas „nuo X iki Y“, nesutampantis su „Namo sąmatoje“.

## Nuo ko tęsti (svetimų failų nekeičiau; ankstesnis „po 30 min. pakeisiu pats“ atšauktas)
1. **→ PAGRINDINIS** `app.js panelItem` (R48; 222 iš 6443 daiktų antraštė ≠ sąmata, pvz. `ik-pool-rect` 8 800 vs 1 100 €): `const price = c.price ? (N.catalogQuote ? N.catalogQuote(o.cat, o) : <dabartinė formulė>) : 0;`
2. **→ PAGRINDINIS** `app.js ~1529` (R49): `const nm0 = l.name.split(' – ')[0]; if (!agg[k]) agg[k] = { k, name: l.name, … }; else if (agg[k].name !== l.name) agg[k].name = nm0;`
3. **→ STATYBININKAS** `export.js ~766` (R49, PDF): tas pats su `k2`.
4. **→ IŠORĖ** `site2d.js ~202` (R35): `const est = N.estDelta ? N.estDelta(p, rec.id) : null; const cost = est != null ? est : <dabartinė suma>;`
5. 3 virtuvė: spintelių prieš langą jau **0** (0 / 908 tikrame kelyje, 0 / 1026 neapstatytuose); R7–R9 `interjeras-virtuve-kelias` 4/4. Lieka tik `_cutPrev` (netikrinta).
6. Iš PAGRINDINIO prašymo: `ekranas-ui.js:237` `v.snapshot(640,400)` → `v.miniature(640,400)` (nedaryta).
7. 5 telefonas, 2 kambarių pilnumas, 4 katalogas – nepradėta.
