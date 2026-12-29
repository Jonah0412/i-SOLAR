// The calculator's three ways of sizing a system. Built on the estimate in
// savings.ts, so every page quotes the same numbers.
import { assume, estimate, fastest, largest, lifetime, payback, sizeSteps, systemPrice, batteryPrice, type Estimate, type Range, type Segment } from "./savings";

export type Strategy = "roi" | "lite" | "independent";
export const strategies: Strategy[] = ["roi", "lite", "independent"];

export type Facing = "unsure" | "south" | "north" | "east" | "west" | "flat";
export type Tilt = "unsure" | "low" | "medium" | "steep";
export type Shade = "none" | "some" | "heavy";
export type Backup = "essential" | "more";
// A home's electricity supply. Unsure is sized as single phase, which most are.
export type Phase = "unsure" | "single" | "three";
const singlePhaseLimit = 5;

// Rules of thumb for a roof near the equator, against one that faces well,
// slopes gently and has no shade. A site visit replaces them.
export const sunFactors = {
  facing: { unsure: 1, south: 1, north: 0.98, east: 0.96, west: 0.95, flat: 0.98 } satisfies Record<Facing, number>,
  tilt: { unsure: 1, low: 0.99, medium: 1, steep: 0.91 } satisfies Record<Tilt, number>,
  shade: { none: 1, some: 0.87, heavy: 0.68 } satisfies Record<Shade, number>,
};

// The three cases shown, as shares of expected generation.
export const cases = [
  { id: "low", sun: 0.9, price: 1 },
  { id: "mid", sun: 1, price: 0.5 },
  { id: "high", sun: 1.05, price: 0 },
] as const;

export type PlanInput = {
  strategy: Strategy;
  segment: Segment;
  bill: number;
  kwh?: number;
  rate?: number;
  daytime?: number;
  // Usable roof, square metres.
  area?: number;
  budget?: number;
  facing?: Facing;
  tilt?: Tilt;
  shade?: Shade;
  battery?: boolean;
  backup?: Backup;
  phase?: Phase;
};

export type Case = { id: (typeof cases)[number]["id"]; generation: number; savings: number; years: number; long: number };

export type Plan = {
  estimate: Estimate;
  cases: Case[];
  // Over 25 years, expected case.
  long: number;
  // The same system with a battery, so its cost can be judged on its own.
  extra: { kwh: number; price: Range; savings: number; years: number } | null;
  // Why the size is what it is, when something other than the strategy set it.
  held: "roof" | "rules" | "budget" | null;
  // The budget does not reach even the smallest system.
  short: boolean;
};

const stepOf = (segment: Segment) => (segment === "Home" ? 0.5 : segment === "Business" ? 1 : 5);
const middle = (r: Range) => (r[0] + r[1]) / 2;

/** How much storage a battery choice means, in kWh, for a given system. */
export function storageFor(segment: Segment, kwp: number, strategy: Strategy, backup: Backup) {
  if (!kwp) return 0;
  if (strategy !== "independent") return Math.round(kwp);
  if (segment === "Home") return backup === "more" ? Math.max(10, Math.min(15, Math.round(kwp))) : 5;
  return Math.max(10, Math.round(kwp * (backup === "more" ? 1 : 0.5)));
}

export function plan({ strategy, segment, bill, kwh, rate, daytime, area, budget, facing = "unsure", tilt = "unsure", shade = "none", battery = false, backup = "essential", phase = "unsure" }: PlanInput): Plan | null {
  const sun = sunFactors.facing[facing] * sunFactors.tilt[tilt] * sunFactors.shade[shade],
    single = segment === "Home" && phase !== "three",
    // The single phase limit works like a roof that only holds that much.
    roof = single ? Math.min(area || Infinity, singlePhaseLimit * assume.roofPerKwp) : area,
    input = { segment, bill, kwh, rate, daytime, roof, sun };
  const most = largest(segment, roof),
    step = stepOf(segment),
    least = sizeSteps(segment)[0],
    round = (v: number) => Math.round(v / step) * step;
  const best = fastest(input);
  if (!best && strategy !== "independent") return null;

  let kwp = best;
  if (strategy === "lite") kwp = Math.min(best, Math.max(least, round(best * 0.6)));
  if (strategy === "independent") {
    // Enough panels to make what the building uses in a year.
    const use = estimate({ ...input, kwp: 0 }).use * 12;
    kwp = Math.max(best, round(use / (assume.yield * sun)));
  }
  let held: Plan["held"] = null;
  // What set the limit: the person's own roof, or the rules.
  const tight = area && area / assume.roofPerKwp <= most + 1e-9 ? "roof" : "rules";
  if (kwp > most) (held = tight), (kwp = Math.floor(most * 10) / 10);
  if (!kwp) return null;
  // fastest() already stays on the roof, so ask what it would pick on a bigger one.
  if (!held && largest(segment) > most && kwp >= most - step && fastest({ ...input, roof: undefined }) > kwp) held = tight;

  const withBattery = strategy === "independent" || battery;
  const packed = (size: number) => (withBattery ? storageFor(segment, size, strategy, backup) : 0);
  const cost = (size: number) => middle(systemPrice(size)) + (packed(size) ? middle(batteryPrice(packed(size))) : 0);
  let short = false;
  if (budget && budget > 0 && cost(kwp) > budget) {
    const floor = Math.min(least, kwp);
    while (kwp - step >= floor && cost(kwp) > budget) kwp = Math.round((kwp - step) * 10) / 10;
    short = cost(kwp) > budget;
    held = "budget";
  }

  const made = (share: number, size = kwp, storage = packed(size)) => estimate({ ...input, sun: sun * share, kwp: size, storage });
  const expected = made(1);
  const list = cases.map(({ id, sun: share, price }) => {
    const e = made(share),
      paid = e.price[0] + (e.price[1] - e.price[0]) * price,
      [years] = payback(e.savings, [paid, paid]);
    return { id, generation: e.generation, savings: e.savings, years, long: lifetime(e.savings, paid, e.kwp) };
  });

  let extra: Plan["extra"] = null;
  if (!withBattery) {
    const size = storageFor(segment, kwp, strategy, backup),
      both = made(1, kwp, size),
      price: Range = [both.price[0] - expected.price[0], both.price[1] - expected.price[1]],
      savings = Math.max(0, both.savings - expected.savings);
    if (size) extra = { kwh: size, price, savings, years: savings > 0 ? middle(price) / savings : 0 };
  }
  return { estimate: expected, cases: list, long: list[1].long, extra, held, short };
}
