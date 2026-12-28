// The staff page on a real database: each person in a browser of their own, as
// on separate phones. Needs `npm run db:start` (Docker) and `npm run site`.
//   npm run server:test    wipes the LOCAL database first; never touches a real one
import { createRequire } from "node:module";
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const supabase = (...args) => execFileSync("node_modules/.bin/supabase", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const status = JSON.parse(supabase("status", "-o", "json"));
const API = status.API_URL, KEY = status.PUBLISHABLE_KEY, SECRET = status.SERVICE_ROLE_KEY;
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(API)) throw new Error("refusing to run against " + API);
supabase("db", "reset", "--local");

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

async function api(path, { key = KEY, token = key, method = "POST", body, headers } = {}) {
  const response = await fetch(API + path, { method, headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...headers }, body: body && JSON.stringify(body) });
  const data = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, data };
}
const asServer = (path, options) => api(path, { key: SECRET, ...options });
const password = (email, word) => api("/auth/v1/token?grant_type=password", { body: { email, password: word } });
const day = () => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);

// The first owner, made the way supabase/first-owner.sql tells a person to.
const OWNER = { email: "owner@example.com", password: "owner-password-1" };
await asServer("/auth/v1/admin/users", { body: { ...OWNER, email_confirm: true } });
execFileSync("psql", [status.DB_URL, "-v", "ON_ERROR_STOP=1", "-qc", readFileSync("supabase/first-owner.sql", "utf8").replace("'Your name'", "'Farah'").replace("you@example.com", OWNER.email)]);

const browser = await chromium.launch();
const errors = [];
/** A separate browser: nothing shared with anyone else's but the database. */
async function device(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", serviceWorkers: "block", ...options });
  await context.route("**/app/config.js", (route) => route.fulfill({ contentType: "text/javascript", body: `window.ISOLAR_SERVER=${JSON.stringify({ url: API, key: KEY })}` }));
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e}`));
  // Refusals the tests cause on purpose show up as failed requests; code errors do not.
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|WebSocket/.test(m.text()) && errors.push(`${page.url()}: ${m.text()}`));
  await page.goto(`${base}app/?staff&lang=en`);
  await page.getByLabel("Email address").waitFor();
  return page;
}
async function signIn(page, who) {
  await page.getByLabel("Email address").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.locator("form button[type=submit]").click();
}
async function enter(who, options) {
  const page = await device(options);
  await signIn(page, who);
  await page.locator(".who").waitFor();
  return page;
}
const show = async (page, screen) => {
  await page.evaluate((s) => (location.hash = "/" + s), screen);
  await page.locator("main .title").waitFor();
};
/** Waits, without reloading, until the screen says it. */
const says = (page, words, selector = "main") =>
  page.waitForFunction(([w, s]) => document.querySelector(s)?.innerText.includes(w), [words, selector], { timeout: 8000 }).catch(async () => {
    throw new Error(`never showed "${words}": ${(await page.locator("main, .login-box").first().innerText()).slice(0, 700)}`);
  });
const nav = async (page) => (await page.locator(".side nav a span").allInnerTexts()).join();

const staff = {};
let owner, sales, tech, support, customerLogin;

await check("sign-in: no sample accounts or demo labels; a wrong password is refused", async () => {
  owner = await device();
  assert((await owner.locator(".people").count()) === 0 && !(await owner.locator(".login-box").innerText()).includes("demo"), "demo bits are showing");
  await signIn(owner, { ...OWNER, password: "wrong-password" });
  await says(owner, "not right", ".login-box");
  await signIn(owner, OWNER);
  await owner.locator(".who").waitFor();
  assert(!(await owner.locator(".who").innerText()).includes("Sample"), "marked as sample");
  assert((await nav(owner)) === "Today,Customers,Quotations,Bookings,Alerts,3D factory,Team,Settings", await nav(owner));
});

await check("the owner adds three people, and each signs in on their own device", async () => {
  await show(owner, "team");
  for (const [key, name, role] of [["sales", "Daniel", "sales"], ["tech", "Muthu", "installer"], ["support", "Mei Ling", "support"]]) {
    await owner.getByLabel("Name").fill(name);
    await owner.getByLabel("Email address").fill(`${key}@example.com`);
    await owner.locator("form select").selectOption(role);
    await owner.getByRole("button", { name: "Add a person" }).click();
    await says(owner, `sign in with ${key}@example.com`);
    staff[key] = { name, email: `${key}@example.com`, password: (await owner.locator(".verdict").innerText()).match(/password (\S+?)\.$/)[1] };
  }
  await owner.getByLabel("Name").fill("Twice");
  await owner.getByLabel("Email address").fill("sales@example.com");
  await owner.getByRole("button", { name: "Add a person" }).click();
  await says(owner, "already has an account");
  sales = await enter(staff.sales);
  tech = await enter(staff.tech);
  support = await enter(staff.support);
  assert((await nav(sales)) === "Today,Customers,Quotations,3D factory,Settings", await nav(sales));
  assert((await nav(tech)) === "Today,My jobs,Settings", await nav(tech));
  assert((await nav(support)) === "Today,Customers,Bookings,Alerts,3D factory,Settings", await nav(support));
});

await check("a website request reaches sales while they watch; a won one becomes a customer account", async () => {
  await show(sales, "quotes");
  const sent = await api("/rest/v1/quotes", { body: { name: "Web Visitor", phone: "012-000 0077", area: "Seremban 2", bill: 520, roof: "q.roof.clay", type: "home", consent: true }, headers: { Prefer: "return=minimal" } });
  assert(sent.ok, "the request was refused: " + JSON.stringify(sent.data));
  await says(sales, "Web Visitor");
  const card = sales.locator(".card", { hasText: "Web Visitor" });
  await card.getByLabel("Status").selectOption("won");
  await card.getByRole("link", { name: "Create account" }).click();
  assert((await sales.getByLabel("Name").inputValue()) === "Web Visitor" && (await sales.getByLabel("Area").inputValue()) === "Seremban 2", "details not carried over");
  await sales.getByLabel("System size (kWp)").fill("4.8");
  await sales.getByRole("button", { name: "Create account" }).click();
  await says(sales, "Account made for Web Visitor");
  const message = await sales.locator(".invite pre").innerText();
  customerLogin = { user: message.match(/Username: (\S+)/)[1], password: message.match(/Password: (\S+)/)[1] };
  assert(customerLogin.user === "webvisitor" && message.includes("invite=webvisitor"), message);
  assert((await password("webvisitor@login.i-solar.invalid", customerLogin.password)).ok, "the customer's password does not work");
  const stray = await device();
  await signIn(stray, { email: "webvisitor@login.i-solar.invalid", password: customerLogin.password });
  await says(stray, "not a staff account", ".login-box");
  await stray.context().close();
});

await check("a second customer of the same name gets another username; a new password replaces the old", async () => {
  await show(sales, "customers/new");
  await sales.getByLabel("Name").fill("Web Visitor");
  await sales.getByLabel("Phone number").fill("012-000 0078");
  await sales.getByLabel("Area").fill("Nilai");
  await sales.locator("form button[type=submit]").click();
  await says(sales, "Username: webvisitor2");
  await show(sales, "customers");
  await sales.locator(".records li", { hasText: "Seremban 2" }).locator("a").click();
  await sales.getByRole("button", { name: "Make a new password" }).click();
  await says(sales, "Username: webvisitor\n");
  const fresh = (await sales.locator(".invite pre").innerText()).match(/Password: (\S+)/)[1];
  assert(fresh !== customerLogin.password, "the same password");
  assert((await password("webvisitor@login.i-solar.invalid", fresh)).ok, "new password does not work");
  assert(!(await password("webvisitor@login.i-solar.invalid", customerLogin.password)).ok, "old password still works");
  customerLogin.password = fresh;
});

await check("support plans a visit, the installer sees it and finishes it, the owner reads who did what", async () => {
  await show(tech, "bookings");
  await show(support, "bookings");
  await support.getByLabel("Customer").selectOption({ label: "Web Visitor" });
  await support.getByLabel("Date").fill(day());
  await support.getByRole("button", { name: "Add visit" }).click();
  const job = support.locator(".card", { hasText: "All upcoming" }).locator(".jobs li", { hasText: "Web Visitor" });
  await job.locator("select").selectOption({ label: "Muthu" });
  await says(tech, "Web Visitor");
  await tech.locator(".card", { hasText: "My jobs" }).getByRole("button", { name: "Mark done" }).click();
  await show(owner, "today");
  await says(owner, "Muthu finished a visit for Web Visitor");
  await says(owner, "Mei Ling assigned Web Visitor → Muthu");
});

await check("an alert handled on one device is handled on all", async () => {
  const id = (await asServer("/rest/v1/customers?select=id&limit=1", { method: "GET" })).data[0].id;
  await show(owner, "alerts");
  await show(support, "alerts");
  await asServer("/rest/v1/alerts", { body: { customer_id: id, type: "offline" } });
  await says(owner, "System went offline");
  await support.getByRole("button", { name: "Mark handled" }).click();
  await says(owner, "Reopen");
});

await check("no connection: the screen says so, and nothing pretends to be saved", async () => {
  await show(sales, "quotes");
  await sales.context().setOffline(true);
  const card = sales.locator(".card", { hasText: "Web Visitor" });
  await card.getByLabel("Status").selectOption("lost");
  await sales.locator(".problem").waitFor();
  await sales.context().setOffline(false);
  await show(sales, "today");
  await show(sales, "quotes");
  await card.locator(".chip", { hasText: "Won" }).waitFor();
  assert((await card.getByLabel("Status").inputValue()) === "won", "shows a change that never happened");
});

await check("the account function refuses anyone whose role does not allow it", async () => {
  const token = async (email, word) => (await password(email, word)).data.access_token;
  const who = {
    nobody: KEY,
    customer: await token("webvisitor@login.i-solar.invalid", customerLogin.password),
    installer: await token(staff.tech.email, staff.tech.password),
    support: await token(staff.support.email, staff.support.password),
    sales: await token(staff.sales.email, staff.sales.password),
    owner: await token(OWNER.email, OWNER.password),
  };
  const ownerId = (await asServer("/rest/v1/staff?role=eq.owner&select=id", { method: "GET" })).data[0].id;
  const customer = (await asServer("/rest/v1/customers?select=id&limit=1", { method: "GET" })).data[0].id;
  const ask = (name, body) => api("/functions/v1/accounts", { token: who[name], body });
  const make = { action: "createCustomer", name: "Sneaky", segment: "Home", area: "x", phone: "012-000 0000" };
  const hire = { action: "createStaff", name: "Sneaky", role: "owner", email: "sneaky@example.com" };
  for (const name of ["nobody", "customer", "installer", "support"]) {
    for (const body of [make, hire, { action: "resetPassword", customer }, { action: "removeStaff", id: ownerId }]) {
      const r = await ask(name, body);
      assert(r.status === 401 || r.status === 403, `${name} ${body.action}: ${r.status}`);
    }
  }
  for (const body of [hire, { action: "removeStaff", id: ownerId }]) assert((await ask("sales", body)).status === 403, "sales " + body.action);
  assert((await ask("owner", { action: "removeStaff", id: ownerId })).status === 400, "the owner removed themselves");
  assert((await ask("owner", { ...hire, email: "x@login.i-solar.invalid" })).status === 400, "a staff account on the customers' domain");
  assert((await ask("sales", { ...make, segment: "Palace" })).status === 400, "bad input accepted");
});

await check("staff replace their temporary password", async () => {
  await show(tech, "today");
  await tech.getByLabel("New password").fill("short");
  await tech.getByRole("button", { name: "Change password" }).click();
  await says(tech, "at least 8");
  await tech.getByLabel("New password").fill("my-own-password");
  await tech.getByRole("button", { name: "Change password" }).click();
  await says(tech, "Password changed");
  assert((await password(staff.tech.email, "my-own-password")).ok, "new one does not work");
  assert(!(await password(staff.tech.email, staff.tech.password)).ok, "temporary one still works");
});

await check("a role change and a removal take effect on the other device at once", async () => {
  await show(owner, "team");
  await owner.getByLabel("Role: Daniel").selectOption("support");
  await sales.waitForFunction(() => document.querySelector(".side nav").innerText.includes("Alerts"), null, { timeout: 8000 });
  await owner.getByRole("button", { name: "Remove Muthu" }).click();
  await owner.getByRole("button", { name: "Yes, remove" }).click();
  await tech.locator(".login-box").waitFor({ timeout: 8000 });
  assert(!(await password(staff.tech.email, "my-own-password")).ok, "can still sign in");
  // Their work stays in the record under their own name.
  await show(owner, "today");
  await says(owner, "Muthu finished a visit for Web Visitor");
  await says(owner, "Farah unassigned Web Visitor");
});

await check("staying signed in, and signing out of one device only", async () => {
  const phone = await enter(staff.support);
  await support.reload();
  await support.locator(".who").waitFor();
  await support.locator(".side-out").click();
  await support.getByLabel("Email address").waitFor();
  await phone.reload();
  await phone.locator(".who").waitFor();
  await phone.context().close();
});

await check("no errors in the browser console", async () => assert(!errors.length, errors.join("\n")));

await browser.close();
server.kill();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
