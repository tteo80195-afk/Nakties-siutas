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
