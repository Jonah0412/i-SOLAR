// Tries to break the database rules in supabase/migrations, signed in as each
// kind of person, through the same web address the app will use.
//   npm run db:start   (needs Docker)
//   npm run db:test    wipes the LOCAL database first; never touches a real one
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const supabase = (...args) => execFileSync("node_modules/.bin/supabase", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const status = JSON.parse(supabase("status", "-o", "json"));
const BASE = status.API_URL, ANON = status.ANON_KEY, SERVICE = status.SERVICE_ROLE_KEY;
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(BASE)) throw new Error("refusing to run against " + BASE);
supabase("db", "reset", "--local");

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

async function call(token, method, path, body, headers = {}) {
  const raw = body instanceof Uint8Array;
  const response = await fetch(BASE + path, {
    method,
    headers: { apikey: token === SERVICE ? SERVICE : ANON, Authorization: `Bearer ${token}`, ...(body && !raw ? { "Content-Type": "application/json" } : {}), ...headers },
    body: raw ? body : body && JSON.stringify(body),
  });
  const text = await response.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: response.status, ok: response.ok, data };
}
const back = { Prefer: "return=representation" };
const get = (who, table, query = "select=*") => call(who, "GET", `/rest/v1/${table}?${query}`);
const add = (who, table, row, headers = back) => call(who, "POST", `/rest/v1/${table}`, row, headers);
const change = (who, table, query, row) => call(who, "PATCH", `/rest/v1/${table}?${query}`, row, back);
const remove = (who, table, query) => call(who, "DELETE", `/rest/v1/${table}?${query}`, null, back);

/** Rows this person can see. A table they may not touch at all counts as none. */
const seen = async (who, table, query) => {
  const r = await get(who, table, query);
  return r.ok ? r.data : [];
};
/** The database said no: either an error, or nothing was changed. */
const refused = async (promise, what) => {
  const r = await promise;
  assert(!r.ok || (Array.isArray(r.data) && r.data.length === 0), `${what} was allowed: ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
};
const allowed = async (promise, what) => {
  const r = await promise;
  assert(r.ok && (!Array.isArray(r.data) || r.data.length > 0), `${what} was refused: ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
  return Array.isArray(r.data) ? r.data[0] : r.data;
};

const PASSWORD = "test-password-1";
async function person(email) {
  const made = await call(SERVICE, "POST", "/auth/v1/admin/users", { email, password: PASSWORD, email_confirm: true });
  assert(made.ok, `could not make ${email}: ${JSON.stringify(made.data)}`);
  const session = await call(ANON, "POST", "/auth/v1/token?grant_type=password", { email, password: PASSWORD });
  assert(session.ok, `could not sign in ${email}: ${JSON.stringify(session.data)}`);
  return { id: made.data.id, token: session.data.access_token };
}

const day = (from) => new Date(Date.now() + 8 * 3_600_000 + from * 86_400_000).toISOString().slice(0, 10);

// ---------- the people and records the tests use ----------

const names = { owner: "owner", sales: "sales", tech1: "installer", tech2: "installer", support: "support" };
const who = {};
for (const key of [...Object.keys(names), "aisyah", "teratai", "stranger"]) who[key] = await person(`${key}@example.com`);
const t = Object.fromEntries(Object.entries(who).map(([k, v]) => [k, v.token]));
for (const [key, role] of Object.entries(names)) await allowed(add(SERVICE, "staff", { id: who[key].id, name: key, role }), "staff row");

const customer = (name, user) => allowed(add(SERVICE, "customers", { name, segment: "Home", area: "Seremban", phone: "012-000 0000", user_id: user }), "customer row");
const A = await customer("Aisyah", who.aisyah.id);
const B = await customer("Teratai", who.teratai.id);
const C = await customer("No sign-in yet", null);
const job = (c, date, more) => allowed(add(SERVICE, "jobs", { customer_id: c.id, service: "cleaning", date, time: "am", ...more }), "job row");
const J1 = await job(A, day(0), { status: "confirmed", assignee: who.tech1.id });
const J2 = await job(B, day(5), { status: "confirmed", assignee: who.tech2.id });
const J3 = await job(C, day(3), { status: "requested" });
const alertA = await allowed(add(SERVICE, "alerts", { customer_id: A.id, type: "low" }), "alert row");
await allowed(add(SERVICE, "alerts", { customer_id: B.id, type: "offline" }), "alert row");

const request = { name: "Web Visitor", phone: "012-000 0077", area: "Seremban 2", bill: 520, roof: "q.roof.clay", type: "home", consent: true };
const quiet = { Prefer: "return=minimal" };

// ---------- the tests ----------

await check("every table has its rules switched on; a visitor holds one permission only", async () => {
  const sql = (q) => execFileSync("psql", [status.DB_URL, "-Atc", q], { encoding: "utf8" }).trim();
  assert(sql("select string_agg(relname, ',') from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity") === "", "a table without rules");
  const anon = sql("select distinct table_name || ':' || privilege_type from information_schema.role_column_grants where grantee = 'anon' and table_schema = 'public'");
  assert(anon === "quotes:INSERT", "a visitor holds: " + anon);
});

await check("a website visitor can ask for a quotation, and nothing else", async () => {
  await allowed(add(ANON, "quotes", request, quiet), "a quotation request");
  for (const table of ["quotes", "customers", "staff", "jobs", "alerts", "customer_settings", "activity"]) {
    const r = await get(ANON, table);
    assert(!r.ok, `a visitor can read ${table}: ${r.status}`);
  }
  await refused(add(ANON, "quotes", { ...request, status: "won" }, quiet), "setting the status");
  await refused(add(ANON, "quotes", { ...request, owner: who.sales.id }, quiet), "setting who looks after it");
  await refused(add(ANON, "quotes", { ...request, consent: false }, quiet), "no consent");
  await refused(add(ANON, "quotes", { ...request, phone: "call me" }, quiet), "a bad phone number");
  await refused(add(ANON, "quotes", { ...request, message: "x".repeat(2001) }, quiet), "a very long message");
  await refused(change(ANON, "quotes", "name=eq.Web Visitor", { status: "lost" }), "changing a request");
  await refused(remove(ANON, "quotes", "name=eq.Web Visitor"), "deleting a request");
});

await check("nobody can sign themselves up, and a sign-in with no record sees nothing", async () => {
  const signup = await call(ANON, "POST", "/auth/v1/signup", { email: "me@example.com", password: PASSWORD });
  assert(!signup.ok, "signed up: " + signup.status);
  for (const table of ["quotes", "customers", "staff", "jobs", "alerts", "customer_settings", "activity"]) assert((await seen(t.stranger, table)).length === 0, "a stranger reads " + table);
  await refused(add(t.stranger, "staff", { id: who.stranger.id, name: "me", role: "owner" }), "making yourself owner");
  await refused(add(t.stranger, "customers", { name: "x", segment: "Home", area: "x", phone: "012-000 0000" }), "adding a customer");
  await refused(add(t.stranger, "jobs", { customer_id: A.id, service: "repair", date: day(2), time: "am" }), "booking for someone");
  await refused(change(t.stranger, "jobs", `id=eq.${J1.id}`, { status: "cancelled" }), "cancelling a job");
});

await check("each person sees exactly their share", async () => {
  const want = {
    //        customers quotes jobs alerts staff
    owner: [3, 1, 3, 2, 5],
    sales: [3, 1, 0, 0, 5],
    tech1: [1, 0, 1, 0, 5],
    tech2: [1, 0, 1, 0, 5],
    support: [3, 0, 3, 2, 5],
    aisyah: [1, 0, 1, 1, 0],
    teratai: [1, 0, 1, 1, 0],
  };
  const tables = ["customers", "quotes", "jobs", "alerts", "staff"];
  for (const [key, counts] of Object.entries(want)) {
    const got = [];
    for (const table of tables) got.push((await seen(t[key], table)).length);
    assert(got.join() === counts.join(), `${key} sees ${tables.map((n, i) => `${n} ${got[i]}`).join(", ")}, wanted ${counts}`);
  }
  assert((await seen(t.tech1, "customers"))[0].name === "Aisyah", "installer sees the wrong customer");
});

await check("sales: adds customers and moves quotations; cannot edit customers, bookings or staff", async () => {
  const made = await allowed(add(t.sales, "customers", { name: "New One", segment: "Factory", area: "Nilai", phone: "012-000 0009" }), "adding a customer");
  await refused(add(t.sales, "customers", { name: "Mine", segment: "Home", area: "x", phone: "012-000 0000", user_id: who.sales.id }), "tying a sign-in to a customer");
  await refused(change(t.sales, "customers", `id=eq.${A.id}`, { phone: "019-999 9999" }), "editing a customer");
  await refused(remove(t.sales, "customers", `id=eq.${made.id}`), "deleting a customer");
  await allowed(change(t.sales, "quotes", "name=eq.Web Visitor", { status: "contacted", owner: who.sales.id }), "moving a quotation");
  await refused(change(t.sales, "quotes", "name=eq.Web Visitor", { owner: who.tech1.id }), "giving a quotation to an installer");
  await refused(change(t.sales, "quotes", "name=eq.Web Visitor", { bill: 1 }), "rewriting what the visitor sent");
  await refused(remove(t.sales, "quotes", "name=eq.Web Visitor"), "deleting a quotation");
  await refused(change(t.sales, "jobs", `id=eq.${J1.id}`, { status: "cancelled" }), "cancelling a job");
  await refused(change(t.sales, "staff", `id=eq.${who.tech1.id}`, { role: "owner" }), "changing a role");
});

await check("installer: marks own due job done, and nothing more", async () => {
  await refused(change(t.tech1, "jobs", `id=eq.${J1.id}`, { date: day(9) }), "moving the date");
  await refused(change(t.tech1, "jobs", `id=eq.${J1.id}`, { assignee: who.tech2.id }), "passing the job on");
  await refused(change(t.tech1, "jobs", `id=eq.${J1.id}`, { status: "cancelled" }), "cancelling");
  await refused(change(t.tech2, "jobs", `id=eq.${J1.id}`, { status: "done" }), "finishing someone else's job");
  await refused(change(t.tech2, "jobs", `id=eq.${J2.id}`, { status: "done" }), "finishing a job before its day");
  await refused(add(t.tech1, "jobs", { customer_id: A.id, service: "repair", date: day(1), time: "am" }), "making a job");
  await refused(change(t.tech1, "customers", `id=eq.${A.id}`, { name: "x" }), "editing a customer");
  await allowed(change(t.tech1, "jobs", `id=eq.${J1.id}`, { status: "done" }), "finishing the job");
  await refused(change(t.tech1, "jobs", `id=eq.${J1.id}`, { status: "confirmed" }), "undoing it");
  const [fresh] = await allowed(add(SERVICE, "customers", { name: "New Roof", segment: "Home", area: "Seremban", phone: "012-000 0099" }), "new customer");
  const put = await job(fresh, day(0), { service: "install", status: "confirmed" });
  const status = async () => (await seen(SERVICE, "customers", `id=eq.${fresh.id}`))[0].status;
  assert((await status()) === "installing", "active before the work is done");
  await allowed(change(SERVICE, "jobs", `id=eq.${put.id}`, { status: "done" }), "finishing the installation");
  assert((await status()) === "active", "still installing after the installation");
  await allowed(call(SERVICE, "DELETE", `/rest/v1/customers?id=eq.${fresh.id}`), "tidying up");
});

await check("support: plans visits and handles alerts; no quotations, no staff changes", async () => {
  await refused(change(t.support, "jobs", `id=eq.${J3.id}`, { assignee: who.sales.id }), "giving a job to sales");
  await allowed(change(t.support, "jobs", `id=eq.${J3.id}`, { assignee: who.tech1.id, status: "confirmed" }), "confirming a visit");
  await allowed(add(t.support, "jobs", { customer_id: B.id, service: "repair", date: day(2), time: "pm", status: "confirmed" }), "adding a visit");
  assert((await seen(t.tech1, "customers")).length === 2, "the installer did not get the new customer");
  const handled = await allowed(change(t.support, "alerts", `id=eq.${alertA.id}`, { handled: true }), "handling an alert");
  assert(handled.handled_by === who.support.id && handled.handled_at, "not stamped with who handled it");
  await refused(change(t.support, "alerts", `id=eq.${alertA.id}`, { type: "offline" }), "rewriting an alert");
  await refused(change(t.support, "quotes", "name=eq.Web Visitor", { status: "won" }), "changing a quotation");
  await refused(change(t.support, "staff", `id=eq.${who.tech1.id}`, { active: false }), "switching someone off");
  await refused(add(t.support, "customers", { name: "x", segment: "Home", area: "x", phone: "012-000 0000" }), "adding a customer");
});

await check("customer: own records only; can ask for a visit and cancel it, cannot confirm it", async () => {
  const visit = { customer_id: A.id, service: "inspection", date: day(7), time: "am" };
  await refused(add(t.aisyah, "jobs", { ...visit, customer_id: B.id }), "booking for another customer");
  await refused(add(t.aisyah, "jobs", { ...visit, status: "confirmed" }), "booking as confirmed");
  await refused(add(t.aisyah, "jobs", { ...visit, assignee: who.tech1.id }), "choosing the installer");
  await refused(add(t.aisyah, "jobs", { ...visit, date: day(-1) }), "a date in the past");
  await refused(add(t.aisyah, "jobs", { ...visit, service: "install" }), "booking an installation");
  const mine = await allowed(add(t.aisyah, "jobs", visit), "asking for a visit");
  await refused(change(t.aisyah, "jobs", `id=eq.${mine.id}`, { status: "confirmed" }), "confirming it");
  await refused(change(t.aisyah, "jobs", `id=eq.${mine.id}`, { note: "changed", status: "done" }), "marking it done");
  await refused(change(t.teratai, "jobs", `id=eq.${mine.id}`, { status: "cancelled" }), "cancelling another's visit");
  await allowed(change(t.aisyah, "jobs", `id=eq.${mine.id}`, { status: "cancelled" }), "cancelling it");
  await refused(change(t.aisyah, "alerts", `id=eq.${alertA.id}`, { handled: false }), "changing an alert");
  await refused(change(t.aisyah, "customers", `id=eq.${A.id}`, { kwp: 99 }), "editing their record");

  await allowed(add(t.aisyah, "customer_settings", { customer_id: A.id, whatsapp: ["012-000 0001"] }), "saving settings");
  await allowed(change(t.aisyah, "customer_settings", `customer_id=eq.${A.id}`, { muted: ["summary"] }), "changing settings");
  await refused(add(t.aisyah, "customer_settings", { customer_id: B.id }), "settings for another customer");
  assert((await seen(t.teratai, "customer_settings")).length === 0, "another customer reads them");
  assert((await seen(t.sales, "customer_settings")).length === 0, "sales reads them");
  assert((await seen(t.support, "customer_settings")).length === 1, "support cannot read them");
});

await check("uploaded bills stay private to the customer, the owner and sales", async () => {
  const pdf = new TextEncoder().encode("%PDF-1.4 test");
  const put = (who, path, type = "application/pdf") => call(who, "POST", `/storage/v1/object/bills/${path}`, pdf, { "Content-Type": type });
  const read = (who, path) => call(who, "GET", `/storage/v1/object/authenticated/bills/${path}`);
  const mine = `${A.id}/june.pdf`;
  assert((await put(t.aisyah, mine)).ok, "cannot upload own bill");
  assert(!(await put(t.aisyah, `${B.id}/planted.pdf`)).ok, "uploaded into another customer's folder");
  assert(!(await put(t.aisyah, `${A.id}/page.html`, "text/html")).ok, "a web page was accepted as a bill");
  assert(!(await put(ANON, `${A.id}/visitor.pdf`)).ok, "a visitor uploaded");
  for (const k of ["aisyah", "owner", "sales"]) assert((await read(t[k], mine)).ok, k + " cannot open the bill");
  for (const k of ["teratai", "tech1", "support", "stranger"]) assert(!(await read(t[k], mine)).ok, k + " opened the bill");
  assert(!(await read(ANON, mine)).ok, "a visitor opened the bill");
  assert(!(await call(ANON, "GET", `/storage/v1/object/public/bills/${mine}`)).ok, "the bill has a public address");
  const del = (who) => call(who, "DELETE", "/storage/v1/object/bills", { prefixes: [mine] });
  await refused(del(t.teratai), "removing another's bill");
  await refused(del(t.sales), "sales removing a bill");
  await allowed(del(t.aisyah), "removing own bill");
});

await check("owner: manages the team but never themselves; a switched-off person is out at once", async () => {
  await refused(change(t.owner, "staff", `id=eq.${who.owner.id}`, { role: "sales" }), "changing own role");
  await refused(change(t.owner, "staff", `id=eq.${who.owner.id}`, { active: false }), "switching self off");
  await refused(remove(t.owner, "staff", `id=eq.${who.owner.id}`), "removing self");
  await refused(add(t.owner, "staff", { id: who.stranger.id, name: "x", role: "sales" }), "adding staff from a browser");
  await allowed(change(t.owner, "staff", `id=eq.${who.tech2.id}`, { role: "support" }), "changing a role");
  assert((await seen(t.tech2, "customers")).length === 4, "the new role did not apply");
  await allowed(change(t.owner, "staff", `id=eq.${who.support.id}`, { active: false }), "switching someone off");
  // The same sign-in as before, still unexpired.
  for (const table of ["customers", "jobs", "alerts", "staff", "activity"]) assert((await seen(t.support, table)).length === 0, "switched off, still reads " + table);
  await refused(change(t.support, "jobs", `id=eq.${J3.id}`, { status: "done" }), "switched off, still changes jobs");
  await allowed(remove(t.owner, "staff", `id=eq.${who.tech1.id}`), "removing someone");
  assert((await seen(t.tech1, "jobs")).length === 0, "removed, still sees jobs");
});

await check("the record of who did what cannot be written or wiped, and each role reads its part", async () => {
  const all = await seen(t.owner, "activity", "select=*&order=id");
  assert(all.length > 8, `${all.length} entries`);
  assert(all.some((e) => e.who === who.support.id && e.action === "sf.log.handled" && e.what === "Aisyah"), "handling the alert was not noted");
  assert(all.some((e) => e.who === who.aisyah.id && e.action === "sf.log.cancelled"), "the cancellation was not noted");
  for (const k of ["owner", "sales", "aisyah"]) {
    await refused(add(t[k], "activity", { area: "team", action: "x", what: "x" }), k + " writing the record");
    await refused(remove(t[k], "activity", "id=gt.0"), k + " wiping the record");
  }
  assert((await seen(t.sales, "activity")).every((e) => e.area === "customers" || e.area === "quotes"), "sales reads bookings news");
  assert((await seen(t.aisyah, "activity")).length === 0, "a customer reads the record");
  const words = JSON.parse(readFileSync("site/content/app.en.json", "utf8"));
  for (const e of all) assert(words[e.action], "the app has no wording for " + e.action);
});

await check("an installer reads news about their own jobs only", async () => {
  const late = await person("tech3@example.com");
  await allowed(add(SERVICE, "staff", { id: late.id, name: "tech3", role: "installer" }), "staff row");
  assert((await seen(late.token, "activity")).length === 0, "sees news before having a job");
  await allowed(change(t.owner, "jobs", `id=eq.${J2.id}`, { assignee: late.id }), "assigning");
  const news = await seen(late.token, "activity");
  assert(news.length > 0 && news.every((e) => e.job_id === J2.id), JSON.stringify(news.map((e) => e.what)));
});

await check("the helper functions are not reachable from the web", async () => {
  for (const fn of ["role", "is_one_of", "my_customer", "today"]) assert((await call(t.owner, "POST", `/rest/v1/rpc/${fn}`, {})).status === 404, fn + " is callable");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
