# Stars

A full-screen 3D explorer for the insides and life stories of stars. It starts with the Sun.

- **Rotate and cut it open.** Drag to spin the Sun, use *Cut open* to slice a wedge out of it, and click any layer (on the Sun or in the panel) to see its temperature, size, how energy moves through it and what it is made of. Hover a cut face to read the temperature at that depth.
- **Scrub through its life.** The timeline runs from the Sun's birth to its end as a white dwarf. Fusion zones glow blue (hydrogen) or violet (helium), so you can watch burning move from the core into shells. The left side counts down to core hydrogen exhaustion and to the red giant phase, and tracks the Sun across the Hertzsprung–Russell diagram.
- **True-scale orbits.** The orbits of Mercury, Venus, Earth and Mars are drawn relative to the star's real size, so they close in as the Sun swells.

## Run it

```bash
npm install
npm run dev
```

## How accurate is it?

Age, luminosity, radius, surface temperature and mass follow Schröder & Smith (2008), *Distant future of the Sun and Earth revisited*. Interior boundaries, temperatures and compositions are rounded textbook values, interpolated between a dozen keyframes in `src/data/sun.js`. It is a teaching model, not a stellar evolution code.

Two things are deliberately not to scale: the star's on-screen size grows with the logarithm of its radius (a red giant 256 times wider would not fit), and in the giant phases the tiny core and burning shells are enlarged so they can be seen. The panel always lists true sizes.

## Layout

- `src/data/sun.js` – the evolution model: keyframes, phases, what each layer is in each phase
- `src/scene/star.js` – the cutaway star, shaders and picking
- `src/scene/background.js` – the sky
- `src/ui.js`, `src/style.css` – panels and timeline

## Ideas for later

- Other stars with their own layer structure (a massive star has a convective core and radiative envelope, the reverse of the Sun; a red dwarf is convective all the way through)
- A sky or galaxy view to pick well-known stars from, with constellations and each star's place on the HR diagram
- Nebulae and other objects
