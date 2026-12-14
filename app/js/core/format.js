/* ARCHITEKTURA-v2 E1 / T33 (agentas S2). Vienas pinigų ir trukmės formatas.
   N.Core.money(v, ctx): ctx 'doc' (numatyta) – € (sąmata, kainos, PDF, XLSX, pasiūlymai); 'game' – T (tereriai: tik statybų žaidimo
   balansas – piniginė ir mokėjimai). ctx gali būti objektas {ctx: 'doc'|'game', markup: %} – statybininko antkainis perduodamas
   aiškiai (globalių formatuotojų nekeičiame). Apvalinama tik čia, rodant: kiekiai ir sumos skaičiuojami pilnu tikslumu.
   ctx.dec – skaitmenų po kablelio skaičius (numatyta 0 – sveiki eurai, T33 santraukos sumos); N.Core.money2(v) – dokumentų eilutėms (2 skaitmenys).
   N.Core.months(m) – T41: mėnesiai visada su 1 skaitmeniu po kablelio (14 → „14,0“).
   Kraunamas prieš model.js; N.LOCALE skaitomas kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});
  const grp = (v, dec) => (dec ? (Math.abs(+v || 0) < 0.5 / Math.pow(10, dec) ? 0 : +v).toLocaleString(N.LOCALE, { minimumFractionDigits: dec, maximumFractionDigits: dec }) : Math.round(v).toLocaleString(N.LOCALE)).replace(/ /g, ' ');
  C.money = (v, ctx) => {
    const o = ctx && typeof ctx === 'object' ? ctx : { ctx: ctx || 'doc' };
    const mk = +o.markup || 0;
    const x = mk ? v * (1 + mk / 100) : v;
    return grp(x, o.dec) + (o.ctx === 'game' ? ' T' : ' €');
  };
  /** TK-403: dokumentų eilučių sumos – visada 2 skaitmenys po kablelio (1 234,50 €), kad eilučių suma sutaptų su „Iš viso“. */
  C.money2 = (v) => C.money(v, { ctx: 'doc', dec: 2 });
  /** Tas pats skaičius be „€“ (lentelių stulpeliams, kurių antraštėje jau yra „€“). */
  C.num2 = (v) => grp(v, 2);
  C.months = (m) => Math.max(0.5, Math.round(m * 10) / 10).toLocaleString(N.LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
})();
