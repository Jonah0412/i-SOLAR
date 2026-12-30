import React, { useEffect, useState } from "react";
import { Camera, Clock, Download, LogIn, LogOut } from "lucide-react";
import { useApp, type Key } from "../ctx";
import { Card } from "../ui";
import { useStaff } from "./ctx";
import { clock, isLate, moment, useAttendance, type Day } from "./attendance";
import type { Staff } from "./store";

const span = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
const hours = (day?: Day) => (day?.in && day.out ? ((day.out - day.in) / 3_600_000).toFixed(1) : "–");

function usePlace() {
  const { t } = useApp();
  return (site?: string) => (site === "office" ? t("at.office") : (site ?? "–"));
}

/** The big button on the staff home. */
export function CheckIn() {
  const { me, data, today } = useStaff();
  const { t, day: date, locale } = useApp();
  const { days, start, of, save } = useAttendance(today);
  const place = usePlace();
  const mine = of(me.id, today);
  const installer = me.role === "installer";
  const jobs = data.allJobs.filter((j) => j.assignee === me.id && j.date === today && j.status !== "done");
  const siteOf = (id: string) => {
    const c = data.customers.find((x) => x.id === jobs.find((j) => j.id === id)?.customer);
    return c ? `${c.name}, ${c.address || c.area}` : "office";
  };
  const [job, setJob] = useState(jobs[0]?.id ?? "office");
  const [photo, setPhoto] = useState(false);
  const [left, setLeft] = useState("18:00");
  const [now, setNow] = useState(() => Date.now());
  const inside = !!mine?.in && !mine.out;
  useEffect(() => {
    if (!inside) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [inside]);
  // A day before today that was never closed.
  const forgot = days.find((d) => d.staff === me.id && d.date < today && d.in && !d.out);

  return (
    <Card className="span-12 checkin">
      <div className="checkin-say">
        <h2>{t("at.title")}</h2>
        <p className="state" role="status">
          {mine?.out ? t("at.out", { time: clock(mine.out, locale) }) : mine?.in ? t("at.in", { time: clock(mine.in, locale) }) : t("at.notYet")}
          {mine && isLate(mine, start) && <span className="chip warn">{t("at.late")}</span>}
        </p>
        {mine?.in && (
          <p className="timer" aria-label={t("at.timer")}>
            <Clock size={22} aria-hidden="true" />
            {span((mine.out ?? now) - mine.in)}
          </p>
        )}
        {mine?.in && (
          <p className="hint">
            {t("at.place", { site: place(mine.site) })}
            {mine.photo ? ` · ${t("at.photoAdded")}` : ""}
          </p>
        )}
        {inside && now > moment(today, "18:00") && <p className="hint">{t("at.remind")}</p>}
      </div>
      {!mine?.in && (
        <div className="checkin-do">
          {installer && (
            <label>
              {t("at.job")}
              <select value={job} onChange={(e) => setJob(e.target.value)}>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {t(`mt.type.${j.service}` as Key)} · {siteOf(j.id)}
                  </option>
                ))}
                <option value="office">{t("at.office")}</option>
              </select>
            </label>
          )}
          <button type="button" className="button photo" aria-pressed={photo} onClick={() => setPhoto(!photo)}>
            <Camera size={18} aria-hidden="true" />
            {t(photo ? "at.photoAdded" : "at.photo")}
          </button>
          <button type="button" className="button primary big" onClick={() => save({ staff: me.id, date: today, in: Date.now(), site: installer ? siteOf(job) : "office", photo })}>
            <LogIn size={24} aria-hidden="true" />
            {t("at.checkIn")}
          </button>
        </div>
      )}
      {inside && (
        <div className="checkin-do">
          <button type="button" className="button primary big" onClick={() => save({ ...mine!, out: Date.now() })}>
            <LogOut size={24} aria-hidden="true" />
            {t("at.checkOut")}
          </button>
        </div>
      )}
      {forgot && (
        <form
          className="forgot"
          onSubmit={(e) => {
            e.preventDefault();
            save({ ...forgot, out: Math.max(forgot.in!, moment(forgot.date, left)) });
          }}
        >
          <p>{t("at.forgot", { date: date(forgot.date) })}</p>
          <label>
            {t("at.forgotTime")}
            <input type="time" value={left} required onChange={(e) => setLeft(e.target.value)} />
          </label>
          <button type="submit" className="button small">
            {t("at.save")}
          </button>
        </form>
      )}
    </Card>
  );
}

type Status = "in" | "out" | "notYet" | "leave" | "none" | "open";
const statusOf = (day: Day | undefined, date: string, today: string): Status =>
  day?.leave && !day.in ? "leave" : day?.out ? "out" : day?.in ? (date === today ? "in" : "open") : date === today ? "notYet" : "none";

/** A cell a spreadsheet will read as words, never as a formula. */
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;

export default function Attendance() {
  const { me, data, today } = useStaff();
  const { t, day: date, locale } = useApp();
  const { days, start, of, setStart } = useAttendance(today);
  const place = usePlace();
  const [on, setOn] = useState(today);
  const [who, setWho] = useState("all");
  const mine = days.filter((d) => d.staff === me.id && d.in);
  const time = (at?: number) => (at ? clock(at, locale) : "–");
  const team = data.team.filter((s) => who === "all" || s.id === who);
  const row = (s: Staff) => {
    const d = of(s.id, on);
    return { s, d, status: statusOf(d, on, today), late: !!d && isLate(d, start) };
  };
  const rows = team.map(row);
  const download = () => {
    const head = ["at.date", "at.name", "at.role", "at.status", "at.colIn", "at.colOut", "at.hours", "at.site", "at.late"] as Key[];
    const body = rows.map(({ s, d, status, late }) => [on, s.name, t(`sf.role.${s.role}`), t(`at.s.${status}`), time(d?.in), time(d?.out), hours(d), d?.in ? place(d.site) : "–", late ? t("at.late") : ""]);
    const text = [head.map((k) => t(k)), ...body].map((r) => r.map(cell).join(",")).join("\r\n");
    const link = document.createElement("a");
    // The mark at the start tells Excel the file is UTF-8.
    link.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
    link.download = `attendance-${on}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="grid">
      <CheckIn />
      {me.role === "owner" && (
        <Card title={t("at.team")} className="span-12">
          <div className="filters-row">
            <label>
              {t("at.date")}
              <input type="date" value={on} max={today} onChange={(e) => e.target.value && setOn(e.target.value)} />
            </label>
            <label>
              {t("at.staff")}
              <select value={who} onChange={(e) => setWho(e.target.value)}>
                <option value="all">{t("at.all")}</option>
                {data.team.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("at.start")}
              <input type="time" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
            </label>
            <button type="button" className="button small" onClick={download}>
              <Download size={16} aria-hidden="true" />
              {t("at.csv")}
            </button>
          </div>
          <div className="wide" tabIndex={0} role="group" aria-label={t("at.team")}>
            <table className="rows attend team">
              <thead>
                <tr>
                  {(["at.name", "at.role", "at.status", "at.colIn", "at.site"] as Key[]).map((k) => (
                    <th key={k} scope="col">
                      {t(k)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ s, d, status, late }) => (
                  <tr key={s.id}>
                    <th scope="row">{s.name}</th>
                    <td>{t(`sf.role.${s.role}`)}</td>
                    <td>
                      {t(`at.s.${status}`)}
                      {late && <span className="chip warn">{t("at.late")}</span>}
                    </td>
                    <td>{time(d?.in)}</td>
                    <td>{d?.in ? place(d.site) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Card title={t("at.mine")} className="span-12">
        {mine.length ? (
          <div className="wide" tabIndex={0} role="group" aria-label={t("at.mine")}>
            <table className="rows attend mine">
              <thead>
                <tr>
                  {(["at.date", "at.colIn", "at.colOut", "at.hours", "at.site"] as Key[]).map((k) => (
                    <th key={k} scope="col">
                      {t(k)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mine.map((d) => (
                  <tr key={d.date}>
                    <th scope="row">{date(d.date, { day: "numeric", month: "short" })}</th>
                    <td>
                      {time(d.in)}
                      {isLate(d, start) && <span className="chip warn">{t("at.late")}</span>}
                    </td>
                    <td>{time(d.out)}</td>
                    <td>{hours(d)}</td>
                    <td>{place(d.site)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="hint">{t("at.none")}</p>
        )}
        <p className="hint">{t("at.device")}</p>
      </Card>
    </div>
  );
}
