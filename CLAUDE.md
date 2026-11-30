# Stars

Interactive astronomy explainers. Repo: https://github.com/cloudui/stars (private, branch `main`).

## What this is for

The owner got into this material through high-school Science Bowl and wants to take concepts that normally live only in a textbook and make them something you can see and handle. The working description is **textbook diagrams you can poke**.

This is also the first volume of a larger idea: a personal catalog of "how things work" explainers (microwaves, how chips are made, spectroscopy, how things are measured), possibly released one at a time and possibly opened to contributors later. Astronomy is where the format gets worked out. It is a fun project, not an obligation.

## What every page should be

- **One concept per page, with one thing to manipulate.** Rotate it, cut it open, scrub time, drag a slider and watch the answer change. If nothing on the page responds to the reader, it is not finished.
- **Information dense.** Put the real numbers, names, dates and testable facts right next to the interactive: the things a Science Bowl question would ask. Dense does not mean cluttered: the visual leads and the facts support it.
- **Full screen and atmospheric.** Glass panels floating over a starfield, never a diagram laid out on a white page. It should look good enough that someone would explore it for its own sake.
- **Honest.** Say where something is not to scale, rounded, simplified or uncertain, on the page, in plain words. Relative things must look right (a hotter star must look brighter than a cooler one) even when absolute scale is compressed.
- **Plain language.** Written for a curious adult, not a specialist. Define each term the first time it appears. Sentence case, no all-caps labels, no jargon for its own sake.
- **Pages connect.** Link between pages where concepts meet (the HR diagram, supernovae, luminosity).

## What exists

- `index.html`: **Inside a star.** A 3D star you can rotate, cut open and click through layer by layer, with a timeline from birth to remnant, per-fuel fusion colours, countdowns to milestones, an HR diagram and true-scale planet orbits. Four stars, each chosen because it is built differently: the Sun, Proxima Centauri (fully convective), Sirius A (convective core, radiative envelope) and Betelgeuse (onion shells, supernova, neutron star).
- `distance.html`: **Measuring distance.** The distance ladder in six interactive rungs: radar, parallax, magnitudes and the inverse-square law, Cepheids, Type Ia supernovae and redshift. A logarithmic ruler down the left side shows each method's reach and a marker for the current reading.

## Ideas the owner has raised

Roughly in the order they seem worth doing:

- Stars that each teach something new: a pulsating Cepheid, Sirius B (white dwarf), the Crab pulsar, Rigel, Vega
- Star clusters on the HR diagram, where the main-sequence turnoff gives the cluster's age
- Binaries and mass transfer (leads to Type Ia supernovae)
- Star formation, neutron stars, black holes
- A constellation or sky view for picking famous stars
- Nebulae and gas clouds
- Formation of the Solar System (edges into a different project)
- "Star of the day" was considered and set aside: most stars repeat the same few structures

Add a new star only if it shows something the existing ones do not.

## Tech

- Vite 5, vanilla JS (ES modules), three.js, no framework. Node 18.
- `npm run dev` to work, `npm run build` to check. Pages are listed in `vite.config.js`; add new ones there.
- Fonts: Fraunces (display, serif) and Instrument Sans (text), from `@fontsource-variable`.
- Palette and tokens are CSS variables at the top of `src/style.css`: void `#03040a`, bone `#efe8d8`, gold `#ffc65c` as the single accent.
- `src/style.css` is shared by every page, including the `.pages` site nav. Page-specific styles go next to the page's code.

### Layout

- `src/data/model.js`: the star format. A star is a list of keyframes along a non-linear timeline slider `u` (0 to 1), interpolated in log space. Each keyframe gives age, phase, L, R, Teff, M, Tc and its layers.
- `src/data/<star>.js`: one file per star, with sources cited at the top. `src/data/index.js` lists them.
- `src/scene/star.js`: the cutaway star, shaders, picking, nebula and supernova effects. `src/scene/background.js`: the sky, reused by every page.
- `src/ui.js`, `src/main.js`: panels, timeline, HR diagram and the render loop for the star page.
- `src/distance/`: the distance page. Each rung is a 2D canvas figure with its own controls and readout.

### Things to know before changing the star page

- The star's on-screen size is `1 + 0.3 * log10(R)`; inner layers of giants are enlarged. Both are flagged on the page as not to scale.
- Surface brightness follows `surfaceGain(T)` in `star.js`, a compressed power law. Keep the ordering by temperature correct.
- Interior colours are a pseudo-colour temperature ramp; surface colour is the black-body hue.
- In shaders, clamp anything passed to `pow`. A single NaN pixel turns the whole frame black once bloom spreads it.
- `window.__stars` exposes `setU`, `setStar`, `select`, `state`, `body` and `camera` for poking at the scene from the console.

## Working here

- Check changes in the browser, not only with a build. Look at all four stars and several points on each timeline.
- Use real, sourced values. If a number is rounded or representative, say so in the data file and, where it matters, on the page.
- Commit and push to `main` when a piece of work is done and verified.
