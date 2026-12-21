---
paths:
  - "compare.html"
  - "src/compare/**"
---

# The compare page

- `compare.html`, the nine stars side by side, three ways, chosen in the dock. Accepts `?view=sizes|lives|light`.
  - Sizes: the stars plus Manhattan, the Moon, Earth, Jupiter, the orbits of Earth and Jupiter, and the event horizons of two black holes (Sagittarius A* and M87*) in one row at one scale. The slider flies along the row, zooming out as things get bigger. "At their largest" swaps each star for the widest moment of its life.
  - Lifetimes: all nine born together, one bar each on a shared time axis (stretched by default, with an even scale to show how lopsided it is), colored by the star's surface as it ages. The slider is the time since birth and shows what each star is at that moment.
  - Brightness: apparent magnitude against absolute magnitude. The slider moves all nine to one distance, from 1 AU to 100,000 light-years, with a button for 10 parsecs. Magnitudes are for visible light with no dust correction, and the page says so. This is about the stars' own light; how distances are measured still belongs in `../how-things-work`.
- `src/compare/`: the compare page. `main.js` owns the sky, dock and switching; `sizes.js`, `lives.js` and `light.js` are the three views, each drawing on one 2D canvas and filling the panels; `common.js` is formatting and how a star is drawn in 2D. Each star's `distLy` and `vmag` (distance and apparent visual magnitude) live in its data file.
