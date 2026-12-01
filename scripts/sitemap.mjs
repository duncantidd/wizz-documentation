// Writes dist/sitemap.xml from the route manifest that `wizz build` emits
// (dist/runtime/routes.js), so the sitemap lists exactly the routes the
// site serves. Run after the build:
//
//   SITE_URL=https://www.wizzjs.com node scripts/sitemap.mjs [distDirectory]
//
// A sitemap needs absolute URLs, so the public address comes from SITE_URL,
// a Docker build argument that defaults to https://www.wizzjs.com. Without
// it the script writes nothing and exits 0, so a build for an address that
// is not known yet still passes.
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const distDirectory = resolve(process.argv[2] ?? "dist");
const siteUrl = (process.env.SITE_URL ?? "").trim();

if (siteUrl === "") {
  console.log("sitemap: SITE_URL is not set; skipping dist/sitemap.xml.");
  process.exit(0);
}

let origin;
try {
  const parsed = new URL(siteUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`unsupported protocol ${parsed.protocol}`);
  }
  if (parsed.search !== "" || parsed.hash !== "" || parsed.username !== "" || parsed.password !== "") {
    throw new Error("expected a bare origin, optionally with a base path");
  }
  // Keep any base path (https://example.com/wizz) but drop its trailing slash.
  origin = parsed.origin + parsed.pathname.replace(/\/+$/, "");
} catch (error) {
  console.error(`sitemap: SITE_URL "${siteUrl}" is not a usable http(s) URL: ${error.message}`);
  process.exit(1);
}

const manifestPath = resolve(distDirectory, "runtime/routes.js");
let pageModules;
try {
  ({ pageModules } = await import(pathToFileURL(manifestPath).href));
} catch (error) {
  console.error(`sitemap: cannot load the route manifest ${manifestPath}; run wizz build first. (${error.code ?? error.message})`);
  process.exit(1);
}
if (!Array.isArray(pageModules)) {
  console.error(`sitemap: ${manifestPath} does not export a pageModules array.`);
  process.exit(1);
}

// Only concrete routes belong in a sitemap; skip any parameterised pattern.
const routePaths = [...new Set(pageModules.map((page) => page.routePath))]
  .filter((routePath) => typeof routePath === "string" && routePath.startsWith("/") && !/[:[*]/.test(routePath))
  .sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)));

if (routePaths.length === 0) {
  console.error("sitemap: the route manifest lists no pages; run wizz build first.");
  process.exit(1);
}

const escapeXml = (text) => text
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

const entries = routePaths.map((routePath) => {
  const location = new URL(origin + (routePath === "/" ? "/" : routePath)).href;
  return `  <url>\n    <loc>${escapeXml(location)}</loc>\n  </url>`;
});

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`;

await writeFile(resolve(distDirectory, "sitemap.xml"), xml);
console.log(`sitemap: wrote ${routePaths.length} URLs for ${origin} to ${resolve(distDirectory, "sitemap.xml")}`);
