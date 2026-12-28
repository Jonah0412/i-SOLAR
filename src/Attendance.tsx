// Attendance add-on: a simulated punch terminal, today's roster and a punch log.
import { useEffect, useRef, useState } from "react";
import {
  Fingerprint,
  Nfc,
  CircleCheck,
  TriangleAlert,
  Users,
  History,
} from "lucide-react";
import { ExportButton } from "./export";
import { clock, date, sites } from "./data";
import {
  punchesFor,
  roster,
  staffFor,
  type Method,
  type Punch,
} from "./attendance";

type Props = {
  site: number;
  setSite: (i: number) => void;
  t: number;
  punches: Punch[];
  punch: (p: Punch) => void;
  enabled: boolean;
  enable: () => void;
};

const hhmm = (s: number) => clock(s).slice(0, 5);
const hours = (s: number) =>
  Math.floor(s / 3600) +
  " h " +
  String(Math.floor((s % 3600) / 60)).padStart(2, "0") +
  " m";

export default function Attendance({
  site,
  setSite,
  t,
  punches,
  punch,
  enabled,
  enable,
}: Props) {
  const [method, M] = useState<Method>("Fingerprint"),
    [who, W] = useState(""),
    [scanning, S] = useState(false),
    [result, R] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef(0),
    now = useRef(t);
  now.current = t;
  // Changing site or method cancels a scan in progress.
  useEffect(() => {
    clearTimeout(timer.current);
    S(false);
    R(null);
    W("");
  }, [site, method]);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!enabled)
    return (
      <section className="addon">
        <header>
          <Fingerprint />
          Attendance add-on
        </header>
        <p>
          Staff punch in and out with a fingerprint or an NFC card. Supervisors
          see who is on site, who arrived late and the hours worked, and export
          them for payroll.
        </p>
        <button className="outline" onClick={enable}>
          Turn on add-on
        </button>
      </section>
    );

  const staff = staffFor(site),
    rows = roster(site, t, punches),
    log = punchesFor(site, t, punches).reverse(),
    person = who || staff[staff.length - 1].id;

  function scan() {
    S(true);
    R(null);
    timer.current = window.setTimeout(() => {
      S(false);
      const s = staff.find((x) => x.id === person);
      if (!s) {
        R({
          ok: false,
          text:
            (method === "NFC card" ? "Card" : "Fingerprint") +
            " not recognised. Nothing was recorded. Try again or ask a supervisor.",
        });
        return;
      }
      const time = now.current,
        row = roster(site, time, punches).find((x) => x.id === s.id)!,
        dir = row.status === "On site" ? "out" : "in";
      punch({ staff: s.id, time, dir, method });
      R({ ok: true, text: `${s.name} punched ${dir} at ${clock(time)}` });
    }, 900);
  }

  function csvRows() {
    const csv = [
      ["Simulated demo data, not real records"],
      ["Date", "Site", "Staff ID", "Name", "Department", "First in", "Last punch", "Status", "Late", "Hours"],
      ...rows.map((r) => [
        date(t),
        sites[site],
        r.id,
        r.name,
        r.dept,
        r.first ? hhmm(r.first.time) : "",
        r.last ? r.last.dir + " " + hhmm(r.last.time) : "",
        r.status,
        r.late ? "Yes" : "No",
        (r.worked / 3600).toFixed(2),
      ]),
    ];
    return csv;
  }

  const Icon = method === "NFC card" ? Nfc : Fingerprint,
    count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <>
      <div className="filters">
        <select
          aria-label="Factory"
          value={sites[site]}
          onChange={(e) => setSite(sites.indexOf(e.target.value))}
        >
          {sites.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <ExportButton
          name={`I-Solar-attendance-${sites[site]}-${date(t)}.csv`}
          rows={csvRows}
          label="Export CSV"
        />
      </div>
      <div className="totals">
        {[
          ["On site now", count("On site")],
          ["Arrived late", rows.filter((r) => r.late).length],
          ["Left for the day", count("Left")],
          ["Not punched in", count("Not in")],
        ].map(([label, n]) => (
          <div key={label}>
            <small>{label}</small>
            <h2>{n}</h2>
          </div>
        ))}
      </div>
      <div className="attendance">
        <section className="terminal">
          <header>
            <Icon />
            Punch terminal
            <span className="fill" />
            <small>{hhmm(t)}</small>
          </header>
          <div className="tabs" role="group" aria-label="Punch method">
            {(["Fingerprint", "NFC card"] as Method[]).map((m) => (
              <button
                key={m}
                className={method === m ? "on" : ""}
                aria-pressed={method === m}
                onClick={() => M(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <label>
            Simulate this person
            <select
              value={person}
              disabled={scanning}
              onChange={(e) => {
                W(e.target.value);
                R(null);
              }}
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.id})
                </option>
              ))}
              <option value="unknown">
                Unregistered {method === "NFC card" ? "card" : "finger"}
              </option>
            </select>
          </label>
          <button
            className={"reader " + (scanning ? "scanning" : "")}
            disabled={scanning}
            onClick={scan}
          >
            <Icon />
            <span>
              {scanning
                ? "Reading…"
                : method === "NFC card"
                  ? "Tap card"
                  : "Scan finger"}
            </span>
          </button>
          <div
            className={"outcome " + (result ? (result.ok ? "ok" : "no") : "")}
            aria-live="polite"
          >
            {result && (result.ok ? <CircleCheck /> : <TriangleAlert />)}
            {result?.text}
          </div>
          <p>Simulation only. No fingerprint or card is read or stored.</p>
        </section>
        <section className="roster">
          <header>
            <Users />
            Today at {sites[site]}
          </header>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Shift</th>
                <th>First in</th>
                <th>Last punch</th>
                <th>Hours</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.name}
                    <small>
                      {r.id} · {r.dept}
                    </small>
                  </td>
                  <td>{hhmm(r.shift)}</td>
                  <td>
                    {r.first ? hhmm(r.first.time) : "—"}
                    {r.late && <small className="late">Late</small>}
                  </td>
                  <td>
                    {r.last
                      ? (r.last.dir === "in" ? "In " : "Out ") +
                        hhmm(r.last.time)
                      : "—"}
                  </td>
                  <td>{r.first ? hours(r.worked) : "—"}</td>
                  <td className={"state " + r.status.replace(" ", "-")}>
                    {r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section>
        <header>
          <History />
          Punch log
        </header>
        {log.map((p, k) => (
          <div className="compare" key={k}>
            {p.method === "NFC card" ? <Nfc /> : <Fingerprint />}
            {staff.find((s) => s.id === p.staff)!.name}
            <span className="fill" />
            <small>{p.method}</small>
            <span>Punched {p.dir}</span>
            <time>{clock(p.time)}</time>
          </div>
        ))}
        {!log.length && <p>No punches yet today.</p>}
      </section>
    </>
  );
}
