# Utah Power Seal blog

Posts are written and published by the **Blog Autopilot** at marketing.realgt.com (client: Utah Power Seal). It uses the same setup as the Ground Radar Techs site.

## How it fits together

| Piece | What it does |
|---|---|
| `scripts/blog-template.html` | The page the autopilot fills in for every post (`{{TITLE}}`, `{{META}}`, `{{BODY}}`, etc.). Edit the post layout here. |
| `posts/*.md` | The autopilot's source copy of each post. |
| `blog/<slug>.html` | The finished post page. Lives at `utahpowerseal.com/blog/<slug>`. |
| `blog/blog.css`, `blog/blog.js` | Blog styling and the mobile menu. |
| `scripts/build-blog.mjs` | Rebuilds the blog list (`blog/index.html`), `blog/posts.json` and the blog part of `sitemap.xml`, and copies the header/footer from `index.html` into every blog page. |
| `.github/workflows/build-blog.yml` | Runs the build script on GitHub every time something in `blog/`, `posts/`, `scripts/` or `index.html` changes on `main`, then commits the result. GitHub Pages publishes it. |

So the flow is: autopilot commits a post → GitHub Action rebuilds the list and sitemap → GitHub Pages puts it live.

## Editing the header or footer
Edit them in `index.html` only (between the `site-header` / `site-footer` comments). The build copies them into the blog pages.

## Writing a post by hand
Copy any `blog/*.html` post, change the content and the `<meta>` tags in its `<head>` (`description`, `article:published_time`, `ups:category`, `ups:market`, `ups:card-image`), save it as `blog/<new-slug>.html`, and commit to `main`. The Action does the rest.

To hide a post without deleting it, add `<meta name="ups:draft" content="true">`.

## Writing rules (also in the autopilot client profile)
- Write like Kael talking to a homeowner: plain, friendly, practical.
- Only state facts that were found, and link each one. No made-up stats or projects.
- No prices: every job is quoted on site for free.
- Seal timing: before the first hard freeze, or in spring once nights stay above freezing.
- Phone 385-448-9466. Service area: Utah County and Salt Lake County.
