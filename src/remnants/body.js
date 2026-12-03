// The white dwarf and the neutron star as a body in 3D: the same cutaway star
// the star page draws (src/scene/star.js), fed from this page's model, with a
// neutron star's magnetic field lines added. The black hole stays a flat map
// on the 2D stage.

import * as THREE from 'three';
import { Star } from '../scene/star.js';
import { R_SUN_KM } from '../data/remnants.js';
import { whiteDwarfShells, neutronStarShells, neutronStarTemps } from '../data/remnantLayers.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Interior temperatures are for the colors only: this page does not quote them. They follow the surface the way
// Sirius B's and the Crab's do on the star page (25 million K under a 25,400 K surface; 300 million K under 1.6 million).
const wdInside = (T) => clamp(25e6 * (T / 25400) ** 1.9, 3e5, 1.2e8);
const nsInside = (T) => clamp(3e8 * (T / 1.6e6) ** 2, 1e5, 1e10);

/** The remnant `o` (from model.js) as a state the cutaway star can draw. */
export function bodyState(o) {
  let shells, temps;
  if (o.kind === 'wd') {
    const Tin = wdInside(o.T);
    shells = whiteDwarfShells(o.type, o.crystal).map(([slot, info, d]) => [slot, info, d, d * o.radiusKm]);
    temps = { a: Tin * 0.98, b: Tin * 0.92, c: Math.sqrt(Tin * o.T), d: o.T };
  } else {
    shells = neutronStarShells(o.radiusKm, o.m);
    const T = neutronStarTemps(nsInside(o.T), o.T);
    temps = Object.fromEntries(shells.map(([slot], i) => [slot, T[i]]));
  }
  const layers = [];
  let dIn = 0, rIn = 0, tIn = o.kind === 'wd' ? wdInside(o.T) : nsInside(o.T);
  for (const [slot, info, d, km] of shells) {
    const rOut = km / R_SUN_KM;
    if (d - dIn > 0.004) layers.push({ slot, info, dIn, dOut: d, rIn, rOut, tIn, tOut: temps[slot], burn: 0 });
    dIn = Math.max(dIn, d); rIn = rOut; tIn = temps[slot];
  }
  return {
    R: o.radiusKm / R_SUN_KM, Teff: o.T, layers,
    pulse: 0, lobes: 0, hole: false, shed: 0, shedFade: 1, shedR: 1, supernova: 0,
    beams: o.kind === 'ns' && o.beams && o.flavor !== 'magnetar' ? 1 : 0,
  };
}

/**
 * The body and its field lines in `scene`. draw(state, o, size, ...) each frame; hide() for a black hole.
 * The magnetic axis leans from the spin axis and turns with the star, slowed down a great deal.
 */
export function createBody(scene) {
  const star = new Star(scene);

  // Field lines: loops of a dipole, r = L sin²θ, in six planes around the magnetic axis.
  const mat = new THREE.LineBasicMaterial({ color: 0x8cbeff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.Group();
  for (const Lr of [1.5, 2.1, 2.9]) {
    const pts = [];
    for (let th = 0.02; th <= Math.PI - 0.02; th += 0.03) {
      const r = Lr * Math.sin(th) ** 2;
      if (r >= 1) pts.push(new THREE.Vector3(r * Math.sin(th), r * Math.cos(th), 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    for (let k = 0; k < 6; k++) {
      const line = new THREE.Line(geo, mat);
      line.rotation.y = (k / 6) * Math.PI * 2;
      lines.add(line);
    }
  }
  // The same tilts as the star's beams: the spin axis leans 0.35 from upright, the magnetic axis 0.9 from that.
  const field = new THREE.Group(), fieldSpin = new THREE.Group();
  field.rotation.z = star.beams.rotation.z;
  lines.rotation.z = 0.9;
  fieldSpin.add(lines); field.add(fieldSpin);
  field.visible = false;
  scene.add(field);

  return {
    star,
    draw(state, o, size, cutDeg, time, selected, still, pixelRatio) {
      star.group.visible = star.glow.visible = true;
      state.size = size;
      star.update(state, cutDeg, time, selected, still, pixelRatio);
      // The body is drawn several times larger here than on the star page, where the glow is sized to reach well past
      // a small star. At that size it would wash out the whole sky and the text over it, so it is kept close and fainter.
      star.glow.scale.setScalar(size * 3.2);
      star.glow.material.opacity *= 0.55;
      const ns = o.kind === 'ns';
      field.visible = ns;
      if (!ns) return;
      // Turns per second on screen: the real rate up to about one turn in three seconds, so the eye can follow it.
      const phi = still ? 0.6 : time * Math.PI * 2 * Math.min(1 / o.P, 0.35);
      star.beamSpin.rotation.y = fieldSpin.rotation.y = phi;
      star.beams.scale.setScalar(size * 4.4);
      star.beamU.uOpacity.value = state.beams * 1.8;
      field.scale.setScalar(size);
      const magnetar = o.flavor === 'magnetar';
      const strength = magnetar ? clamp(Math.log10(o.B / 1e13) / 2, 0.2, 1) : 0.25;
      mat.color.set(magnetar ? 0xc896ff : 0x8cbeff);
      mat.opacity = 0.14 + 0.3 * strength;
    },
    hide() {
      star.group.visible = star.glow.visible = star.beams.visible = field.visible = false;
    },
  };
}
