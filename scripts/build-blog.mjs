// Utah Power Seal: blog build step. Plain Node, no dependencies.
// Runs automatically from .github/workflows/build-blog.yml whenever something
// in blog/, posts/, index.html or this script changes on main. Same job as the
// Ground Radar Techs build script, adapted for GitHub Pages (no Netlify build).
//
// What it does:
// 1. Finds every post in /blog (blog/*.html, except index.html).
// 2. Writes /blog/posts.json (a machine-readable list of the posts).
// 3. Builds the blog list as plain HTML: the newest post is featured on
//    /blog/, then cards, PER_PAGE to a page. Pages 2+ go to /blog/page/<n>/.
// 4. Copies the header and footer from index.html into every blog page and
//    the service/area pages (PAGES below), so the whole site shares one
//    header and footer.
// 5. Fills in the social media links on blog pages (SOCIAL below).
// 6. Updates the blog section of sitemap.xml.
//
// Post metadata is read from <meta> tags in each post's <head>:
//   description, article:published_time, article:modified_time,
//   and <prefix>:category, <prefix>:market, <prefix>:card-image,
//   <prefix>:card-image-alt, <prefix>:draft, where <prefix> is grt, ups or blog.
//
// This script never fails the build: if something is missing it prints a
// warning and leaves that file as it was.

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://utahpowerseal.com";
const PER_PAGE = 12;
const DEFAULT_IMAGE = "/og-image.jpg";

const SOCIAL = {
  instagram: "https://www.instagram.com/utahpowerseal",
  facebook: "https://www.facebook.com/profile.php?id=61567359817591",
};

const read = (p) => readFileSync(join(ROOT, p), "utf8");
const write = (p, s) => writeFileSync(join(ROOT, p), s);
const warn = (m) => console.warn(`[build-blog] WARNING: ${m}`);
const log = (m) => console.log(`[build-blog] ${m}`);

function fill(html, name, content) {
  const re = new RegExp(`(<!-- ${name}:start[^>]*-->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(html)) return null;
  return html.replace(re, (_, a, b) => `${a}\n${content}\n${b}`);
}
function between(html, name) {
  const re = new RegExp(`<!-- ${name}:start[^>]*-->([\\s\\S]*?)<!-- ${name}:end -->`);
  const m = html.match(re);
  return m ? m[1].trim() : null;
}
function meta(html, key) {
  const re = new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="([^"]*)"`, "i");
  const m = html.match(re);
  return m ? m[1] : "";
}
const pmeta = (html, key) => meta(html, `(?:grt|ups|blog):${key}`);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unesc = (s) => String(s)
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

// 1. Collect posts
const blogDir = join(ROOT, "blog");
const files = existsSync(blogDir)
  ? readdirSync(blogDir).filter((f) => f.endsWith(".html") && f !== "index.html")
  : [];

const posts = [];
for (const file of files) {
  const html = read(`blog/${file}`);
  if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html) || pmeta(html, "draft") === "true") {
    log(`skipping draft ${file}`);
    continue;
  }
  const slug = file.replace(/\.html$/, "");
  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "";
  const title = unesc(h1.replace(/<[^>]+>/g, "").trim() || meta(html, "og:title") || slug);
  const date = meta(html, "article:published_time").slice(0, 10);
  if (!date) warn(`${file} has no article:published_time meta tag; it will sort last`);
  posts.push({
    slug,
    url: `/blog/${slug}`,
    title,
    excerpt: unesc(meta(html, "description")),
    date,
    modified: meta(html, "article:modified_time").slice(0, 10) || date,
    category: unesc(pmeta(html, "category")) || "Article",
    market: unesc(pmeta(html, "market")) || "",
    image: pmeta(html, "card-image") || DEFAULT_IMAGE,
    imageAlt: unesc(pmeta(html, "card-image-alt")) || title,
  });
}
posts.sort((a, b) => (b.date || "").localeCompare(a.date || "") || a.slug.localeCompare(b.slug));
log(`found ${posts.length} post(s)`);

// 2. posts.json
if (existsSync(blogDir)) {
  write("blog/posts.json", JSON.stringify({ posts }, null, 2) + "\n");
}

// 3. Blog list pages
const fmtDate = (d) => {
  if (!d) return "";
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
};
const pageUrl = (n) => (n === 1 ? "/blog/" : `/blog/page/${n}/`);
const featuredPost = posts[0];
const rest = posts.slice(1);
const pageCount = Math.max(1, Math.ceil(rest.length / PER_PAGE));

const tagHtml = (p) => `<div class="tag">${esc(p.category)}${p.market ? `<span class="dot">·</span>${esc(p.market)}` : ""}</div>`;
const dateHtml = (p) => (p.date ? `<div class="date"><time datetime="${p.date}">${fmtDate(p.date)}</time></div>` : "");
const featuredHtml = (p) => `<a class="featured" href="${esc(p.url)}">
<img class="featured-img" src="${esc(p.image)}" alt="${esc(p.imageAlt)}" width="1200" height="800" fetchpriority="high" decoding="async">
<div class="featured-body"><div class="featured-label">Latest post</div>${tagHtml(p)}<h2>${esc(p.title)}</h2><p class="excerpt">${esc(p.excerpt)}</p>${dateHtml(p)}<div class="read-more">Read the post →</div></div>
</a>`;
const cardHtml = (p, eager) => `<a class="card" href="${esc(p.url)}">
<img class="card-img" src="${esc(p.image)}" alt="${esc(p.imageAlt)}" width="600" height="400" loading="${eager ? "eager" : "lazy"}" decoding="async">
<div class="card-body">${tagHtml(p)}<h3>${esc(p.title)}</h3><p class="excerpt">${esc(p.excerpt)}</p>${dateHtml(p)}</div>
</a>`;

function pagerHtml(n) {
  if (pageCount < 2) return "";
  const link = (to, label, rel) => `<a href="${pageUrl(to)}"${rel ? ` rel="${rel}"` : ""}>${label}</a>`;
  const off = (label) => `<span class="disabled" aria-hidden="true">${label}</span>`;
  const items = [n > 1 ? link(n - 1, "← Newer", "prev") : off("← Newer")];
  for (let i = 1; i <= pageCount; i++) items.push(i === n ? `<span aria-current="page">${i}</span>` : link(i, i));
  items.push(n < pageCount ? link(n + 1, "Older →", "next") : off("Older →"));
  return `<nav class="pager-wrap" aria-label="Blog pages">
<p class="pager-status">Page ${n} of ${pageCount} · ${posts.length} posts</p>
<div class="pager">${items.join("")}</div>
</nav>`;
}
function listHtml(n) {
  if (!posts.length) return `<p class="empty">No posts yet. Check back soon.</p>`;
  const cards = rest.slice((n - 1) * PER_PAGE, n * PER_PAGE);
  const parts = [];
  if (n === 1) parts.push(featuredHtml(featuredPost));
  if (cards.length) parts.push(`<div class="card-grid">\n${cards.map((p, i) => cardHtml(p, n > 1 && i < 3)).join("\n")}\n</div>`);
  parts.push(pagerHtml(n));
  return parts.filter(Boolean).join("\n");
}

// 4. Shared header and footer from index.html
let header = null, footer = null;
try {
  const home = read("index.html");
  const forSubpage = (s) => s.replace(/href="#([^"]*)"/g, (_, id) => (id ? `href="/#${id}"` : 'href="/"'));
  header = between(home, "site-header");
  footer = between(home, "site-footer");
  if (header) header = forSubpage(header);
  if (footer) footer = forSubpage(footer);
  if (!header || !footer) warn("index.html is missing the site-header/site-footer markers; header/footer not synced");
} catch (e) {
  warn(`could not read index.html (${e.message})`);
}

// 5. Social links
const ICONS = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4 1.7-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.6-.6z"/></svg>',
};
const socialHtml = `<div class="social"><span class="social-label">Follow us</span>${Object.keys(SOCIAL)
  .filter((k) => SOCIAL[k])
  .map((k) => `<a href="${esc(SOCIAL[k])}" target="_blank" rel="noopener">${ICONS[k]}${k === "instagram" ? "Instagram" : "Facebook"}</a>`)
  .join("")}</div>`;

// Service and area pages share the same header/footer.
const PAGES = ["concrete-sealing.html", "driveway-sealing.html", "stamped-concrete-sealing.html", "power-washing.html", "utah-county.html", "salt-lake-county.html"];
const targets = ["scripts/blog-template.html", ...PAGES, ...(existsSync(blogDir) ? readdirSync(blogDir).filter((f) => f.endsWith(".html")).map((f) => `blog/${f}`) : [])];
for (const t of targets) {
  if (!existsSync(join(ROOT, t))) continue;
  const html = read(t);
  let out = html;
  if (header) out = fill(out, "site-header", header) ?? (warn(`${t}: no site-header markers`), out);
  if (footer) out = fill(out, "site-footer", footer) ?? (warn(`${t}: no site-footer markers`), out);
  out = fill(out, "social-links", socialHtml) ?? out;
  if (t === "blog/index.html") out = fill(out, "post-list", listHtml(1)) ?? (warn("blog/index.html: no post-list markers"), out);
  if (out !== html) write(t, out);
}
log(`synced header/footer into ${targets.length} page(s)`);

if (existsSync(blogDir)) {
  rmSync(join(blogDir, "page"), { recursive: true, force: true });
  const index = read("blog/index.html");
  for (let n = 2; n <= pageCount; n++) {
    const url = SITE + pageUrl(n);
    const html = fill(index, "post-list", listHtml(n))
      .replace(/<title>([\s\S]*?)<\/title>/, (_, t) => `<title>${t.includes(" | ") ? t.replace(" | ", ` (Page ${n}) | `) : `${t} (Page ${n})`}</title>`)
      .replace(/(<meta\s+name="description"\s+content=")/i, `$1Page ${n} of ${pageCount}: `)
      .replace(/(<link\s+rel="canonical"\s+href=")[^"]*/i, `$1${url}`)
      .replace(/(<meta\s+property="og:url"\s+content=")[^"]*/i, `$1${url}`);
    mkdirSync(join(blogDir, "page", String(n)), { recursive: true });
    write(`blog/page/${n}/index.html`, html);
  }
  log(`blog list: ${pageCount} page(s)`);
}

// 6. Sitemap
try {
  const sm = read("sitemap.xml");
  const latest = posts[0]?.modified || posts[0]?.date || new Date().toISOString().slice(0, 10);
  const urls = [
    `  <url>\n    <loc>${SITE}/blog/</loc>\n    <lastmod>${latest}</lastmod>\n  </url>`,
    ...posts.map((p) => `  <url>\n    <loc>${SITE}${p.url}</loc>\n    <lastmod>${p.modified || p.date}</lastmod>\n  </url>`),
  ].join("\n");
  const next = fill(sm, "blog-urls", urls);
  if (next) write("sitemap.xml", next);
  else warn("sitemap.xml has no blog-urls markers");
} catch (e) {
  warn(`sitemap not updated (${e.message})`);
}

log("done");
