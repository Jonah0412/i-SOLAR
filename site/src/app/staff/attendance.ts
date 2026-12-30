// Check-in and check-out. A demo: the days are kept in this browser only, with
// made-up history for the sample staff. No GPS: the place is the job's address.
import { useMemo, useSyncExternalStore } from "react";
import { storage } from "../ctx";
import { addDays } from "../data";
import { client } from "./server";

/** One person's day. `site` is "office" or a job's customer and place. */
export type Day = { staff: string; date: string; in?: number; out?: number; site?: string; photo?: boolean; leave?: boolean };
type Saved = { start?: string; days?: Record<string, Day> };

const KEY = "isolar.staff.attendance";
export const START = "09:00";

/** A time of day in Malaysia, as a moment. */
export const moment = (date: string, time: string) => Date.parse(`${date}T${time}:00+08:00`);
export const clock = (at: number, locale: string) => new Date(at).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" });
export const isLate = (day: Day, start: string) => !!day.in && day.in > moment(day.date, start);

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const sites = ["Senawang Food Factory, Senawang", "Suresh Raj, Nilai", "Nurul Huda, Port Dickson"];

/** Two weeks of invented days, counted back from today so the demo stays current. */
function sample(today: string): Day[] {
  if (client) return [];
  const people = ["owner", "sales", "tech1", "tech2", "support"];
  const out: Day[] = [];
  for (let back = 14, worked = 0; back >= 1; back--) {
    const date = addDays(today, -back);
    if (new Date(date + "T12:00:00Z").getUTCDay() === 0) continue;
    worked++;
    people.forEach((staff, i) => {
      const site = staff.startsWith("tech") ? sites[(worked + i) % sites.length] : "office";
      const left = moment(date, hhmm(17 * 60 + 40 + ((worked * 11 + i * 17) % 35)));
      // One day someone went home without checking out, to show the reminder.
      out.push({ staff, date, site, in: moment(date, hhmm(8 * 60 + 30 + ((worked * 7 + i * 13) % 41))), out: staff === "tech1" && back <= 2 ? undefined : left });
    });
  }
  const now = Date.now();
  for (const [staff, time, site] of [["sales", "08:51", "office"], ["tech2", "09:14", sites[0]]]) if (now >= moment(today, time)) out.push({ staff, date: today, in: moment(today, time), site });
  out.push({ staff: "support", date: today, leave: true });
  // Only the last of the forgotten days is left open.
  const open = out.filter((d) => d.staff === "tech1" && !d.out);
  open.slice(0, -1).forEach((d) => (d.out = moment(d.date, "17:55")));
  return out;
}

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    removeEventListener("storage", f);
  };
};
const read = (): Saved => {
  try {
    return (JSON.parse(storage.get(KEY)!) as Saved) ?? {};
  } catch {
    return {};
  }
};
const write = (change: (saved: Saved) => Saved) => {
  storage.set(KEY, JSON.stringify(change(read())));
  listeners.forEach((f) => f());
};

export function useAttendance(today: string) {
  const raw = useSyncExternalStore(subscribe, () => storage.get(KEY) ?? "");
  return useMemo(() => {
    const saved = read();
    const all = new Map(sample(today).map((d) => [`${d.staff}|${d.date}`, d]));
    for (const [key, day] of Object.entries(saved.days ?? {})) all.set(key, day);
    const days = [...all.values()].sort((a, b) => b.date.localeCompare(a.date));
    return {
      days,
      start: saved.start ?? START,
      of: (staff: string, date: string) => all.get(`${staff}|${date}`),
      save: (day: Day) => write((s) => ({ ...s, days: { ...s.days, [`${day.staff}|${day.date}`]: day } })),
      setStart: (start: string) => write((s) => ({ ...s, start })),
    };
  }, [raw, today]);
}
