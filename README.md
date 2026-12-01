# Stars

A full-screen 3D explorer for the insides and life stories of stars.

**Live:** https://cloudui.github.io/stars/

Eight stars, chosen so that every stage of life and every ending has one:

- **The Sun** – fusion in a radiative core, convection in the outer third
- **Proxima Centauri** – a red dwarf that is convective all the way through and never becomes a giant
- **Sirius A** – the reverse of the Sun: a convective core under a radiative envelope
- **Delta Cephei** – a yellow supergiant that swells and shrinks every 5.4 days, the original Cepheid variable
- **Betelgeuse** – a red supergiant that ends with an onion of burning shells around an iron core, then a supernova
- **Eta Carinae** – too massive to turn red: a luminous blue variable, then a Wolf–Rayet star, then a black hole
- **Sirius B** – a white dwarf, the mass of the Sun in the size of Earth, slowly crystallising
- **The Crab Pulsar** – a neutron star born in the supernova of 1054

Every timeline starts at the star's birth, so the remnants can be scrubbed back through the lives that made them.

- **Rotate and cut it open.** Drag to spin the star, use *Cut open* to slice a wedge out of it, and click any layer (on the star or in the panel) to see its temperature, size, how energy moves through it and what it is made of. Hover a cut face to read the temperature at that depth.
- **Scrub through its life.** The timeline runs from each star's birth to its remnant. Fusion zones glow in a colour per fuel, so you can watch burning move from the core into shells. The left side counts down to the star's next milestones.
- **Hertzsprung–Russell diagram.** Shows every star's place today, the labelled regions (main sequence, giants, supergiants, white dwarfs) and the current star's path through life. Click a star on it to switch.
- **True-scale orbits.** The orbits of the planets out to Saturn are drawn relative to the star's real size, so they close in as the Sun swells, and give a ruler for the other stars.

## How stars are born

`birth.html`. Scrub from a cold cloud through collapse, protostar, disc and jets to first light, and set the mass of the clump to see what it becomes, from a brown dwarf that never ignites to a massive blue star.

## How stars die

A second page, `death.html`. Set the mass a star is born with and watch how it ends: a quiet fade, a planetary nebula and white dwarf, a supernova and neutron star, or a black hole. A scale shows where the dividing lines fall and which known stars sit where. Each ending links back to the star that goes through it.

## Run it

```bash
npm install
npm run dev
```

## How accurate is it?

For the Sun, age, luminosity, radius, surface temperature and mass follow Schröder & Smith (2008), *Distant future of the Sun and Earth revisited*. The other stars use published present-day values, with their past and future rounded from evolution models of similar mass (sources are noted at the top of each file in `src/data/`). Interior boundaries, temperatures and compositions are rounded textbook values, interpolated between about a dozen keyframes per star. It is a teaching model, not a stellar evolution code.

Two things are deliberately not to scale: the star's on-screen size grows with the logarithm of its radius (a red giant 256 times wider would not fit), and in the giant phases the tiny core and burning shells are enlarged so they can be seen. The panel always lists true sizes.

## Layout

- `src/data/model.js` – the shared star format and interpolation
- `src/data/<star>.js` – one file per star: keyframes, phases, what each layer is in each phase
- `src/scene/star.js` – the cutaway star, shaders and picking
- `src/scene/background.js` – the sky
- `src/ui.js`, `src/style.css` – panels and timeline
- `src/birth/` – the star birth page, same layout as `src/death/`
- `src/death/` – the star death page: the classification and remnant model, the animated endings, and the mass scale

## Ideas for later

- A star before the main sequence (a T Tauri star)
- A sky or galaxy view to pick well-known stars from, with constellations and each star's place on the HR diagram
- Nebulae and other objects
