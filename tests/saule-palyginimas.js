global.window = {}; require(require('path').join(__dirname, '..', 'app', 'js', 'sun.js')); const S = window.N.Sun;
const out = { pos: [], day: [], lks: [] };
for (const [doy, h] of [[80, 9], [80, 12], [80, 15], [80, 18], [172, 6], [172, 13], [172, 21], [355, 10], [355, 12.5], [355, 15], [300, 12], [86, 12], [87, 12]]) out.pos.push({ doy, h, ...S.pos(doy, h) });
for (const doy of [80, 172, 266, 355]) out.day.push({ doy, ...S.day(doy) });
for (const [x, y] of [[6061200, 581200], [6180000, 330000], [5990000, 520000]]) out.lks.push({ x, y, ...S.lks2wgs(x, y) });
console.log(JSON.stringify(out));
