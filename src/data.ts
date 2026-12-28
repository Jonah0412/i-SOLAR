import { departments, deptOf } from "./departments";

export const sites = ["Factory A", "Factory B", "Factory C"],
  zones = departments.map((d) => d.name);
export const colors: Record<string, string> = {
  Normal: "#42dfa5",
  Warning: "#ffb64b",
  Critical: "#ff606d",
  Offline: "#8b9bb1",
};
export const palette = [
  "#4d7c0f",
  "#7a4fc4",
  "#d9660f",
  "#1f6fb2",
  "#c2408a",
  "#8a7a0c",
  "#0089a8",
];
export const f = (v: number, n = 1) =>
  v.toLocaleString("en-US", {
    minimumFractionDigits: n,
    maximumFractionDigits: n,
  });
export const start = 14 * 3600 + 32 * 60;
export const clock = (t: number) =>
  new Date(t * 1000).toISOString().slice(11, 19);
export const date = (t: number) =>
  new Date(Date.UTC(2026, 11, 23) + t * 1000).toISOString().slice(0, 10);
export const rangeNames = ["Today", "7 days", "30 days", "This month"];
// An id is always the asset's index in `machines`. See `assetId` for how they are
// numbered, so saved acknowledgements and events still match.
const assetNames = [
  "Air compressor",
  "Cleanroom air system",
  "Lighting",
  "Chiller",
  "Water pump",
  "Cooling tower",
  "AHU",
  "Solar meter",
  "Turret ATE handler",
  "Linear pick-and-place",
  "Hybrid ATE handler",
  "ESS container",
  "Wafer saw",
  "Die bonder bank",
  "Wire bonder bank",
  "Moulding press",
  "Trim and form press",
  "Tape and reel machine",
];
// Nominal kW at Factory A. For solar, the panels' kWp; for the battery, its
// power converter rating.
const rated = [
  78, 132, 23, 106, 38, 56, 48, 260, 5.5, 4.2, 6.8, 100, 14, 19, 34, 46, 11, 6,
];
const siteScale = [1, 0.71, 1.28];
// Ids are stable across versions: 0 to 23, then 24 to 35, then the line
// machines from 36.
export const assetId = (i: number, j: number) =>
  j < 8 ? i * 8 + j : j < 12 ? 24 + i * 4 + (j - 8) : 36 + i * 6 + (j - 12);

function asset(i: number, j: number) {
  const id = assetId(i, j),
    status =
      id === 0
        ? "Critical"
        : id === 4
          ? "Warning"
          : id === 5 || id === 18
            ? "Offline"
            : "Normal";
  return {
    id,
    i,
    j,
    name: assetNames[j] + " 0" + (i + 1),
    zone: departments[deptOf(j)].name,
    status,
    solar: j === 7,
    battery: j === 11,
    // Only consumers count towards demand, energy and cost.
    consumer: j !== 7 && j !== 11,
    base:
      status === "Offline"
        ? 0
        : rated[j] * siteScale[i] * (j === 11 ? 1 : 1 + 0.07 * Math.sin(id * 4)),
  };
}
export const machines = [
  ...sites.flatMap((_, i) => assetNames.slice(0, 8).map((_, j) => asset(i, j))),
  ...sites.flatMap((_, i) => [8, 9, 10, 11].map((j) => asset(i, j))),
  ...sites.flatMap((_, i) =>
    [12, 13, 14, 15, 16, 17].map((j) => asset(i, j)),
  ),
];
export type M = (typeof machines)[number];

// A fixed daily schedule built around TNB's 14:00 to 22:00 peak window:
// discharge from 14:00 to 19:00 while the factory is still busy, and recharge
// for five hours either in the day (from 09:00) or overnight (from 22:00).
// State of charge is the integral of the power, so the two agree.
export type Charging = "day" | "night";
export function battery(m: M, t: number, charging: Charging = "day") {
  const h = (((t % 86400) + 86400) % 86400) / 3600,
    capacity = 500 * siteScale[m.i],
    rate = (capacity * 0.7) / 5,
    // Hours since charging began, and hours from then until discharge at 14:00.
    begin = charging === "day" ? 9 : 22,
    since = (h - begin + 24) % 24,
    wait = (14 - begin + 24) % 24;
  let soc = 20,
    kw = 0;
  if (h >= 14 && h < 19) {
    soc = 90 - 14 * (h - 14);
    kw = -rate;
  } else if (since < 5) {
    soc = 20 + 14 * since;
    kw = rate;
  } else if (since < wait) soc = 90;
  return {
    soc,
    kw,
    capacity,
    mode: kw > 0 ? "Charging" : kw < 0 ? "Discharging" : "Idle",
  };
}

export function reading(m: M, t: number) {
  if (m.battery) return Math.round(10 * Math.abs(battery(m, t).kw)) / 10;
  const h = (((t % 86400) + 86400) % 86400) / 3600,
    d = Math.floor(t / 86400);
  // Solar averages about 3.3 full-power hours a day, or 1,200 kWh a year from
  // each kWp: the same yield the front page's calculator assumes.
  const profile = m.solar
    ? 0.55 * Math.max(0, Math.sin(((h - 6.5) * Math.PI) / 12)) ** 2
    : 0.36 +
      0.58 / (1 + Math.exp(7 - h)) / (1 + Math.exp(h - 19)) +
      0.04 * Math.cos(h * 1.4 + m.j);
  return (
    Math.round(
      10 *
        m.base *
        profile *
        (1 +
          0.063 * Math.sin(t / 660 + m.id) +
          0.032 * Math.cos(t / 144 + m.j) +
          0.016 * Math.sin(t / 8 + m.id) +
          0.078 * Math.sin(d * 2 + m.i)),
    ) / 10
  );
}

// Demo production figures for the three test handlers.
export function handlerStats(m: M, t: number) {
  if (m.j < 8 || m.j > 10) return null;
  const rate = [42000, 12000, 24000][m.j - 8],
    wave = Math.sin(t / 420 + m.id);
  return {
    uph: Math.round((rate * (1 + 0.03 * wave)) / 10) * 10,
    yield: 98.4 + 0.5 * Math.sin(t / 900 + m.j),
    today: Math.round((rate * 0.82 * (((t % 86400) + 86400) % 86400)) / 3600),
  };
}

export const temp = (m: M, t: number) =>
  m.base
    ? f(
        (m.id === 0
          ? 97
          : m.id === 4
            ? 74
            : m.j < 8
              ? 31 + m.j * 2
              : [34, 33, 36, 27, 29, 41, 38, 52, 33, 30][m.j - 8]) +
          Math.sin(t / 40),
      ) + "°C"
    : "—";
export const sum = (ms: M[], fn: (m: M) => number) =>
  ms.reduce((v, m) => v + fn(m), 0);
export const load = (ms: M[], t: number) =>
  sum(ms, (m) => (m.consumer ? reading(m, t) : 0));
const cache = new Map<number, Float64Array>();
// Prefix integrals of 4-second sample-and-hold power for one day, in kWh.
function dayTotals(m: M, d: number) {
  const key = d * 100 + m.id;
  let a = cache.get(key);
  if (!a) {
    a = new Float64Array(21601);
    for (let k = 0; k < 21600; k++)
      a[k + 1] = a[k] + reading(m, d * 86400 + k * 4) / 900;
    cache.set(key, a);
  }
  return a;
}
// kWh between two times of one day. `to` may be the following midnight.
function used(m: M, from: number, to: number) {
  const d = Math.floor(from / 86400),
    a = dayTotals(m, d),
    at = (t: number) => a[Math.floor((t - d * 86400) / 4)];
  return at(to) - at(from);
}
// The periods of a range, ending at t: hours for Today, otherwise days.
// Totals, chart rows, sampled peaks and the CSV all use these boundaries.
export function intervals(t: number, r = 0) {
  const day = Math.floor(t / 86400),
    days = [1, 7, 30, new Date(date(t)).getUTCDate()][r],
    first = (day - days + 1) * 86400,
    step = r ? 86400 : 3600;
  return Array.from(
    { length: Math.floor((t - first) / step) + 1 },
    (_, k) => {
      const from = first + k * step;
      return { from, to: Math.min(t, from + step) };
    },
  );
}
export const energy = (m: M, t: number, r = 0) =>
  intervals(t, r).reduce((v, p) => v + used(m, p.from, p.to), 0);
export function series(ms: M[], t: number, r: number) {
  return intervals(t, r).map((p) => ({
    ...p,
    label: r ? date(p.from) : clock(p.from).slice(0, 5),
    v: sum(ms, (m) => used(m, p.from, p.to)),
  }));
}
export const events = [
  { id: 0, time: start - 180, msg: "Discharge temperature high" },
  { id: 4, time: start - 720, msg: "Pump temperature elevated" },
  { id: 5, time: start - 1460, msg: "Telemetry unavailable" },
  { id: 7, time: start - 2312, msg: "Generation stable" },
  { id: 11, time: start - 930, msg: "Cooling cycle complete" },
  { id: 18, time: start - 1900, msg: "Telemetry unavailable" },
  { id: 22, time: start - 3500, msg: "Airflow normal" },
];

// What an asset's status was at a given moment: a warning or fault only counts
// from the time it was first reported.
export function statusAt(m: M, t: number) {
  if (m.status !== "Critical" && m.status !== "Warning") return m.status;
  const raised = events.find((e) => e.id === m.id);
  return raised && t < raised.time ? "Normal" : m.status;
}
