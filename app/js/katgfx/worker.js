/* KatGfx miniatiūrų Web Worker: tie patys generatoriai (core.js, draw.js, tiles.js, lights-art.js, paint-templates.js) kaip pagrindinėje gijoje,
   piešimas į OffscreenCanvas, rezultatas – ImageBitmap (perduodamas, ne kopijuojamas).
   Žinutės: { id, item, size } – piešti; { cancel: id } – atšaukti dar nepradėtą; atsakymas { id, bmp, drawn } arba { id, fail, drawn } / { id, skipped }.
   Pirmoji žinutė iš worker'io: { ready: true, cats: [...] } – kurios kategorijos turi generatorių (kitos piešiamos pagrindinėje gijoje).
   thumb funkcijos naudoja tik 2D canvas; jei kuri nors nulužta (pvz. kreipiasi į document), atsakoma fail ir prekė perpiešiama pagrindinėje gijoje. */
self.window = self;
let loadErr = [];
for (const f of ['core.js', 'draw.js', 'tiles.js', 'lights-art.js', 'paint-templates.js']) {
  try { importScripts(f); } catch (e) { loadErr.push(f + ': ' + (e && e.message)); }
}
const K = self.N && self.N.KatGfx;
let failed = false, drawn = 0;
if (self.N) self.N.reportError = () => { failed = true; };
const q = [], cancelled = new Set();
let busy = false;
const pump = () => {
  busy = false;
  const j = q.shift(); if (!j) return;
  if (cancelled.has(j.id)) { cancelled.delete(j.id); self.postMessage({ id: j.id, skipped: true, drawn }); }
  else {
    failed = false;
    let bmp = null;
    try { const c = K.drawThumb(j.item, j.size, new OffscreenCanvas(j.size, j.size)); bmp = c.transferToImageBitmap(); } catch (e) { failed = true; }
    drawn++;
    if (failed || !bmp) { if (bmp) bmp.close(); self.postMessage({ id: j.id, fail: true, drawn }); }
    else self.postMessage({ id: j.id, bmp, drawn }, [bmp]);
  }
  if (q.length) { busy = true; setTimeout(pump, 0); }
};
self.onmessage = (e) => {
  const m = e.data;
  if (m.cancel != null) { if (q.some((j) => j.id === m.cancel)) cancelled.add(m.cancel); return; }
  q.push(m);
  if (!busy) { busy = true; setTimeout(pump, 0); } // per setTimeout – kad atšaukimo žinutės apdorojamos tarp piešimų
};
self.postMessage({ ready: !!K, cats: K ? K.registered() : [], loadErr });
