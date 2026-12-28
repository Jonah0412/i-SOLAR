import { test } from "node:test";
import assert from "node:assert/strict";
import {
  machines,
  reading,
  battery,
  energy,
  series,
  sum,
  events,
  statusAt,
  start,
  date,
} from "../src/data";
import {
  bill,
  fuelRate,
  isPeak,
  monthBlocks,
  power,
  tariffs,
  without,
  type Block,
  type Tariff,
} from "../src/tariff";
import { layout } from "../src/layout";
import { interior } from "../src/interior";
import { pose, sceneAt, sky } from "../src/motion";
import { models } from "../src/models";
import { departments } from "../src/departments";
import { rooms } from "../src/interior";
import { load } from "../src/data";
import { deptStats } from "../src/Departments";
import { batteryPrice, breakEven, estimate, fastest, segmentNames, segments, sizeSteps, systemPrice } from "../src/savings";
import { homeBill, kwhFor, shopBill } from "../src/tnb";
import { solarDays, solarReport } from "../src/solar";

const near = (a: number, b: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);
const sites = [0, 1, 2];

test("rates match TNB's published medium-voltage figures", () => {
  assert.deepEqual(tariffs.General, {
    peak: 0.2983,
    off: 0.2983,
    capacity: 29.43,
    network: 59.84,
    retail: 200,
  });
  assert.deepEqual(tariffs["Time of Use"], {
    peak: 0.3132,
    off: 0.2723,
    capacity: 30.19,
    network: 66.87,
    retail: 200,
  });
  assert.equal(fuelRate("2026-12"), 0.0379);
  assert.equal(fuelRate("2027-01"), 0.0798);
});

test("a bill follows TNB's calculator formula", () => {
  for (const site of sites) {
    const blocks = monthBlocks(site, start);
    for (const name of Object.keys(tariffs) as Tariff[]) {
      const b = bill(blocks, name),
        r = tariffs[name],
        energyCharge = b.peakKwh * r.peak + b.offKwh * r.off,
        demand = b.md * (r.capacity + r.network),
        expected =
          energyCharge +
          b.kwh * 0.0379 +
          demand +
          200 +
          (energyCharge + demand) * 0.016;
      near(b.total, expected, 0.001);
      near(b.total, b.energy + b.fuel + b.capacity + b.network + b.retail + b.levy, 0.001);
    }
  }
});

test("the peak window is 2pm to 10pm on working weekdays", () => {
  const at = (h: number, m = 0, day = 0) => day * 86400 + h * 3600 + m * 60;
  assert.equal(isPeak(at(13, 59)), false);
  assert.equal(isPeak(at(14)), true);
  assert.equal(isPeak(at(21, 59)), true);
  assert.equal(isPeak(at(22)), false);
  assert.equal(isPeak(at(15, 0, 2)), false, "25 December is a holiday");
  assert.equal(isPeak(at(15, 0, 3)), false, "26 December 2026 is a Saturday");
});

test("demand is the highest completed half hour that the tariff bills", () => {
  const blocks = monthBlocks(0, start);
  const full = blocks.filter((b) => b.hours === 0.5);
  near(bill(blocks, "General").md, Math.max(...full.map((b) => b.net)));
  near(
    bill(blocks, "Time of Use").md,
    Math.max(...full.filter((b) => isPeak(b.from)).map((b) => b.net)),
  );
});

test("battery level and power agree, whenever it charges", () => {
  const store = machines.find((m) => m.battery)!;
  for (const charging of ["day", "night"] as const) {
    let charged = 0;
    for (let u = 0; u < 2 * 86400; u += 60) {
      const a = battery(store, u, charging),
        b = battery(store, u + 60, charging);
      assert.ok(a.soc >= 20 - 1e-9 && a.soc <= 90 + 1e-9);
      near(b.soc - a.soc, (100 * a.kw) / 60 / a.capacity, 1e-6);
      if (a.kw > 0) charged += a.kw / 60;
    }
    // Two days, one 70% charge each.
    near(charged, 2 * 0.7 * battery(store, 0).capacity, 0.001);
  }
});

test("pausing equipment never raises the bill, and pausing nothing changes nothing", () => {
  for (const site of sites) {
    const blocks = monthBlocks(site, start),
      ids = machines.filter((m) => m.i === site && m.consumer).map((m) => m.id);
    assert.equal(without(blocks, []), blocks);
    for (const name of Object.keys(tariffs) as Tariff[]) {
      const now = bill(blocks, name);
      for (const id of ids) {
        const then = bill(without(blocks, [id]), name);
        assert.ok(then.total <= now.total + 1e-6);
        assert.ok(then.md <= now.md + 1e-6);
      }
      const none = without(blocks, ids);
      assert.ok(none.every((b: Block) => b.net >= 0 && b.load >= 0));
    }
  }
});

test("charging overnight draws from the grid at night instead of the day", () => {
  const nine = 9.5 * 3600,
    night = 23 * 3600;
  assert.ok(power(0, nine, "night").net < power(0, nine, "day").net);
  assert.ok(power(0, night, "night").net > power(0, night, "day").net);
});

test("report rows, chart periods and totals add up", () => {
  for (const range of [0, 1, 2, 3]) {
    const list = machines.filter((m) => m.i === 0 && m.consumer),
      total = sum(list, (m) => energy(m, start, range)),
      periods = series(list, start, range).reduce((v, p) => v + p.v, 0);
    near(periods, total, 0.001);
  }
});

test("a warning only shows from the time it was raised", () => {
  for (const e of events) {
    const m = machines[e.id];
    if (m.status !== "Critical" && m.status !== "Warning") continue;
    assert.equal(statusAt(m, e.time - 4), "Normal");
    assert.equal(statusAt(m, e.time), m.status);
  }
});

test("it is day at noon and night at midnight", () => {
  assert.equal(sky(12 * 3600).day, 1);
  assert.equal(sky(0).night, 1);
  for (let h = 0; h < 24; h += 0.25) {
    const s = sky(h * 3600);
    assert.ok(s.dir[1] < 0, "light must come from above");
  }
});

test("every part of both scenes is drawable, and every asset is in one", () => {
  for (const site of sites)
    for (const [view, build] of [["outside", layout], ["inside", interior]] as const) {
      const { parts } = build(site),
        slots = new Set(parts.map((p) => p.j)),
        moves = new Map<number, string>();
      for (const p of parts) {
        for (const v of [p.x, p.y, p.z, p.w, p.h, p.d]) assert.ok(Number.isFinite(v));
        if (!p.move) continue;
        const key = JSON.stringify(p.move);
        assert.equal(moves.get(p.move.id!) ?? key, key, "one id, one movement");
        moves.set(p.move.id!, key);
        for (let s = 0; s < 30; s += 0.7)
          for (const v of Object.values(pose(p.move, s, 55))) assert.ok(Number.isFinite(v));
      }
      assert.ok(moves.size > 0, `${view} has moving parts`);
      models[site].assets.forEach((a, j) => {
        if (view === "inside" ? a.inside : a.position)
          assert.ok(slots.has(j), `site ${site} ${view}: asset ${j} has no parts`);
      });
    }
});

test("an offline or idle machine is not marked as running", () => {
  for (const site of sites) {
    const noon = sceneAt(models[site], 12 * 3600),
      night = sceneAt(models[site], 2 * 3600);
    models[site].assets.forEach((a, j) => {
      if (machines[a.sensor].status === "Offline") assert.equal(noon.running[j], false);
    });
    assert.equal(night.running[7], false, "no solar at 2am");
    assert.equal(night.running[11], false, "battery idle at 2am");
    assert.equal(reading(machines[models[site].assets[7].sensor], 2 * 3600), 0);
  }
  assert.equal(date(start), "2026-12-23");
});

test("every machine has its own id and exactly one department", () => {
  machines.forEach((m, k) => assert.equal(m.id, k));
  const slots = departments.flatMap((d) => d.slots).sort((a, b) => a - b);
  assert.deepEqual(slots, models[0].assets.map((_, j) => j));
  assert.deepEqual(
    departments.filter((d) => d.step).map((d) => d.step),
    [1, 2, 3, 4, 5, 6, 7],
  );
});

test("the loads shown per department add up to the factory's load", () => {
  for (const site of sites) {
    const shown = departments.map((_, d) => deptStats(site, d, start));
    near(shown.reduce((v, s) => v + s.kw, 0), load(shown[0].all, start));
    near(shown.reduce((v, s) => v + s.share, 0), 100);
  }
});

test("each machine's marker stands in its own department's room", () => {
  for (const site of sites) {
    const floor = rooms(site);
    departments.forEach((d, k) => {
      for (const j of d.slots) {
        const at = models[site].assets[j].inside;
        if (!at) continue;
        const r = floor[k];
        assert.ok(
          Math.abs(at[0] - r.x) <= r.w / 2 && Math.abs(at[2] - r.z) <= r.d / 2,
          `site ${site}: slot ${j} is outside ${d.name}`,
        );
      }
    });
  }
});

test("system and battery prices rise with size and match the published points", () => {
  assert.deepEqual(systemPrice(5), [16500, 22000]);
  assert.deepEqual(systemPrice(10), [30000, 40000]);
  near(systemPrice(100)[0], 100 * 2100 * 0.9);
  near(systemPrice(100)[1], 100 * 2100 * 1.1);
  for (const price of [systemPrice, batteryPrice]) {
    let last = [0, 0];
    for (let size = 1; size <= 1000; size += 1) {
      const [low, high] = price(size);
      assert.ok(low <= high, `size ${size}: low above high`);
      assert.ok(low >= last[0] * 0.97 && high >= last[1] * 0.97, `size ${size}: price falls`);
      last = [low, high];
    }
  }
});

test("the estimate never saves more than the bill or passes a limit", () => {
  for (const segment of segmentNames)
    for (const bill of [0, 100, 600, 5000, 60000, 400000])
      for (const battery of [false, true]) {
        const e = estimate({ segment, bill, battery });
        assert.ok(e.kwp <= segments[segment].limit);
        assert.ok(e.savings >= 0 && e.savings <= bill * 12 + 1e-6, `${segment} ${bill}`);
        assert.ok(e.used + e.exported <= e.generation + 1e-6);
        assert.ok(e.billAfter <= bill);
        if (!bill) assert.deepEqual(e.price, [0, 0]);
      }
  const tight = estimate({ segment: "Factory", bill: 60000, roof: 600 });
  assert.equal(tight.kwp, 100);
  assert.equal(tight.limitedBy, "roof");
});

test("the dashboard's solar figures agree with the readings behind them", () => {
  for (const site of sites) {
    const r = solarReport(site, start, "General");
    near(r.saved, r.without - r.withSolar);
    assert.ok(r.saved > 0 && r.generated >= r.used - 1);
    const days = solarDays(site, start);
    near(sum(days, (d) => d.solar), r.used);
    assert.equal(days.length, 23);
  }
});

test("home bills follow TNB's tariff, as in published worked examples", () => {
  // Incentive and charges at 300, 600 and 900 kWh a month.
  near(homeBill(300).incentive, -67.5);
  near(homeBill(600).incentive, -54);
  near(homeBill(900).incentive, -9);
  near(homeBill(600).energy, 162.18);
  near(homeBill(600).capacity, 27.3);
  near(homeBill(600).network, 77.1);
  assert.equal(homeBill(600).retail, 0);
  assert.equal(homeBill(601).retail, 10);
  near(homeBill(1600).energy, 1600 * 0.3703);
  near(shopBill(1000).total, (270.3 + 88.3 + 148.2) * 1.016 + 20);
});

test("a bill turns back into the kWh that made it", () => {
  for (const of of [homeBill, shopBill]) {
    let last = 0;
    for (let kwh = 50; kwh <= 5000; kwh += 25) {
      assert.ok(of(kwh).total > last, `bill falls at ${kwh} kWh`);
      last = of(kwh).total;
      near(of(kwhFor(of(kwh).total, of)).total, of(kwh).total);
    }
  }
});

test("a picked size is priced against the bill, and the fastest one pays back soonest", () => {
  const input = { segment: "Home" as const, bill: 600 };
  const small = estimate({ ...input, kwp: 3 }),
    big = estimate({ ...input, kwp: 10 });
  assert.equal(small.kwp, 3);
  assert.ok(big.billAfter < small.billAfter && big.price[0] > small.price[0]);
  near(small.lines!.now.total, 600);
  near(small.billAfter, small.lines!.after.total - small.lines!.credit);
  for (const segment of segmentNames) {
    const base = { segment, bill: segments[segment].bill },
      mid = (e: { payback: [number, number] }) => (e.payback[0] + e.payback[1]) / 2,
      best = estimate({ ...base, kwp: fastest(base) });
    for (const kwp of sizeSteps(segment))
      assert.ok(mid(best) <= mid(estimate({ ...base, kwp })) + 0.2, `${segment} ${kwp}`);
  }
  assert.equal(breakEven([4.5, 6.2])!.join("-"), "2031-2033");
  assert.equal(breakEven([30, 40]), null);
});
