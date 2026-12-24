// Turns every blog/posts/*.md file into a plain HTML page under /blog/.
// Add a post by adding a file: see "Write a blog post" in README.md.
import { readdirSync, readFileSync } from 'node:fs';
import { marked } from 'marked';

export const site = 'https://www.0xkaushal.dev';
const here = (path) => new URL(path, import.meta.url);
const whatsapp = 'https://wa.me/918799303752';

const groups = {
  owners: 'For business owners',
  build: 'How I build things',
};

const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');

const longDate = (day) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

function readPost(file) {
  const text = readFileSync(here(`posts/${file}`), 'utf8').replaceAll(
    '\r\n',
    '\n',
  );
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  if (!head) throw new Error(`${file}: the --- header is missing`);
  const post = Object.fromEntries(
    head.split('\n').map((line) => {
      const at = line.indexOf(':');
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    }),
  );
  for (const key of ['title', 'description', 'date', 'for'])
    if (!post[key]) throw new Error(`${file}: "${key}" is missing`);
  if (!groups[post.for]) throw new Error(`${file}: "for" is owners or build`);
  return {
    ...post,
    slug: file.replace(/\.md$/, ''),
    minutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
    html: marked
      .parse(body)
      .replaceAll(
        '<table>',
        '<div class="scroll" tabindex="0" role="region" aria-label="Table"><table>',
      )
      .replaceAll('</table>', '</table></div>')
      .replaceAll('<pre>', '<pre tabindex="0">'),
  };
}

export const readPosts = () =>
  readdirSync(here('posts/'))
    .filter((file) => file.endsWith('.md'))
    .map(readPost)
    .sort(
      (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
    );

const when = (post) =>
  `<p class="when"><time datetime="${post.date}">${longDate(post.date)}</time>, ${post.minutes} minute read</p>`;

function layout({ title, description, path, type, image, data, main }) {
  const url = site + path;
  return `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escape(title)} | Kaushal Gohil</title>
    <meta name="description" content="${escape(description)}" />
    <link rel="canonical" href="${url}" />
    <meta name="theme-color" content="#CEFD10" />
    <meta name="author" content="Kaushal Gohil" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta property="og:site_name" content="Kaushal Gohil" />
    <meta property="og:type" content="${type}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:image" content="${site}/images/${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&amp;family=Space+Mono&amp;family=Syne:wght@800&amp;display=swap" />
    <style>${readFileSync(here('blog.css'), 'utf8')}</style>
  </head>
  <body>
    <div class="wrap">
      <div class="bar">
        <b><a href="/">Kaushal Gohil</a></b>
        <nav aria-label="Main">
          <a href="/#projects">Projects</a>
          <a href="/services/">Services</a>
          <a href="/blog/"${path === '/blog/' ? ' aria-current="page"' : ''}>Blog</a>
        </nav>
      </div>
    </div>
    ${main}
    <footer class="foot">
      <div class="wrap">
        <p>Kaushal Gohil, Surat, Gujarat</p>
        <p><a href="/#contact">Contact me</a></p>
      </div>
    </footer>
  </body>
</html>
`;
}

function listPage(posts) {
  const title = 'Blog';
  const description =
    'Plain advice on websites and software for business owners, and notes on how I build my own projects.';
  const shelf = Object.entries(groups)
    .map(([key, name]) => {
      const items = posts
        .filter((post) => post.for === key)
        .map(
          (post) =>
            `<li><a href="/blog/${post.slug}/"><h3>${escape(post.title)}</h3><p>${escape(post.description)}</p>${when(post)}</a></li>`,
        )
        .join('');
      return (
        items &&
        `<section class="group ${key}"><header><h2>${name}</h2></header><ul>${items}</ul></section>`
      );
    })
    .join('');
  return layout({
    title,
    description,
    path: '/blog/',
    type: 'website',
    image: 'card-portfolio.jpg',
    data: {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Kaushal Gohil, blog',
      url: `${site}/blog/`,
      author: { '@type': 'Person', '@id': `${site}/#kaushal` },
    },
    main: `<main class="wrap"><header class="intro"><h1>Blog</h1><p>${description}</p></header><div class="shelf">${shelf}</div></main>`,
  });
}

function postPage(post, posts) {
  const path = `/blog/${post.slug}/`;
  const image =
    post.for === 'owners' ? 'card-services.jpg' : 'card-portfolio.jpg';
  const hello = encodeURIComponent(
    `Hello Kaushal, I read "${post.title}" on your website. My business is `,
  );
  const ask =
    post.for === 'owners'
      ? `<h2>Want a price for your business?</h2><p>Tell me what you sell, in Gujarati, Hindi or English.</p><div class="acts"><a class="btn" href="${whatsapp}?text=${hello}">Message me on WhatsApp</a><a class="btn plain" href="/services/">See plans and samples</a></div>`
      : `<h2>Want to look closer?</h2><p>The code is public, and I am happy to answer questions about it.</p><div class="acts">${post.code ? `<a class="btn" href="${post.code}">Read the code on GitHub</a>` : ''}<a class="btn plain" href="/#contact">Contact me</a></div>`;
  // Posts for the same reader come first.
  const next = posts
    .filter((other) => other !== post)
    .sort((a, b) => (b.for === post.for) - (a.for === post.for))
    .slice(0, 3)
    .map(
      (other) =>
        `<li><a href="/blog/${other.slug}/">${escape(other.title)}</a></li>`,
    )
    .join('');
  return layout({
    title: post.title,
    description: post.description,
    path,
    type: 'article',
    image,
    data: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.updated || post.date,
      image: `${site}/images/${image}`,
      mainEntityOfPage: site + path,
      author: {
        '@type': 'Person',
        '@id': `${site}/#kaushal`,
        name: 'Kaushal Gohil',
        url: `${site}/`,
      },
    },
    main: `<main><article><header class="wrap"><div class="title ${post.for}"><h1>${escape(post.title)}</h1>${when(post)}</div></header><div class="prose">${post.html}</div></article><div class="after"><section class="ask">${ask}</section>${next ? `<section class="next"><h2>Read next</h2><ul>${next}</ul></section>` : ''}</div></main>`,
  });
}

/** Every blog page, as { 'blog/index.html': '<html>…' }. */
export function blogPages() {
  const posts = readPosts();
  return Object.fromEntries([
    ['blog/index.html', listPage(posts)],
    ...posts.map((post) => [
      `blog/${post.slug}/index.html`,
      postPage(post, posts),
    ]),
  ]);
}

/** Vite plugin: serves the blog in `npm run dev` and writes it in a build. */
export default function blog() {
  let ssr = false;
  return {
    name: 'blog',
    configResolved(config) {
      ssr = Boolean(config.build.ssr);
    },
    configureServer(server) {
      server.watcher.on('all', (_, file) => {
        if (/[\\/]blog[\\/].*\.(md|css)$/.test(file))
          server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use(async (req, res, next) => {
        try {
          const path = req.url.split('?')[0];
          if (!/^\/blog(\/[\w-]+)?\/?$/.test(path)) return next();
          const page =
            blogPages()[`${path.replace(/^\/|\/$/g, '')}/index.html`];
          if (!page) return next();
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(await server.transformIndexHtml(path, page));
        } catch (error) {
          next(error);
        }
      });
    },
    generateBundle() {
      if (ssr) return;
      for (const [fileName, source] of Object.entries(blogPages()))
        this.emitFile({ type: 'asset', fileName, source });
    },
  };
}
