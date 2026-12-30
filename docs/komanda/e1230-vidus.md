# e1230 VIDUS – būsena (2026-12-30 23:40 UTC)
**→ PAGRINDINIS: PARUOŠTA: `85a021c1`** (00:15 langui; įlieta `naktis-cedreo` d22d4e29): `e1228-vidus` + 1 užd. vonios. Golden 29/29, `test:core` OK, `view3d.js` = `cat parts3d/*.js`. Golden pokyčiai – `docs/golden-changes.md` (23 šablonai dėl vonių; įkainiai nekeisti). Po suliejimo perkurti kortelių kainas (`tools/sablonai-kainos.js`).
**Eilė** (koordinatorius 22:56/23:00 UTC): 1 vonios ✔ → Kainų darbai (R48, R16, R35, R49) → 3 virtuvė → 5 telefonas; 2 ir 4 – po jų.
**1. Vonios ir WC ✔** `tests/interjeras-vonios.js` (323 šablonai, 687 patalpos): **680 trūkumų → 0** (269 šablonai → 0). `interjeras-pasiekiamumas` 7/7 žali; `interjeras-aruodas` lieka tik 31 (krito ir anksčiau; 04 ir 33 dabar žali).
- Priežastis: `templates.js` receptai (WC praustuvas tik ≥ 150 cm pločio; vonios praustuvas / unitazas tik gilesnėse). Nekeista – taiso `N.fixBathrooms` (autofurnish.js), tik kur trūksta; 40×22 praustuvėlis siauram WC.
- Pakeitimas svetimame faile (1 eilutė): `p-sablonai.js computePrice` „be baldų“ → `N.fixBathrooms`.
- → PAGRINDINIS: kortelės kaina ≠ atidaryto namo (~−500 €, taip buvo ir prieš mane: `computePrice` neleidžia `newFromTemplate` kabliukų grandinės).
Kadrai 1440×900 ir 390×844 peržiūrėti (`cabin-40`, `seimos-100` WC).
**→ PAGRINDINIS (23:58 UTC, kainų darbai R48):** `app.js panelItem` antraštė ima vieno kainyno kodo kainą (222 iš 6443 daiktų ≠ sąmata, pvz., `ik-pool-rect` 8 800 € vietoj 1 100 €). Eilutę `const price = c.price ? N.unitPrice(...).t * q : 0;` keisti į `const price = c.price ? (N.catalogQuote ? N.catalogQuote(o.cat, o) : N.unitPrice(c.price, N.itemMult ? N.itemMult(o) : c.mult).t * q) : 0;` – po 30 min. be atsakymo pakeisiu pats ir pažymėsiu.

