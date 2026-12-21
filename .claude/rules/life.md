---
paths:
  - "life.html"
  - "src/home/**"
---

# The map of a star’s life

- `life.html`, the map of a star's life: every path a single star can take, from cold cloud through protostar and main sequence to its remnant, in five lanes by birth mass (the same five endings as the death page) plus the brown-dwarf branch. Each stage names the real star that is living it and links to that star at that moment; transitions link to the event pages. A mass slider lights the lane a star of that mass follows. Accepts `?m=<mass>`. The map is laid out in screen pixels to fill the window, and drops each lane's second line of text when the window is short. The text box under it is as tall as the longest stage's text needs at the window's width (`fitDock` in `src/home/main.js`), unless that would squeeze the map below its minimum height (then the text scrolls, as at 1024x768 for a few stages). On a phone it draws one path at a time, top to bottom, chosen with the mass slider or a row of the five endings above it. New objects and events should get a node here.
- `src/home/`: the life map page (`life.html`). `map.js` is the stages, their text and links; `main.js` lays out and draws the SVG map; `home.css`.
