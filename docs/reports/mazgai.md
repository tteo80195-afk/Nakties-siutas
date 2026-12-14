# Mazgų sluoksnių patikra

Data: 2026-12-14. Testas: `node tests/mazgai-sluoksniai.js` (Playwright + Chromium).

Kiekvienam mazgui (M-1…M-5) nubraižyti sluoksnių daugiakampiai matuojami statmenai sluoksniui (projekcija į sluoksnio normalę) ir lyginami su projekto konstrukcijos sluoksniais `N.Layers` (siena, grindys ant grunto, perdanga, stogas – iš `N.insulOf`, konstrukcijos, fasado, pamatų, perdangos ir stogo tipų). Leistinas nuokrypis ±1 mm. Plėvelės (0 mm) braižomos linija ir netikrinamos. Stulpelis „N.Layers“ – ar mazgo sluoksnių sąrašas tiksliai sutampa su `N.Layers` rezultatu.

**Rezultatas: 234 / 234 sluoksnių sutampa, klaidų 0.**

## seimos-100

| Mazgas | Konstrukcija | Nr. | Sluoksnis | Turi būti, mm | Nubraižyta, mm | N.Layers | ✓ |
|---|---|---|---|---|---|---|---|
| found | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| found | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| found | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| found | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| found | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| found | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| found | floor | 4 | EPS 100 šiltinimas | 250.0 | 250.0 | taip | ✓ |
| found | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| found | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| slab | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| slab | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| slab | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| slab | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 1 | Grindų danga | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 2 | Cementinis išlyginamasis sluoksnis | 50.0 | 50.0 | taip | ✓ |
| slab | slab | 3 | Smūginio garso izoliacija EPS T | 30.0 | 30.0 | taip | ✓ |
| slab | slab | 4 | Gelžbetoninė perdanga | 195.0 | 195.0 | taip | ✓ |
| slab | slab | 5 | Lubų glaistas | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| eave | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| eave | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| eave | roof | 1 | Betoninės čerpės – rudos | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 2 | Grebėstai 40×50 | 40.0 | 40.0 | taip | ✓ |
| eave | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| eave | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| window | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| window | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| window | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| window | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| door | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| door | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| door | floor | 4 | EPS 100 šiltinimas | 250.0 | 250.0 | taip | ✓ |
| door | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| door | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| roofceil | roof | 1 | Betoninės čerpės – rudos | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 2 | Grebėstai 40×50 | 40.0 | 40.0 | taip | ✓ |
| roofceil | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | ceiling | 1 | Gelžbetoninė perdanga | 195.0 | 195.0 | taip | ✓ |
| roofceil | ceiling | 2 | Pakabinamų lubų profiliai CD60 (instaliacinis tarpas) | 50.0 | 50.0 | taip | ✓ |
| roofceil | ceiling | 3 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |

## kubas-160

| Mazgas | Konstrukcija | Nr. | Sluoksnis | Turi būti, mm | Nubraižyta, mm | N.Layers | ✓ |
|---|---|---|---|---|---|---|---|
| found | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| found | wall | 2 | Grafitinis EPS fasadui | 300.0 | 300.0 | taip | ✓ |
| found | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| found | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| found | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| found | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| found | floor | 4 | EPS 100 šiltinimas | 300.0 | 300.0 | taip | ✓ |
| found | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| found | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| slab | wall | 1 | Fibrocementinės plokštės | 10.0 | 10.0 | taip | ✓ |
| slab | wall | 2 | Vėdinamas tarpas, tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| slab | wall | 4 | Akmens vata fasadui (vėdinamam) | 300.0 | 300.0 | taip | ✓ |
| slab | wall | 5 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| slab | wall | 6 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 1 | Grindų danga | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 2 | Cementinis išlyginamasis sluoksnis | 50.0 | 50.0 | taip | ✓ |
| slab | slab | 3 | Smūginio garso izoliacija EPS T | 30.0 | 30.0 | taip | ✓ |
| slab | slab | 4 | Gelžbetoninė perdanga | 195.0 | 195.0 | taip | ✓ |
| slab | slab | 5 | Lubų glaistas | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 1 | Fibrocementinės plokštės | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 2 | Vėdinamas tarpas, tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| eave | wall | 4 | Akmens vata fasadui (vėdinamam) | 300.0 | 300.0 | taip | ✓ |
| eave | wall | 5 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| eave | wall | 6 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| eave | roof | 1 | Terasos plytelės ant atramų | 60.0 | 60.0 | taip | ✓ |
| eave | roof | 3 | EPS / PIR šiltinimas su nuolydžiu | 400.0 | 400.0 | taip | ✓ |
| eave | roof | 5 | Gelžbetoninė perdanga | 200.0 | 200.0 | taip | ✓ |
| eave | roof | 6 | Lubų glaistas | 10.0 | 10.0 | taip | ✓ |
| window | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| window | wall | 2 | Grafitinis EPS fasadui | 300.0 | 300.0 | taip | ✓ |
| window | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| window | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| door | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| door | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| door | floor | 4 | EPS 100 šiltinimas | 300.0 | 300.0 | taip | ✓ |
| door | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| door | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| roofceil | roof | 1 | Terasos plytelės ant atramų | 60.0 | 60.0 | taip | ✓ |
| roofceil | roof | 3 | EPS / PIR šiltinimas su nuolydžiu | 400.0 | 400.0 | taip | ✓ |
| roofceil | roof | 5 | Gelžbetoninė perdanga | 200.0 | 200.0 | taip | ✓ |
| roofceil | roof | 6 | Lubų glaistas | 10.0 | 10.0 | taip | ✓ |
| roofceil | ceiling | 1 | Pakabinamų lubų profiliai CD60 (instaliacinis tarpas) | 50.0 | 50.0 | taip | ✓ |
| roofceil | ceiling | 2 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |

## mansarda-130

| Mazgas | Konstrukcija | Nr. | Sluoksnis | Turi būti, mm | Nubraižyta, mm | N.Layers | ✓ |
|---|---|---|---|---|---|---|---|
| found | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| found | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| found | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| found | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| found | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| found | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| found | floor | 4 | EPS 100 šiltinimas | 300.0 | 300.0 | taip | ✓ |
| found | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| found | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| slab | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| slab | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| slab | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| slab | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 1 | Grindų danga | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 2 | Cementinis išlyginamasis sluoksnis | 50.0 | 50.0 | taip | ✓ |
| slab | slab | 3 | Smūginio garso izoliacija EPS T | 30.0 | 30.0 | taip | ✓ |
| slab | slab | 4 | Gelžbetoninė perdanga | 195.0 | 195.0 | taip | ✓ |
| slab | slab | 5 | Lubų glaistas | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| eave | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| eave | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| eave | roof | 1 | Keraminės čerpės – raudonos | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 2 | Grebėstai 40×50 | 40.0 | 40.0 | taip | ✓ |
| eave | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| eave | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| eave | roof | 8 | Tašai 25×50 (instaliacinis tarpas) | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 9 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |
| window | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| window | wall | 2 | Grafitinis EPS fasadui | 250.0 | 250.0 | taip | ✓ |
| window | wall | 3 | Keraminiai blokeliai | 250.0 | 250.0 | taip | ✓ |
| window | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| door | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| door | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| door | floor | 4 | EPS 100 šiltinimas | 300.0 | 300.0 | taip | ✓ |
| door | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| door | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| roofceil | roof | 1 | Keraminės čerpės – raudonos | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 2 | Grebėstai 40×50 | 40.0 | 40.0 | taip | ✓ |
| roofceil | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | roof | 8 | Tašai 25×50 (instaliacinis tarpas) | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 9 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |
| roofceil | ceiling | 1 | Sąvaržos 50×150 (horizontalios lubos) | 150.0 | 150.0 | taip | ✓ |
| roofceil | ceiling | 2 | Lubų tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| roofceil | ceiling | 3 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |

## seimos-100+karkasas

| Mazgas | Konstrukcija | Nr. | Sluoksnis | Turi būti, mm | Nubraižyta, mm | N.Layers | ✓ |
|---|---|---|---|---|---|---|---|
| found | wall | 1 | Medinė dailylentė | 20.0 | 20.0 | taip | ✓ |
| found | wall | 2 | Vėdinamas tarpas, tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| found | wall | 4 | Akmens vata fasadui (vėdinamam) | 250.0 | 250.0 | taip | ✓ |
| found | wall | 5 | OSB plokštė | 15.0 | 15.0 | taip | ✓ |
| found | wall | 6 | Medinis karkasas 45×150 su mineraline vata | 150.0 | 150.0 | taip | ✓ |
| found | wall | 8 | Instaliacinis sluoksnis su mineraline vata | 50.0 | 50.0 | taip | ✓ |
| found | wall | 9 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |
| found | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| found | floor | 2 | G/b plokštė C25/30 su grindinio šildymo vamzdžiais | 100.0 | 100.0 | taip | ✓ |
| found | floor | 4 | EPS 150 po plokšte | 300.0 | 300.0 | taip | ✓ |
| found | floor | 6 | Sutankinta skalda 16/32 | 200.0 | 200.0 | taip | ✓ |
| slab | wall | 1 | Medinė dailylentė | 20.0 | 20.0 | taip | ✓ |
| slab | wall | 2 | Vėdinamas tarpas, tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| slab | wall | 4 | Akmens vata fasadui (vėdinamam) | 250.0 | 250.0 | taip | ✓ |
| slab | wall | 5 | OSB plokštė | 15.0 | 15.0 | taip | ✓ |
| slab | wall | 6 | Medinis karkasas 45×150 su mineraline vata | 150.0 | 150.0 | taip | ✓ |
| slab | wall | 8 | Instaliacinis sluoksnis su mineraline vata | 50.0 | 50.0 | taip | ✓ |
| slab | wall | 9 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |
| slab | slab | 1 | Grindų danga | 20.0 | 20.0 | taip | ✓ |
| slab | slab | 2 | OSB plokštė 22 mm | 22.0 | 22.0 | taip | ✓ |
| slab | slab | 3 | Medinės sijos 50×200 su mineraline vata | 220.5 | 220.5 | taip | ✓ |
| slab | slab | 4 | Lubų tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| slab | slab | 5 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |
| eave | wall | 1 | Medinė dailylentė | 20.0 | 20.0 | taip | ✓ |
| eave | wall | 2 | Vėdinamas tarpas, tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| eave | wall | 4 | Akmens vata fasadui (vėdinamam) | 250.0 | 250.0 | taip | ✓ |
| eave | wall | 5 | OSB plokštė | 15.0 | 15.0 | taip | ✓ |
| eave | wall | 6 | Medinis karkasas 45×150 su mineraline vata | 150.0 | 150.0 | taip | ✓ |
| eave | wall | 8 | Instaliacinis sluoksnis su mineraline vata | 50.0 | 50.0 | taip | ✓ |
| eave | wall | 9 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |
| eave | roof | 1 | Falcinė skarda – grafito | 6.0 | 6.0 | taip | ✓ |
| eave | roof | 2 | Ištisinis lentų paklotas | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| eave | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| window | wall | 1 | Medinė dailylentė | 20.0 | 20.0 | taip | ✓ |
| window | wall | 2 | Vėdinamas tarpas, tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| window | wall | 4 | Akmens vata fasadui (vėdinamam) | 250.0 | 250.0 | taip | ✓ |
| window | wall | 5 | OSB plokštė | 15.0 | 15.0 | taip | ✓ |
| window | wall | 6 | Medinis karkasas 45×150 su mineraline vata | 150.0 | 150.0 | taip | ✓ |
| window | wall | 8 | Instaliacinis sluoksnis su mineraline vata | 50.0 | 50.0 | taip | ✓ |
| window | wall | 9 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |
| door | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| door | floor | 2 | G/b plokštė C25/30 su grindinio šildymo vamzdžiais | 100.0 | 100.0 | taip | ✓ |
| door | floor | 4 | EPS 150 po plokšte | 300.0 | 300.0 | taip | ✓ |
| door | floor | 6 | Sutankinta skalda 16/32 | 200.0 | 200.0 | taip | ✓ |
| roofceil | roof | 1 | Falcinė skarda – grafito | 6.0 | 6.0 | taip | ✓ |
| roofceil | roof | 2 | Ištisinis lentų paklotas | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | ceiling | 1 | OSB plokštė 22 mm (pastogės paklotas) | 22.0 | 22.0 | taip | ✓ |
| roofceil | ceiling | 2 | Medinės sijos 50×200 su mineraline vata | 220.5 | 220.5 | taip | ✓ |
| roofceil | ceiling | 4 | Lubų tašai 25×50 | 25.0 | 25.0 | taip | ✓ |
| roofceil | ceiling | 5 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |

## l-150+akytasis

| Mazgas | Konstrukcija | Nr. | Sluoksnis | Turi būti, mm | Nubraižyta, mm | N.Layers | ✓ |
|---|---|---|---|---|---|---|---|
| found | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| found | wall | 2 | Grafitinis EPS fasadui | 150.0 | 150.0 | taip | ✓ |
| found | wall | 3 | Akytojo betono blokeliai | 300.0 | 300.0 | taip | ✓ |
| found | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| found | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| found | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| found | floor | 4 | EPS 100 šiltinimas | 200.0 | 200.0 | taip | ✓ |
| found | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| found | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| slab | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| slab | wall | 2 | Grafitinis EPS fasadui | 150.0 | 150.0 | taip | ✓ |
| slab | wall | 3 | Akytojo betono blokeliai | 300.0 | 300.0 | taip | ✓ |
| slab | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 1 | Grindų danga | 15.0 | 15.0 | taip | ✓ |
| slab | slab | 2 | Cementinis išlyginamasis sluoksnis | 50.0 | 50.0 | taip | ✓ |
| slab | slab | 3 | Smūginio garso izoliacija EPS T | 30.0 | 30.0 | taip | ✓ |
| slab | slab | 4 | Gelžbetoninė perdanga | 195.0 | 195.0 | taip | ✓ |
| slab | slab | 5 | Lubų glaistas | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| eave | wall | 2 | Grafitinis EPS fasadui | 150.0 | 150.0 | taip | ✓ |
| eave | wall | 3 | Akytojo betono blokeliai | 300.0 | 300.0 | taip | ✓ |
| eave | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| eave | roof | 1 | Falcinė skarda – juoda | 6.0 | 6.0 | taip | ✓ |
| eave | roof | 2 | Ištisinis lentų paklotas | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| eave | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| eave | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| window | wall | 1 | Plonasluoksnis tinkas su armuotu klijų sluoksniu | 10.0 | 10.0 | taip | ✓ |
| window | wall | 2 | Grafitinis EPS fasadui | 150.0 | 150.0 | taip | ✓ |
| window | wall | 3 | Akytojo betono blokeliai | 300.0 | 300.0 | taip | ✓ |
| window | wall | 4 | Vidinis kalkių-cementinis tinkas | 15.0 | 15.0 | taip | ✓ |
| door | floor | 1 | Grindų danga (parketas / plytelės) | 15.0 | 15.0 | taip | ✓ |
| door | floor | 2 | Cementinis išlyginamasis sluoksnis su grindiniu šildymu | 65.0 | 65.0 | taip | ✓ |
| door | floor | 4 | EPS 100 šiltinimas | 200.0 | 200.0 | taip | ✓ |
| door | floor | 6 | Betono pagrindas C16/20 | 100.0 | 100.0 | taip | ✓ |
| door | floor | 7 | Sutankinta skalda 16/32 | 150.0 | 150.0 | taip | ✓ |
| roofceil | roof | 1 | Falcinė skarda – juoda | 6.0 | 6.0 | taip | ✓ |
| roofceil | roof | 2 | Ištisinis lentų paklotas | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 3 | Kontragrebėstai 25×50 (vėdinamas tarpas) | 25.0 | 25.0 | taip | ✓ |
| roofceil | roof | 5 | Gegnės 50×200 su mineraline vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | roof | 6 | Papildomas šiltinimas – mineralinė vata | 200.0 | 200.0 | taip | ✓ |
| roofceil | ceiling | 1 | Gelžbetoninė perdanga | 195.0 | 195.0 | taip | ✓ |
| roofceil | ceiling | 2 | Pakabinamų lubų profiliai CD60 (instaliacinis tarpas) | 50.0 | 50.0 | taip | ✓ |
| roofceil | ceiling | 3 | Gipso kartono plokštė | 12.5 | 12.5 | taip | ✓ |

## Pastabos

- Variantai: `seimos-100+karkasas` – medinis karkasas (SIE-04), šiltinta pamatų plokštė (PAM-02), medinė perdanga (PER-02), akmens vata 250 mm, medinė dailylentė, falcinė skarda; `l-150+akytasis` – akytasis betonas (SIE-02), poliniai pamatai (PAM-03), šiltinimas: siena 150, stogas 400, grindys 200 mm. Taip patikrintos visos sluoksnių šakos.
- Šiltinimo storiai ir rūšys imami iš `N.insulOf(p)` – to paties šaltinio, iš kurio skaičiuojama sąmata ir U vertės (`N.Norms.energy`). Pakeitus šiltinimą, mazgai persipiešia.
- Plane išorinė siena braižoma `settings.extWall` storio (numatyta 400 mm), o pagal sluoksnius ji storesnė (pvz. 475 mm: tinkas 10 + EPS 200 + blokeliai 250 + tinkas 15). Mazgo lape tai pažymima („plane braižoma 400 mm – tikslinti“). Planų sienų storio nekeičiau – tai kitų modulių (3D, plotų) sritis.
- Mastelis: A3 brėžinių lape ir A3 PDF – 1:10 (M-3 mansardai taip pat 1:10); A4 PDF lape mazgas netelpa 1:10, todėl 1:15–1:20.

