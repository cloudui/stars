// Shared by the tests: loading a model, and walking whatever it returns.
import { readFileSync } from 'node:fs';

export const ROOT = new URL('../', import.meta.url);
export const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');
export const load = (path) => import(new URL(`src/${path}`, ROOT));

export async function loadSky() {
  const Y = await load('sky/model.js');
  const b = readFileSync(new URL('public/skydata/stars.bin', ROOT));
  return { Y, sky: Y.createSky(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) };
}

/** n values from lo to hi, both included; logSteps does the same on a log scale. */
export const steps = (lo, hi, n) => Array.from({ length: n }, (_, i) => (i === n - 1 ? hi : lo + ((hi - lo) * i) / (n - 1)));
export const logSteps = (lo, hi, n) => steps(Math.log(lo), Math.log(hi), n).map((x, i) => (i === 0 ? lo : i === n - 1 ? hi : Math.exp(x)));

// What a broken number or a missing value looks like once it is in a sentence.
const BAD_TEXT = /\bNaN\b|\bundefined\b|\bInfinity\b|\[object |(?<![\w.])-0(?:\.0+)?(?![\d.])/;

/** The first NaN, or broken text, anywhere inside a value; null if there is none. */
export function fault(v, path = '', seen = new Set()) {
  if (typeof v === 'number') return Number.isNaN(v) ? `${path} is NaN` : null;
  if (typeof v === 'string') return BAD_TEXT.test(v) ? `${path} reads "${v.slice(0, 160)}"` : null;
  if (!v || typeof v !== 'object' || seen.has(v)) return null;
  seen.add(v);
  for (const k of Object.keys(v)) { const f = fault(v[k], `${path}.${k}`, seen); if (f) return f; }
  return null;
}

/** Collects faults over a sweep, and reports the first few with the settings that made them. */
export function sweep() {
  const bad = []; let n = 0;
  return {
    see(settings, make) {
      n++;
      let f; try { f = fault(make()); } catch (e) { f = `threw ${e.message}`; }
      if (f) bad.push(`${JSON.stringify(settings)}: ${f}`);
    },
    done(assert) { assert.ok(n > 0); assert.equal(bad.length, 0, `${bad.length} of ${n} settings are broken:\n  ${bad.slice(0, 5).join('\n  ')}`); },
  };
}
