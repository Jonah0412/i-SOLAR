// The quick estimate used by the website calculator and the demo dashboard, so
// the two always agree. Every number comes from content/calculator.json, and a
// home's use is read from its bill with the TNB domestic tariff.
import config from "../content/calculator.json";
import { homeBill, kwhFor } from "../../src/tnb";
import { lifetime } from "../../src/savings";
import { irec } from "./irec";

export type Building = "home" | "company" | "factory";
export type Goal = "roi" | "lite" | "independent";
export type Daytime = "day" | "mix" | "night";

export const settings = config;
/** kg of CO2 avoided for each kWh: Peninsular grid, 2024 provisional. */
const CO2_KG = 0.74;

/** kWh a month that this bill stands for. */
export const monthlyUse = (building: Building, bill: number) =>
  building === "home" ? kwhFor(bill, homeBill) : bill / config.flatRate[building];

/** The share of a bill that a system of this size is expected to take off. */
export function shareFor(building: Building, bill: number, kwp: number, most: number = config.share.independent.mix) {
  const use = monthlyUse(building, bill);
  return use > 0 ? Math.min(most, (kwp * config.yield) / 12 / use) : 0;
}

export type Quick = {
  kwp: number;
  panels: number;
  /** Roof the panels need, m². */
  roof: number;
  /** Battery size, kWh. Only for energy independence. */
  battery: number;
  /** Share of the bill saved, 0 to 1. */
  share: number;
  monthly: number;
  yearly: number;
  cost: number;
  /** Years to earn the cost back. */
  payback: number;
  /** kWh of solar made in a year. */
  generation: number;
  /** Savings over 25 years, after paying for the system and keeping it. */
  long: number;
  /** kg of CO2 avoided in a year. */
  co2: number;
  irecs: number;
  irecValue: number;
  /** What made it smaller than the goal asks for. */
  held: "roof" | "limit" | null;
};

/** The website's way into the demo dashboard, signed in as the matching sample. */
export const demoLink = (app: string, building: Building) => `${app}${app.includes("?") ? "&" : "?"}demo=${building}`;

export function quick({ building, bill, goal, daytime = "mix", area }: { building: Building; bill: number; goal: Goal; daytime?: Daytime; area?: number }): Quick | null {
  const use = monthlyUse(building, bill);
  if (!(use > 0)) return null;
  const share = config.share[goal][daytime],
    perPanel = config.panelWatts / 1000,
    asked = Math.ceil((use * share * 12) / config.yield / perPanel),
    limit = Math.floor(config.maxKwp[building] / perPanel),
    fits = area && area > 0 ? Math.floor(area / config.panelArea) : Infinity,
    panels = Math.max(0, Math.min(asked, limit, fits));
  if (!panels) return null;
  const kwp = Math.round(panels * perPanel * 100) / 100,
    held = panels < asked ? (fits < limit ? "roof" : "limit") : null,
    // A smaller system than asked for saves in proportion.
    got = held ? share * (panels / asked) : share,
    monthly = bill * got,
    yearly = monthly * 12,
    // Enough storage for the part of a day's use that falls after dark.
    battery = goal === "independent" ? Math.max(5, Math.round(((use * 12) / 365) * config.nightShare[daytime] * (panels / asked) / 5) * 5) : 0,
    cost = kwp * config.costPerKwp[building] + battery * config.costPerKwh[building],
    generation = kwp * config.yield;
  return {
    kwp,
    panels,
    roof: Math.ceil(panels * config.panelArea),
    battery,
    share: got,
    monthly,
    yearly,
    cost,
    payback: yearly > 0 ? cost / yearly : 0,
    generation,
    long: lifetime(yearly, cost, kwp),
    co2: generation * CO2_KG,
    irecs: generation / 1000,
    irecValue: (generation / 1000) * irec.perCert,
    held,
  };
}

/** Usable part of a battery, filled and emptied about once a day. */
const STORED = 30 * 0.9;

/** A system the visitor has set up: any number of panels, with or without a battery. */
export function custom({ building, bill, daytime = "mix", panels, battery = 0 }: { building: Building; bill: number; daytime?: Daytime; panels: number; battery?: number }) {
  const use = monthlyUse(building, bill);
  if (!(use > 0) || !(panels > 0)) return null;
  const kwp = Math.round(panels * config.panelWatts * 0.1) / 100,
    generation = kwp * config.yield,
    // What the panels make, as a share of what is used.
    made = generation / 12 / use,
    // Up to here it comes straight off the bill, and the rest earns a smaller
    // export credit.
    direct = Math.min(made, config.share.roi[daytime]),
    // Not used as it is made: a battery keeps some of this for the night, which
    // is worth the difference between buying power and the export credit.
    day = 1 - config.nightShare[daytime],
    stored = Math.min(Math.max(0, made - day), (battery * STORED) / use),
    share = Math.min(battery ? config.share.independent[daytime] : 0.85, direct + (made - direct) * config.exportCredit + stored * (1 - config.exportCredit)),
    monthly = bill * share,
    yearly = monthly * 12,
    cost = kwp * config.costPerKwp[building] + battery * config.costPerKwh[building];
  return {
    kwp,
    panels,
    roof: Math.ceil(panels * config.panelArea),
    battery,
    share,
    /** Share of the power used that comes from this roof. */
    own: Math.min(made, day) + stored,
    /** Share of the power used that goes through the battery. */
    stored,
    /** Battery size, kWh, that would hold a day's spare solar. */
    spare: (Math.max(0, made - day) * use) / STORED,
    monthly,
    yearly,
    cost,
    payback: yearly > 0 ? cost / yearly : 0,
    long: lifetime(yearly, cost, kwp),
    co2: generation * CO2_KG,
    irecs: generation / 1000,
    irecValue: (generation / 1000) * irec.perCert,
  };
}

/** The monthly payment if the price is spread over some years, at the sample rate. */
export function instalment(price: number, years: number) {
  const r = config.loanRate / 12,
    n = years * 12;
  return r ? (price * r) / (1 - (1 + r) ** -n) : price / n;
}
