# Bendra sandara v1 – sutartis, pagal kurią visi dirba nelaukdami

Keičia tik BRANDUOLYS; pakeitimas – su įrašu failo gale. Papildyti laukais galima, pervadinti – ne.

**Technika:** ES moduliai, `three` 0.180 (npm, MIT), `esbuild` surinkimas į vieną `pramone.html`, testai `node --test`. Vienetai – **metrai**, planas `[x, y]`, aukštis `z`; 3D: `x → x`, `z → y`, `y → z`. Logikoje – jokio DOM ir three (kad testai eitų be naršyklės).

## Pastato tipas – `src/tipai/<id>/index.js`

```js
export default {
  id: 'bokstas', pav: 'Dangoraižis', aprasymas: '…',
  parametrai: [{ id:'aukstai', pav:'Aukštai', grupe:'Tūris', rusis:'skaicius'|'pasirinkimas'|'jungiklis',
                 min:10, max:80, zingsnis:1, numatyta:40, vienetas:'', pasirinkimai:[{v,pav}], rodyti:(p)=>true, statybininkui:false }],
  sablonai: [{ id, pav, aprasymas, param:{…} }],   // ≥ 6
  sukurk(param) { return modelis },                // gryna funkcija, tas pats įėjimas → tas pats rezultatas
  tikrink(modelis) { return radiniai },            // [{ lygis:'klaida'|'ispejimas'|'info', kodas, tekstas, vieta, taisyti?:{param} }]
}
```

`sukurk` neįmanomiems parametrams nemeta klaidos: grąžina artimiausią galimą modelį ir `modelis.pataisyta = [{param, buvo, tapo, kodel}]`.

## Modelis

```js
{ v:1, tipas, param, pav,
  sklypas: { kontura:[[x,y]…], ivaziavimai:[…] },
  asys: { x:[m…], y:[m…] },
  aukstai: [{ id, nr, z, h, paskirtis, kontura:[[x,y]…], skyles:[[…]], pasukta:0 }],   // nr < 0 – požeminiai
  branduoliai: [{ id, kontura, nuo, iki, liftai:n, laiptines:n }],
  zonos: [{ id, aukstas, paskirtis, pav, kontura, slapia?:true }],                      // patalpos
  elementai: [ Elementas… ],
  fasadai: [{ id, nuo, iki, krastas:'visi'|[i…], sistema, modulis:[plotis, aukstis], medz, param }],
  stogas: { rusis, nuolydis, medz, param },
  vartotojo: { … } }                                                                     // rankiniai pakeitimai
```

### Elementas (konstrukcija, įranga, baldas)

```js
{ id, rusis, aukstas, sluoksnis:'konstrukcija'|'vidus'|'iranga'|'aplinka'|'inzinerija',
  pos:[x,y,z], dydis:[dx,dy,dz], kampas:0,         // stačiakampis gretasienis – numatyta forma
  profilis?: 'HEB300'|'IPE400'|'SHS200x10'|…, kelias?:[[x,y,z]…],   // strypai ir rampos
  kontura?:[[x,y]…], storis?,                      // plokštės
  modelis?: 'automobilis'|'liftas'|'sauna-suolas'|…,                // vaizdo registro raktas
  medz:'gelzbetonis-C30', meta:{…},
  kartoti?: [[dx,dy,dz,kampas?]…] }                // tas pats elementas daug kartų → InstancedMesh
```

`rusis`: `kolona sija siena pertvara perdanga pamatas polis santvara rysys rampa laiptai liftas durys vartai langas vieta (stovėjimo) kranas baseinas suolas krosnis iranga baldas zmogus automobilis medis zenklas sviestuvas vamzdis ortakis kabelis skydas`.

## Vaizdas – `src/vaizdas/`

```js
registruokModeli('sauna-suolas', (el, M) => THREE.Object3D | THREE.BufferGeometry)  // M – medžiagos
registruokFasada('stiklo-siena', { pav, sukurk(krastas, fas, M), kaina:'kodas', U, param })
registruokMedziaga('stiklas-pilkas', { …MeshPhysical parametrai, spalva, siurkstumas })
```

Ko nėra registre, piešiama kaip gretasienis – todėl logika veikia ir be modelio. Vaizdo režimai: `is-lauko`, `is-virsaus`, `pjuvis`, `aukstas(nr)`, `vidus(taškas)`, `konstrukcija`.

## Išvestiniai duomenys – `isvesk(modelis) → D`

Skaičiuoja `src/branduolys/isvesk.js`, dalis pildo savininkai; sąsaja **pati nieko neskaičiuoja**.

```js
D = { plotai:{ bendras, naudingas, nuomojamas, uzstatymas, turis, pagalPaskirti:{} },
      kiekiai:[{ kodas, pav, kiekis, vnt, saltinis, is:[elementų id] }],      // STATYB
      kaina:{ suma, eilutes:[…], uzM2, lygis },                               // STATYB
      trukme:{ men, etapai:[…] },                                             // STATYB, be animacijos
      konstrukcija:{ apkrovos, elementai:[…], ispejimai },                    // tipai + STATYB
      inzinerija:{ elektra, vanduo, vedinimas, sildymas, liftai, gaisras },   // STATYB
      radiniai:[…] }
```

## Integravimas

- Tipas laikomas prijungtu, kai yra `src/tipai/<id>/index.js` ir eilutė `src/tipai/registras.js` (eilutę deda BRANDUOLYS suliedamas).
- Iki 12:15 UTC BRANDUOLIO kodo dar nėra: rašyk logiką ir testus pagal šią sutartį, vaizdui turėk mažą bandymų puslapį savo aplanke. Vėliau jį pašalink.
- Bendri dalykai (liftai, rampos, santvaros, žmonės, automobiliai, medžiai) daromi vieną kartą: žiūrėk, kieno `bendra/` failas, ir prašyk, o ne kurk antrą.

## Pakeitimai

- v1 – 2026-12-28 11:20 UTC, koordinatorius.
- v1.1 – 2026-12-28 11:20 UTC, BRANDUOLYS: patikslinimai žemiau (nieko nepervadinta, tik apibrėžta).

# v1.1 patikslinimai (BRANDUOLYS) – PRIVALOMA PERSKAITYTI

## Koordinatės ir formos
- `kampas`, `pasukta`, `nuolydis` – **laipsniais**. Plane kampas auga nuo +x link +y (plano y rodoma žemyn, kaip žiūrint iš viršaus).
- `pos` – **plano centras ir APAČIA**: `[x centras, y centras, z apačios]`, absoliutūs metrai (z ne nuo aukšto, o nuo ±0,00). `dydis` = `[ilgis x, gylis y, aukštis z]` prieš pasukimą.
- `kontura` (plokštė) – absoliutūs plano taškai; nuo `pos[2]` **aukštyn** `storis`. Angos – `skyles:[[…]]` (leidžiama ir elementui). `pos[0..1]` tik pasukimo centras.
- `kelias` (strypas, vamzdis, rampa) – absoliutūs taškai, `pos` nereikalingas. Su `profilis` – ašis eina per skerspjūvio centrą. Be profilio – `dydis:[plotis, storis]`: juosta, kurios VIRŠUS eina keliu (rampa).
- `kartoti:[[dx,dy,dz,kampas?]]` – poslinkiai nuo paties elemento; **pats elementas (0,0,0) irgi piešiamas tik tada, kai `kartoti` yra `[0,0,0]`** (t. y. `kartoti` – visas sąrašas). Elementų kiekis = `kartoti.length`.
- `aukstas` zonoje ir elemente – aukšto `id` (branduolys supranta ir `nr`).
- Aukšto `kontura` – jau pasukta, tikroji (`pasukta` tik informacija). `z` – grindų viršus, `h` – nuo grindų iki kito aukšto grindų. `skyles` – atriumai, šachtos.
- Profiliai: `HEA/HEB/IPE/UPE…`, `SHS200x10`, `RHS300x200x10`, `CHS168x8`, `D20` (strypas), `L100x10`, betonui `400x400`, `R500` (apvali, skersmuo mm). Vertikaliai kolonai patogiau `kelias` iš 2 taškų arba `dydis`; apvaliai kolonai – `profilis:'R500'`.
- `prie:'zeme'|'<elemento id>'` elemente – neprivaloma nuoroda, į ką remiasi (kabančių dalių patikrai). Be jos patikra ieško lietimosi (tarpas ≤ 5 cm). `kabo:true` – sąmoningai kabo (šviestuvas, kranas) ir turi būti po kuo nors.

## Failai, kuriuos branduolys pasiima pats (tik įdėk failą, nieko nereikia prašyti)
| Failas | Kas | Kada |
|---|---|---|
| `src/tipai/<id>/index.js` | tipas (logika, be DOM ir three) | visada |
| `src/tipai/<id>/vaizdas.js` | `export default (B) => {…}` – to tipo 3D modeliai | naršyklėje |
| `src/<sritis>/index.js` | `export default (B) => {…}` – logika: `B.registruokIsvesti(…)` | visada |
| `src/<sritis>/vaizdas.js` | `export default (B) => {…}` – modeliai, medžiagos, fasadai, aplinka | naršyklėje |
| `src/<sritis>/sasaja.js` | `export default (B) => {…}` – `B.registruokSkydeli(…)` | naršyklėje |

`<sritis>` ∈ `vidus fasadai medziagos aplinka statybininkas kainos normos dokumentai`. Three imti iš `B.THREE` arba `import * as THREE from 'three'` (ta pati kopija).

```js
B.registruokModeli('sauna-suolas', (el, M) => Object3D | BufferGeometry)
  // vietinės koordinatės: centras plane (0,0), apačia y=0; x – ilgis, y – aukštyn, z – plano y. Dydis – el.dydis.
  // Kviečiama VIENĄ kartą kiekvienam (modelis, dydis, medz, JSON(meta.vaizdui)) – rezultatas kartojamas InstancedMesh.
B.registruokFasada('stiklo-siena', { pav, sukurk(krastas, fas, M) → Object3D | dalys[], kaina, U, param })
  // krastas = { ilgis, h, i, aukstas:{nr,h,paskirtis}, pirmas, paskutinis }; vietinės: x 0…ilgis iš kairės į dešinę žiūrint iš lauko, y 0…h, z – į lauką
  // dalis = { dydis:[x,y,z], pos:[x centras, y apačia, z centras], medz, geom?, kampas? }. Kviečiama kiekvienam aukšto kraštui; vienodi (ilgis, h, paskirtis) kartojami.
B.registruokMedziaga('stiklas-pilkas', { spalva:'#…', siurkstumas, metalas, skaidrumas(0…1 pralaidumas), …MeshPhysical, sviecia? })
B.registruokAplinka('miestas', { pav, sukurk(sklypas, {kontura, dydis, laikas}, M) → Object3D })
B.registruokIsvesti('kiekiai'|'kaina'|'trukme'|'konstrukcija'|'inzinerija'|…, (modelis, D) => reikšmė)   // eile: kiekiai → konstrukcija → inzinerija → kaina → trukme → kita
B.registruokPatikra((modelis, D) => radiniai[])          // normos visiems tipams
B.registruokSkydeli({ id, pav, versija:'visi'|'statybininkams', eile, piesk(el, k) → atnaujink?(k) })
  // k = { modelis, D, projektas, pastatas, keisk(param), rodyk({vaizdas, aukstas, elementai:[id]}), formatas }
```
M – medžiagų funkcija: `M('stiklas-pilkas')` → bendra `THREE.Material` (nekurk naujų medžiagų per elementą – tai naujas piešimo kvietimas). Vakare branduolys pats uždega medžiagas su `sviecia`.

## Tikrinimas ir kadrai (nuo 12:15)
```bash
cd pramone && npm install && npm run build          # dist/pramone.html
node scripts/patikra.mjs bokstas 200                 # logika: visi šablonai + 200 atsitiktinių
node scripts/kadrai.mjs bokstas sablonas-id is-lauko # kadrai → kadrai/laikini/*.png
```
- v1.2 – 2026-12-28 11:28 UTC, BRANDUOLYS: karkasas veikia (`npm install && npm run build && npm test`). Papildymai:
  - Elementas `plokstuma:[[x,y,z]…]` + `storis` – bet kaip pakreiptas plokščias daugiakampis (stogo šlaitas, lenktas skydas); storis – žemyn nuo plokštumos.
  - `stogas.rusis`: `plokscias|zalias|eksploatuojamas|terasa` piešia branduolys (danga + `param.parapetas` m, `param.parapetoMedz`); kitos rūšys (`slaitinis`, `arkinis`, `savas`, `nera`) – tipas pateikia elementais.
  - Fasadas seka aukšto kontūrą; `param.nuozulnus:true` – pakrypsta link viršutinio aukšto krašto (siaurėjantys, sukti). Numatytieji: `stiklo-siena`, `siena-langai`, `plokste`.
  - `modelis.rodikliai:[[pavadinimas, tekstas]…]` – tipo eilutės Santraukoje (vietų skaičius, butų skaičius…).
  - `zona.atvira:true` – durų nereikia; `zona.lauke:true` – balkonas, terasa (gali būti už kontūro).
  - Numatytieji modeliai `zmogus`, `medis`, `automobilis` jau yra (dydis – `el.dydis`); jei registruosi tuo pačiu raktu – pakeis visur.
  - Planas SVG dokumentams: `import { planas } from '../vaizdas/planas.js'` → `planas(modelis, aukstoId, {matmenys, asys, etiketes, plocioPx})`, veikia ir be naršyklės.
  - Greitis: 1 elementas su `kartoti` (100 kolonų) ≫ 100 atskirų elementų. `sukurk` tikslas ≤ 100 ms.
- v1.3 – 2026-12-28 11:42 UTC, BRANDUOLYS:
  - `kabo:true` įgyvendinta: elementas laikomas geru, jei virš jo iki 12 m yra kas laiko.
  - Skydelių `k` turi ir `visi:[{id,pav,modelis,D}]` (visi sklypo pastatai) ir `keiskVartotojo(fn)`.
  - Rankiniai pakeitimai – `src/branduolys/redagavimas.js`; tipui nieko daryti nereikia, tik laikyti **pastovius id** (tas pats elementas – tas pats id).
  - Tipas gali turėti `aplinka:'miestas'|'parkas'|'pramone'`; kitaip parenka branduolys.
  - Paskirčių raktai – be lietuviškų raidžių ir tarpų (`technine`, `garine`); žmogui rodo `paskirtiesPav` (`src/sasaja/rusys.js`).
  - `node scripts/greitis.mjs <tipas>` – kiek trunka sukurk, D ir patikra. `node --test tests/tipas-<id>.test.js` – tavo tipo testas.
