// TNB tariffs for Peninsular Malaysia from 1 July 2025 (RP4), in RM per kWh
// unless said otherwise. One place to update when TNB changes them.
//
// Left out on purpose: the monthly fuel adjustment (AFA), which changes every
// month, and maximum-demand charges, which only medium voltage users pay.

export const home = {
  energy: 0.2703,
  // Above this many kWh a month, every kWh is charged at the higher rate.
  tier: 1500,
  energyHigh: 0.3703,
  capacity: 0.0455,
  network: 0.1285,
  // RM a month, not charged at or below retailFree kWh.
  retail: 10,
  retailFree: 600,
};
// Energy efficiency incentive for homes: [up to kWh a month, RM off each kWh].
export const incentive: [number, number][] = [
  [200, 0.25], [250, 0.245], [300, 0.225], [350, 0.21], [400, 0.17],
  [450, 0.145], [500, 0.12], [550, 0.105], [600, 0.09], [650, 0.075],
  [700, 0.055], [750, 0.045], [800, 0.04], [850, 0.025], [900, 0.01],
  [1000, 0.005],
];
// Low voltage general: shoplots, offices and small workshops.
export const shop = { energy: 0.2703, capacity: 0.0883, network: 0.1482, retail: 20 };
// Renewable energy fund, on homes above 300 kWh and on businesses.
export const levyRate = 0.016;
// Service tax, on the part of a home's use above 600 kWh.
export const taxRate = 0.08;
export const taxFree = 600;

export type Lines = {
  energy: number;
  capacity: number;
  network: number;
  incentive: number;
  retail: number;
  levy: number;
  tax: number;
  total: number;
};

const sum = (l: Omit<Lines, "total">): Lines => ({
  ...l,
  total: l.energy + l.capacity + l.network + l.incentive + l.retail + l.levy + l.tax,
});

export function homeBill(kwh: number): Lines {
  const k = Math.max(0, kwh),
    energy = k * (k > home.tier ? home.energyHigh : home.energy),
    capacity = k * home.capacity,
    network = k * home.network,
    off = -k * (incentive.find(([to]) => k <= to)?.[1] ?? 0),
    retail = k > home.retailFree ? home.retail : 0,
    levy = k > 300 ? (energy + capacity + network + off) * levyRate : 0,
    tax =
      k > taxFree
        ? (energy + capacity + network + off + retail) * ((k - taxFree) / k) * taxRate
        : 0;
  return sum({ energy, capacity, network, incentive: off, retail, levy, tax });
}

export function shopBill(kwh: number): Lines {
  const k = Math.max(0, kwh),
    energy = k * shop.energy,
    capacity = k * shop.capacity,
    network = k * shop.network,
    retail = k ? shop.retail : 0;
  return sum({
    energy,
    capacity,
    network,
    incentive: 0,
    retail,
    levy: (energy + capacity + network) * levyRate,
    tax: 0,
  });
}

// How many kWh a month produce this bill. A bill only rises with use, so
// halving the range finds it.
export function kwhFor(bill: number, of: (kwh: number) => Lines) {
  if (bill <= 0) return 0;
  let low = 0,
    high = 1e8;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (of(mid).total < bill) low = mid;
    else high = mid;
  }
  // A bill steps up where a tariff band ends, so some figures cannot be made
  // by any amount of use. Those are read as the lower side of the step: the
  // higher one would credit solar with a saving that is only the step itself.
  return of(high).total <= bill + 0.5 ? high : low;
}
