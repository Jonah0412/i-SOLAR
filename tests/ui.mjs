// Clicks through the built single-file app in a real browser.
// Needs Playwright with Chromium: npm i -D playwright && npx playwright install chromium
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)("playwright"));
} catch {
  console.error("Playwright is not installed; see the top of tests/ui.mjs.");
  process.exit(1);
}
const built = (name) => {
  const file = fileURLToPath(new URL("../dist/" + name, import.meta.url));
  assert.ok(existsSync(file), "Run `npm run build` first.");
  return pathToFileURL(file).href;
};
const url = built("dashboard/index.html");
const site = (page) => built(page + ".html");
const sitePages = ["index", "build", "how", "about", "faq", "contact", "credits"];
const gl = [
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
];

let passed = 0,
  failed = 0;
async function check(name, run) {
  try {
    await run();
    passed++;
    console.log("ok   " + name);
  } catch (e) {
    failed++;
    console.log("FAIL " + name + "\n     " + e.message.split("\n")[0]);
  }
}
const errors = [];
async function open(browser, options = {}, address = url) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // Start paused, so readings hold still while they are compared.
  await page.addInitScript(() => {
    localStorage.isolar = JSON.stringify({ live: false, attendance: true });
  });
  await page.goto(address);
  await page.waitForSelector("h1");
  return page;
}
const go = async (page, name) => {
  const button = page.locator(`nav button[title="${name}"]`);
  const menu = page.getByRole("button", { name: /menu|navigation/i }).first();
  if (await menu.isVisible()) await menu.click();
  // Some pages sit under "More".
  if (!(await button.count())) await page.locator("nav .more-pages").click();
  await button.click();
  await page.waitForTimeout(500);
};
const twin = async (page) => {
  await go(page, "Semiconductor plant");
  await page.waitForTimeout(2500);
};
const picture = async (page) =>
  (await page.locator(".twin .stage").screenshot()).toString("base64");
const animations = (page) =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.animationName?.startsWith("mv-")).length);
const earlier = async (page, hours) => {
  const slider = page.getByLabel("Time shown");
  const max = +(await slider.getAttribute("max"));
  await slider.fill(String(max - hours * 3600));
  await page.waitForTimeout(800);
};

const browser = await chromium.launch({ args: gl });

for (const width of [390, 820, 1440])
  await check(`every page fits a ${width}px window`, async () => {
    const page = await open(browser, { viewport: { width, height: 900 } });
    for (const name of ["Overview", "Solar & savings", "Demand & bill", "Semiconductor plant", "Sites", "Equipment", "Analytics", "Alerts", "Reports", "Attendance", "Settings"]) {
      await go(page, name);
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.ok(extra <= 1, `${name} scrolls sideways by ${extra}px`);
    }
    await page.context().close();
  });

for (const width of [390, 820, 1440])
  await check(`the twin's controls stay inside its card at ${width}px`, async () => {
    const page = await open(browser, { viewport: { width, height: 800 } });
    for (const name of ["Overview", "Semiconductor plant"]) {
      await go(page, name);
      const clipped = await page.evaluate(() => {
        const card = document.querySelector(".twin").getBoundingClientRect();
        return [...document.querySelectorAll(".twin .replay > *, .twin .readout > *, .twin .tabs")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.bottom > card.bottom + 1 || r.right > card.right + 1).length;
      });
      assert.equal(clipped, 0, `${name}: ${clipped} controls cut off`);
    }
    await page.context().close();
  });

for (const width of [390, 820, 1440])
  await check(`the website pages fit a ${width}px window in both languages, with no 3D`, async () => {
    for (const lang of ["en", "ms"]) {
      const page = await open(browser, { viewport: { width, height: 800 } }, site("index"));
      // Chosen before each page loads: from files, one page can be too quick
      // to see what the last one saved.
      await page.addInitScript((l) => (localStorage.isolarLang = l), lang);
      for (const name of sitePages) {
        await page.goto(site(name));
        await page.waitForSelector(".home");
        const seen = await page.evaluate(async () => {
          await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
          return {
            sideways: document.documentElement.scrollWidth - innerWidth,
            broken: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src.slice(-30)),
            drawn: document.querySelectorAll("canvas, .twin").length,
            lang: document.documentElement.lang,
          };
        });
        assert.ok(seen.sideways <= 1, `${name} ${lang} scrolls sideways by ${seen.sideways}px`);
        assert.deepEqual(seen.broken, [], `${name} ${lang} has broken pictures`);
        assert.equal(seen.drawn, 0, `${name} has a 3D view`);
        assert.equal(seen.lang, lang + "-MY", `${name} is in ${seen.lang}, not ${lang}`);
      }
      await page.context().close();
    }
  });

await check("picking a department shows what it uses and its machines", async () => {
  const page = await open(browser);
  await twin(page);
  assert.equal(await page.locator(".roomtag").count(), 9);
  await page.locator(".deptline button", { hasText: "Final test" }).click();
  const card = page.locator(".deptcard");
  await card.waitFor();
  assert.equal(await card.locator("h2").innerText(), "Final test");
  assert.equal(await card.locator("li").count(), 3);
  assert.equal(await page.locator(".tree button[aria-label]").count(), 3);
  await card.getByRole("button", { name: "Packing" }).click();
  assert.equal(await card.locator("h2").innerText(), "Tape, reel and packing");
  await card.getByTitle("Show all departments").click();
  assert.equal(await card.count(), 0);
  await page.getByRole("button", { name: "2D", exact: true }).click();
  await page.locator(".roomtag").first().click();
  assert.equal(await card.locator("h2").innerText(), "Wafer preparation");
  await page.context().close();
});

await check("the overview opens a department in the plant", async () => {
  const page = await open(browser);
  // Departments open on request, so the first screen stays short.
  assert.equal(await page.locator(".depttiles").count(), 0);
  await page.getByRole("button", { name: "Show departments, bill and events" }).click();
  await page.locator(".depttiles button", { hasText: "Wire bonding" }).click();
  await page.locator(".deptcard").waitFor();
  assert.equal(await page.locator("h1").innerText(), "Semiconductor plant");
  await page.context().close();
});

for (const width of [390, 1440])
  await check(`the menu reaches every website page at ${width}px`, async () => {
    const page = await open(browser, { viewport: { width, height: 800 } }, site("index"));
    for (const [name, file] of [["Build your system", "build"], ["How it works", "how"], ["About I-SOLAR", "about"], ["Questions", "faq"], ["Contact", "contact"], ["Home", "index"]]) {
      const label = name === "Contact" ? "Contact us" : name;
      await page.getByTitle("Menu").click();
      await page.locator(".sitemenu").getByRole("link", { name: new RegExp(`^(${name}|${label})$`) }).click({ timeout: 4000 });
      await page.waitForURL((u) => u.pathname.endsWith(`/${file}.html`));
      await page.waitForSelector("h1");
    }
    await page.context().close();
  });

await check("the website and the dashboard are separate and link to each other", async () => {
  const page = await open(browser, {}, site("index"));
  await page.locator(".home-top a.dash").click();
  await page.waitForURL((u) => u.pathname.endsWith("/dashboard/index.html"));
  await page.locator("nav").waitFor();
  await page.getByTitle("I-SOLAR website").click();
  await page.waitForURL((u) => u.pathname.endsWith("/dist/index.html"));
  await page.context().close();
});

await check("a size in kW is priced against the TNB bill", async () => {
  const page = await open(browser, {}, site("build"));
  const kwp = page.locator("output");
  const bill = page.getByLabel("Monthly TNB bill in ringgit");
  const size = page.getByLabel("Solar system size in kW");
  const after = () => page.locator(".bills .after b").innerText();
  await bill.fill("600");
  assert.match(await page.locator(".calc label small").innerText(), /About [\d,]+ kWh a month/);
  await size.fill("3");
  assert.equal(await kwp.innerText(), "3 kWp");
  const small = await after();
  await size.fill("10");
  assert.equal(await kwp.innerText(), "10 kWp");
  assert.notEqual(await after(), small);
  assert.match(await page.locator(".breakeven strong").innerText(), /^20\d\d/);
  assert.equal(await page.locator(".lines tbody tr").last().locator("td").first().innerText(), "RM 600.00");
  await page.locator(".sizes button", { hasText: "5 kWp" }).first().click();
  assert.equal(await kwp.innerText(), "5 kWp");
  await page.getByRole("button", { name: "Shoplot" }).click();
  assert.equal(await bill.inputValue(), "3000");
  await bill.fill("0");
  assert.equal(await page.locator(".saving").count(), 0);
  await page.context().close();
});

await check("the calculator builds a quote that can go to WhatsApp", async () => {
  const page = await open(browser, {}, site("build"));
  await page.getByRole("button", { name: "Add this system to my quote" }).click();
  const quote = page.getByRole("dialog");
  assert.equal(await quote.locator("li").count(), 1);
  await page.keyboard.press("Escape");
  assert.equal(await quote.count(), 0);
  await page.getByRole("button", { name: "Services", exact: true }).click();
  await page.locator(".shelf button").first().click();
  // The list follows the visitor to another page.
  await page.goto(site("how"));
  await page.getByRole("button", { name: /My quote/ }).click();
  assert.equal(await quote.locator("li").count(), 2);
  assert.match(await quote.locator("textarea").inputValue(), /price on quote/);
  assert.match(await quote.getByRole("link", { name: "Send on WhatsApp" }).getAttribute("href"), /^https:\/\/wa\.me\/\?text=Quote%20request/);
  await quote.getByTitle(/^Remove one Site survey/).click();
  assert.equal(await quote.locator("li").count(), 1);
  await page.context().close();
});

await check("Bahasa Malaysia stays on across pages, and the enquiry is written in it", async () => {
  const page = await open(browser, {}, site("index"));
  await page.getByRole("button", { name: "BM" }).click();
  await page.waitForTimeout(500);
  await page.locator(".home-top").getByRole("link", { name: "Hubungi" }).click();
  await page.waitForURL((u) => u.pathname.endsWith("/contact.html"));
  await page.getByLabel("Nama anda").fill("Aina");
  await page.getByLabel("Negeri").selectOption("Sabah");
  const text = await page.locator(".enquiry pre").innerText();
  assert.match(text, /sebut harga solar/);
  assert.match(text, /Nama: Aina/);
  assert.match(text, /Negeri: Sabah/);
  assert.match(await page.locator(".warn").innerText(), /tidak meliputi Sabah/);
  await page.context().close();
});

await check("the solar page shows savings, prices and a day table", async () => {
  const page = await open(browser);
  await go(page, "Solar & savings");
  assert.match(await page.locator(".stats .lead h2").innerText(), /^RM [\d,]+$/);
  assert.equal(await page.locator(".threeway > div").count(), 4);
  await page.getByRole("button", { name: "Show table" }).click();
  assert.equal(await page.locator(".days tbody tr").count(), 23);
  await page.getByRole("button", { name: "Price a system" }).click();
  await page.waitForURL((u) => u.pathname.endsWith("/dist/build.html"));
  await page.context().close();
});

await check("the 3D view moves, and holds still when told to", async () => {
  const page = await open(browser);
  await twin(page);
  const first = await picture(page);
  await page.waitForTimeout(1500);
  assert.notEqual(await picture(page), first, "nothing moved");
  await page.getByRole("button", { name: "Animate equipment" }).click();
  await page.waitForTimeout(600);
  const still = await picture(page);
  await page.waitForTimeout(1200);
  assert.equal(await picture(page), still, "still moving after being stopped");
  await page.context().close();
});

await check("replaying changes the readings and the light", async () => {
  const page = await open(browser);
  await twin(page);
  const live = await page.locator(".readout").innerText();
  await earlier(page, 16);
  const night = await page.locator(".readout").innerText();
  assert.notEqual(night, live);
  assert.match(night, /Replay/);
  assert.match(night.replace(/\s+/g, " "), /Solar 0 kW/);
  assert.equal(await page.locator(".stage.night").count(), 1);
  await page.getByRole("button", { name: "Back to live" }).click();
  assert.equal(await page.locator(".stage.night").count(), 0);
  await page.context().close();
});

await check("the 2D plan moves inside and out", async () => {
  const page = await open(browser);
  await twin(page);
  await page.getByRole("button", { name: "2D", exact: true }).click();
  for (const view of ["Outside", "Inside"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
    await page.waitForTimeout(500);
    assert.ok((await animations(page)) > 5, `${view} plan is not animated`);
  }
  await page.context().close();
});

await check("reduced motion starts with everything still", async () => {
  const page = await open(browser, { reducedMotion: "reduce" });
  await twin(page);
  const still = await picture(page);
  await page.waitForTimeout(1200);
  assert.equal(await picture(page), still);
  await page.getByRole("button", { name: "2D", exact: true }).click();
  assert.equal(await animations(page), 0);
  await page.context().close();
});

await check("the what-if planner re-prices the month", async () => {
  const page = await open(browser);
  await go(page, "Demand & bill");
  const total = () => page.locator(".whatif h2").innerText();
  const before = await total();
  await page.locator(".whatif .chips label", { hasText: "Chiller" }).click();
  assert.notEqual(await total(), before);
  await page.getByRole("button", { name: "Clear" }).click();
  assert.equal(await total(), before);
  await page.context().close();
});

await browser.close();

await check("without WebGL the 2D plan takes over", async () => {
  const plain = await chromium.launch({ args: ["--disable-webgl", "--disable-3d-apis"] });
  const page = await open(plain);
  await twin(page);
  assert.equal(await page.locator("svg.plan").count(), 1);
  await plain.close();
});

await check("no errors in the browser console", async () => {
  assert.deepEqual([...new Set(errors.filter((e) => !/WebGL/i.test(e)))], []);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
