// Checks the built website in a real browser: npm run site:test
// Needs Playwright with Chromium: npm i -D playwright && npx playwright install chromium
import { createRequire } from "node:module";
import AxeBuilder from "axe-core";
import { spawn } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const dist = resolve("dist-site");
const server = spawn(process.execPath, ["tools/serve.mjs", "0"]);
const base = await new Promise((done) => server.stdout.once("data", (d) => done(String(d).trim())));

let passed = 0, failed = 0;
async function check(name, run) {
  try {
    await run();
    passed++;
    console.log("ok   " + name);
  } catch (error) {
    failed++;
    console.log("FAIL " + name + "\n     " + error.message.split("\n").slice(0, 12).join("\n     "));
  }
}
const assert = (ok, message) => {
  if (!ok) throw new Error(message);
};

const files = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith("index.html") && !f.startsWith("app/") && !f.startsWith("factory/")).sort(); // the app and the 3D factory are not website pages
const paths = files.map((f) => f.replace(/index\.html$/, ""));
const browser = await chromium.launch();
const errors = [];
async function open(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", ...options });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e}`));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(`${page.url()}: ${m.text()}`));
  return page;
}
const ready = (page) => page.waitForFunction(() => "ready" in document.documentElement.dataset).then(() => page.waitForTimeout(100));
const go = async (page, path) => {
  await page.goto(base + path);
  await ready(page);
};

const catalogue = (await readdir("site/content/products")).filter((f) => f.endsWith(".json"));
const perLanguage = 25 + catalogue.length;

await check(`${perLanguage * 3} pages: ${perLanguage} in each of 3 languages, one for each product`, async () => {
  assert(paths.length === perLanguage * 3, `${paths.length} pages`);
  for (const lang of ["ms/", "zh/"]) assert(paths.filter((p) => p.startsWith(lang)).length === perLanguage, lang);
});

await check("every language file has the same phrases, none empty", async () => {
  const sets = await Promise.all(["en", "ms", "zh"].map(async (l) => JSON.parse(await readFile(`site/content/${l}.json`, "utf8"))));
  const keys = Object.keys(sets[0]);
  for (const [i, set] of sets.entries()) {
    assert(Object.keys(set).join() === keys.join(), `language ${i} has different keys`);
    assert(Object.values(set).every((v) => v.trim()), `language ${i} has an empty phrase`);
  }
});

await check("every internal link and file reference leads somewhere", async () => {
  const exists = new Set((await readdir(dist, { recursive: true })).map((f) => join(dist, f)));
  const bad = [];
  for (const file of files) {
    const html = await readFile(join(dist, file), "utf8");
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
      if (/^(https?:|mailto:|data:|#)/.test(url)) continue;
      const path = url.split(/[?#]/)[0];
      let target = resolve(dist, dirname(file), path);
      if (path.endsWith("/")) target = join(target, "index.html");
      if (!exists.has(target)) bad.push(`${file} -> ${url}`);
    }
  }
  assert(!bad.length, bad.slice(0, 8).join("; "));
});

await check("nothing claims SEDA registration or a company name", async () => {
  for (const file of files) {
    const html = await readFile(join(dist, file), "utf8");
    for (const banned of [/SEDA[- ]registered/i, /berdaftar dengan SEDA/i, /Sdn\.? ?Bhd/i, /SEDA 注册公司/, /I-SOLAR/]) assert(!banned.test(html), `${file}: ${banned}`);
  }
});

await check("home page: EMS 3D loads only when asked, opens, and closes again", async () => {
  for (const [lang, width] of [["", 1280], ["ms/", 390], ["zh/", 320]]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto(base + lang + "index.html");
    const section = page.locator(".plant-x");
    await section.scrollIntoViewIfNeeded();
    assert((await section.locator("iframe").count()) === 0, "the 3D view loads before anyone asks");
    await section.locator(".still").click();
    const frame = page.frameLocator(".plant-x iframe");
    await frame.locator("canvas").first().waitFor({ timeout: 30000 });
    assert(await frame.getByRole("button", { name: "Factory B" }).isVisible(), "no factory switch");
    assert((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${width}px scrolls sideways`);
    await section.locator("figcaption button").first().click();
    assert((await section.locator("iframe").count()) === 0, "it did not close");
    await context.close();
  }
});

await check("EMS is only ever called EMS: its full name is nowhere on the website, app or EMS 3D", async () => {
  const full = /energy (monitoring|management)|sistem (pemantauan|pengurusan) tenaga|能源(监控|管理)/i;
  const built = (await readdir(dist, { recursive: true })).filter((f) => /\.(html|js|json|webmanifest)$/.test(f));
  for (const file of built) {
    const found = full.exec(await readFile(join(dist, file), "utf8"));
    assert(!found, `${file}: ${found?.[0]}`);
  }
});

await check("no sideways scrolling: every page at 320, 390, 768, 1024, 1280 and 1440", async () => {
  const page = await open();
  const bad = [];
  for (const path of paths) {
    await go(page, path);
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const over = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        const out = [...document.querySelectorAll("header .bar > *, header .tools > *, main h1, main h2, main h3, main .button, footer a, footer dd")]
          .filter((e) => e.offsetParent && (e.getBoundingClientRect().right > limit + 1 || (!e.matches(".main-nav") && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0)))
          .map((e) => e.tagName + "." + e.className + " " + e.textContent.slice(0, 30));
        return document.documentElement.scrollWidth > limit ? ["page is wider than the screen", ...out] : out;
      });
      if (over.length) bad.push(`${path || "/"} at ${width}: ${over.slice(0, 2).join(", ")}`);
    }
  }
  await page.context().close();
  assert(!bad.length, `${bad.length} cases\n${bad.slice(0, 8).join("\n")}`);
});

await check("accessibility scan (axe) of all pages, light and dark", async () => {
  const found = new Map();
  for (const colorScheme of ["light", "dark"]) {
    const page = await open({ colorScheme });
    for (const path of paths) {
      await go(page, path);
      await page.addScriptTag({ content: AxeBuilder.source });
      const result = await page.evaluate(() => axe.run(document, { resultTypes: ["violations"] }));
      for (const v of result.violations) found.set(`${v.id} (${colorScheme})`, `${path || "/"} ${v.nodes[0].target.join(" ")}`);
    }
    await page.context().close();
  }
  assert(!found.size, [...found].map((f) => f.join(": ")).join("\n"));
});

await check("every menu and sub-menu item opens its page without reloading", async () => {
  const page = await open();
  await go(page, "");
  await page.evaluate(() => (window.sameDocument = true));
  const nav = page.locator(".main-nav");
  const plain = await nav.locator("> ul > li > a").allTextContents();
  const groups = await nav.locator("> ul > li.drop > button").allTextContents();
  assert(plain.length === 4 && groups.length === 3, `${plain.length} links, ${groups.length} groups`);
  const seen = [];
  const visit = async (link) => {
    const want = await link.evaluate((a) => a.href);
    const name = await link.textContent();
    await link.click();
    await page.waitForURL(want);
    await page.waitForTimeout(150);
    const title = await page.title();
    const heading = await page.locator("main h1").textContent();
    assert(title.startsWith(heading), `${name}: title "${title}" but heading "${heading}"`);
    assert(await page.evaluate(() => window.sameDocument), `${name} reloaded the page`);
    seen.push(want);
  };
  for (const text of plain) await visit(nav.locator("> ul > li > a", { hasText: text }));
  for (const group of groups) {
    const item = nav.locator("li.drop", { has: page.locator("> button", { hasText: group }) });
    for (let i = 0; i < (await item.locator("ul a").count()); i++) {
      await page.mouse.move(5, 800);
      await item.locator("> button").click();
      assert(await item.locator("ul").isVisible(), `${group} did not open`);
      await visit(item.locator("ul a").nth(i));
    }
  }
  assert(seen.length === 20, `${seen.length} items`);
  assert((await nav.getByText("Products", { exact: true }).count()) === 0, "Products is still in the menu");
  await visit(nav.locator("> ul > li > a", { hasText: "Green Building" }));
  await visit(nav.locator("> ul > li > a", { hasText: "Projects" }));
  await page.goBack();
  await page.waitForTimeout(150);
  assert((await page.locator("main h1").textContent()) === "Green Building", "back button did not return to Green Building");
  await page.context().close();
});

await check("sub-menus work from the keyboard, and Escape closes them", async () => {
  const page = await open();
  await go(page, "");
  const button = page.locator(".drop > button").first();
  await button.focus();
  await page.keyboard.press("Enter");
  assert((await button.getAttribute("aria-expanded")) === "true", "did not open");
  await page.keyboard.press("Tab");
  assert((await page.evaluate(() => document.activeElement.textContent)) === "About Us", "focus did not enter the sub-menu");
  await page.keyboard.press("Escape");
  assert((await button.getAttribute("aria-expanded")) === "false", "did not close");
  assert(await button.evaluate((b) => b === document.activeElement), "focus did not return");
  await page.context().close();
});

await check("phone menu: opens, expands, navigates, closes, and keeps the keyboard inside", async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await go(page, "zh/");
  const sheet = page.locator("#sheet");
  assert(!(await sheet.isVisible()), "open before being asked");
  await page.locator(".menu-button").tap();
  await sheet.waitFor({ state: "visible" });
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    assert(await page.evaluate(() => document.getElementById("sheet").contains(document.activeElement)), "focus left the menu");
  }
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
  await page.locator(".menu-button").tap();
  await sheet.locator("button", { hasText: "太阳能方案" }).tap();
  await sheet.locator("a", { hasText: "工业" }).tap();
  await page.waitForURL(base + "zh/solutions/factory/");
  await sheet.waitFor({ state: "hidden" });
  assert((await page.locator("main h1").textContent()) === "工业", "wrong page");
  assert(!(await page.evaluate(() => document.documentElement.classList.contains("locked"))), "page stayed locked");
  await page.context().close();
});

await check("language switch keeps the page and is remembered", async () => {
  const page = await open();
  await go(page, "how-to-build/");
  await page.locator("header .languages a", { hasText: "BM" }).click();
  await page.waitForURL(base + "ms/how-to-build/");
  await page.waitForTimeout(150);
  assert((await page.locator("main h1").textContent()) === "Cara ia dibina", "not in Malay");
  assert((await page.evaluate(() => document.documentElement.lang)) === "ms-MY", "page language not set");
  await page.goto(base);
  await page.waitForURL(base + "ms/");
  await ready(page);
  await page.locator("header .languages a", { hasText: "EN" }).click();
  await page.waitForURL(base);
  await page.reload();
  await ready(page);
  assert(page.url() === base, "English was not remembered");
  await page.context().close();
});

await check("switching language redraws every heading, with motion on", async () => {
  const page = await open({ reducedMotion: "no-preference" });
  await go(page, "pricing/");
  const headings = () => page.locator("main h1, main h2").evaluateAll((list) => list.map((h) => h.textContent.trim()));
  const english = await headings();
  await page.locator("header .languages a", { hasText: "中文" }).click();
  await page.waitForURL(base + "zh/pricing/");
  await page.waitForTimeout(1500);
  const chinese = await headings();
  const stale = chinese.filter((h) => english.includes(h));
  assert(!stale.length, `still in English: ${stale.join(" | ")}`);
  await page.context().close();
});

await check("a first visit is in English, whatever the browser's language", async () => {
  for (const locale of ["zh-CN", "ms-MY", "en-MY", "ta-IN"]) {
    const page = await open({ locale });
    await page.goto(base);
    await ready(page);
    assert(page.url() === base, `${locale} went to ${page.url()}`);
    await page.context().close();
  }
});

await check("EMS is optional with no price shown; packages say From; the referral is there", async () => {
  const page = await open();
  for (const path of ["pricing/", "ms/pricing/", "zh/pricing/"]) {
    await go(page, path);
    const words = await page.locator("main").innerText();
    assert(!/RM\s*––|RM\s*\d+\s*(\/|a |per )\s*month|subscription|langganan|订阅/i.test(words), `${path} still shows a monthly fee`);
    assert(words.includes("10%") || words.includes("九折"), `${path} has no referral`);
  }
  await go(page, "pricing/");
  const card = await page.locator(".packs li").first().innerText();
  assert(card.includes("From RM") && card.includes("Final price after free roof inspection"), card);
  assert((await page.locator(".sample-strip").count()) === 1, "the made-up prices are not labelled once");
  assert((await page.locator(".ems .free").innerText()) === "First month free", "no free month badge");
  await page.locator(".ems a.button").click();
  await page.waitForURL(/quote\//);
  await ready(page);
  assert(await page.locator("input[name=ems]").isChecked(), "EMS not ticked from the pricing page");
  await page.locator("#f-type").selectOption("home");
  assert((await page.locator("input[name=ems]").count()) === 0, "EMS offered to a home");
  await page.context().close();
});

await check("newsletter: needs an address and a yes, and keeps it on this device", async () => {
  const page = await open();
  await go(page, "about/");
  const form = page.locator(".news");
  await form.locator("button[type=submit]").click();
  assert((await form.locator(".error").innerText()).includes("email address"), "an empty address was taken");
  await form.locator("input[type=email]").fill("me@example.com");
  await form.locator("button[type=submit]").click();
  assert((await form.locator(".error").innerText()).includes("Tick the box"), "taken without consent");
  await form.locator("input[name=agree]").check();
  await form.locator("button[type=submit]").click();
  assert((await form.innerText()).includes("saved on this device only"), "no honest confirmation");
  assert((await page.evaluate(() => localStorage.getItem("isolar.newsletter"))).includes("me@example.com"), "not kept");
  await page.context().close();
});

await check("dark and light: follows the system, can be switched, is remembered", async () => {
  const page = await open({ colorScheme: "dark" });
  await go(page, "");
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert((await background()) === "rgb(22, 22, 5)", "system dark not followed");
  await page.locator(".theme").click();
  assert((await background()) === "rgb(245, 244, 237)", "did not switch to light");
  await page.reload();
  await ready(page);
  assert((await background()) === "rgb(245, 244, 237)", "not remembered");
  await page.context().close();
});

await check("loading screen: first visit only, counts up and is gone within 4 s", async () => {
  const page = await open({ reducedMotion: "no-preference" });
  await page.goto(base, { waitUntil: "commit" });
  const screen = page.locator(".loader");
  await screen.waitFor({ state: "visible" });
  await screen.waitFor({ state: "hidden", timeout: 4000 });
  await page.goto(base + "about/");
  await ready(page);
  assert(!(await screen.isVisible()), "shown a second time");
  await page.context().close();
});

await check("with motion on: page wipe works and nothing is left hidden", async () => {
  const page = await open({ reducedMotion: "no-preference" });
  await go(page, "");
  await page.waitForTimeout(1500);
  await page.locator(".kinds-x a").first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await page.locator(".kinds-x a").first().click();
  // Halfway through, the bars must cover the whole screen.
  await page.waitForFunction(() =>
    [[5, 5], [innerWidth / 2, innerHeight / 2], [innerWidth - 5, innerHeight - 5], [5, innerHeight - 5], [innerWidth - 5, 5]]
      .every(([x, y]) => document.elementFromPoint(x, y)?.closest(".curtain")), null, { timeout: 1500, polling: "raf" });
  await page.waitForURL(base + "solutions/home/");
  await page.waitForTimeout(1600);
  assert(!(await page.locator(".curtain").isVisible()), "curtain stayed");
  assert((await page.evaluate(() => scrollY)) === 0, "did not start at the top");
  await page.locator(".logo-art").first().click();
  await page.waitForTimeout(1600);
  // All the way down: the home page is long.
  for (let i = 0; i < 80; i++) {
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(1600);
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll("main [data-reveal], main [data-reveal] > :not(.sun)")].filter((e) => {
      const s = getComputedStyle(e);
      return s.visibility === "hidden" || Number(s.opacity) < 1;
    }).map((e) => e.tagName + " " + e.textContent.slice(0, 25)),
  );
  assert(!hidden.length, `still hidden: ${hidden.join(" | ")}`);
  await page.context().close();
});

await check("the house is on the first screen with motion, without it and without scripts", async () => {
  for (const options of [{ reducedMotion: "no-preference" }, { reducedMotion: "reduce" }, { javaScriptEnabled: false }]) {
    for (const [width, height] of [[1440, 900], [1280, 640], [390, 844]]) {
      const page = await open({ ...options, viewport: { width, height } });
      await page.goto(base);
      await page.waitForTimeout(options.reducedMotion === "no-preference" ? 2600 : 400);
      const box = await page.locator(".hero-house").boundingBox();
      assert(box.y < height * 0.75, `${JSON.stringify(options)} at ${width}x${height}: house starts at ${Math.round(box.y)}`);
      await page.context().close();
    }
  }
});

await check("still readable and navigable without JavaScript", async () => {
  const page = await open({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await page.goto(base + "ms/");
  assert(await page.locator("main h1").isVisible(), "no heading");
  assert(!(await page.locator(".menu-button").isVisible()), "a menu button that cannot work is showing");
  await page.locator("footer a", { hasText: "Soalan lazim" }).click();
  await page.waitForURL(base + "ms/faq/");
  await page.context().close();
});

await check("opened straight from a folder, links still work", async () => {
  const page = await open();
  await page.goto(pathToFileURL(join(dist, "index.html")).href);
  await ready(page);
  await page.locator(".main-nav a", { hasText: "Green Building" }).click();
  await page.waitForURL(/green-building\/index\.html$/);
  await ready(page);
  await page.locator("header .languages a", { hasText: "中文" }).click();
  await page.waitForURL(/zh\/green-building\/index\.html$/);
  await ready(page);
  assert((await page.locator("main h1").textContent()) === "绿色建筑", "not the Chinese page");
  await page.context().close();
});

await check("unknown addresses get the 404 page", async () => {
  const page = await open();
  const response = await page.goto(base + "nothing/here/");
  assert(response.status() === 404, "status " + response.status());
  await page.locator('a[data-home="ms/"]').click();
  await page.waitForURL(base + "ms/");
  await page.context().close();
});

await check("front page: short, and the card over the house closes and comes back", async () => {
  const page = await open();
  await go(page, "");
  const words = await page.evaluate(() => document.querySelector("main").innerText.split(/\s+/).filter(Boolean).length);
  assert(words < 600, `the front page has grown to ${words} words`);
  await page.getByRole("button", { name: "Close this box" }).click();
  assert(!(await page.locator(".hero-card").isVisible()), "card stayed");
  await page.reload();
  await ready(page);
  await page.getByRole("button", { name: "How can we help" }).waitFor();
  assert(!(await page.locator(".hero-card").isVisible()), "card came back by itself");
  await page.getByRole("button", { name: "How can we help" }).click();
  await page.locator(".hero-card").waitFor({ state: "visible" });
  await page.context().close();
});

await check("builder: size, bill and extras change the answer and travel to the quote form", async () => {
  const page = await open();
  await go(page, "how-to-build/");
  const panels = page.locator(".roof i");
  // It opens on the size the calculator suggests for the sample bill.
  assert((await panels.count()) === 5, `3 kWp should draw 5 panels, not ${await panels.count()}`);
  await page.locator(".sizes button", { hasText: "10" }).click();
  assert((await panels.count()) === 17, "10 kWp should draw 17 panels");
  const price = () => page.locator(".totals dd").nth(1).textContent();
  const before = await price();
  await page.locator(".extras button").first().click();
  assert((await price()) !== before, "a battery did not change the price");
  await page.locator(".billbox").fill("900");
  await page.locator(".builder .button").click();
  await page.waitForURL(/quote\/\?type=home&size=10&bill=900&battery=1$/);
  await page.waitForTimeout(300);
  assert((await page.locator("#f-bill").inputValue()) === "900", "bill not carried over");
  assert((await page.locator("#f-system").inputValue()) === "10 kWp + Battery storage", "system not carried over");
  assert((await page.locator("#f-type").inputValue()) === "home", "type not carried over");
  await go(page, "how-to-build/");
  await page.locator(".sizes button").last().click();
  await page.locator(".slide input").fill("200");
  assert((await panels.count()) === 334, "200 kWp should draw 334 panels");
  await page.context().close();
});

await check("quotation form: explains what is missing, then writes the message and sends nothing anywhere", async () => {
  const page = await open({ viewport: { width: 390, height: 844 } });
  const outside = [];
  page.on("request", (r) => !r.url().startsWith(base) && outside.push(r.url()));
  await go(page, "pricing/");
  await page.locator(".packs a.button").first().click();
  await page.waitForURL(/quote\/\?type=home&package=small-home&bill=500$/);
  await page.waitForTimeout(300);
  assert((await page.locator("#f-system").inputValue()) === "Small home (4.8 kWp)", "package not carried over");
  await page.locator(".form button[type=submit]").click();
  assert((await page.locator(".form .error").count()) === 6, `${await page.locator(".form .error").count()} messages, wanted 5 and a summary`);
  assert((await page.evaluate(() => document.activeElement.name)) === "name", "focus not on the first problem");
  await page.fill("#f-name", "Test Person");
  await page.fill("#f-phone", "12345");
  await page.fill("#f-area", "Seremban 2");
  await page.selectOption("#f-roof", "q.roof.clay");
  await page.check('input[name="consent"]');
  await page.locator(".form button[type=submit]").click();
  assert((await page.locator(".form .error").count()) === 2, "a bad phone number got through");
  await page.fill("#f-phone", "012-345 6789");
  assert(!(await page.locator('input[name="marketing"]').isChecked()), "marketing box starts ticked");
  await page.locator(".form button[type=submit]").click();
  const text = await page.locator(".sent pre").textContent();
  for (const part of ["Test Person", "012-345 6789", "Seremban 2", "RM): 500", "Clay tile", "Small home (4.8 kWp)"]) assert(text.includes(part), `message lacks ${part}`);
  assert((await page.locator(".sent .big").textContent()).startsWith("This is a preview"), "does not say nothing was sent");
  assert(!outside.length, `requests left the site: ${outside.join(" ")}`);
  await page.locator(".sent button", { hasText: "Change the details" }).click();
  assert((await page.locator("#f-name").inputValue()) === "Test Person", "details were lost");
  await page.context().close();
});

await check("FAQ search narrows the list, and each solutions page starts the calculator on its own type", async () => {
  const page = await open();
  await go(page, "faq/");
  const all = await page.locator(".faqs details").count();
  assert(all === 17, `${all} questions`);
  await page.fill("#faq-search", "battery");
  const some = await page.locator(".faqs details").count();
  assert(some > 0 && some < all, `search left ${some}`);
  await page.fill("#faq-search", "zzzz");
  assert((await page.locator(".faqs details").count()) === 0, "nonsense matched something");
  for (const [path, type] of [["solutions/home/", "Home"], ["solutions/company/", "Company"], ["solutions/factory/", "Factory"]]) {
    await go(page, path);
    // The building is already known, so it starts on the bill.
    assert((await page.locator(".calc-x .bill input").count()) === 1, `${path} does not start on the bill`);
    assert((await page.locator(".calc-top p").innerText()) === "Step 1 of 4", `${path} counts a step it skips`);
    await page.locator(".calc-x form button[type=submit]").click();
    await page.locator(".calc-options button").first().click();
    await page.locator(".calc-back").click();
    assert((await page.locator(".calc-x .bill input").count()) === 1, `${path} Back does not return to the bill`);
    await page.locator(".calc-x form button[type=submit]").click();
    await page.locator(".calc-next").click();
    await page.locator(".calc-x form button[type=submit]").click();
    assert((await page.locator(".calc-chose").innerText()).includes(type), `${path} calculator is not on ${type}`);
  }
  await page.context().close();
});

await check("calculator: RM 100 to RM 500,000 all fit inside the answer card, on a phone and a desktop", async () => {
  const bad = [];
  for (const width of [320, 390, 1024, 1440]) {
    const page = await open({ viewport: { width, height: 800 } });
    for (const [path, bills] of [["", [100, 300, 600, 1500, 10000]], ["solutions/factory/", [30000, 500000, 5000000]], ["ms/solutions/company/", [2500, 30000]]]) {
      for (const bill of bills) {
        await go(page, path);
        // The kind of building first, where the page does not say.
        if (!(await page.locator(".calc-x .bill input").count())) await page.locator(".calc-options button").first().click();
        await page.locator(".calc-x .bill input").fill(String(bill));
        await page.locator(".calc-x form button[type=submit]").click();
        await page.locator(".calc-options button").first().click();
        await page.locator(".calc-next").click();
        await page.locator(".calc-x form button[type=submit]").click();
        await page.waitForTimeout(700);
        const over = await page.evaluate(() => {
          const card = document.querySelector(".calc-answer").getBoundingClientRect();
          return [...document.querySelectorAll(".calc-answer .big span, .calc-answer > dl dd, .calc-answer > dl dd span")].filter((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return range.getBoundingClientRect().right > card.right + 1;
          }).length;
        });
        if (over) bad.push(`${path || "home"} at ${width}, bill ${bill}`);
      }
    }
    await page.context().close();
  }
  assert(!bad.length, bad.join("; "));
});

const calculate = async (page, { goal = "Fastest payback", bill = "600" } = {}) => {
  const calc = page.locator(".calc-x");
  await calc.getByRole("button", { name: "Home" }).click();
  await calc.locator(".bill input").fill(bill);
  await calc.getByRole("button", { name: "Next" }).click();
  await calc.getByRole("button", { name: new RegExp("^" + goal) }).click();
  await calc.getByRole("button", { name: "Next" }).click();
  await calc.getByRole("button", { name: "See my result" }).click();
  return calc;
};
const size = async (calc) => Number(/([\d.]+) kWp/.exec(await calc.locator(".calc-answer > dl").innerText())[1]);

await check("calculator: one question at a time, numbers worked out from the goal on, result before any contact", async () => {
  const page = await open();
  await go(page, "");
  const calc = page.locator(".calc-x");
  const question = () => calc.locator("h3").first().innerText();
  const live = calc.locator(".calc-live");
  assert((await question()) === "What are you putting solar on?", await question());
  assert((await calc.locator(".calc-answer").count()) === 0, "answer shown before any question");
  await calc.getByRole("button", { name: "Home" }).click();
  assert((await question()).includes("TNB bill"), "no bill question");
  assert(await calc.locator("h3").first().evaluate((h) => h === document.activeElement), "focus did not follow");
  await calc.locator(".bill input").fill("");
  await calc.getByRole("button", { name: "Next" }).click();
  assert((await calc.locator(".calc-error").count()) === 1, "empty bill accepted");
  await calc.locator(".bill input").fill("600");
  await page.keyboard.press("Enter");
  assert((await question()) === "What matters most to you?", await question());
  assert((await live.count()) === 0, "numbers before a goal");
  await calc.getByRole("button", { name: /^Fastest payback/ }).click();
  const fast = await live.innerText();
  for (const part of ["kWp", "From RM", "years", "panels"]) assert(fast.includes(part), "the live card lacks " + part);
  await calc.getByRole("button", { name: /^Solar Lite/ }).click();
  assert((await live.innerText()) !== fast, "the live card did not change with the goal");
  await calc.getByRole("button", { name: /^Fastest payback/ }).click();
  await calc.getByRole("button", { name: "Next" }).click();
  assert((await question()) === "Your roof and when you use power", await question());
  const mixed = await live.innerText();
  await calc.getByRole("button", { name: "Mostly in the daytime" }).click();
  assert((await live.innerText()) !== mixed, "the live card did not change with the daytime use");
  await calc.getByRole("button", { name: "Back" }).click();
  assert((await question()) === "What matters most to you?", "Back did not go back one question");
  await calc.getByRole("button", { name: "Next" }).click();
  await calc.getByRole("button", { name: "See my result" }).click();
  assert((await question()) === "Your estimate", "no result");
  const chose = await calc.locator(".calc-chose").innerText();
  assert(chose === "Home · RM\u00a0600 a month · Fastest payback · Metal roof · Mostly in the daytime", chose);
  const result = await calc.locator(".calc-answer").innerText();
  for (const part of ["25-year", "CO₂", "I-RECs", "sample value", "From RM"]) assert(result.includes(part), "the result lacks " + part);
  assert((await calc.locator("input").count()) === 0, "something is asked for on the result");
  assert((await calc.locator(".calc-engineer").count()) === 1, "no engineer review note");
  const links = () => calc.locator(".calc-ways a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
  const [quote, demo] = await links();
  assert(/type=home&goal=roi&bill=600&size=[\d.]+$/.test(quote), quote);
  assert(/app\/(index\.html)?\?demo=home$/.test(demo), demo);
  await calc.getByRole("button", { name: "Change my answers" }).click();
  await calculate(page, { goal: "Energy independence" });
  assert((await calc.locator(".calc-answer").innerText()).includes("kWh"), "battery not shown");
  assert((await links())[0].endsWith("&battery=1"), "the battery does not travel to the quote form");
  // In Malay the demo link keeps both the language and the account.
  await go(page, "ms/");
  await calc.locator(".calc-options button").first().click();
  await calc.locator(".calc-x form button[type=submit], form button[type=submit]").first().click();
  await calc.locator(".calc-options button").first().click();
  await calc.locator(".calc-next").click();
  await calc.locator("form button[type=submit]").click();
  assert(/app\/(index\.html)?\?lang=ms&demo=home$/.test((await links())[1]), (await links())[1]);
  await page.context().close();
});

await check("calculator: the three goals differ, and a bigger bill gets a bigger system", async () => {
  const page = await open();
  const sizes = {};
  for (const goal of ["Fastest payback", "Solar Lite", "Energy independence"]) {
    await go(page, "");
    const calc = await calculate(page, { goal, bill: "800" });
    sizes[goal] = await size(calc);
    const text = await calc.locator(".calc-answer").innerText();
    assert(text.includes("Battery size") === (goal === "Energy independence"), `${goal}: battery`);
  }
  assert(sizes["Fastest payback"] >= 5, `RM 800 suggests ${sizes["Fastest payback"]} kWp`);
  assert(sizes["Solar Lite"] < sizes["Fastest payback"], `lite ${sizes["Solar Lite"]} is not smaller`);
  assert(sizes["Energy independence"] >= sizes["Solar Lite"], "independence is smaller than lite");
  let last = 0;
  for (const bill of ["200", "500", "800", "1500"]) {
    await go(page, "");
    const now = await size(await calculate(page, { bill }));
    assert(now > last, `RM ${bill} gets ${now} kWp, not more than ${last}`);
    last = now;
  }
  await page.context().close();
});

await check("catalogue: search and category narrow it, each product is a sample with no invented warranty or datasheet", async () => {
  const page = await open();
  await go(page, "green-building/");
  const cards = page.locator(".catalogue .cards li");
  assert((await cards.count()) === 6, `${await cards.count()} cards to start with`);
  await page.getByRole("button", { name: `Show all ${catalogue.length} products` }).click();
  assert((await cards.count()) === catalogue.length, `${await cards.count()} cards`);
  assert((await page.locator(".catalogue .cards .tag.sample").count()) === catalogue.length, "a product is not marked as a sample");
  await page.fill('.filters input[name="search"]', "inverter");
  assert((await cards.count()) === 2, `search left ${await cards.count()}`);
  await page.fill('.filters input[name="search"]', "zzzz");
  assert((await cards.count()) === 0 && (await page.locator(".catalogue .empty").isVisible()), "no empty state");
  await page.fill('.filters input[name="search"]', "");
  await page.selectOption('.filters select[name="category"]', "batteries");
  assert((await cards.count()) === 2, `category left ${await cards.count()}`);
  assert((await page.locator("#downloads .empty").count()) === 1, "download centre has no empty state");
  // The old address moves on, keeping the category.
  await page.goto(base + "products/?category=lighting");
  await page.waitForURL(/green-building\/index\.html\?category=lighting#products$/);
  await ready(page);
  assert((await cards.count()) === 2, "a link to a category did not choose it");
  await cards.first().locator("a").click();
  await page.waitForURL(/products\/sample-/);
  await page.waitForTimeout(200);
  const words = await page.locator("main").innerText();
  for (const part of ["Sample product", "To be confirmed", "Subject to supplier confirmation"]) assert(words.toLowerCase().includes(part.toLowerCase()), "product page lacks " + part);
  assert((await page.locator(".product a[download]").count()) === 0, "a datasheet appeared from nowhere");
  await page.locator(".product .button.primary").click();
  await page.waitForURL(/contact\/\?about=product&product=sample-/);
  await page.waitForTimeout(300);
  assert((await page.locator("#n-about").inputValue()) === "product", "enquiry not set to the product");
  assert((await page.locator(".enquiry b").count()) === 1, "product not named on the form");
  await page.context().close();
});

await check("projects: says none are completed, and every example is marked as a demonstration", async () => {
  const page = await open();
  await go(page, "projects/");
  const words = await page.locator("main").innerText();
  assert(words.includes("None published yet"), "no empty state");
  assert((await page.locator("main .cards li").count()) === 3, "examples missing");
  assert((await page.locator("main .cards .tag.demo").count()) === 3, "an example is not marked");
  await page.context().close();
});

await check("enquiry and partner forms: say what is missing, then write the message and send nothing", async () => {
  const page = await open({ viewport: { width: 390, height: 844 } });
  const outside = [];
  page.on("request", (r) => !r.url().startsWith(base) && outside.push(r.url()));
  await go(page, "contact/?about=commercial");
  assert((await page.locator("#n-about").inputValue()) === "commercial", "route not preset");
  await page.locator(".enquiry button[type=submit]").click();
  assert((await page.locator(".enquiry .error.summary").count()) === 1, "no summary of what is missing");
  assert((await page.evaluate(() => document.activeElement.name)) === "name", "focus not on the first problem");
  await page.fill("#n-name", "Test Person");
  await page.fill("#n-company", "Test Works");
  await page.fill("#n-email", "not-an-email");
  await page.selectOption("#n-kind", "business");
  await page.fill("#n-where", "Seremban 2");
  await page.fill("#n-details", "About RM 5,000 a month");
  await page.check('input[name="consent"]');
  await page.locator(".enquiry button[type=submit]").click();
  assert((await page.locator("#ne-email").count()) === 1, "a bad email got through");
  await page.fill("#n-email", "test@example.com");
  await page.locator(".enquiry button[type=submit]").click();
  let text = await page.locator(".sent pre").textContent();
  for (const part of ["Commercial or industrial assessment", "Test Works", "test@example.com", "Seremban 2", "RM 5,000"]) assert(text.includes(part), "message lacks " + part);
  assert((await page.locator(".sent .big").textContent()).startsWith("Demo: nothing was sent"), "does not say nothing was sent");

  await go(page, "partnerships/");
  await page.fill("#n-name", "Test Partner");
  await page.fill("#n-company", "Test Supply");
  await page.fill("#n-phone", "012-345 6789");
  await page.fill("#n-offer", "Mounting frames");
  await page.fill("#n-region", "Melaka");
  await page.check('input[name="consent"]');
  await page.locator(".enquiry button[type=submit]").click();
  text = await page.locator(".sent pre").textContent();
  for (const part of ["Test Supply", "Mounting frames", "Melaka"]) assert(text.includes(part), "partner message lacks " + part);
  assert(!outside.length, `requests left the site: ${outside.join(" ")}`);
  await page.context().close();
});

await check("no errors or warnings in the browser console", async () => {
  const real = errors.filter((e) => !e.includes("404 (Not Found)"));
  assert(!real.length, real.slice(0, 6).join("\n"));
});

await browser.close();
server.kill();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
