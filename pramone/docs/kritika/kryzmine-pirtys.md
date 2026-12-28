# Kryžminė patikra: pirtys (ATEITIS), nuo 16:07 UTC, `kurimas` 7cadae76

Žiūrėta visi 8 šablonai: iš lauko dieną ir vakare, pjūvis, visų aukštų planai (1000 px), po 10–14 patalpų vakare, telefonas 390 px (iš lauko, vidus, planas), PDF. PDF parsisiųsti visi 8: visi lapai apžvelgti sumažinti trijų (`termos`, `ezero-pirtis`, `viesbucio-spa`), iš kitų penkių – pirmas fasadas ir tekstas. Konsolės klaidų nepastebėta, tekstuose `NaN` ar `undefined` nėra, visi planai atsidaro, telefone niekas neišlenda.

## Klaidos

| # | Svarba | Kur | Kas negerai | Priežastis ir siūlymas | Kam |
|---|---|---|---|---|---|
| 1 | **didelė** | `hamamas`, `rotonda`: PDF fasadai ir pastato aukštis | Hamamo fasade **nėra kupolo**, nurodytas aukštis 6,42 m, o modelyje kupolo viršus 10,73 m. Rotondos fasade nėra kūginio stogo dangos, matyti tik gegnės; aukštis 6,57 m vietoj 8,13 m. Tas pats skaičius Santraukoje | `src/dokumentai/kunai.js:14` elementą su `kontura` braižo plokščia plokšte (storis 0,3), nors `formos.js` turi `p-kupolas` ir `p-stogas-kugis`: sąlygą keisti į `e.kontura?.length > 2 && !forma(e)`. Išbandyta laikinoje kopijoje: brėžinio kūnų viršus 10,73 ir 8,13 m, `ezero-pirtis` ir `miesto-pirtis` nepakito; paties lapo su pataisa nežiūrėjau. Aukščiui – `src/statybininkas/apimtys.js:82`, stogams su `modelis` ir `dydis` imti `pos[2] + dydis[2]`. Iš 48 šablonų paliečia tik šiuos 2 | STATYB |
| 2 | vidutinė | `ezero-pirtis`, `plaukimo-baseinas`, `siaures-nameliai`, `miesto-pirtis`: PDF fasadai | Gegnės nubrėžtos **ant** stogo dangos, lyg stogo nebūtų. Klientas supras kaip neužbaigtą brėžinį | Fasade nebraižyti `meta.dalis: 'gegnės'`, kai virš jų yra stogas (pjūvyje palikti) | STATYB |
| 3 | vidutinė | 7 iš 8 šablonų: Santrauka | „Patalpų plotas“ lygus „Bendram plotui“ (hamamas 618 = 618 m²), o PDF patalpų iš viso 595,21 m². Prie ežero: ekrane 230, PDF 213,93. Du skirtingi skaičiai tam pačiam dalykui | Ekrane rodyti tą pačią sumą kaip PDF eksplikacijoje (be sienų) | STATYB / BRANDUOLYS |
| 4 | maža | `siaures-nameliai`: plano kelias | Žymos 1 → 2 → 3 → **5** → 6, ketvirtos nėra: nėra baseinų salės, o šaltas baseinas ir kubilas stotele nelaikomi | `src/tipai/pirtis/kelias.js` (`st(4…6)`): numeruoti iš eilės tik esamas stoteles | PIRTYS |
| 5 | maža | Dušai vakare, matyti visuose peržiūrėtuose šablonuose | Matinės pertvaros šviečia kaip lempos, ryškiau už šviestuvus | `src/vidus/vaizdas.js:27` `v-stiklas-matinis`: pridėti `langai: false` ir sumažinti `sviecia` | PIRTYS |

![1](kryzmine-pirtys-1-kupolas.jpg)
![2](kryzmine-pirtys-2-stogai.jpg)
![5](kryzmine-pirtys-3-dusai.jpg)

## Atmesta
- `termos`, `plaukimo-baseinas` iš lauko siaurame lange: apačioje matyti kaimyno žalias stogas. Pirties jis neuždengia, tad ne klaida. (Pirmoje šio failo versijoje klaidingai įrašyta kaip 6 radinys.)

## Gerai
Baseinų salės, saunos ir hamamas vakare, kelias įėjimas → persirengimas → dušai → salė, planai su matmenimis, liftai ir laiptinės ten, kur yra antras aukštas ar rūsys.

## Nepatikrinta
Parametrų keitimas, tikras telefonas, sąmatos įkainiai, `hamamas`, `rotonda`, `miesto-pirtis`, `siaures-nameliai` ir `plaukimo-baseinas` kiti PDF lapai.
