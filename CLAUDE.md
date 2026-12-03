# Cosmodex

A field guide to the universe (the tagline was "a field guide to stars" until 2026-12-02): an explorer for stars and other celestial objects. The site is called Cosmodex (like a Pokédex, for space); the repo and folder are still `stars`. Repo: https://github.com/cloudui/stars (public, branch `main`). Live at https://stars.echen.io/ (the old `cloudui.github.io/stars` address redirects there), deployed by `.github/workflows/deploy.yml` on every push to `main`. If it ever gets its own domain, replace `stars.echen.io` in `site.js`, `public/sitemap.xml` and `public/robots.txt`.

## What this is for

The owner got into this material through high-school Science Bowl and wants to take concepts that normally live only in a textbook and make them something you can see and handle: **textbook diagrams you can poke**.

## Scope

This project is about **objects in space and what happens to them**. Astronomy is heavily classified (spectral types, luminosity classes, kinds of remnant, kinds of supernova) and the project should respect those lines rather than blur them.

Explanations of methods ("how we measure distance", "how spectroscopy works") do not belong here. They live in the sister project `../how-things-work`, a catalog of interactive explainers. The distance ladder page was built here first and moved there.

## Kinds of page

The direction the owner has described, still being worked out:

1. **Objects.** A specific star (or later a cluster, binary, neutron star, black hole, nebula). You study it as it is now, from what we know, and explore its life: what it was and what it will become. This is `star.html`.
2. **Events and processes.** Star birth, star death (planetary nebula, the kinds of supernova), and similar. Each is a moment on an object's timeline, but also a topic worth exploring on its own, with its own explanation and diagrams. Build each once and reuse it: an object's timeline links into the event page, and the event page links back to objects that go through it.
3. **Terms and concepts.** Deeper explanations where a page needs them (degeneracy pressure, the CNO cycle, convection versus radiation, the HR diagram). Enough depth to understand the term, reachable from wherever the term is used.

## What every page should be

- **Something to manipulate.** Rotate it, cut it open, scrub time, drag a slider and watch the answer change. If nothing on the page responds to the reader, it is not finished.
- **Information dense.** Put the real numbers, names, dates and testable facts right next to the interactive: the things a Science Bowl question would ask. Dense does not mean cluttered: the visual leads and the facts support it.
- **Full screen and atmospheric.** Glass panels floating over a starfield, never a diagram laid out on a white page. It should look good enough that someone would explore it for its own sake.
- **Honest.** Say where something is not to scale, rounded, simplified or uncertain, on the page, in plain words. Relative things must look right (a hotter star must look brighter than a cooler one) even when absolute scale is compressed.
- **American spelling.** Center, color, kilometers, disk, crystallize, tons.
- **Plain language.** Written for a curious adult, not a specialist. Define each term the first time it appears. Sentence case, no all-caps labels, no jargon for its own sake.

## What exists

- `index.html`, the landing page: what the site is, a card for each way in (grouped under small headings that match the nav's groups, in `CARD_GROUPS` in `src/landing/main.js`), and the eight named stars as direct links. Old `?star=` links to this URL are redirected to `star.html`. New pages should get a card here.
- `life.html`, the map of a star's life: every path a single star can take, from cold cloud through protostar and main sequence to its remnant, in five lanes by birth mass (the same five endings as the death page) plus the brown-dwarf branch. Each stage names the real star that is living it and links to that star at that moment; transitions link to the event pages. A mass slider lights the lane a star of that mass follows. Accepts `?m=<mass>`. The map is laid out in screen pixels to fill the window, and drops each lane's second line of text when the window is short. On a phone it draws one path at a time, top to bottom, chosen with the mass slider or a row of the five endings above it. New objects and events should get a node here.
- `star.html`, an object page: a 3D star you can rotate, cut open and click through layer by layer, with a timeline from birth to remnant, per-fuel fusion colors, countdowns to milestones, an HR diagram and true-scale planet orbits. Accepts `?star=<id>&u=<0..1>` so other pages can link to a moment in a star's life. A "True size" button in the dock draws the star and its layers at real proportions, zooms the view to follow it as it grows or shrinks, and sets familiar things beside it at the same scale (Manhattan, the Moon, Earth, Jupiter, the Sun today, the planets' orbits) with a ruler. Eight stars, chosen so that every stage of life and every ending has one, picked from a menu grouped by stage:
  - In their prime: the Sun, Proxima Centauri (fully convective), Sirius A (convective core, radiative envelope)
  - Late in life: Delta Cephei (a pulsating Cepheid), Betelgeuse (red supergiant, onion shells, supernova), Eta Carinae (luminous blue variable, Wolf–Rayet star, black hole)
  - Remnants: Sirius B (white dwarf that crystallizes), the Crab Pulsar (neutron star with a layered interior and beams)
  Every star's timeline starts at its birth, so one that is a remnant today can be scrubbed back through the life that made it. Each also has a short "how it got here" note under its name.
- `compare.html`, the eight stars side by side, three ways, chosen in the dock. Accepts `?view=sizes|lives|light`.
  - Sizes: the stars plus Manhattan, the Moon, Earth, Jupiter, the orbits of Earth and Jupiter, and the event horizons of two black holes (Sagittarius A* and M87*) in one row at one scale. The slider flies along the row, zooming out as things get bigger. "At their largest" swaps each star for the widest moment of its life.
  - Lifetimes: all eight born together, one bar each on a shared time axis (stretched by default, with an even scale to show how lopsided it is), colored by the star's surface as it ages. The slider is the time since birth and shows what each star is at that moment.
  - Brightness: apparent magnitude against absolute magnitude. The slider moves all eight to one distance, from 1 AU to 100,000 light-years, with a button for 10 parsecs. Magnitudes are for visible light with no dust correction, and the page says so. This is about the stars' own light; how distances are measured still belongs in `../how-things-work`.
- `birth.html`, an event page: how stars are born. Five acts (cold cloud, collapse and fragmentation, protostar, disk and jets, first light) with a slider for the mass of the clump, which decides what forms: brown dwarf, red dwarf, Sun-like, intermediate or massive star. Shows the class it becomes, how common that is, the time to ignition and its Hayashi/Henyey path on an HR diagram. Accepts `?m=<mass>`.
- `binary.html`, an object page for pairs of stars, seen from above the orbit. Sliders for the two masses, the gap between them and how far the first star has swelled; a chooser for what each one is (star, white dwarf, neutron star, black hole); and seven real pairs to start from (Sirius, Alpha Centauri, Algol, W Ursae Majoris, T Coronae Borealis, Cygnus X-1, the Hulse–Taylor pulsar). The page works out the orbit (Kepler's third law), the balance point and the Roche lobes, draws gas spilling across when a star fills its lobe (the stream's path is computed: a particle released at the crossing point and followed under both stars' gravity in the rotating frame, `streamPath` in `model.js`), and names the kind of pair: detached, semi-detached, contact, common envelope, cataclysmic variable, X-ray binary, compact pair. Accepts `?pair=<id>` or `?k1=&m1=&k2=&m2=&a=&w=`.
- `typeia.html`, an event page: Type Ia supernovae. Two routes chosen in the dock (a white dwarf fed by a companion, or two white dwarfs merging), a slider for the mass, and three acts like the death page. The panel shows the dwarf's mass against the 1.44-Sun limit and a light curve (against a Type II) with a marker that follows the timeline. Two white dwarfs that stay under 1.38 Suns together merge without exploding. Accepts `?route=feed|merge&m=<mass>`.
- `nebula.html`, a kinds page for nebulae. Three of the five kinds are one scene: a cloud with a star whose temperature and distance you set. With no star near it is a dark nebula, lit by a cooler star a reflection nebula, and around a star over 25,000 K whose ultraviolet reaches it (the Strömgren radius, computed) an emission nebula; part of a cloud can be each at once. The planetary nebula and the supernova remnant have one slider, their age, and real examples that set it. The panel draws the spectrum that tells the kinds apart. Accepts `?kind=dark|reflection|emission|planetary|remnant`, `?kind=planetary&age=<years>`, or `?t=<kelvin>&d=<light-years>`.
- `cluster.html`, a kinds page for star clusters: many stars born together, the same age and makeup, differing only in mass. One slider for the cluster's age (a million to 13.5 billion years, log, with Play) and a chooser for open or globular. The right panel is the cluster's HR diagram, one dot per star, with the main-sequence turnoff ringed and labeled with its mass and spectral type; the picture in the middle shows the same stars (click one in either to ring it in both, read what it is and see its whole path, past solid and future dashed). The open cluster is 1,500 stars from 0.08 Suns up with the Sun's metals; the globular is the 6,000 stars above half a Sun out of about 25,000, with a thirtieth of the Sun's metals, which shifts its main sequence (the Sun-like one stays as a dashed line). Six real clusters set the age, kind and metals, from rows in the panel or marks along the slider: the Orion Nebula Cluster, the Pleiades, the Hyades, Messier 67, 47 Tucanae, Messier 13. A young cluster still has its pink birth gas; supernovae flash during Play. A note appears when the combination is one the Milky Way does not have (an old open cluster, a young globular). 47 Tucanae is drawn more concentrated than Messier 13 (a `core` on its entry in `REAL`). On a phone the diagram sits above the dock and the picture above it. Accepts `?c=<id>` or `?kind=open|globular&age=<years>`, plus `&star=<index>` for a picked star.
- `about.html`: how the site was made (with AI, and says so), how accurate it is in four tiers (computed, measured, rounded, illustration), and the sources. Plain text over the sky, the one page with nothing to manipulate. Not in the nav; linked from the foot of the landing page. When a page gains a new source or a new kind of simplification, add it here. It also lists the kinds of mistake found so far and a public corrections log ("What has been corrected"), newest first, each entry linking to its commit: add an entry there, as well as in the fact-check log below, whenever a published fact is corrected. The opening is in the owner's own first-person voice; keep it plain and keep the line that there may still be errors and that what is published has been checked against real measurements, rather than general remarks about AI.
- `death.html`, an event page: how stars die. One slider for the mass a star is born with, five endings (helium white dwarf, planetary nebula and white dwarf, the 8 to 10 borderline, supernova and neutron star, black hole), each animated in three acts, with a mass scale showing the classification and the remnant mass against the Chandrasekhar and neutron-star limits. Accepts `?m=<mass>`. Each ending links to the star that goes through it, and each star links here.

## Ideas the owner has raised

- More event pages as they come up (novae and kilonovae could follow the pairs page)
- More stars only where they teach something new: a T Tauri star (before the main sequence), Rigel, Vega
- Star clusters on the HR diagram, where the main-sequence turnoff gives the cluster's age (done: `cluster.html`)
- Neutron stars, black holes, nebulae and gas clouds
- A constellation or sky view for picking famous stars
- Formation of the Solar System (probably its own explorer)
- Agreed 2026-12-02 to grow outward from stars rather than reframe the site: binaries (with a Type Ia event page), then a nebulae "kinds" page shaped like the death page (done), then clusters (done), then galaxies last, starting with the Milky Way as where these stars live. Each new kind of page gets its own group in the nav.
- No framework: revisit only for a large generated catalog (then Astro) or app-like features.
- "Star of the day" was considered and set aside: most stars repeat the same few structures

Add a new star only if it shows something the existing ones do not.

## Tech

- Links between pages leave off `.html` (`birth`, `star?star=crab`): GitHub Pages and the Vite dev server both serve `birth.html` at `/birth`. The files keep their `.html` names, and old `.html` links still work. A trailing slash (`/birth/`) does not work.
- Vite 5, vanilla JS (ES modules), three.js, no framework. Node 18 or newer (`.nvmrc`); the machine's default `node` may be older, so check `node -v` if the build fails with a syntax error.
- `npm run dev` to work, `npm run build` to check.
- `site.js` lists every page (title, description, stylesheets, its name in the nav) and the nav's groups. A group with several pages is a label that opens a small menu (hover, focus or tap; `src/chrome.js` handles the tap); a group with one page is a plain link. On phones the menu button lists every group in full. A small Vite plugin in it writes the shared head tags and the nav into each HTML file where it finds `<!-- head -->` and `<!-- nav -->`. To add a page, create the HTML with those two markers and add it to `site.js`, then to `public/sitemap.xml`. The nav shares a row with the star picker on the star page, so keep its labels short.
- The link-preview image `public/og-image.jpg` is drawn by `scripts/og.html`; the command to re-render it is in a comment at the top of that file.
- `scripts/fonts.html` (font specimens for the Cosmodex wordmark) and `scripts/wordmarks.html` (mockups with the o swapped for a stellar object, animated) are design scratch pages kept for reference, not part of the build. Open them with `npm run dev` at `/scripts/fonts.html` and `/scripts/wordmarks.html`.
- Fonts: Fraunces (display, serif) and Instrument Sans (text), from `@fontsource-variable`.
- Palette and tokens are CSS variables at the top of `src/style.css`: void `#03040a`, bone `#efe8d8`, gold `#ffc65c` as the single accent.
- `src/style.css` holds the shared tokens, panels, dock and site nav, plus the star page's styles. Page-specific styles go next to the page's code.

### Layout

- `src/data/model.js`: the star format. A star is a list of keyframes along a non-linear timeline slider `u` (0 to 1), interpolated in log space. Each keyframe gives age, phase, L, R, Teff, M, Tc and its layers.
- `src/data/<star>.js`: one file per star, with sources cited at the top. `src/data/index.js` lists them and the picker's groups. A star can also switch on effects over a stretch of its timeline: `pulseU` (Cepheid pulsation), `lobesU` (eruption lobes), `beamsU` (pulsar beams), `holeU` (black hole from here on), `shedU`/`shedEndU` (nebula or supernova debris), `supernova` (strength, 0 to 1).
- `src/scene/star.js`: the cutaway star, shaders, picking, nebula and supernova effects. `src/scene/background.js`: the sky, reused by every page.
- `src/scene/refs.js`: the reference objects for true-size mode.
- `src/chrome.js`: page furniture shared by every page, for phones (860px and narrower): the nav folds into a menu button, and the left text and right panel become sheets opened from two buttons under the title. Each page's stylesheets are linked from its HTML, not imported from its script, so pages never show unstyled.
- `src/nebula/`: the nebulae page. `model.js` is the classification, the Strömgren and remnant sizes, the spectra, the text and examples; `stage.js` draws the cloud and the two shells; `main.js` is the panels and the spectrum. `window.__nebula` exposes `choose(kind)`, `set({T, d, age})` and `state`.
- `src/cluster/`: the clusters page. `model.js` makes the stars (Kroupa's mass function, sampled evenly with a fixed seed so the cluster is the same every visit), gives each an approximate life (`makeStar`, `evolve`, `path`), and holds the two kinds, the real clusters and the text; lifetimes are Ekström et al. (2012), not the M^-2.5 rule in `src/death/fates.js`, which runs long between 1.5 and 5 Suns, while the fate and remnant mass still come from `fates.js`. `stage.js` draws the picture and the HR diagram, both on 2D canvases and both redrawn only when something changed; `main.js` is the panels, picking, Play and the phone layout (it moves `#hrBox` out of the panel on phones). `window.__cluster` exposes `load(id)`, `select(i)`, `set({kind, age, feh})`, `state` and `view`. `fbm` is exported from `src/nebula/stage.js` for the birth gas.
- `src/about/`: the about page (`about.css`, and a `main.js` that only runs the sky).
- `src/landing/`: the landing page (`main.js`, `landing.css`). `wordmark.js` draws the Cosmodex wordmark: Righteous, with the o as a black hole (gas falling in, a jet), and on the first visit of a session an opening: the page starts dark (an `intro` class on `<html>`, set by a script in `index.html`'s head), a star collapses into the hole, and its flash brings the page up. Any click, key or scroll skips it; clicking the wordmark replays it; reduced motion skips it.
- `src/home/`: the life map page (`life.html`). `map.js` is the stages, their text and links; `main.js` lays out and draws the SVG map; `home.css`.
- `src/ui.js`, `src/main.js`: panels, timeline, HR diagram and the render loop for the star page.
- `src/event.css`: styles shared by the event pages and the pages built like them (stage canvas, mass scale, mass slider, the `.rows` list, the `.choice` row of buttons).
- `src/compare/`: the compare page. `main.js` owns the sky, dock and switching; `sizes.js`, `lives.js` and `light.js` are the three views, each drawing on one 2D canvas and filling the panels; `common.js` is formatting and how a star is drawn in 2D. Each star's `distLy` and `vmag` (distance and apparent visual magnitude) live in its data file.
- `src/birth/`: the star birth page, laid out like `src/death/`: `model.js`, `stage.js`, `main.js`.
- `src/binary/`: the pairs page. `model.js` is the physics (sizes, Kepler, Roche lobes, the classification and its text) and the real pairs with their sources; `stage.js` draws the pair on a 2D canvas; `main.js` is the sliders and panels. `window.__binary` exposes `load(id)`, `set({...})` and `state`.
- `src/typeia/`: the Type Ia page. `model.js` is the two routes, their text, the light curves and facts; `stage.js` draws them using the glow and explosion helpers exported from `src/death/stage.js`; `main.js` is the panels. `window.__typeia` exposes `setRoute`, `setMass`, `setP`.
- `src/death/`: the star death page. `fates.js` is the classification, text and remnant model; `stage.js` draws the endings on a 2D canvas; `main.js` is the panels and mass scale.

### Things to know before changing the star page

- The star's on-screen size is `1 + 0.3 * log10(R)`, with a floor so white dwarfs and neutron stars stay visible; inner layers of giants are enlarged. Both are flagged on the page as not to scale. True-size mode bypasses both by passing `state.size` and real layer radii to `Star.update`; the glow, nebulae, debris and beams stay at their usual size and the page says so.
- Surface brightness follows `surfaceGain(T)` in `star.js`, a compressed power law. Keep the ordering by temperature correct.
- Interior colors are a pseudo-color temperature ramp; surface color is the black-body hue.
- In shaders, clamp anything passed to `pow`. A single NaN pixel turns the whole frame black once bloom spreads it.
- `window.__stars` exposes `setU`, `setStar`, `select`, `setTrueSize`, `state`, `body` and `camera` for poking at the scene from the console.

## Fact-check log

- **2026-12-02, pairs and Type Ia pages** (`src/binary/`, `src/typeia/`): checked by web search; T Coronae Borealis's giant and W Ursae Majoris's masses among the fixes (see git history).
- **2026-12-02, the clusters page** (`src/cluster/`): figures checked by web search (listed at the top of `model.js`), then reviewed by a second model (Opus 5.5) in the browser and against the literature before release. Corrected:
  - The turnoff's temperature rose again between 2 and 5 billion years, and a 2-billion-year cluster was called type G (5,840 K), because every star above 1.6 Suns cooled by a fifth on the main sequence. The cooling now grows with mass (7% at 1.45 Suns to 20% from 2.4), and the turnoff cools steadily with age: 6,720 K, type F, at 2 billion years.
  - A globular had 9 horizontal-branch stars against 27 red giants brighter than them (a ratio of 0.33; counted in real ones it is 1.2 to 1.9, Salaris et al. 2004). Red giants now climb by fuel use (time left before the tip goes as brightness^-0.86) and spend less of their lives on the branch; the ratio is about 1.4. Light from a globular fell by a factor of four as a result (too many giants near the tip before).
  - The metal-poor lifetime factor (fitted at 0.8 Suns) shortened every star's life by 44%, so a young globular's turnoff was far too light (17.6 Suns at 5 million years against 33.8). It now fades out by 3 Suns.
  - Old, heavy white dwarfs sat near 10,000 K at the faint end (Mestel's law makes heavy ones brighter at a given age). They now fade faster once crystallized and end below the faint end.
  - Text: Milky Way globulars are "nearly all" 10 to 13 billion years old (Whiting 1 is about 6), "most" are in the halo, and their metals run from a third to under a hundredth of the Sun's (the description said "a few percent"). The counts of neutron stars and black holes are upper limits, and the page says so. Captions define their terms (no bare "AGB"), a white dwarf hotter than the scale reads "over 100,000 K", and an oxygen–neon white dwarf's mass shows two decimals next to the 1.44 limit.
  - Picture: a newborn cluster is buried in its glowing cloud, and the middle clears with age (it was a hollow ring from the start). 47 Tucanae is drawn with half the core radius of Messier 13 (really about a third: 0.6 against 1.75 parsecs).
  - Diagram: stars hotter than 50,000 K are arrowheads on the left edge; white dwarfs fainter than the chart are left off; "giants" moved clear of the giant branch.
  - Confirmed: the six clusters' distances, ages, sizes, member counts and metals; turnoff masses of the Hyades (2.4 Suns), M67 (1.3) and the two globulars (0.79, 0.87); Ekström et al. (2012) lifetimes; Kroupa's shares; Sandage 1953 and Shapley 1918; the counts of known clusters; the tip of the red giant branch (2,000 to 2,500 Suns).
  - Left as it is: single stars only; no star escapes, so an old open cluster keeps all its red dwarfs; all neutron stars and black holes are kept; on the diagram the horizontal branch has about ten stars because only 6,000 are drawn; the six rows and the facts need scrolling on a laptop-sized window (the slider's marks reach all six); 47 Tucanae has no mark on a phone's slider.
  - Could not verify line by line: the zero-age brightness table, the subgiant and giant-branch shares for masses between 1.25 and 8 Suns, blue loops and supergiant temperatures (drawn shapes), and the white dwarf cooling factor for heavy remnants (a stand-in).
- **2026-12-02, the nebulae page** (`src/nebula/`): reviewed by a second model (Opus 5.5) in the browser and against the literature before release. Corrected:
  - A hot star outside the cloud was called a reflection nebula because the gap was treated as dense gas; the gap is now empty, and the star ionizes a skin on the side facing it (depth = bubble³ / (3 × gap²)). The drawing marches the same balance from the star, so dense knots cast shadows.
  - The 25,000 K line is now soft: a slightly cooler star lights a small patch, and the page calls a mostly blue cloud with a red patch or rim a reflection nebula with a glowing patch.
  - Supernova remnant: speed and temperature jumped at the stage changes and the young remnant was too large (23 light-years at 350 years; Cassiopeia A is 10 to 16). The three stages are now blended smoothly with Sedov–Taylor set to 16.5 light-years at 1,000 years, and the speed is the slope. Post-shock temperatures above 50 million K are shown as "tens of millions" (the electron temperature that is measured).
  - Oxygen's green lines, and the green-blue of the drawing, now need a star well above 30,000 K (they were always on). An unlit planetary nebula shows a reflected spectrum.
  - Planetary nebula core heats faster (50,000 K by 1,000 years; the Cat's Eye's is 40,000 to 80,000 K). Known planetary nebulae: about 3,000 → about 4,000 (HASH database, 2022 to 2025).
  - Text: Messier's catalog (first published 1774, later extended to 110); dust scatters blue "more", not "far better" than red; visible synchrotron glow only where a pulsar powers it; "among ordinary stars" only the hottest ionize.
  - Examples: the Witch Head (really lit by a far-off supergiant) replaced by the Iris Nebula; the Crab (a pulsar wind nebula, not a shell) replaced by Tycho's remnant. Both replacements were then checked by web search.
  - Confirmed: the Strömgren radius and its 10 light-years at 10⁴⁹ photons a second in 100 atoms per cm³; O-star ionizing rates against Martins et al. (2005); the post-shock temperature formula; the 30,000-year cooling onset; the distances and ages of the other examples.
  - Left as it is: the planetary nebula is still a drawn ellipse, not painted from noise; the old remnant comes out about a quarter smaller than the Cygnus Loop.
- **2026-12-02, the older pages** (the eight stars, `src/death/fates.js`, `src/birth/`, `src/home/map.js`, `src/compare/`, page text). Corrected (old → new, source):
  - Sirius A surface 9,940 K → 9,845 K and luminosity 25.4 → 24.7 (Davis et al. 2011; Bond et al. 2017).
  - Sirius B radius 0.0084 → 0.0081 Suns, surface 25,000 → 25,400 K, luminosity 0.0248 → 0.0245, became a white dwarf 124 → 126 million years ago (Bond et al. 2017: 0.008098, 25,369 K, cooling age ~126 Myr).
  - Delta Cephei mean radius 44.5 → 43 Suns, luminosity 2,160 → 2,020 (Mérand et al. 2015, Table 3).
  - Crab Pulsar slowing 38 → about 36 billionths of a second a day (Lyne et al. 2015, Table 2: ν = 29.947 Hz, ν̇ = −3.775e-10 Hz/s); magnetic field "a trillion" → "ten trillion" times Earth's (3.8e12 G from the spin-down formula against ~0.5 G).
  - Betelgeuse as a supernova: "for weeks would outshine the full Moon" → "for months about as bright as a half Moon" (peak magnitude about −10 to −11 at 168 pc; full Moon is −12.7).
  - Eta Carinae V 4.3 → 4.0 (4.2 in 2018, about 3.9 now).
  - Orion Nebula 1,340 → 1,300 light-years (Kounkel et al. 2017, 388 pc; Gaia ~400 pc); Eagle Nebula 6,500 → 5,700 light-years (Kuhn et al., Gaia DR2, 1,740 pc).
  - Birth page shares: A and B stars "1 in 50" → "fewer than 1 in 100"; massive stars "fewer than 1 in 300" → "fewer than 1 in 1,000" (LeDrew 2001: A 0.61%, B 0.12%).
  - Compare page: Betelgeuse's outer layers "thinner than the best vacuum made on Earth" (false) → "on average about 20,000 times thinner than air" (computed from 17.5 Suns in 764 Suns' width).
  - Death page: a red supergiant is "hundreds of millions" → "tens of millions" of times wider than a neutron star (computed).
  - NGC 6946-BH1: "the best candidate" → "one of the best candidates", noting JWST (Beasor et al. 2024) suggests a merger.
  - Comment fixes: Sun (Schröder & Smith Table 1 matched), Proxima (Kervella 2017 radius 0.154 ± 0.0045), Betelgeuse (Joyce 2020 ranges), Crab (Weisskopf 2011 is the "phase-resolved spectroscopy II" paper; its limit is roughly 2 to 3 MK).
  - Could not verify: when Sirius B starts to crystallize (14,000 K, ~0.9 Gyr; ESA says massive white dwarfs reach it in about a billion years, consistent); Delta Cephei's 5,500–6,800 K range; Proxima's own Teff in Boyajian 2012 (2,990 K is within ~100 K of published values); Proxima's 4-trillion-year life (Adams et al. 2004 give ~1 trillion for 0.25 Suns and several trillion for 0.1, so plausible); Hillier et al. 2001's figures for Eta Carinae (paper not retrieved; the 60 and 800 Suns radii match secondary sources); the Sun's base-of-RGB age; Betelgeuse's "about 100,000 years" to collapse. Evolution keyframes were checked only for ordering and plausibility.
  - Confirmed (unchanged): Sun's present values and its Schröder & Smith path; Proxima mass, distance and magnitude; Sirius masses, distance (parallax 378.9 mas, 8.6 ly), age, period, Sirius B's V 8.44 and progenitor ~5 Suns; Delta Cephei period, distance (273 pc), magnitude range; Betelgeuse mass, radius, distance, temperature, age; Eta Carinae distance and Great Eruption mass (>10 Suns); Crab period, spin-down power, 1054 date, distance within its error; Kalirai 2008 white dwarf relation; Sgr A* and M87* masses and distances; planet and Moon sizes; the death and birth fact lists otherwise.

## Working here

- Check changes in the browser, not only with a build. Look at several stars across the three groups, several points on each timeline, and a phone-sized window.
- Check figures against published sources before a page ships, not from memory: the first drafts of the pairs and Type Ia pages had several wrong or outdated values (T Coronae Borealis's giant, W Ursae Majoris's masses) that a web check caught.
- Use real, sourced values. If a number is rounded or representative, say so in the data file and, where it matters, on the page.
- Commit and push to `main` when a piece of work is done and verified.
