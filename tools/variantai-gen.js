#!/usr/bin/env node
/* VARIANTAI: procedūrinių variantų generatorius → data/katalogas/<kategorija>-variantai.json.
   A) Parametriniai (langai, durys, stogai, laiptai, turėklai, virtuvės, vonios, lubos, aplinka): ašių derinys su suderinamumo taisyklėmis;
      kaina – tik iš kainyno (N.PRICES, savininkas K) pagal kodą × koeficientas; koeficientas ≠ 1 arba nepatikrintas kodas → „prielaida – tikslinama“.
   B) Nuorodos į esamas medžiagas (data/materials: grindys, sienos, fasadai, stogų dangos, lubos, lauko dangos, stalviršiai) – kaina iš medžiagos build.price.
   Viskas procedūrinė arba CC0 (pbr rinkinio vardas iš data/materials); jokių parduotuvių nuotraukų ir aprašymų.
   Naudojimas: node tools/variantai-gen.js [--check]  (--check: tik palygina su įrašytais failais ir baigia su kodu 1, jei jie pasenę) */
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./variantai-lib.js');
const { validate } = require('./json-schema-lite.js');
const R = path.join(__dirname, '..'), OUT = path.join(R, 'data/katalogas');
const gen = require('./materials-gen.js');
const N = gen.loadApp(['core/rules.js', 'core/materials-data.js', 'core/materials.js']);
const PB = N.Core.PriceBook, MD = N.Core.MATERIALS_DATA;

/* ---------- pagalbinės ---------- */
const kainaIs = (sud) => {
  let t = 0, tikra = true;
  sud.forEach(([k, f]) => { const g = PB.get(k); if (!g) throw new Error('kainyne nėra kodo ' + k); t += PB.unit(k, f).t; if (f !== 1 || !g.checked) tikra = false; });
  return { eur: Math.round(t * 100) / 100, tikra, vienetas: '€/' + (PB.get(sud[0][0]).u || 'vnt').replace(/ stogo$/, '') };
};
const unitNorm = (v) => v.replace('€/', '').replace(/^kompl\.$/, 'kompl.');
const visi = [];
function mk(kat, tipas, pav, par, viz, sud, stiliai, pastaba) {
  const k = kainaIs(sud);
  const rec = {
    id: 'PV-' + L.PREFIKSAS[kat] + '-' + L.maisa(kat, tipas, pav, JSON.stringify(par)), kategorija: kat, tipas, gamintojas: null, serija: null, pavadinimas: pav, matmenys: null,
    variantai: { parametrai: par }, kainosLygis: null,
    kaina: { eur: k.eur, vienetas: unitNorm(k.vienetas) === 'm² stogo' ? 'm²' : unitNorm(k.vienetas), tipas: k.tikra ? 'rinka' : 'prielaida', pastaba: (pastaba ? pastaba + '. ' : '') + 'Kainyno kodai: ' + sud.map(([c, f]) => c + (f !== 1 ? '×' + f : '')).join(' + ') + (k.tikra ? '' : '; prielaida – tikslinama'), sudetis: sud.map(([kodas, koef]) => ({ kodas, koef })) },
    saltinis: { tipas: 'procedurinis', nuoroda: null, failas: null, eilute: null, parduotuve: null, data: null, patikrinta: k.tikra },
    ispejimai: k.tikra ? [] : ['kaina-prielaida'], vizualas: Object.assign({ gen: L.GEN[kat], spalva: null, pbr: null, modelis: null }, viz), stiliai: stiliai || [],
  };
  visi.push(rec);
  return rec;
}
const sp = (hex) => hex;

/* ---------- A1. LANGAI ---------- */
(function langai() {
  const PROF = [
    { k: 'pvc2', n: 'PVC 70 mm, 2 stiklų paketas', kodas: 'LAN-10', frame: 'pvc', mm: 70, glass: 2, spalvos: [['balta', '#f3f3f0']], st: ['minimal', 'scandi', 'country'] },
    { k: 'pvc70', n: 'PVC 70 mm, 3 stiklų paketas', kodas: 'LAN-01', frame: 'pvc', mm: 70, glass: 3, spalvos: [['balta', '#f3f3f0'], ['kreminė', '#e8dfc8']], st: ['minimal', 'scandi', 'classic', 'country'] },
    { k: 'pvclam', n: 'PVC 70 mm, spalvota laminacija', kodas: 'LAN-02', frame: 'pvc', mm: 70, glass: 3, spalvos: [['auksinis ąžuolas', '#a8784a'], ['riešutas', '#6d4a31'], ['antracitas RAL 7016', '#3a3d41'], ['tamsiai ruda', '#4b3324'], ['pilka RAL 7039', '#6c6b66']], st: ['country', 'farmhouse', 'dark', 'industrial'] },
    { k: 'pvc82', n: 'PVC 82 mm, A++ (3 stiklai)', kodas: 'LAN-11', frame: 'pvc', mm: 82, glass: 3, spalvos: [['balta', '#f3f3f0']], st: ['minimal', 'scandi', 'eco'] },
    { k: 'pvcant', n: 'PVC, antracitas iš lauko / balta iš vidaus', kodas: 'LAN-12', frame: 'pvc', mm: 82, glass: 3, spalvos: [['antracitas RAL 7016 / balta', '#3a3d41']], st: ['minimal', 'dark', 'industrial', 'loft'] },
    { k: 'wood', n: 'Medinis langas', kodas: 'LAN-13', frame: 'wood', mm: 78, glass: 3, spalvos: [['pušis, lakuota', '#d6b273'], ['pušis, balta dažyta', '#f2f1ed'], ['ąžuolas, lakuotas', '#b08a5a'], ['pilka lazūra', '#8d8f91']], st: ['country', 'farmhouse', 'classic', 'eco', 'scandi'] },
    { k: 'woodalu', n: 'Medžio–aliuminio langas', kodas: 'LAN-03', frame: 'woodalu', mm: 90, glass: 3, spalvos: [['ąžuolas / aliuminis antracitas', '#3a3d41'], ['ąžuolas / aliuminis juodas', '#232323'], ['pušis balta / aliuminis balta', '#f2f1ed'], ['ąžuolas / aliuminis smėlio', '#cbb88e']], st: ['japandi', 'minimal', 'warm', 'classic'] },
    { k: 'alu', n: 'Aliuminio langas (šiltas profilis)', kodas: 'LAN-04', frame: 'alu', mm: 70, glass: 3, spalvos: [['juodas RAL 9005', '#232323'], ['antracitas RAL 7016', '#3a3d41'], ['bronza', '#8a6a3a'], ['sidabrinis anodas', '#bfc1c4']], st: ['minimal', 'industrial', 'loft', 'dark'] },
  ];
  const DIV = [['vientisas', 1, 0], ['2 varčių', 2, 0], ['3 varčių', 3, 0], ['su viršutine fortkute', 1, 1], ['su skersiniais (šprosais) 2×2', 2, 0]];
  const OPEN = ['varstomas', 'atlenkiamas', 'varstomas-atlenkiamas'];
  PROF.forEach((P) => P.spalvos.forEach(([sn, hex]) => DIV.forEach(([dn, sashes, transom]) => {
    const ops = dn === 'vientisas' ? ['fiksuotas', 'varstomas-atlenkiamas'] : dn === '3 varčių' ? ['varstomas-atlenkiamas'] : dn.startsWith('su skers') ? ['varstomas-atlenkiamas'] : ['varstomas', 'varstomas-atlenkiamas'];
    ops.forEach((op) => {
      if (P.k === 'pvc2' && op !== 'varstomas-atlenkiamas' && op !== 'fiksuotas') return;
      mk('langai', 'Langas', `${P.n}, ${sn}, ${dn}, ${op}`, { profilis: P.k, profilioMM: P.mm, spalva: sn, padalijimas: dn, atidarymas: op, stikluPaketas: P.glass }, { spalva: hex, parametrai: { frame: P.frame, profileMM: P.mm, sashes, transom: !!transom, grid: dn.startsWith('su skers') ? '2x2' : null, opening: op, glass: P.glass } }, [[P.kodas, 1]], P.st, 'Dydis ir montavimas (LAN-06) neįskaičiuoti');
    });
  })));
  /* fiksuota aliuminio vitrina ir terasos slankiojamos sistemos */
  [['juodas RAL 9005', '#232323'], ['antracitas RAL 7016', '#3a3d41'], ['sidabrinis anodas', '#bfc1c4']].forEach(([sn, hex]) => {
    mk('langai', 'Vitrina', `Aliuminio vitrina (fiksuota), ${sn}`, { profilis: 'alufix', spalva: sn, padalijimas: 'vientisas', atidarymas: 'fiksuotas', stikluPaketas: 3 }, { spalva: hex, parametrai: { frame: 'alu', profileMM: 50, sashes: 1, opening: 'fixed', glass: 3, storefront: true } }, [['LAN-14', 1]], ['minimal', 'industrial', 'loft'], 'Dydis ir montavimas neįskaičiuoti');
    [['pakeliamas-stumdomas', 2], ['pakeliamas-stumdomas', 3]].forEach(([op, sh]) => mk('langai', 'Terasos durys-langas', `Pakeliamas-stumdomas terasos langas (HST), ${sh} dalys, ${sn}`, { profilis: 'hst', spalva: sn, padalijimas: sh + ' dalių', atidarymas: op, stikluPaketas: 3 }, { spalva: hex, parametrai: { frame: 'alu', profileMM: 70, sashes: sh, opening: 'lift-slide', glass: 3 } }, [['LAN-05', 1]], ['minimal', 'japandi', 'dark'], 'Dydis ir montavimas neįskaičiuoti'));
  });
})();

/* ---------- A2. DURYS ---------- */
(function durys() {
  const LAUKO = [['ekonominės plieninės', 'DUR-01', 'steel', ['minimal', 'country']], ['vidutinės', 'DUR-02', 'composite', ['scandi', 'classic', 'farmhouse']], ['premium (masyvas / aliuminis)', 'DUR-03', 'premium', ['minimal', 'japandi', 'dark', 'neoclassic']]];
  const SPAL = [['balta', '#f2f1ed'], ['antracitas RAL 7016', '#3a3d41'], ['ruda', '#6d4a31'], ['ąžuolo imitacija', '#b08a5a'], ['žalia', '#3e5a45'], ['pilka', '#8d8f91']];
  const STIK = [['be stiklo', 0], ['siauras vertikalus stiklas', 1], ['šoniniai stiklai', 2]];
  LAUKO.forEach(([n, kodas, mat, st]) => SPAL.forEach(([sn, hex]) => STIK.forEach(([gn, g]) => mk('durys', 'Lauko durys', `Lauko durys, ${n}, ${sn}, ${gn}`, { grupe: 'lauko', klase: n, spalva: sn, stiklas: gn }, { spalva: hex, parametrai: { kind: 'exterior', material: mat, glazing: g, color: hex } }, [[kodas, 1]], st, 'Rankena ir spyna įskaičiuotos kainyno pozicijoje'))));
  [['balta', 'DUR-11', '#f2f1ed'], ['antracitas', 'DUR-12', '#3a3d41']].forEach(([sn, kodas, hex]) => [['be stiklo', 0], ['su viršutiniu stiklu', 1]].forEach(([gn, g]) => mk('durys', 'Lauko durys', `Dvivėrės lauko PVC durys, ${sn}, ${gn}`, { grupe: 'lauko', klase: 'dvivėrės PVC', spalva: sn, stiklas: gn }, { spalva: hex, parametrai: { kind: 'exterior-double', material: 'pvc', glazing: g, color: hex } }, [[kodas, 1]], ['classic', 'neoclassic', 'minimal'])));
  const VID = [['laminuotos, biudžetinės', 'DUR-13', 'laminate', ['minimal', 'country']], ['ąžuolo imitacija', 'DUR-14', 'oak-laminate', ['scandi', 'country', 'warm']], ['MDF dažytos emale', 'DUR-15', 'mdf-paint', ['classic', 'neoclassic', 'scandi', 'minimal']], ['ekofaneruotė', 'DUR-16', 'veneer', ['japandi', 'scandi', 'warm']], ['vidutinės', 'DUR-05', 'standard', ['minimal', 'classic']], ['paslėptos staktos (be apvado)', 'DUR-06', 'flush', ['minimal', 'japandi', 'dark']]];
  const VSP = [['balta', '#f2f1ed'], ['šviesus ąžuolas', '#c9a679'], ['tamsus ąžuolas', '#6d4a31'], ['pilka', '#9a9b9c'], ['juoda', '#2a2a2a']];
  VID.forEach(([n, kodas, mat, st]) => VSP.forEach(([sn, hex]) => [['be stiklo', 0], ['su stiklu', 1]].forEach(([gn, g]) => mk('durys', 'Vidaus durys', `Vidaus durys, ${n}, ${sn}, ${gn}`, { grupe: 'vidaus', klase: n, spalva: sn, stiklas: gn }, { spalva: hex, parametrai: { kind: 'interior', material: mat, glazing: g, color: hex } }, [[kodas, 1]], st))));
  VSP.slice(0, 3).forEach(([sn, hex]) => mk('durys', 'Stumdomos durys', `Stumdomos vidaus durys, ${sn}`, { grupe: 'vidaus', klase: 'stumdomos', spalva: sn, stiklas: 'be stiklo' }, { spalva: hex, parametrai: { kind: 'sliding', material: 'mdf-paint', color: hex } }, [['DUR-07', 1]], ['minimal', 'japandi', 'loft']));
  [['balta', '#f2f1ed'], ['antracitas', '#3a3d41'], ['ruda (medžio imitacija)', '#8a6a46'], ['pilka', '#9a9b9c']].forEach(([sn, hex]) => mk('durys', 'Garažo vartai', `Garažo segmentiniai vartai, ${sn}`, { grupe: 'garažo', klase: 'segmentiniai', spalva: sn }, { spalva: hex, parametrai: { kind: 'garage', material: 'sectional', color: hex } }, [['DUR-08', 1]], ['minimal', 'dark', 'country']));
})();

/* ---------- A3. STOGAI: forma × danga ---------- */
(function stogai() {
  const FORMOS = [['dvišlaitis', 'STO-01', 'gable', 'pitched'], ['keturšlaitis', 'STO-02', 'hip', 'pitched'], ['vienšlaitis', 'STO-03', 'shed', 'pitched'], ['mansardinis (laužtinis)', 'STO-05', 'mansard', 'pitched'], ['plokščias', 'STO-04', 'flat', 'flat'], ['eksploatuojamas plokščias (terasa)', 'STO-06', 'flat-terrace', 'flat']];
  const DANGOS = [
    ['betoninės čerpės, raudonos', 'STD-01', '#8e3b2a', 'pitched', 'concrete-tile', ['classic', 'country']], ['betoninės čerpės, rudos', 'STD-01', '#5b3a2c', 'pitched', 'concrete-tile', ['country', 'farmhouse']], ['betoninės čerpės, grafito', 'STD-01', '#3a3d41', 'pitched', 'concrete-tile', ['minimal', 'dark']],
    ['keraminės čerpės, raudonos', 'STD-02', '#a8452f', 'pitched', 'clay-tile', ['mediterranean', 'classic']], ['keraminės čerpės, juodos angobuotos', 'STD-02', '#26272a', 'pitched', 'clay-tile', ['minimal', 'dark', 'neoclassic']],
    ['falcinė skarda, juoda', 'STD-03', '#2a2c2f', 'both', 'standing-seam', ['minimal', 'dark', 'industrial', 'japandi']], ['falcinė skarda, pilka', 'STD-03', '#6c6f73', 'both', 'standing-seam', ['minimal', 'scandi', 'industrial']], ['falcinė skarda, žalia', 'STD-03', '#3e5a45', 'pitched', 'standing-seam', ['country', 'eco']],
    ['profiliuota skarda, raudona', 'STD-04', '#8e3b2a', 'pitched', 'trapezoid', ['country']], ['profiliuota skarda, grafito', 'STD-04', '#3a3d41', 'both', 'trapezoid', ['industrial', 'minimal']],
    ['bituminės čerpelės, juodos', 'STD-11', '#2d2d2f', 'pitched', 'shingle', ['classic', 'country']], ['bituminės čerpelės, rudos', 'STD-11', '#5b3f2e', 'pitched', 'shingle', ['country', 'farmhouse']],
    ['plieninės čerpės, raudonos', 'STD-12', '#8e3b2a', 'pitched', 'steel-tile', ['country']], ['plieninės čerpės, grafito', 'STD-12', '#3a3d41', 'pitched', 'steel-tile', ['minimal', 'dark']],
    ['prilydoma bituminė danga, pilka', 'STD-05', '#5f6063', 'flat', 'membrane-bitumen', ['industrial', 'minimal']], ['PVC membrana, šviesiai pilka', 'STD-06', '#b9bbbd', 'flat', 'membrane-pvc', ['minimal', 'scandi']],
    ['žalias (augalinis) stogas, sedumas', 'STD-07', '#6c8a52', 'both', 'green-roof', ['eco', 'scandi', 'japandi']],
    ['šiferis be asbesto, pilkas', 'STD-13', '#6e7173', 'pitched', 'fibre-cement', ['country']],
  ];
  FORMOS.forEach(([fn, fk, fgeo, tip]) => DANGOS.forEach(([dn, dk, hex, ok, pat, st]) => {
    if (ok !== 'both' && ok !== tip) return;
    if (fgeo === 'flat-terrace' && pat !== 'membrane-bitumen' && pat !== 'membrane-pvc') return;
    const sud = fgeo === 'flat-terrace' ? [[fk, 1], [dk, 1], ['STD-08', 1]] : [[fk, 1], [dk, 1]];
    mk('stogai', 'Stogas', `${fn[0].toUpperCase() + fn.slice(1)} stogas, ${dn}`, { forma: fn, danga: dn }, { spalva: hex, parametrai: { shape: fgeo, covering: pat, color: hex } }, sud, st, 'Kaina m² stogo (konstrukcija + danga)');
  }));
})();

/* ---------- A4. LAIPTAI ---------- */
(function laiptai() {
  const KONSTR = [['mediniai', 'LAI-01', 'wood', ['scandi', 'country', 'farmhouse', 'eco']], ['gelžbetoniniai su apdaila', 'LAI-02', 'concrete', ['minimal', 'industrial', 'classic']], ['metaliniai su medinėmis pakopomis', 'LAI-03', 'steel-wood', ['loft', 'industrial', 'minimal', 'japandi']]];
  const FORMA = [['tiesūs', 'straight', 1], ['L formos su aikštele', 'L-landing', 1.1], ['L formos su suktinėmis pakopomis', 'L-winder', 1.1], ['U formos', 'U', 1.2], ['sraigtiniai', 'spiral', 1.25], ['laisvai kabantys (konsoliniai)', 'floating', 1.3]];
  const APD = [['ąžuolas', '#b08a5a'], ['uosis', '#c8aa80'], ['riešutas', '#6d4a31'], ['balinta mediena', '#e0d2b8'], ['betonas', '#9a9b9c'], ['akmuo / granitas', '#6e7173']];
  KONSTR.forEach(([kn, kk, km, st]) => FORMA.forEach(([fn, fg, fk]) => APD.forEach(([an, hex]) => {
    if (km === 'wood' && !['ąžuolas', 'uosis', 'riešutas', 'balinta mediena'].includes(an)) return;
    if (km === 'concrete' && !['betonas', 'akmuo / granitas', 'ąžuolas', 'riešutas'].includes(an)) return;
    if (km === 'steel-wood' && !['ąžuolas', 'uosis', 'riešutas'].includes(an)) return;
    if (fg === 'floating' && km !== 'concrete' && km !== 'steel-wood') return;
    mk('laiptai', 'Laiptai', `Laiptai ${kn}, ${fn}, pakopos – ${an}`, { konstrukcija: kn, forma: fn, apdaila: an }, { spalva: hex, parametrai: { type: fg, structure: km, tread: an } }, [[kk, fk]], st, fk !== 1 ? 'Formos koeficientas ' + fk + ' – prielaida – tikslinama' : null);
  })));
})();

/* ---------- A5. TURĖKLAI ---------- */
(function turekliai() {
  const T = [['stiklo (rėmo)', 'glass-frame', 1.0], ['stiklas be rėmo (profilis grindyse)', 'glass-frameless', 1.9], ['vertikalūs strypai', 'vertical-rods', 0.9], ['horizontalūs strypai', 'horizontal-rods', 1.0], ['nerūdijančio plieno lynai', 'cables', 1.2], ['mediniai balustrai', 'wood-balusters', 1.1], ['kalto metalo', 'wrought', 1.5], ['perforuotas lakštas', 'perforated', 1.3]];
  const S = [['juodas', '#232323'], ['antracitas', '#3a3d41'], ['nerūdijantis plienas', '#b7b9bb'], ['ąžuolas', '#b08a5a'], ['balta', '#f2f1ed'], ['bronza', '#8a6a3a']];
  const ST = { 'glass-frame': ['minimal', 'classic'], 'glass-frameless': ['minimal', 'japandi', 'dark'], 'vertical-rods': ['scandi', 'minimal', 'industrial'], 'horizontal-rods': ['industrial', 'loft', 'minimal'], cables: ['coastal', 'industrial', 'minimal'], 'wood-balusters': ['country', 'farmhouse', 'classic'], wrought: ['classic', 'neoclassic', 'mediterranean'], perforated: ['industrial', 'loft', 'dark'] };
  T.forEach(([tn, tk, f]) => S.forEach(([sn, hex]) => {
    if (tk === 'wood-balusters' && !['ąžuolas', 'balta'].includes(sn)) return;
    if (tk === 'wrought' && !['juodas', 'bronza'].includes(sn)) return;
    if (tk === 'cables' && !['nerūdijantis plienas', 'juodas'].includes(sn)) return;
    mk('turekliai', 'Turėklai', `Turėklai ${tn}, ${sn}`, { tipas: tn, medziaga: sn }, { spalva: hex, parametrai: { kind: tk, color: hex } }, [['LAI-04', f]], ST[tk], f !== 1 ? 'Tipo koeficientas ' + f + ' – prielaida – tikslinama' : null);
  }));
})();

/* ---------- A6. VIRTUVĖS ---------- */
(function virtuves() {
  const FAS = [['laminuotas MDP', 'laminate', 0.8, ['minimal', 'country']], ['dažytas MDF, matinis', 'mdf-matt', 1.0, ['scandi', 'minimal', 'japandi']], ['akrilas, blizgus', 'acrylic-gloss', 1.1, ['minimal', 'dark']], ['fanera / ąžuolo lukštas', 'veneer', 1.2, ['japandi', 'warm', 'scandi']], ['„Shaker“ (rėminis) dažytas', 'shaker', 1.3, ['classic', 'farmhouse', 'neoclassic', 'country']], ['masyvo ąžuolas', 'solid-oak', 1.6, ['country', 'classic', 'eco']], ['„Fenix“ nesibraižantis matinis', 'fenix', 1.5, ['minimal', 'dark', 'japandi']], ['betono imitacija', 'concrete-look', 1.2, ['industrial', 'loft', 'dark']]];
  const SP = [['balta', '#f2f1ed'], ['šviesiai pilka', '#b9bbbd'], ['grafito', '#3a3d41'], ['šalavijų žalia', '#8a9a7a'], ['šviesus ąžuolas', '#c9a679'], ['tamsiai mėlyna', '#2f3f57']];
  const TOP = [['laminuotas stalviršis', 'laminate', 1.0], ['kvarcinis akmuo', 'quartz', 2.2], ['natūralus granitas', 'granite', 2.4], ['ąžuolo masyvas', 'oak', 1.7], ['nerūdijantis plienas', 'steel', 2.0], ['mikrocementas / betonas', 'concrete', 1.8]];
  const PL = [['tiesi', 'straight'], ['L formos', 'L'], ['U formos', 'U'], ['dviejų eilių (galera)', 'galley'], ['su sala', 'island'], ['su pusiasale', 'peninsula']];
  const palette = { laminate: ['balta', 'šviesus ąžuolas', 'grafito'], 'mdf-matt': ['balta', 'šviesiai pilka', 'šalavijų žalia', 'tamsiai mėlyna', 'grafito'], 'acrylic-gloss': ['balta', 'grafito', 'šviesiai pilka'], veneer: ['šviesus ąžuolas'], shaker: ['balta', 'šalavijų žalia', 'tamsiai mėlyna', 'šviesiai pilka'], 'solid-oak': ['šviesus ąžuolas'], fenix: ['grafito', 'balta', 'šalavijų žalia'], 'concrete-look': ['šviesiai pilka', 'grafito'] };
  const hexOf = Object.fromEntries(SP);
  const TOPMAP = { laminate: ['laminuotas stalviršis', 'ąžuolo masyvas'], 'mdf-matt': ['kvarcinis akmuo', 'ąžuolo masyvas', 'laminuotas stalviršis'], 'acrylic-gloss': ['kvarcinis akmuo', 'natūralus granitas'], veneer: ['kvarcinis akmuo', 'ąžuolo masyvas'], shaker: ['kvarcinis akmuo', 'natūralus granitas', 'ąžuolo masyvas'], 'solid-oak': ['natūralus granitas', 'ąžuolo masyvas'], fenix: ['kvarcinis akmuo', 'mikrocementas / betonas', 'nerūdijantis plienas'], 'concrete-look': ['mikrocementas / betonas', 'nerūdijantis plienas', 'kvarcinis akmuo'] };
  FAS.forEach(([fn, fk, ff, st]) => palette[fk].forEach((sn) => TOPMAP[fk].forEach((tn) => {
    const top = TOP.find((t) => t[0] === tn);
    PL.forEach(([pn, pk]) => {
      if (pk === 'island' && !['mdf-matt', 'shaker', 'fenix', 'veneer'].includes(fk)) return;
      if (pk === 'peninsula' && !['laminate', 'mdf-matt', 'shaker'].includes(fk)) return;
      if (pk === 'galley' && !['laminate', 'acrylic-gloss', 'concrete-look'].includes(fk)) return;
      const sud = [['VIR-01', ff], ['VIR-02', top[2]]];
      mk('virtuves', 'Virtuvės baldai', `Virtuvė ${pn}, fasadai – ${fn}, ${sn}; stalviršis – ${tn}`, { planas: pn, fasadas: fn, spalva: sn, stalviršis: tn }, { spalva: hexOf[sn], parametrai: { layout: pk, front: fk, worktop: top[1], color: hexOf[sn] } }, sud, st, 'Kaina eilės metrui (be technikos); fasado ir stalviršio koeficientai – prielaida – tikslinama' + (pk === 'island' ? '; sala (VIR-04) – atskira kainyno pozicija, neįskaičiuota' : ''));
    });
  })));
})();

/* ---------- A7. VONIOS ---------- */
(function vonios() {
  const DUSAS = [['dušo zona su stikline sienele', 'walk-in', ['VON-03', 1]], ['dušo zona „walk-in“ be durų, juodu rėmu', 'walk-in-black', ['VON-03', 1]], ['vonia su maišytuvu', 'bath', ['VON-04', 1]], ['laisvai pastatoma vonia', 'freestanding', ['VON-04', 1.8]], ['dušas + vonia (abu)', 'both', null]];
  const PRAUS = [['praustuvas su spintele', 'vanity', 'VON-02', 1], ['aukšta spintelė + praustuvas', 'tall', 'VON-22', 1]];
  const ARM = [['chromas', '#c9cacc'], ['juoda matinė', '#232323'], ['šlifuotas auksas', '#c8a24a'], ['šlifuotas nikelis', '#a9abae'], ['bronza', '#8a6a3a']];
  const WC = [['pakabinamas unitazas su rėmu', 'wall-hung', 'VON-01', 1], ['pakabinamas unitazas + bidė', 'wall-hung-bidet', 'VON-01', 1]];
  const ST = { chromas: ['minimal', 'classic', 'scandi'], 'juoda matinė': ['industrial', 'dark', 'minimal', 'loft'], 'šlifuotas auksas': ['neoclassic', 'classic', 'dark'], 'šlifuotas nikelis': ['minimal', 'scandi', 'japandi'], bronza: ['classic', 'country', 'farmhouse'] };
  DUSAS.forEach(([dn, dk, dsud]) => PRAUS.forEach(([pn, pk, pc, pf]) => ARM.forEach(([an, hex]) => WC.forEach(([wn, wk, wc, wf]) => {
    const sud = [[wc, wf], [pc, pf]];
    if (dsud) sud.push(dsud); else { sud.push(['VON-03', 1], ['VON-04', 1]); }
    if (wk === 'wall-hung-bidet') sud.push(['VON-21', 1]);
    if (dk === 'walk-in-black' && an !== 'juoda matinė') return;
    if (dk === 'freestanding' && !['juoda matinė', 'šlifuotas auksas', 'chromas', 'bronza'].includes(an)) return;
    mk('vonios', 'Vonios įranga', `Vonios komplektas: ${wn}; ${pn}; ${dn}; armatūra – ${an}`, { unitazas: wn, praustuvas: pn, dusas: dn, armatura: an }, { spalva: hex, parametrai: { wc: wk, basin: pk, shower: dk, tapColor: hex } }, sud, ST[an], 'Komplektas be plytelių ir hidroizoliacijos' + (dk === 'freestanding' ? '; laisvai pastatomos vonios koeficientas 1,8 – prielaida – tikslinama' : ''));
  }))));
})();

/* ---------- A8. LUBOS (nauji procedūriniai; esamos medžiagos – B dalyje) ---------- */
(function lubos() {
  const V = [
    ['gipso kartono, dažytos baltai', 'gk-white', '#f6f1e8', [['LUB-01', 1]], ['minimal', 'scandi', 'classic']], ['gipso kartono su šešėline siūle', 'gk-shadow-gap', '#f3efe6', [['LUB-01', 1.15]], ['minimal', 'japandi']], ['gipso kartono daugiapakopės su LED juostomis', 'gk-coffer-led', '#f6f1e8', [['LUB-01', 1.5]], ['neoclassic', 'classic', 'warm']],
    ['įtempiamos, matinės baltos', 'stretch-matt', '#f4f4f2', [['LUB-02', 1]], ['minimal']], ['įtempiamos, satino', 'stretch-satin', '#eeeeea', [['LUB-02', 1.1]], ['minimal', 'neoclassic']], ['įtempiamos, blizgios juodos', 'stretch-gloss-black', '#1c1c1e', [['LUB-02', 1.3]], ['dark', 'neoclassic']],
    ['medinės dailylentės, pušis', 'wood-pine', '#d6b273', [['LUB-03', 1]], ['country', 'farmhouse', 'scandi']], ['medinės dailylentės, balintos', 'wood-white', '#e8dfcf', [['LUB-03', 1.05]], ['scandi', 'coastal', 'japandi']], ['medinės dailylentės, tamsios', 'wood-dark', '#4b3324', [['LUB-03', 1.2]], ['dark', 'country', 'loft']],
    ['kasetinės (moduliai 60×60)', 'tiles-60', '#f2f2ef', [['LUB-01', 0.9]], ['minimal', 'industrial']], ['atviras betonas', 'concrete', '#9a9b9c', [['LUB-01', 0.8]], ['industrial', 'loft', 'minimal']],
    ['su ekspozicinėmis medinėmis sijomis', 'beams', '#e8dfcf', [['LUB-01', 1], ['LUB-03', 0.35]], ['country', 'farmhouse', 'eco', 'loft']], ['akustinės lamelių plokštės', 'acoustic-slats', '#b08a5a', [['LUB-03', 1.4]], ['japandi', 'warm', 'minimal']], ['kesoninės su moldingais', 'coffered', '#f6f1e8', [['LUB-01', 1.7]], ['classic', 'neoclassic']],
  ];
  V.forEach(([n, pk, hex, sud, st]) => mk('lubos', 'Lubos', 'Lubos – ' + n, { sprendimas: n }, { gen: 'medziaga', spalva: hex, paviršius: pk, parametrai: { pattern: pk } }, sud, st, sud.some(([, f]) => f !== 1) ? 'Artimiausias kainyno kodas × koeficientas – prielaida – tikslinama' : null));
})();

/* ---------- A9. APLINKA: tvoros, vartai, pavėsinės ---------- */
(function aplinka() {
  const TV = [['medinė horizontali (lentos)', 'wood-horizontal', 1.2, '#b08a5a', ['scandi', 'japandi', 'eco', 'country']], ['medinė vertikali (lentos)', 'wood-vertical', 1.0, '#a8784a', ['country', 'farmhouse', 'scandi']], ['profiliuotos skardos', 'steel-sheet', 0.8, '#6c6f73', ['industrial']], ['tinklinė (3D sekcijos)', 'wire-mesh', 0.7, '#3a3d41', ['minimal', 'industrial']], ['metaliniai štaketai', 'steel-pickets', 1.3, '#232323', ['classic', 'neoclassic', 'minimal']], ['betoninės sekcijos', 'concrete', 1.6, '#9a9b9c', ['industrial', 'minimal']], ['medinė su betoniniais stulpais', 'wood-concrete', 1.8, '#9a8a70', ['dark', 'minimal']], ['gabionai', 'gabion', 2.4, '#7c7a72', ['industrial', 'eco', 'mediterranean']]];
  const TC = [['natūrali / lazūra', null], ['juoda', '#232323'], ['balta', '#f2f1ed'], ['antracitas', '#3a3d41']];
  TV.forEach(([n, k, f, hex, st]) => TC.forEach(([cn, ch]) => {
    if ((k === 'gabion') && cn !== 'natūrali / lazūra') return;
    if ((k === 'concrete') && !['natūrali / lazūra', 'balta'].includes(cn)) return;
    mk('aplinka', 'Tvora', `Tvora ${n}, ${cn === 'natūrali / lazūra' ? (['steel-sheet', 'wire-mesh', 'steel-pickets'].includes(k) ? 'cinkuota' : 'natūrali') : cn}`, { elementas: 'tvora', tipas: n, spalva: cn }, { gen: 'garden', spalva: ch || hex, paviršius: k, parametrai: { kind: 'fence', style: k } }, [['APL-01', f]], st, f !== 1 ? 'Tipo koeficientas ' + f + ' – prielaida – tikslinama' : null);
  }));
  [['stumdomi su automatika, juodi', '#232323', 'sliding-black'], ['stumdomi su automatika, antracito', '#3a3d41', 'sliding-anthracite'], ['stumdomi su automatika, medinės apdailos', '#a8784a', 'sliding-wood'], ['dvivėriai su automatika, juodi', '#232323', 'swing-black'], ['dvivėriai su automatika, kalto metalo', '#2a2a2a', 'swing-wrought'], ['dvivėriai su automatika, medinės apdailos', '#8a6a46', 'swing-wood']].forEach(([n, hex, k]) => mk('aplinka', 'Vartai', 'Įvažiavimo vartai ' + n, { elementas: 'vartai', tipas: n }, { gen: 'garden', spalva: hex, paviršius: k, parametrai: { kind: 'gate', style: k } }, [['APL-02', 1]], ['minimal', 'dark', 'classic']));
  [['pavėsinė', 'APL-10', 'gazebo'], ['pergolė', 'APL-47', 'pergola']].forEach(([n, kodas, k]) => [['medinė natūrali', '#b08a5a'], ['medinė balta', '#f2f1ed'], ['medinė tamsi', '#4b3324'], ['aliuminio antracito', '#3a3d41']].forEach(([cn, hex]) => mk('aplinka', 'Lauko statinys', `${n[0].toUpperCase() + n.slice(1)}, ${cn}`, { elementas: n, spalva: cn }, { gen: 'garden', spalva: hex, paviršius: k, parametrai: { kind: k } }, [[kodas, 1]], ['scandi', 'country', 'coastal', 'minimal'])));
})();

/* ---------- B. NUORODOS Į ESAMAS MEDŽIAGAS (data/materials) ---------- */
(function medziagos() {
  const SLOT = { floor: 'grindys', 'wall.in': 'sienos', ceiling: 'lubos', facade: 'fasadai', 'roof.cover': 'stogai', paving: 'aplinka', deck: 'aplinka', lawn: 'aplinka', worktop: 'virtuves' };
  /* stilius pagal paletes: MAT id → PAL-*.json stiliai (PACK-* pagal atitikmenis) */
  const PACKSTYLE = { skandinaviskas: 'scandi', 'modernus-minimalistinis': 'minimal', 'modernus-klasikinis': 'neoclassic', industrinis: 'industrial', japandi: 'japandi', kaimo: 'country', 'siuolaikinis-tamsus': 'dark', vidurzemio: 'mediterranean' };
  const stilius = {};
  fs.readdirSync(path.join(R, 'data/palettes')).filter((f) => f.endsWith('.json')).forEach((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(R, 'data/palettes', f), 'utf8'));
    const key = j.kind === 'style' ? j.style : PACKSTYLE[j.pack];
    if (!key) return;
    (JSON.stringify(j).match(/MAT-[A-Za-z0-9-]+/g) || []).forEach((id) => { (stilius[id] = stilius[id] || new Set()).add(key); });
  });
  MD.materials.forEach((m) => {
    if (m.shop || !m.build || !m.build.price || !m.slots || !m.slots.length) return;
    const kat = SLOT[m.slots[0]] || SLOT[m.slots.find((s) => SLOT[s])];
    if (!kat) return;
    const code = m.build.price.code, mult = m.build.price.mult;
    if (!PB.get(code)) return;
    const rec = mk(kat, m.group || m.slots[0], m.name, { medziaga: m.id, lizdai: m.slots }, { gen: 'medziaga', medziaga: m.id, spalva: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : null, pbr: m.pbr && m.pbr.set ? m.pbr.set : null, paviršius: (m.pattern && m.pattern.type) || (m.pbr && m.pbr.tex) || 'plain' }, [[code, mult]], Array.from(stilius[m.id] || []).sort(), 'Esama medžiaga ' + m.id + ' (kaina iš medžiagos build.price)');
    rec.vizualas.paviršius = String(rec.vizualas.paviršius);
  });
})();

/* ---------- lygiai (tercilės kategorijoje ir mato vienete), įrašymas ---------- */
function lygiai(recs) {
  const g = {};
  recs.forEach((r) => (g[r.kategorija + '|' + r.kaina.vienetas] = g[r.kategorija + '|' + r.kaina.vienetas] || []).push(r));
  Object.values(g).forEach((a) => {
    const f = L.lygiuFunkcija(a.map((r) => r.kaina.eur));
    a.forEach((r) => (r.kainosLygis = f(r.kaina.eur)));
  });
}
function sukurk() {
  lygiai(visi);
  const kat = {};
  visi.forEach((r) => (kat[r.kategorija] = kat[r.kategorija] || []).push(r));
  const out = {};
  Object.keys(kat).sort().forEach((k) => {
    const ids = new Set(); const a = kat[k].filter((r) => (ids.has(r.id) ? false : (ids.add(r.id), true))).sort((x, y) => (x.id < y.id ? -1 : 1));
    out[k] = L.serializuok({ versija: 1, kategorija: k, irasai: a });
  });
  return out;
}
module.exports = { sukurk, visi };
if (require.main === module) {
  const out = sukurk();
  const schema = JSON.parse(fs.readFileSync(path.join(OUT, 'schema.json'), 'utf8'));
  let klaidos = 0, pasenes = 0;
  Object.keys(out).forEach((k) => {
    const e = validate(schema, JSON.parse(out[k]));
    if (e.length) { klaidos += e.length; console.error(k + ': ' + e.slice(0, 3).join(' | ')); }
    const f = path.join(OUT, k + '-variantai.json');
    if (process.argv.includes('--check')) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== out[k]) { pasenes++; console.error('pasenęs: ' + path.relative(R, f)); } } else fs.writeFileSync(f, out[k]);
  });
  if (!process.argv.includes('--check')) L.rasykIndeksa(OUT);
  console.log('Variantai: ' + Object.keys(out).map((k) => k + ' ' + JSON.parse(out[k]).irasai.length).join(', ') + '; schemos klaidų ' + klaidos);
  process.exit(klaidos || pasenes ? 1 : 0);
}
