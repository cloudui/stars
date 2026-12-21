---
paths:
  - "index.html"
  - "src/landing/**"
---

# The landing page

- `index.html`, the landing page: what the site is, a card for each way in (in the nav's groups and sections, from `GROUPS_OF_PAGES` in `src/landing/content.js`; each section is one block of cards under its own heading, never split across rows: blocks share a row of five only when whole ones fit, so short groups can sit together until they grow; a block of more than five wraps inside itself), and the nine named stars as direct links. The cards and stars are written into the HTML at build time (`fill` on the page's entry in `site.js`), not by the page's script: the page is centered, so content added after the first paint made it jump. Old `?star=` links to this URL are redirected to `star.html`. New pages should get a card here.
- `src/landing/`: the landing page (`main.js`, `landing.css`). `content.js` is the cards and the row of stars as HTML; it runs in Node at build time, so it must not import three.js or touch the DOM (it takes its colors from `src/scene/color.js`, the black-body color split out of `star.js` for this reason). `wordmark.js` draws the Cosmodex wordmark: Righteous, with the o as a black hole (gas falling in, a jet), and on the first visit of a session an opening: the page starts dark (an `intro` class on `<html>`, set by a script in `index.html`'s head), a star collapses into the hole, and its flash brings the page up. While dark the rest of the page is drawn at 0.004 opacity, not 0, and the opening waits for frames to come smoothly: drawn for the first time at the flash, the glass, card pictures and flash froze a browser that had not seen the site for one to two seconds (2026-12-08). Any click, key or scroll skips it; clicking the wordmark replays it; reduced motion skips it.
