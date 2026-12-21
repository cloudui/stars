---
paths:
  - "star.html"
  - "src/main.js"
  - "src/ui.js"
  - "src/scene/**"
  - "src/data/**"
---

# The star page, the star files and the shared figures

- `star.html`, an object page: a 3D star you can rotate, cut open and click through layer by layer, with a timeline from birth to remnant, per-fuel fusion colors, countdowns to milestones, an HR diagram and true-scale planet orbits. Accepts `?star=<id>&u=<0..1>` so other pages can link to a moment in a star's life. A "True size" button in the dock draws the star and its layers at real proportions, zooms the view to follow it as it grows or shrinks, and sets familiar things beside it at the same scale (Manhattan, the Moon, Earth, Jupiter, the Sun today, the planets' orbits) with a ruler. Nine stars, chosen so that every stage of life and every ending has one. The star's name is the picker: clicking it, or the gold "All 9 stars" chip beside it, opens a menu grouped by stage, and the arrows step through them (the picker used to sit in the top row and was covered once the nav grew):
  - In their prime: the Sun, Proxima Centauri (fully convective), Sirius A (convective core, radiative envelope)
  - Late in life: Arcturus (an ordinary red giant, the stage the Sun will reach; added 2026-12-03 because Betelgeuse is a supergiant and the site had no real red giant), Delta Cephei (a pulsating Cepheid), Betelgeuse (red supergiant, onion shells, supernova), Eta Carinae (luminous blue variable, Wolf–Rayet star, black hole)
  - Remnants: Sirius B (white dwarf that crystallizes), the Crab Pulsar (neutron star with a layered interior and beams)
  Every star's timeline starts at its birth, so one that is a remnant today can be scrubbed back through the life that made it. Each also has a short "how it got here" note under its name.
- `src/data/model.js`: the star format. A star is a list of keyframes along a non-linear timeline slider `u` (0 to 1), interpolated in log space. Each keyframe gives age, phase, L, R, Teff, M, Tc and its layers.
- `src/data/lifetimes.js`: how long a star of each mass burns hydrogen and helium (Ekström et al. 2012, with published points for red dwarfs), the one source for the death page, the life map and the clusters page. Use `hydrogenLife(m)` rather than a mass-power rule.
- `src/data/<star>.js`: one file per star, with sources cited at the top. `src/data/index.js` lists them and the picker's groups. A star can also switch on effects over a stretch of its timeline: `pulseU` (Cepheid pulsation), `lobesU` (eruption lobes), `beamsU` (pulsar beams), `holeU` (black hole from here on), `shedU`/`shedEndU` (nebula or supernova debris), `supernova` (strength, 0 to 1). `notable` is the star's "Worth knowing" notes, `[title, text]` pairs: a few checked facts the rest of the page does not already say, including how typical the star is of its kind where it is not (Sirius B is heavy for a white dwarf, the Crab Pulsar young, Eta Carinae extreme). Keep each under about 200 characters: the card is as tall as the longest note. The sources go in a comment above the list.
- `src/scene/star.js`: the cutaway star, shaders, picking, nebula and supernova effects. `src/scene/background.js`: the sky, reused by every page. Its clouds are drawn once into a cube texture on the first frame (the noise cost about 3 ms a frame at 2560x1600); keep anything costly that does not change out of per-pixel work in the same way.
- `src/scene/refs.js`: the reference objects for true-size mode.
- `src/data/remnants.js`: the Chandrasekhar limit, the neutron-star limit and its range, white dwarf and neutron star widths and the event horizon, shared by the death, pairs, clusters and remnants pages. Use it rather than writing the formulas again.
- `src/data/remnantLayers.js`: what a white dwarf and a neutron star are made of, layer by layer (names, text, how thick each is drawn, a `tint` and a `look`), shared by the star page (Sirius B, the Crab) and the remnants page so the two cannot disagree. A star file can replace a layer's text with one about that star. The white dwarf endings of the Sun, Proxima, Sirius A, Arcturus and Delta Cephei, and Betelgeuse's neutron star, still define their own layers.
- `src/ui.js`, `src/main.js`: panels, timeline, HR diagram and the render loop for the star page.

### Things to know before changing the star page

- The star's on-screen size is `1 + 0.3 * log10(R)`, with a floor so white dwarfs and neutron stars stay visible; inner layers of giants are enlarged. Both are flagged on the page as not to scale. True-size mode bypasses both by passing `state.size` and real layer radii to `Star.update`; the glow, nebulae, debris and beams stay at their usual size and the page says so.
- Surface brightness follows `surfaceGain(T)` in `star.js`, a compressed power law. Keep the ordering by temperature correct.
- Interior colors are a pseudo-color temperature ramp; surface color is the black-body hue. A layer can add a `tint` (`[color, share]`, mixed into the ramp) and `look: 'crystal'` (a lattice), used by the remnant layers, whose insides are nearly one temperature. A layer with no `comp` shows no composition bars.
- Once a star is a remnant (a black hole, or narrower than 0.05 Suns), the line under its text gains "What it is now", a link to the remnants page set to its mass and time as a remnant (`linkKind` in `src/main.js`).
- In shaders, clamp anything passed to `pow`. A single NaN pixel turns the whole frame black once bloom spreads it.
- `window.__stars` exposes `setU`, `setStar`, `select`, `setTrueSize`, `state`, `body` and `camera` for poking at the scene from the console.
