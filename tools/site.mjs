// Builds the website into dist-site/: one real HTML page for every page in
// every language, one script and one stylesheet between them.
import { build } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const out = resolve("dist-site");
const work = resolve(".build");
const settings = JSON.parse(await readFile("site/content/site.json", "utf8"));

// The page script. A plain script (not a module) also runs from a folder.
await build({
  configFile: false,
  logLevel: "warn",
  root: resolve("site"),
  base: "./",
  publicDir: resolve("site/public"),
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    outDir: out,
    emptyOutDir: true,
    assetsInlineLimit: 0,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      // Icon files carry a "use client" note that means nothing here.
      onwarn: (w, warn) => w.code !== "MODULE_LEVEL_DIRECTIVE" && warn(w),
      input: resolve("site/src/client.tsx"),
      output: { format: "iife", entryFileNames: "assets/site.js", assetFileNames: (a) => (a.names?.[0]?.endsWith(".css") ? "assets/site.css" : "assets/[name][extname]") },
    },
  },
});

// The customer app: a separate page at app/ with its own script and styles.
await build({
  configFile: false,
  logLevel: "warn",
  root: resolve("site/src/app"),
  base: "./",
  publicDir: false,
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    outDir: resolve(out, "app"),
    emptyOutDir: false,
    assetsInlineLimit: 0,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      onwarn: (w, warn) => w.code !== "MODULE_LEVEL_DIRECTIVE" && warn(w),
      input: resolve("site/src/app/main.tsx"),
      output: { format: "iife", entryFileNames: "app.js", assetFileNames: (a) => (a.names?.[0]?.endsWith(".css") ? "app.css" : "assets/[name][extname]") },
    },
  },
});
// EMS 3D: the earlier dashboard, one self-contained page at factory/.
// The app shows its plant view in a frame.
await build({
  configFile: false,
  logLevel: "warn",
  root: resolve("."),
  base: "./",
  publicDir: false,
  define: { __WEBSITE__: JSON.stringify("../index.html"), __BUILDER__: JSON.stringify("../how-to-build/index.html") },
  plugins: [viteSingleFile()],
  build: {
    outDir: resolve(out, "factory"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 20000,
    rollupOptions: { input: resolve("index.html") },
  },
});

await writeFile(
  resolve(out, "app/index.html"),
  `<!doctype html>
<html lang="en-MY">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Customer login | i-Solar</title>
<meta name="description" content="The i-Solar customer app: your solar system on your phone.">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f5f4ed" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#161605" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/svg+xml" href="../favicon.svg">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="i-Solar">
<script>try{var t=localStorage.getItem("isolar.theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="stylesheet" href="app.css">
<script defer src="config.js"></script>
<script defer src="app.js"></script>
</head>
<body>
<div id="root"></div>
<noscript><p style="padding:24px">The customer app needs JavaScript. <a href="../index.html">Back to the website</a></p></noscript>
</body>
</html>
`,
);
// Keeps a copy of the app on the phone, so it still opens without a signal.
// The newest files are always tried first.
const shell = ["./", "index.html", "config.js", "app.js", "app.css", "manifest.webmanifest", "../img/sol-home-1100.webp", ...(await readdir(resolve(out, "app/assets"))).filter((f) => /latin-wdth/.test(f)).map((f) => `assets/${f}`)];
await writeFile(
  resolve(out, "app/sw.js"),
  `const CACHE = "isolar-app";
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(${JSON.stringify(shell)})).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, r));
        return r.clone();
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
`,
);

// The same components, run once here to write each page's HTML.
await build({
  configFile: false,
  logLevel: "warn",
  build: { ssr: resolve("site/src/server.tsx"), outDir: work, emptyOutDir: true },
});
const site = await import(pathToFileURL(resolve(work, "server.mjs")).href + `?${Date.now()}`);

// The opening screen's own script, and what it draws.
const loaderScript = await readFile(resolve("site/src/loader.js"), "utf8");
const loader = `<div class="loader" aria-hidden="true"><i></i><i></i><i></i><div class="loader-body">
<svg viewBox="0 0 ${site.logoWidth} 34"><path fill="currentColor" d="${site.mark}${site.word}"/></svg>
<div class="loader-bar"><span></span></div><p><b>0</b>%</p></div></div>
<script>${loaderScript}</script>`;
const escape = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const siteUrl = settings.siteUrl.replace(/\/?$/, settings.siteUrl ? "/" : "");

// Runs before the page is drawn: the chosen theme, the opening screen on a
// first visit, and on the front page the language they chose before. A first
// visit is in English, whatever the browser is set to.
const before = (lang, page) => `(function(){var d=document.documentElement;d.classList.remove("no-js");
if(!matchMedia("(prefers-reduced-motion: reduce)").matches){d.classList.add("scrolly");setTimeout(function(){if(!("ready" in d.dataset))d.classList.remove("scrolly")},6000)}
var get=function(s,k){try{return s.getItem(k)}catch(e){return null}};
var t=get(window.localStorage,"isolar.theme");if(t)d.dataset.theme=t;
${
  page === "home" && lang === "en"
    ? `var l=get(window.localStorage,"isolar.lang");
if(l==="ms"||l==="zh"){location.replace(l+"/"+(location.protocol==="file:"?"index.html":"")+location.hash);return}
`
    : ""
}try{if(!sessionStorage.getItem("isolar.seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){sessionStorage.setItem("isolar.seen","1");d.classList.add("boot");setTimeout(function(){d.classList.remove("boot")},5000)}}catch(e){}})()`;

let count = 0;
for (const { id: lang, locale } of site.languages)
  for (const route of site.routes) {
    const path = site.pagePath(lang, route.id);
    const root = site.toRoot(path);
    const about = site.meta(lang, route.id);
    const title = `${about.title} | i-Solar`;
    const description = about.description;
    const address = (l) => siteUrl + site.pagePath(l, route.id);
    const alternates = siteUrl
      ? [
          `<link rel="canonical" href="${address(lang)}">`,
          ...site.languages.map((l) => `<link rel="alternate" hreflang="${l.locale}" href="${address(l.id)}">`),
          `<link rel="alternate" hreflang="x-default" href="${address("en")}">`,
        ].join("\n")
      : "";
    // Sample products are not for search results.
    // The catalogue's old address moves on to the Green Building page.
    const moved = route.id === "products" ? `<script>location.replace("../green-building/index.html"+location.search+"#products")</script>\n<meta http-equiv="refresh" content="1;url=../green-building/index.html#products">\n` : "";
    const hidden = route.id.startsWith("product:") || moved ? '<meta name="robots" content="noindex">\n' : "";
    // Who the site is about, from the settings. Nothing unconfirmed is claimed.
    const company =
      route.id === "home"
        ? `<script type="application/ld+json">${JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "i-Solar",
            description,
            areaServed: "Negeri Sembilan, Malaysia",
            ...(siteUrl ? { url: address(lang), logo: `${siteUrl}favicon.svg` } : {}),
            ...(settings.email ? { email: settings.email } : {}),
            ...(settings.whatsapp ? { telephone: `+${settings.whatsapp}` } : {}),
            ...(settings.address ? { address: settings.address } : {}),
          }).replace(/</g, "\\u003c")}</script>`
        : "";
    const html = `<!doctype html>
<html lang="${locale}" class="no-js" data-lang="${lang}" data-route="${route.id}" data-root="${root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:type" content="website">
<link rel="icon" type="image/svg+xml" href="${root}favicon.svg">
${hidden}${moved}${alternates}
${company}
<script>${before(lang, route.id)}</script>
<link rel="stylesheet" href="${root}assets/site.css">
<script defer src="${root}assets/site.js"></script>
</head>
<body>
${loader}
<div id="root">${site.render(lang, route.id)}</div>
</body>
</html>
`;
    await mkdir(resolve(out, path), { recursive: true });
    await writeFile(resolve(out, path, "index.html"), html);
    count++;
  }

// The list of pages for search engines.
if (siteUrl) {
  const pages = site.routes.filter((r) => !r.id.startsWith("product:") && r.id !== "products").flatMap((r) => site.languages.map((l) => siteUrl + site.pagePath(l.id, r.id)));
  await writeFile(resolve(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((u) => `<url><loc>${escape(u)}</loc></url>`).join("\n")}\n</urlset>\n`);
  await writeFile(resolve(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`);
}

// GitHub Pages shows this for any address that does not exist. It cannot know
// how deep that address is, so it carries its own styles and works out home.
const mark = (await readFile("site/public/logo-on-dark.svg", "utf8")).replace("<svg ", '<svg role="img" aria-label="i-Solar" width="200" ');
await writeFile(
  resolve(out, "404.html"),
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page not found | i-Solar</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:20px;padding:24px;background:#161605;color:#f0efe3;font:17px/1.6 system-ui,sans-serif}a{color:#aad1ee}p{margin:0}</style>
</head>
<body>
${mark}
${site.languages.map((l) => `<p lang="${l.locale}">${escape(site.words[l.id]["page.notFound"])} <a data-home="${site.pagePath(l.id, "home")}" href="/${site.pagePath(l.id, "home")}">${escape(site.words[l.id]["page.back"])}</a></p>`).join("\n")}
<script>if(/\\.github\\.io$/.test(location.hostname)){var base="/"+(location.pathname.split("/")[1]||"")+"/";document.querySelectorAll("a[data-home]").forEach(function(a){a.href=base+a.dataset.home})}</script>
</body>
</html>
`,
);
await rm(work, { recursive: true, force: true });
console.log(`built ${count} pages and the app into dist-site/`);
