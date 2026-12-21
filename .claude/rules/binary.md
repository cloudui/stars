---
paths:
  - "binary.html"
  - "src/binary/**"
---

# The binary stars page

- `binary.html`, an object page for binary stars, seen from above the orbit. The page was called "Pairs of stars" until 2026-12-03; the owner had not heard them called that. "Binary" is now the name of the thing everywhere a reader sees it (page title, card and nav name, class names such as "detached binary"), while "pair" stays as an ordinary word in running text. These notes and the code comments still say "the pairs page". Sliders for the two masses, the gap between them and how far the first star has swelled; a chooser for what each one is (star, white dwarf, neutron star, black hole); and seven real pairs to start from (Sirius, Alpha Centauri, Algol, W Ursae Majoris, T Coronae Borealis, Cygnus X-1, the Hulse–Taylor pulsar). The page works out the orbit (Kepler's third law), the balance point and the Roche lobes, draws gas spilling across when a star fills its lobe (the stream's path is computed: a particle released at the crossing point and followed under both stars' gravity in the rotating frame, `streamPath` in `model.js`), and names the kind of pair: detached, semi-detached, contact, common envelope, cataclysmic variable, X-ray binary, compact pair. Accepts `?pair=<id>` or `?k1=&m1=&k2=&m2=&a=&w=`.
- `src/binary/`: the pairs page. `model.js` is the physics (sizes, Kepler, Roche lobes, the classification and its text) and the real pairs with their sources; `stage.js` draws the pair on a 2D canvas; `main.js` is the sliders and panels. `window.__binary` exposes `load(id)`, `set({...})` and `state`.
