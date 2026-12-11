/**
 * Static product-page generator (no dependencies).
 *
 * Reads the catalog from tools/products.json and compiles it into fully
 * pre-rendered HTML. There is no all-products hub; categories sit at the
 * site root:
 *   site/<slug>/index.html             -> category listing, page 1
 *   site/<slug>/page/<n>/index.html    -> category listing, page n
 *
 * Many-to-many mapping: a product lists every category it belongs to in its
 * `categories` array (first = primary). Category pages, counts,
 * pagination and JSON-LD all derive from that, so a waterproof beam appears
 * on both /beam-light/ and /waterproof-light/ from one entry.
 *
 * Every URL carries its own title, meta description, canonical link,
 * rel="prev"/rel="next", breadcrumbs and JSON-LD, and all product cards
 * live in the HTML source, so the catalog is fully indexable without JS.
 *
 * Detail links point at the single hand-written detail page DETAIL_PATH
 * (P-12 PULSE 1818 X6, /<primary category>/<product slug>/). Only that one
 * real product has a detail page by design; per-product static detail pages
 * arrive with the WordPress theme.
 *
 * It also exports tools/products-catalog.csv — the same catalog in a flat
 * format for the later WordPress import (category_slugs is pipe-separated;
 * import only rows with status "real").
 *
 * WARNING: <slug>/index.html and <slug>/page/ are build output, deleted and
 * recreated on every run. Other files in a category directory (the detail
 * page) are left alone. Removing a category from products.json does not
 * delete its old directory — do that by hand.
 *
 * Run from the site directory:  node tools/build-products.mjs
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const TOOLS_DIR = dirname(fileURLToPath(import.meta.url));

/**
 * URL base for canonical links and structured data. Empty = root-relative
 * paths ("/beam-light/"). Set to the absolute origin (e.g.
 * "https://example.com") before production launch.
 */
const SITE_URL = "";

/** Products per listing page. Small on purpose while the catalog is test
 *  data, so pagination is exercised; raise once the real lineup lands. */
const PAGE_SIZE = 12;

const catalog = JSON.parse(readFileSync(join(TOOLS_DIR, "products.json"), "utf8"));
const CATEGORIES = catalog.categories;

const categoryOf = (slug) => CATEGORIES.find((c) => c.slug === slug);

for (const p of catalog.products) {
  if (!p.categories?.length) throw new Error(`${p.id}: needs at least one category`);
  for (const slug of p.categories) {
    if (!categoryOf(slug)) throw new Error(`${p.id}: unknown category "${slug}"`);
  }
}

/** The one hand-written product detail page every card links to. */
const DETAIL_PATH = "par-light/flat-par-light-p-12-pulse-1818-x6/";

const productsIn = (slug) => catalog.products.filter((p) => p.categories.includes(slug));
const categoryLabels = (p) => p.categories.map((slug) => categoryOf(slug).label);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* --------------------------- listing helpers --------------------------- */

/** Public URL path for a listing page, relative to site root. */
function urlPathFor(slug, page) {
  return page === 1 ? `${slug}/` : `${slug}/page/${page}/`;
}

/** "../" repeated for the directory depth of a root-relative url path. */
const prefixFor = (urlPath) => "../".repeat(urlPath.split("/").filter(Boolean).length);

function pageCount(slug) {
  return Math.max(1, Math.ceil(productsIn(slug).length / PAGE_SIZE));
}

/* ------------------------------ partials ------------------------------ */

function header(prefix, activeSlug) {
  const catLinks = CATEGORIES.map(
    (c) => `          <a href="${prefix}${c.slug}/"${c.slug === activeSlug ? ' aria-current="page"' : ""}>${c.label}</a>`
  ).join("\n");
  const megaGroup = (group) =>
    CATEGORIES.filter((c) => c.group === group)
      .map((c) => `            <li><a href="${prefix}${c.slug}/">${c.label}</a></li>`)
      .join("\n");

  return `<header class="site-header" id="siteHeader">
  <div class="container nav">
    <a href="${prefix}index.html" class="brand" aria-label="MOKA LITE home">
      <img src="${prefix}assets/img/mokasfx-logo.png" alt="MOKA LITE">
    </a>

    <nav class="nav-list" id="primaryNav" aria-label="Primary">
      <div class="nav-item"><a class="nav-link" href="${prefix}index.html">Home</a></div>

      <div class="nav-item has-mega" data-mega="mega-products">
        <span class="nav-link is-active" tabindex="0">Products <span class="caret" aria-hidden="true"></span></span>
        <div class="nav-sub">
${catLinks}
        </div>
      </div>

      <div class="nav-item has-mega" data-mega="mega-solutions">
        <a class="nav-link" href="${prefix}solutions.html">Solutions <span class="caret" aria-hidden="true"></span></a>
        <div class="nav-sub">
          <a href="${prefix}404.html">Bar &amp; Nightclub</a>
          <a href="${prefix}404.html">Multipurpose Hall</a>
          <a href="${prefix}404.html">Church Stage</a>
          <a href="${prefix}indoor-stage.html">Indoor Stage</a>
          <a href="${prefix}404.html">Outdoor Stage</a>
        </div>
      </div>

      <div class="nav-item has-dropdown">
        <a class="nav-link" href="${prefix}projects.html">News <span class="caret" aria-hidden="true"></span></a>
        <div class="nav-dropdown">
          <a href="${prefix}projects.html">Projects</a>
          <a href="${prefix}blog.html">Blog</a>
        </div>
      </div>

      <div class="nav-item has-dropdown">
        <span class="nav-link" tabindex="0">Resources <span class="caret" aria-hidden="true"></span></span>
        <div class="nav-dropdown">
          <a href="${prefix}about.html">About us</a>
          <a href="${prefix}certificates.html">Certificates</a>
          <a href="${prefix}privacy.html">Privacy Policy</a>
        </div>
      </div>

      <div class="nav-item"><a class="nav-link" href="${prefix}contact.html#inquiry">Contact us</a></div>
    </nav>

    <a class="nav-search" href="${prefix}search.html" aria-label="Search the site">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <span class="nav-search-text">Search</span>
    </a>

    <button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="primaryNav">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
  </div>

  <!-- Products mega -->
  <div class="mega" id="mega-products" role="region" aria-label="Products mega menu">
    <div class="container mega-inner">
      <div class="products-menu-panels">
        <section class="products-menu-panel">
          <p class="products-menu-panel-title">Stage Lights</p>
          <ul class="products-menu-panel-list">
${megaGroup("Stage Lights")}
          </ul>
        </section>

        <section class="products-menu-panel">
          <p class="products-menu-panel-title">Led Panels</p>
          <ul class="products-menu-panel-list">
${megaGroup("LED Panels")}
          </ul>
        </section>
      </div>
    </div>
  </div>

  <!-- Solutions mega -->
  <div class="mega" id="mega-solutions" role="region" aria-label="Solutions mega menu">
    <div class="container mega-inner">
      <ul class="mega-scenarios">
        <li><a href="${prefix}404.html">Bar &amp; Nightclub</a></li>
        <li><a href="${prefix}404.html">Multipurpose Hall</a></li>
        <li><a href="${prefix}404.html">Church Stage</a></li>
        <li><a href="${prefix}indoor-stage.html">Indoor Stage</a></li>
        <li><a href="${prefix}404.html">Outdoor Stage</a></li>
      </ul>
      <div class="mega-feature">
        <div class="mega-feature-copy">
          <p class="mega-feature-title">Have Any Questions?</p>
          <p>Experts in modern stage lighting &mdash; tell us about your venue.</p>
          <a class="feature-cta" href="${prefix}solutions.html">Explore Lighting Solutions <span aria-hidden="true">&rarr;</span></a>
        </div>
        <img class="mega-feature-img" src="${prefix}assets/img/solutions/solutions-performance.jpg" alt="Concert stage with blue lighting beams" width="1200" height="840" decoding="async">
      </div>
    </div>
  </div>
</header>`;
}

function footer(prefix) {
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <h2>MOKA LITE Professional Stage Lights Group</h2>
      <a class="footer-contact-btn" href="${prefix}contact.html#inquiry">Contact Us <span aria-hidden="true">&rarr;</span></a>
    </div>

    <div class="footer-main">
      <div class="footer-contact">
        <a href="${prefix}index.html" class="footer-logo"><img src="${prefix}assets/img/mokasfx-logo.png" alt="MOKA LITE"></a>
        <ul class="footer-contact-list">
          <li><span aria-hidden="true">☎</span> WhatsApp: +86 18998818260</li>
          <li><span aria-hidden="true">✉</span> <a href="mailto:info@mokalites.com">info@mokalites.com</a></li>
          <li><span aria-hidden="true">📍</span> 501, Building N, No. 46 Shangsheng East St, Baiyun District, Guangzhou, Guangdong, China 510440</li>
        </ul>
        <div class="footer-socials">
          <a href="#" aria-label="Facebook">f</a>
          <a href="#" aria-label="TikTok">TK</a>
          <a href="#" aria-label="YouTube">▶</a>
          <a href="#" aria-label="LinkedIn">in</a>
        </div>
      </div>

      <nav class="footer-col footer-nav-main" aria-label="Footer main links">
        <h5>Main</h5>
        <ul>
          <li><a href="${prefix}solutions.html">Solutions</a></li>
          <li><a href="${prefix}projects.html">Projects</a></li>
          <li><a href="${prefix}blog.html">Blogs</a></li>
        </ul>
      </nav>

      <nav class="footer-col footer-nav-support" aria-label="Footer support links">
        <h5>Support</h5>
        <ul>
          <li><a href="${prefix}about.html">About MOKA LITE</a></li>
          <li><a href="${prefix}certificates.html">Certificates</a></li>
          <li><a href="${prefix}contact.html#support">Terms of Service</a></li>
          <li><a href="${prefix}privacy.html">Privacy Policy</a></li>
        </ul>
      </nav>
    </div>

    <div class="footer-bottom">
      <div>MOKA LITE LTD. &copy; 2026. All Rights Reserved</div>
      <button class="footer-cookie-btn" type="button" data-cookie-open hidden>Cookie Settings</button>
    </div>
  </div>
</footer>
<section class="cookie-consent" data-cookie-consent aria-label="Cookie consent" hidden>
  <p class="cookie-consent-text">We use cookies to understand how visitors use our site and to measure our ads. Accept all, reject all, or choose below. See our <a href="${prefix}privacy.html">Privacy Policy</a>.</p>
  <fieldset class="cookie-consent-prefs" data-cookie-prefs hidden>
    <legend class="visually-hidden">Cookie preferences</legend>
    <label><input type="checkbox" checked disabled> Necessary</label>
    <label><input type="checkbox" data-cookie-category="analytics"> Analytics</label>
    <label><input type="checkbox" data-cookie-category="marketing"> Marketing</label>
  </fieldset>
  <div class="cookie-consent-actions">
    <button class="btn btn-primary" type="button" data-cookie-action="reject">Reject all</button>
    <button class="btn btn-ghost" type="button" data-cookie-action="prefs">Preferences</button>
    <button class="btn btn-ghost" type="button" data-cookie-action="save" hidden>Save choices</button>
    <button class="btn btn-primary" type="button" data-cookie-action="accept">Accept all</button>
  </div>
</section>`;
}

function productCard(prefix, product) {
  const detail = `${prefix}${DETAIL_PATH}`;
  const labels = categoryLabels(product).join(" · ");
  return `<article class="product-card" itemscope itemtype="https://schema.org/Product">
            <a class="product-card-media" href="${detail}" aria-label="View ${esc(product.name)}">
              <img src="${prefix}${esc(product.image)}" alt="${esc(product.name)} — ${esc(labels)} by MOKA LITE" loading="lazy" itemprop="image">
            </a>
            <div class="product-card-body">
              <span class="product-card-category">${labels}</span>
              <h3 itemprop="name">${product.name}</h3>
              <a class="product-card-link" href="${detail}">View Details <span aria-hidden="true">&rarr;</span></a>
            </div>
          </article>`;
}

/** Optional FAQ below the grid, on every page of that listing: the
 *  category's `faq` in products.json. Markup, styling
 *  and reveal animation match the home FAQ (index.html #faq); listings
 *  without `faq` render nothing. */
function faqSection(listing) {
  const faq = (listing.faq || []).filter((item) => item.question?.trim() && item.answer?.trim());
  if (!faq.length) return "";
  const items = faq.map((item, i) => `      <div class="home-faq-item home-reveal" style="--i:${i}">
        <h3>${esc(item.question)}</h3>
        <div class="rich-text"><p>${esc(item.answer)}</p></div>
      </div>`).join("\n\n");
  return `<section class="section home-faq-section products-faq-section" id="faq" aria-labelledby="products-faq-title">
    <div class="container">
      <div class="home-faq-head home-reveal">
        <span class="eyebrow">FAQ</span>
        <h2 id="products-faq-title">${esc(listing.faqTitle || `${listing.label} FAQ`)}</h2>
      </div>

      <div class="home-faq">
${items}
      </div>
    </div>
  </section>`;
}

/** Static prev/next + numbered pagination for a listing. */
function pagination(prefix, slug, currentPage, totalPages) {
  if (totalPages <= 1) return "";
  const href = (page) => `${prefix}${urlPathFor(slug, page)}`;
  const parts = [];
  parts.push(
    `<a class="products-page-link${currentPage === 1 ? " is-disabled" : ""}" href="${href(Math.max(1, currentPage - 1))}" aria-disabled="${currentPage === 1 ? "true" : "false"}" aria-label="Previous page" rel="prev">&larr;</a>`
  );
  for (let page = 1; page <= totalPages; page += 1) {
    parts.push(
      `<a class="products-page-link${page === currentPage ? " is-active" : ""}" href="${href(page)}"${page === currentPage ? ' aria-current="page"' : ""}>${page}</a>`
    );
  }
  parts.push(
    `<a class="products-page-link${currentPage === totalPages ? " is-disabled" : ""}" href="${href(Math.min(totalPages, currentPage + 1))}" aria-disabled="${currentPage === totalPages ? "true" : "false"}" aria-label="Next page" rel="next">&rarr;</a>`
  );
  return `<nav class="products-pagination" aria-label="Product pages">
        ${parts.join("\n        ")}
      </nav>`;
}

function breadcrumb(items, prefix) {
  const lis = items
    .map((item, i) => {
      const last = i === items.length - 1;
      return last
        ? `<li aria-current="page">${item.name}</li>`
        : `<li><a href="${prefix}${item.path}">${item.name}</a></li>`;
    })
    .join("\n          ");
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">
      <div class="container">
        <ol>
          ${lis}
        </ol>
      </div>
    </nav>`;
}

function jsonLd(blocks) {
  return blocks
    .map((b) => `<script type="application/ld+json">\n${JSON.stringify(b, null, 2)}\n</script>`)
    .join("\n");
}

const breadcrumbLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    ...(item.url ? { item: item.url } : {}),
  })),
});

/* --------------------------- listing page --------------------------- */

function listingPage(listing, page) {
  const slug = listing.slug;
  const totalPages = pageCount(slug);
  const items = productsIn(slug).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalItems = productsIn(slug).length;

  const urlPath = urlPathFor(slug, page);
  const prefix = prefixFor(urlPath);
  const canonical = `${SITE_URL}/${urlPath}`;

  const title = page === 1 ? listing.title : `${listing.label} — Page ${page} | MOKA LITE`;
  const description = page === 1 ? listing.description : `${listing.description} Page ${page} of ${totalPages}.`;

  const rangeStart = (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, totalItems);
  const countText = totalItems ? `Showing ${rangeStart}-${rangeEnd} of ${totalItems} products` : "0 products";

  const crumbs = [
    { name: "Home", path: "index.html" },
    ...(page === 1 ? [{ name: listing.label }] : [{ name: listing.label, path: urlPathFor(slug, 1) }, { name: `Page ${page}` }]),
  ];
  const crumbsLd = [
    { name: "Home", url: `${SITE_URL}/` },
    { name: listing.label, url: `${SITE_URL}/${urlPathFor(slug, 1)}` },
    ...(page === 1 ? [] : [{ name: `Page ${page}`, url: canonical }]),
  ];

  const relLinks = [
    page > 1 ? `<link rel="prev" href="${SITE_URL}/${urlPathFor(slug, page - 1)}">` : "",
    page < totalPages ? `<link rel="next" href="${SITE_URL}/${urlPathFor(slug, page + 1)}">` : "",
  ].filter(Boolean).join("\n");

  const faq = faqSection(listing);
  const cards = items.map((p) => productCard(prefix, p)).join("\n          ");
  const gridContent = items.length
    ? cards
    : `<p class="products-empty">This category is being updated — <a href="${prefix}contact.html#inquiry">ask us for the current lineup</a>.</p>`;

  const ld = jsonLd([
    breadcrumbLd(crumbsLd),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: page === 1 ? `${listing.label} — MOKA LITE` : `${listing.label} — Page ${page} — MOKA LITE`,
      url: canonical,
      description: listing.description,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: totalItems,
        itemListElement: items.map((p, i) => ({
          "@type": "ListItem",
          position: rangeStart + i,
          item: {
            "@type": "Product",
            name: p.name,
            description: p.description,
            image: `${SITE_URL}/${encodeURI(p.image)}`,
            url: `${SITE_URL}/${DETAIL_PATH}`,
            brand: { "@type": "Brand", name: "MOKA LITE" },
            category: categoryLabels(p),
          },
        })),
      },
    },
  ]);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${canonical}">
${relLinks}
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<link rel="stylesheet" href="${prefix}assets/css/style.css">
<script src="${prefix}assets/js/components/cookie-consent.js"></script>
${ld}
</head>
<body>

<!-- ============================ HEADER ============================ -->
${header(prefix, slug)}

<main>
  <section class="products-page-hero" aria-labelledby="products-page-title">
    <img src="${prefix}assets/img/product-hero.JPG" alt="MOKA LITE ${listing.label} fixtures on stage">
    <div class="products-page-hero-overlay"></div>
    <div class="container products-page-hero-content">
      <p class="products-page-kicker">MOKA LITE ${listing.group}</p>
      <h1 id="products-page-title">${listing.label}</h1>
      <p>${listing.blurb}</p>
    </div>
  </section>

  ${breadcrumb(crumbs, prefix)}

  <section class="section products-collection">
    <div class="container">
      <div class="products-collection-head">
        <p>${countText}</p>
      </div>

      <div class="products-grid">
          ${gridContent}
      </div>

      ${pagination(prefix, slug, page, totalPages)}
    </div>
  </section>
${faq ? `\n  ${faq}\n` : ""}</main>

<!-- ============================ FOOTER ============================ -->
${footer(prefix)}
<script src="${prefix}assets/js/core/utils.js"></script>
<script src="${prefix}assets/js/core/site.js"></script>
${faq ? `<script src="${prefix}assets/js/components/faq-reveal.js"></script>\n` : ""}</body>
</html>
`;
}

/* -------------------------------- build -------------------------------- */

// Wipe the generated listing pages first so a shrinking category never
// leaves stale pages behind; the hand-written detail page stays.
for (const c of CATEGORIES) {
  rmSync(join(SITE_DIR, c.slug, "index.html"), { force: true });
  rmSync(join(SITE_DIR, c.slug, "page"), { recursive: true, force: true });
}

const written = [];
function emit(relPath, content) {
  const abs = join(SITE_DIR, relPath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content, "utf8");
  written.push(relPath);
}

for (const listing of CATEGORIES) {
  const totalPages = pageCount(listing.slug);
  for (let page = 1; page <= totalPages; page += 1) {
    emit(join(urlPathFor(listing.slug, page), "index.html"), listingPage(listing, page));
  }
}

// Sitemap covering every paginated catalog URL.
const today = new Date().toISOString().slice(0, 10);
const sitemapUrls = CATEGORIES.flatMap((listing) =>
  Array.from({ length: pageCount(listing.slug) }, (_, i) => ({
    loc: `${SITE_URL}/${urlPathFor(listing.slug, i + 1)}`,
    priority: i === 0 ? "0.8" : "0.6",
  }))
);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
emit("sitemap-products.xml", sitemap);

// Flat catalog export — the data source for the later WordPress import
// (category_slugs maps to product_category terms; import only status=real).
// Kept out of the public web root on purpose.
const csvEscape = (value) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
const csvRows = [
  ["id", "name", "status", "primary_category_slug", "category_slugs", "category_labels", "group", "image", "description"],
  ...catalog.products.map((p) => {
    const primary = categoryOf(p.categories[0]);
    return [
      p.id,
      p.name,
      p.status,
      primary.slug,
      p.categories.join("|"),
      categoryLabels(p).join("|"),
      primary.group,
      p.image,
      p.description,
    ];
  }),
];
writeFileSync(join(TOOLS_DIR, "products-catalog.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf8");

console.log(`Generated ${written.length} pages + tools/products-catalog.csv:`);
for (const f of written) console.log(`  ${f}`);
