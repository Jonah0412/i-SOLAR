// Fictional staff and punch records for the attendance add-on. Nothing here
// reads a real fingerprint or card: a punch is just a row with a method name.
export type Method = "Fingerprint" | "NFC card";
export type Punch = {
  staff: string;
  time: number; // simulated seconds, the same clock as the energy readings
  dir: "in" | "out";
  method: Method;
};
export type Staff = {
  id: string;
  name: string;
  dept: string;
  shift: number; // shift start, seconds after midnight
};

const at = (h: number, m: number) => h * 3600 + m * 60;
const GRACE = 5 * 60;

// name, department, shift start, then the seeded punches earlier in the day.
type Seed = [string, string, number, [number, "in" | "out", Method][]];
const F: Method = "Fingerprint",
  N: Method = "NFC card";
const teams: Seed[][] = [
  [
    ["Aisyah Rahman", "Production", at(7, 0), [[at(6, 52), "in", F]]],
    ["Daniel Lim", "Production", at(7, 0), [[at(6, 58), "in", N]]],
    ["Priya Nair", "Quality", at(8, 0), [[at(7, 49), "in", F]]],
    ["Hafiz Ismail", "Maintenance", at(8, 0), [[at(8, 14), "in", F]]],
    ["Mei Ling Tan", "Stores", at(8, 0), [[at(7, 55), "in", N], [at(12, 5), "out", N]]],
    ["Arjun Menon", "Utilities", at(8, 0), [[at(7, 57), "in", F]]],
    ["Nurul Huda", "Office", at(9, 0), []],
    ["Kelvin Wong", "Production", at(15, 0), []],
  ],
  [
    ["Siti Aminah", "Production", at(7, 0), [[at(6, 55), "in", N]]],
    ["Jason Ong", "Production", at(7, 0), [[at(7, 11), "in", N]]],
    ["Kavitha Raj", "Quality", at(8, 0), [[at(7, 52), "in", F]]],
    ["Farid Zulkifli", "Maintenance", at(8, 0), [[at(7, 46), "in", F]]],
    ["Chong Wei Han", "Stores", at(8, 0), [[at(7, 59), "in", N]]],
    ["Deepa Kumar", "Utilities", at(8, 0), [[at(8, 2), "in", F]]],
    ["Amirul Hakim", "Office", at(9, 0), [[at(8, 50), "in", F]]],
    ["Grace Yeo", "Production", at(15, 0), []],
  ],
  [
    ["Zulhilmi Osman", "Production", at(7, 0), [[at(6, 49), "in", F]]],
    ["Cheryl Ng", "Production", at(7, 0), [[at(6, 57), "in", F]]],
    ["Suresh Pillai", "Quality", at(8, 0), [[at(8, 21), "in", N]]],
    ["Nadia Yusof", "Maintenance", at(8, 0), [[at(7, 51), "in", N]]],
    ["Benjamin Teh", "Stores", at(8, 0), []],
    ["Vimala Devi", "Utilities", at(8, 0), [[at(7, 54), "in", F], [at(13, 30), "out", F]]],
    ["Iskandar Shah", "Office", at(9, 0), [[at(8, 57), "in", N]]],
    ["Lee Jia Hui", "Production", at(15, 0), []],
  ],
];

export const staffFor = (site: number): Staff[] =>
  teams[site].map(([name, dept, shift], k) => ({
    id: "ABC"[site] + "-" + (101 + k),
    name,
    dept,
    shift,
  }));

// All punches for one site on the day of `t`, up to `t`, oldest first.
export function punchesFor(site: number, t: number, added: Punch[]): Punch[] {
  const day = Math.floor(t / 86400),
    midnight = day * 86400,
    staff = staffFor(site),
    seeded = teams[site].flatMap(([, , , list], k) =>
      list.map(([s, dir, method]) => ({
        staff: staff[k].id,
        time: midnight + s,
        dir,
        method,
      })),
    ),
    mine = added.filter(
      (p) =>
        staff.some((s) => s.id === p.staff) &&
        Math.floor(p.time / 86400) === day,
    );
  return [...seeded, ...mine]
    .filter((p) => p.time <= t)
    .sort((a, b) => a.time - b.time);
}

export type Row = Staff & {
  first?: Punch;
  last?: Punch;
  worked: number; // seconds on site today
  late: boolean;
  status: "On site" | "Left" | "Not in";
};

export function roster(site: number, t: number, added: Punch[]): Row[] {
  const all = punchesFor(site, t, added),
    midnight = Math.floor(t / 86400) * 86400;
  return staffFor(site).map((s) => {
    const mine = all.filter((p) => p.staff === s.id),
      first = mine.find((p) => p.dir === "in"),
      last = mine[mine.length - 1];
    let worked = 0,
      since: number | undefined;
    for (const p of mine) {
      if (p.dir === "in") since ??= p.time;
      else if (since != null) {
        worked += p.time - since;
        since = undefined;
      }
    }
    if (since != null) worked += t - since;
    return {
      ...s,
      first,
      last,
      worked,
      late: !!first && first.time > midnight + s.shift + GRACE,
      status: !last ? "Not in" : last.dir === "in" ? "On site" : "Left",
    };
  });
}
