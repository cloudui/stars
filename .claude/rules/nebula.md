---
paths:
  - "nebula.html"
  - "src/nebula/**"
---

# The nebulae page

- `nebula.html`, a kinds page for nebulae. Three of the five kinds are one scene: a cloud with a star whose temperature and distance you set. With no star near it is a dark nebula, lit by a cooler star a reflection nebula, and around a star over 25,000 K whose ultraviolet reaches it (the Strömgren radius, computed) an emission nebula; part of a cloud can be each at once. The planetary nebula and the supernova remnant have one slider, their age, and real examples that set it. The panel draws the spectrum that tells the kinds apart. Accepts `?kind=dark|reflection|emission|planetary|remnant`, `?kind=planetary&age=<years>`, or `?t=<kelvin>&d=<light-years>`.
- `src/nebula/`: the nebulae page. `model.js` is the classification, the Strömgren and remnant sizes, the spectra, the text and examples; `stage.js` draws the cloud and the two shells, all three painted pixel by pixel from layered noise (the two shells were soft gradients and blobs until 2026-12-03; the planetary nebula's look follows the Ring Nebula: colors layered by depth, a soft ring, no outline; its rings, rays and knots, and the remnant's lace and threads, are illustration); `main.js` is the panels and the spectrum. `window.__nebula` exposes `choose(kind)`, `set({T, d, age})` and `state`.
