import React, { useState } from "react";
import { CalendarCheck, Check, Lock } from "lucide-react";
import settings from "../../../content/site.json";
import { useAccount, useApp, useStored, type Key } from "../ctx";
import { addDays } from "../data";
import { Card, Facts } from "../ui";
import { noteCancelled, useDemoData } from "../staff/store";

export type Booking = { id: number; service: "cleaning" | "inspection" | "repair"; date: string; time: "am" | "pm"; note: string };
const services = ["cleaning", "inspection", "repair"] as const;

export default function Maintenance({ may }: { may: boolean }) {
  const account = useAccount();
  const { t, day } = useApp();
  const { profile } = account;
  const [bookings, setBookings] = useStored<Booking[]>(`isolar.app.${profile.id}.bookings`, []);
  const [service, setService] = useState<Booking["service"]>("cleaning");
  const [date, setDate] = useState("");
  const [time, setTime] = useState<Booking["time"]>("am");
  const [note, setNote] = useState("");
  const [error, setError] = useState<Key | null>(null);
  const [done, setDone] = useState<Booking | null>(null);
  const first = addDays(account.date, 1);
  const last = addDays(account.date, 183);
  // Everything i-Solar has on the books for this customer: asked for here, or booked by staff.
  const { data } = useDemoData();
  const jobs = data.allJobs.filter((j) => j.customer === profile.id);
  const upcoming = jobs.filter((j) => j.status !== "done" && j.date >= account.date);
  const history = [...jobs.filter((j) => j.status === "done").map((j) => ({ date: j.date, type: j.service })), ...account.visits].sort((a, b) => b.date.localeCompare(a.date));
  // Installation and inspection are not maintenance: the free visit is still to come.
  const maintenance = (s: string) => s === "cleaning" || s === "repair";
  const isFree = !history.some((v) => maintenance(v.type)) && !upcoming.some((j) => maintenance(j.service));
  const lastClean = history.find((v) => v.type === "cleaning" || v.type === "install")!.date;
  const due = addDays(lastClean, 182);
  // A cleaning notice since the last clean means it is due now, whatever the calendar says.
  const overdue = due <= account.date || account.alerts.some((a) => a.type === "cleaning" && a.date > lastClean);

  function book(e: React.FormEvent) {
    e.preventDefault();
    // The second tap of a double tap finds the form already sent.
    if (!date && done) return;
    if (!date || date < first) return setError("mt.e.date");
    if (date > last) return setError("mt.e.far");
    if (upcoming.some((j) => j.date === date && j.time === time)) return setError("mt.e.taken");
    const booking = { id: Date.now(), service, date, time, note: note.trim() };
    setBookings([...bookings, booking]);
    setDone(booking);
    setDate("");
    setNote("");
  }
  const message = (b: Booking) =>
    `${t("mt.msg")}\n${profile.name}, ${profile.place}\n${t(`mt.type.${b.service}` as Key)}, ${day(b.date)}, ${t(`mt.${b.time}` as Key)}${b.note ? `\n${b.note}` : ""}`;
  const whatsapp = settings.whatsapp.replace(/\D/g, "");

  return (
    <div className="grid">
      <Card title={t("mt.book")} className="span-7">
        <p className={`chip ${isFree ? "good" : ""}`}>{t(isFree ? "mt.free" : "mt.paid")}</p>
        {!may && (
          <p className="locked">
            <Lock size={16} aria-hidden="true" />
            {t("ems.locked")}
          </p>
        )}
        <form onSubmit={book} noValidate>
          <fieldset disabled={!may}>
          <div className="two">
            <label>
              {t("mt.service")}
              <select value={service} onChange={(e) => setService(e.target.value as Booking["service"])}>
                {services.map((s) => (
                  <option key={s} value={s}>
                    {t(`mt.type.${s}`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("mt.date")}
              <input type="date" min={first} max={last} value={date} onChange={(e) => (setDate(e.target.value), setError(null), setDone(null))} />
            </label>
            <label>
              {t("mt.time")}
              <select value={time} onChange={(e) => (setTime(e.target.value as Booking["time"]), setError(null))}>
                <option value="am">{t("mt.am")}</option>
                <option value="pm">{t("mt.pm")}</option>
              </select>
            </label>
            <label>
              {t("mt.note")}
              <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
          <button type="submit" className="button primary">
            <CalendarCheck size={18} aria-hidden="true" />
            {t("mt.request")}
          </button>
          </fieldset>
        </form>
        {done && (
          <div className="sent" role="status">
            <Check aria-hidden="true" />
            <p>{t(whatsapp ? "mt.saved" : "mt.savedDemo", { date: day(done.date) })}</p>
            {whatsapp && (
              <a className="button" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message(done))}`} target="_blank" rel="noopener">
                {t("mt.whatsapp")}
              </a>
            )}
          </div>
        )}
      </Card>
      <div className="span-5 stack">
        <Card title={t("mt.upcoming")}>
          {upcoming.length ? (
            <ul className="list">
              {upcoming.map((j) => {
                // Only a visit asked for here can be taken back here.
                const own = bookings.find((b) => `${profile.id}:${b.id}` === j.id);
                return (
                  <li key={j.id}>
                    <p>
                      <strong>{t(`mt.type.${j.service}`)}</strong>
                      <span>
                        {day(j.date)}, {t(`mt.${j.time}`)} · {t(j.status === "confirmed" ? "sf.job.confirmed" : "mt.requested")}
                      </span>
                    </p>
                    {own && may && (
                      <button type="button" className="link" onClick={() => (setBookings(bookings.filter((x) => x !== own)), setDone(null), noteCancelled(profile.id, profile.name))}>
                        {t("mt.cancel")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="hint">{t("mt.none")}</p>
          )}
        </Card>
        <Card title={t("mt.reminders")}>
          <p>{t(overdue ? "mt.cleanNow" : "mt.cleanDue", { date: day(due) })}</p>
        </Card>
      </div>
      <Card title={t("mt.history")} className="span-12">
        <Facts rows={history.map((v) => [day(v.date), t(`mt.type.${v.type}` as Key)])} />
        <p className="hint">{t("mt.price")}</p>
      </Card>
    </div>
  );
}
