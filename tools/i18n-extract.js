#!/usr/bin/env node
/* Ištraukia sąsajos tekstus vertimui.
   Naudojimas: node tools/i18n-extract.js [kalba] > app/js/i18n-<kalba>.js
   Sukuria žodyno ruošinį: { 'Lietuviškas tekstas': '' }. Esami vertimai iš app/js/i18n-<kalba>.js išsaugomi.
   Tekstai renkami iš index.html ir js/*.js: tarp HTML žymų, title/placeholder/aria-label
   reikšmės ir kabutėse esančios eilutės, kuriose yra raidžių (be kodo identifikatorių). */
const fs = require('fs');
const path = require('path');
const app = path.join(__dirname, '..', 'app');
const lang = process.argv[2] || 'en';
const out = new Map();
const LT = /[A-Za-ząčęėįšųūžĄČĘĖĮŠŲŪŽ]/;
const add = (s, where) => {
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length < 2 || !LT.test(s) || /^[\w.-]+$/.test(s) && !/[ąčęėįšųūž]/i.test(s) && s === s.toLowerCase()) return;
  if (/^(https?:|data:|#|\.|\/)/.test(s) || /[{}=;]|=>|\(\)/.test(s)) return;
  if (!out.has(s)) out.set(s, where);
};
function scanHTML(txt, where) {
  txt.replace(/>([^<>]+)</g, (m, t) => { t.split(/\$\{[^}]*\}/).forEach((x) => add(x, where)); return m; });
  txt.replace(/(?:title|placeholder|aria-label)="([^"$]+)"/g, (m, t) => { add(t, where); return m; });
}
scanHTML(fs.readFileSync(path.join(app, 'index.html'), 'utf8'), 'index.html');
for (const f of fs.readdirSync(path.join(app, 'js'))) {
  if (!f.endsWith('.js') || f.startsWith('i18n')) continue;
  const src = fs.readFileSync(path.join(app, 'js', f), 'utf8');
  // šablonų eilutės → HTML dalys
  src.replace(/`([^`]*)`/g, (m, t) => { scanHTML('>' + t + '<', f); return m; });
  // paprastos eilutės su lietuviškomis raidėmis arba tarpu (žmonėms skirti tekstai)
  src.replace(/'((?:[^'\\\n]|\\.)*)'/g, (m, t) => { if (/[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/.test(t) || / /.test(t) && /^[A-ZĄČĘĖĮŠŲŪŽ]/.test(t)) add(t.replace(/\\'/g, "'"), f); return m; });
}
let old = {};
const file = path.join(app, 'js', 'i18n-' + lang + '.js');
if (fs.existsSync(file)) {
  const w = { N: { I18N: {} } };
  new Function('window', fs.readFileSync(file, 'utf8'))(w);
  old = w.N.I18N[lang] || {};
}
const keys = [...out.keys()].sort((a, b) => a.localeCompare(b, 'lt'));
const lines = keys.map((k) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(old[k] || '') + ',');
process.stdout.write(`/* Žodynas: ${lang}. Sugeneruota tools/i18n-extract.js (${keys.length} tekstai). Tuščias vertimas = rodomas lietuviškas tekstas. */
(function () {
  const N = (window.N = window.N || {});
  N.I18N = N.I18N || {};
  const d = {
${lines.join('\n')}
  };
  for (const k in d) if (!d[k]) delete d[k];
  N.I18N[${JSON.stringify(lang)}] = d;
})();
`);
console.error('tekstų:', keys.length, 'išversta:', keys.filter((k) => old[k]).length);
