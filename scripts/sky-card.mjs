// Draws the landing card for the constellations page from the real catalog: Orion and its neighbors, the
// border of Orion dashed, the Milky Way as a soft band. Writes src/sky/card.js, which src/landing/content.js
// imports. Run from the repo root after scripts/sky-data.mjs: node scripts/sky-card.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const M = await import(process.cwd() + '/src/sky/model.js');
const A = await import(process.cwd() + '/src/sky/astro.js');
const { blackbody } = await import(process.cwd() + '/src/scene/color.js');
const b = readFileSync('public/skydata/stars.bin');
const sky = M.createSky(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const { S } = sky, V = A.look(84.5, 0.6), K = 3.5 * 180 / Math.PI; // pixels per unit of the chart: 3.05 px a degree
const xy = (d) => { const v = A.apply(V, d); if (v[2] < 0.2) return null; const k = 2 * K / (1 + v[2]); return [110 + v[0] * k, 48 - v[1] * k]; };
const f = (v) => (Math.round(v * 10) / 10).toString();
const inside = (p, pad = 0) => p && p[0] > -pad && p[0] < 220 + pad && p[1] > -pad && p[1] < 96 + pad;
const hex = (bv) => { const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)), c = blackbody(T), m = (c[0] + c[1] + c[2]) / 3; return '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, m + (v - m) * 1.5)) * 255).toString(16).padStart(2, '0')).join(''); };
let out = '';
// The Milky Way: two soft strokes along the galaxy's equator.
const G2J = A.transpose(A.TO_GALACTIC), band = [];
for (let l = 150; l <= 260; l += 4) { const p = xy(A.apply(G2J, A.unit(l, 0))); if (p) band.push(p); }
const bandD = band.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])},${f(p[1])}`).join('');
out += `<defs><filter id="skyBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter></defs><path d="${bandD}" fill="none" stroke="#b9c4e6" stroke-width="30" opacity=".13" filter="url(#skyBlur)"/>`;
// Lines.
const seg = (c) => c.lines.map(([i, j]) => [xy(sky.dir(i)), xy(sky.dir(j))]).filter(([p, q]) => p && q && (inside(p, 6) || inside(q, 6))).map(([p, q]) => `M${f(p[0])},${f(p[1])}L${f(q[0])},${f(q[1])}`).join('');
out += `<path d="${sky.cons.filter((c) => c.id !== 'Ori').map(seg).join('')}" fill="none" stroke="#aabfeb" stroke-width=".7" opacity=".42"/>`;
const ori = sky.con('Ori');
out += `<path d="${ori.paths.map((ring) => ring.map(xy).map((p, i) => `${i ? 'L' : 'M'}${f(p[0])},${f(p[1])}`).join('') + 'Z').join('')}" fill="none" stroke="#ffc65c" stroke-width=".6" stroke-dasharray="2 1.6" opacity=".5"/>`;
out += `<path d="${seg(ori)}" fill="none" stroke="#efe8d8" stroke-width="1.2" stroke-linecap="round" opacity=".92"/>`;
// Stars.
let dots = '', glows = '';
for (let i = 0; i < sky.n && S.mag[i] <= 4.2; i++) {
  const p = xy(sky.dir(i)); if (!inside(p, 4)) continue;
  const r = Math.max(0.35, 2.3 - 0.42 * S.mag[i]), c = hex(S.bv[i]);
  if (S.mag[i] < 1.8) glows += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r * 2.8)}" fill="${c}" opacity=".16"/>`;
  dots += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="${c}"${S.mag[i] > 3.6 ? ' opacity=".7"' : ''}/>`;
}
out += glows + dots;
writeFileSync('src/sky/card.js', `// The landing card's picture for the constellations page. Made by scripts/sky-card.mjs from the catalog: do not edit.\nexport const SKY_CARD = ${JSON.stringify(out)};\n`);
if (process.argv[2]) writeFileSync(process.argv[2], out);
console.log(out.length, 'chars');
