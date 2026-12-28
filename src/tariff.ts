// What the site would pay TNB, worked out from the simulated readings. Nothing
// here reads a meter or a real bill.
import {
  machines,
  reading,
  battery,
  date,
  intervals,
  events,
  type Charging,
  type M,
} from "./data";

// Medium-voltage non-domestic rates in RM, as published in TNB's own bill
// calculator (mytnb.com.my/tariff, file js/rates.js), read on 28 December 2026.
export const tariffs = {
  General: {
    peak: 0.2983,
    off: 0.2983,
    capacity: 29.43,
    network: 59.84,
    retail: 200,
  },
  "Time of Use": {
    peak: 0.3132,
    off: 0.2723,
    capacity: 30.19,
    network: 66.87,
    retail: 200,
  },
};
// Automatic fuel adjustment in RM per kWh, by bill month, from the same file.
// TNB marks the 2027 figures as forecasts.
export const fuelRates: Record<string, number> = {
  "2026-10": 0.0361,
  "2026-11": 0.036,
  "2026-12": 0.0379,
  "2027-01": 0.0798,
  "2027-02": 0.0599,
  "2027-03": 0.0717,
};
export const fuelRate = (month: string) =>
  fuelRates[month] ?? (month < "2026-10" ? fuelRates["2026-10"] : fuelRates["2027-03"]);
// Renewable energy fund levy, on energy, capacity and network charges.
export const KWTBB = 0.016;
export type Tariff = keyof typeof tariffs;
export const tariffNames = Object.keys(tariffs) as Tariff[];

// Public holidays that fall inside the demo's dates.
const holidays = ["2026-12-25", "2027-01-01"];
export const hourOf = (t: number) => (((t % 86400) + 86400) % 86400) / 3600;
export function isPeak(t: number) {
  const day = new Date(date(t)).getUTCDay(),
    h = hourOf(t);
  return (
    day > 0 && day < 6 && !holidays.includes(date(t)) && h >= 14 && h < 22
  );
}

// Three ways of supplying the same site, in kW.
export type Power = { load: number; solar: number; net: number };
export function power(
  site: number,
  t: number,
  charging: Charging = "day",
): Power {
  let load = 0,
    sun = 0,
    batt = 0;
  for (const m of machines) {
    if (m.i !== site) continue;
    if (m.consumer) load += reading(m, t);
    else if (m.solar) sun += reading(m, t);
    else batt += battery(m, t, charging).kw;
  }
  return {
    load,
    solar: Math.max(0, load - sun),
    net: Math.max(0, load - sun + batt),
  };
}

// A half hour, the period TNB measures maximum demand over.
export type Block = Power & { from: number; hours: number };
const SLOT = 1800,
  STEP = 120;
const cache = new Map<string, Block>();
function block(
  site: number,
  from: number,
  to: number,
  charging: Charging = "day",
): Block {
  const key = site + ":" + charging + ":" + from,
    complete = to - from === SLOT;
  const hit = complete && cache.get(key);
  if (hit) return hit;
  const b = { from, hours: (to - from) / 3600, load: 0, solar: 0, net: 0 };
  let n = 0;
  for (let u = from + STEP / 2; u < to || !n; u += STEP) {
    const p = power(site, Math.min(u, to), charging);
    b.load += p.load;
    b.solar += p.solar;
    b.net += p.net;
    n++;
  }
  b.load /= n;
  b.solar /= n;
  b.net /= n;
  if (complete) cache.set(key, b);
  return b;
}
// Every half hour from the start of the month to t. The last one may be partial.
export function monthBlocks(
  site: number,
  t: number,
  charging: Charging = "day",
): Block[] {
  const first = intervals(t, 3)[0].from,
    out: Block[] = [];
  for (let from = first; from < t; from += SLOT)
    out.push(block(site, from, Math.min(t, from + SLOT), charging));
  return out;
}

export type Scenario = keyof Power;
// `month` picks another month's fuel adjustment, to show what is coming.
export function bill(
  blocks: Block[],
  tariff: Tariff,
  key: Scenario = "net",
  month = blocks.length ? date(blocks[0].from).slice(0, 7) : "2026-12",
) {
  const rate = tariffs[tariff];
  let md = 0,
    mdAt: number | null = null,
    peakKwh = 0,
    offKwh = 0;
  for (const b of blocks) {
    const peak = isPeak(b.from);
    if (peak) peakKwh += b[key] * b.hours;
    else offKwh += b[key] * b.hours;
    // TNB bills demand on completed half hours; Time of Use only in the peak.
    if (b.hours === 0.5 && (tariff === "General" || peak) && b[key] > md) {
      md = b[key];
      mdAt = b.from;
    }
  }
  const energy = peakKwh * rate.peak + offKwh * rate.off,
    capacity = md * rate.capacity,
    network = md * rate.network,
    retail = rate.retail,
    fuel = (peakKwh + offKwh) * fuelRate(month),
    levy = (energy + capacity + network) * KWTBB;
  return {
    md,
    mdAt,
    peakKwh,
    offKwh,
    kwh: peakKwh + offKwh,
    energy,
    capacity,
    network,
    retail,
    fuel,
    levy,
    total: energy + fuel + capacity + network + retail + levy,
  };
}

// The same half hours with some equipment paused every weekday from 2pm to
// 10pm, for pricing a change before anyone makes it.
export function without(blocks: Block[], ids: number[]): Block[] {
  if (!ids.length) return blocks;
  return blocks.map((b) => {
    if (!isPeak(b.from)) return b;
    const end = b.from + b.hours * 3600;
    let off = 0,
      n = 0;
    for (let u = b.from + STEP / 2; u < end || !n; u += STEP, n++)
      for (const id of ids) off += reading(machines[id], Math.min(u, end));
    off /= n;
    return {
      ...b,
      load: Math.max(0, b.load - off),
      solar: Math.max(0, b.solar - off),
      net: Math.max(0, b.net - off),
    };
  });
}

// Where the current half hour ends up if the load stays as it is now.
export function projection(site: number, t: number) {
  const from = Math.floor(t / SLOT) * SLOT,
    now = power(site, t).net,
    done = t - from,
    avg = done ? block(site, from, t).net : now;
  return {
    from,
    now,
    kw: (avg * done + now * (SLOT - done)) / SLOT,
    left: SLOT - done,
  };
}

// Energy Efficiency and Conservation Act 2024: 21,600 GJ in 12 months.
export const EECA_GJ = 21600;
export function yearlyGJ(blocks: Block[]) {
  const hours = blocks.reduce((v, b) => v + b.hours, 0);
  if (hours < 24) return null;
  const kwh = blocks.reduce((v, b) => v + b.load * b.hours, 0);
  return ((kwh / hours) * 8760 * 3.6) / 1000;
}

export const eventFor = (m: M) => events.find((e) => e.id === m.id)?.msg;
