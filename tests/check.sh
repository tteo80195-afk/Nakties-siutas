#!/bin/bash
# V2-E0: visa patikra (npm test). R – repozitorijos šaknis (galima nurodyti kitą kopiją), OUT – laikinų rezultatų aplankas.
R="${R:-$(cd "$(dirname "$0")/.." && pwd)}"
OUT="${OUT:-${TMPDIR:-/tmp}/namas-test-out}"
mkdir -p "$OUT"
# poaplankiai, kuriuos naudoja eilutės su OUT=$OUT/...
for d in $(grep -o 'OUT=\$OUT/[A-Za-z0-9_/]*' "$0" | sed 's/OUT=\$OUT\///' | sort -u); do mkdir -p "$OUT/$d"; done
# Sintaksė + programos paleidimas be klaidų
cd $R/app/js || exit 1
bad=0
for f in *.js core/*.js; do node --check "$f" 2>/dev/null || { echo "SINTAKSĖ: $f"; node --check "$f" 2>&1 | head -3; bad=1; }; done
cat $R/parts3d/*.js | cmp -s - view3d.js || echo "ĮSPĖJIMAS: view3d.js ≠ parts3d"
timeout 60 node "$R/tests/_load.js" | tr '\n' ' '; echo
echo "--- regresija (29 šablonai)"; timeout 180 node $R/tests/_regress.js 2>&1 | tail -2
echo "--- normos, plotai, „Pataisyti“ (agentas B)"; timeout 300 node $R/tests/normtest.js 2>&1 | tail -6; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- 3D peržiūra HTML (agentas B)"; OUT=$OUT/v3d timeout 200 node $R/tests/perziura-3d.js kompaktiskas-110 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- energija: programa vs rankinis (agentas B)"; OUT=$OUT/en/t timeout 120 node $R/tests/energija-patikra.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- regresija T3/T6/T4: STR A++ klasės, šablonai A++, laiptai (agentas B)"; timeout 150 node $R/tests/regresija-t3.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- STR aprėpties auditas (agentas B)"; timeout 200 node $R/tests/str-auditas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- radiniai B T25/T28/T30/T31 (agentas B)"; timeout 300 node $R/tests/radiniai-b.js 2>&1 | tail -1
echo "--- plotai vienodi visur (agentas B)"; timeout 500 node $R/tests/plotai-vienodi.js 2>&1 | tail -1
echo "--- statybininkas: kainoraštis + variantai (agentas B)"; OUT=$OUT/rg timeout 280 node $R/tests/rangovas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- saulės valandos sklype"; timeout 200 node $R/tests/saules-valandos.js 2>&1 | grep "SAULĖS VALANDOS"; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- sklypo reglamentas CED-03 (agentas B)"; OUT=$OUT/rg3/o timeout 200 node $R/tests/reglamentas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- generatorius pagal norus: 20 programų × 3 (agentas B)"; timeout 400 node $R/tests/generatorius.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- vaikščiojimo matomumas"; timeout 400 node $R/tests/vaiksciojimo-matomumas.js 2>&1 | grep "MATOMUMAS"; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- radiniai T1/T2"; timeout 400 node $R/tests/radiniai-garazas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- laiptai T4/T12/T17 (agentas D)"; timeout 500 node $R/tests/laiptai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Tab, juosta, ženkliukas T10/T15/T18/T19 (agentas A)"; timeout 500 node $R/tests/tab-fokusas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- šablonas su garažu T9 (agentas C2)"; timeout 500 node $R/tests/sablonas-garazas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- radiniai C T13/T14/T16/T20 (agentas C2)"; timeout 300 node $R/tests/radiniai-c.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- PP paketas T7: 5 šablonai (agentas A)"; timeout 400 node $R/tests/pp-paketas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- virtuvė (agentas C2)"; timeout 500 node $R/tests/virtuve.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- virtuvė → inžinerija (agentas E)"; timeout 300 node $R/tests/virtuve-inzinerija.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- statybų simuliacija (agentas F)"; timeout 400 node $R/tests/simuliacija.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Modulis A: taisyklės JSON (18), linijos sprendiklis, spinta, D.points, kaina ≤ 16 ms, paletė 30/30, IKEA METOD/PAX šeimos (agentas MA)"; OUT=$OUT/ma timeout 900 node $R/tests/modulis-a.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T78 gamintojų virtuvių inžineriniai taškai: vandentiekis ir nuotekos kaip km virtuvei (agentas MA)"; timeout 600 node $R/tests/t78-virtuves-taskai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- virtuvės išklotinė: viršutinių matmenys, modulių fasadai (agentas A)"; timeout 200 node $R/tests/virtuve-isklotine.js 2>&1 | tail -1
echo "--- žodynas ir gidas (agentas C2)"; timeout 500 node $R/tests/zodynas-gidas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- misija (vedlys)"; timeout 500 node $R/tests/misija.js 2>&1 | grep -E "Rezultatas|KLAID|klaid" | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- EN įkėlimas (agentas F)"; timeout 400 node $R/tests/i18n-en-ikelimas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- SCN-08 mažas namas, SCN-10 50 atšaukimų (agentas D)"; timeout 600 node $R/tests/scenarijai-08-10.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T26: pamatai tik po laikančiomis sienomis (agentas A)"; timeout 300 node $R/tests/pamatai-laikancios.js 2>&1 | tail -1
echo "--- T27: fotorealistinio vaizdo eiga n/48 ir kadras kaip 3D lange (agentas C1)"; timeout 900 node $R/tests/t27-foto-eiga.js 2>&1 | grep "^T27" | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- REN-01/02: spalvos ΔE2000, tonų režimai be perrenderinimo (agentas C1b)"; timeout 600 node $R/tests/ren-spalvos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- REN-03: 6 HDRI (RGBE PNG), saulė pagal šiaurę ir laiką (agentas C1b)"; timeout 600 node $R/tests/ren-hdri.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- REN-04: tikras tekstūrų mastelis 60×120; E7 plytelė 60×60 ± 1 cm, lenta 180 ± 3 mm, eglutė 110×660, siūlė iš įrašo (agentai C1b, MM)"; timeout 400 node $R/tests/ren-mastelis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T24: stogo nuolydis keičiant tipą, dangos minimumas (agentas D)"; timeout 900 node $R/tests/stogo-nuolydis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T29: baldų kainos = kainų lentelė (agentas D)"; timeout 300 node $R/tests/baldu-kainos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- šablonų laiptai: aikštelės, durys, angos (agentas D2)"; timeout 400 node $R/tests/sablonu-laiptai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- šablonų baldai 29/29 (agentas D2)"; SHOT=$OUT/agD2/sb.png timeout 400 node $R/tests/sablonu-baldai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- interjero stiliaus paketai STY-01…06 (agentas D2)"; SHOT=$OUT/agD2/sty.png timeout 500 node $R/tests/stiliaus-paketai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- katalogo variantai: dydžiai, KAT rev 9, paieška, 3D (agentas D)"; OUT=$OUT/scn timeout 400 node $R/tests/katalogas-variantai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T37 katalogas: tikros prekės, variantai, parametriniai; šaltinis ir data kortelėje (agentas S4)"; OUT=$OUT/t37 timeout 300 node $R/tests/t37-katalogas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- interjero katalogo papildymas: tikros prekės iš lapų „Produktų šeimos“ ir „Apdaila“ (agentas S5)"; timeout 600 node $R/tests/katalogas-papildymas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- interjero katalogo paieška ir filtrai: tekstas, kaina, matmenys, spalva, rūšis, parduotuvė, rikiavimas, ≤ 50 ms (agentas S5)"; timeout 400 node $R/tests/katalogas-paieska.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E8 aplinka: objektai, kiekiai, kainos iš lapo „Aplinka“, PP planas (agentas S4)"; OUT=$OUT/e8 timeout 300 node $R/tests/e8-aplinka.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Modulis B sodas: augimas, slankiklis, šešėliai, vanduo, Q, veja (agentas S4)"; OUT=$OUT/msb timeout 400 node $R/tests/b-sodas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- GRK-27 augalų augimas (node): lapo importas, kreivės, kainos (agentas S4)"; timeout 60 node $R/tests/augalai.node.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- GRK-27 augalai naršyklėje: slankiklis, 3D / planas / PP, saulė, įspėjimai, sąmata (agentas S4)"; OUT=$OUT/aug timeout 400 node $R/tests/b-augalai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Modulis B: sodo objektų braižymas plane, vienas atšaukimas, sezonai v1 medžiams (agentas S4)"; OUT=$OUT/sbr timeout 400 node $R/tests/b-sodo-braizymas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- GRK-26/27 augalų filtrai ir aplinkos pirkinių sąrašas (CSV / Excel / PDF) (agentas S4)"; OUT=$OUT/pirk timeout 400 node $R/tests/b-pirkiniai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Modulis B: aplinkos objektų redagavimas (pažymėti, tempti, rūšis, danga, augalas, trinti, atšaukimas) (agentas S4)"; OUT=$OUT/sred timeout 400 node $R/tests/b-sodo-redagavimas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- PDF peržiūra programoje + kliento QR (agentas A)"; timeout 600 node $R/tests/pdf-perziura.js 2>&1 | tail -1
echo "--- laiptų pjūvis, fasadų angų grandinės, mazgas M-6 (agentas A)"; timeout 600 node $R/tests/pjuviai-fasadai-mazgai.js 2>&1 | tail -1
echo "--- pirmo šablono greitis (agentas F)"; timeout 500 node $R/tests/greitis-sablonas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- 2D braižymas (agentas F)"; timeout 400 node $R/tests/braizymas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- radiniai T25/T28/T30/T31 (agentas B)"; timeout 400 node $R/tests/radiniai-b.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- plotai vienodi visur (agentas B)"; timeout 600 node $R/tests/plotai-vienodi.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- SCN-05 statybos leidimo paketas ZIP (agentas A)"; timeout 900 node $R/tests/leidimo-zip.js 2>&1 | tail -1
echo "--- elektra = sąmata, 29 šablonai (agentas E2)"; timeout 300 node $R/tests/elektra-samata.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- apšvieta po Eng.generate, 29 šablonai (agentas E2)"; timeout 300 node $R/tests/apsvieta.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- UI tekstai: TODO, (KAT), kablelis, daugiskaita (agentas E2)"; OUT=$OUT/uit timeout 400 node $R/tests/ui-tekstai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- GRK-16 pastabos ir klausimai RFI (agentas E2)"; OUT=$OUT/rfi timeout 300 node $R/tests/rfi.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- „Pataisyti visus“, trūkstamos durys, langas pagal šviesą (agentas B2)"; timeout 300 node $R/tests/pataisyti-visus.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- GRK-13 kiekių pagrindimas (agentas B2)"; OUT=$OUT/b2 timeout 300 node $R/tests/kiekiu-pagrindimas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- GRK-14 konstrukcijų patikra (agentas B2)"; OUT=$OUT/b2 timeout 400 node $R/tests/konstrukcijos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- GRK-06 kainos neapibrėžtumas (agentas B2)"; OUT=$OUT/b2 timeout 400 node $R/tests/kainu-neapibreztumas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T33 viena kaina (bazinė + priedai), € dokumentuose, T41 trukmės apvalinimas (agentas S2)"; timeout 900 node $R/tests/t33-viena-kaina.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E1 viena daikto kaina: kortelė = virtuvė = sąmata, PriceBook, vienas N.itemMult (agentas S2)"; timeout 600 node $R/tests/viena-kaina.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E1 invariantas: trūkstama kaina neišmeta elemento (29 šablonai + netikras kodas) (agentas S2)"; timeout 600 node $R/tests/kaina-nedingsta.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- S5 vienas šaltinis: angų kaina ir Uw, pakuotės, stogo mediena, ŠPP grindinis (agentas S5)"; timeout 400 node $R/tests/s5-vienas-saltinis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- S5 laikančios vidinės sienos pagal tipą, poliai: sąmata = pamatų planas = 3D (agentas S5)"; timeout 400 node $R/tests/s5-poliai-laikancios.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS sąmata: T47 sąramos, T48 perdanga be laiptų angos, T50 tvoros, T52 naudingasis 0 m², T54 ŠPP vamzdis, T71 tinkavimas (agentas S6)"; timeout 300 node $R/tests/tikslumas-samata.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS stogai: T61 įstrižas kontūras, T62 nuolydis kiekvienam šlaitui, T63 nuolydžio ribos, T64 mansardos ir drugelio gegnės, T72 analitinis plotas"; timeout 300 node $R/tests/tikslumas-stogai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: 6 rankiniai etalonai (nepriklausomas skaičiavimas, riba 1 %)"; REP=$OUT/etal timeout 600 node $R/tests/etalonai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: vienetai, PVM, apvalinimas TK-401…407"; timeout 400 node $R/tests/tikslumas-vienetai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: dubliai ir B8 (PAM-04 tik rūsiui, GRF-NIE, aplinka)"; timeout 400 node $R/tests/tikslumas-dubliai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: kiekių geometrija TK-101…111, TK-251…255"; timeout 600 node $R/tests/tikslumas-geometrija.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: konstrukcijos ir normos T44/T46/T67/T68/T69/T70/T75"; timeout 400 node $R/tests/tikslumas-konstrukcijos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: konstrukcijos ir normos T44/T46/T67/T68/T69/T70/T75, TK-601/602"; timeout 400 node $R/tests/tikslumas-konstrukcijos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: konstrukcijų etalonai TK-601…611 (7 namai, rankiniai skaičiavimai – tests/etalonai/_konstrukcijos-ranka.js)"; REP=$OUT/ke timeout 400 node $R/tests/tikslumas-konstrukcijos-etalonai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: energija TK-104/108/112/256/257 (STR 2.01.02 7 priedas)"; timeout 300 node $R/tests/tikslumas-energija.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: žiniaraštis, virtuvė, reljefas TK-106/107/258/260…263"; timeout 400 node $R/tests/tikslumas-zinarastis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: brėžiniai T57 perdangos tipas, T58 ŠPP šiltinimas, T59 dalinis rūsys, T60 poliai pjūvyje, T73 reljefas pjūvyje"; timeout 300 node $R/tests/tikslumas-breziniai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: baseino tipas TK-264"; timeout 300 node $R/tests/tikslumas-baseinas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: invariantai (viena kaina, vienas plotas, kiekiai = sąmata, be kainos, 3 būsenos, balansas, determinizmas; TK-302/303 žinomi)"; REP=$OUT/inv timeout 900 node $R/tests/tikslumas-invariantai.js --tk-known 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: klaidų registras T76 (tušti catch, N.errors) ir plotai T65 (laiptų anga, kraštinės atkarpos)"; timeout 300 node $R/tests/tikslumas-klaidos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- TIKSLUMAS: invariantai 2 (50 generatoriaus sėklų, I8 lokalumas, I9 geometrija; TK-103/303 žinomi, TK-310/311 radiniai)"; REP=$OUT/inv2 timeout 900 node $R/tests/tikslumas-invariantai-2.js --tk-known 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E4 kiekių ištrauka: Σ įkainotų takeoff eilučių = sąmata, 29 šablonai (agentas S5)"; timeout 600 node $R/tests/v2-takeoff.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E4 vienas kiekis visur: žiniaraštis, užsakymai ir rangovų paketai iš N.Core.takeoff, 29 šablonai (agentas S5)"; timeout 900 node $R/tests/v2-bom.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T34 perdangos tarpatramis: įspėjimas, pasiūlymai (siena, sija, kolona), šablonai, generatorius (agentas S1)"; OUT=$OUT/s1/t34 timeout 900 node $R/tests/t34-tarpatramis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E5 perdangos: D.slabs ir sąmata, sijos ir kolonos 3D ir žiniaraštyje, generatorius be str-offset (agentas S1)"; timeout 900 node $R/tests/v2-perdangos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T32 statybinis plotas vienas visur, kiekių pagrindai, patalpų plotai (agentas S3)"; timeout 900 node $R/tests/t32-plotai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E2 vienas plotas: core/areas.js vieneto testas, 29 šablonai (agentas S3)"; timeout 300 node $R/tests/e2-plotai-vienetas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- T38 baldų eilutė ir normų suvestinė, T40 pertvara už namo, T39 generatorius be tuščio projekto (agentas S3)"; mkdir -p $OUT/s3; OUT=$OUT/s3 timeout 600 node $R/tests/t38-40.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E3 schema 2: migracija 29/29, stabilūs sienų raktai, wallProps, kiekiai A/B, senas v1 projektas (agentas E3)"; OUT=$OUT/e3 timeout 600 node $R/tests/v2-schema.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- N1 normų būsenos: atitinka / neatitinka / nepatikrinta, evakuacinis langas, tuščios aibės, 29 šablonai, suvestinė = eilutės (agentas N1)"; timeout 600 node $R/tests/normu-busenos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2 išvesties objektas D: N.Core.derive, 29 šablonai, UI skaito D (agentas S3)"; timeout 900 node $R/tests/v2-derive.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2 branduolys be naršyklės: npm run test:core (agentas S3)"; timeout 60 node $R/tests/core.node.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E7 medžiagos be naršyklės: schema, 35+ pavyzdžiai, N.MAT aprėptis, €/m² = PriceBook, licencijos, R-MAT-COMPLEX-INSUL, paletės (agentas MM)"; timeout 120 node $R/tests/materials.node.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E7 medžiagos programoje: N.MAT aprėptis, kainos, 3D rinkinys iš įrašo, 15 stilių per paletes, medžiagų parinkiklis (agentas MM)"; timeout 400 node $R/tests/materials.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- V2-E9 keli stogai: kiekvienas tūris po stogu, garažai 7/7, atvirų dalių sąmata = RoofGeo.exposed, T2 garažo stogas (agentas E3)"; timeout 600 node $R/tests/v2-stogai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Modulis C: fasado zonos 29/29, brėžiniai = 3D, langai ≤ 50 ms, palangės/latakai/lietvamzdžiai, klinkeris, dangos ribos, paletės (agentas MC)"; timeout 1200 node $R/tests/modulis-c.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- architekto peržiūros B / C radiniai: C5 kaina be UI kelio, B10 etalonų known savininkai ir riba, C4 (agentas E3)"; timeout 900 node $R/tests/bc-perziura.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Modulis C 2: fasado taisyklės (Rules), lapas „Fasadų zonos“, U pagal zonas, išorės konfigūratorius (agentas MC)"; timeout 900 node $R/tests/modulis-c2.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- N1 UI zonos: Planas / Vidus / Išorė / Aplinka / Sąmata / Statyba / Dokumentai, N.UI.badge, dizaino žetonai (agentas N1)"; timeout 400 node $R/tests/ui-zonos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- kainų pokalbio prielaidos: APL-ZEM-01 ≈ 16,5, PER-03 ≈ 42, laikinas šildymas tik sezono mėn., brangimas = medžiagos × indeksas × pusė trukmės"; timeout 300 node $R/tests/kainu-prielaidos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- katalogo grafika: pavyzdys.csv, miniatiūros, 100 000 prekių ≤ 300 ms, LOD, talpykla, determinizmas"; timeout 300 node $R/tests/katgfx-katalogas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- KatGfx dažai ir parametriniai šablonai"; timeout 300 node $R/tests/katgfx-dazai-sablonai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- KatGfx šviestuvai ir paveikslai"; timeout 300 node $R/tests/katgfx-sviestuvai-paveikslai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- KatGfx plytelės ir grindys"; timeout 300 node $R/tests/katgfx-plyteles.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- KatGfx branduolys"; timeout 300 node $R/tests/katgfx-branduolys.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- KatGfx miniatiūros Web Worker'iuose (thumbAsync, atšaukimas, ilgos užduotys)"; timeout 300 node $R/tests/katgfx-worker.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- KatGfx 3D: baldai, 3D peržiūros puslapis katalogas-3d.html"; timeout 300 node $R/tests/katgfx-3d-baldai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
[ -f $R/tests/katgfx-3d-langai.js ] && { echo "--- KatGfx 3D: langai ir stogo langai"; timeout 300 node $R/tests/katgfx-3d-langai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }; }
[ -f $R/tests/katgfx-3d-laiptai.js ] && { echo "--- KatGfx 3D: laiptai"; timeout 300 node $R/tests/katgfx-3d-laiptai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }; }
[ -f $R/tests/katgfx-3d-tureklai.js ] && { echo "--- KatGfx 3D: turėklai"; timeout 300 node $R/tests/katgfx-3d-tureklai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }; }
[ -f $R/tests/katgfx-3d-grindys.js ] && { echo "--- KatGfx 3D: grindys ir parketas"; timeout 300 node $R/tests/katgfx-3d-grindys.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }; }
[ -f $R/tests/katgfx-3d-stogai.js ] && { echo "--- KatGfx 3D: stogų dangos"; timeout 300 node $R/tests/katgfx-3d-stogai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }; }
for f in $R/tests/katgfx-3d-*.js; do case "$(basename $f)" in katgfx-3d-baldai.js|katgfx-3d-langai.js|katgfx-3d-laiptai.js|katgfx-3d-tureklai.js|katgfx-3d-grindys.js|katgfx-3d-stogai.js) continue;; esac; [ -f "$f" ] || continue; echo "--- KatGfx 3D: $(basename $f)"; timeout 300 node "$f" 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }; done
echo "--- E1.3 pradžios ekranas: šablonas / tuščias lapas, versija Paprasta / Statybininkams (UI-START)"; timeout 300 node $R/tests/p-ui-pradzia.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E1 vienas puslapis: 3D + 2D langelis, stalčiai, Lauke / Viduje, kainos juostelė, mygtukų pavadinimai (P, UI-SHELL)"; timeout 500 node $R/tests/p-ui-puslapis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E1.4 pasirinkimas: vienu paspaudimu niekas nejuda, dukart – skydelis ir judinimas, padėtis ir matmenys skaičiais; kritikas 1, 2, 7, 8, 18, 19 (P, UI-SELECT)"; timeout 500 node $R/tests/p-ui-pasirinkimas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- kritiko pakartotinė peržiūra: Vidus akių lygyje, tuščia pradžia be 3D įrankių, skydelis be horizontalios slinkties, pasiūlymas vietoj klaidos, „tikrinti“, versija, 2D langelis, sienos pusės, tereriai (P)"; timeout 600 node $R/tests/p-kritikas2.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- daikto skydelio API: register/for/quote/unregister (P)"; timeout 600 node $R/tests/p-skydelio-api.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E2 kamera: trys kameros tipai, išsaugoti vaizdai, figūra (P)"; timeout 600 node $R/tests/p-kamera.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E3 kelių daiktų pažymėjimas ir judinimo rankenėlės (P)"; timeout 600 node $R/tests/p-kelios-pazymos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E3 aukštai +3/−2 (P)"; timeout 600 node $R/tests/p-aukstai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E3 bendros sienos tempimas (P)"; timeout 600 node $R/tests/p-bendra-siena.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Apskritimas plane, sklypo poslinkis (P)"; timeout 300 node $R/tests/p-plan-apskritimas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E3 slaptas kambarys (P)"; timeout 600 node $R/tests/p-slaptas-kambarys.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E3 nuovažos ir požeminis garažas (P)"; timeout 600 node $R/tests/p-nuovaza.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Statybų video maršrutas (P/K)"; timeout 600 node $R/tests/p-statybu-video.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- 3D stogo / fasado pažymėjimas (P/X)"; timeout 600 node $R/tests/p-3d-stogo-pick.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Kainos juostelės pokytis (P/L)"; timeout 600 node $R/tests/p-kainos-pokytis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E13 10 etaloninių namų (P)"; timeout 600 node $R/tests/p-etalonai-10.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E5 šablonai, filtras, vedlys (P)"; timeout 600 node $R/tests/p-sablonai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E13b tuštuma, pastogė, lubų aukštis (P)"; timeout 600 node $R/tests/p-erdves.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E12 apsaugos (P)"; timeout 600 node $R/tests/p-apsaugos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Kritikas 3 (P)"; timeout 1200 node $R/tests/p-kritikas3.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Kritikas 4 (P)"; timeout 1200 node $R/tests/p-kritikas4.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- L laiptų anga (P)"; timeout 1200 node $R/tests/p-laiptu-anga.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Sparta: commit trukmė (P)"; timeout 1200 node $R/tests/p-sparta-commit.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E12 chaosas 300 veiksmų (P)"; timeout 1200 node $R/tests/p-chaosas.js 12 300 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- E5 vedlio deriniai, greitai (P)"; timeout 1200 node $R/tests/p-vedlys-deriniai.js --greitai 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Ėjimas ir kamera J1–J8, V1–V10 (P)"; timeout 2400 node $R/tests/p-ejimas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Veikėjas J8 (figūra, eisena, pėdos) (P)"; timeout 1200 node $R/tests/p-figura.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Grafikos lygiai ir FPS (P)"; timeout 1200 node $R/tests/p-fps.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- K1/K2/P2/P3 sklypo ribos (P)"; timeout 1200 node $R/tests/p-ribos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Aruodo 3–5 namai: laiptai be 2 aukšto, laiptų eilė, pavadinimai (P)"; timeout 900 node $R/tests/p-aruodas-c.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- P1 Greitas namas (P)"; timeout 1200 node $R/tests/p-greitas-namas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- A11/A12 Namas pagal norus (P)"; timeout 600 node $R/tests/p-pagal-norus.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- N2 slaptos durys ėjimo režime (P)"; timeout 600 node $R/tests/p-slaptos-durys.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- VARIANTAI katalogas programoje (P)"; timeout 600 node $R/tests/p-variantai-programoje.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Laiptų tipai aukštyn / žemyn (P)"; timeout 900 node $R/tests/p-laiptai-tipai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Inžinerija: šildymas po šiltinimo pakeitimo, taško šalinimas (P, STATYB c/d)"; timeout 600 node $R/tests/p-inzinerija-atnaujinimas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Ėjimas: 90 cm durys storoje išorinėje sienoje praeinamos (P)"; timeout 600 node $R/tests/p-durys-praeinamos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Planas: sienos bet kokiu kampu („ilgis<kampas“) (P)"; timeout 300 node $R/tests/p-plan-kampai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Pusaukščio laiptai (split-level) (P)"; timeout 300 node $R/tests/p-pusaukscio-laiptai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Angos: langas sumažinamas iki laisvos vietos sienoje (P)"; timeout 300 node $R/tests/p-angos-vieta.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Aukšto grindų poslinkis (split-level, cokolinis) (P)"; timeout 300 node $R/tests/p-aukstu-poslinkis.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Konsolė iki 4 m – kambarys nestumiamas (P)"; timeout 300 node $R/tests/p-konsole.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Vidinė bendra siena tarp butų (P)"; timeout 300 node $R/tests/p-bendra-siena.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Architektūra: dvigubas aukštis ir antresolė (P)"; timeout 600 node $R/tests/p-arch-dvigubas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Architektūra: pusės aukšto lygiai (P)"; timeout 600 node $R/tests/p-arch-lygiai.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Architektūra: atriumas (P)"; timeout 600 node $R/tests/p-arch-atriumas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Architektūra: arkos (P)"; timeout 600 node $R/tests/p-arch-arka.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Architektūra: apvalios / įstrižos sienos (P)"; timeout 600 node $R/tests/p-arch-formos.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- Architektūra: liftas per aukštus (P)"; timeout 600 node $R/tests/p-arch-liftas.js 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
echo "--- auksiniai vaizdai (V2-E0)"; timeout 900 node "$R/tests/golden.js" --check 2>&1 | tail -1; rc=${PIPESTATUS[0]}; [ "$rc" = 0 ] || { echo "KRITO: rc $rc"; bad=1; }
# V2: auksiniai vaizdai negali keistis be įrašo docs/golden-changes.md
if [ -n "$(cd "$R" && git diff --name-only HEAD -- tests/golden 2>/dev/null)" ] && [ -z "$(cd "$R" && git diff --name-only HEAD -- docs/golden-changes.md 2>/dev/null)" ]; then echo "KRITO: tests/golden pakeisti be įrašo docs/golden-changes.md"; bad=1; fi
exit $bad
