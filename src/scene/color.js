// A star's surface color from its temperature: the black-body hue, as sRGB. Kept apart from star.js
// (which needs three.js and WebGL) so the build can use it when it writes the landing page.

/** Approximate color of a black body at T kelvin, as sRGB 0..1. */
export function blackbody(T) {
  const t = Math.min(40000, Math.max(1000, T)) / 100;
  let r, g, b;
  if (t <= 66) {
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
    b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  } else {
    r = 329.7 * Math.pow(t - 60, -0.1332);
    g = 288.12 * Math.pow(t - 60, -0.0755);
    b = 255;
  }
  const c = (v) => Math.min(255, Math.max(0, v)) / 255;
  return [c(r), c(g), c(b)];
}
export function blackbodyCss(T) {
  const [r, g, b] = blackbody(T);
  return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
}
