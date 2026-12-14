# Rozetės = sąmata, apšvieta po generavimo, UI tekstai (agentas E2)

Data: 2026-12-14. Tęsiamas prarasto agento E darbas (jo pakeitimai `engineering.js` ir testai jau buvo įrašyti; čia – patikra, likę pataisymai ir testai `check.sh`).

## 1. SCN-09: sąmatoje viena rozetė daugiau nei plane

- **Priežastis.** Rozečių blokas po 3–4 lizdus plane yra vienas simbolis, o sąmatoje buvo skaičiuojamas kaip kelios rozetės. Todėl buvo pastovus +1 (šablone yra vienas ×4 blokas). Agentas E tai pataisė `Eng.quantities`: vienas plano simbolis = vienas sąmatos vienetas, kaina – daugikliu.
- **Likęs neatitikimas.** Bloko eilutė vadinosi „Rozečių blokai po N lizdus“, todėl skaičiuojant visas eilutes, kurios prasideda „Rozet…“, blokai nepatekdavo (SCN-09 testas ieško /rozet/i). Pervadinta į „Rozetės: blokai po N lizdus“.
- **Testas** `tests/elektra-samata.js`: **29/29** šablonų. Kiekvienai elektros pozicijai simbolių skaičius plane = kiekiui sąmatoje (`Eng.quantities`). Papildomai tikrinama ir pilna sąmata (`N.estimate`): rozečių simbolių plane = visų rozečių eilučių suma. Tas pats tikrinama po rankinių pakeitimų (+2 rozetės, −1 jungiklis). Pavyzdžiai: seimos-100 – 25 rozetės plane ir 25 sąmatoje, dvibutis – 58 ir 58.

## 2. Apšvieta po `Eng.generate`

- `genElec` jau pats taiso apšvietą: po išdėstymo kiekvienai per tamsiai patalpai kviečiamas tas pats `luxRoomFix`, kaip „Pataisyti“ (`Eng.fixLux`). Pirmiausia padidinamas srautas iki 4000 lm, tada pridedama šviestuvų su jungikliu ir grandine.
- **Testas** `tests/apsvieta.js`: **29/29** šablonų. Visur 0 patalpų žemiau normos ir 0 „per tamsu“ įspėjimų. „Pataisyti“ po generavimo nieko nebekeičia. Visi šviestuvai turi jungiklį ir grandinę, nė vienas neviršija 4000 lm. Mažiausiai – 100 % normos.
- Svetainės po generavimo (norma 150 lx) yra **150–193 lx**, pvz.: seimos-100 – 156, su-garazu-180 – 150, drugelis-110 – 150, miesto-3 – 193, dvibutis – 184. Ankstesni 40–70 lx nebesikartoja. Normų patikra (`N.Norms.check`) prieš ir po generavimo: 0 apšvietos radinių visuose 29 šablonuose.

## 3. UI tekstai

- **Daugiskaita.** Bendras pagalbininkas `N.plural(n, vns, dgs, dgs. kilm.)` perkeltas į `i18n.js`. Jis įkeliamas pirmas, todėl pasiekiamas visur. Pridėti `N.nplural` („21 taisyklė“) ir `N.tp` (vertimas su daugiskaita: kiekviena forma – atskiras žodyno raktas). `N.ltPlural` – tas pats pagalbininkas. Pataisyti tekstai su skaičiumi:
  - IFC pranešimas (sienos, langai, durys, patalpos, šlaitai);
  - DXF „N elementų“;
  - „Statybos baigtos per N dienų / darbo dienų“;
  - gidas „Liko N žingsnis / žingsniai / žingsnių iš M“;
  - baldo „N rozetė / rozetės / rozečių šalia“.
- **Kiti audito punktai** jau sutvarkyti ankstesnių agentų. Patikrinta kode ir teste:
  - nėra „TODO-patikrinti“ (rodoma „prielaida – tikslinama“);
  - nėra „(KAT)“;
  - sklypo gylis rodomas su kableliu („33,5“);
  - filtro eilutės „Stogas“ ir „Garažas“ atskiros: išmatuota 1100, 1280, 1440 ir 1920 px pločiuose;
  - patalpų pavadinimai keliami į dvi eilutes, o ne nukerpami;
  - projekto pavadinimo laukas platėja pagal tekstą;
  - tranšėjų užrašai neišlenda už sklypo ribos.
- **Testas** `tests/ui-tekstai.js`: **24 vaizdai**, ~121 tūkst. simbolių matomo teksto, `title`, `aria-label` ir `placeholder`. Rasta 0 TODO, 0 „(KAT)“, 0 skaičių su tašku prie vieneto ir 0 neteisingų daugiskaitų. Naujai įtrauktas inžinerijos įrankis: sugeneruoti planai, visi blokai išskleisti (apšvietos, vėdinimo, šildymo lentelės).
