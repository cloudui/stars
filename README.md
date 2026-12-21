# Cosmodex

A field guide to the universe: textbook diagrams you can poke. Cut a real star open in 3D, follow its life from cold cloud to remnant, set two stars in orbit, light up a nebula, age a cluster of stars, and turn the Milky Way in your hands.

**Live:** https://stars.echen.io/

The pages:

- **Home** (`index.html`): what the site is, a card for each way in, and the eight stars as direct links.
- **The life of a star** (`life.html`): a map of every path a star can take.
- **Inside a star** (`star.html`): eight real stars in 3D.
- **Compare stars** (`compare.html`): the eight stars side by side by size, lifetime and brightness.
- **How stars are born** (`birth.html`) and **How stars die** (`death.html`).
- **Pairs of stars** (`binary.html`) and **Type Ia supernovae** (`typeia.html`).
- **Nebulae** (`nebula.html`): five kinds of cloud, three of them one scene with a star you heat and move.
- **Star clusters** (`cluster.html`): open and globular clusters on one slider for their age, with the HR diagram that dates them.
- **The Milky Way** (`galaxy.html`): the galaxy to turn, tilt and zoom, with its parts, its rotation curve and the site's own objects where they really are.
- **Kinds of galaxy** (`galaxies.html`): Hubble's tuning fork on one slider, from ellipticals through spirals to irregulars, with real galaxies to compare.
- **How this was made** (`about.html`): what is computed, measured, rounded or only illustrated, that the site was built with AI, and its sources.

On a phone the navigation folds into a menu and the side panels open as sheets, so the picture stays visible.

## The life of a star

`life.html`. One map from cold cloud through protostar and the main sequence to what is left, in five lanes by birth mass, plus the brown dwarfs that never ignite. Each stage names the real star that is living it and opens that star at that moment; the transitions (planetary nebula, supernova, core collapse) open the birth and death pages. Drag the mass to light the path a star of that mass follows.

## Inside a star

`star.html`. Eight stars, chosen so that every stage of life and every ending has one:

- **The Sun** – fusion in a radiative core, convection in the outer third
- **Proxima Centauri** – a red dwarf that is convective all the way through and never becomes a giant
- **Sirius A** – the reverse of the Sun: a convective core under a radiative envelope
- **Delta Cephei** – a yellow supergiant that swells and shrinks every 5.4 days, the original Cepheid variable
- **Betelgeuse** – a red supergiant that ends with an onion of burning shells around an iron core, then a supernova
- **Eta Carinae** – too massive to turn red: a luminous blue variable, then a Wolf–Rayet star, then a black hole
- **Sirius B** – a white dwarf, the mass of the Sun in the size of Earth, slowly crystallizing
- **The Crab Pulsar** – a neutron star born in the supernova of 1054

Every timeline starts at the star's birth, so the remnants can be scrubbed back through the lives that made them.

- **Rotate and cut it open.** Drag to spin the star, use *Cut open* to slice a wedge out of it, and click any layer (on the star or in the panel) to see its temperature, size, how energy moves through it and what it is made of. Hover a cut face to read the temperature at that depth.
- **Scrub through its life.** The timeline runs from each star's birth to its remnant. Fusion zones glow in a color per fuel, so you can watch burning move from the core into shells. The left side counts down to the star's next milestones.
- **Hertzsprung–Russell diagram.** Shows every star's place today, the labeled regions (main sequence, giants, supergiants, white dwarfs) and the current star's path through life. Click a star on it to switch.
- **True-scale orbits.** The orbits of the planets out to Saturn are drawn relative to the star's real size, so they close in as the Sun swells, and give a ruler for the other stars.
- **True size.** A button in the dock draws the star and its layers at real proportions and zooms the view to follow it as it swells or collapses. Familiar things sit beside it at the same scale: Manhattan next to a neutron star, Earth next to a white dwarf, Jupiter next to the Sun, the planets' orbits around a supergiant.

## How stars are born

`birth.html`. Scrub from a cold cloud through collapse, protostar, disk and jets to first light, and set the mass of the clump to see what it becomes, from a brown dwarf that never ignites to a massive blue star.

## How stars die

`death.html`. Set the mass a star is born with and watch how it ends: a quiet fade, a planetary nebula and white dwarf, a supernova and neutron star, or a black hole. A scale shows where the dividing lines fall and which known stars sit where. Each ending links back to the star that goes through it.

## Pairs of stars

`binary.html`. Two stars in orbit, seen from above. Set the two masses and the gap between them, choose what each one is, and swell the first star until it fills its Roche lobe and spills gas onto the other. The page works out the orbit and names the kind of pair. Seven real pairs to start from, from Sirius and Algol to Cygnus X-1 and the Hulse–Taylor pulsar.

## Type Ia supernovae

`typeia.html`. A white dwarf gains mass, from a companion or by merging with another white dwarf, until its carbon ignites near the 1.44-Sun limit and it is destroyed. With the light curve and what is left behind.

## Star clusters

`cluster.html`. Thousands of stars born together, the same age and makeup, differing only in mass. Drag the age from a million to 13 billion years and the cluster's HR diagram burns down from the top: the heaviest stars leave the main sequence first, and the turnoff they leave behind gives the cluster's age. The picture and the diagram show the same stars, so clicking one in either marks it in both and draws its whole path. Switch between a loose open cluster and a crowded, metal-poor globular, or start from the Orion Nebula Cluster, the Pleiades, the Hyades, Messier 67, 47 Tucanae or Messier 13.

## The Milky Way

`galaxy.html`. The galaxy as the place where everything else on the site lives. Drag to turn it from face-on to edge-on, zoom from the whole Local Group down to the Sun's nearest neighbors, and light up one part at a time: the bar, the thin and thick disk, the named spiral arms, the halo with its globular clusters, the dark matter, and the black hole at the center. A chart of orbital speed against distance shows why dark matter is inferred, and a slider carries the Sun around its 220-million-year orbit. The site's own stars, clusters and nebulae are marked where they have been measured to be, each linking to its page. Nobody has seen the galaxy from outside, and the page says which parts are measured and which are drawn.

## Kinds of galaxy

`galaxies.html`. One slider runs along Hubble's tuning fork: an elliptical flattens from E0 to E7, grows a disk (S0), winds up spiral arms (Sa to Sd) and breaks into an irregular, one class melting into the next. A chooser adds a weak or strong bar, and the galaxy can be dragged from face-on to edge-on; for an elliptical the page says what class it would be given from that angle. The panel is the fork itself (click or drag along it), four trends along the sequence (bulge, gas, new stars, color), and twelve real galaxies that set the class and the tilt, from Messier 87 to the Magellanic Clouds. Accepts `?g=<id>` or `?s=&bar=&tilt=`.

## Run it

```bash
npm install
npm run dev
```

`npm run check` runs the tests, the build and a look at the built pages. The deploy runs it too, and publishes nothing if it fails.

## How accurate is it?

For the Sun, age, luminosity, radius, surface temperature and mass follow Schröder & Smith (2008), *Distant future of the Sun and Earth revisited*. The other stars use published present-day values, with their past and future rounded from evolution models of similar mass (sources are noted at the top of each file in `src/data/`). Interior boundaries, temperatures and compositions are rounded textbook values, interpolated between about a dozen keyframes per star. It is a teaching model, not a stellar evolution code.

Two things are deliberately not to scale in the normal view: the star's on-screen size grows with the logarithm of its radius (a red giant 256 times wider would not fit), and in the giant phases the tiny core and burning shells are enlarged so they can be seen. The panel always lists true sizes, and the True size button removes both compressions. Even then the glow, nebulae, supernova debris and pulsar beams are not to scale, and the page says so.

## Layout

- `src/data/model.js` – the shared star format and interpolation
- `src/data/<star>.js` – one file per star: keyframes, phases, what each layer is in each phase
- `src/scene/star.js` – the cutaway star, shaders and picking
- `src/scene/refs.js` – the reference objects for true-size mode
- `src/scene/background.js` – the sky, shared by every page
- `src/main.js`, `src/ui.js`, `src/style.css` – the star page's loop, panels and timeline, plus the shared styles
- `src/chrome.js` – the phone menu and sheets, shared by every page
- `src/landing/` – the home page
- `src/home/` – the life map: its stages and text (`map.js`) and the drawing (`main.js`)
- `src/compare/` – the compare page: sizes at one scale, lifetimes on one axis, apparent against absolute magnitude
- `site.js` – the list of pages, and the Vite plugin that writes the shared head tags and nav into each one
- `src/birth/` – the star birth page, same layout as `src/death/`
- `src/binary/` – the pairs page: the orbit and Roche lobe model with its real pairs, the drawing, and the panels
- `src/typeia/` – the Type Ia page, same layout as `src/death/`
- `src/nebula/` – the nebulae page: the classification and its physics, the drawing, and the spectrum panel
- `src/cluster/` – the clusters page: the stars and their approximate lives, the picture and HR diagram, and the panels
- `src/galaxy/` – the Milky Way page: the structure, mass model, arms and marked objects (`model.js`), the 3D picture and its labels (`stage.js`), the panels (`main.js`), and the globular cluster catalog (`globulars.js`)
- `src/galaxies/` – the kinds-of-galaxy page: the classes, trends and real galaxies (`model.js`), the drawing and the fork diagram (`stage.js`), the panels and controls (`main.js`)
- `src/about/` – the about page: accuracy, the AI disclosure and sources
- `src/death/` – the star death page: the classification and remnant model, the animated endings, and the mass scale
- `scripts/og.html` – draws the link-preview image

## Ideas for later

- A star before the main sequence (a T Tauri star)
- A sky or galaxy view to pick well-known stars from, with constellations and each star's place on the HR diagram
