import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Factory,
  Box,
  Cpu,
  ChartNoAxesCombined,
  Bell,
  FileText,
  Settings,
  Clock3,
  Play,
  Pause,
  Activity,
  Zap,
  Sun,
  Wallet,
  TriangleAlert,
  ChevronRight,
  Search,
  X,
  Menu,
  Wind,
  Droplets,
  Fan,
  Lightbulb,
  PanelLeft,
  PanelRight,
  Download,
  Printer,
  CircleCheck,
  Radio,
  ArrowUpRight,
  ArrowDownRight,
  ChartPie,
  Layers,
  Fingerprint,
  Cog,
  Rows3,
  Bot,
  BatteryCharging,
  Receipt,
  Moon,
  User,
  Scale,
  Presentation,
  Building2,
} from "lucide-react";
import Attendance from "./Attendance";
import type { Punch } from "./attendance";
import Twin from "./Twin";
import { DeptCard, DeptLine } from "./Departments";
import { ExportButton, framed } from "./export";
import { departments, deptOf } from "./departments";
import Overview from "./Overview";
import Bill, { when } from "./Bill";
import Palette, { type Item } from "./Search";
import { Line, Status, devices } from "./ui";
import { staffFor } from "./attendance";
import { hourOf, type Tariff } from "./tariff";
import {
  f,
  sites,
  zones,
  colors,
  palette,
  machines as all,
  load,
  temp,
  energy,
  sum,
  reading,
  date,
  clock,
  start,
  series,
  battery,
  handlerStats,
  rangeNames,
  events,
  type M,
} from "./data";
import { models } from "./models";
import Solar from "./Solar";
import "./style.css";

declare const __WEBSITE__: string;
declare const __BUILDER__: string;
const pages = [
  "Overview",
  "Sites",
  "Semiconductor plant",
  "Equipment",
  "Analytics",
  "Alerts",
  "Reports",
  "Settings",
  "Attendance",
  "Demand & bill",
  "Solar & savings",
];
// Sidebar order: Settings stays at the bottom.
// The menu shows the first six; the others sit under "More".
const navMain = [0, 10, 9, 2, 3, 5];
const navMore = [1, 4, 6, 8, 7];
const navOrder = [...navMain, ...navMore];
const icons = [
  LayoutDashboard,
  Factory,
  Box,
  Cpu,
  ChartNoAxesCombined,
  Bell,
  FileText,
  Settings,
  Fingerprint,
  Receipt,
  Sun,
];
const defaults = {
  name: "Alex Tan",
  rate: 0.45,
  site: 0,
  notify: true,
  live: true,
  ack: {} as Record<number, number>,
  attendance: false,
  punches: [] as Punch[],
  theme: "light",
  tariff: "General" as Tariff,
};
function Select({
  items,
  value,
  set,
  label,
}: {
  items: string[];
  value: string;
  set: (s: string) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {items.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );
}
function SearchBox({ q, set }: { q: string; set: (s: string) => void }) {
  return (
    <label className="search">
      <Search />
      <input
        placeholder="Search…"
        aria-label="Search"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Trend({ ms, t }: { ms: M[]; t: number }) {
  const times = Array.from({ length: 61 }, (_, k) => t - (60 - k) * 60);
  return (
    <Line
      labels={times.map((v) => clock(v).slice(0, 5))}
      values={times.map((v) => sum(ms, (m) => reading(m, v)))}
    />
  );
}
function Mix({ entries: all }: { entries: [string, number][] }) {
  let entries = all;
  if (all.length > 7) {
    const top = [...all].sort((a, b) => b[1] - a[1]).slice(0, 6);
    entries = [
      ...all.filter((e) => top.includes(e)),
      ["Other", all.reduce((s, e) => s + (top.includes(e) ? 0 : e[1]), 0)],
    ];
  }
  const total = entries.reduce((s, e) => s + e[1], 0);
  let a = 0;
  return (
    <div className="mix">
      <div
        className="ring"
        style={{
          background: total
            ? "conic-gradient(" +
              entries
                .map(
                  ([, v], k) =>
                    palette[k % 7] +
                    " " +
                    a +
                    "% " +
                    (a += (100 * v) / total) +
                    "%",
                )
                .join(",") +
              ")"
            : "#293849",
        }}
      >
        <b>{total ? "100%" : "0%"}</b>
      </div>
      <div className="fill">
        {entries.map(([s, v], k) => (
          <div className="row" key={s}>
            <i style={{ color: palette[k % 7] }} />
            {s}
            <span className="fill" />
            {f((100 * v) / (total || 1), 0)}%
          </div>
        ))}
      </div>
    </div>
  );
}
// "#embed-light": the plant view alone, on the website.
// "#app-light": the whole dashboard, inside the i-Solar app.
const [, inside, look] = /^#(embed|app)-(light|dark)$/.exec(location.hash) ?? [];
const embed = inside === "embed";
const inApp = inside === "app";
// What is done inside the app is kept apart from the dashboard opened by itself.
const kept = inApp ? "isolar.ems" : "isolar";

/** Inside the app: the app's own colours and type, so the two read as one. */
function wearTheApp() {
  try {
    const theirs = parent.getComputedStyle(parent.document.documentElement);
    const dark = look === "dark";
    for (const [mine, yours] of [
      ["--bg", "--bg"], ["--panel", "--surface"], ["--inset", dark ? "--raised" : "--bg"], ["--stage", "--raised"],
      ["--ink", "--ink"], ["--mut", "--quiet"], ["--line", "--line"], ["--accent", "--accent"], ["--accent-ink", "--accent"], ["--on-accent", "--on-accent"],
    ])
      document.documentElement.style.setProperty(mine, theirs.getPropertyValue(yours));
    let faces = "";
    for (const sheet of parent.document.styleSheets)
      for (const rule of sheet.cssRules)
        if (rule.cssText.startsWith("@font-face") && rule.cssText.includes("Archivo"))
          faces += rule.cssText.replace(/url\("?([^")]+)"?\)/g, (_, url) => `url("${new URL(url, sheet.href ?? parent.document.baseURI)}")`);
    const style = document.head.appendChild(document.createElement("style"));
    style.textContent = `${faces} html.in-app body { font-family: ${theirs.getPropertyValue("--font")}; }`;
  } catch {
    // Opened some other way: the dashboard keeps its own colours.
  }
}

function App() {
  const [prefs, P] = useState<typeof defaults>(() => {
    let saved = defaults;
    try {
      saved = { ...defaults, ...JSON.parse(localStorage[kept]) };
    } catch {
      // Nothing saved, or storage is off.
    }
    return look ? { ...saved, theme: look } : saved;
  });
  const [t, T] = useState(
      Math.max(
        start,
        ...Object.values(prefs.ack),
        ...prefs.punches.map((p) => p.time),
      ),
    ),
    [page, H] = useState(embed ? 2 : 0),
    [site, S] = useState(prefs.site),
    [q, Q] = useState(""),
    [filter, F] = useState("All states"),
    [dept, V2] = useState<number | null>(null),
    [id, D] = useState(-1),
    [drawer, U] = useState(false),
    [menu, N] = useState(false),
    [extra, setExtra] = useState(false),
    [left, L] = useState(!embed),
    [right, R] = useState(!embed),
    [r, A] = useState(0),
    [scope, J] = useState(sites[site]),
    [machine, V] = useState("All equipment"),
    [ackFilter, W] = useState("All events"),
    [saved, Y] = useState(true),
    [finding, K] = useState(false),
    [replay, setReplay] = useState<number | null>(null);
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
  }, [prefs.theme]);
  useEffect(() => {
    // Looking through the app must not change the dashboard's own settings.
    if (embed) return;
    try {
      localStorage[kept] = JSON.stringify(prefs);
      Y(true);
    } catch {
      Y(false);
    }
  }, [prefs]);
  useEffect(() => {
    if (!prefs.live) return;
    const timer = setInterval(() => T((v) => v + 4), 4000);
    return () => clearInterval(timer);
  }, [prefs.live]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        U(false);
        N(false);
        K(false);
      }
      const typing = /INPUT|SELECT|TEXTAREA/.test(
        (e.target as HTMLElement).tagName,
      );
      if (
        !inside &&
        (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") ||
          (e.key === "/" && !typing))
      ) {
        e.preventDefault();
        K(true);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    const changed = () => {
      V2(null);
      D(-1);
      U(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  // Looks at one department, or at all of them again.
  function pick(d: number | null) {
    V2(d);
    D(-1);
    U(false);
    if (d !== null) R(true);
  }
  // From another page, a department opens in the plant view.
  function visit(d: number | null) {
    if (d === null) return pick(null);
    go(2);
    pick(d);
  }
  function go(p: number, i = site) {
    // The website shows the plant only; the app has no use for the demo profile's page.
    if ((embed && p !== 2) || (inApp && p === 7)) return;
    if (inApp) parent.postMessage({ isolarTop: true }, "*");
    // The badge counts every site, so the list opens on every site.
    if (p === 5) J("All sites");
    S(i);
    H(p);
    N(false);
    D(-1);
    U(false);
    Q("");
    V2(null);
    F("All states");
    W("All events");
    A(0);
    J(sites[i]);
    V("All equipment");
    window.scrollTo(0, 0);
  }
  function choose(n: number) {
    if (n >= 0 && dept !== null && !departments[dept].slots.includes(all[n].j))
      V2(deptOf(all[n].j));
    D(n);
    U(n >= 0);
  }
  const ms = all.filter((m) => m.i === site),
    m = all[id],
    loads = ms.filter((m) => m.consumer),
    pv = ms[7],
    store = ms[11];
  const today = (list: M[], time = t) => sum(list, (m) => energy(m, time)),
    rate = prefs.rate,
    kw = load(ms, t),
    kwh = today(loads);
  const open = (list: M[]) =>
    list.filter(
      (m) => ["Critical", "Warning"].includes(m.status) && !prefs.ack[m.id],
    );
  const search = (s: string) =>
    s.toLowerCase().includes(q.toLowerCase().trim());
  const matches = (s: string) => filter === "All states" || filter === s;
  const state = (i: number) =>
    ["Critical", "Warning", "Offline", "Normal"].find((s) =>
      all.some((m) => m.i === i && m.status === s),
    )!;
  const states = (
    <Select
      label="Status"
      items={["All states", ...Object.keys(colors)]}
      value={filter}
      set={F}
    />
  );
  const finder = <SearchBox q={q} set={Q} />;
  const zone = dept === null ? "" : departments[dept].name;
  const list = ms.filter(
    (m) => search(m.name + " " + m.zone) && (!zone || zone === m.zone),
  );
  const siteData = (i: number) => all.filter((m) => m.i === i && m.consumer);
  const compare = (
    <section className="sites">
      <header>
        <Factory />
        Site comparison
        <span className="fill" />
        <small>Live demand</small>
      </header>
      {sites.map((s, i) => (
        <button className="compare" key={s} onClick={() => go(2, i)}>
          {s}
          <div>
            <b
              style={{
                width: load(siteData(i), t) / 7 + "%",
                background: i === site ? "var(--accent)" : "var(--soft-bar)",
              }}
            />
          </div>
          {f(load(siteData(i), t))} kW
          <ChevronRight />
        </button>
      ))}
    </section>
  );
  const [copied, C] = useState(-1);
  // Text to paste into WhatsApp or Telegram. Nothing is sent from the app.
  function share(n: number, msg: string, time: number) {
    const m = all[n],
      text = [
        "I-Solar demo alert (simulated data)",
        `${m.status}: ${msg}`,
        `${sites[m.i]}, ${m.name}`,
        `${date(time)} ${clock(time)}, now ${f(reading(m, t))} kW`,
      ].join("\n");
    navigator.clipboard?.writeText(text).then(
      () => C(n),
      () => window.prompt("Copy this message", text),
    );
  }
  function log(list: M[], short = false) {
    const rows = events
      .filter((e) => list.some((m) => m.id === e.id))
      .flatMap((e) =>
        prefs.ack[e.id]
          ? [{ ...e, time: prefs.ack[e.id], msg: "Acknowledged · " + e.msg }, e]
          : [e],
      )
      .filter((e) => {
        const m = all[e.id];
        return (
          page !== 5 ||
          (matches(m.status) &&
            search(m.name + " " + sites[m.i] + " " + e.msg) &&
            (ackFilter === "All events" ||
              (ackFilter === "Acknowledged"
                ? prefs.ack[e.id]
                : open([m]).length)))
        );
      })
      .sort((a, b) => b.time - a.time);
    return (
      <div className="events">
        {rows.slice(0, short ? 3 : undefined).map((e, k) => {
          const m = all[e.id],
            Icon =
              prefs.ack[e.id] || m.status === "Normal"
                ? CircleCheck
                : TriangleAlert;
          return (
            <div className="event" key={k}>
              <button onClick={() => choose(e.id)}>
                <Icon style={{ color: colors[m.status] }} />
                <span>
                  {e.msg}
                  <small>
                    {sites[m.i]} · {m.name}
                  </small>
                </span>
                <time>
                  {date(e.time) !== date(t) && date(e.time) + " "}
                  {clock(e.time)}
                </time>
              </button>
              {!short && (
                <>
                  <Status s={m.status} />
                  <button
                    className="outline"
                    onClick={() => share(e.id, e.msg, e.time)}
                  >
                    {copied === e.id ? "Copied" : "Copy as message"}
                  </button>
                  {open([m]).length ? (
                    <button
                      className="outline"
                      onClick={() =>
                        P({ ...prefs, ack: { ...prefs.ack, [m.id]: t } })
                      }
                    >
                      Acknowledge
                    </button>
                  ) : (
                    <small>{prefs.ack[m.id] ? "Acknowledged" : "Logged"}</small>
                  )}
                </>
              )}
            </div>
          );
        })}
        {!rows.length && <p>No matching events.</p>}
      </div>
    );
  }
  const shown = replay ?? t;
  const workspace = (
    <>
      <DeptLine site={site} t={shown} selected={dept} pick={pick} />
      <div className="filters">
        <button className="outline" onClick={() => L(!left)} aria-pressed={left}>
          <PanelLeft />
          Equipment list
        </button>
        <button
          className="outline"
          onClick={() => R(!right)}
          aria-pressed={right}
        >
          <PanelRight />
          Insights
        </button>
      </div>
      <div
        className={
          "workspace " + (!left ? "noLeft " : "") + (!right ? "noRight" : "")
        }
      >
        {left && (
          <section className="tree">
            <header>
              <Layers />
              Equipment <small>{list.length}</small>
            </header>
            {finder}
            <Select
              label="Department"
              items={["All departments", ...zones]}
              value={zone || "All departments"}
              set={(s) => pick(s === "All departments" ? null : zones.indexOf(s))}
            />
            {zones.map(
              (z) =>
                list.some((m) => m.zone === z) && (
                  <div key={z}>
                    <h4>{z}</h4>
                    {list
                      .filter((m) => m.zone === z)
                      .map((m) => {
                        const Icon = devices[m.j];
                        return (
                          <button
                            key={m.id}
                            aria-label={m.name + " " + m.status}
                            className={id === m.id ? "on" : ""}
                            onClick={() => choose(m.id)}
                          >
                            <Icon />
                            {m.name}
                            <span className="fill" />
                            <i style={{ color: colors[m.status] }} />
                          </button>
                        );
                      })}
                  </div>
                ),
            )}
            {!list.length && <p>No equipment found.</p>}
          </section>
        )}
        <Twin
          i={site}
          t={t}
          id={id}
          choose={choose}
          dept={dept}
          pick={pick}
          start="inside"
          onTime={setReplay}
        />
        {right && dept !== null && (
          <aside className="with-dept">
            <DeptCard
              site={site}
              d={dept}
              t={shown}
              rate={rate}
              pick={pick}
              choose={choose}
            />
          </aside>
        )}
        {right && dept === null && (
          <aside>
            <section>
              <header>
                <Activity />
                Demand <span className="fill" />
                <small>Last hour</small>
              </header>
              <h2>
                {f(kw)} <small>kW</small>
              </h2>
              <Trend ms={loads} t={t} />
            </section>
            <section>
              <header>
                <ChartPie />
                Energy mix <span className="fill" />
                <small>Today</small>
              </header>
              <Mix
                entries={zones.map((z) => [
                  z,
                  today(loads.filter((m) => m.zone === z)),
                ])}
              />
            </section>
            <section className="health">
              <header>
                Site status <span className="fill" />
                <Status s={state(site)} />
              </header>
              <div className="row">
                {Object.keys(colors).map((s) => (
                  <small key={s}>
                    {ms.filter((m) => m.status === s).length} {s}
                  </small>
                ))}
              </div>
              <button className="store" onClick={() => choose(store.id)}>
                <BatteryCharging />
                ESS {f(battery(store, t).soc, 0)}%
                <span className="meter">
                  <span style={{ width: battery(store, t).soc + "%" }} />
                </span>
                <small>
                  {battery(store, t).mode}
                  {battery(store, t).kw
                    ? " " + f(Math.abs(battery(store, t).kw), 0) + " kW"
                    : ""}
                </small>
              </button>
            </section>
          </aside>
        )}
      </div>
    </>
  );
  const scoped = all.filter(
    (m) => scope === "All sites" || sites[m.i] === scope,
  );
  const scopeSelect = (
    <Select
      label="Data scope"
      items={["All sites", ...sites]}
      value={scope}
      set={(s) => {
        J(s);
        V("All equipment");
      }}
    />
  );
  const groups = scoped.filter(
    (m) => m.consumer && (machine === "All equipment" || m.name === machine),
  );
  function analytics() {
    const report = page === 6,
      arr = series(groups, t, r),
      total = sum(groups, (m) => energy(m, t, r)),
      solar = sum(
        scoped.filter((m) => m.solar),
        (m) => energy(m, t, r),
      );
    // Highest first.
    const rows = groups
      .map(
        (m) =>
          [
            sites[m.i],
            m.status === "Offline" ? m.name + " (offline, no readings)" : m.name,
            energy(m, t, r),
          ] as const,
      )
      .sort((a, b) => b[2] - a[2]);
    const from = arr[0].from;
    const demand = arr.map(({ from, to }) => {
      let v = 0;
      for (let u = from; u < to || u === t; u += 900)
        v = Math.max(v, load(groups, u));
      return v;
    });
    const peak = Math.max(...demand);
    const csv = [
      ["Simulated demo data, not real meter readings"],
      [
        "From",
        "Through",
        "Site",
        "Machine",
        "kWh",
        "Rate RM/kWh",
        "Estimated RM",
      ],
      ...rows.map(([s, n, e]) => [
        date(from),
        date(t) + " " + clock(t),
        s,
        n,
        e.toFixed(2),
        rate,
        (e * rate).toFixed(2),
      ]),
      [
        "",
        "",
        scope,
        "Total",
        total.toFixed(2),
        rate,
        (total * rate).toFixed(2),
      ],
      ["", "", scope, "Solar kWh", solar.toFixed(2)],
      ["", "", scope, "Peak sampled kW", peak.toFixed(1)],
      [],
      ["Period", "kWh", "Sampled peak kW"],
      ...arr.map((a, k) => [a.label, a.v.toFixed(2), demand[k].toFixed(1)]),
    ];
    const breakdown: [string, number][] =
      scope === "All sites" && machine === "All equipment"
        ? sites.map((s) => [
            s,
            sum(
              groups.filter((m) => sites[m.i] === s),
              (m) => energy(m, t, r),
            ),
          ])
        : rows.map(([, n, e]) => [n, e]);
    return (
      <>
        <div className="filters">
          {scopeSelect}
          {!report && (
            <Select
              label="Machine"
              value={machine}
              set={V}
              items={[
                "All equipment",
                ...scoped.filter((m) => m.consumer).map((m) => m.name),
              ]}
            />
          )}
          <Select
            label="Period"
            items={report ? ["Today", "This month"] : rangeNames.slice(0, 3)}
            value={rangeNames[r]}
            set={(s) => A(rangeNames.indexOf(s))}
          />
          {report && (
            <>
              <ExportButton
                name={"I-Solar-" + scope + "-" + date(t) + ".csv"}
                rows={() => csv}
              />
              {!framed && (
                <button className="outline" onClick={() => window.print()}>
                  <Printer />
                  Print
                </button>
              )}
            </>
          )}
        </div>
        <h3>
          I-SOLAR · {scope} · {date(from)} – {date(t)} {clock(t)} · Simulated
        </h3>
        <div className="cards">
          {[
            ["Consumption", f(total, 2) + " kWh"],
            ["Peak • 15 min samples", f(peak) + " kW"],
            ["Cost at flat rate, not a TNB bill", "RM " + f(total * rate, 2)],
            ["Site solar", f(solar) + " kWh"],
            [
              "Solar / site load",
              f(
                (solar /
                  (sum(
                    scoped.filter((m) => m.consumer),
                    (m) => energy(m, t, r),
                  ) || 1)) *
                  100,
              ) + "%",
            ],
          ].map(([s, v]) => (
            <section key={s}>
              <small>{s}</small>
              <h2>{v}</h2>
            </section>
          ))}
        </div>
        {!report && (
          <section style={{ marginBottom: 14 }}>
            <header>Peak demand · {r ? "daily" : "hourly"} kW</header>
            <Line
              values={demand}
              labels={arr.map((a) => a.label)}
              color="var(--accent)"
            />
          </section>
        )}
        <div className="pair">
          <section>
            <header>Consumption · {r ? "daily" : "hourly"} kWh</header>
            <Line
              values={arr.map((a) => a.v)}
              labels={arr.map((a) => a.label)}
              unit="kWh"
            />
          </section>
          <section>
            <header>Energy breakdown</header>
            <Mix entries={breakdown} />
          </section>
        </div>
        <section>
          <header>Consumption comparison · RM {rate}/kWh</header>
          {rows.map(([s, n, e]) => (
            <div className="compare" key={n}>
              {s} · {n}
              <div>
                <b
                  style={{
                    width:
                      (e / (Math.max(...rows.map((row) => row[2])) || 1)) *
                        100 +
                      "%",
                  }}
                />
              </div>
              {f(e, 2)} kWh　 RM {f(e * rate, 2)}
            </div>
          ))}
        </section>
      </>
    );
  }
  const filtered = scoped.filter(
    (m) =>
      matches(m.status) && search(m.name + " " + m.zone + " " + sites[m.i]),
  );
  const person = prefs.name.split(" ")[0] || "there",
    hour = hourOf(t),
    greeting =
      hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening",
    waiting = open(ms).length;
  const initials =
    prefs.name
      .split(" ")
      .map((s) => s[0])
      .join("")
      .slice(0, 2) || "D";
  const items: Item[] = [
    ...all.map((m) => ({
      group: "Equipment",
      label: m.name,
      hint: `${sites[m.i]}, ${m.zone}, ${f(reading(m, t))} kW, ${m.status}`,
      also: m.battery ? "battery storage BESS" : "",
      icon: devices[m.j],
      run: () => {
        go(2, m.i);
        choose(m.id);
      },
    })),
    ...departments.map((d, k) => ({
      group: "Departments",
      label: d.name,
      hint: d.does,
      icon: Building2,
      run: () => visit(k),
    })),
    ...navOrder.map((k) => ({
      group: "Pages",
      label: pages[k],
      hint: "Open",
      also: k === 2 ? "digital twin 3d 2d departments" : "",
      icon: icons[k],
      run: () => go(k),
    })),
    {
      group: "Actions",
      label: "Compare tariffs",
      hint: "General or Time of Use bill",
      icon: Scale,
      run: () => go(9),
    },
    {
      group: "Actions",
      label: "Export a report",
      hint: "CSV or print",
      icon: Download,
      run: () => go(6),
    },
    {
      group: "Actions",
      label: prefs.theme === "dark" ? "Switch to light" : "Switch to dark",
      hint: "Appearance",
      icon: Moon,
      run: () =>
        P({ ...prefs, theme: prefs.theme === "dark" ? "light" : "dark" }),
    },
    ...sites.flatMap((name, i) =>
      staffFor(i).map((p) => ({
        group: "People",
        label: p.name,
        hint: `${name}, ${p.dept}, ${p.id}`,
        icon: User,
        run: () => go(8, i),
      })),
    ),
  ];
  // A page under "More" keeps the group open while it is on screen.
  const showMore = extra || navMore.includes(page);
  const navShown = inApp ? navOrder.filter((k) => k !== 7) : showMore ? navOrder : navMain;
  return (
    <>
      <div className="top">
        <button className="mobile" onClick={() => N(!menu)} title="Navigation">
          <Menu />
        </button>
        <div className="title">
          <h1>
            {page === 0 && !inApp ? `${greeting}, ${person}` : pages[page]}
          </h1>
          <small className="fresh">
            <span className="demo">DEMO</span>
            <i className={prefs.live ? "live" : "held"} />
            {/* One block of text, so it wraps as a sentence on a narrow screen. */}
            <span>
              {prefs.live ? "Simulated live" : "Paused"}
              <span className="extra">
                , {when(t)}
                {page === 0 &&
                  (waiting
                    ? `. ${waiting} alert${waiting > 1 ? "s" : ""} at ${sites[site]}`
                    : `. No open alerts at ${sites[site]}`)}
              </span>
            </span>
          </small>
        </div>
        <div className="fill" />
        <button className="finder" onClick={() => K(true)}>
          <Search />
          <span>Search machines, pages, people</span>
          <kbd>⌘K</kbd>
        </button>
        {[0, 2, 9, 10].includes(page) && (
          <div className="tabs sites-switch" role="group" aria-label="Factory">
            {sites.map((name, i) => (
              <button
                key={name}
                className={site === i ? "on" : ""}
                aria-pressed={site === i}
                onClick={() => go(page, i)}
              >
                <span>Factory </span>
                {name.slice(-1)}
              </button>
            ))}
          </div>
        )}
        <button
          className="round"
          title={prefs.live ? "Pause updates" : "Resume updates"}
          onClick={() => P({ ...prefs, live: !prefs.live })}
        >
          {prefs.live ? <Pause /> : <Play />}
        </button>
        <button
          className="round"
          title="Alerts"
          onClick={() => {
            go(5);
            J("All sites");
          }}
        >
          <Bell />
          {prefs.notify && open(all).length > 0 && (
            <sup>{open(all).length}</sup>
          )}
        </button>
      </div>
      <nav className={menu ? "show" : ""}>
        <div className="brand">
          <svg viewBox="0 0 40 32">
            <path d="M12 2H39L35 10H8ZM7 13H20L11 31H0ZM23 13H34L30 21H19Z" />
          </svg>
          I-SOLAR
        </div>
        {navShown.map((k) => {
          const Icon = icons[k];
          return (
            <button
              key={k}
              title={pages[k]}
              className={page === k ? "on" : ""}
              onClick={() => go(k)}
            >
              <Icon />
              <span>{pages[k]}</span>
              {k === 5 && open(all).length > 0 && <em>{open(all).length}</em>}
            </button>
          );
        })}
        <button className="more-pages" aria-expanded={showMore} onClick={() => setExtra(!showMore)}>
          <ChevronRight />
          <span>{showMore ? "Less" : "More"}</span>
        </button>
        <div className="fill" />
        <a className="website" title="I-SOLAR website" href={__WEBSITE__} {...(framed ? { target: "_blank", rel: "noopener" } : {})}>
          <Presentation />
          <span>Website</span>
        </a>
        <button className="profile" title="Demo profile" onClick={() => go(7)}>
          <b>{initials}</b>
          <span>
            {prefs.name}
            <small>Demo profile</small>
          </span>
        </button>
        <div className="tabs theme" role="group" aria-label="Appearance">
          {["light", "dark"].map((mode) => (
            <button
              key={mode}
              className={prefs.theme === mode ? "on" : ""}
              aria-pressed={prefs.theme === mode}
              onClick={() => P({ ...prefs, theme: mode })}
            >
              {mode === "light" ? "Light" : "Dark"}
            </button>
          ))}
        </div>
      </nav>
      <main className={page === 2 ? "detail" : ""}>
        {!saved && (
          <p>Storage unavailable. Changes apply to this session only.</p>
        )}
        {page === 0 && (
          <Overview
            site={site}
            t={t}
            tariff={prefs.tariff}
            rate={rate}
            ack={prefs.ack}
            choose={choose}
            acknowledge={(n) =>
              P((v) => ({ ...v, ack: { ...v.ack, [n]: t } }))
            }
            go={go}
            pick={visit}
            twin={
              <Twin
                i={site}
                t={t}
                id={id}
                choose={choose}
                dept={null}
                pick={visit}
              />
            }
            compare={compare}
            events={log(ms, true)}
          />
        )}
        {page === 10 && (
          <Solar
            site={site}
            t={t}
            tariff={prefs.tariff}
            // The calculator has its own public page.
            quote={() => window.open(__BUILDER__, framed ? "_blank" : "_self")}
          />
        )}
        {page === 2 && workspace}
        {page === 9 && (
          <Bill
            site={site}
            t={t}
            tariff={prefs.tariff}
            setTariff={(tariff) => P((v) => ({ ...v, tariff }))}
          />
        )}
        {page === 1 && (
          <>
            <div className="filters">
              {finder}
              {states}
            </div>
            <div className="cards">
              {sites.map(
                (s, i) =>
                  search(s) &&
                  matches(state(i)) && (
                    <section key={s}>
                      <header>
                        <Factory />
                        {s}
                        <span className="fill" />
                        <Status s={state(i)} />
                      </header>
                      <h2>{f(load(siteData(i), t))} kW</h2>
                      <p>{f(today(siteData(i)))} kWh today</p>
                      <Trend ms={siteData(i)} t={t} />
                      <button className="outline" onClick={() => go(2, i)}>
                        Explore site <ChevronRight />
                      </button>
                    </section>
                  ),
              )}
            </div>
            {!sites.some((s, i) => search(s) && matches(state(i))) && (
              <p>No sites match these filters.</p>
            )}
          </>
        )}
        {page === 3 && (
          <>
            <div className="filters">
              {scopeSelect}
              {finder}
              {states}
            </div>
            <section>
              {filtered.map((m) => {
                const Icon = devices[m.j];
                return (
                  <button
                    className="machine"
                    key={m.id}
                    onClick={() => choose(m.id)}
                  >
                    <Icon />
                    {m.name}
                    <small>
                      {sites[m.i]} · {m.zone}
                    </small>
                    <Status s={m.status} />
                    <span>{f(reading(m, t))} kW</span>
                    <span>{temp(m, t)}</span>
                    <ChevronRight />
                  </button>
                );
              })}
              {!filtered.length && <p>No matching equipment.</p>}
            </section>
          </>
        )}
        {(page === 4 || page === 6) && analytics()}
        {page === 5 && (
          <>
            <div className="filters">
              {scopeSelect}
              {finder}
              {states}
              <Select
                label="Review"
                items={["All events", "Acknowledged", "Unacknowledged"]}
                value={ackFilter}
                set={W}
              />
            </div>
            <section>{log(scoped)}</section>
          </>
        )}
        {page === 8 && (
          <Attendance
            site={site}
            setSite={S}
            t={t}
            punches={prefs.punches}
            punch={(p) =>
              P((v) => ({ ...v, punches: [...v.punches, p].slice(-500) }))
            }
            enabled={prefs.attendance}
            enable={() => P((v) => ({ ...v, attendance: true }))}
          />
        )}
        {page === 7 && (
          <section className="settings">
            <header>Demo profile · local session</header>
            <label>
              Display name
              <input
                value={prefs.name}
                onChange={(e) => P({ ...prefs, name: e.target.value })}
              />
            </label>
            <label>
              Startup site
              <Select
                label="Startup site"
                value={sites[prefs.site]}
                items={sites}
                set={(s) => P({ ...prefs, site: sites.indexOf(s) })}
              />
            </label>
            <label>
              Estimated rate (RM/kWh)
              <input
                key={prefs.rate}
                type="number"
                min="0"
                max="100"
                step=".01"
                defaultValue={prefs.rate}
                onBlur={(e) => {
                  const v = e.target.valueAsNumber;
                  if (v >= 0 && v <= 100) P({ ...prefs, rate: v });
                  else e.target.value = String(rate);
                }}
              />
            </label>
            <p>
              Estimates use gross consumption before solar credits. The rate
              saves when you leave the field.
            </p>
            <label>
              Attendance add-on (fingerprint and NFC punch)
              <input
                type="checkbox"
                checked={prefs.attendance}
                onChange={() =>
                  P({ ...prefs, attendance: !prefs.attendance })
                }
              />
            </label>
            <label>
              Alert badge
              <input
                type="checkbox"
                checked={prefs.notify}
                onChange={() => P({ ...prefs, notify: !prefs.notify })}
              />
            </label>
            <label>
              Simulated data · live updates
              <input
                type="checkbox"
                checked={prefs.live}
                onChange={() => P({ ...prefs, live: !prefs.live })}
              />
            </label>
            <p>
              Switch off to freeze simulated readings. No equipment is
              connected.
            </p>
            <button
              className="outline"
              onClick={() => {
                P(defaults);
                T(start);
                L(true);
                R(true);
                go(0, 0);
              }}
            >
              Reset demo
            </button>
          </section>
        )}
      </main>
      {finding && <Palette items={items} close={() => K(false)} />}
      {drawer && m && (
        <>
          <div className="veil" onClick={() => U(false)} />
          <section role="dialog" aria-label={m.name} className="drawer">
            <header>
              {sites[m.i]} · {m.zone}
              <span className="fill" />
              <button autoFocus title="Close" onClick={() => U(false)}>
                <X />
              </button>
            </header>
            <h2>{m.name}</h2>
            <p>
              {models[m.i].assets.find((a) => a.sensor === id)?.equipmentId} ·{" "}
              <Status s={m.status} />
            </p>
            <h3>
              {f(reading(m, t))} kW　 {temp(m, t)}　{" "}
              {m.battery
                ? battery(m, t).mode
                : f(energy(m, t)) + " kWh today"}
            </h3>
            {m.battery && (
              <p>
                {f(battery(m, t).soc, 0)}% charged,{" "}
                {f((battery(m, t).soc * battery(m, t).capacity) / 100, 0)} of{" "}
                {f(battery(m, t).capacity, 0)} kWh
              </p>
            )}
            {handlerStats(m, t) && (
              <p>
                {f(handlerStats(m, t)!.uph, 0)} units per hour,{" "}
                {f(handlerStats(m, t)!.yield, 1)}% yield,{" "}
                {f(handlerStats(m, t)!.today, 0)} units today
              </p>
            )}
            <header>
              {m.solar ? "Generation" : m.battery ? "Battery power" : "Demand"} ·
              last hour (kW)
            </header>
            <Trend ms={[m]} t={t} />
            <header>Event history</header>
            {log([m])}
            <button
              className="outline"
              onClick={() => {
                go(2, m.i);
                D(m.id);
              }}
            >
              Show in plant <Box />
            </button>
          </section>
        </>
      )}
    </>
  );
}
if (inside) {
  document.documentElement.classList.add(inside === "app" ? "in-app" : "embed");
  new ResizeObserver(() => window.parent.postMessage({ isolarPlant: Math.ceil(document.body.getBoundingClientRect().height) }, "*")).observe(document.body);
}
if (inApp) {
  wearTheApp();
  // The page is as tall as all it holds, so the app says which part is on screen;
  // a machine's panel opens there.
  addEventListener("message", (e) => {
    const view = e.source === parent && e.data?.isolarView;
    if (!view) return;
    document.documentElement.style.setProperty("--view-top", view.top + "px");
    document.documentElement.style.setProperty("--view-height", view.height + "px");
  });
}
createRoot(document.getElementById("root")!).render(<App />);
