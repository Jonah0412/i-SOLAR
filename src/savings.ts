// Solar prices, rules and the savings estimate. One place, so the front page, the
// dashboard and the handouts quote the same numbers.
//
import { home as homeRates, homeBill, kwhFor, shopBill, type Lines } from "./tnb";

// Every price is a published Malaysian market estimate, not an offer from
// anyone. Re-check the sources before relying on them.

export const checked = "28 December 2026";

export const sources = {
  yieldTest: {
    name: "pv magazine: TÜV NORD field test of N-type and PERC panels in Malaysia, 2023",
    url: "https://www.pv-magazine.com/2023/07/26/topcon-pv-modules-energy-yield-more-than-5-ahead-of-perc/",
  },
  panel: {
    name: "Trexon: solar panel price list, 2026",
    url: "https://trexon.my/blog/solar-panel-price-list-malaysia-2026",
  },
  home: {
    name: "SolarCompare: home solar prices, June 2026",
    url: "https://solarcompare.my/blog/solar-price-malaysia",
  },
  business: {
    name: "Avera Energy: commercial solar cost, October 2026",
    url: "https://www.averaenergy.com.my/commercial-solar-cost-malaysia/",
  },
  battery: {
    name: "Northern Solar: commercial battery costs, August 2026",
    url: "https://northernsolar.com.my/bess-malaysia-commercial-battery-storage-costs/",
  },
  homeBattery: {
    name: "Solar ATAP guide: home battery prices, 2026",
    url: "https://solaratap.com.my/solar-battery-price-malaysia.html",
  },
  atap: {
    name: "Cobler: Solar ATAP rules, July 2026",
    url: "https://cobler.io/blog/solar-atap-vs-selco-malaysia",
  },
  incentives: {
    name: "Trexon: solar incentives, updated 24 December 2026",
    url: "https://trexon.my/guides/solar-incentives-malaysia",
  },
};

// What the estimate takes as given. All of them are shown to the visitor.
export const assume = {
  // kWh a year from each kWp of panels on a Malaysian roof.
  yield: 1200,
  // One modern panel.
  panelWatts: 600,
  // Roof needed for each kWp, with walkways.
  roofPerKwp: 6,
  // Battery: usable share of its size, and days a year it cycles.
  batteryUsable: 0.9,
  batteryDays: 300,
  // Panels give this much less each year.
  fade: 0.005,
  // Cleaning, checks and small repairs, as a share of the system price a year.
  upkeep: 0.01,
  // One inverter replacement in 25 years, RM for each kWp.
  inverter: 400,
};

/** Savings over 25 years, less upkeep, one inverter change and the price. */
export const lifetime = (yearly: number, price: number, kwp: number) => {
  let sum = 0;
  for (let year = 0; year < 25; year++) sum += yearly * (1 - assume.fade * year) - price * assume.upkeep;
  return sum - price - kwp * assume.inverter;
};

export type Segment = "Home" | "Business" | "Factory";
export const segments: Record<
  Segment,
  {
    // What the visitor's bill averages per kWh, RM. They can change it.
    rate: number;
    // What one kWh of solar takes off, if less than the average.
    save?: number;
    // Panels are sized to make this share of the daytime use in a year.
    cover: number;
    // Share of the solar used on site. The rest goes to the grid, allowing
    // for weekends and for the hours when use and sunshine do not line up.
    selfUse: number;
    // The most of the daytime use that panels can meet, however many there
    // are: clouds, mornings and evenings leave gaps.
    reach: number;
    // What TNB credits for each kWh sent back, RM.
    exportRate: number;
    // Share of electricity used while the sun is up.
    daytime: number;
    bill: number;
    billMax: number;
    // Solar ATAP size limit, kWp.
    limit: number;
    note: string;
  }
> = {
  Home: {
    rate: 0.4,
    cover: 1,
    selfUse: 0.7,
    reach: 0.75,
    exportRate: 0.27,
    daytime: 0.4,
    bill: 400,
    billMax: 2000,
    limit: 15,
    note: "Solar ATAP allows up to 5 kW on single phase and 15 kW on three phase.",
  },
  Business: {
    rate: 0.45,
    cover: 0.7,
    selfUse: 0.85,
    reach: 0.75,
    exportRate: 0.19,
    daytime: 0.6,
    bill: 3000,
    billMax: 30000,
    limit: 1000,
    note: "Solar ATAP allows up to your maximum demand, and no more than 1 MW.",
  },
  Factory: {
    // A medium voltage bill averages about 52 sen once demand charges are in
    // it, but solar only takes off the energy and fuel part: it does not
    // reliably lower the demand charge.
    rate: 0.52,
    save: 0.34,
    cover: 0.7,
    selfUse: 0.85,
    reach: 0.8,
    exportRate: 0.19,
    daytime: 0.65,
    bill: 60000,
    billMax: 400000,
    limit: 1000,
    note: "Solar ATAP allows up to your maximum demand, and no more than 1 MW. Demand charges are not counted as a saving.",
  },
};
export const segmentNames = Object.keys(segments) as Segment[];

export type Range = [number, number];

// Installed home systems, RM for the whole system.
export const homePrices: { kwp: number; price: Range }[] = [
  { kwp: 3, price: [12000, 15000] },
  { kwp: 5, price: [16500, 22000] },
  { kwp: 8, price: [24000, 32000] },
  { kwp: 10, price: [30000, 40000] },
  { kwp: 15, price: [45000, 65000] },
];
// Installed commercial systems, RM per kWp.
export const commercialPrices: { kwp: number; perKwp: number }[] = [
  { kwp: 50, perKwp: 2350 },
  { kwp: 100, perKwp: 2100 },
  { kwp: 300, perKwp: 1900 },
  { kwp: 500, perKwp: 1800 },
  { kwp: 1000, perKwp: 1700 },
];

// Straight-line value between the points either side of x.
function between(points: [number, number][], x: number) {
  if (x <= points[0][0]) return points[0][1];
  for (let k = 1; k < points.length; k++) {
    const [a, b] = [points[k - 1], points[k]];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return points[points.length - 1][1];
}

// Installed price of a system. Commercial figures are single published points,
// so they are shown with 10% either side.
export function systemPrice(kwp: number): Range {
  if (kwp <= 15) {
    const per = (side: 0 | 1) =>
      between(
        homePrices.map((p) => [p.kwp, p.price[side] / p.kwp]),
        kwp,
      );
    return [kwp * per(0), kwp * per(1)];
  }
  // Between the largest home size and 50 kWp, slide from one list to the other.
  const low = between(
      [
        [15, 3000],
        ...commercialPrices.map(
          (p) => [p.kwp, p.perKwp * 0.9] as [number, number],
        ),
      ],
      kwp,
    ),
    high = between(
      [
        [15, 65000 / 15],
        ...commercialPrices.map(
          (p) => [p.kwp, p.perKwp * 1.1] as [number, number],
        ),
      ],
      kwp,
    );
  return [kwp * low, kwp * high];
}

// Installed battery price. Home packs cost more per kWh than large ones.
export function batteryPrice(kwh: number): Range {
  if (kwh <= 15)
    return [
      between(
        [
          [5, 12000],
          [10, 22000],
          [15, 35000],
        ],
        kwh,
      ) * Math.min(1, kwh / 5),
      between(
        [
          [5, 18000],
          [10, 32000],
          [15, 55000],
        ],
        kwh,
      ) * Math.min(1, kwh / 5),
    ];
  if (kwh > 1000) return [kwh * 1150, kwh * 1450];
  // Published bands per kWh are RM 1,350 to 1,600 up to 200 kWh and RM 1,150
  // to 1,450 above. Totals are joined up, so a bigger pack never costs less.
  return [
    between(
      [
        [15, 35000],
        [50, 67500],
        [200, 270000],
        [250, 287500],
        [1000, 1150000],
      ],
      kwh,
    ),
    between(
      [
        [15, 55000],
        [50, 80000],
        [200, 320000],
        [250, 362500],
        [1000, 1450000],
      ],
      kwh,
    ),
  ];
}

export type Estimate = {
  kwp: number;
  panels: number;
  roof: number;
  // What held the size down, if anything did.
  limitedBy: "roof" | "rules" | null;
  // kWh a month the bill works out to.
  use: number;
  generation: number;
  used: number;
  exported: number;
  savings: number;
  battery: number;
  price: Range;
  payback: Range;
  monthlyBill: number;
  billAfter: number;
  // The bill line by line, before and after. Factories have demand charges
  // that depend on their own half-hours, so there are no lines for them.
  lines: { now: Lines; after: Lines; credit: number } | null;
};

// The largest system this building may or can fit.
export const largest = (segment: Segment, roof?: number) =>
  Math.min(
    segments[segment].limit,
    roof && roof > 0 ? roof / assume.roofPerKwp : Infinity,
  );

export type Input = {
  segment: Segment;
  bill: number;
  // What a factory's bill averages per kWh. Homes and shops use TNB's tariff.
  rate?: number;
  daytime?: number;
  roof?: number;
  battery?: boolean;
  // A size the visitor picked. Without one, the size is worked out.
  kwp?: number;
  // Units used a month, if the visitor knows them. Otherwise read from the bill.
  kwh?: number;
  // How this roof compares with a good one: 1 is facing the sun, no shade.
  sun?: number;
  // A battery of a given size, instead of one sized to the panels.
  storage?: number;
};

export function estimate({
  segment,
  bill,
  rate = segments[segment].rate,
  daytime = segments[segment].daytime,
  roof,
  battery = false,
  kwp: chosen,
  kwh,
  sun = 1,
  storage,
}: Input): Estimate {
  const s = segments[segment],
    tariff =
      segment === "Home" ? homeBill : segment === "Business" ? shopBill : null,
    paid = Math.max(0, bill),
    month = kwh && kwh > 0 ? kwh : tariff ? kwhFor(paid, tariff) : rate > 0 ? paid / rate : 0,
    use = month * 12,
    dayUse = use * daytime,
    each = assume.yield * sun,
    wanted = each > 0 ? (dayUse * s.cover) / each : 0,
    most = largest(segment, roof),
    asked = chosen ?? wanted,
    kwp = Math.floor(Math.min(asked, most) * 10 + 0.5) / 10,
    generation = kwp * each,
    direct = Math.min(generation * s.selfUse, dayUse * s.reach),
    spare = generation - direct,
    // One hour of storage for each kWp, filled from power that would be sold.
    size = !kwp ? 0 : storage !== undefined ? storage : battery ? Math.round(kwp) : 0,
    stored = Math.max(
      0,
      Math.min(spare, size * assume.batteryUsable * assume.batteryDays, use - direct),
    ),
    // Solar ATAP credits no more than is bought back from the grid.
    exported = Math.max(0, Math.min(spare - stored, use - direct - stored)),
    solar = systemPrice(kwp),
    pack = size ? batteryPrice(size) : [0, 0],
    price: Range = kwp ? [solar[0] + pack[0], solar[1] + pack[1]] : [0, 0];

  // Savings are one modelled bill against another. A figure typed in can fall
  // in a step of the tariff where no amount of use produces it, and counting
  // that gap as a saving made the smallest system look best.
  const baseline = tariff ? tariff(month).total : paid;
  let billAfter: number,
    lines: Estimate["lines"] = null;
  if (tariff) {
    const bought = Math.max(0, use - direct - stored) / 12,
      after = tariff(bought),
      // Homes are credited at the energy charge, businesses at the market price.
      paidEach =
        segment === "Home"
          ? bought > homeRates.tier
            ? homeRates.energyHigh
            : homeRates.energy
          : s.exportRate,
      credit = Math.min((exported / 12) * paidEach, after.total);
    lines = { now: tariff(month), after, credit };
    billAfter = after.total - credit;
  } else {
    const save = Math.min(rate, s.save ?? rate);
    billAfter = Math.max(
      0,
      paid - ((direct + stored) * save + exported * s.exportRate) / 12,
    );
  }
  const savings = (baseline - Math.min(baseline, billAfter)) * 12;
  billAfter = Math.max(0, paid - savings / 12);
  return {
    kwp,
    panels: Math.ceil((kwp * 1000) / assume.panelWatts),
    roof: Math.ceil(kwp * assume.roofPerKwp),
    limitedBy:
      most < asked - 1e-9
        ? roof && roof / assume.roofPerKwp <= s.limit
          ? "roof"
          : "rules"
        : null,
    use: month,
    generation,
    used: direct + stored,
    exported,
    savings,
    battery: size,
    price,
    payback: payback(savings, price),
    monthlyBill: bill,
    billAfter,
    lines,
  };
}

/** Years to get the price back, after upkeep. [0, 0] when it never does. */
export function payback(savings: number, price: Range): Range {
  const kept = savings - ((price[0] + price[1]) / 2) * assume.upkeep;
  return kept > 0 && price[1] > 0 ? [price[0] / kept, price[1] / kept] : [0, 0];
}

// The year a system has paid for itself, if it goes in at the start of this one.
export const installYear = 2027;
export function breakEven([low, high]: Range): [number, number] | null {
  if (!low || (low + high) / 2 > 25) return null;
  return [Math.floor(installYear + low), Math.floor(installYear + high)];
}

// Sizes worth showing for a building, smallest first.
const steps: Record<Segment, number[]> = {
  Home: [3, 4, 5, 6, 8, 10, 12, 15],
  Business: [10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000],
  Factory: [50, 100, 200, 300, 400, 500, 600, 750, 1000],
};
export const sizeSteps = (segment: Segment) => steps[segment];

// The size that pays for itself soonest for this bill.
export function fastest(input: Input): number {
  const most = largest(input.segment, input.roof),
    step = input.segment === "Home" ? 0.5 : input.segment === "Business" ? 1 : 5,
    least = input.segment === "Home" ? 2 : input.segment === "Business" ? 5 : 30;
  let best = 0,
    years = Infinity,
    saved = 0;
  for (let kwp = least; kwp <= most + 1e-9; kwp += step) {
    const e = estimate({ ...input, kwp });
    if (!e.payback[0]) continue;
    const p = (e.payback[0] + e.payback[1]) / 2;
    // Within a tenth of a year, the size that saves more wins.
    if (p < years - 0.1 || (p < years + 0.1 && e.savings > saved)) {
      best = e.kwp;
      years = Math.min(years, p);
      saved = e.savings;
    }
  }
  return best;
}

export const money = (v: number) =>
  "RM " +
  (v >= 10000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10
  ).toLocaleString("en-US");
export const moneyRange = ([a, b]: Range) =>
  a === b ? money(a) : `${money(a)} to ${money(b).slice(3)}`;

// What the marketplace lists. Items without a published price are quoted.
export const categories = [
  "Complete systems",
  "Panels",
  "Batteries",
  "Inverters and mounting",
  "Monitoring",
  "Services",
] as const;
export type Category = (typeof categories)[number];
export type Product = {
  id: string;
  category: Category;
  name: string;
  detail: string;
  art: "house" | "factory" | "panel" | "battery" | "inverter" | "rail" | "screen" | "tools" | "paper" | "drop" | "coin";
  price?: Range;
  unit?: string;
  source?: keyof typeof sources;
};

const home = homePrices.map(
  (p): Product => ({
    id: `home-${p.kwp}`,
    category: "Complete systems",
    name: `${p.kwp} kWp home system`,
    detail: `About ${Math.ceil((p.kwp * 1000) / assume.panelWatts)} panels and ${p.kwp * assume.roofPerKwp} m² of roof. Installed.`,
    art: "house",
    price: p.price,
    source: "home",
  }),
);
const business = commercialPrices.map(
  (p): Product => ({
    id: `biz-${p.kwp}`,
    category: "Complete systems",
    name: `${p.kwp >= 1000 ? p.kwp / 1000 + " MWp" : p.kwp + " kWp"} rooftop system`,
    detail: `About ${Math.ceil((p.kwp * 1000) / assume.panelWatts).toLocaleString("en-US")} panels. For shops, offices and factories. Installed.`,
    art: "factory",
    price: systemPrice(p.kwp),
    source: "business",
  }),
);

export const products: Product[] = [
  ...home,
  ...business,
  {
    id: "panel",
    category: "Panels",
    name: "600 W solar panel",
    detail: "Monocrystalline, about 2.7 m². Panel only, without fitting.",
    art: "panel",
    price: [0.85 * 600, 1.8 * 600],
    unit: "each",
    source: "panel",
  },
  {
    id: "bat-5",
    category: "Batteries",
    name: "5 kWh home battery",
    detail: "Keeps midday solar for the evening. Installed.",
    art: "battery",
    price: [12000, 18000],
    source: "homeBattery",
  },
  {
    id: "bat-10",
    category: "Batteries",
    name: "10 kWh home battery",
    detail: "For heavier evening use. Installed.",
    art: "battery",
    price: [22000, 32000],
    source: "homeBattery",
  },
  {
    id: "bess-100",
    category: "Batteries",
    name: "100 kWh business battery",
    detail: "Cabinet storage for shops and small factories. Installed.",
    art: "battery",
    price: [135000, 160000],
    source: "battery",
  },
  {
    id: "bess-500",
    category: "Batteries",
    name: "500 kWh ESS container",
    detail: "Container storage for factories. Installed.",
    art: "battery",
    price: [575000, 725000],
    source: "battery",
  },
  {
    id: "inverter",
    category: "Inverters and mounting",
    name: "Grid inverter",
    detail: "Turns panel power into mains power. Sized to your system.",
    art: "inverter",
  },
  {
    id: "mounting",
    category: "Inverters and mounting",
    name: "Roof mounting set",
    detail: "Rails and clamps for metal deck, tile or flat concrete roofs.",
    art: "rail",
  },
  {
    id: "monitor",
    category: "Monitoring",
    name: "I-SOLAR monitoring",
    detail: "Solar, bill, peak demand and departments on one screen.",
    art: "screen",
  },
  {
    id: "meters",
    category: "Monitoring",
    name: "Meters and sensors",
    detail: "Half-hour meters on the incomer and on each area you want to see.",
    art: "screen",
  },
  {
    id: "survey",
    category: "Services",
    name: "Site survey and design",
    detail: "Roof, wiring and load check, with a system drawing.",
    art: "tools",
  },
  {
    id: "atap",
    category: "Services",
    name: "Solar ATAP application",
    detail: "Paperwork for connecting to the grid and earning export credit.",
    art: "paper",
  },
  {
    id: "clean",
    category: "Services",
    name: "Cleaning and maintenance",
    detail: "Panel washing, checks and fault repair.",
    art: "drop",
  },
  {
    id: "finance",
    category: "Services",
    name: "Financing",
    detail: "Loan or instalment options to spread the cost.",
    art: "coin",
  },
];
