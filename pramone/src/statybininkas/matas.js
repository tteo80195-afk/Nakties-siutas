// Vieno elemento matavimas pagal SANDARA v1.1: vienetai, ilgis, plotas, tūris, masė.
import { plotasSuSkylem, perimetras, ilgis } from './geom.js';
import { profilis, RO_PLIENO } from './profiliai.js';

const DIAKR = { ą: 'a', č: 'c', ę: 'e', ė: 'e', į: 'i', š: 's', ų: 'u', ū: 'u', ž: 'z' };
/** Raktas be lietuviškų ženklų ir didžiųjų – paskirtims ir medžiagoms lyginti. */
export const raktas = (s) => String(s ?? '').toLowerCase().replace(/[ąčęėįšųūž]/g, (c) => DIAKR[c]);

const mKes = new Map();
/** Medžiaga → klasė skaičiavimui. */
export function medziaga(m) {
  if (mKes.has(m)) return mKes.get(m);
  const s = raktas(m); let k = 'kita', klase = null, x;
  if (/plienbeton|composite|kompozit.*c\d/.test(s)) k = 'betonas';
  else if (/^kompozit/.test(s)) k = 'aliuminis'; // kompozito plokštės – fasado apkala
  else if (/stikl/.test(s) && !/vata|pluost/.test(s)) k = 'stiklas';
  else if (/beton|gelzb|^gb|mikropol/.test(s)) k = 'betonas';
  else if (/plien|metal|skard|s235|s275|s355|s420|s460/.test(s)) k = 'plienas';
  else if (/alium/.test(s)) k = 'aliuminis';
  else if (/klij|gl\d|clt|klt|medi|egl|pus|drebul|kedr|termo|azuol|rast|degint/.test(s)) k = 'mediena';
  else if (/mur|plyt|blok|silikat|keramz/.test(s)) k = 'muras';
  else if (/gips|gkp|gk/.test(s)) k = 'gipsas';
  if (k === 'betonas') { x = s.match(/c(\d\d)/); klase = x ? 'C' + x[1] : null; }
  if (k === 'plienas') { x = s.match(/s(235|275|355|420|460)/); klase = x ? 'S' + x[1] : null; }
  const r = { rusis: k, klase }; mKes.set(m, r); return r;
}

/** Apvalus skerspjūvis: gręžtinis polis be profilio arba tipo modulio nurodytas apvalus elementas su lygiomis kraštinėmis. */
export const apvalus = (el) => !el.profilis && !el.kontura && el.dydis && Math.abs(el.dydis[0] - el.dydis[1]) < 1e-6 && (el.rusis === 'polis' || (el.rusis === 'kolona' && !!el.meta?.vaizdui?.apvalus));
/** Erdvinio daugiakampio plotas. */
export const plotas3 = (t) => { let x = 0, y = 0, z = 0; for (let i = 0; i < t.length; i++) { const a = t[i], b = t[(i + 1) % t.length]; x += a[1] * b[2] - a[2] * b[1]; y += a[2] * b[0] - a[0] * b[2]; z += a[0] * b[1] - a[1] * b[0]; } return Math.hypot(x, y, z) / 2; };
/** → { n, L, A, V, kg, P, prielaida? } VISIEMS pakartojimams kartu (n – vienetai). A – plokštės plotas arba šoninis plotas, P – perimetras. */
export function matuok(el) {
  const n = Array.isArray(el.kartoti) ? el.kartoti.length : 1;
  const [dx, dy, dz] = el.dydis || [0, 0, 0], md = medziaga(el.medz);
  let L = 0, A = 0, V = 0, kg = null, P = 0, prielaida = null, pr = el.profilis ? profilis(el.profilis) : null;
  if (el.kontura && el.kontura.length > 2) {
    A = plotasSuSkylem(el.kontura, el.skyles); const t = el.storis ?? dz ?? 0; V = A * t; L = perimetras(el.kontura); P = L + (el.skyles || []).reduce((s, h) => s + perimetras(h), 0);
    if (['siena', 'pertvara'].includes(el.rusis) && t > 1) A = P / 2 * t; // stačia siena, aprašyta plano kontūru (pvz., apvali šerdis): vienos pusės plotas, ne pėdsakas plane
  } else if (el.plokstuma && el.plokstuma.length > 2) { // pakreiptas daugiakampis: tikrasis plotas
    A = plotas3(el.plokstuma); V = A * (el.storis || 0.1); L = ilgis([...el.plokstuma, el.plokstuma[0]]); P = L;
  } else if (el.kelias && el.kelias.length > 1) {
    L = ilgis(el.kelias);
    if (pr) { V = pr.A * 1e-6 * L; P = pr.U / 1000; A = P * L; }
    else { V = (dx || 0) * (dy || 0) * L; A = (dx || 0) * L; P = 2 * ((dx || 0) + (dy || 0)); }
  } else {
    L = ['kolona', 'polis', 'liftas'].includes(el.rusis) ? dz : Math.max(dx, dy); // ilgis plane arba aukštis
    if (pr) { V = pr.A * 1e-6 * L; P = pr.U / 1000; A = P * L; }
    else { V = dx * dy * dz; P = 2 * (dx + dy); A = ['kolona', 'polis'].includes(el.rusis) ? P * dz : ['siena', 'pertvara', 'langas', 'durys', 'vartai'].includes(el.rusis) ? Math.max(dx, dy) * dz : dx * dy; }
  }
  if (el.rusis === 'laiptai' && !el.kontura && !el.kelias && dz > 0) { // dydis – laiptinės gabaritas, ne betono tūris
    const a = Math.max(1, Math.round(dz / 3.4)); A = dx * dy * a; V = A * 0.21; prielaida = 'laiptatakių ir aikštelių tūris – 0,21 m³ iš 1 m² laiptinės plano kiekvienam 3,4 m aukščiui';
  }
  if (apvalus(el)) { V *= Math.PI / 4; P *= Math.PI / 4; A *= Math.PI / 4; }
  if (el.profilis && !pr) prielaida = `nežinomas profilis „${el.profilis}“`;
  if (md.rusis === 'plienas') {
    if (pr && pr.kgM) kg = pr.kgM * L;
    else if (el.meta?.kg > 0) kg = el.meta.kg;
    else if (el.meta?.kgM > 0) kg = el.meta.kgM * L;
    else { // plieninis elementas be profilio: tuščiaviduris stačiakampis, sienelė b/30, ne mažiau 6 mm
      const kr = el.kelias ? [dx, dy] : ['kolona'].includes(el.rusis) ? [dx, dy] : [Math.min(dx, dy), dz]; const b = Math.min(kr[0] || 0.1, kr[1] || 0.1), t = Math.max(0.006, b / 30);
      if (el.rusis === 'laiptai') { kg = dx * dy * Math.max(1, Math.round(dz / 3.4)) * 90; prielaida = 'plieniniai laiptai – 90 kg iš 1 m² plano'; }
      else if (el.kontura || el.plokstuma) kg = V * RO_PLIENO; else { kg = Math.min(V / Math.max(L, 1e-9), 2 * (kr[0] + kr[1]) * t) * L * RO_PLIENO; prielaida = prielaida || 'plieno profilis nenurodytas – imta tuščiavidurė dėžė, sienelė b/30 (≥ 6 mm)'; }
    }
  }
  return { n, L: L * n, A: A * n, V: V * n, kg: kg == null ? null : kg * n, P, vieno: { L, A, V, kg }, md, pr, prielaida };
}
/** Surenkama (kiaurymėta ar TT) perdangos plokštė – taip pat atpažįstama sąmatoje, žiniaraščiuose ir mazguose. */
export const surenkama = (e) => e.rusis === 'perdanga' && /kiaurym|surenk|hollow|tt-|\btt\b/.test(raktas(e.medz) + ' ' + raktas(e.meta?.rusis || e.meta?.tipas || e.meta?.paskirtis || ''));
/** Išnaudojimas procentais: vos viršyta riba rodoma su dešimtąja, kad „100 %“ neatrodytų telpantis. */
export const procentai = (x) => { const p = x * 100; return p > 100 && p < 100.5 ? (Math.ceil(p * 10) / 10).toFixed(1).replace('.', ',') : Math.round(p).toLocaleString('lt-LT'); };
