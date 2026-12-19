/* E3.3 / E3.4 (P, KELIONE 4): papildomi plano įrankiai be didelių plan2d.js / app.js pakeitimų.
   N.PlanExt.tool(id, { name, ic, key?, after?, panel(app) → HTML, down(plan, w, e) → true, preview?(plan, p, li, s) → SVG })
     – įrankis atsiranda plano įrankių juostoje (STEP_TOOLS.plan; abiejose versijose), skydelyje – jo panel().
   N.PlanExt.layer(id, (plan, p, li, s) → SVG) – plano sluoksnis (piešiamas po normų sluoksnio, prieš matmenis).
   Kabliukai (po vieną eilutę): app.js – TOOLS / STEP_TOOLS atidavimas ir renderPanel; plan2d.js – down(), render(), hit()
   (SVG elementas data-k="x" data-kind="<rūšis>" data-id → pažymėjimas { kind, id }). */
(function () {
  const N = window.N;
  if (!N) return;
  const X = (N.PlanExt = N.PlanExt || {});
  X.tools = X.tools || {};
  X.layers = X.layers || [];
  /** Įrankio registracija (įdedamas į plano įrankių juostą po „after“ arba gale, po skyriklio). */
  X.tool = function (id, def) {
    X.tools[id] = def;
    const T = X.TOOLS, S = X.STEP_TOOLS;
    if (T) T[id] = { name: def.name, key: def.key || '', ic: def.ic };
    if (S && S.plan && !S.plan.includes(id)) {
      const i = def.after ? S.plan.indexOf(def.after) : -1;
      if (i >= 0) S.plan.splice(i + 1, 0, id); else S.plan.push('|', id);
    }
    if (N.App && N.App.p && N.App.renderDock) try { N.App.renderDock(); } catch (e) { /* dar neparuošta */ }
    return X;
  };
  X.has = (t) => !!(t && X.tools[t]);
  X.panel = (app) => {
    const d = X.tools[app.plan.tool];
    try { return d && d.panel ? d.panel(app) : ''; } catch (e) { console.error('PlanExt panel', e); return ''; }
  };
  /** plan2d down(): grąžina true, jei paspaudimą apdorojo papildomas įrankis. */
  X.down = (plan, t, w, e) => {
    const d = X.tools[t];
    if (!d || !d.down) return false;
    try { d.down(plan, w, e); } catch (err) { console.error('PlanExt ' + t, err); }
    return true;
  };
  X.layer = function (id, fn) {
    const i = X.layers.findIndex((l) => l.id === id);
    if (i >= 0) X.layers[i] = { id, fn }; else X.layers.push({ id, fn });
    return X;
  };
  /** plan2d render(): visų sluoksnių ir aktyvaus įrankio peržiūros SVG (pasaulio koordinatėmis, cm). */
  X.draw = (plan, p, li, s) => {
    let o = '';
    for (const l of X.layers) { try { o += l.fn(plan, p, li, s) || ''; } catch (e) { console.error('PlanExt sluoksnis ' + l.id, e); } }
    const d = X.tools[plan.tool];
    if (d && d.preview && plan.cursor) { try { o += d.preview(plan, p, li, s) || ''; } catch (e) { console.error('PlanExt peržiūra', e); } }
    return o;
  };
  // peržiūra seka žymeklį (plan2d move() perpiešia tik savo įrankiams)
  const hookMove = () => {
    const A = N.App, svg = A && A.plan && A.plan.svg;
    if (!svg || svg._pextMove) return;
    svg._pextMove = true;
    svg.addEventListener('pointermove', () => { const d = X.tools[A.plan.tool]; if (d && d.preview) A.plan.renderSoon(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookMove); else hookMove();
  setTimeout(hookMove, 0);
})();
