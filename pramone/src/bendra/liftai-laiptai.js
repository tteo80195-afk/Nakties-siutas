// Liftai ir laiptinės: žmonių srautas, kabinos, šachtos, laiptų geometrija. Be DOM ir three.
// Liftų srautas – klasikinis rytinio piko maršruto laiko (RTT) skaičiavimas: S = N(1−(1−1/N)^P), H = N − Σ(i/N)^P.
const apv = (v, z = 2) => Math.round(v * 10 ** z) / 10 ** z;

// Kabinos – orientaciniai gamintojų dydžiai (m); tikslūs matmenys – pagal parinktą liftą.
export const KABINOS = [
  { kg: 630, zm: 8, kabina: [1.1, 1.4], sachta: [1.75, 1.9], durys: 0.9 },
  { kg: 1000, zm: 13, kabina: [1.1, 2.1], sachta: [1.8, 2.6], durys: 0.9 },
  { kg: 1275, zm: 17, kabina: [2.0, 1.4], sachta: [2.5, 2.2], durys: 1.1 },
  { kg: 1600, zm: 21, kabina: [2.1, 1.6], sachta: [2.6, 2.4], durys: 1.1 },
  { kg: 2000, zm: 26, kabina: [2.35, 1.7], sachta: [2.9, 2.5], durys: 1.2 },
];
export const GREICIAI = [1, 1.6, 2.5, 4, 5, 6, 8, 10];

// Srauto tikslai: 5 min. piko dalis ir didžiausias intervalas – ISO 8100-32:2020 2 lentelė (data/zinios/liftai.json, antrinis šaltinis). Žmonių tankis – projektavimo praktika, ne norma.
export const SRAUTAI = {
  biurai: { m2Zm: 12, dalis: 0.12, intervalas: 30, pav: 'Biurai' },
  viesbutis: { m2Zm: 25, dalis: 0.12, intervalas: 40, pav: 'Viešbutis' },
  butai: { m2Zm: 32, dalis: 0.06, intervalas: 60, pav: 'Butai' },
};

/** Vienos liftų grupės rytinio piko skaičiavimas. */
export function liftuGrupe({ aukstai, ekspresas = 0, h, zmones, liftu, kabina, greitis }) {
  const N = Math.max(1, aukstai), P = kabina.zm * 0.8;
  const S = N * (1 - (1 - 1 / N) ** P);
  let H = N; for (let i = 1; i < N; i++) H -= (i / N) ** P;
  const tv = h / greitis, vEf = Math.min(greitis, 2.5);
  const ts = 4.6 + vEf / 1.0;                                    // durys + pagreitėjimo nuostolis
  const ekspr = ekspresas > 0 ? 2 * (ekspresas / greitis + greitis / 1.0) : 0;
  const rtt = 2 * H * tv + ekspr + (S + 1) * ts + 2 * P * 1.1;
  const per5 = (300 * P * liftu) / rtt;
  return { rtt: apv(rtt, 1), intervalas: apv(rtt / liftu, 1), per5: apv(per5, 1), dalis: zmones ? apv(per5 / zmones, 3) : 1, S: apv(S, 1), H: apv(H, 1) };
}

export function greitisPagalAuksti(H) {                          // važiavimas iki viršaus ~25–30 s
  const reikia = H / 28;
  return GREICIAI.find((v) => v >= reikia - 1e-9) || GREICIAI.at(-1);
}

/**
 * Parenka liftų grupes. ruozai: [{ paskirtis, aukstai:[{nr, z, h, zmones}] }] – iš apačios į viršų.
 * Grąžina { grupes:[{ nuo, iki, liftu, kabina, greitis, …srautas }], viso }.
 */
export function parinkLiftus(ruozai, { maksGrupeje = 8 } = {}) {
  const grupes = [];
  for (const r of ruozai) {
    const T = SRAUTAI[r.paskirtis] || SRAUTAI.biurai, n = r.aukstai.length;
    if (!n) continue;
    const kab = r.paskirtis === 'butai' ? [KABINOS[1]] : r.paskirtis === 'viesbutis' ? [KABINOS[2]] : [KABINOS[2], KABINOS[3], KABINOS[4]];
    let geriausias = null;
    for (let z = Math.max(1, Math.ceil(n / 26)); z <= Math.min(7, Math.ceil(n / 4)); z++) for (const kabina of kab) {
      const bandymas = []; let gerai = true, viso = 0, kaina = 0;
      for (let i = 0; i < z && gerai; i++) {
        // aukštesnės zonos trumpesnės: jų maršrutas ilgesnis
        const sv = (j) => n * (j / z) ** 0.93, a = Math.round(sv(i)), b = i === z - 1 ? n : Math.round(sv(i + 1));
        const A = r.aukstai.slice(a, b); if (!A.length) { gerai = false; break; }
        const zmones = A.reduce((s, q) => s + q.zmones, 0), h = A.reduce((s, q) => s + q.h, 0) / A.length;
        const greitis = greitisPagalAuksti(A.at(-1).z), eks = A[0].z - h;
        let rado = null;
        for (let L = Math.min(2, maksGrupeje); L <= maksGrupeje; L++) {
          const q = liftuGrupe({ aukstai: A.length, ekspresas: Math.max(0, eks), h, zmones, liftu: L, kabina, greitis });
          if (q.intervalas <= T.intervalas && q.dalis >= T.dalis) { rado = { ...q, liftu: L }; break; }
        }
        if (!rado) { gerai = false; break; }
        viso += rado.liftu; kaina += rado.liftu * kabina.sachta[0] * kabina.sachta[1] + 9;
        bandymas.push({ paskirtis: r.paskirtis, nuo: A[0].nr, iki: A.at(-1).nr, aukstai: A.map((q) => q.nr), kabina, greitis, zmones: Math.round(zmones), tikslas: { dalis: T.dalis, intervalas: T.intervalas }, pakanka: true, ...rado });
      }
      if (gerai && (!geriausias || kaina < geriausias.kaina)) geriausias = { kaina, grupes: bandymas, viso };
    }
    if (!geriausias) {                                           // per daug žmonių: daugiausia, kas telpa, ir sąžininga žyma
      const z = Math.min(7, Math.max(1, Math.ceil(n / 10))), kabina = kab.at(-1); geriausias = { grupes: [], viso: 0 };
      for (let i = 0; i < z; i++) {
        const A = r.aukstai.slice(Math.round((n * i) / z), Math.round((n * (i + 1)) / z)); if (!A.length) continue;
        const zmones = A.reduce((s, q) => s + q.zmones, 0), h = A[0].h, greitis = greitisPagalAuksti(A.at(-1).z);
        const q = liftuGrupe({ aukstai: A.length, ekspresas: Math.max(0, A[0].z - h), h, zmones, liftu: maksGrupeje, kabina, greitis });
        geriausias.grupes.push({ paskirtis: r.paskirtis, nuo: A[0].nr, iki: A.at(-1).nr, aukstai: A.map((x) => x.nr), kabina, greitis, zmones: Math.round(zmones), tikslas: { dalis: T.dalis, intervalas: T.intervalas }, pakanka: q.intervalas <= T.intervalas && q.dalis >= T.dalis, ...q, liftu: maksGrupeje });
      }
    }
    grupes.push(...geriausias.grupes);
  }
  grupes.forEach((g, i) => { g.id = 'G' + (i + 1); });
  return { grupes, viso: grupes.reduce((s, g) => s + g.liftu, 0) };
}

/**
 * Laiptinė aukštui h: dviejų (arba 4, 6 …) maršų, aikštelės ne siauresnės už maršą.
 * Pakopa ≤ maxPakopa, gylis 0,28 m; 2h+g ≈ 0,60–0,65.
 */
export function laiptine(h, { plotis = 1.2, maxPakopa = 0.17, gylis = 0.28, tarpas = 0.2, minAikstele = 1.2 } = {}) {
  const poros = Math.max(1, Math.ceil(h / 4.6 - 1e-9));          // po du maršus kas ≤ 4,6 m (laisvas aukštis ≥ 2,1 m)
  let n = Math.ceil(h / maxPakopa - 1e-9); const marsai = poros * 2; n = Math.ceil(n / marsai) * marsai;
  const marse = n / marsai, ilgisMarso = (marse - 1) * gylis, aikstele = Math.max(plotis, minAikstele);
  return { h: apv(h, 3), marsai, pakopu: n, pakopa: h / n, gylis, marse, plotis, tarpas, aikstele, ilgisMarso: apv(ilgisMarso, 3),
    dydis: [apv(plotis * 2 + tarpas, 3), apv(ilgisMarso + aikstele * 2, 3)], zingsnis: apv(2 * (h / n) + gylis, 3) };
}

/** Laiptų plotis ir skaičius pagal žmones didžiausiame aukšte (7,6 mm žmogui – IBC 1005.3.1 orientyras; LT punktas tikslinamas). */
export function laiptinesPagalZmones(zmones, { maziausiai = 2, minPlotis = 1.2 } = {}) {
  const pl = (n) => Math.max(minPlotis, Math.ceil(((zmones * 0.0076) / n) * 20) / 20); let n = maziausiai; while (n < 4 && pl(n) > 1.6) n++; const w = pl(n);
  return { skaicius: n, plotis: Math.min(w, 1.8), pakanka: w <= 1.8 };
}

/** Viso pastato evakuacijos laiko įvertis (min): srautas per laiptų plotį + leidimasis nuo viršaus. Supaprastinta, ne modeliavimas. */
export function evakuacijosLaikas({ zmones, laiptines, plotis, aukstis }) {
  const srautas = laiptines * Math.max(0.3, plotis - 0.3) * 1.0;   // žm./s, efektyvus plotis
  return apv(Math.max(zmones / srautas, (aukstis / 0.27)) / 60 + 2, 0);
}

/** Liftas naujame daugiabutyje: privalomas virš 4 aukštų – STR 2.02.01:2004 200 p. (galioja iki 2026-12-31; data/zinios/liftai.json). */
export const liftoReikia = (aukstai) => aukstai > 4;
/** Daugiabučio laiptinės liftai pagal aukštų skaičių ir aukšto plotą – STR 2.02.01:2004 202 p. 12 lentelė. riba – didžiausias laiptinės aukšto plotas, m². */
export function daugiabucioLiftai(aukstai) { return aukstai >= 10 ? { liftu: 2, riba: 500 } : aukstai === 9 ? { liftu: 1, riba: 400 } : aukstai >= 5 ? { liftu: 1, riba: 550 } : { liftu: 1, riba: 800 }; }
/** Daugiabučio laiptinė: aikštelės 1,5 m, pakopa ≤ 0,18 m – STR 2.02.01:2004 198 p. 11 lentelė. */
export const namoLaiptine = (h, plotis = 1.2) => laiptine(h, { plotis, minAikstele: 1.5, maxPakopa: 0.18 });
/** Vietos žmonėms su negalia – STR 2.03.01:2019 1 lentelė (data/zinios/parkingai.json). */
export const znVietu = (n) => (n <= 0 ? 0 : n <= 20 ? 1 : n <= 50 ? 2 : n <= 200 ? Math.ceil(n * 0.04) : Math.max(8, Math.ceil(n * 0.03)));
