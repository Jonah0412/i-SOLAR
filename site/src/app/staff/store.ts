// The staff side's records, and the things staff can do to them.
//
// This file holds the shapes and the demo: sample records from
// content/staff.json, plus what has been done to them, kept in this browser.
// Every tab sees the same records, but two phones do not share anything and the
// roles only shape the screens. server.ts is the same thing on a real database,
// which checks who is asking before it answers.
import { useMemo, useSyncExternalStore } from "react";
import seed from "../../../content/staff.json";
import { addDays, iso, sampleAccount, type Id } from "../data";
import type { Segment } from "../../../../src/savings";
import { storage } from "../ctx";

export type Role = "owner" | "sales" | "installer" | "support";
export const roles: Role[] = ["owner", "sales", "installer", "support"];
/** `username` is what they sign in with: an email once there is a server. */
export type Staff = { id: string; name: string; role: Role; username: string };
export type Status = "active" | "installing" | "quoted";
export type Customer = { id: string; name: string; segment: Segment; area: string; phone: string; kwp: number; status: Status; ems?: boolean; address?: string; password?: string; /** The enquiry record this account took over. */ was?: string };
export type Login = { user: string; password: string };
export type NewCustomer = Pick<Customer, "name" | "segment" | "area" | "phone" | "kwp" | "ems" | "address">;
export type CustomerEdit = Pick<Customer, "name" | "area" | "phone" | "kwp" | "ems" | "address">;
export type QuoteStatus = "new" | "contacted" | "quoted" | "won" | "lost";
export const quoteStatuses: QuoteStatus[] = ["new", "contacted", "quoted", "won", "lost"];
export type Quote = {
  ems?: boolean;
  id: string;
  date: string;
  name: string;
  phone: string;
  area: string;
  bill: number;
  roof: string;
  type: string;
  system?: string;
  message?: string;
  status: QuoteStatus;
  /** The staff member looking after it. */
  owner?: string;
  /** Sent from the website on this device. */
  web?: boolean;
};
export type Service = "install" | "cleaning" | "inspection" | "repair";
export type JobStatus = "requested" | "confirmed" | "done";
export type Job = { id: string; customer: string; service: Service; date: string; time: "am" | "pm"; note?: string; status: JobStatus; assignee?: string };
export type StaffAlert = { id: string; customer: string; type: "low" | "offline" | "cleaning"; date: string; site?: string; handled: boolean };

export type Area = "customers" | "quotes" | "bookings" | "alerts" | "team";
/** Who did what, so the others can see it. */
export type Entry = { at: number; who: string; by?: string; area: Area; action: string; what: string };

/** What the screens can do. Each one is saved, and noted under the person's name. */
export type Actions = {
  assignJob(job: Job, assignee: string | undefined): Promise<void>;
  setJobStatus(job: Job, status: "confirmed" | "done"): Promise<void>;
  addJob(job: Pick<Job, "customer" | "service" | "date" | "time">): Promise<void>;
  /** The demo can do these; the database has no rules for them yet. */
  moveJob?(job: Job, date: string, time: Job["time"]): Promise<void>;
  cancelJob?(job: Job): Promise<void>;
  editCustomer?(customer: Customer, edit: CustomerEdit): Promise<void>;
  setQuoteStatus(quote: Quote, status: QuoteStatus): Promise<void>;
  setQuoteOwner(quote: Quote, owner: string | undefined): Promise<void>;
  setAlert(alert: StaffAlert, handled: boolean): Promise<void>;
  addCustomer(customer: NewCustomer): Promise<{ customer: Customer; login: Login }>;
  newPassword(customer: Customer): Promise<Login>;
  addStaff(person: { name: string; role: Role; email: string }): Promise<{ person: Staff; login: Login }>;
  setRole(person: Staff, role: Role): Promise<void>;
  removeStaff(person: Staff): Promise<void>;
};

export const STAFF_PASSWORD = "solar-demo";

export type State = {
  team: Staff[];
  added: Customer[];
  quotes: Record<string, Partial<Quote>>;
  jobs: Record<string, Partial<Job>>;
  newJobs: Job[];
  cancelled: string[];
  edits: Record<string, Partial<Customer>>;
  handled: string[];
  log: Entry[];
};

export type Screen = "today" | "attendance" | "customers" | "quotes" | "bookings" | "alerts" | "factory" | "team" | "settings";
/** What each role may open. */
export const access: Record<Role, Screen[]> = {
  owner: ["today", "attendance", "customers", "quotes", "bookings", "alerts", "factory", "team", "settings"],
  sales: ["today", "attendance", "customers", "quotes", "factory", "settings"],
  installer: ["today", "attendance", "bookings", "settings"],
  support: ["today", "attendance", "customers", "bookings", "alerts", "factory", "settings"],
};
/** What each role may change. */
export const may = {
  addCustomer: (r: Role) => r === "owner" || r === "sales",
  quote: (r: Role) => r === "owner" || r === "sales",
  plan: (r: Role) => r === "owner" || r === "support",
  finish: (r: Role) => r !== "sales",
  alerts: (r: Role) => r === "owner" || r === "support",
  team: (r: Role) => r === "owner",
  /** Change a customer's system in EMS. Others only look. */
  control: (r: Role) => r === "owner" || r === "support",
};

const KEY = "isolar.staff";
export const QUOTES_KEY = "isolar.quotes";
const bookingKeys = ["home", "company", "office", "factory"].map((id) => `isolar.app.${id}.bookings`);

const parse = <T,>(text: string | null, otherwise: T): T => {
  try {
    return (JSON.parse(text!) as T) ?? otherwise;
  } catch {
    return otherwise;
  }
};
const empty = (): State => ({ team: seed.staff as Staff[], added: [], quotes: {}, jobs: {}, newJobs: [], cancelled: [], edits: {}, handled: [], log: [] });
export const readState = (): State => ({ ...empty(), ...parse<Partial<State>>(storage.get(KEY), {}) });

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    removeEventListener("storage", f);
  };
};
const snapshot = () => [KEY, QUOTES_KEY, ...bookingKeys].map((k) => storage.get(k) ?? "").join("\u0001");

/** Today in Malaysia. */
export const todayIso = () => iso(Date.now() + 8 * 3_600_000);

export type Data = { team: Staff[]; log: Entry[]; customers: Customer[]; allQuotes: Quote[]; allJobs: Job[]; allAlerts: StaffAlert[] };

function build(state: State, today: string): Data {
  // An account made for someone already on the list takes their place.
  const replaced = new Map(state.added.filter((c) => c.was).map((c) => [c.was!, c.id]));
  const listed = [...(seed.customers as Customer[]).filter((c) => !replaced.has(c.id)), ...state.added];
  const web = parse<Omit<Quote, "status" | "web">[]>(storage.get(QUOTES_KEY), []).map((q) => ({ ...q, status: "new" as const, web: true }));
  const sample = seed.quotes.map(({ daysAgo, ...q }) => ({ ...q, date: addDays(today, -daysAgo) }) as Quote);
  const allQuotes = [...web, ...sample].map((q) => ({ ...q, ...state.quotes[q.id] })).sort((a, b) => b.date.localeCompare(a.date));

  const planned = seed.jobs.map(({ inDays, ...j }) => ({ ...j, date: addDays(today, inDays) }) as Job);
  // Visits the sample customers asked for in their own app.
  const asked = (["home", "company", "office", "factory"] as Id[]).flatMap((id) =>
    parse<{ id: number; service: Service; date: string; time: "am" | "pm"; note?: string }[]>(storage.get(`isolar.app.${id}.bookings`), []).map(
      (b): Job => ({ id: `${id}:${b.id}`, customer: id, service: b.service, date: b.date, time: b.time, note: b.note, status: "requested" }),
    ),
  );
  const allJobs = [...planned, ...asked, ...state.newJobs]
    .filter((j) => !state.cancelled.includes(j.id))
    .map((j) => ({ ...j, ...state.jobs[j.id], customer: replaced.get(j.customer) ?? j.customer }))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const fromAccounts = (["home", "company", "office", "factory"] as Id[]).flatMap((id) =>
    sampleAccount(id)
      .alerts.filter((a) => a.type === "low" || a.type === "offline" || a.type === "cleaning")
      .map((a) => ({ id: a.id, customer: id, type: a.type as StaffAlert["type"], date: a.date, site: a.site })),
  );
  const allAlerts = [...fromAccounts, ...seed.alerts.map(({ daysAgo, ...a }) => ({ ...a, date: addDays(today, -daysAgo) }) as Omit<StaffAlert, "handled">)]
    .map((a) => ({ ...a, handled: state.handled.includes(a.id) }))
    .sort((a, b) => b.date.localeCompare(a.date));

  // A finished installation switches the system on.
  const installed = new Set(allJobs.filter((j) => j.service === "install" && j.status === "done").map((j) => j.customer));
  const customers = listed.map((c): Customer => {
    const now = { ...c, ...state.edits[c.id] };
    return now.status === "installing" && installed.has(c.id) ? { ...now, status: "active" } : now;
  });

  return { team: state.team, log: state.log, customers, allQuotes, allJobs, allAlerts };
}

/** Reads the latest records, changes them, saves them and notes who did it. */
function change(who: string, area: Area, action: string, what: string, edit: (s: State) => Partial<State>, name?: string) {
  const state = readState();
  storage.set(KEY, JSON.stringify({ ...state, ...edit(state), log: [{ at: Date.now(), who, by: name ?? state.team.find((s) => s.id === who)?.name, area, action, what }, ...state.log].slice(0, 40) }));
  listeners.forEach((f) => f());
}

/** A customer took back a visit: the staff should hear of it. */
export const noteCancelled = (id: string, name: string) => change(id, "bookings", "sf.log.custCancelled", "", () => ({}), name);

function demoActions(me: string, data: Data): Actions {
  const customer = (id: string) => data.customers.find((c) => c.id === id)?.name ?? id;
  const named = (what: string, staff?: string) => what + (staff ? ` → ${data.team.find((s) => s.id === staff)?.name}` : "");
  const job = (j: Job, patch: Partial<Job>, action: string, what: string) => change(me, "bookings", action, what, (s) => ({ jobs: { ...s.jobs, [j.id]: { ...s.jobs[j.id], ...patch } } }));
  const quote = (q: Quote, patch: Partial<Quote>, action: string, what: string) => change(me, "quotes", action, what, (s) => ({ quotes: { ...s.quotes, [q.id]: { ...s.quotes[q.id], ...patch } } }));
  return {
    async assignJob(j, assignee) {
      job(j, { assignee }, assignee ? "sf.log.assigned" : "sf.log.unassigned", named(customer(j.customer), assignee));
    },
    async setJobStatus(j, status) {
      job(j, { status }, `sf.log.${status}`, customer(j.customer));
    },
    async addJob(j) {
      change(me, "bookings", "sf.log.booked", customer(j.customer), (s) => ({ newJobs: [...s.newJobs, { ...j, id: `n${Date.now()}`, status: "confirmed" }] }));
    },
    async moveJob(j, date, time) {
      job(j, { date, time }, "sf.log.moved", customer(j.customer));
    },
    async cancelJob(j) {
      change(me, "bookings", "sf.log.cancelled", customer(j.customer), (s) => ({ cancelled: [...s.cancelled, j.id] }));
    },
    async editCustomer(c, edit) {
      change(me, "customers", "sf.log.edited", edit.name, (s) => ({ edits: { ...s.edits, [c.id]: { ...s.edits[c.id], ...edit } } }));
    },
    async setQuoteStatus(q, status) {
      quote(q, { status }, `sf.log.quote.${status}`, q.name);
    },
    async setQuoteOwner(q, owner) {
      quote(q, { owner }, owner ? "sf.log.assigned" : "sf.log.unassigned", named(q.name, owner));
    },
    async setAlert(a, handled) {
      change(me, "alerts", handled ? "sf.log.handled" : "sf.log.reopened", customer(a.customer), (s) => ({ handled: handled ? [...s.handled, a.id] : s.handled.filter((x) => x !== a.id) }));
    },
    async addCustomer(input) {
      // A name with no Latin letters gets a username from the phone number instead.
      const id = username(input.name, [...data.customers.map((c) => c.id), ...data.team.map((s) => s.username)], "c" + input.phone.replace(/\D/g, "").slice(-4));
      const was = data.customers.find((c) => c.status === "quoted" && whatsappNumber(c.phone) === whatsappNumber(input.phone))?.id;
      // A temporary password from the browser's own random numbers.
      const password = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => "abcdefghjkmnpqrstuvwxyz23456789"[n % 31]).join("");
      const made: Customer = { ...input, id, status: "installing", password, was };
      change(me, "customers", "sf.log.customer", made.name, (s) => ({ added: [...s.added, made] }));
      return { customer: made, login: { user: id, password } };
    },
    async newPassword(c) {
      return { user: c.id, password: c.password! };
    },
    async addStaff({ name, role }) {
      const user = username(name, [...data.team.map((s) => s.username), ...data.customers.map((c) => c.id)]);
      const person = { id: `s${Date.now()}`, name, role, username: user };
      change(me, "team", "sf.log.staffAdded", name, (s) => ({ team: [...s.team, person] }));
      return { person, login: { user, password: STAFF_PASSWORD } };
    },
    async setRole(person, role) {
      change(me, "team", "sf.log.role", person.name, (s) => ({ team: s.team.map((x) => (x.id === person.id ? { ...x, role } : x)) }));
    },
    async removeStaff(person) {
      change(me, "team", "sf.log.staffRemoved", person.name, (s) => ({ team: s.team.filter((x) => x.id !== person.id) }));
    },
  };
}

/** The demo records, and actions taken by the signed-in person `me`. */
export function useDemoData(me = "") {
  const raw = useSyncExternalStore(subscribe, snapshot);
  const today = todayIso();
  const data = useMemo(() => build(readState(), today), [raw, today]);
  const actions = useMemo(() => demoActions(me, data), [me, data]);
  return { data, today, actions };
}

/** A new sign-in name that nobody else has. */
export function username(name: string, taken: string[], fallback = "user") {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 12) || fallback;
  let out = base;
  for (let n = 2; taken.includes(out); n++) out = base + n;
  return out;
}

/** 012-345 6789 as WhatsApp wants it: 60123456789. */
export const whatsappNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "60");
