// The dashboard page that answers "what is our solar worth?".
import React, { useState } from "react";
import { Sun } from "lucide-react";
import { battery, date, f, sites } from "./data";
import { rm } from "./Bill";
import { ExportButton } from "./export";
import { assume, checked, moneyRange, batteryPrice } from "./savings";
import { solarDays, solarReport } from "./solar";
import type { Tariff } from "./tariff";

function Days({ rows }: { rows: ReturnType<typeof solarDays> }) {
  const top = Math.max(1, ...rows.map((r) => r.solar + r.grid)),
    // A round number at the top of the scale.
    unit = 10 ** Math.floor(Math.log10(top)),
    max = Math.ceil(top / unit) * unit,
    w = 1100,
    h = 270,
    left = 52,
    step = (w - left) / Math.max(rows.length, 1),
    wide = Math.min(30, step - 6),
    y = (v: number) => h - 24 - (v / max) * (h - 36);
  const label = (r: (typeof rows)[number]) =>
    `${r.day}: ${f(r.solar, 0)} kWh from solar, ${f(r.grid, 0)} kWh from the grid`;
  return (
    <div className="daychart">
      <p className="key">
        <span>
          <i className="sun" />
          Solar used
        </span>
        <span>
          <i className="grid" />
          Bought from TNB
        </span>
      </p>
      <div className="scroll">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Solar used and power bought for each day this month"
      >
        {[0, 0.5, 1].map((k) => (
          <g key={k}>
            <path className="rule" d={`M${left} ${y(max * k)}H${w}`} />
            <text x={left - 8} y={y(max * k) + 4} textAnchor="end">
              {f(max * k, 0)}
            </text>
          </g>
        ))}
        {rows.map((r, k) => {
          const x = left + k * step + (step - wide) / 2;
          return (
            <g key={r.day} className="day">
              <title>{label(r)}</title>
              <rect x={x - 3} y="0" width={wide + 6} height={h - 24} className="hit" />
              <rect
                className="grid"
                x={x}
                y={y(r.grid)}
                width={wide}
                height={Math.max(0, y(0) - y(r.grid))}
              />
              <rect
                className="sun"
                x={x}
                y={y(r.grid + r.solar)}
                width={wide}
                height={Math.max(0, y(r.grid) - y(r.grid + r.solar) - 2)}
                rx="3"
              />
              {(k % 4 === 0 || rows.length < 12) && (
                <text x={x + wide / 2} y={h - 6} textAnchor="middle">
                  {Number(r.day.slice(8))}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      </div>
    </div>
  );
}

export default function Solar({
  site,
  t,
  tariff,
  quote,
}: {
  site: number;
  t: number;
  tariff: Tariff;
  quote: () => void;
}) {
  const [table, setTable] = useState(false),
    r = solarReport(site, t, tariff),
    days = solarDays(site, t),
    size = battery(r.store, t).capacity,
    pack = batteryPrice(size),
    month = new Date(date(t)).toLocaleString("en-US", {
      month: "long",
      timeZone: "UTC",
    });
  const bills = [
    ["Without solar", r.without],
    ["With solar", r.withSolar],
    ["With solar and ESS", r.withBoth],
    ["With the ESS charged overnight", r.night],
  ] as const;

  return (
    <>
      <div className="stats">
        {[
          [
            "Saved by solar this month",
            rm(r.saved),
            r.fromDemand > 0.5
              ? `${rm(r.fromDemand)} of it from a lower peak`
              : "On energy and fuel charges",
          ],
          [
            "Solar made this month",
            `${f(r.generated, 0)} kWh`,
            r.spare > 1
              ? `${f(r.spare, 0)} kWh more than the site could use`
              : "All used on site",
          ],
          [
            "Panels installed",
            `${f(r.kwp, 0)} kWp`,
            `About ${f(r.panels, 0)} panels on ${f(r.roof, 0)} m² of roof`,
          ],
          [
            "Pays for itself in",
            `${r.payback[0].toFixed(1)} to ${r.payback[1].toFixed(1)} years`,
            `On ${rm(r.yearly)} a year, leaving demand charges out`,
          ],
        ].map(([name, value, note], k) => (
          <section key={name} className={k === 0 ? "lead" : ""}>
            <small>{name}</small>
            <h2>{value}</h2>
            <p>{note}</p>
          </section>
        ))}
      </div>

      <div className="pair">
        <section>
          <header>
            <Sun />
            Your {month} bill so far
          </header>
          <div className="threeway">
            {bills.map(([name, v], k) => (
              <div key={name} className={k === 2 ? "now" : ""}>
                <span>{name}</span>
                <b>{rm(v)}</b>
                <i
                  style={{
                    width: `${(100 * v) / Math.max(...bills.map((b) => b[1]))}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <p>
            {r.battery < 0
              ? `Charging the ESS in the day adds ${rm(-r.battery)} on the ${tariff} tariff. Overnight charging would ${r.night < r.withSolar ? `save ${rm(r.withSolar - r.night)}` : `add ${rm(r.night - r.withSolar)}`} instead.`
              : `The ESS takes ${rm(r.battery)} off the bill on the ${tariff} tariff.`}
          </p>
        </section>

        <section>
          <header>What this equipment costs</header>
          <dl className="costs">
            <dt>
              {f(r.kwp, 0)} kWp solar, installed
              <small>{sites[site]} roof</small>
            </dt>
            <dd>{moneyRange(r.price)}</dd>
            <dt>
              {f(size, 0)} kWh ESS container, installed
              <small>Battery storage</small>
            </dt>
            <dd>{moneyRange(pack)}</dd>
          </dl>
          <p>
            Published market estimates checked {checked}, not a quote. Solar is
            assumed to give {f(assume.yield, 0)} kWh a year from each kWp. No
            tax allowance is taken off.
          </p>
          <button className="outline" onClick={quote}>
            Price a system
          </button>
        </section>
      </div>

      <section className="days">
        <header>
          Where each day's power came from, kWh
          <span className="fill" />
          <button aria-pressed={table} onClick={() => setTable(!table)}>
            {table ? "Show chart" : "Show table"}
          </button>
          <ExportButton
            name={`I-Solar-solar-${sites[site]}-${date(t)}.csv`}
            rows={() => [
              ["Day", "Solar used kWh", "Bought from TNB kWh"],
              ...days.map((d) => [d.day, d.solar.toFixed(1), d.grid.toFixed(1)]),
            ]}
          />
        </header>
        {table ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Solar used, kWh</th>
                  <th>Bought from TNB, kWh</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.day}>
                    <th>{d.day}</th>
                    <td>{f(d.solar, 0)}</td>
                    <td>{f(d.grid, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Days rows={days} />
        )}
      </section>
    </>
  );
}
