// Renders each page's link-preview image into public/og/<page>.jpg from scripts/og-page.html
// (that page's landing card, large, with its title). Run from the repo root: node scripts/og.mjs
// Needs Google Chrome and sips (macOS). Re-run after changing a card's art, title or text in
// src/landing/content.js. The site's own image (the landing and about pages) is scripts/og.html.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, rmSync } from 'node:fs';
import { createServer } from 'vite';
import { CARDS } from '../src/landing/content.js';

// Not execFileSync: the server below runs in this process and must answer while Chrome loads the page.
const run = promisify(execFile);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen();
mkdirSync('public/og', { recursive: true });
try {
  for (const c of CARDS) {
    await run(CHROME, ['--headless=new', '--hide-scrollbars', '--window-size=1200,630', '--timeout=4000',
      '--screenshot=og-tmp.png', `http://localhost:5199/scripts/og-page.html?p=${c.href}`], { timeout: 60000 });
    await run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86', 'og-tmp.png', '--out', `public/og/${c.href}.jpg`], { timeout: 60000 });
    console.log(`public/og/${c.href}.jpg`);
  }
} finally {
  rmSync('og-tmp.png', { force: true });
  await server.close();
}
