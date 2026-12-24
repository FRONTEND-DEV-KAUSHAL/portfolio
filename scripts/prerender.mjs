// Writes the homepage content into dist/index.html, so search engines and
// slow phones get the full page before any JavaScript runs.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { readPosts, site } from '../blog/build.mjs';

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

// Lists the blog in the sitemap, so a new post needs no extra step.
const map = new URL('../dist/sitemap.xml', import.meta.url);
const posts = readPosts();
const entry = (path, day) =>
  `  <url>\n    <loc>${site}${path}</loc>\n    <lastmod>${day}</lastmod>\n  </url>\n`;
const days = posts.map((post) => post.updated || post.date).sort();
const entries = [
  entry('/blog/', days.at(-1)),
  ...posts.map((post) =>
    entry(`/blog/${post.slug}/`, post.updated || post.date),
  ),
];
const xml = await readFile(map, 'utf8');
if (!xml.includes('</urlset>')) throw new Error('sitemap.xml looks wrong');
await writeFile(map, xml.replace('</urlset>', `${entries.join('')}</urlset>`));
console.log(`listed ${posts.length} posts in dist/sitemap.xml`);
