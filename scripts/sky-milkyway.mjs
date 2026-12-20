// Makes the constellations page's Milky Way: ESO/S. Brunier's whole-sky panorama (public/photos/milkyway.jpg,
// CC BY 4.0) with its stars taken out, so only the band's glow, its dust and the Magellanic Clouds are left.
// The page draws its own stars, from the catalog, on top.
//
//   sips -z 600 1200 -s format bmp public/photos/milkyway.jpg --out /tmp/mw.bmp
//   node scripts/sky-milkyway.mjs /tmp/mw.bmp /tmp/mw-out.bmp
//   sips -s format jpeg -s formatOptions 70 /tmp/mw-out.bmp --out public/skydata/milkyway.jpg
//
// Stars go by "opening": each pixel takes the darkest value near it, then the brightest of those, which removes
// anything smaller than about two degrees and leaves larger shapes as they were. A light blur follows.

import { readFileSync, writeFileSync } from 'node:fs';

const [, , src, out] = process.argv;
const file = readFileSync(src), data = new DataView(file.buffer, file.byteOffset, file.byteLength);
const off = data.getUint32(10, true), W = data.getInt32(18, true), Hs = data.getInt32(22, true), H = Math.abs(Hs), bpp = data.getUint16(28, true) / 8;
const row = Math.ceil(W * bpp / 4) * 4;
const img = [0, 1, 2].map(() => new Float32Array(W * H));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) img[c][y * W + x] = file[off + (Hs < 0 ? y : H - 1 - y) * row + x * bpp + c];

// The sky wraps round from the left edge to the right.
const at = (a, x, y) => a[Math.min(H - 1, Math.max(0, y)) * W + ((x % W) + W) % W];
function pass(a, r, pick) {
  const t = new Float32Array(W * H), o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = at(a, x, y); for (let k = -r; k <= r; k++) v = pick(v, at(a, x + k, y)); t[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = at(t, x, y); for (let k = -r; k <= r; k++) v = pick(v, at(t, x, y + k)); o[y * W + x] = v; }
  return o;
}
function blur(a, r) {
  const t = new Float32Array(W * H), o = new Float32Array(W * H), w = [];
  for (let k = -r * 2; k <= r * 2; k++) w.push(Math.exp(-k * k / (2 * r * r)));
  const sum = w.reduce((p, q) => p + q, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; w.forEach((g, i) => { v += g * at(a, x + i - r * 2, y); }); t[y * W + x] = v / sum; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; w.forEach((g, i) => { v += g * at(t, x, y + i - r * 2); }); o[y * W + x] = v / sum; }
  return o;
}
const R = Number(process.argv[4] || 3);
const done = img.map((a) => blur(pass(pass(a, R, Math.min), R, Math.max), 1.5));
// Take off the photograph's floor (the faint haze of unresolved stars away from the band stays a little).
const floor = Number(process.argv[5] || 10);
const res = Buffer.from(file);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
  res[off + (Hs < 0 ? y : H - 1 - y) * row + x * bpp + c] = Math.max(0, Math.min(255, Math.round((done[c][y * W + x] - floor) * 255 / (255 - floor))));
}
writeFileSync(out, res);
