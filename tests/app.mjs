// Checks the customer app in a real browser: npm run app:test
import { createRequire } from "node:module";
import AxeBuilder from "axe-core";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

const { chromium } = createRequire(import.meta.url)("playwright");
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

const browser = await chromium.launch();
const errors = [];
const NOW = new Date("2026-12-28T06:30:00Z"); // 2.30 pm in Malaysia
// `login` asks for the sign-in screen: with nobody signed in, the demo opens by itself.
async function open({ who, login, lang = "en", now = NOW, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", serviceWorkers: "block", ...options });
  if (who) await context.addInitScript((w) => sessionStorage.getItem("seeded") || (localStorage.setItem("isolar.app.user", w), sessionStorage.setItem("seeded", "1")), who);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e}`));
  // The one warning is Playwright saying it blocked the offline copy, as asked.
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/blocked by Playwright|GL Driver Message/.test(m.text()) && errors.push(`${page.url()}: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.clock.setFixedTime(now);
  await page.goto(`${base}app/?lang=${lang}${login ? "&login" : ""}`);
  await page.locator("main").waitFor();
  return page;
}
const show = async (page, screen) => {
  await page.evaluate((s) => (location.hash = "/" + s), screen);
  await page.waitForFunction((s) => location.hash === "#/" + s, screen);
  await page.locator("main .title").waitFor();
  await page.waitForTimeout(60);
};
const text = (page, selector = "main") => page.locator(selector).first().innerText();
/** Opens one of the tabs on the EMS screen. */
const emsTab = (page, name) => page.getByRole("radio", { name, exact: true }).click();
const signOut = async (page) => {
  await page.getByRole("button", { name: "Your account" }).click();
  await page.locator(".account-menu").getByRole("button", { name: "Sign out" }).click();
};
const screens = ["overview", "irec", "ems", "factory", "energy", "roofs", "savings", "maintenance", "passport", "alerts", "settings", "settings/team", "settings/account", "report/monthly", "report/carbon"];
const accounts = ["home", "company", "office", "factory"];
const langs = ["en", "ms", "zh"];

await check("every language file has the same phrases and blanks, none empty", async () => {
  const sets = await Promise.all(langs.map(async (l) => JSON.parse(await readFile(`site/content/app.${l}.json`, "utf8"))));
  const keys = Object.keys(sets[0]);
  const blanks = (v) => (v.match(/\{\w+\}/g) ?? []).sort().join();
  for (const [i, set] of sets.entries()) {
    assert(Object.keys(set).sort().join() === [...keys].sort().join(), `${langs[i]} has different phrases`);
    for (const key of keys) {
      assert(set[key].trim(), `${langs[i]} ${key} is empty`);
      // The dates and sites a sentence fills in must survive translation.
      assert(blanks(set[key]) === blanks(sets[0][key]), `${langs[i]} ${key}: ${blanks(set[key])} is not ${blanks(sets[0][key])}`);
    }
  }
});

await check("the website's login links open the app in the same language", async () => {
  for (const [path, lang] of [["", "en"], ["ms/", "ms"], ["zh/", "zh"]]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(base + path);
    const all = await page.locator('a[href*="app/"]').evaluateAll((list) => list.map((a) => a.href));
    // The demo dashboard link also says which sample account to open.
    const links = all.filter((l) => !l.includes("demo="));
    const demos = all.filter((l) => l.includes("demo="));
    assert(demos.length >= 2 && demos.every((l) => new RegExp(`/app/\\?${lang === "en" ? "" : "lang=" + lang + "&"}demo=(home|factory)$`).test(l)), all.join(" "));
    assert(links.length >= 2, `${path}: ${links.length} links`);
    assert(links.every((l) => l === `${base}app/${lang === "en" ? "" : "?lang=" + lang}`), links.join(" "));
    // Straight into the sample account: no sign-in, no welcome, no password.
    await page.goto(links[0]);
    await page.locator(".who strong").waitFor();
    assert((await page.locator(".login-box").count()) === 0, `${path}: asked to sign in`);
    assert(await page.locator(".demo-tag").isVisible(), `${path}: not marked as a demo`);
    assert((await page.evaluate(() => document.documentElement.dataset.lang)) === lang, `${path}: wrong language`);
    await context.close();
  }
});

await check("sign in by phone: unknown number, wrong code, then in; stays in; sign out", async () => {
  const page = await open({ login: true });
  const submit = () => page.locator("form button[type=submit]").click();
  await page.getByLabel("Phone number").fill("011-111 1111");
  await submit();
  assert((await text(page, ".error")).includes("Tick the box"), "signed in without agreeing");
  await page.locator("input[name=agree]").check();
  await submit();
  assert((await text(page, ".error")).includes("don’t know this number"), "no message for an unknown number");
  await page.getByLabel("Phone number").fill("+60 12 000 0003");
  await submit();
  await page.getByLabel("6-digit code").fill("000000");
  await submit();
  assert((await text(page, ".error")).includes("not right"), "wrong code accepted");
  await page.getByLabel("6-digit code").fill("246810");
  await submit();
  await page.locator(".who strong").waitFor();
  assert((await text(page, ".who strong")) === "Senawang Food Factory", "wrong account");
  await page.reload();
  await page.locator(".who strong").waitFor();
  await signOut(page);
  await page.locator(".login-box").waitFor();
  // The next visit is the demo again, with nothing to fill in.
  await page.reload();
  await page.locator(".who strong").waitFor();
  assert((await text(page, ".who strong")) === "Aisyah Rahman", "not the sample home");
  await page.context().close();
});

await check("sign in by email, by account and password, by sample button and by invite link", async () => {
  const page = await open({ login: true });
  await page.getByRole("radio", { name: "Email" }).click();
  await page.getByLabel("Email address").fill("Company@Example.com");
  await page.locator("input[name=agree]").check();
  await page.locator("form button[type=submit]").click();
  await page.getByLabel("6-digit code").fill("246810");
  await page.locator("form button[type=submit]").click();
  assert((await text(page, ".who strong")) === "Teratai Hardware", "email");
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + "app/?lang=en&login");
  await page.getByRole("radio", { name: "i-Solar account" }).click();
  await page.locator("input[name=agree]").check();
  await page.getByLabel("Username").fill("home");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  assert((await page.locator(".error").count()) === 1, "wrong password accepted");
  await page.getByLabel("Password").fill("solar-demo");
  await page.getByRole("button", { name: "Sign in" }).click();
  assert((await text(page, ".who strong")) === "Aisyah Rahman", "account");
  // A link for another customer asks that customer to sign in.
  await page.goto(base + "app/?lang=en&invite=factory");
  assert((await text(page, ".code-note")).includes("012-000 0003"), "invite did not fill in the number");
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + "app/?lang=en&login");
  await page.getByRole("button", { name: "Factory", exact: true }).click();
  assert((await text(page, ".who strong")) === "Senawang Food Factory", "sample button");
  await page.context().close();
});

await check("every screen, three customers, three languages: no missing words, 320 to 1440 without sideways scroll", async () => {
  const bad = [];
  for (const who of accounts) {
    for (const lang of langs) {
      const page = await open({ who, lang });
      for (const screen of screens) {
        if (who === "home" && screen.startsWith("report")) continue;
        await show(page, screen);
        const words = await page.locator("body").innerText();
        const odd = words.match(/undefined|NaN|Infinity|\[object|\{\w+\}|\b(?:nav|ov|en|sv|pp|rp|mt|al|st|li|x|ch|tab|site)\.[a-z]{2,}/);
        if (odd) bad.push(`${who} ${lang} ${screen}: "${odd[0]}"`);
        for (const width of [320, 390, 768, 960, 1280, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          await page.waitForTimeout(40);
          const over = await page.evaluate(() => {
            const limit = document.documentElement.clientWidth;
            const out = [...document.querySelectorAll(".top > *, .tabs > *, main h1, main h2, main .card, main .button, main .pills, main dd, main .figure")]
              .filter((e) => e.offsetParent && (e.getBoundingClientRect().right > limit + 1 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && !e.matches(".who")))
              .map((e) => e.tagName + "." + e.className + " " + e.textContent.slice(0, 24));
            return document.documentElement.scrollWidth > limit ? ["page is wider than the screen", ...out] : out;
          });
          if (over.length) bad.push(`${who} ${lang} ${screen} at ${width}: ${over.slice(0, 2).join(", ")}`);
        }
      }
      await page.context().close();
    }
  }
  assert(!bad.length, `${bad.length} cases\n${bad.slice(0, 10).join("\n")}`);
});

await check("accessibility scan (axe): sign in and every screen, light and dark", async () => {
  const found = new Map();
  const scan = async (page, where) => {
    await page.addScriptTag({ content: AxeBuilder.source });
    const result = await page.evaluate(() => axe.run(document, { resultTypes: ["violations"] }));
    for (const v of result.violations) found.set(`${v.id} (${where})`, v.nodes[0].target.join(" "));
  };
  for (const colorScheme of ["light", "dark"]) {
    for (const width of [390, 1440]) {
      const signIn = await open({ login: true, colorScheme, viewport: { width, height: 900 } });
      await signIn.waitForTimeout(100);
      await scan(signIn, `sign in ${colorScheme} ${width}`);
      await signIn.context().close();
      for (const who of ["home", "office", "factory"]) {
        const page = await open({ who, colorScheme, viewport: { width, height: 900 } });
        for (const screen of screens) {
          if (who === "home" && screen.startsWith("report")) continue;
          await show(page, screen);
          await scan(page, `${who} ${screen} ${colorScheme} ${width}`);
        }
        await page.context().close();
      }
    }
  }
  assert(!found.size, [...found].slice(0, 10).map((f) => f.join(": ")).join("\n"));
});

await check("energy: day, week, month, year; one roof at a time; chart readable by keyboard and as a table", async () => {
  const page = await open({ who: "factory" });
  await show(page, "energy");
  const total = () => page.locator(".strip dd").first().innerText().then((v) => Number(v.replace(/[^\d.]/g, "")));
  const week = await total();
  const rows = () => page.locator(".chart .table tbody tr").count();
  assert((await rows()) === 7, "week is not seven rows");
  for (const [name, count] of [["Day", 24], ["Month", 30], ["Year", 7]]) {
    await page.getByRole("radio", { name, exact: true }).click();
    assert((await rows()) === count, `${name}: ${await rows()} rows`);
  }
  await page.getByRole("radio", { name: "Week", exact: true }).click();
  const parts = [];
  for (const roof of ["Roof A", "Roof B", "Roof C"]) {
    await page.getByRole("radio", { name: roof }).click();
    parts.push(await total());
  }
  assert(Math.abs(parts[0] + parts[1] + parts[2] - week) < week * 0.01, `${parts} does not add to ${week}`);
  assert((await page.locator(".legend").count()) === 0, "legend shown for one series");
  await page.getByRole("radio", { name: "All" }).click();
  await page.locator(".plot svg").focus();
  await page.keyboard.press("End");
  assert((await page.locator(".tip").innerText()).includes("kWh"), "no read-out from the keyboard");
  await page.context().close();
});

await check("maintenance: a date is required; booking is kept, first one free; cancel works", async () => {
  const page = await open({ who: "home" });
  await show(page, "maintenance");
  assert((await text(page)).includes("first maintenance visit is free"), "free visit not offered");
  await page.getByRole("button", { name: "Request this visit" }).click();
  assert((await page.locator(".error").count()) === 1, "no date accepted");
  await page.getByLabel("Date").fill("2026-12-28");
  await page.getByRole("button", { name: "Request this visit" }).click();
  assert((await page.locator(".error").count()) === 1, "today accepted");
  await page.getByLabel("Date").fill("2027-01-12");
  await page.getByRole("button", { name: "Request this visit" }).click();
  assert((await text(page, ".sent")).includes("12 Jan 2027"), "no confirmation");
  await page.reload();
  await page.locator(".list li").waitFor();
  assert((await text(page)).includes("This visit is paid"), "second visit still marked free");
  await page.getByRole("button", { name: "Cancel" }).click();
  assert((await page.locator(".list li").count()) === 0, "not cancelled");
  await page.context().close();
});

await check("savings: bill upload takes a PDF only, amount is compared, account number is shared with settings", async () => {
  const page = await open({ who: "home" });
  await show(page, "savings");
  const file = page.locator("input[type=file]");
  await file.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
  assert((await page.locator(".error").count()) === 1, "a text file was accepted");
  await file.setInputFiles({ name: "bill-nov.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(3000) });
  assert((await text(page, ".file")).includes("bill-nov.pdf"), "file not listed");
  await page.getByLabel("Amount on the bill").fill("900");
  assert((await text(page, ".verdict")).includes("higher than expected"), "high bill not flagged");
  await page.getByLabel("Amount on the bill").fill("300");
  assert((await text(page, ".verdict")).includes("in line"), "normal bill flagged");
  await page.getByLabel("TNB account number").fill("2200-1234-5678");
  await show(page, "settings/account");
  assert((await page.getByLabel("TNB account number").inputValue()) === "220012345678", "number not shared");
  await show(page, "savings");
  await page.getByRole("button", { name: "Remove this file" }).click();
  assert((await page.locator(".file").count()) === 0, "file not removed");
  await page.context().close();
});

await check("settings: WhatsApp numbers checked and used by notifications; switches remembered", async () => {
  const page = await open({ who: "company" });
  await show(page, "settings");
  await page.getByLabel("Add a number").fill("12345");
  await page.getByRole("button", { name: "Save" }).click();
  assert((await page.locator(".error").count()) === 1, "bad number accepted");
  await page.getByLabel("Add a number").fill("013-222 3344");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("switch", { name: "Monthly summary" }).uncheck();
  await show(page, "alerts");
  assert((await text(page)).includes("013-222 3344"), "new number not shown with notifications");
  const summary = page.locator(".alerts li", { hasText: "Monthly summary" });
  assert(!(await summary.innerText()).includes("sent to WhatsApp"), "switched-off notice says it was sent");
  await page.reload();
  await show(page, "settings");
  assert(!(await page.getByRole("switch", { name: "Monthly summary" }).isChecked()), "switch forgotten");
  await page.context().close();
});

await check("notifications: the count clears once read", async () => {
  const page = await open({ who: "factory" });
  assert((await text(page, ".bell b")) === "4", "no count");
  await show(page, "alerts");
  assert((await page.locator(".alerts li.new").count()) === 4, "new ones not marked");
  await page.locator(".bell b").waitFor({ state: "detached" });
  await page.context().close();
});

await check("phone: five tabs, the tabs inside them and the account button reach every screen", async () => {
  const page = await open({ who: "factory", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  assert((await page.locator(".tabs a span").allInnerTexts()).join() === "Overview,I-REC,EMS,Energy,Service", "tabs");
  const places = { "I-REC": ["I-REC", "Carbon report"], EMS: [], Energy: ["Energy", "Roofs", "Savings", "Monthly report"], Service: ["Maintenance", "Solar Passport"], Overview: [] };
  for (const [tab, inside] of Object.entries(places)) {
    await page.locator(".tabs a", { hasText: tab }).tap();
    await page.locator(".tabs a[aria-current=page]", { hasText: tab }).waitFor();
    for (const name of inside) {
      await page.locator(".sub a", { hasText: name }).tap();
      await page.locator(".sub a[aria-current=page]", { hasText: name }).waitFor();
    }
  }
  await page.locator(".bell").tap();
  await page.locator("main h1", { hasText: "Notifications" }).waitFor();
  await page.getByRole("button", { name: "Your account" }).tap();
  await page.locator(".account-menu a", { hasText: "Settings" }).tap();
  await page.locator(".account-menu").waitFor({ state: "detached" });
  for (const name of ["Team", "Account", "Alerts"]) {
    await page.locator(".sub a", { hasText: name }).tap();
    await page.locator(".sub a[aria-current=page]", { hasText: name }).waitFor();
  }
  await page.getByRole("button", { name: "Your account" }).tap();
  await page.keyboard.press("Escape");
  await page.locator(".account-menu").waitFor({ state: "detached" });
  await page.context().close();

  const home = await open({ who: "home", viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
  assert((await home.locator(".tabs a span").allInnerTexts()).join() === "Overview,I-REC,Energy,Service", "home tabs");
  await home.context().close();
});

await check("Sign out is in plain sight: the side menu on a computer, the account button on a phone", async () => {
  for (const [who, width] of [["home", 1440], ["factory", 1440], ["factory", 390], ["home", 320]]) {
    const page = await open({ who, viewport: { width, height: 800 } });
    if (width >= 960) assert(await page.locator(".side").getByRole("button", { name: "Sign out" }).isVisible(), "not in the side menu");
    await page.getByRole("button", { name: "Your account" }).click();
    const out = page.locator(".account-menu").getByRole("button", { name: "Sign out" });
    const box = await out.boundingBox();
    assert(box && box.x >= 0 && box.x + box.width <= width && box.y + box.height <= 800, `${width}: off the screen`);
    await out.click();
    await page.locator(".login-box").waitFor();
    await page.context().close();
  }
});

await check("I-REC: a price for each kWh, and what this customer's own solar comes to", async () => {
  const price = JSON.parse(await readFile("site/content/irec.json", "utf8"));
  const perKwh = (price.usdPerMwh * price.myrPerUsd) / 1000;
  const shown = "RM\u00a0" + perKwh.toFixed(3);
  for (const who of accounts) {
    const page = await open({ who });
    assert((await text(page, ".irec-small")).includes(shown), `${who}: no price on the first screen`);
    await show(page, "irec");
    assert((await text(page, ".irec-price")).includes(shown), `${who}: no price`);
    assert((await text(page)).includes("i-Solar does not issue I-RECs"), `${who}: does not say who issues them`);
    for (const row of await page.locator(".rows tbody tr").all()) {
      const [kwh, , money] = (await row.locator("td").allInnerTexts()).map((v) => Number(v.replace(/[^\d.]/g, "")));
      assert(Math.abs(kwh * perKwh - money) < 0.05, `${who}: ${kwh} kWh is not RM ${money}`);
    }
    await page.context().close();
  }
  // The website says the same price.
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(base + "index.html");
  assert((await page.locator(".irec-x").innerText()).includes(shown), "the website shows another price");
  await context.close();
});

await check("passport and reports print as clean documents (PDF)", async () => {
  const page = await open({ who: "factory", colorScheme: "dark" });
  for (const screen of ["passport", "report/monthly", "report/carbon"]) {
    await show(page, screen);
    await page.emulateMedia({ media: "print", colorScheme: "dark" });
    for (const hidden of [".side", ".top", ".print-bar"]) assert(!(await page.locator(hidden).isVisible()), `${screen}: ${hidden} would print`);
    assert(await page.locator(".paper").isVisible(), `${screen}: no document`);
    assert((await page.locator(".paper").evaluate((e) => getComputedStyle(e).backgroundColor)) === "rgb(255, 255, 255)", `${screen}: not on white`);
    const pdf = await page.pdf({ preferCSSPageSize: true });
    assert(pdf.length > 10_000, `${screen}: empty PDF`);
    await page.emulateMedia({ media: "screen" });
  }
  await page.context().close();
});

await check("language and light or dark are shared with the website", async () => {
  const page = await open({ who: "home" });
  await page.locator(".top .languages button", { hasText: "中文" }).click();
  await page.locator(".top button.icon-button").click();
  assert((await page.locator("main h1").innerText()) === "总览", "not in Chinese");
  await page.goto(base + "pricing/");
  assert((await page.evaluate(() => document.documentElement.dataset.theme)) === "dark", "website did not follow the theme");
  assert((await page.evaluate(() => localStorage.getItem("isolar.lang"))) === "zh", "language not saved for the website");
  await page.context().close();
});

await check("the figures make sense at any hour, including just after midnight", async () => {
  for (const [now, word] of [["2026-12-27T16:20:00Z", "yesterday"], ["2026-12-28T00:10:00Z", "yesterday"], ["2026-12-28T13:00:00Z", "today"], ["2027-01-01T04:00:00Z", "today"]]) {
    const page = await open({ who: "factory", now: new Date(now) });
    const stat = await text(page, ".big-stat");
    assert(stat.toLowerCase().includes("generated " + word), `${now}: ${stat.replace(/\n/g, " ")}`);
    assert(!/NaN|Infinity/.test(await text(page)), `${now}: broken figure`);
    await show(page, "savings");
    assert(!/NaN|Infinity/.test(await text(page)), `${now}: broken savings`);
    await page.context().close();
  }
});

await check("can be added to the home screen, and opens with no signal", async () => {
  const manifest = JSON.parse(await readFile("dist-site/app/manifest.webmanifest", "utf8"));
  assert(manifest.display === "standalone" && manifest.start_url === "./", "manifest");
  for (const icon of manifest.icons) {
    const png = await readFile("dist-site/app/" + icon.src);
    assert(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}` === icon.sizes, `${icon.src} is the wrong size`);
  }
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(base + "app/?lang=en");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.locator(".who strong").waitFor();
  const cdp = await context.newCDPSession(page);
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  assert(!installabilityErrors.filter((e) => e.errorId !== "in-incognito").length, JSON.stringify(installabilityErrors));
  await context.setOffline(true);
  await page.reload();
  await page.locator(".who strong").waitFor();
  const loaded = await page.evaluate(() => document.fonts.ready.then(() => [...document.fonts].filter((f) => f.status === "loaded").length));
  assert(loaded >= 1, "font missing offline");
  await context.close();
});

// ---------- the staff side ----------

const staffOf = async (who, lang = "en", options = {}) => {
  const page = await open({ lang, ...options });
  await page.goto(`${base}app/?staff&lang=${lang}`);
  await page.locator(".people button").nth(["owner", "sales", "tech1", "tech2", "support"].indexOf(who)).click();
  await page.locator(".who").waitFor();
  return page;
};
const nav = (page) => page.locator(".side nav a span").allInnerTexts();
/** A second person, in another tab of the same browser. */
const another = async (page, who) => {
  const tab = await page.context().newPage();
  tab.on("pageerror", (e) => errors.push(`${tab.url()}: ${e}`));
  tab.on("console", (m) => ["error", "warning"].includes(m.type()) && !/blocked by Playwright|GL Driver Message/.test(m.text()) && errors.push(`${tab.url()}: ${m.text()}`));
  await tab.clock.setFixedTime(NOW);
  await tab.goto(`${base}app/?staff&lang=en`);
  await tab.getByLabel("Username").fill(who);
  await tab.getByLabel("Password").fill("solar-demo");
  await tab.locator("form button[type=submit]").click();
  await tab.locator(".who").waitFor();
  return tab;
};

await check("staff: a wrong password is refused; each role gets only its own screens", async () => {
  const page = await open({ login: true });
  await page.getByRole("radio", { name: "i-Solar team" }).click();
  await page.getByLabel("Username").fill("owner");
  await page.getByLabel("Password").fill("nope");
  await page.locator("form button[type=submit]").click();
  assert((await text(page, ".error")).includes("not right"), "a wrong password got in");
  const wanted = {
    owner: "Today,Attendance,Customers,Systems,Team",
    sales: "Today,Attendance,Customers,EMS 3D",
    tech1: "Today,Attendance,My jobs",
    support: "Today,Attendance,Customers,Systems",
  };
  for (const [who, list] of Object.entries(wanted)) {
    const tab = await another(page, who);
    assert((await nav(tab)).join() === list, `${who}: ${await nav(tab)}`);
    // An address they may not open shows their first screen instead.
    if (who !== "owner") {
      await tab.evaluate(() => (location.hash = "/team"));
      await tab.waitForTimeout(100);
      assert((await text(tab, "main h1")) === "Today", `${who} opened Team`);
    }
    await tab.close();
  }
});

await check("staff: check in and out, with the job's address, a late flag and a forgotten day", async () => {
  const page = await staffOf("tech1", "en", { viewport: { width: 390, height: 844 } });
  assert((await page.locator(".tabs a").count()) <= 5, "more than five places in the menu");
  const card = page.locator(".checkin");
  assert((await card.locator(".state").innerText()) === "Not checked in yet", "already checked in");
  assert((await card.locator("select option").count()) === 2, "not today's job and the office");
  assert((await card.locator(".forgot").count()) === 1, "no reminder about the day left open");
  await card.locator(".forgot input").fill("17:45");
  await card.getByRole("button", { name: "Save time" }).click();
  assert((await card.locator(".forgot").count()) === 0, "the reminder stayed");
  await card.getByRole("button", { name: "Check in" }).click();
  assert((await card.locator(".state").innerText()).startsWith("Checked in at"), "not checked in");
  assert((await card.innerText()).includes("Location: Nurul Huda, Port Dickson"), "no job address");
  assert((await card.locator(".timer").innerText()) === "0:00:00", "no timer");
  await page.reload();
  await card.getByRole("button", { name: "Check out" }).click();
  assert((await card.locator(".state").innerText()).startsWith("Checked out at"), "not checked out");
  await show(page, "attendance");
  const mine = await page.locator("table.mine tbody tr").allInnerTexts();
  assert(mine[0].startsWith("28 Dec") && mine[1].includes("5:45 pm"), `today first, then the day just saved: ${mine.slice(0, 2)}`);
  assert((await page.locator("table.team").count()) === 0, "an installer sees the whole team");
  await page.context().close();

  const owner = await staffOf("owner");
  await show(owner, "attendance");
  const row = (name) => owner.locator("table.team tbody tr", { hasText: name });
  assert((await owner.locator("table.team tbody tr").count()) === 5, "not all the staff");
  assert((await row("Ong Mei Ling").innerText()).includes("On leave"), "no leave");
  assert((await row("Amir Hamzah").innerText()).includes("Late"), "9:14 is not late at 9:00");
  await owner.getByLabel("Work starts at").fill("09:30");
  assert(!(await row("Amir Hamzah").innerText()).includes("Late"), "9:14 is late at 9:30");
  await owner.getByLabel("Staff").selectOption("sales");
  assert((await owner.locator("table.team tbody tr").count()) === 1, "the staff filter does nothing");
  const [file] = await Promise.all([owner.waitForEvent("download"), owner.getByRole("button", { name: "Export CSV" }).click()]);
  const csv = await readFile(await file.path(), "utf8");
  assert(file.suggestedFilename().endsWith(".csv") && csv.includes('"Daniel Tan","Sales","Checked in"'), csv);
  await owner.context().close();
});

await check("staff: two people on two tabs see each other's work, and who did it", async () => {
  const owner = await staffOf("owner");
  const tech = await another(owner, "tech1");
  await show(tech, "bookings");
  const mine = () => tech.locator(".card", { hasText: "My jobs" }).locator(".jobs li").count();
  const before = await mine();
  await show(owner, "bookings");
  const job = owner.locator(".card", { hasText: "All upcoming" }).locator(".jobs li", { hasText: "Lim Kah Seng" });
  await job.locator("select").selectOption("tech1");
  await job.getByRole("button", { name: "Confirm" }).click();
  await tech.waitForFunction((n) => document.querySelectorAll("main .jobs li").length > n, before);
  assert((await mine()) === before + 1, "the installer did not get the job");
  assert(!(await text(tech)).includes("Pilah Printing"), "the installer sees someone else's job");
  assert((await tech.locator(".jobs select").count()) === 0, "an installer can reassign jobs");
  await show(owner, "today");
  assert(/Farah Aziz confirmed a visit for Lim Kah Seng/.test(await text(owner)), "not in recent changes");
  assert((await owner.evaluate(() => sessionStorage.getItem("isolar.staff.user"))) === "owner", "the second sign-in replaced the first");
});

await check("staff: quotations move along; a won one becomes an account that can sign in", async () => {
  const page = await staffOf("sales");
  await show(page, "quotes");
  const card = page.locator(".card", { hasText: "Chong Li Ying" });
  await card.getByLabel("Status").selectOption("won");
  await card.getByRole("link", { name: "Create account" }).click();
  assert((await page.getByLabel("Name").inputValue()) === "Chong Li Ying", "name not carried over");
  await page.getByLabel("System size (kWp)").fill("4.8");
  await page.getByRole("button", { name: "Create account" }).click();
  const message = await text(page, ".invite pre");
  const link = message.match(/http\S+/)[0];
  const user = message.match(/Username: (\S+)/)[1], password = message.match(/Password: (\S+)/)[1];
  assert(link.includes("invite=" + user), link);
  const wa = await page.getByRole("link", { name: "Send on WhatsApp" }).getAttribute("href");
  assert(wa.startsWith("https://wa.me/60120000031?text="), wa);
  assert(password.length === 8, "weak temporary password");
  await show(page, "quotes");
  assert((await card.getByRole("link", { name: "Create account" }).count()) === 0, "a second account can be made");
  await page.context().close();
});

await check("staff: the new customer's link signs them in to an honest waiting page", async () => {
  const page = await staffOf("owner");
  await show(page, "customers");
  await page.getByRole("link", { name: "New customer" }).click();
  await page.locator("form button[type=submit]").click();
  assert((await text(page, ".error")).includes("name and the area"), "an empty form was accepted");
  await page.getByLabel("Name").fill("Test Person");
  await page.getByLabel("Phone number").fill("012-000 0099");
  await page.getByLabel("Area").fill("Seremban");
  await page.locator("form button[type=submit]").click();
  const message = await text(page, ".invite pre");
  const link = message.match(/http\S+/)[0];
  const password = message.match(/Password: (\S+)/)[1];
  await page.evaluate(() => sessionStorage.removeItem("isolar.staff.user"));
  await page.goto(link);
  await page.getByLabel("Username").waitFor();
  assert(await page.getByRole("radio", { name: "i-Solar account" }).isChecked(), "the link did not open the password tab");
  await page.locator("input[name=agree]").check();
  await page.getByLabel("Username").fill("testperson");
  await page.getByLabel("Password").fill(password);
  await page.locator("form button[type=submit]").click();
  await page.locator(".waiting").waitFor();
  assert((await text(page, ".waiting")).includes("not switched on yet"), "no waiting page");
});

await check("staff: a customer's booking arrives, and the confirmation goes back to them", async () => {
  const customer = await open({ who: "home" });
  await show(customer, "maintenance");
  await customer.locator('input[type="date"]').fill("2027-01-08");
  await customer.locator("form button[type=submit]").click();
  const staff = await another(customer, "support");
  await show(staff, "bookings");
  const job = staff.locator(".card", { hasText: "All upcoming" }).locator(".jobs li", { hasText: "8 Jan" });
  assert((await job.innerText()).includes("Aisyah Rahman"), "booking did not arrive");
  await job.getByRole("button", { name: "Confirm" }).click();
  await customer.waitForFunction(() => document.querySelector("main").innerText.includes("Confirmed"));
  // Someone already signed in as a customer still reaches the staff door.
  await customer.goto(`${base}app/?staff&lang=en`);
  await customer.getByRole("heading", { name: "Staff login" }).waitFor();
});

await check("staff: visits they book reach the customer, a finished one joins the history, a cancelled one is noted", async () => {
  const staff = await staffOf("support");
  await show(staff, "bookings");
  const form = staff.locator(".card", { hasText: "New visit" });
  await form.getByLabel("Customer").selectOption("home");
  await form.getByLabel("Date").fill("2027-01-12");
  await form.locator("button[type=submit]").click();
  const customer = await staff.context().newPage();
  await customer.clock.setFixedTime(NOW);
  await customer.goto(`${base}app/?lang=en`);
  await customer.evaluate(() => (location.hash = "/maintenance"));
  await customer.waitForFunction(() => document.querySelector("main")?.innerText.includes("12 Jan 2027"));
  // The customer's own request, then taken back.
  await customer.locator('input[type="date"]').fill("2027-01-20");
  await customer.locator("form button[type=submit]").click();
  await customer.getByRole("button", { name: "Cancel" }).click();
  await show(staff, "today");
  assert((await text(staff)).includes("Aisyah Rahman cancelled their visit"), "the cancellation is not in recent changes");
  await staff.context().close();
});

await check("staff: no second account for the same phone; a finished installation switches the system on", async () => {
  const page = await staffOf("owner");
  await show(page, "quotes");
  await page.locator(".card", { hasText: "Lim Kah Seng" }).getByRole("link", { name: "Create account" }).click();
  await page.getByLabel("System size (kWp)").fill("7,2");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.locator(".invite").waitFor();
  await show(page, "customers");
  assert((await page.locator(".records li", { hasText: "Lim Kah Seng" }).count()) === 1, "listed twice");
  assert((await page.locator(".records li", { hasText: "Lim Kah Seng" }).innerText()).includes("7.2 kWp"), "a comma size was misread");
  await page.getByLabel("Search name or phone").fill("0120000027");
  assert((await page.locator(".records li").count()) === 1, "not found by phone number");
  await page.getByRole("link", { name: "New customer" }).click();
  const fresh = page.locator(".card", { has: page.locator("form") });
  await fresh.getByLabel("Area").waitFor();
  await fresh.getByLabel("Name", { exact: true }).fill("Someone Else");
  await fresh.getByLabel("Phone number").fill("012 000 0027");
  await fresh.getByLabel("Area").fill("Seremban");
  await fresh.locator("button[type=submit]").click();
  const said = await text(page, ".error");
  assert(said.includes("already has an account"), "a second account was not refused: " + said);
  await show(page, "bookings");
  const form = page.locator(".card", { hasText: "New visit" });
  await form.getByLabel("Customer").selectOption("limkahseng");
  await form.getByLabel("Service").selectOption("install");
  await form.getByLabel("Date").fill(await form.getByLabel("Date").getAttribute("min"));
  await form.locator("button[type=submit]").click();
  const job = page.locator(".jobs li", { hasText: "Installation" }).filter({ hasText: "Lim Kah Seng" }).first();
  await job.getByRole("button", { name: "Mark done" }).click();
  await show(page, "customers");
  assert((await page.locator(".records li", { hasText: "Lim Kah Seng" }).innerText()).includes("Active"), "still installing");
  await page.context().close();
});

await check("staff: website form entries reach the quotation inbox on this device", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", serviceWorkers: "block" });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e}`));
  await page.goto(base + "quote/?type=home&bill=520");
  await page.waitForFunction(() => "ready" in document.documentElement.dataset);
  await page.fill("#f-name", "Web Visitor");
  await page.fill("#f-phone", "012-000 0077");
  await page.fill("#f-area", "Seremban 2");
  await page.selectOption("#f-roof", "q.roof.clay");
  await page.check('input[name="consent"]');
  await page.locator(".form button[type=submit]").click();
  await page.goto(`${base}app/?staff&lang=en`);
  await page.locator(".people button").nth(1).click();
  await show(page, "quotes");
  const card = page.locator(".card", { hasText: "Web Visitor" });
  const words = await card.innerText();
  assert(/RM\s520/.test(words) && words.includes("From the website"), words);
  await context.close();
});

await check("staff: the language can be changed on a phone", async () => {
  const page = await staffOf("tech1", "en", { viewport: { width: 320, height: 700 } });
  await page.locator('.top button[lang="ms-MY"], .top button[title="Bahasa Melayu"]').first().click();
  await page.waitForFunction(() => document.documentElement.dataset.lang === "ms");
  assert((await text(page, "main h1")) === "Hari ini", "not in Malay");
  await page.context().close();
});

await check("staff: the owner adds, changes and removes people, but never themselves", async () => {
  const page = await staffOf("owner");
  await show(page, "team");
  await page.getByLabel("Name").fill("Kamal");
  await page.locator("form button[type=submit]").click();
  assert((await text(page, ".verdict")).includes("sign in with kamal"), "no sign-in details shown");
  const tab = await another(page, "kamal");
  assert((await nav(tab)).join() === "Today,Attendance,Customers,EMS 3D", "new person has the wrong screens");
  await page.getByLabel("Role: Kamal").selectOption("support");
  await tab.waitForFunction(() => document.querySelector(".side nav").innerText.includes("Systems"));
  await page.getByRole("button", { name: "Remove Kamal" }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await tab.locator(".login-box").waitFor();
  assert(await page.getByLabel("Role: Farah Aziz").isDisabled(), "the owner can demote themselves");
  assert((await page.getByRole("button", { name: "Remove Farah Aziz" }).count()) === 0, "the owner can remove themselves");
});

await check("staff: customers can be searched and filtered; alerts can be handled and reopened", async () => {
  const page = await staffOf("support");
  await show(page, "customers");
  const rows = () => page.locator(".records li").count();
  assert((await rows()) === 12, `${await rows()} customers`);
  await page.getByLabel("Type").selectOption("Factory");
  assert((await rows()) === 2, "type filter");
  await page.getByLabel("Area").selectOption("Nilai");
  assert((await rows()) === 1, "area filter");
  await page.getByLabel("Type").selectOption("");
  await page.getByLabel("Area").selectOption("");
  await page.getByLabel("Status").selectOption("quoted");
  assert((await rows()) === 2, "status filter");
  await page.getByLabel("Status").selectOption("");
  await page.getByLabel("EMS").selectOption("on");
  assert((await rows()) === 3, "EMS on filter");
  await page.getByLabel("EMS").selectOption("");
  await page.getByLabel("Search name or phone").fill("teratai");
  assert((await rows()) === 1, "search");
  await show(page, "alerts");
  const open_ = () => page.locator(".card", { hasText: "Open alerts" }).locator(".alerts li").count();
  const n = await open_();
  await page.getByRole("button", { name: "Mark handled" }).first().click();
  assert((await open_()) === n - 1, "not handled");
  await page.getByRole("button", { name: "Reopen" }).click();
  assert((await open_()) === n, "not reopened");
});

await check("staff: every screen and role, three languages: no missing words, 320 to 1440 without sideways scroll, axe light and dark", async () => {
  const problems = [];
  const views = { owner: ["today", "attendance", "customers", "customers/home", "customers/new", "quotes", "bookings", "alerts", "factory", "team"], sales: ["today"], tech1: ["today", "attendance", "bookings", "factory"], support: ["today"] };
  for (const lang of langs) {
    for (const [who, list] of Object.entries(views)) {
      const page = await staffOf(who, lang);
      for (const screen of list) {
        await show(page, screen);
        for (const width of [320, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          await page.waitForTimeout(40);
          const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (over > 0) problems.push(`${lang} ${who} ${screen} ${width}: ${over}px wide`);
        }
        const bad = (await page.locator("body").innerText()).match(/\bsf\.[\w.]+|\bundefined\b|\bNaN\b|\{\w+\}(?!\n)/g);
        if (bad && !screen.startsWith("customers/home")) problems.push(`${lang} ${who} ${screen}: ${bad.join()}`);
        if (lang === "en" && (who === "owner" || screen === "bookings")) {
          await page.addScriptTag({ content: AxeBuilder.source });
          for (const theme of ["light", "dark"]) {
            await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
            await page.waitForTimeout(350);
            for (const width of [390, 1440]) {
              await page.setViewportSize({ width, height: 800 });
              const found = await page.evaluate(() => axe.run(document).then((r) => r.violations.map((v) => `${v.id} ${v.nodes[0].target}`)));
              problems.push(...found.map((f) => `${theme} ${width} ${who} ${screen}: ${f}`));
            }
          }
          await page.evaluate(() => delete document.documentElement.dataset.theme);
        }
      }
      await page.context().close();
    }
  }
  assert(!problems.length, problems.join("\n"));
});

await check("EMS 3D: inside the app for company and factory accounts and every staff role, not for homes", async () => {
  const plant = async (page) => {
    await show(page, "factory");
    const frame = page.frameLocator(".plant iframe");
    await frame.locator("canvas").first().waitFor({ timeout: 20000 });
    // The whole dashboard is the tab: its pages in a row, and no second side menu or demo profile.
    assert(!(await frame.locator("body > #root nav .brand").isVisible()), "the dashboard's own side menu shows inside the app");
    assert(!(await frame.locator("body > #root nav .profile").isVisible()), "the demo profile shows inside the app");
    assert(await frame.getByRole("button", { name: "Factory B" }).isVisible(), "no factory switch");
    assert((await frame.locator("html").getAttribute("data-theme")) === "light", "not the app's colours");
    assert((await page.getByRole("link", { name: "Open the full dashboard" }).count()) === 0, "the dashboard is still behind a link");
    const size = () => page.locator(".plant iframe").evaluate((e) => e.getBoundingClientRect().height);
    const tabs = frame.locator("body > #root nav > button:visible");
    assert((await tabs.count()) >= 9, "not every page of the dashboard is offered");
    for (const name of ["Solar & savings", "Demand & bill", "Semiconductor plant", "Equipment", "Alerts", "Overview"]) {
      await tabs.filter({ hasText: name }).click();
      await frame.locator("h1", { hasText: name }).waitFor();
      assert((await size()) > 200, `${name} has no height`);
    }
    assert((await frame.locator("body").evaluate((b) => b.scrollWidth - b.clientWidth)) <= 0, "the dashboard scrolls sideways");
  };
  const factory = await open({ who: "factory", colorScheme: "light" });
  await plant(factory);
  const home = await open({ who: "home" });
  assert(!(await nav(home)).includes("EMS 3D"), "a home account is offered the plant");
  await home.evaluate(() => (location.hash = "/factory"));
  await home.waitForTimeout(200);
  assert((await home.locator(".plant").count()) === 0, "a home account can open the plant");
  const company = await open({ who: "company", colorScheme: "light" });
  await plant(company);
  const office = await open({ who: "office" });
  await show(office, "factory");
  await office.getByRole("heading", { name: "EMS not active" }).waitFor();
  assert((await office.locator(".plant").count()) === 0, "an account without EMS can open EMS 3D");
  await company.context().close();
  await office.context().close();
  const tech = await staffOf("support", "en", { colorScheme: "light" });
  await plant(tech);
  // Narrow phones: the frame fits, and the screen is still reachable.
  for (const width of [320, 390]) {
    await factory.setViewportSize({ width, height: 800 });
    await factory.waitForTimeout(100);
    assert((await factory.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${width}px scrolls sideways`);
  }
  await show(factory, "ems");
  assert((await factory.locator(".plant").count()) === 0, "the 3D view loads before its tab is opened");
  await emsTab(factory, "3D view");
  await factory.locator(".plant iframe").waitFor();
  await factory.context().close();
  await home.context().close();
  await tech.context().close();
});

await check("EMS: a change is confirmed first, says Applied, is logged and is kept", async () => {
  const page = await open({ who: "factory" });
  await show(page, "ems");
  const inverter = page.getByRole("switch", { name: "Inverter 2 at Roof A", exact: true });
  const solar = async () => {
    await emsTab(page, "Live");
    const now = await page.locator(".grid.ems .big-stat.sky .figure").innerText();
    await emsTab(page, "Controls");
    return now;
  };
  const before = await solar();
  await inverter.click();
  assert((await text(page, "dialog")).includes("Turn off Inverter 2 at Roof A?"), "no confirm box");
  await page.getByRole("button", { name: "Cancel" }).click();
  assert(await inverter.isChecked(), "switched off without a yes");
  assert(await inverter.evaluate((e) => e === document.activeElement), "focus did not return to the switch");
  await inverter.click();
  await page.getByRole("button", { name: "Turn off" }).click();
  assert((await text(page, ".toast")).includes("Applied"), "no Applied message");
  assert(!(await inverter.isChecked()), "still on");
  assert((await solar()) !== before, "the live figure did not change");
  await emsTab(page, "Rules and log");
  assert((await text(page, ".log")).includes("Ravi Kumar · turned off Inverter 2, Roof A"), await text(page, ".log"));
  await emsTab(page, "Controls");
  await page.getByRole("radio", { name: "Time-of-use" }).click();
  await page.locator(".card", { hasText: "Battery mode" }).getByRole("button", { name: "Apply" }).click();
  await page.locator("dialog").getByRole("button", { name: "Apply" }).click();
  await page.getByRole("button", { name: "Start charging" }).click();
  await page.locator("dialog").getByRole("button", { name: "Start charging" }).click();
  await page.reload();
  await show(page, "ems");
  await emsTab(page, "Rules and log");
  assert((await page.locator(".log li").count()) === 3, "three changes, three lines");
  await emsTab(page, "Controls");
  assert(!(await inverter.isChecked()), "not kept after a reload");
  assert(await page.getByRole("radio", { name: "Time-of-use" }).isChecked(), "battery mode not kept");
  await page.getByRole("radio", { name: "Roof B" }).click();
  assert((await page.locator(".inverters > li").count()) === 3, "one roof shows its own inverters");
  await page.context().close();
});
await check("EMS: viewers can look but not change; home and non-subscribers see why not", async () => {
  const viewer = await open({ who: "factory" });
  await show(viewer, "ems");
  await viewer.getByLabel("Demo: view as").selectOption("m4");
  await emsTab(viewer, "Controls");
  assert(await viewer.getByRole("switch", { name: "Inverter 1 at Roof A", exact: true }).isDisabled(), "a viewer can switch");
  assert(await viewer.getByRole("button", { name: "Start charging" }).isDisabled(), "a viewer can charge");
  assert((await text(viewer)).includes("Ask your admin to change this"), "no reason given");
  await viewer.context().close();

  const home = await open({ who: "home" });
  assert(!(await nav(home)).includes("EMS"), "a home account is offered EMS");
  await home.evaluate(() => (location.hash = "/ems"));
  await home.getByText("EMS is available for company and factory systems.").waitFor();
  assert((await home.getByRole("link", { name: "Contact i-Solar" }).count()) === 1, "no way to ask");
  assert((await home.getByRole("switch").count()) === 0, "a home account got controls");
  await home.context().close();

  const office = await open({ who: "office" });
  await show(office, "ems");
  assert((await text(office)).includes("EMS not active"), "no notice");
  assert((await office.getByRole("switch").count()) === 0, "controls without EMS");
  const trial = await office.getByRole("link", { name: "1 month free trial" }).getAttribute("href");
  await office.goto(new URL(trial, office.url()).href);
  assert(await office.locator("input[name=ems]").isChecked(), "EMS not ticked on the quotation form");
  await office.context().close();
});
await check("EMS: staff open it from the record; sales can only look; a team member signs in as themselves", async () => {
  const support = await staffOf("support");
  await show(support, "customers/factory");
  await support.getByRole("link", { name: "Open EMS" }).click();
  await emsTab(support, "Controls");
  await support.getByRole("switch", { name: "Inverter 1 at Roof B", exact: true }).click();
  await support.getByRole("button", { name: "Turn off" }).click();
  await emsTab(support, "Rules and log");
  assert((await text(support, ".log")).includes("Ong Mei Ling (i-Solar)"), "the log does not say who");
  await show(support, "customers/c6/ems");
  await emsTab(support, "Controls");
  assert((await support.locator(".inverters > li").count()) === 5, "a customer without a sample has no system");
  await support.context().close();
  const sales = await staffOf("sales");
  await show(sales, "customers/factory/ems");
  await emsTab(sales, "Controls");
  assert(await sales.getByRole("switch", { name: "Inverter 1 at Roof A", exact: true }).isDisabled(), "sales can switch");
  await show(sales, "customers/home/ems");
  assert((await sales.locator(".grid.ems").count()) === 0, "EMS on a home system");
  await sales.context().close();

  const admin = await open({ login: true });
  await admin.locator("input[name=agree]").check();
  await admin.getByLabel("Phone number").fill("012-000 0063");
  await admin.getByRole("button", { name: "Send me a code" }).click();
  await admin.getByLabel("6-digit code").fill("246810");
  await admin.getByRole("button", { name: "Sign in" }).click();
  await admin.locator("main .title").waitFor();
  await show(admin, "ems");
  await emsTab(admin, "Controls");
  assert(await admin.getByRole("switch", { name: "Inverter 1 at Roof A", exact: true }).isDisabled(), "the viewer's number signed in as someone else");
  await show(admin, "settings/team");
  assert((await text(admin)).includes("Only the owner can add or remove people"), "a viewer can manage people");
  await admin.context().close();
});
await check("team: the owner adds and removes people", async () => {
  const page = await open({ who: "company" });
  await show(page, "settings/team");
  const card = page.locator(".card", { hasText: "The owner can change everything" });
  await card.getByLabel("Name").fill("Devi");
  await card.getByLabel("Phone number").fill("012-000 0002");
  await card.getByRole("button", { name: "Add person" }).click();
  assert((await text(page, ".error")).includes("already on the team"), "the same number twice");
  await card.getByLabel("Phone number").fill("012-000 0077");
  await card.getByRole("button", { name: "Add person" }).click();
  assert((await card.locator(".team li").count()) === 5, "not added");
  await card.getByRole("button", { name: "Remove Devi" }).click();
  assert((await card.locator(".team li").count()) === 5, "removed without asking");
  await card.getByRole("button", { name: "Yes, remove" }).click();
  assert((await card.locator(".team li").count()) === 4, "not removed");
  await page.context().close();
});

await check("the sign-in page fits a phone in every language", async () => {
  for (const lang of langs) {
    const page = await open({ login: true, lang, viewport: { width: 390, height: 844 } });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    const box = await page.locator("form button[type=submit]").boundingBox();
    assert(wide <= 390 && box.x + box.width <= 390, `${lang}: ${wide}px wide, button ends at ${box.x + box.width}`);
    await page.context().close();
  }
});

await check("one WhatsApp list and one battery; a switched-off roof shows everywhere; viewers only look", async () => {
  const page = await open({ who: "factory" });
  await show(page, "settings");
  await page.getByRole("button", { name: "Remove 012-000 0023" }).click();
  await show(page, "ems");
  await emsTab(page, "Rules and log");
  const rules = page.locator(".card", { hasText: "Alert rules" });
  assert(!(await rules.getByRole("switch", { name: /012-000 0023/ }).isChecked()), "a removed number still gets alerts");
  await emsTab(page, "Controls");
  const level = () => page.locator(".card", { hasText: "Battery mode" }).locator(".mid").innerText();
  const before = await level();
  await page.getByLabel(/Keep in reserve|reserve/i).fill("100");
  await page.locator(".card", { hasText: "Battery mode" }).getByRole("button", { name: "Apply" }).click();
  await page.locator("dialog").getByRole("button", { name: "Apply" }).click();
  assert((await level()) === before, `the battery jumped from ${before} to ${await level()}`);
  for (const n of [1, 2, 3]) {
    const one = page.getByRole("switch", { name: `Inverter ${n} at Roof A`, exact: true });
    if (!(await one.count())) continue;
    await one.click();
    await page.getByRole("button", { name: "Turn off" }).click();
  }
  const first = page.locator(".inverters > li").first();
  await first.locator("summary").click();
  assert(await first.locator("details input").first().isDisabled(), "a string of a switched-off inverter can be switched");
  await show(page, "overview");
  assert((await text(page)).includes("Switched off: Roof A"), "the overview says nothing");
  assert((await text(page)).includes(before), "the overview shows another battery level");
  await show(page, "ems");
  await page.getByLabel("Demo: view as").selectOption("m4");
  await show(page, "settings");
  assert((await page.locator(".numbers button").count()) === 0 && (await page.locator(".card form.inline").count()) === 0, "a viewer can change the numbers");
  await show(page, "maintenance");
  assert(await page.locator("main form button[type=submit]").isDisabled(), "a viewer can book a visit");
  await page.context().close();
});

await check("staff: edit a customer, change and cancel a visit, warned about booking twice", async () => {
  const page = await staffOf("owner");
  await show(page, "customers/factory");
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByLabel("Street address").fill("7 Jalan Sample");
  await page.getByLabel("System size (kWp)").fill("abc");
  await page.getByRole("button", { name: "Save" }).click();
  assert((await text(page, ".error")).includes("must be a number"), "a size of abc was saved");
  await page.getByLabel("System size (kWp)").fill("420");
  await page.getByRole("button", { name: "Save" }).click();
  assert((await text(page)).includes("7 Jalan Sample"), "the address is not shown");
  await show(page, "bookings");
  const form = page.locator(".card", { hasText: "New visit" });
  const book = async () => {
    await form.getByLabel("Customer").selectOption("home");
    await form.getByLabel("Date").fill("2027-01-12");
    await form.locator("button[type=submit]").click();
  };
  await book();
  assert((await form.innerText()).includes("Booked Aisyah Rahman"), "nothing says it was booked");
  await book();
  assert((await form.innerText()).includes("already booked"), "no warning for the same visit twice");
  const upcoming = page.locator(".card", { hasText: "All upcoming" });
  const job = (day) => upcoming.locator(".jobs li", { hasText: day }).filter({ hasText: "Aisyah Rahman" });
  await job("12 Jan").getByRole("button", { name: "Change date" }).click();
  await job("12 Jan").getByLabel("Date").fill("2027-01-14");
  await job("12 Jan").getByRole("button", { name: "Save new date" }).click();
  assert((await job("14 Jan").count()) === 1, "not moved");
  await job("14 Jan").getByRole("button", { name: "Cancel visit" }).click();
  await job("14 Jan").getByRole("button", { name: "Yes, cancel this visit" }).click();
  assert((await job("14 Jan").count()) === 0, "not cancelled");
  await page.context().close();
});

await check("no errors in the browser console", async () => {
  assert(!errors.length, errors.slice(0, 6).join("\n"));
});

await browser.close();
server.kill();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
