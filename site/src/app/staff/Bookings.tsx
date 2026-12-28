// Visits and installation jobs: a month to look at, a day to work through.
import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useApp, type Key } from "../ctx";
import { addDays } from "../data";
import { Card } from "../ui";
import { customerName, staffName, useStaff } from "./ctx";
import { may, type Job, type Service } from "./store";

const services: Service[] = ["install", "inspection", "cleaning", "repair"];

export function JobList({ jobs, dated = true }: { jobs: Job[]; dated?: boolean }) {
  const { me, data, today, actions, run } = useStaff();
  const { t, day } = useApp();
  const installers = data.team.filter((s) => s.role === "installer");
  // The visit being moved or cancelled.
  const [asking, setAsking] = useState<{ id: string; what: "move" | "cancel"; date: string; time: Job["time"] } | null>(null);
  if (!jobs.length) return <p className="hint">{t("sf.noJobs")}</p>;
  return (
    <ul className="jobs">
      {jobs.map((j) => {
        const customer = data.customers.find((c) => c.id === j.customer);
        return (
          <li key={j.id}>
            <p className="job-when">
              {dated && <strong>{j.date === today ? t("sf.today") : day(j.date, { weekday: "short", day: "numeric", month: "short" })}</strong>}
              <span>{t(`mt.${j.time}`)}</span>
            </p>
            <div>
              <p>
                <strong>{t(`mt.type.${j.service}`)}</strong> · {customerName(data, j.customer)}
              </p>
              <p className="hint">
                {customer?.address || customer?.area}
                {customer && (
                  <>
                    {" · "}
                    <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}>{customer.phone}</a>
                  </>
                )}
                {j.note ? ` · ${j.note}` : ""}
              </p>
              <div className="job-actions">
                <span className={`chip ${j.status === "confirmed" ? "good" : ""}`}>{t(`sf.job.${j.status}` as Key)}</span>
                {j.status === "confirmed" && !installers.some((s) => s.id === j.assignee) && <span className="chip warn">{t("sf.needsInstaller")}</span>}
                {may.plan(me.role) && j.status !== "done" ? (
                  <select aria-label={`${t("sf.assign")}: ${customerName(data, j.customer)}`} value={j.assignee ?? ""} onChange={(e) => run(() => actions.assignJob(j, e.target.value || undefined))}>
                    <option value="">{t("sf.nobody")}</option>
                    {installers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="hint">{staffName(data, j.assignee) || t("sf.nobody")}</span>
                )}
                {may.plan(me.role) && j.status === "requested" && (
                  <button type="button" className="button small primary" onClick={() => run(() => actions.setJobStatus(j, "confirmed"))}>
                    {t("sf.confirm")}
                  </button>
                )}
                {j.status === "confirmed" && j.date <= today && may.finish(me.role) && (may.plan(me.role) || j.assignee === me.id) && (
                  <button type="button" className="button small" onClick={() => run(() => actions.setJobStatus(j, "done"))}>
                    {t("sf.markDone")}
                  </button>
                )}
                {may.plan(me.role) && j.status !== "done" && actions.moveJob && asking?.id !== j.id && (
                  <>
                    <button type="button" className="link" onClick={() => setAsking({ id: j.id, what: "move", date: j.date, time: j.time })}>
                      {t("sf.move")}
                    </button>
                    <button type="button" className="link" onClick={() => setAsking({ id: j.id, what: "cancel", date: j.date, time: j.time })}>
                      {t("sf.cancelVisit")}
                    </button>
                  </>
                )}
              </div>
              {asking?.id === j.id && (
                <div className="job-actions">
                  {asking.what === "move" ? (
                    <>
                      <input type="date" aria-label={t("mt.date")} min={today} value={asking.date} onChange={(e) => setAsking({ ...asking, date: e.target.value })} />
                      <select aria-label={t("mt.time")} value={asking.time} onChange={(e) => setAsking({ ...asking, time: e.target.value as Job["time"] })}>
                        <option value="am">{t("mt.am")}</option>
                        <option value="pm">{t("mt.pm")}</option>
                      </select>
                      <button type="button" className="button small primary" disabled={!asking.date || asking.date < today} onClick={() => run(() => actions.moveJob!(j, asking.date, asking.time)).then(() => setAsking(null))}>
                        {t("sf.saveDate")}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="button small primary" onClick={() => run(() => actions.cancelJob!(j)).then(() => setAsking(null))}>
                      {t("sf.cancelSure")}
                    </button>
                  )}
                  <button type="button" className="link" onClick={() => setAsking(null)}>
                    {t("sf.keep")}
                  </button>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function Bookings({ forCustomer, alertId }: { forCustomer?: string; alertId?: string }) {
  const { me, data, today, actions, run } = useStaff();
  const { t, day, monthName, locale } = useApp();
  const [busy, setBusy] = useState(false);
  const jobs = data.allJobs.filter((j) => me.role !== "installer" || j.assignee === me.id);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState(today);
  const [customer, setCustomer] = useState(forCustomer ?? "");
  // Arrived from an alert: the visit is for it, and booking it deals with the alert.
  const alert = data.allAlerts.find((a) => a.id === alertId && a.customer === forCustomer && !a.handled);
  const [service, setService] = useState<Service>(!alert ? "inspection" : alert.type === "cleaning" ? "cleaning" : "repair");
  const formCard = useRef<HTMLDivElement>(null);
  // On a phone the form is far below the calendar.
  useEffect(() => {
    if (forCustomer) formCard.current?.scrollIntoView({ block: "center" });
  }, [forCustomer]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState<Job["time"]>("am");
  const [error, setError] = useState(false);
  // The same visit booked twice is asked about before it is saved.
  const [twice, setTwice] = useState("");
  const [booked, setBooked] = useState("");

  const first = `${month}-01`;
  // Weeks start on Monday.
  const lead = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  const step = (by: number) => {
    const d = new Date(first + "T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + by);
    setMonth(d.toISOString().slice(0, 7));
  };
  const days: string[] = [];
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) days.push(d);
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(locale, { weekday: "narrow", timeZone: "UTC" }));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!customer || !date || date < today) return setError(true);
    const same = `${customer} ${service} ${date} ${time}`;
    if (twice !== same && data.allJobs.some((j) => j.customer === customer && j.service === service && j.date === date && j.status !== "done")) return setTwice(same);
    setTwice("");
    setBusy(true);
    const saved = await run(async () => (await actions.addJob({ customer, service, date, time }), true));
    setBusy(false);
    if (!saved) return;
    if (alert && customer === alert.customer) await run(() => actions.setAlert(alert, true));
    setPicked(date);
    setMonth(date.slice(0, 7));
    setBooked(t("sf.booked", { name: customerName(data, customer), date: day(date) }));
    setCustomer("");
    setDate("");
    setError(false);
  }

  return (
    <div className="grid">
      <Card className="span-5">
        <div className="month-head">
          <button type="button" className="icon-button" aria-label={t("sf.prevMonth")} onClick={() => step(-1)}>
            <ChevronLeft size={20} />
          </button>
          <h2>{monthName(month, true)}</h2>
          <button type="button" className="icon-button" aria-label={t("sf.nextMonth")} onClick={() => step(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="month">
          {weekdays.map((w, i) => (
            <span key={i} aria-hidden="true">
              {w}
            </span>
          ))}
          {days.map((d, i) => {
            const n = jobs.filter((j) => j.date === d).length;
            return (
              <button key={d} type="button" style={i === 0 ? { gridColumnStart: lead + 1 } : undefined} className={d === today ? "is-today" : ""} aria-pressed={d === picked} onClick={() => setPicked(d)}>
                {i + 1}
                {n > 0 && (
                  <>
                    <i aria-hidden="true">{n}</i>
                    <span className="sr">, {t("sf.visits", { n })}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </Card>
      <Card title={day(picked, { weekday: "long", day: "numeric", month: "long" })} className="span-7">
        <JobList jobs={jobs.filter((j) => j.date === picked)} dated={false} />
      </Card>
      <Card title={me.role === "installer" ? t("sf.myJobs") : t("sf.upcoming")} className={may.plan(me.role) ? "span-7" : "span-12"}>
        <JobList jobs={jobs.filter((j) => j.status !== "done" && j.date >= today)} />
      </Card>
      {may.plan(me.role) && (
        <Card title={t("sf.newVisit")} className="span-5">
          <div ref={formCard} />
          <form onSubmit={add} noValidate>
            <div className="two">
              <label>
                {t("sf.customer")}
                <select value={customer} onChange={(e) => (setCustomer(e.target.value), setError(false))}>
                  <option value="">{t("sf.choose")}</option>
                  {data.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("mt.service")}
                <select value={service} onChange={(e) => setService(e.target.value as Service)}>
                  {services.map((s) => (
                    <option key={s} value={s}>
                      {t(`mt.type.${s}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("mt.date")}
                <input type="date" min={today} value={date} onChange={(e) => (setDate(e.target.value), setError(false))} />
              </label>
              <label>
                {t("mt.time")}
                <select value={time} onChange={(e) => setTime(e.target.value as Job["time"])}>
                  <option value="am">{t("mt.am")}</option>
                  <option value="pm">{t("mt.pm")}</option>
                </select>
              </label>
            </div>
            {error && (
              <p className="error" role="alert">
                {t("sf.e.visit")}
              </p>
            )}
            <button type="submit" className="button primary" disabled={busy}>
              <Plus size={18} aria-hidden="true" />
              {t(twice ? "sf.addAnyway" : "sf.addVisit")}
            </button>
            {twice && (
              <p className="error" role="alert">
                {t("sf.twice")}
              </p>
            )}
            <p className="hint" role="status">
              {booked}
            </p>
          </form>
        </Card>
      )}
    </div>
  );
}
