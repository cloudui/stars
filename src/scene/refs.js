// Familiar things drawn beside the star in true-size mode, at the same scale
// as the star. Radii are mean radii (NASA planetary fact sheets); Manhattan is
// 21.6 km (13.4 miles) end to end.
import * as THREE from 'three';
import { R_SUN_KM } from '../data/model.js';

const REFS = [
  { name: 'Manhattan', size: '21.6 km long', r: 10.8 / R_SUN_KM, bar: true },
  { name: 'The Moon', size: '3,475 km wide', r: 1737.4 / R_SUN_KM, color: [0.62, 0.62, 0.64] },
  { name: 'Earth', size: '12,742 km wide', r: 6371 / R_SUN_KM, color: [0.22, 0.42, 0.85] },
  { name: 'Jupiter', size: '139,820 km wide', r: 69911 / R_SUN_KM, color: [0.82, 0.66, 0.5] },
  { name: 'The Sun today', size: '1.39 million km wide', r: 1, color: [1.25, 1.1, 0.82], sun: true },
];
const MAX = 1.25; // largest drawn radius, in scene units (the star is 1)
const GAP = 0.3;

export function createRefs(scene, camera, host) {
  const ball = new THREE.SphereGeometry(1, 48, 24);
  const bar = new THREE.BufferGeometry().setFromPoints(
    [[-1, 0], [1, 0], [-1, -0.07], [-1, 0.07], [1, -0.07], [1, 0.07]].map(([x, y]) => new THREE.Vector3(x, y, 0)),
  );
  bar.setIndex([0, 1, 2, 3, 4, 5]);
  const items = REFS.map((ref) => {
    const mesh = ref.bar
      ? new THREE.LineSegments(bar, new THREE.LineBasicMaterial({ color: 0xefe8d8, depthTest: false, transparent: true }))
      : new THREE.Mesh(ball, new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Vector3(...ref.color) }, uFlat: { value: ref.sun ? 1 : 0 } },
        vertexShader: /* glsl */ `
          varying vec3 vN;
          void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; uniform float uFlat; varying vec3 vN;
          void main(){
            float d = pow(clamp(vN.z, 0., 1.), .55);
            gl_FragColor = vec4(uColor*mix(.18 + .82*d, .7 + .3*d, uFlat), 1.);
          }`,
      }));
    mesh.visible = false;
    if (ref.bar) mesh.renderOrder = 20; // stays readable over glowing debris
    scene.add(mesh);
    const label = document.createElement('span');
    label.hidden = true;
    host.append(label);
    return { ref, mesh, label, text: '' };
  });

  const right = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3();

  /**
   * unit: scene units per solar radius. starSize: the star's drawn radius.
   * pxPerUnit: screen pixels per scene unit at the star's distance.
   */
  function update(on, unit, starSize, pxPerUnit, hideSun) {
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    // Everything that fits. If nothing does, the largest thing too small to draw, as a labelled speck.
    let speck = null;
    const shown = [];
    for (const it of items) {
      const rs = it.ref.r * unit;
      const ok = on && rs <= MAX && !(it.ref.sun && hideSun);
      if (ok && rs * pxPerUnit >= 1.5) shown.push(it);
      else if (ok) speck = it;
      it.mesh.visible = false;
      it.label.hidden = true;
    }
    if (speck && !shown.length) shown.push(speck);
    else speck = null;

    let x = starSize + GAP;
    shown.forEach((it, i) => {
      const rs = it.ref.r * unit;
      const tiny = it === speck;
      const half = Math.max(rs, 0.03);
      const cx = x + half;
      x += 2 * half + GAP;
      if (!tiny) {
        it.mesh.visible = true;
        it.mesh.position.copy(right).multiplyScalar(cx);
        it.mesh.scale.setScalar(rs);
        if (it.ref.bar) it.mesh.quaternion.copy(camera.quaternion);
      }
      const drop = it.ref.bar || tiny ? 0 : rs;
      p.copy(right).multiplyScalar(cx).addScaledVector(up, -drop).project(camera);
      if (p.z >= 1 || Math.abs(p.x) > 1.05) return;
      const text = `${it.ref.name}<small>${tiny ? 'too small to draw at this scale' : it.ref.size}</small>`;
      if (text !== it.text) { it.text = text; it.label.innerHTML = text; }
      it.label.className = tiny ? 'speck' : '';
      it.label.hidden = false;
      // Neighbouring labels step down so they do not sit on top of each other.
      const narrow = half * pxPerUnit < 60;
      const px = ((p.x + 1) / 2) * innerWidth;
      const py = ((1 - p.y) / 2) * innerHeight + (tiny ? -3 : 8) + (narrow ? (i % 2) * 30 : 0);
      it.label.style.transform = `translate(${px}px, ${py}px) translateX(-50%)`;
    });
  }

  return { update };
}
