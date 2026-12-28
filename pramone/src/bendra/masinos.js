// Transporto ir technikos matmenys (logika) – vienas šaltinis planui, patikroms ir 3D modeliams.
// 3D formos – masinos-vaizdas.js. Matmenys m. `saltinis` – kai reikšmė patikrinta dokumente, kitaip „tikslinama“.
export const MASINOS = {
  automobilis:          { pav: 'Lengvasis automobilis', d: [4.6, 1.82, 1.48] },
  'automobilis-suv':    { pav: 'Visureigis', d: [4.75, 1.92, 1.72] },
  'automobilis-mazas':  { pav: 'Miesto automobilis', d: [3.8, 1.72, 1.5] },
  'automobilis-busas':  { pav: 'Mikroautobusas', d: [5.3, 2.0, 1.98] },
  vilkikas:             { pav: 'Vilkikas su puspriekabe', d: [16.5, 2.55, 4.0] },
  sunkvezimis:          { pav: 'Skirstymo sunkvežimis', d: [9.5, 2.5, 3.6] },
  krautuvas:            { pav: 'Šakinis krautuvas', d: [3.6, 1.25, 2.2] },
  traktorius:           { pav: 'Traktorius', d: [5.2, 2.5, 3.1] },
  'lektuvas-c172':      { pav: 'Cessna 172', d: [8.28, 11.0, 2.72] },
  'lektuvas-verslo':    { pav: 'Vidutinis verslo lėktuvas', d: [20.9, 21.0, 6.1] },
  'lektuvas-atr72':     { pav: 'ATR 72-600', d: [27.17, 27.05, 7.65] },
  'lektuvas-a320':      { pav: 'Airbus A320neo', d: [37.57, 35.8, 11.76] },
};
export const LEKTUVAI = ['lektuvas-a320', 'lektuvas-atr72', 'lektuvas-verslo', 'lektuvas-c172'];
export const AUTO_SPALVOS = ['auto-balta', 'auto-pilka', 'auto-juoda', 'auto-melyna', 'auto-raudona', 'auto-sidabro'];
export const AUTO_RUSYS = ['automobilis', 'automobilis-suv', 'automobilis-mazas'];
/** Determinuota „atsitiktinė“ reikšmė 0…1 – tas pats įėjimas visada duoda tą patį vaizdą. */
export const maisa = (i, s = 0) => { let h = (i * 374761393 + s * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
