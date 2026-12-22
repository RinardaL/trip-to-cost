// SEO checklist for TripToCost itinerary pages.
// Usage: node scripts/seo-check.mjs nashville osaka porto   (slugs, no .html)
// Exit code 1 if any check fails.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const exists = (f) => fs.existsSync(path.join(root, f));
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');

const slugs = process.argv.slice(2);
if (!slugs.length) { console.log("usage: node scripts/seo-check.mjs <slug> [...]"); process.exit(2); }

const sitemap = read("sitemap.xml");
const mainjs = read("js/main.js");
const credits = read("credits.html");
const calc = read("cost-calculator.html");
let failed = 0;

for (const slug of slugs) {
  const results = [];
  const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
  const file = `${slug}.html`;
  if (!exists(file)) { console.log(`\n${slug}: MISSING ${file}`); failed++; continue; }
  const html = read(file);
  const m = (re) => (html.match(re) || [])[1];

  // Title, description, canonical
  const title = decode(m(/<title>([^<]*)<\/title>/) || "");
  const desc = decode(m(/<meta name="description" content="([^"]*)"/) || "");
  check("title 30-60 chars", title.length >= 30 && title.length <= 60, `${title.length}: ${title}`);
  check("title ends with | TripToCost", /\| TripToCost$/.test(title));
  check("meta description 120-165 chars", desc.length >= 120 && desc.length <= 165, `${desc.length}`);
  check("canonical is https://triptocost.com/" + slug, m(/<link rel="canonical" href="([^"]*)"/) === `https://triptocost.com/${slug}`);

  // Open Graph / Twitter
  for (const p of ["og:title", "og:description", "og:url", "og:image"]) {
    check(`${p} present`, new RegExp(`<meta property="${p}" content="[^"]+"`).test(html));
  }
  check("og:url matches canonical", m(/<meta property="og:url" content="([^"]*)"/) === `https://triptocost.com/${slug}`);
  check("twitter:card + image", /<meta name="twitter:card"/.test(html) && /<meta name="twitter:image"/.test(html));
  check(`og image file exists (img/og/${slug}.jpg)`, exists(`img/og/${slug}.jpg`));

  // Headings
  const h1s = html.match(/<h1[ >]/g) || [];
  check("exactly one h1", h1s.length === 1, `${h1s.length}`);
  const h1 = decode(m(/<h1[^>]*>([^<]*)<\/h1>/) || "");
  check("h1 matches schema/catalog title", h1.length > 10 && mainjs.includes(`title: ${JSON.stringify(h1)}`) || mainjs.includes(`title: "${h1.replace(/&/g, "&amp;")}"`), h1);

  // JSON-LD
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((x) => x[1]);
  let types = [];
  let ldOk = blocks.length >= 3;
  for (const b of blocks) { try { types.push(JSON.parse(b)["@type"]); } catch { ldOk = false; } }
  check("JSON-LD parses (BreadcrumbList, TouristTrip, FAQPage)", ldOk && ["BreadcrumbList", "TouristTrip", "FAQPage"].every((t) => types.includes(t)), types.join(","));

  // Images
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((x) => x[0]);
  const noAlt = imgs.filter((i) => !/\balt="[^"]{8,}"/.test(i));
  check("every image has descriptive alt (>=8 chars)", noAlt.length === 0, `${noAlt.length}/${imgs.length} missing`);
  const hero = m(/<img src="(\/img\/hero\/[^"]+)"/);
  check("hero image is lazy-free (loading=eager) and exists", /loading="eager"/.test(html) && hero && exists(hero.slice(1)), hero);
  for (const w of [500, 960, 1920]) check(`img/hero/${slug}-${w}.webp exists`, exists(`img/hero/${slug}-${w}.webp`));

  // Internal links
  const links = [...new Set([...html.matchAll(/href="(\/[a-z0-9-]+)(?:[#?][^"]*)?"/g)].map((x) => x[1]))];
  const broken = links.filter((l) => l !== "/" && !exists(l.slice(1) + ".html") && !exists(l.slice(1)));
  check("internal links resolve", broken.length === 0, broken.join(" "));
  check("links to its hub page", /<a href="\/[a-z-]+-itineraries">/.test(html));

  // Leftover template text
  // Template words must not leak into the page's own text. Links and cards to other trips legitimately name other places,
  // so only the text outside anchors, related-trip cards and the "more itineraries" line is scanned (plus the whole head for Kyoto).
  const own = html.replace(/<a [^>]*>.*?<\/a>/gs, "").replace(/<section class="related-trips".*?<\/section>/gs, "").replace(/<p class="cost-more">.*?<\/p>/gs, "");
  const head = html.slice(0, html.indexOf("</h1>"));
  const leftovers = ["New Orleans", "Orleans", "MSY", "Jazzy", "Kyoto"].filter((w) => slug !== "new-orleans" || w === "Kyoto").filter((w) => w.toLowerCase().replace(/ /g, "-") !== slug && !slug.includes(w.toLowerCase()) && (w === "Kyoto" ? head.includes(w) : own.includes(w)));
  check("no leftover template words", leftovers.length === 0, leftovers.join(","));
  check("no em dashes", !html.includes("\u2014"));
  check("cache versions match site", html.includes("/css/style.css?v=20261222g") && html.includes("/js/main.js?v=20261222e") === html.includes("/js/plus.js?v=20261220f"));

  // Site integration
  check("in sitemap.xml", sitemap.includes(`<loc>https://triptocost.com/${slug}</loc>`));
  check("in TRIP_CATALOG (main.js)", mainjs.includes(`"${slug}": {`));
  check("search entries in main.js", new RegExp(`page: "${slug}", day: 1,`).test(mainjs));
  check("in cost calculator", calc.includes(`<option value="${slug}"`) && calc.includes(`href="/${slug}"`));
  check("in cost-data.js", read("js/cost-data.js").includes(`["${slug}",`));
  const hub = m(/<a href="(\/[a-z-]+-itineraries)">/);
  check("listed on hub page", hub && exists(hub.slice(1) + ".html") && read(hub.slice(1) + ".html").includes(`href="/${slug}"`), hub);

  // Credits for every Commons file used
  const files = [...new Set([...html.matchAll(/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/"]+)\//g)].map((x) => decodeURIComponent(x[1]).replace(/_/g, " ")))];
  const uncredited = files.filter((f) => !credits.includes(`File:${encodeURIComponent(f.replace(/ /g, "_")).replace(/%2C/g, ",").replace(/%28/g, "(").replace(/%29/g, ")").replace(/%27/g, "'")}`) && !credits.includes(f.replace(/&/g, "&amp;")));
  check(`credits.html lists all ${files.length} Commons files`, uncredited.length === 0, uncredited.slice(0, 3).join("; "));

  // Counts
  check("trip count says 167 (not 164)", !html.includes("164 trips") && /167 trips/.test(html));

  const bad = results.filter((r) => !r.ok);
  failed += bad.length;
  console.log(`\n${slug}: ${results.length - bad.length}/${results.length} passed`);
  for (const r of bad) console.log(`  FAIL ${r.name}${r.detail ? "  [" + r.detail + "]" : ""}`);
}
process.exit(failed ? 1 : 0);
