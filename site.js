// The list of pages, and the two things every page shares: its head tags and
// the site nav. A small Vite plugin writes both into each HTML file where it
// finds <!-- head --> and <!-- nav -->, in the dev server and in the build.
// To add a page: create its HTML file with those two markers and list it here.

import { basename, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { CARDS, GROUPS_OF_PAGES, cardsHtml, starRowHtml } from './src/landing/content.js';

const ORIGIN = 'https://stars.echen.io';

/** file -> { path (its URL, without .html), nav (its name in the nav), title, description, css, preload (extra fonts),
 *  fill (marker -> function giving the HTML written in its place, so content is there on the first paint) } */
export const PAGES = {
  'index.html': {
    path: '', nav: 'Home',
    title: 'Cosmodex: a field guide to the universe',
    description: 'An interactive field guide to the universe. Cut a star open in 3D, follow its life from cold cloud to white dwarf, neutron star or black hole, set two stars in orbit, watch a supernova, and light up a nebula.',
    css: ['/src/landing/landing.css'],
    // The wordmark's font.
    preload: ['/node_modules/@fontsource/righteous/files/righteous-latin-400-normal.woff2'],
    // Written in at build time rather than by the page's script: the page is centered, so content added
    // after the first paint made everything jump up.
    fill: { '<!-- cards -->': cardsHtml, '<!-- stars -->': starRowHtml },
  },
  // Not in the nav: linked from the foot of the landing page.
  'about.html': {
    path: 'about', nav: 'About',
    title: 'How Cosmodex was made, and how accurate it is',
    description: 'What on this site is computed, what is measured, what is rounded and what is only an illustration; that it was built with AI; and the published sources behind the numbers.',
    css: ['/src/landing/landing.css', '/src/about/about.css'],
  },
  'life.html': {
    path: 'life', nav: 'The life of a star',
    title: 'The life of a star, from cloud to remnant · Cosmodex',
    description: 'A map of every path a star can take, from cold cloud to white dwarf, neutron star or black hole. Pick a birth mass, follow its life, and open any stage as a real star you can cut open.',
    css: ['/src/event.css', '/src/home/home.css'],
  },
  'star.html': {
    path: 'star', nav: 'Inside a star',
    title: 'Inside a star, through its life · Cosmodex',
    description: 'Rotate a 3D star, cut it open layer by layer and scrub through its life from birth to remnant. Nine stars from Proxima Centauri to the Crab Pulsar, with real numbers, fusion shells and an HR diagram.',
    css: ['/src/photo.css'],
  },
  'compare.html': {
    path: 'compare', nav: 'Compare stars',
    title: 'Compare stars: size, lifetime and brightness · Cosmodex',
    description: 'Nine real stars side by side. Fly from a neutron star the size of a city to a supergiant wider than the orbit of Mars, race their lifetimes, and move them to the same distance to see which is truly brightest.',
    css: ['/src/event.css', '/src/compare/compare.css'],
  },
  'binary.html': {
    path: 'binary', nav: 'Binary stars',
    title: 'Binary stars: orbits, Roche lobes and mass transfer · Cosmodex',
    description: 'Two stars in orbit, seen from above. Set their masses and the gap between them, swell one until it spills gas onto the other, and see what kind of binary that makes, from Sirius and Algol to Cygnus X-1.',
    css: ['/src/event.css', '/src/binary/binary.css', '/src/photo.css'],
  },
  'typeia.html': {
    path: 'typeia', nav: 'Type Ia supernovae',
    title: 'Type Ia supernovae: a white dwarf pushed past its limit · Cosmodex',
    description: 'Feed a white dwarf from a companion star, or merge two, and watch it reach the Chandrasekhar limit and destroy itself. With the light curve, what is left behind and the supernovae of 1006, 1572 and 1604.',
    css: ['/src/event.css', '/src/typeia/typeia.css', '/src/photo.css'],
  },
  'nebula.html': {
    path: 'nebula', nav: 'Nebulae',
    title: 'Nebulae: five kinds of glowing and dark cloud · Cosmodex',
    description: 'Move a star toward a cloud of gas and dust and turn up its heat: the cloud goes from a dark nebula to a blue reflection nebula to a glowing red emission nebula. Then age a planetary nebula and a supernova remnant, with their spectra.',
    css: ['/src/event.css', '/src/nebula/nebula.css', '/src/photo.css'],
  },
  'cluster.html': {
    path: 'cluster', nav: 'Clusters',
    title: 'Star clusters: open, globular and the turnoff that dates them · Cosmodex',
    description: 'A thousand stars born together, on one slider for their age. Watch the cluster’s HR diagram burn down from the top, read its age off the main-sequence turnoff, and compare a loose young open cluster with an ancient globular.',
    css: ['/src/event.css', '/src/cluster/cluster.css', '/src/photo.css'],
  },
  'galaxy.html': {
    path: 'galaxy', nav: 'Milky Way',
    title: 'The Milky Way: the galaxy all of this is in · Cosmodex',
    description: 'Turn the Milky Way from face-on to edge-on, light up its bar, disk, spiral arms, halo and dark matter, carry the Sun around its 220-million-year orbit, and find real stars, clusters and nebulae where they sit in it.',
    css: ['/src/event.css', '/src/galaxy/galaxy.css', '/src/photo.css'],
  },
  'galaxies.html': {
    path: 'galaxies', nav: 'Kinds of galaxy',
    title: 'Kinds of galaxy: Hubble’s tuning fork, from ellipticals to irregulars · Cosmodex',
    description: 'One slider along Hubble’s tuning fork: watch an elliptical flatten, grow a disk, wind up spiral arms and break into an irregular. Add a bar, turn it edge-on, and compare with Andromeda, Messier 87, the Whirlpool and the Magellanic Clouds.',
    css: ['/src/event.css', '/src/galaxy/galaxy.css', '/src/galaxies/galaxies.css', '/src/photo.css'],
  },
  'active.html': {
    path: 'active', nav: 'Active galaxies',
    title: 'Active galaxies: quasars, Seyferts, blazars and the black hole behind them · Cosmodex',
    description: 'Feed a giant black hole and zoom from its horizon out to jets a million light-years long. Set its mass, how hard it is fed and the side you see it from, and watch one engine become a Seyfert galaxy, a quasar, a radio galaxy or a blazar.',
    css: ['/src/event.css', '/src/galaxy/galaxy.css', '/src/active/active.css', '/src/photo.css'],
  },
  'mergers.html': {
    path: 'mergers', nav: 'Mergers',
    title: 'Galaxy mergers: tails, rings and what two galaxies become · Cosmodex',
    description: 'Send two galaxies at each other and follow every star: set the mass ratio, how close they pass and which way each disk turns, then scrub four billion years of tails, bridges, rings and streams. With the Mice, the Antennae, the Cartwheel and the Milky Way’s own future.',
    css: ['/src/event.css', '/src/galaxy/galaxy.css', '/src/mergers/mergers.css', '/src/photo.css'],
  },
  'remnants.html': {
    path: 'remnants', nav: 'Remnants',
    title: 'Stellar remnants: white dwarfs, neutron stars and black holes · Cosmodex',
    description: 'One slider for the mass of a dead star’s core: a white dwarf that shrinks as it gets heavier, a neutron star the width of a city, then a black hole. Cut each open, watch white dwarfs freeze and pulsars slow down, and spin up a black hole.',
    css: ['/src/event.css', '/src/remnants/remnants.css', '/src/photo.css'],
  },
  'sun.html': {
    path: 'sun', nav: 'The active Sun',
    title: 'The active Sun: sunspots, flares, the corona and the 11-year cycle · Cosmodex',
    description: 'Turn the Sun and see it in five kinds of light: sunspots on the surface, prominences, loops of million-degree gas, the magnetic map under them all, and the corona of an eclipse. Scrub through the 11-year cycle, set off a flare, and jump to real storms from 1859 to 2024.',
    css: ['/src/event.css', '/src/galaxy/galaxy.css', '/src/active/active.css', '/src/sun/sun.css', '/src/photo.css'],
  },
  'moon.html': {
    path: 'moon', nav: 'Sun, Earth and Moon',
    title: 'The Sun, Earth and Moon: phases, eclipses and tides on any date · Cosmodex',
    description: 'Earth and the Moon to scale on any date from 1900 to 2100, lit by the real Sun. See why the Moon has phases, why it changes size, why eclipses are rare, and watch the Moon’s shadow cross Earth in 2017, 2024 and 2027, from space and from the ground.',
    css: ['/src/event.css', '/src/galaxy/galaxy.css', '/src/active/active.css', '/src/sun/sun.css', '/src/moon/moon.css', '/src/photo.css'],
  },
  'constellations.html': {
    path: 'constellations', nav: 'Constellations',
    title: 'Constellations: the night sky from anywhere, on any night · Cosmodex',
    description: 'Every star the eye can see, from any latitude at any hour of any night, with all 88 constellations drawn on it. Watch the sky turn through the night and the year, follow the Sun through the zodiac, slide the pole star back to the pyramids, then leave the Sun and watch Orion fall apart.',
    css: ['/src/event.css', '/src/galaxy/galaxy.css', '/src/active/active.css', '/src/sun/sun.css', '/src/sky/sky.css'],
  },
  'birth.html': {
    path: 'birth', nav: 'How stars are born',
    title: 'How stars are born: from cold cloud to first light · Cosmodex',
    description: 'Watch a cold gas cloud collapse into a star. Drag the mass of the clump to see whether it becomes a brown dwarf, red dwarf, Sun-like or massive star, how long it takes, and its path on the HR diagram.',
    css: ['/src/event.css', '/src/photo.css'],
  },
  'death.html': {
    path: 'death', nav: 'How stars die',
    title: 'How stars die: mass decides everything · Cosmodex',
    description: 'One slider for a star’s birth mass decides its ending: white dwarf, planetary nebula, supernova, neutron star or black hole, with remnant masses against the Chandrasekhar and neutron-star limits.',
    css: ['/src/event.css', '/src/photo.css'],
  },
};

// The nav: Home, then one button per group of pages (GROUPS_OF_PAGES in src/landing/content.js, shared with
// the landing page's cards). Any of the buttons opens one wide panel with every group side by side, each page
// with its card's line of text, and lights the column of the group pointed at (src/chrome.js). Folded into the
// menu button, the same panel is the list.
const FILE_OF = (path) => Object.keys(PAGES).find((f) => PAGES[f].path === path);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// The link-preview image: a page with a card on the landing page has its own (that card, large, with its
// title; drawn by scripts/og-page.html, rendered by `node scripts/og.mjs`); the rest use the site's.
const SITE_ALT = 'The Cosmodex wordmark, its o drawn as a black hole with a jet, beside a star cut open to show its layers, above a row of eight stars in their real colors';
function preview(page) {
  const card = CARDS.find((c) => c.href === page.path);
  if (!card || !existsSync(new URL(`./public/og/${page.path}.jpg`, import.meta.url))) return [`${ORIGIN}/og-image.jpg`, SITE_ALT];
  return [`${ORIGIN}/og/${page.path}.jpg`, `A drawing for the page \u201c${card.title}\u201d on Cosmodex, with the wordmark. ${card.text}`];
}

function head(page) {
  const url = `${ORIGIN}/${page.path}`;
  const [image, alt] = preview(page);
  return `<meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#03040a" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <!-- Fonts are otherwise found only after the JS and CSS load, so text swaps late. -->
    <link rel="preload" href="/node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />${(page.preload || []).map((href) => `
    <link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`).join('')}
    <!-- Linked here, not imported from the script, so the page never shows unstyled. -->
    ${['/src/style.css', ...page.css].map((href) => `<link rel="stylesheet" href="${href}" />`).join('\n    ')}
    <title>${esc(page.title)}</title>
    <meta name="description" content="${esc(page.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Cosmodex" />
    <meta property="og:title" content="${esc(page.title)}" />
    <meta property="og:description" content="${esc(page.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(alt)}" />
    <meta name="twitter:card" content="summary_large_image" />`;
}

function nav(file) {
  const amp = (t) => t.replace(/&/g, '&amp;');
  const current = (f) => (f === file ? ' aria-current="page"' : '');
  const home = `<a href="./"${current('index.html')}>Home</a>`;
  const groups = GROUPS_OF_PAGES.map((g) => ({ ...g, files: g.sections.flatMap((s) => s.pages.map(FILE_OF)) }));
  for (const g of groups) for (const [i, f] of g.files.entries()) if (!PAGES[f]) throw new Error(`site.js: no page for "${g.sections.flatMap((s) => s.pages)[i]}" in GROUPS_OF_PAGES`);
  const buttons = groups.map((g, i) => `<button type="button" class="group${g.files.includes(file) ? ' here' : ''}" data-i="${i}" aria-expanded="false" aria-controls="navPanel">${amp(g.label)}</button>`);
  const cols = groups.map((g, i) => `<div class="navCol" data-i="${i}"><p class="navHead">${amp(g.label)}</p>${g.sections.map((s) =>
    `${s.label ? `<p class="navSub">${s.label}</p>` : ''}${s.pages.map((path) => {
      const f = FILE_OF(path);
      const text = CARDS.find((c) => c.href === path)?.text;
      return `<a href="${path}"${current(f)}>${PAGES[f].nav}${text ? `<small>${text}</small>` : ''}</a>`;
    }).join('')}`).join('')}</div>`);
  return `<nav class="pages">${home}${buttons.join('')}<div class="navPanel" id="navPanel"><div style="--n:${groups.length}">${cols.join('')}</div></div></nav>`;
}

export function sitePlugin() {
  return {
    name: 'cosmodex-site',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const file = basename(ctx.filename);
        const page = PAGES[file];
        if (!page) return html;
        html = html.replace('<!-- head -->', head(page)).replace('<!-- nav -->', nav(file));
        for (const [marker, fill] of Object.entries(page.fill || {})) html = html.replace(marker, fill());
        return html;
      },
    },
  };
}

// A page's stylesheets are listed in order, each building on the ones before it (the Moon page's on the Sun
// page's, every event page's on event.css). In a build, Vite links the page's own stylesheet before the
// shared ones it emits separately, so a shared rule won over the page's wherever both said the same thing
// (the Moon page's dock on a phone, until 2026-12-08). This puts the built links back in the listed order.
export function cssOrderPlugin() {
  return {
    name: 'cosmodex-css-order',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const page = PAGES[basename(ctx.filename)];
        if (!page || !ctx.bundle) return html;
        const listed = ['/src/style.css', ...page.css];
        const links = [...html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)].map((m) => {
          const file = m[1].replace(/^\.?\//, ''), asset = ctx.bundle[file];
          return { tag: m[0], file, name: asset?.names?.[0], own: !!asset?.originalFileNames?.includes(basename(ctx.filename)) };
        });
        // A shared stylesheet keeps its source's name (event.css); style.css is built into the sky's chunk.
        const styleChunk = Object.values(ctx.bundle).find((o) => o.type === 'chunk' && o.modules[resolve('src/style.css')]);
        const where = (l) => (styleChunk?.viteMetadata?.importedCss.has(l.file) ? 0 : listed.findIndex((h) => basename(h) === l.name));
        const claimed = new Set(links.map(where).filter((i) => i >= 0));
        // The page's own built stylesheet holds the listed ones no other claims, and goes where the last of those is listed.
        const ownAt = Math.max(-1, ...listed.map((h, i) => (claimed.has(i) ? -1 : i)));
        const sorted = links.map((l, i) => ({ tag: l.tag, i, r: where(l) >= 0 ? where(l) : l.own ? ownAt : -1 }))
          .sort((x, y) => x.r - y.r || x.i - y.i);
        let n = 0;
        return html.replace(/<link rel="stylesheet"[^>]*href="[^"]+"[^>]*>/g, () => sorted[n++].tag);
      },
    },
  };
}
