// Kadrai: node scripts/kadrai.mjs <tipas> [sablonas|visi] [is-lauko,aukstas,…|visi] [--vakaras] [--ekranas=390x844] [--param='{"aukstai":40}'] [--aukstas=id] [--dpr=1] [--puslapis] [--nebekurti] [--aplinka=id]
import { createRequire } from 'node:module';
import { mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
import { surink } from './surink.mjs';
const S = join(dirname(fileURLToPath(import.meta.url)), '..');
export async function narsykle() {
  let pw; for (const b of [import.meta.url, '/opt/node22/lib/node_modules/x.js', '/usr/local/lib/node_modules_global/lib/node_modules/x.js']) try { pw = createRequire(b)('playwright'); break; } catch { /* kitas kelias */ }
  if (!pw) pw = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
  return pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
}
export async function puslapis(b, { plotis = 1440, aukstis = 900, dpr = 1, failas = join(S, 'dist', 'pramone.html'), lietimas = plotis < 700, be = '' } = {}) {
  const c = await b.newContext({ viewport: { width: plotis, height: aukstis }, deviceScaleFactor: dpr, hasTouch: lietimas, isMobile: lietimas, locale: 'lt-LT' }), p = await c.newPage();
  p.klaidos = []; p.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver|swiftshader/i.test(m.text()))) p.klaidos.push(`${m.type()}: ${m.text()}`); }); p.on('pageerror', (e) => p.klaidos.push(`pageerror: ${e.message}`));
  await p.goto(`${pathToFileURL(failas)}?kadrai=1${be}`); await p.waitForFunction(() => window.PRAMONE, null, { timeout: 30000 }); return p;
}
const kad = (p, f, tik3d) => (tik3d ? p.locator('.st canvas').screenshot({ path: f }) : p.screenshot({ path: f }));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), v = a.filter((x) => !x.startsWith('--')), o = Object.fromEntries(a.filter((x) => x.startsWith('--')).map((x) => { const [k, ...r] = x.slice(2).split('='); return [k, r.join('=') || true]; }));
  const isv = join(S, 'kadrai', 'laikini'); mkdirSync(isv, { recursive: true }); const f = join(S, 'dist', `kadrai-${process.pid}.html`);
  const failas = o.nebekurti && existsSync(join(S, 'dist', 'pramone.html')) ? join(S, 'dist', 'pramone.html') : (await surink({ isvestis: f, suglausti: false })).isvestis;
  const [w, hh] = String(o.ekranas || '1440x900').split('x').map(Number), b = await narsykle();
  try {
    const p = await puslapis(b, { plotis: w, aukstis: hh, dpr: +o.dpr || 1, failas }), T = await p.evaluate(() => PRAMONE.tipai());
    if (!v[0]) { await kad(p, join(isv, `pradinis-${w}.png`)); console.log(`kadrai/laikini/pradinis-${w}.png`); console.log('Tipai:', T.map((t) => `${t.id} (${t.sablonai.join(', ')})`).join('; ')); }
    for (const t of T.filter((q) => q.id === v[0])) for (const s of !v[1] ? t.sablonai.slice(0, 1) : v[1] === 'visi' ? t.sablonai : v[1].split(',')) {
      const m = await p.evaluate(([t, s, o]) => { try { return PRAMONE.atidaryk(t, s, o); } catch (e) { return { klaida: e.stack }; } }, [t.id, s, { laikas: o.vakaras ? 'vakaras' : 'diena', param: o.param ? JSON.parse(o.param) : {}, versija: o.statybininkams ? 'statybininkams' : 'paprasta', aplinka: o.aplinka }]);
      if (m.klaida) { console.log(`${t.id}/${s}: KLAIDA ${m.klaida}`); process.exitCode = 1; continue; }
      console.log(`${t.id}/${s}: modelis ${m.ms.toFixed(0)} ms, 3D ${m.ms3d.toFixed(0)} ms, kvietimų ${m.kvietimai}, trikampių ${m.trikampiai}, elementų ${m.elementu}`);
      const R = !v[2] ? ['is-lauko'] : v[2] === 'visi' ? ['is-lauko', 'is-virsaus', 'pjuvis', 'aukstas', 'vidus', 'konstrukcija', 'planas'] : v[2].split(',');
      for (const r of R) { await p.evaluate(([r, a, z]) => PRAMONE.rodyk({ vaizdas: r, aukstas: a, zona: z }), [r, o.aukstas ?? null, o.zona || null]); await p.waitForTimeout(60); if (r !== 'planas' && !o['be-ao']) await p.evaluate(() => { const v = PRAMONE.V; if (!v.mob) { v.anim = null; v.piesk(true); clearTimeout(v.ramybe); v.grazusKadras(); } }); const g = `${t.id}-${s}-${r}${o.vakaras ? '-vakaras' : ''}${o.aukstas ? `-${o.aukstas}` : ''}${w !== 1440 ? `-${w}` : ''}.png`; await kad(p, join(isv, g), !o.puslapis && r !== 'planas'); console.log(`  kadrai/laikini/${g}`); }
    }
    if (p.klaidos.length) { console.log('KONSOLĖ:', [...new Set(p.klaidos)].slice(0, 12).join('\n')); process.exitCode = 1; }
  } finally { await b.close(); if (failas === f) (await import('node:fs')).unlinkSync(f); }
}
