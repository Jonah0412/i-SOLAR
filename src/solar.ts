// What the solar panels and the battery are worth to one site this month, worked
// out from the simulated half hours and TNB's rates.
import { date, energy, intervals, machines } from "./data";
import { assume, systemPrice, type Range } from "./savings";
import { bill, KWTBB, monthBlocks, type Tariff } from "./tariff";

export function solarReport(site: number, t: number, tariff: Tariff) {
  const own = machines.filter((m) => m.i === site),
    pv = own.find((m) => m.solar)!,
    store = own.find((m) => m.battery)!,
    blocks = monthBlocks(site, t),
    // The same half hours supplied three ways.
    without = bill(blocks, tariff, "load"),
    withSolar = bill(blocks, tariff, "solar"),
    withBoth = bill(blocks, tariff, "net"),
    night = bill(monthBlocks(site, t, "night"), tariff, "net"),
    kwp = Math.round(pv.base),
    days = Math.max(1, (t - intervals(t, 3)[0].from) / 86400),
    generated = energy(pv, t, 3),
    used = blocks.reduce((v, b) => v + (b.load - b.solar) * b.hours, 0),
    // Energy and fuel charges avoided. A year's figure leaves the demand
    // charge out, because one cloudy half hour can still set the peak.
    units =
      (without.energy - withSolar.energy) * (1 + KWTBB) +
      (without.fuel - withSolar.fuel),
    yearlyKwh = (generated / days) * 365,
    yearly = (units / days) * 365,
    price: Range = systemPrice(kwp);
  return {
    pv,
    store,
    kwp,
    panels: Math.ceil((kwp * 1000) / assume.panelWatts),
    roof: kwp * assume.roofPerKwp,
    generated,
    used,
    // Solar the site could not take, which would earn export credit.
    spare: Math.max(0, generated - used),
    without: without.total,
    withSolar: withSolar.total,
    withBoth: withBoth.total,
    night: night.total,
    saved: without.total - withSolar.total,
    fromDemand:
      (without.capacity + without.network - withSolar.capacity - withSolar.network) *
      (1 + KWTBB),
    battery: withSolar.total - withBoth.total,
    yearlyKwh,
    yearly,
    price,
    payback: (yearly > 0
      ? [price[0] / yearly, price[1] / yearly]
      : [0, 0]) as Range,
  };
}

// Solar used and power bought, for each day of the month so far.
export function solarDays(site: number, t: number) {
  const out: { day: string; solar: number; grid: number }[] = [];
  for (const b of monthBlocks(site, t)) {
    const day = date(b.from);
    if (out[out.length - 1]?.day !== day) out.push({ day, solar: 0, grid: 0 });
    const row = out[out.length - 1];
    row.solar += (b.load - b.solar) * b.hours;
    row.grid += b.net * b.hours;
  }
  return out;
}
