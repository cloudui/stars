---
paths:
  - "scripts/*.html"
  - "scripts/skins/**"
---

# Design scratch pages

- `scripts/fonts.html` (font specimens for the Cosmodex wordmark) and `scripts/wordmarks.html` (mockups with the o swapped for a stellar object, animated) are design scratch pages kept for reference, not part of the build. Open them with `npm run dev` at `/scripts/fonts.html` and `/scripts/wordmarks.html`.
- `scripts/nav.html` is another scratch page: seven shapes for the nav (a row of menus, wordmark and text, one wide menu, an Explore panel of cards, a breadcrumb, a drawer, search), each over a stand-in page with working menus, against three groupings, with the planned Solar System and cosmology pages switchable. The wide menu was chosen.
- `scripts/styles.html` is another scratch page (2026-12-08, after the owner felt the site looked AI-generated: frosted glass, navy and gold, Fraunces, a grid of identical cards): the real pages in a frame, with one stylesheet from `scripts/skins/` added on top to try a visual direction. Three so far: a star atlas (a chart's ruled border with ticks, no boxes, Old Standard TT and STIX Two Text, designations under the star's name, the accent taken from the object's color, the landing cards as an index), an instrument console (solid black, hard edges, IBM Plex condensed and mono), and the current look with only the glass taken off. Nothing in `src/` is changed and none is chosen yet. The designations in it are from memory, unchecked.
- `scripts/cards.html` is another scratch page: the options drawn for the landing cards' thumbnails (pairs, Type Ia, nebulae), each in a real card. The chosen ones are copied into `CARDS` in `src/landing/content.js`. The nebulae card is the page's own scene in the page's colors (red glow near the star, blue farther off, dark dust in front), with the star drawn small and fine: a hard core, a faint glow, hairline spikes. A pillars drawing in the Hubble picture's teal and gold was tried and set aside: those are false colors, and the page shows neither them nor the pillars. The cards deliberately use two styles: flat diagrams for pages you work with (life map, inside a star, compare, pairs) and painted pictures for things that happen or are seen in the sky (birth, death, Type Ia, nebulae).
