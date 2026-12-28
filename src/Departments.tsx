// The departments as a consumer reads them: a strip that follows the line, a
// card for one department, and a tile for each on the overview.
import React from "react";
import {
  Wind,
  Zap,
  X,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  TriangleAlert,
} from "lucide-react";
import { departments, type Department } from "./departments";
import {
  f,
  colors,
  reading,
  energy,
  statusAt,
  battery,
  load,
  sum,
  machines,
  type M,
} from "./data";
import { devices, Status } from "./ui";

export function deptStats(site: number, d: number, t: number) {
  const dept = departments[d],
    all = machines.filter((m) => m.i === site),
    list = dept.slots.map((j) => all[j]),
    users = list.filter((m) => m.consumer),
    kw = sum(users, (m) => reading(m, t)),
    total = load(all, t),
    states = list.map((m) => statusAt(m, t));
  return {
    dept,
    all,
    list,
    users,
    kw,
    share: total ? (100 * kw) / total : 0,
    status: ["Critical", "Warning", "Offline", "Normal"].find((s) =>
      states.includes(s),
    )!,
    problems: states.filter((s) => s !== "Normal").length,
  };
}

// The supply department uses no power itself, so it reports what it supplies.
function headline(s: ReturnType<typeof deptStats>, t: number) {
  if (s.users.length) return f(s.kw) + " kW";
  const pv = s.all[7];
  return f(reading(pv, t), 0) + " kW solar";
}
const step = (d: Department) =>
  d.step ? (
    <i className="num">{d.step}</i>
  ) : d.slots.includes(7) ? (
    <i className="num">
      <Zap />
    </i>
  ) : (
    <i className="num">
      <Wind />
    </i>
  );

export function DeptLine({
  site,
  t,
  selected,
  pick,
}: {
  site: number;
  t: number;
  selected: number | null;
  pick: (d: number | null) => void;
}) {
  return (
    <div className="deptline" role="group" aria-label="Departments">
      {departments.map((dept, d) => {
        const s = deptStats(site, d, t);
        return (
          <button
            key={dept.name}
            className={
              (dept.step ? "step" : "support") + (selected === d ? " on" : "")
            }
            aria-pressed={selected === d}
            title={dept.name + ", " + s.status}
            onClick={() => pick(selected === d ? null : d)}
          >
            {step(dept)}
            <b>{dept.short}</b>
            <small>
              {s.status !== "Normal" && (
                <u style={{ background: colors[s.status] }} />
              )}
              {headline(s, t)}
            </small>
          </button>
        );
      })}
    </div>
  );
}

export function DeptCard({
  site,
  d,
  t,
  rate,
  pick,
  choose,
}: {
  site: number;
  d: number;
  t: number;
  rate: number;
  pick: (d: number | null) => void;
  choose: (id: number) => void;
}) {
  const s = deptStats(site, d, t),
    { dept } = s,
    kwh = sum(s.users, (m) => energy(m, t)),
    store = s.all[11],
    pv = s.all[7],
    around = (by: number) => (d + by + departments.length) % departments.length;
  const figures = s.users.length
    ? [
        ["Using now", f(s.kw) + " kW"],
        ["Today", f(kwh, 0) + " kWh"],
        ["Cost today", "RM " + f(kwh * rate, 0)],
      ]
    : [
        ["Solar now", f(reading(pv, t), 0) + " kW"],
        ["Solar today", f(energy(pv, t), 0) + " kWh"],
        ["ESS charge", f(battery(store, t).soc, 0) + "%"],
      ];
  return (
    <section className="deptcard" aria-label={dept.name}>
      <header>
        <span>
          {dept.step ? `Step ${dept.step} of 7` : "Serves the whole plant"}
        </span>
        <span className="fill" />
        <button title="Show all departments" onClick={() => pick(null)}>
          <X />
        </button>
      </header>
      <h2>{dept.name}</h2>
      <p>{dept.does}</p>
      <dl>
        {figures.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {s.users.length > 0 && (
        <div className="share">
          <span className="meter">
            <span style={{ width: s.share + "%" }} />
          </span>
          <small>{f(s.share, 0)}% of the factory's load right now</small>
        </div>
      )}
      <ul>
        {s.list.map((m: M) => {
          const Icon = devices[m.j];
          return (
            <li key={m.id}>
              <button onClick={() => choose(m.id)}>
                <Icon />
                <span>{m.name.replace(/ 0\d$/, "")}</span>
                <b>{f(reading(m, t))} kW</b>
                <Status s={statusAt(m, t)} />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="check">
        {s.problems ? <TriangleAlert /> : <CircleCheck />}
        <span>
          <b>Worth checking</b>
          {dept.check}
        </span>
      </p>
      <footer>
        <button className="outline" onClick={() => pick(around(-1))}>
          <ChevronLeft />
          {departments[around(-1)].short}
        </button>
        <button className="outline" onClick={() => pick(around(1))}>
          {departments[around(1)].short}
          <ChevronRight />
        </button>
      </footer>
    </section>
  );
}

export function DeptTiles({
  site,
  t,
  pick,
}: {
  site: number;
  t: number;
  pick: (d: number) => void;
}) {
  return (
    <div className="depttiles">
      {departments.map((dept, d) => {
        const s = deptStats(site, d, t);
        return (
          <button
            key={dept.name}
            className={"s-" + s.status}
            onClick={() => pick(d)}
          >
            {step(dept)}
            <b>{dept.name}</b>
            <strong>{headline(s, t)}</strong>
            <span className="meter">
              <span
                style={{ width: (s.users.length ? s.share : 0) + "%" }}
              />
            </span>
            <small>
              {s.users.length
                ? f(s.share, 0) + "% of load"
                : "ESS " + f(battery(s.all[11], t).soc, 0) + "%"}
              <span className="fill" />
              {s.problems ? (
                <em style={{ color: colors[s.status] }}>
                  {s.problems} to check
                </em>
              ) : (
                <em>All normal</em>
              )}
            </small>
          </button>
        );
      })}
    </div>
  );
}
