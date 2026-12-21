---
paths:
  - "typeia.html"
  - "src/typeia/**"
---

# The Type Ia page

- `typeia.html`, an event page: Type Ia supernovae. Two routes chosen in the dock (a white dwarf fed by a companion, or two white dwarfs merging), a slider for the mass, and three acts like the death page. The panel shows the dwarf's mass against the 1.44-Sun limit and a light curve (against a Type II) with a marker that follows the timeline. Two white dwarfs that stay under 1.38 Suns together merge without exploding. Accepts `?route=feed|merge&m=<mass>`.
- `src/typeia/`: the Type Ia page. `model.js` is the two routes, their text, the light curves and facts; `paint.js` makes the textures once from layered noise (the giant's surface in its Roche lobe's shape, the disk as rings that turn at Kepler's rates, the supernova's cloud and threads, a soft dab for gas in motion); `stage.js` places, turns, scales and tints them each frame, with the glow helpers from `src/death/stage.js`, the lobe and `streamPath` from the pairs model, and the supernova's brightness taken from the light curve (repainted 2026-12-06: it was flat gradients and radial spikes, which the owner found cartoonish beside the other pages; the death page was repainted the same way the same day). Zoom and rotation were considered and left out: it is a sequence to scrub, like the birth and death pages. `main.js` is the panels. `window.__typeia` exposes `setRoute`, `setMass`, `setP`.
