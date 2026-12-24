// Writes the homepage content into dist/index.html, so search engines and
// slow phones get the full page before any JavaScript runs.
import { readFile, rm, writeFile } from 'node:fs/promises';

const page = new URL('../dist/index.html', import.meta.url);
const bundle = new URL('../dist-ssr/', import.meta.url);
const { render } = await import(new URL('prerender.js', bundle));

const empty = '<div id="root"></div>';
const html = await readFile(page, 'utf8');
if (!html.includes(empty)) throw new Error('Could not find the empty #root');
await writeFile(
  page,
  html.replace(empty, () => `<div id="root">${render()}</div>`),
);
await rm(bundle, { recursive: true });
console.log('prerendered dist/index.html');
