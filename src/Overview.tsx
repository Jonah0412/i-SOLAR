import React, { useState } from "react";
import {
  Zap,
  Activity,
  Wallet,
  Sun,
  TriangleAlert,
  WifiOff,
  Gauge as Dial,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Scale,
  Landmark,
  CircleCheck,
} from "lucide-react";
import {
  f,
  clock,
  sites,
  load,
  reading,
  energy,
  sum,
  machines,
  type M,
} from "./data";
import { solarReport } from "./solar";
import { Bars } from "./ui";
import { DeptTiles } from "./Departments";
import { Demand, rm, when } from "./Bill";
import {
  EECA_GJ,
  bill,
  eventFor,
  isPeak,
  monthBlocks,
  projection,
  tariffs,
  yearlyGJ,
  type Tariff,
} from "./tariff";

type Props = {
  site: number;
  t: number;
  tariff: Tariff;
  rate: number;
  ack: Record<number, number>;
  choose: (id: number) => void;
  acknowledge: (id: number) => void;
  go: (page: number) => void;
  pick: (d: number) => void;
  twin: React.ReactNode;
  compare: React.ReactNode;
  events: React.ReactNode;
};

export default function Overview(props: Props) {
  const { site, t, tariff, rate, ack, choose, go } = props,
    ms = machines.filter((m) => m.i === site),
    loads = ms.filter((m) => m.consumer),
    pv = ms[7],
    midnight = Math.floor(t / 86400) * 86400;
  const today = (at: number) => sum(loads, (m) => energy(m, at));
  const hours = Array.from(
    { length: Math.floor((t - midnight) / 3600) + 1 },
    (_, k) => midnight + k * 3600,
  );
  const hourLabels = hours.map((h) => clock(h).slice(0, 5));
  const perHour = hours.map(
    (h) => today(Math.min(t, h + 3600)) - (h === midnight ? 0 : today(h)),
  );
  const recent = Array.from({ length: 24 }, (_, k) => t - (23 - k) * 300);

  const kw = load(ms, t),
    kwh = today(t),
    sun = reading(pv, t);
  const cards = [
    {
      title: "Live demand",
      icon: Zap,
      value: f(kw),
      unit: "kW",
      now: kw,
      before: load(ms, t - 86400),
      bars: recent.map((u) => load(ms, u)),
      labels: recent.map((u) => clock(u).slice(0, 5)),
      barUnit: "kW",
      open: () => go(4),
    },
    {
      title: "Energy today",
      icon: Activity,
      value: f(kwh),
      unit: "kWh",
      now: kwh,
      before: today(t - 86400),
      bars: perHour,
      labels: hourLabels,
      barUnit: "kWh",
      open: () => go(4),
    },
    {
      title: "Cost today",
      icon: Wallet,
      value: f(kwh * rate, 2),
      unit: "RM",
      now: kwh,
      before: today(t - 86400),
      bars: perHour.map((v) => v * rate),
      labels: hourLabels,
      barUnit: "RM",
      open: () => go(6),
    },
    {
      title: "Solar now",
      icon: Sun,
      value: f(sun),
      unit: "kW",
      now: sun,
      before: reading(pv, t - 86400),
      bars: hours.map((h) => reading(pv, Math.min(t, h + 1800))),
      labels: hourLabels,
      barUnit: "kW",
      open: () => choose(pv.id),
      sun: true,
      note: `, ${rm(solarReport(site, t, tariff).saved)} saved this month`,
    },
  ];

  // What needs doing, most urgent first.
  const blocks = monthBlocks(site, t),
    p = projection(site, t),
    md = bill(blocks, tariff).md,
    general = bill(blocks, "General").total,
    tou = bill(blocks, "Time of Use").total,
    saving = (tariff === "General" ? general - tou : tou - general) || 0,
    gj = yearlyGJ(blocks);
  type Action = {
    tone: string;
    icon: React.ComponentType;
    title: string;
    text: string;
    open: () => void;
    ack?: number;
  };
  const faults: Action[] = ms
    .filter((m) => m.status !== "Normal" && !ack[m.id])
    .sort(
      (a, b) =>
        ["Critical", "Warning", "Offline"].indexOf(a.status) -
        ["Critical", "Warning", "Offline"].indexOf(b.status),
    )
    .map((m) => ({
      tone: m.status,
      icon: m.status === "Offline" ? WifiOff : TriangleAlert,
      title: (m.status === "Offline" ? "Reconnect " : "Check ") + m.name,
      text: eventFor(m) || m.status,
      open: () => choose(m.id),
      ack: m.id,
    }));
  const over = (tariff === "General" || isPeak(p.from)) && md > 0 && p.kw > md;
  const actions: Action[] = [
    ...(over
      ? [
          {
            tone: "Critical",
            icon: Dial,
            title: `Cut ${f(p.kw - md, 0)} kW before ${clock(p.from + 1800).slice(0, 5)}`,
            text: `Or this month's demand charges rise by ${rm((p.kw - md) * (tariffs[tariff].capacity + tariffs[tariff].network))}`,
            open: () => go(9),
          },
        ]
      : []),
    ...faults,
    ...(saving > 0
      ? [
          {
            tone: "Info",
            icon: Scale,
            title: `Compare the ${tariff === "General" ? "Time of Use" : "General"} tariff`,
            text: `${rm(saving)} cheaper than yours so far this month`,
            open: () => go(9),
          },
        ]
      : []),
    ...(gj !== null
      ? [
          {
            tone: "Info",
            icon: Landmark,
            title: "Energy Act position",
            text: `This site runs at ${f((100 * gj) / EECA_GJ, 0)}% of the 21,600 GJ threshold`,
            open: () => go(9),
          },
        ]
      : []),
  ];

  const current = bill(blocks, tariff);
  // The screen opens with the essentials; the rest is one press away.
  const [every, setEvery] = useState(false);
  const [detail, setDetail] = useState(false);
  const shown = every ? actions : actions.slice(0, 3);

  return (
    <div className="overview">
      {cards.map((c) => {
        const diff = (c.now / (c.before || 1) - 1) * 100,
          Arrow = diff >= 0 ? ArrowUpRight : ArrowDownRight,
          Icon = c.icon;
        return (
          <section className="kpi" key={c.title}>
            <button onClick={c.open}>
              <span className={"chip" + (c.sun ? " sun" : "")}>
                <Icon />
              </span>
              {c.title}
              <ChevronRight />
            </button>
            <div>
              <strong>
                {c.unit === "RM" && <small>RM </small>}
                {c.value}
                {c.unit !== "RM" && <small> {c.unit}</small>}
              </strong>
              <Bars
                values={c.bars}
                labels={c.labels}
                unit={c.barUnit}
                mark={c.bars.length - 1}
              />
            </div>
            <small>
              {c.before ? (
                <>
                  <Arrow />
                  {f(Math.abs(diff))}% vs this time yesterday
                </>
              ) : (
                "Nothing at this time yesterday"
              )}
              {c.unit === "RM" && `, at RM ${rate}/kWh`}
              {c.note}
            </small>
          </section>
        );
      })}

      <div className="hero-twin">{props.twin}</div>

      <section className="actions">
        <header>
          Do next <span className="fill" />
          <span className="count">{actions.length}</span>
        </header>
        {shown.map((a, k) => {
          const Icon = a.icon;
          return (
            <div className={"action s-" + a.tone} key={a.title}>
              <button onClick={a.open}>
                <span className="chip">
                  <Icon />
                </span>
                <span>
                  <b>{a.title}</b>
                  <small>{a.text}</small>
                </span>
              </button>
              {a.ack !== undefined && (
                <button
                  className="ok"
                  title={"Acknowledge " + a.title}
                  onClick={() => props.acknowledge(a.ack!)}
                >
                  <CircleCheck />
                </button>
              )}
            </div>
          );
        })}
        {!actions.length && <p>Nothing needs attention.</p>}
        {actions.length > 3 && (
          <button className="quiet" aria-expanded={every} onClick={() => setEvery(!every)}>
            {every ? "Show fewer" : `Show all ${actions.length}`}
          </button>
        )}
      </section>

      <button className="pill show-more" aria-expanded={detail} onClick={() => setDetail(!detail)}>
        {detail ? "Show less" : "Show departments, bill and events"}
      </button>

      {detail && (
        <>
      <section className="fleet">
        <header>
          Departments <span className="fill" />
          <small>
            {ms.filter((m) => m.base).length} of {ms.length} machines running
          </small>
        </header>
        <DeptTiles site={site} t={t} pick={props.pick} />
      </section>

      <section className="demand">
        <header>Demand watch</header>
        <Demand site={site} t={t} tariff={tariff} />
      </section>
      <section className="billcard">
        <header>
          TNB bill so far <span className="fill" />
          <small>{tariff}</small>
        </header>
        <strong>{rm(current.total)}</strong>
        <dl>
          <dt>Energy</dt>
          <dd>{rm(current.energy)}</dd>
          <dt>Demand charges</dt>
          <dd>{rm(current.capacity + current.network)}</dd>
          <dt>Fuel, levy and retail</dt>
          <dd>{rm(current.fuel + current.levy + current.retail)}</dd>
          <dt>Highest half hour</dt>
          <dd>{f(current.md, 0)} kW</dd>
          <dt>Set on</dt>
          <dd>{current.mdAt === null ? "Not yet" : when(current.mdAt)}</dd>
        </dl>
        <button className="pill" onClick={() => go(9)}>
          See the breakdown
          <ChevronRight />
        </button>
      </section>
      {props.compare}
      <section className="recent">
        <header>
          Recent events <span className="fill" />
          <button onClick={() => go(5)}>
            View all
            <ChevronRight />
          </button>
        </header>
        {props.events}
      </section>
        </>
      )}
    </div>
  );
}
