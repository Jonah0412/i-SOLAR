// Prices a change before anyone makes it. Nothing is switched: the app has no
// connection to equipment.
import React, { useState } from "react";
import { machines, reading, f, type Charging } from "./data";
import { bill, monthBlocks, without, type Tariff } from "./tariff";
import { rm } from "./Bill";

export default function WhatIf({
  site,
  t,
  tariff,
}: {
  site: number;
  t: number;
  tariff: Tariff;
}) {
  const [picked, P] = useState<number[]>([]),
    [charging, C] = useState<Charging>("day");
  const loads = machines.filter(
      (m) => m.i === site && m.consumer && m.status !== "Offline",
    ),
    mine = picked.filter((id) => loads.some((m) => m.id === id)),
    changed = mine.length > 0 || charging !== "day",
    now = bill(monthBlocks(site, t), tariff),
    then = bill(without(monthBlocks(site, t, charging), mine), tariff),
    saved = now.total - then.total;

  return (
    <section className="block whatif">
      <header>
        What if
        <span className="fill" />
        {changed && (
          <button
            className="outline"
            onClick={() => {
              P([]);
              C("day");
            }}
          >
            Clear
          </button>
        )}
      </header>
      <p>
        Try a change on this month's readings and see the ringgit before
        touching a switch.
      </p>
      <div className="whatif-grid">
        <div>
          <h3>Pause on weekdays, 2pm to 10pm</h3>
          <div className="chips">
            {loads.map((m) => (
              <label key={m.id} className={mine.includes(m.id) ? "on" : ""}>
                <input
                  type="checkbox"
                  checked={mine.includes(m.id)}
                  onChange={(e) =>
                    P(
                      e.target.checked
                        ? [...picked, m.id]
                        : picked.filter((id) => id !== m.id),
                    )
                  }
                />
                {m.name}
                <small>{f(reading(m, t), 0)} kW</small>
              </label>
            ))}
          </div>
          <h3>Charge the ESS</h3>
          <div className="tabs" role="group" aria-label="ESS charging">
            {(
              [
                ["day", "9am to 2pm (now)"],
                ["night", "10pm to 3am"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                className={charging === key ? "on" : ""}
                aria-pressed={charging === key}
                onClick={() => C(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="result" aria-live="polite">
          <small>This month so far would be</small>
          <h2>{rm(then.total)}</h2>
          <p className={changed && saved < 0 ? "verdict warn" : "verdict"}>
            {!changed
              ? "Pick equipment or a charging time to compare."
              : Math.abs(saved) < 1
                ? "No difference to this month's bill."
                : `${rm(Math.abs(saved))} ${saved > 0 ? "less" : "more"} than now (${rm(now.total)}).`}
          </p>
          <dl>
            <dt>Highest billed half hour</dt>
            <dd>
              {f(then.md, 0)} kW <small>now {f(now.md, 0)}</small>
            </dd>
            <dt>Energy from the grid</dt>
            <dd>
              {f(then.kwh, 0)} kWh <small>now {f(now.kwh, 0)}</small>
            </dd>
          </dl>
          <small>
            Check with production which equipment can safely stop.
          </small>
        </div>
      </div>
    </section>
  );
}
