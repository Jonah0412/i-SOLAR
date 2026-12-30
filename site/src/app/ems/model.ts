// EMS data: what equipment a system has, what has
// been switched or set, and what that means right now. It is all simulated and
// kept in this browser. Real inverter, battery and charger APIs would replace
// `read`, `change` and `live`; the screen need not change.
import { useMemo, useSyncExternalStore } from "react";
import { storage } from "../ctx";
import { sum, type Account, type Member, type Profile } from "../data";

export type Mode = "self" | "backup" | "tou";
export const modes: Mode[] = ["self", "backup", "tou"];
export type Settings = {
  /** Ids of inverters and strings that are switched off. */
  off: string[];
  mode: Mode;
  /** Share of the battery kept back, per cent. */
  reserve: number;
  ev: { on: boolean; limit: number; from: string; to: string };
  /** Most the site may send to the grid, kW. */
  exportLimit: number;
  rules: { low: number; offline: boolean };
  /** Where the battery stood when its settings were last changed, so that a change works from then on. */
  from?: { date: string; hour: number; held: number };
};
export type Entry = { at: number; by: string; action: string; values?: Record<string, string | number> };
type Saved = { settings: Partial<Settings>; log: Entry[] };

// ---------- equipment ----------

export type Inverter = { id: string; site: string; n: number; kw: number; strings: string[] };
export const STRINGS = 4;

export function inverters(profile: Profile): Inverter[] {
  const each = profile.segment === "Factory" ? 50 : 15;
  return profile.sites.flatMap((site) => {
    const count = Math.max(1, Math.ceil(site.kwp / each));
    return Array.from({ length: count }, (_, i) => {
      const id = `${site.id}-${i + 1}`;
      return { id, site: site.id, n: i + 1, kw: site.kwp / count, strings: Array.from({ length: STRINGS }, (_, s) => `${id}-${s + 1}`) };
    });
  });
}

/** The one string the sample data has losing output, on a roof marked low. */
export const faulty = (profile: Profile, inverter: Inverter) => !!profile.sites.find((s) => s.id === inverter.site)?.low && inverter.n === Math.min(2, Math.ceil((profile.sites.find((s) => s.id === inverter.site)?.kwp ?? 1) / 50));

/** Share of an inverter's strings that are producing, from 0 to 1. */
export const share = (inverter: Inverter, off: string[]) => (off.includes(inverter.id) ? 0 : inverter.strings.filter((s) => !off.includes(s)).length / inverter.strings.length);

// ---------- settings and log ----------

const key = (id: string) => `isolar.ems.${id}`;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    removeEventListener("storage", f);
  };
};

export const defaults = (profile: Profile): Settings => ({
  off: [],
  mode: "self",
  reserve: 20,
  ev: { on: false, limit: profile.ev?.kw ?? 7, from: "10:00", to: "16:00" },
  exportLimit: Math.round(sum(profile.sites.map((s) => s.kwp))),
  rules: { low: 75, offline: true },
});

function read(id: string): Saved {
  try {
    const saved = JSON.parse(storage.get(key(id))!) as Saved;
    return { settings: saved.settings ?? {}, log: saved.log ?? [] };
  } catch {
    return { settings: {}, log: [] };
  }
}

/** The current settings and log of one system, and the way to change them. */
export function useEms(profile: Profile) {
  const raw = useSyncExternalStore(subscribe, () => storage.get(key(profile.id)) ?? "");
  return useMemo(() => {
    const saved = read(profile.id);
    const settings: Settings = { ...defaults(profile), ...saved.settings };
    /** Saves a change and writes down who made it. */
    const change = (patch: Partial<Settings>, entry: Omit<Entry, "at">) => {
      const now = read(profile.id);
      storage.set(key(profile.id), JSON.stringify({ settings: { ...now.settings, ...patch }, log: [{ at: Date.now(), ...entry }, ...now.log].slice(0, 60) }));
      listeners.forEach((f) => f());
    };
    return { settings, log: saved.log, change };
  }, [raw, profile]);
}

// ---------- what is happening now ----------

export type Live = {
  /** Made by each inverter this hour, kW. */
  each: Record<string, number>;
  made: number;
  used: number;
  ev: number;
  battery: { level: number; flow: number } | null;
  /** Positive: bought from TNB. Negative: sent to the grid. */
  grid: number;
  /** Held back by the export limit, kW. */
  held: number;
};

/** The battery through the whole day, hour by hour: filled from spare sun, and
    drawn on as the chosen mode allows. Hours after now are what is expected. */
export function batteryDay(account: Account, s: Settings): { flows: number[]; held: number; size: number } | null {
  const { profile, today, now, date } = account;
  if (!profile.battery) return null;
  const list = inverters(profile);
  const size = profile.battery.kwh;
  const power = size / 2;
  const floor = (size * s.reserve) / 100;
  const since = s.from?.date === date && s.from.hour <= now ? s.from : null;
  let held = size * 0.35;
  let atNow = held;
  const flows: number[] = [];
  for (let h = 0; h < today.length; h++) {
    const changed = since?.hour === h;
    if (changed) held = since!.held;
    const made = sum(list.map((i) => (today[h].gen[profile.sites.findIndex((x) => x.id === i.site)] * i.kw * share(i, s.off)) / profile.sites.find((x) => x.id === i.site)!.kwp));
    const spare = made - today[h].use - (h === now && s.ev.on && profile.ev ? Math.min(s.ev.limit, profile.ev.kw) : 0);
    const mayDraw = s.mode === "self" || (s.mode === "tou" && h >= 14 && h < 22);
    const flow = spare > 0 ? Math.min(spare, size - held, power) : mayDraw ? -Math.min(-spare, Math.max(0, held - floor), power) : 0;
    flows.push(flow);
    // The hour of the change is already counted in where it stood.
    if (!changed) held += flow;
    if (h === now) atNow = held;
  }
  return { flows, held: atNow, size };
}

function store(account: Account, s: Settings): Live["battery"] {
  const day = batteryDay(account, s);
  return day && { level: day.held / day.size, flow: day.flows[account.now] };
}

export function live(account: Account, s: Settings): Live {
  const { profile, today, now } = account;
  const list = inverters(profile);
  const siteKw = (hour: number, id: string) => today[hour].gen[profile.sites.findIndex((x) => x.id === id)];
  const at = (hour: number) =>
    Object.fromEntries(list.map((i) => [i.id, (siteKw(hour, i.site) * i.kw * share(i, s.off)) / profile.sites.find((x) => x.id === i.site)!.kwp]));
  const each = at(now);
  let made = sum(Object.values(each));
  const ev = s.ev.on && profile.ev ? Math.min(s.ev.limit, profile.ev.kw) : 0;
  const used = today[now].use + ev;

  const battery = store(account, s);

  let grid = used - made + (battery?.flow ?? 0);
  const over = Math.max(0, -grid - s.exportLimit);
  // The inverters make less rather than send more than allowed.
  if (over > 0) {
    const scale = (made - over) / made;
    for (const id in each) each[id] *= scale;
    made -= over;
    grid += over;
  }
  return { each, made, used, ev, battery, grid, held: over };
}

// ---------- who is looking ----------

/** Who is using the screen, and whether they may change things. */
export type Actor = { name: string; may: boolean; staff?: boolean };

export const teamKey = (id: string) => `isolar.app.${id}.team`;
export function teamOf(profile: Pick<Profile, "id" | "team">): Member[] {
  try {
    return (JSON.parse(storage.get(teamKey(profile.id))!) as Member[]) ?? profile.team ?? [];
  } catch {
    return profile.team ?? [];
  }
}
