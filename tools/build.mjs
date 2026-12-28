// Builds two separate sites into dist/:
//   dist/*.html            the website, one self-contained file per page
//   dist/dashboard/        the dashboard
// The two link to each other by relative address, so dist/ can be uploaded as is.
//
// With DASHBOARD_URL and WEBSITE_URL both set, it also builds dist-preview/ for
// hosting the two apart: the whole website in one file, and the dashboard.
import { build } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { resolve } from "node:path";

const pages = ["index", "build", "how", "about", "faq", "contact", "credits"];
const dashboard = process.env.DASHBOARD_URL || "";
const website = process.env.WEBSITE_URL || "";

// Website pages keep their photos as files beside them, so each page is small
// and a photo is downloaded once. Everything else is built into the page.
const run = (root, input, outDir, empty, define, apart) =>
  build({
    configFile: false,
    logLevel: "warn",
    root,
    base: "./",
    // The script is inside the page, so a photo's address is from the page.
    experimental: apart ? { renderBuiltUrl: (file) => "./" + file } : {},
    define,
    plugins: [viteSingleFile({ useRecommendedBuildConfig: !apart })],
    build: {
      outDir: resolve(outDir),
      emptyOutDir: empty,
      assetsInlineLimit: apart ? (file) => !/\.(jpg|mp4|webm)$/.test(file) : () => true,
      cssCodeSplit: false,
      chunkSizeWarningLimit: 20000,
      rollupOptions: { input: resolve(input) },
    },
  });

const web = (hosted, link) => ({
  __HOSTED__: String(hosted),
  __DASHBOARD__: JSON.stringify(link),
});

for (const [i, page] of pages.entries())
  await run("web", `web/${page}.html`, "dist", i === 0, web(false, "dashboard/index.html"), true);
await run(".", "index.html", "dist/dashboard", true, { __WEBSITE__: JSON.stringify("../index.html"), __BUILDER__: JSON.stringify("../build.html") });
if (dashboard && website) {
  await run("web", "web/index.html", "dist-preview/website", true, web(true, dashboard));
  await run(".", "index.html", "dist-preview/dashboard", true, { __WEBSITE__: JSON.stringify(website), __BUILDER__: JSON.stringify(website.replace(/index\.html$/, "build.html")) });
}
console.log("built: website", pages.length, "pages, and the dashboard");
