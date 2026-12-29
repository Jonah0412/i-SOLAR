import React from "react";
import { ExportButton } from "./export";
import { f, date, clock, sites } from "./data";
import { Bars, Gauge } from "./ui";
import WhatIf from "./WhatIf";
import {
  EECA_GJ,
  KWTBB,
  bill,
  fuelRate,
  isPeak,
  monthBlocks,
  projection,
  tariffNames,
  tariffs,
  yearlyGJ,
  type Tariff,
} from "./tariff";

export const rm = (v: number, n = 0) => "RM " + f(v, n);
export const when = (t: number) =>
  new Date(date(t)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }) +
  ", " +
  clock(t).slice(0, 5);

export function TariffTabs({
  tariff,
  setTariff,
}: {
  tariff: Tariff;
  setTariff: (t: Tariff) => void;
}) {
  return (
    <div className="tabs" role="group" aria-label="Tariff">
      {tariffNames.map((name) => (
        <button
          key={name}
          className={tariff === name ? "on" : ""}
          aria-pressed={tariff === name}
          onClick={() => setTariff(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

// The half hour in progress against the highest so far this month.
export function Demand({
  site,
  t,
  tariff,
}: {
  site: number;
  t: number;
  tariff: Tariff;
}) {
  const p = projection(site, t),
    md = bill(monthBlocks(site, t), tariff).md,
    counts = tariff === "General" || isPeak(p.from),
    over = counts && md > 0 && p.kw > md,
    cost =
      (p.kw - md) *
      (tariffs[tariff].capacity + tariffs[tariff].network) *
      (1 + KWTBB);
  return (
    <>
      <Gauge value={p.kw} limit={md} unit="kW this half hour" />
      <div className="legend">
        <span>
          <i className="now" />
          Heading for {f(p.kw, 0)} kW
        </span>
        <span>
          <i className="limit" />
          Month's highest {f(md, 0)} kW
        </span>
      </div>
      <p className={over ? "verdict warn" : "verdict"}>
        {!counts
          ? "Outside the 2pm to 10pm weekday peak, so this half hour adds no demand charge."
          : over
            ? `Above this month's highest. The demand charges would rise by ${rm(cost)} unless load drops by ${clock(p.from + 1800).slice(0, 5)}.`
            : md
              ? `${f(md - p.kw, 0)} kW of room before the demand charges go up.`
              : "No completed half hour counts towards demand yet this month."}
      </p>
    </>
  );
}

export default function Bill({
  site,
  t,
  tariff,
  setTariff,
}: {
  site: number;
  t: number;
  tariff: Tariff;
  setTariff: (t: Tariff) => void;
}) {
  const blocks = monthBlocks(site, t),
    bills = tariffNames.map((name) => bill(blocks, name)),
    mine = bills[tariffNames.indexOf(tariff)],
    cheaper = bills[0].total <= bills[1].total ? 0 : 1,
    plain = bill(blocks, tariff, "load").total,
    sunOnly = bill(blocks, tariff, "solar").total,
    month = new Date(date(t)).toLocaleDateString("en-GB", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  // Highest half hour of each day that counts towards demand.
  const days = new Map<string, number>();
  for (const b of blocks) {
    if (tariff === "Time of Use" && !isPeak(b.from)) continue;
    if (b.hours !== 0.5) continue;
    const day = date(b.from);
    days.set(day, Math.max(days.get(day) || 0, b.net));
  }
  const peaks = [...days.values()];

  function halfHours() {
    const rows = [
      ["Simulated demo data, not real meter readings"],
      ["Half hour from", "Peak window", "Load kW", "After solar kW", "Grid kW"],
      ...blocks
        .filter((b) => b.hours === 0.5)
        .map((b) => [
          date(b.from) + " " + clock(b.from).slice(0, 5),
          isPeak(b.from) ? "Yes" : "No",
          b.load.toFixed(1),
          b.solar.toFixed(1),
          b.net.toFixed(1),
        ]),
    ];
    return rows;
  }

  const gj = [0, 1, 2].map((i) => yearlyGJ(monthBlocks(i, t)));
  // TNB changes the fuel adjustment monthly; price next month's at this use.
  const thisMonth = date(t).slice(0, 7),
    nextDay = new Date(date(t));
  nextDay.setUTCMonth(nextDay.getUTCMonth() + 1, 1);
  const nextMonth = nextDay.toISOString().slice(0, 7),
    change = bill(blocks, tariff, "net", nextMonth).total - mine.total,
    sen = (v: number) => f(v * 100, 2) + " sen";

  return (
    <>
      <div className="filters">
        <TariffTabs tariff={tariff} setTariff={setTariff} />
        <span className="fill" />
        <ExportButton
          name={`I-Solar-half-hours-${sites[site]}-${date(t)}.csv`}
          rows={halfHours}
          label="Export half hours"
        />
      </div>
      <div className="cards">
        <section>
          <small>Estimated bill, {month} so far</small>
          <h2>{rm(mine.total)}</h2>
          <p>Includes fuel adjustment and the 1.6% levy</p>
        </section>
        <section>
          <small>Highest half hour that is billed</small>
          <h2>{f(mine.md)} kW</h2>
          <p>{mine.mdAt === null ? "None yet" : when(mine.mdAt)}</p>
        </section>
        <section>
          <small>Drawn from the grid</small>
          <h2>{f(mine.kwh, 0)} kWh</h2>
          <p>{f((100 * mine.peakKwh) / (mine.kwh || 1), 0)}% in the peak window</p>
        </section>
        <section>
          <small>Solar and ESS saved</small>
          <h2>{rm(plain - mine.total)}</h2>
          <p>
            Solar saves {rm(plain - sunOnly)}, ESS{" "}
            {sunOnly >= mine.total ? "saves" : "adds"}{" "}
            {rm(Math.abs(sunOnly - mine.total))}
          </p>
        </section>
      </div>
      {sunOnly < mine.total && (
        <p className="verdict warn advice">
          The ESS is raising this bill. It charges from 9am to 2pm, which
          lifts the highest half hour on the General tariff. Time of Use does
          not bill demand before 2pm.
        </p>
      )}
      <div className="pair">
        <section>
          <header>Which tariff costs less</header>
          <table className="compare-table">
            <thead>
              <tr>
                <th>Charge</th>
                {tariffNames.map((name) => (
                  <th key={name} className={name === tariff ? "mine" : ""}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Energy", "energy"],
                  ["Capacity (on highest kW)", "capacity"],
                  ["Network (on highest kW)", "network"],
                  [`Fuel adjustment (${sen(fuelRate(thisMonth))}/kWh)`, "fuel"],
                  ["Retail, per month", "retail"],
                  ["Renewable energy levy (1.6%)", "levy"],
                ] as const
              ).map(([label, key]) => (
                <tr key={key}>
                  <td>{label}</td>
                  {bills.map((b, k) => (
                    <td key={k}>{rm(b[key])}</td>
                  ))}
                </tr>
              ))}
              <tr className="total">
                <td>Total</td>
                {bills.map((b, k) => (
                  <td key={k}>{rm(b.total)}</td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="verdict">
            {tariffNames[cheaper]} is{" "}
            {rm(Math.abs(bills[0].total - bills[1].total))} cheaper for the same
            use this month.
          </p>
        </section>
        <section>
          <header>Demand right now</header>
          <Demand site={site} t={t} tariff={tariff} />
        </section>
      </div>
      {Math.abs(change) >= 1 && (
        <p className={change > 0 ? "verdict warn advice" : "verdict advice"}>
          TNB's forecast fuel adjustment for next month is{" "}
          {sen(fuelRate(nextMonth))} a kWh, against {sen(fuelRate(thisMonth))}{" "}
          now. For the same use this bill would be {rm(Math.abs(change))}{" "}
          {change > 0 ? "higher" : "lower"}.
        </p>
      )}
      <WhatIf site={site} t={t} tariff={tariff} />
      <section className="block">
        <header>
          Highest billed half hour each day <span className="fill" />
          <small>kW from the grid</small>
        </header>
        <Bars
          values={peaks}
          labels={[...days.keys()]}
          unit="kW"
          mark={peaks.indexOf(Math.max(...peaks))}
        />
        <p>The highlighted column sets this month's demand charges.</p>
      </section>
      <section className="block">
        <header>Energy Efficiency and Conservation Act 2024</header>
        <p>
          A consumer using {f(EECA_GJ, 0)} GJ or more in 12 months must appoint
          a registered energy manager, keep a formal system for managing energy use and file
          energy audits. These figures stretch this month's use to a full year.
          Whether your sites count together depends on who holds each TNB
          account, so confirm that with Suruhanjaya Tenaga.
        </p>
        {[...sites, "All three sites"].map((name, i) => {
          const v =
            i < 3
              ? gj[i]
              : gj.every((x) => x !== null)
                ? gj.reduce((a, b) => a! + b!, 0)
                : null;
          return (
            <div className="compare" key={name}>
              {name}
              <div>
                <b style={{ width: Math.min(100, (100 * (v || 0)) / EECA_GJ) + "%" }} />
              </div>
              {v === null
                ? "Needs a full day of data"
                : `${f(v, 0)} GJ, ${f((100 * v) / EECA_GJ, 0)}% of the threshold`}
            </div>
          );
        })}
      </section>
      <p className="note">
        Rates, fuel adjustment and levy follow TNB's published calculator for
        medium-voltage business accounts, read on 28 December 2026. Power-factor
        penalty, deposits and rounding are not included, and the readings are
        simulated, so this is not a bill.
      </p>
    </>
  );
}
