// The data layer. Screens only ever see an Account, however it was fetched.
//
// Today it is made up from content/dashboard.json. To use real inverter data
// (for example Huawei FusionSolar), write another Source that returns the same
// Account and swap it in at the bottom of this file. Nothing else changes.
import sample from "../../content/dashboard.json";
import type { Segment } from "../../../src/savings";
import { monthlyUse, settings, shareFor, type Building } from "../quick";

export type Id = "home" | "company" | "office" | "factory";
/** A person on a company or factory account. The owner decides who else is on it. */
export type Role = "owner" | "admin" | "viewer";
export type Member = { id: string; name: string; role: Role; phone: string };
export type Site = { id: string; name: string; kwp: number; low?: { days: number; factor: number } };
export type Visit = { date: string; type: "install" | "cleaning" | "inspection" | "repair" };
export type Alert = { id: string; date: string; type: "low" | "offline" | "cleaning" | "confirmed" | "summary"; site?: string };
export type Profile = {
  id: Id;
  segment: Segment;
  name: string;
  person?: string;
  place: string;
  address: string;
  phone: string;
  email: string;
  /** Monthly TNB bill before solar, RM. */
  bill: number;
  /** What the system cost, RM. */
  price: number;
  installed: string;
  sites: Site[];
  battery?: { kwh: number };
  ev?: { kw: number };
  /** Whether EMS is subscribed. */
  ems?: boolean;
  team?: Member[];
  whatsapp: string[];
};
/** One day: kWh made by each site, and kWh used. */
export type Day = { date: string; gen: number[]; use: number };
/** One hour: kWh made by each site, and kWh used. */
export type Hour = { gen: number[]; use: number };
export type Account = {
  profile: Profile;
  /** Every day from installation to yesterday. */
  days: Day[];
  /** Today, all 24 hours; hours from `now` on are what is expected. */
  today: Hour[];
  yesterday: Hour[];
  /** Hours of today that have passed, in Malaysia. */
  now: number;
  date: string;
  forecast: { date: string; sky: "sun" | "cloud" | "rain"; kwh: number }[];
  visits: Visit[];
  alerts: Alert[];
  /** What a year of solar is expected to take off the bill, RM. */
  yearly: number;
};
export type Source = { load: (id: Id) => Promise<Account> };

export const buildingOf = (segment: Segment): Building => (segment === "Home" ? "home" : segment === "Business" ? "company" : "factory");
export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const YIELD = 1200;
/** Tonnes of CO2 avoided for each kWh: Peninsular grid, 2024 provisional. */
export const CO2 = 0.74 / 1000;
/** kg of CO2 one tree takes up in a year. A common rule of thumb. */
export const TREE_KG = 22;

// ---------- sample source ----------

const DAY = 86_400_000;
export const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
export const addDays = (date: string, n: number) => iso(Date.parse(date) + n * DAY);

// The same input always gives the same "random" number, from 0 to 1.
function chance(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Malaysia has no seasons to speak of; the monsoon months are a little duller.
const month = [1, 1.05, 1.07, 1.04, 1.02, 0.99, 1, 0.99, 0.97, 0.96, 0.9, 0.91];
const clouds = (date: string) => 0.68 + chance(date) * 0.62;
/** Share of a day's sun in each hour: sunrise about 7.15, sunset about 7.15 pm. */
const sun = Array.from({ length: 24 }, (_, h) => Math.max(0, Math.sin((Math.PI * (h + 0.5 - 7.25)) / 12)) ** 1.4);
const profiles: Record<Segment, number[]> = {
  Home: [2, 2, 2, 2, 2, 3, 5, 6, 4, 3, 3, 3, 4, 4, 3, 3, 4, 6, 8, 9, 9, 8, 5, 3],
  Business: [1, 1, 1, 1, 1, 1, 1, 2, 6, 8, 8, 8, 7, 8, 8, 8, 8, 6, 3, 2, 1, 1, 1, 1],
  Factory: [3, 3, 3, 3, 3, 3, 4, 7, 8, 8, 8, 8, 7, 8, 8, 7, 7, 7, 7, 7, 7, 7, 5, 4],
};
// Sunday first. Shops and factories are quieter at the weekend.
const week: Record<Segment, number[]> = {
  Home: [1.14, 0.96, 0.95, 0.96, 0.95, 0.98, 1.1],
  Business: [0.4, 1.15, 1.15, 1.15, 1.15, 1.15, 0.75],
  Factory: [0.45, 1.12, 1.12, 1.12, 1.12, 1.12, 0.95],
};

function made(site: Site, date: string, ago: number) {
  const m = Number(date.slice(5, 7)) - 1;
  const fault = site.low && ago < site.low.days ? site.low.factor : 1;
  return ((site.kwp * YIELD) / 365) * month[m] * clouds(date) * (0.96 + chance(date + site.id) * 0.08) * fault;
}

function hours(profile: Profile, date: string, ago: number, use: number): Hour[] {
  const shares = (weights: number[], seed: string) => {
    const bumpy = weights.map((w, h) => w * (0.85 + chance(seed + h) * 0.3));
    const total = sum(bumpy);
    return bumpy.map((w) => w / total);
  };
  const perSite = profile.sites.map((s) => shares(sun, date + s.id).map((share) => share * made(s, date, ago)));
  const used = shares(profiles[profile.segment], date + "use");
  return used.map((share, h) => ({ gen: perSite.map((v) => v[h]), use: share * use }));
}

type Raw = Omit<Profile, "segment" | "id" | "team"> & { id: string; segment: string; team?: { id: string; name: string; role: string; phone: string }[]; visits: { daysAgo: number; type: string }[]; alerts: { daysAgo: number; type: string; site?: string }[] };

export const sampleAccount = (id: Id, clock = Date.now()): Account => build(sample.customers.find((c) => c.id === id) as Raw, clock);

/** A customer on the staff list who has no sample of their own: the same kind
    of system, sized to theirs. */
export function accountFor(c: { id: string; name: string; segment: Segment; area: string; phone: string; kwp: number; ems?: boolean }, clock = Date.now()): Account {
  const own = sample.customers.find((s) => s.id === c.id) as Raw | undefined;
  if (own) return build(own, clock);
  const like = sample.customers.find((s) => s.id === (c.segment === "Factory" ? "factory" : "company")) as Raw;
  const ratio = (c.kwp || 10) / sum(like.sites.map((s) => s.kwp));
  return build(
    {
      ...like,
      id: c.id,
      name: c.name,
      person: undefined,
      place: c.area,
      address: c.area,
      phone: c.phone,
      email: "",
      bill: Math.round(like.bill * ratio),
      price: Math.round(like.price * ratio),
      sites: [{ id: "roof", name: "Main roof", kwp: c.kwp || 10 }],
      battery: undefined,
      ev: undefined,
      ems: c.ems,
      team: [{ id: "m1", name: c.name, role: "owner", phone: c.phone }],
      whatsapp: [c.phone],
      visits: [],
      alerts: [],
    },
    clock,
  );
}

function build(raw: Raw, clock: number): Account {
  const { visits, alerts, ...rest } = raw;
  const profile = rest as Profile;
  const id = profile.id;
  // Malaysia is eight hours ahead of UTC all year.
  const local = new Date(clock + 8 * 3_600_000);
  const date = iso(local.getTime());
  const now = local.getUTCHours();
  const size = sum(profile.sites.map((s) => s.kwp));
  const building = buildingOf(profile.segment);
  // The same maths as the website calculator, so the two never disagree.
  const use = monthlyUse(building, profile.bill);
  const yearly = 12 * profile.bill * shareFor(building, profile.bill, size, settings.share.independent.mix);
  const used = (d: string) => use * (12 / 365) * week[profile.segment][new Date(d).getUTCDay()] * (0.93 + chance(d + id) * 0.14);

  const days: Day[] = [];
  for (let d = profile.installed; d < date; d = addDays(d, 1)) {
    const ago = (Date.parse(date) - Date.parse(d)) / DAY;
    days.push({ date: d, gen: profile.sites.map((s) => made(s, d, ago)), use: used(d) });
  }
  const yesterday = addDays(date, -1);
  return {
    profile,
    days,
    today: hours(profile, date, 0, used(date)),
    yesterday: hours(profile, yesterday, 1, used(yesterday)),
    now,
    date,
    forecast: Array.from({ length: 5 }, (_, i) => {
      const d = addDays(date, i + 1);
      const c = clouds(d);
      return { date: d, sky: c > 1.08 ? "sun" : c > 0.85 ? "cloud" : "rain", kwh: ((size * YIELD) / 365) * month[Number(d.slice(5, 7)) - 1] * c };
    }),
    visits: [
      ...visits.map((v) => ({ date: addDays(date, -v.daysAgo), type: v.type }) as Visit).filter((v) => v.date > profile.installed),
      { date: profile.installed, type: "install" as const },
    ].sort((a, b) => b.date.localeCompare(a.date)),
    alerts: alerts.map((a, i) => ({ id: `${id}-${i}`, date: addDays(date, -a.daysAgo), type: a.type as Alert["type"], site: "site" in a ? (a.site as string) : undefined })),
    yearly,
  };
}

export const source: Source = { load: async (id) => sampleAccount(id) };

// ---------- sums the screens share ----------

export type Month = { month: string; gen: number; use: number; saved: number; days: number };

/** Month by month since installation, today included so far. */
export function months(account: Account): Month[] {
  const { profile, yearly } = account;
  const perKwh = yearly / (sum(profile.sites.map((s) => s.kwp)) * YIELD);
  const out = new Map<string, Month>();
  const add = (date: string, gen: number, use: number) => {
    const key = date.slice(0, 7);
    const m = out.get(key) ?? { month: key, gen: 0, use: 0, saved: 0, days: 0 };
    m.gen += gen;
    m.use += use;
    m.saved += gen * perKwh;
    m.days++;
    out.set(key, m);
  };
  for (const d of account.days) add(d.date, sum(d.gen), d.use);
  const so = account.today.slice(0, account.now);
  add(account.date, sum(so.map((h) => sum(h.gen))), sum(so.map((h) => h.use)));
  return [...out.values()];
}

/** How much of the price the savings have paid back. */
export function payback(account: Account) {
  const saved = sum(months(account).map((m) => m.saved));
  return {
    saved,
    share: Math.min(1, saved / account.profile.price),
    yearsLeft: Math.max(0, (account.profile.price - saved) / account.yearly),
  };
}
