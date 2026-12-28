// The staff side on a real database (supabase/). Used when config.js names one.
// The database decides what each person may see and change; this file only asks.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { iso } from "../data";
import { todayIso, type Actions, type Customer, type Data, type Login } from "./store";

declare global {
  interface Window {
    ISOLAR_SERVER?: { url: string; key: string };
  }
}
const settings = window.ISOLAR_SERVER;
/** Null when the app is running as a demo. */
export const client: SupabaseClient | null = settings?.url && settings.key ? createClient(settings.url, settings.key, { auth: { storageKey: "isolar.staff.session" } }) : null;

/** A refusal or a failure, with a short code the screen can put into words. */
export class Problem extends Error {}

type Answer = { data: unknown; error: { message: string } | null };
/** Throws unless the database did it. A change the rules forbid touches no rows. */
async function done(request: PromiseLike<Answer>) {
  const { data, error } = await request;
  if (error) throw new Problem(error.message);
  if (Array.isArray(data) && !data.length) throw new Problem("refused");
}

/** Asks the account function, which holds the key a browser must not. */
async function accounts<T>(body: object): Promise<T> {
  const { data, error } = await client!.functions.invoke("accounts", { body });
  if (error) {
    const reason = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Problem(reason?.error ?? "failed");
  }
  return data as T;
}

// deno-lint-ignore no-explicit-any
type Row = any;
const customerFrom = (c: Row): Customer => ({ id: c.id, name: c.name, segment: c.segment, area: c.area, phone: c.phone, kwp: Number(c.kwp), status: c.status });
const staffFrom = (s: Row) => ({ id: s.id, name: s.name, role: s.role, username: s.email });

async function read(): Promise<Data> {
  const db = client!;
  const answers = await Promise.all([
    db.from("staff").select("*").eq("active", true).order("created_at"),
    db.from("customers").select("*").order("created_at"),
    db.from("quotes").select("*").order("created_at", { ascending: false }).limit(500),
    db.from("jobs").select("*").neq("status", "cancelled").order("date").order("time").limit(1000),
    db.from("alerts").select("*").in("type", ["low", "offline", "cleaning"]).order("date", { ascending: false }).limit(500),
    db.from("activity").select("*").order("id", { ascending: false }).limit(40),
  ]);
  const failed = answers.find((a) => a.error);
  if (failed) throw new Problem(failed.error!.message);
  const [team, customers, quotes, jobs, alerts, log] = answers.map((a) => a.data as Row[]);
  return {
    team: team.map(staffFrom),
    customers: customers.map(customerFrom),
    // The day in Malaysia on which it arrived.
    allQuotes: quotes.map((q) => ({ ...q, date: iso(Date.parse(q.created_at) + 8 * 3_600_000), bill: Number(q.bill), system: q.system || undefined, message: q.message || undefined, owner: q.owner ?? undefined, web: true })),
    allJobs: jobs.map((j) => ({ id: j.id, customer: j.customer_id, service: j.service, date: j.date, time: j.time, note: j.note || undefined, status: j.status, assignee: j.assignee ?? undefined })),
    allAlerts: alerts.map((a) => ({ id: a.id, customer: a.customer_id, type: a.type, date: a.date, site: a.site ?? undefined, handled: a.handled })),
    log: log.map((e) => ({ at: Date.parse(e.at), who: e.who, by: e.by_name || undefined, area: e.area, action: e.action, what: e.what })),
  };
}

export function useServerData() {
  const [data, setData] = useState<Data | null>(null);
  const [offline, setOffline] = useState(false);
  const asked = useRef(0);

  const load = useCallback(async () => {
    const mine = ++asked.current;
    try {
      const next = await read();
      // A slower, older answer must not replace a newer one.
      if (mine === asked.current) setData(next), setOffline(false);
    } catch {
      if (mine === asked.current) setOffline(true);
    }
  }, []);

  useEffect(() => {
    load();
    let waiting = 0;
    const soon = () => {
      clearTimeout(waiting);
      waiting = window.setTimeout(load, 150);
    };
    // Told of changes as they happen; asks again each minute in case a word is missed.
    const channel = client!
      .channel("staff")
      .on("postgres_changes", { event: "*", schema: "public" }, soon)
      .subscribe((state) => state === "SUBSCRIBED" && soon());
    const timer = setInterval(() => document.visibilityState === "visible" && load(), 60_000);
    addEventListener("focus", soon);
    addEventListener("online", soon);
    return () => {
      clearTimeout(waiting);
      clearInterval(timer);
      removeEventListener("focus", soon);
      removeEventListener("online", soon);
      client!.removeChannel(channel);
    };
  }, [load]);

  const actions = useMemo<Actions>(() => {
    const db = client!;
    const then = async <T,>(work: Promise<T>) => {
      try {
        return await work;
      } finally {
        await load();
      }
    };
    return {
      assignJob: (job, assignee) => then(done(db.from("jobs").update({ assignee: assignee ?? null }).eq("id", job.id).select("id"))),
      setJobStatus: (job, status) => then(done(db.from("jobs").update({ status }).eq("id", job.id).select("id"))),
      addJob: (j) => then(done(db.from("jobs").insert({ customer_id: j.customer, service: j.service, date: j.date, time: j.time, status: "confirmed" }).select("id"))),
      setQuoteStatus: (quote, status) => then(done(db.from("quotes").update({ status }).eq("id", quote.id).select("id"))),
      setQuoteOwner: (quote, owner) => then(done(db.from("quotes").update({ owner: owner ?? null }).eq("id", quote.id).select("id"))),
      setAlert: (alert, handled) => then(done(db.from("alerts").update({ handled }).eq("id", alert.id).select("id"))),
      addCustomer: (customer) =>
        then(accounts<{ customer: Row; login: Login }>({ action: "createCustomer", ...customer }).then((r) => ({ customer: customerFrom(r.customer), login: r.login }))),
      newPassword: (customer) => then(accounts<{ login: Login }>({ action: "resetPassword", customer: customer.id }).then((r) => r.login)),
      addStaff: (person) => then(accounts<{ person: Row; login: Login }>({ action: "createStaff", ...person }).then((r) => ({ person: staffFrom(r.person), login: r.login }))),
      setRole: (person, role) => then(done(db.from("staff").update({ role }).eq("id", person.id).select("id"))),
      removeStaff: (person) => then(accounts({ action: "removeStaff", id: person.id }).then(() => {})),
    };
  }, [load]);

  return { data, today: todayIso(), actions, offline };
}

/** Signs a staff member in; the answer is who they are, or why not. */
export async function signIn(email: string, password: string): Promise<{ id: string } | { error: "sf.e.login" | "sf.e.notStaff" | "sf.e.offline" }> {
  const { data, error } = await client!.auth.signInWithPassword({ email, password });
  if (error) return { error: error.status === 400 ? "sf.e.login" : "sf.e.offline" };
  // A customer's sign-in, or a switched-off one, finds no staff record.
  const staff = await client!.from("staff").select("id,active").eq("id", data.user.id).maybeSingle();
  if (staff.data?.active) return { id: data.user.id };
  await signOut();
  return { error: staff.error ? "sf.e.offline" : "sf.e.notStaff" };
}
/** This device only: the person's other phone stays signed in. */
export const signOut = () => client!.auth.signOut({ scope: "local" });
