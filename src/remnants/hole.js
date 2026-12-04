// The black hole in 3D, in the same renderer as the sky: the horizon, the
// ergosphere, the photon orbit, the innermost stable orbit and the disk, drawn
// by following each pixel's ray of light past the hole.
//
// One number, `bend`, sets how hard gravity pulls on that light. At 0 the rays
// are straight and the picture is a model you can turn, every part at its true
// radius. At 1 the rays curve as they do around a hole with no spin (the exact
// path: d²x/dλ² = −3 h² x / r⁵ in units of GM/c², with h the ray's angular
// momentum, which gives the photon orbit at r = 3 and a shadow 2√27 wide), so
// the far side of the disk shows over the top and the horizon hides inside its
// shadow. The bending does not include the hole's spin, the rays start 20
// GM/c² out rather than far away, and the stars behind are not bent: the page
// says so.
//
// The disk's brightness is a drawing (a color ramp with streaks that orbit at
// the Kepler rate, slowed down), multiplied by the cube of the real shift of
// its light for a hole with no spin: Doppler brightening on the side turning
// toward you, and dimming by gravity toward the inner edge. Inside r = 3,
// where only a spinning hole has a disk, that dimming is held at a floor.
// Values of `bend` between 0 and 1 are a blend, not anything physical.

import * as THREE from 'three';

export const DISK_OUT = 10; // where the drawn disk ends, in GM/c²
const BOUND = 20;
// The active-galaxies page draws the same hole with a wider disk that carries on into its own drawing: it passes
// `diskOut` and `bound`, and a `tint`, one color for the whole disk (there every part of it is far hotter than any
// color the eye can tell apart). Left out, the hole is the remnants page's.

const vertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const fragment = (OUT_R, BOUND_R, tint) => /* glsl */ `
  precision highp float;
  uniform float uUnit, uA, uHorizon, uIsco, uPhoton, uBend, uTime, uAlpha, uLine, uDisk, uFine;
  uniform int uSel;
  varying vec3 vWorld;
  const float B = ${BOUND_R.toFixed(1)};
  const float OUT = ${OUT_R.toFixed(1)};
  const float TAU = 6.2831853;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float hash2(float a, float b) { return fract(sin(a * 127.1 + b * 311.7) * 43758.5453); }

  // Brightness around one ring of the disk: lumps that go around at that ring's own rate.
  float ring(float i, float phi, float t) {
    float r = max((i + 0.5) / 5.0, 1.0);
    float w = 1.6 / pow(max(r / uIsco, 0.2), 1.5);
    float m = floor(5.0 + 9.0 * hash(i));
    float x = (phi / TAU + hash(i + 17.0) - w * t / TAU) * m;
    float c = floor(x), f = fract(x);
    return mix(hash2(mod(c, m), i), hash2(mod(c + 1.0, m), i), smoothstep(0.0, 1.0, f));
  }
  float lineAt(float rr, float R, float w) { return 1.0 - smoothstep(w * 0.5, w * 1.5, abs(rr - R)); }

  void main() {
    vec3 ro = cameraPosition / uUnit, rd = normalize(vWorld - cameraPosition);
    float b = dot(ro, rd), c = dot(ro, ro) - B * B, disc = b * b - c;
    if (disc < 0.0) discard;
    vec3 p = ro + rd * max(0.0, -b - sqrt(disc)), v = rd;
    vec3 hv = cross(p, v);
    float h2 = dot(hv, hv);

    vec3 col = vec3(0.0);
    float T = 1.0, minR = 1e3;
    bool caught = false;
    // The guide lines and the ergosphere are parts of the model, not things that shine: they fade as the light bends,
    // unless one is picked out.
    float guides = 1.0 - smoothstep(0.15, 0.6, uBend);
    float ergoVis = uSel == 2 ? 1.0 : guides;
    float photonVis = uSel == 3 ? 1.0 : guides;

    for (int i = 0; i < 260; i++) {
      float r = length(p);
      float dt = max(0.03, 0.06 * r);
      v += -3.0 * uBend * h2 * p / pow(max(r, 0.3), 5.0) * dt;
      vec3 d = v * dt, pn = p + d;

      // The ergosphere: a faint violet body, widest at the equator and touching the horizon at the poles.
      if (uA > 0.02 && ergoVis > 0.0) {
        vec3 pm = p + d * 0.5;
        float rm = max(length(pm), 1e-3), ct = pm.y / rm;
        if (rm < 1.0 + sqrt(max(0.0, 1.0 - uA * uA * ct * ct))) {
          float a = (1.0 - exp(-(uSel == 2 ? 0.75 : 0.4) * uA * length(d))) * ergoVis;
          col += T * vec3(0.59, 0.43, 1.0) * a; T *= 1.0 - a;
        }
      }

      // Crossing the plane of the disk.
      if (p.y * pn.y < 0.0) {
        vec3 hit = mix(p, pn, p.y / (p.y - pn.y));
        float rr = length(hit.xz), phi = atan(hit.z, hit.x);
        // The innermost stable orbit, the photon orbit and the ergosphere's edge, as lines in the plane.
        float a = lineAt(rr, uIsco, uLine) * (uSel == 4 ? 1.0 : 0.85 * guides);
        col += T * vec3(1.0, 0.78, 0.36) * (uSel == 4 ? 1.5 : 1.0) * a; T *= 1.0 - a;
        a = lineAt(rr, uPhoton, uLine) * photonVis * (uSel == 3 ? 1.0 : 0.7 * step(0.5, fract(phi / TAU * 36.0)));
        col += T * vec3(0.94, 0.91, 0.85) * a; T *= 1.0 - a;
        if (uA > 0.02) {
          a = lineAt(rr, 2.0, uLine) * ergoVis * 0.6 * step(0.4, fract(phi / TAU * 60.0));
          col += T * vec3(0.75, 0.63, 1.0) * a; T *= 1.0 - a;
        }
        if (rr > uIsco && rr < OUT) {
          float x = (rr - uIsco) / (OUT - uIsco);
          vec3 k = mix(vec3(0.92, 0.94, 1.0), vec3(1.0, 0.84, 0.59), smoothstep(0.0, 0.12, x));
          k = mix(k, vec3(1.0, 0.5, 0.2), smoothstep(0.12, 0.45, x));
          k = mix(k, vec3(0.7, 0.18, 0.1), smoothstep(0.45, 1.0, x));
          ${tint ? `k = mix(vec3(0.92, 0.94, 1.0), vec3(${tint.map((c) => c.toFixed(3)).join(', ')}), smoothstep(0.0, 0.3, x));` : ''}
          float s = rr * 5.0, i0 = floor(s);
          float st = mix(ring(i0, phi, uTime), ring(i0 + 1.0, phi, uTime), smoothstep(0.0, 1.0, s - i0));
          // Drawn small, the streaks crowd into fine rings that shimmer: they give way to an even glow.
          st = mix(0.75, st, uFine);
          // How much the light is shifted on its way out: g = sqrt(1 − 3/r) / (1 − Ω·l), exact for gas on a circular
          // orbit around a hole with no spin. The top is gravity's reddening and the slowing of the gas's clock; the
          // bottom is the Doppler shift, with l the light's angular momentum (kept all along the ray) and Ω = r^−1.5.
          // Brightness goes as g cubed: the side turning toward the eye is brighter, the inner edge dimmer.
          float g = sqrt(max(1.0 - 3.0 / rr, 0.03)) / max(1.0 - pow(rr, -1.5) * hv.y, 0.25);
          // The whole disk is turned up by 1.7 to make up for the dimming, since its brightness is a drawing anyway:
          // what is kept is how one part compares with another.
          float boost = mix(1.0, clamp(1.7 * g * g * g, 0.04, 2.4), uBend);
          a = clamp(${tint ? '(1.0 - smoothstep(0.55, 1.0, x))' : 'pow(max(1.0 - x, 0.0), 0.9)'} * smoothstep(0.0, 0.02, x) * (0.6 + 0.6 * st), 0.0, 1.0) * uDisk;
          col += T * k * ${tint ? 'mix(0.94, 0.28 + 0.75 * st * st, uFine)' : '(0.28 + 0.75 * st * st)'} * boost * (uSel == 5 ? 1.4 : 1.0) * a; T *= 1.0 - a;
        }
      }

      // The nearest this step comes to the center: inside the horizon, the light is gone.
      float near = length(p + d * clamp(-dot(p, d) / max(dot(d, d), 1e-6), 0.0, 1.0));
      minR = min(minR, near);
      if (near < uHorizon) { caught = true; break; }
      if (dot(pn, pn) > (B + 1.0) * (B + 1.0) && dot(pn, v) > 0.0) break;
      if (T < 0.01) break;
      p = pn;
    }
    if (caught) T = 0.0;
    else {
      // A thin edge on the horizon, where a ray just misses it. Bent light never comes this close and back.
      float a = (1.0 - smoothstep(0.0, uLine * 2.5, minR - uHorizon)) * (uSel == 1 ? 1.0 : 0.55);
      col += T * vec3(1.0, 0.75, 0.47) * a; T *= 1.0 - a;
    }
    gl_FragColor = vec4(col, 1.0 - T) * uAlpha;
  }`;

const SEL = { horizon: 1, ergo: 2, photon: 3, isco: 4, disk: 5 };

/** The black hole in `scene`. draw(...) each frame; hide() for the other kinds. */
export function createHole(scene, { diskOut = DISK_OUT, bound = BOUND, tint = null } = {}) {
  const U = {
    uUnit: { value: 1 }, uA: { value: 0 }, uHorizon: { value: 2 }, uIsco: { value: 6 }, uPhoton: { value: 3 },
    uBend: { value: 1 }, uTime: { value: 0 }, uAlpha: { value: 1 }, uLine: { value: 0.06 }, uSel: { value: 0 }, uDisk: { value: 1 }, uFine: { value: 1 },
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(bound, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: U, vertexShader: vertex, fragmentShader: fragment(diskOut, bound, tint),
      side: THREE.BackSide, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    }),
  );
  mesh.renderOrder = 20;
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    /**
     * o: the remnant; unit: scene units per GM/c²; alpha: 0 to 1 while it appears; bend: 0 to 1;
     * selected: a key of the layers or null; pxPerGM: pixels per GM/c² on screen, for the width of the lines;
     * disk: how much of the disk is there, 0 to 1. fine: how much of the streaks to draw, 0 to 1.
     */
    draw(o, unit, alpha, time, bend, selected, pxPerGM, disk = 1, fine = 1) {
      mesh.visible = true;
      mesh.scale.setScalar(unit);
      U.uUnit.value = unit; U.uAlpha.value = alpha; U.uTime.value = time; U.uBend.value = bend;
      U.uA.value = o.a; U.uHorizon.value = o.geo.horizon; U.uIsco.value = o.geo.isco; U.uPhoton.value = o.geo.photon;
      U.uLine.value = Math.max(0.035, 1.3 / pxPerGM);
      U.uSel.value = SEL[selected] || 0; U.uDisk.value = disk; U.uFine.value = fine;
    },
    hide() { mesh.visible = false; },
  };
}
