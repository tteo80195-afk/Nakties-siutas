// Tik Node (testai, patikra): suranda ir įkelia tipus bei sričių logiką iš disko.
import { readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join, dirname } from 'node:path';
import { registruokTipa } from '../tipai/registras.js';
import { B_LOGIKA } from './registrai.js';

export const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SRITYS = ['medziagos', 'fasadai', 'aplinka', 'vidus', 'normos', 'kainos', 'statybininkas', 'dokumentai'];
let jau;
export function pakrauk() {
  return (jau ||= (async () => {
    const klaidos = [], tipai = [];
    for (const id of readdirSync(join(SRC, 'tipai'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
      const f = join(SRC, 'tipai', id, 'index.js');
      if (!existsSync(f)) continue;
      try { tipai.push(registruokTipa((await import(pathToFileURL(f))).default).id); } catch (e) { klaidos.push({ failas: f, klaida: e }); }
    }
    for (const s of SRITYS) {
      const f = join(SRC, s, 'index.js');
      if (!existsSync(f)) continue;
      try { const m = await import(pathToFileURL(f)); if (typeof m.default === 'function') m.default(B_LOGIKA); } catch (e) { klaidos.push({ failas: f, klaida: e }); }
    }
    return { tipai, klaidos };
  })());
}
