# Cosmodex

A field guide to the universe (the tagline was "a field guide to stars" until 2026-12-02): an explorer for stars and other celestial objects. The site is called Cosmodex (like a Pokédex, for space); the repo and folder are still `stars`. Repo: https://github.com/cloudui/stars (public, branch `main`). Live at https://stars.echen.io/ (the old `cloudui.github.io/stars` address redirects there), deployed by `.github/workflows/deploy.yml` on every push to `main`. If it ever gets its own domain, replace `stars.echen.io` in `site.js`, `public/sitemap.xml` and `public/robots.txt`.

## What this is for

The owner got into astronomy through Science Bowl in school and is coming back to it as a hobby, to share a love of the subject. Science Bowl is where the interest started, not who the site is for: it is not a study guide. The reader is a curious person who likes detail, and the aim is to take concepts that normally live only in a textbook and make them something you can see and handle: **textbook diagrams you can poke**, with more depth rather than less.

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
- **Information dense.** Put the real numbers, names, dates and details right next to the interactive, because they make it interesting: the specifics a curious reader would want, and the exceptions that make a rule interesting. Don't simplify away detail the reader could handle. Dense does not mean cluttered: the visual leads and the facts support it.
- **Full screen and atmospheric.** Glass panels floating over a starfield, never a diagram laid out on a white page. It should look good enough that someone would explore it for its own sake.
- **Explains why.** Say what a thing is before going into detail, and give each structure, color or stage its physical cause in a sentence or two: why the disk is flat, why the gas glows red, why the star swells. Best of all, put the why in the caption that changes as the reader moves a slider, so they learn the cause by doing it. Anything that needs more than a couple of sentences belongs on a terms page (kind 3), linked from where it is used. "How do we know" (methods) still belongs in `../how-things-work`. Where the cause is not settled, say so rather than giving a tidy story.
- **Honest.** Say where something is not to scale, rounded, simplified or uncertain, on the page, in plain words. Relative things must look right (a hotter star must look brighter than a cooler one) even when absolute scale is compressed.
- **American spelling.** Center, color, kilometers, disk, crystallize, tons.
- **Plain language.** Written for a curious adult, not a specialist. Define each term the first time it appears. Sentence case, no all-caps labels, no jargon for its own sake.

## Where the rest is

- `.claude/rules/`: notes on each page and shared part (what it does, how its code is laid out, what its `window.__name` exposes, what went wrong before). Each loads by itself when a file it covers is opened. Before planning work on a page, or adding one, read its file; for a new page read `site-and-nav.md` too. Keep them up to date as the code changes.
- `docs/fact-check-log.md`: what has been checked and corrected on every page. Read the page's entries before changing its facts, so settled questions are not reopened.
- `docs/ideas.md`: ideas for later, what was agreed and in what order. Update it when an idea is raised or done.

Add a new star only if it shows something the existing ones do not. New pages need a card on the landing page, and new objects and events a node on `life.html`.

## Tech

- Links between pages leave off `.html` (`birth`, `star?star=crab`): GitHub Pages and the Vite dev server both serve `birth.html` at `/birth`. The files keep their `.html` names, and old `.html` links still work. A trailing slash (`/birth/`) does not work.
- Vite 5, vanilla JS (ES modules), three.js, no framework. Node 18 or newer (`.nvmrc`); the machine's default `node` may be older, so check `node -v` if the build fails with a syntax error.
- `npm run dev` to work. `npm run check` runs the tests in `tests/`, the build, and a look at the built pages, in about five seconds. The deploy runs the same command and publishes nothing if it fails.
- `scripts/drive.mjs` drives headless Chrome through a page (added 2026-12-19, when the preview pane's dev server would not start): it runs its own Vite server while it works, takes steps from a JSON file (open a page, move, click, drag, scroll, run JavaScript in the page and print the answer, save a screenshot) and prints console errors. It asks Chrome for the real GPU (`--use-angle=metal`), so soft points and shaders come out as in a browser, and frame times can be measured by looping on `requestAnimationFrame` in an `eval` step. A page left alone there draws no frames, so skip glides with the page's `jump()` and `frame()`. Usage is at the top of the file.
- Fonts: Fraunces (display, serif) and Instrument Sans (text), from `@fontsource-variable`.
- Palette and tokens are CSS variables at the top of `src/style.css`: void `#03040a`, bone `#efe8d8`, gold `#ffc65c` as the single accent.
- `src/style.css` holds the shared tokens, panels, dock and site nav, plus the star page's styles. Page-specific styles go next to the page's code.
- `src/event.css`: styles shared by the event pages and the pages built like them (stage canvas, mass scale, mass slider, the `.rows` list, the `.choice` row of buttons).
- Figures used by several pages have one home: lifetimes in `src/data/lifetimes.js`, white dwarf, neutron star and black hole limits and sizes in `src/data/remnants.js`, their layers in `src/data/remnantLayers.js`. Use these rather than writing a formula again.
- In shaders, clamp anything passed to `pow`: a single NaN pixel turns the whole frame black once bloom spreads it.

## Fact-checking

The aim is to get the pattern and the size of things right, and to claim exactly as much certainty as the science has: no more, no less.

**The bar is close to right, never plainly wrong.** The site is a set of models, not a stellar evolution code, and many of its figures have no single agreed value: published models of the same star differ by 10 to 30 percent, and some questions are still open. A figure inside that spread is fine, and so is a simplified picture that gets the pattern right. What must not get through is a claim that is plainly wrong (off by a large factor, in the wrong order, the wrong kind of object or ending, an outdated value given as current) or one stated with more certainty than the science has. Fix those. Don't chase a few percent between sources, and don't count a flag that falls inside the normal spread, from a review or another AI, as a correction.

- **Follow the consensus, not one paper.** Most figures have a generally accepted value or range (the Sun's life on the main sequence, the mass that separates white dwarfs from supernovae, how long a red dwarf lasts). Use that, and the pattern behind it. Any one paper is a source that supports the pattern, not the last word. Use a single paper's exact value only when the page needs that precision: a measured property of a named object, or a table a model is built on. When one source disagrees with the rest, go with the rest unless there is a good reason not to (newer and better data that others have taken up). Where the consensus itself is a range, show the range. Consensus means current research, not what is repeated most often: textbook rules of thumb and popular sources copy each other and can be wrong (the "ten billion years times mass to the −2.5" lifetime rule ran twice too long at 3 Suns).
- **Precision matches certainty.** Give exact figures only where they are well measured and the reader is helped by them (Sirius B's mass, the Crab Pulsar's period). Where a value is modeled, interpolated, disputed or varies between sources, round it: one significant figure, a range, or words ("a few million years", "about 4 trillion"). Don't sharpen a loose claim past what the sources support, and don't blur a well-measured one.
- **Know what a number means.** Check the definition behind a figure before using it. Ekström et al.'s 8.5 billion years for the Sun is the time until its core runs out of hydrogen; the usual 10 billion is its whole time looking like a main-sequence star. When the definition differs from what a reader expects, say so on the page.
- **One number, one place.** A figure shown on several pages comes from one shared place in the code, so pages cannot disagree (lifetimes come from `src/data/lifetimes.js`). Before adding a figure, search the site for what it already says.
- **Check against sources, not memory.** First drafts are written from memory, which blends old and new values. Check each figure by web search before a page ships, reading the paper or a reliable summary itself rather than a search snippet. The first drafts of the pairs and Type Ia pages had several wrong or outdated values (T Coronae Borealis's giant, W Ursae Majoris's masses) that a web check caught.
- **Then review the model.** A second model, told to look for faults, pushes the page to unusual settings and compares its answers with real objects. The larger errors so far were correct formulas joined in the wrong way, which only show up like this.
- **Say what is uncertain.** On the page, in plain words, say where something is rounded, simplified, representative or disputed. In the data file, cite the source and say whether a value is measured, read from a model, or interpolated.
- **Record it.** Every correction of a published fact goes in `docs/fact-check-log.md` (old → new, with the source, and what was confirmed, left as it is, or could not be verified) and in "What has been corrected" on `about.html`, newest first, linking its commit.
- **Pin it.** When a check settles a figure the model computes, add it to `tests/known.test.mjs`, so a later change cannot quietly move it. A new model gets a sweep across its sliders in `tests/sweep.test.mjs`.

## Working here

- Before drawing or modeling anything new, look at how the site already models that thing and things like it (a white dwarf appears on the star, death, pairs, Type Ia, clusters and remnants pages; a black hole on the star, remnants, pairs, compare and Milky Way pages). Search the code and open the pages. The point is to know what is there, not to be bound by it: reuse it where it fits (the remnants page draws its white dwarf with the star page's cutaway and shared layers), offer to make the old one better when the new one would outdo it, or make the new one different on purpose and say why. What should not happen is two pictures of one thing that disagree because nobody looked.
- Check changes in the browser, not only with a build. Look at several stars across the three groups, several points on each timeline, and a phone-sized window.
- Check speed on anything added (a page, a shader, a layer of points, a canvas redraw) before it ships. Measure the frame time in the browser rather than judging by eye: at rest, while dragging or playing, at a large window (2560x1600) and at phone size, and compare with the page before the change. It should hold the display's frame rate on a laptop; if it does not, find the cost and move it out of per-frame or per-pixel work (draw once into a texture, redraw only when something changed, fewer points or march steps) before adding anything else. Also check that the page's load did not grow much (`npm run build` prints bundle sizes; photos stay near 400 KB). The preview pane throttles animation, so say so when a number could not be measured there.
- Check facts as described under "Fact-checking" before a page ships.
- Run `npm run check` before committing. If a test fails, fix the cause; change a figure in `tests/known.test.mjs` only with a source for the new one, and say so.
- Commit when a piece of work is done and verified. Do not push: a push to `main` publishes the site within a minute, so the owner says when. End by saying what is committed and not yet pushed.
