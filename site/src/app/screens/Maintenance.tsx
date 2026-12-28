import React, { useState } from "react";
import { CalendarCheck, Check } from "lucide-react";
import settings from "../../../content/site.json";
import { useAccount, useApp, useStored, type Key } from "../ctx";
import { addDays } from "../data";
import { Card, Facts } from "../ui";
import { useDemoData } from "../staff/store";

export type Booking = { id: number; service: "cleaning" | "inspection" | "repair"; date: string; time: "am" | "pm"; note: string };
const services = ["cleaning", "inspection", "repair"] as const;

export default function Maintenance() {
  const account = useAccount();
  const { t, day } = useApp();
  const { profile } = account;
  const [bookings, setBookings] = useStored<Booking[]>(`isolar.app.${profile.id}.bookings`, []);
  const [service, setService] = useState<Booking["service"]>("cleaning");
  const [date, setDate] = useState("");
  const [time, setTime] = useState<Booking["time"]>("am");
  const [note, setNote] = useState("");
  const [error, setError] = useState(false);
  const [done, setDone] = useState<Booking | null>(null);
  const first = addDays(account.date, 1);
  const history = account.visits;
  // Installation and inspection are not maintenance: the free visit is still to come.
  const free = !history.some((v) => v.type === "cleaning" || v.type === "repair");
  const isFree = free && bookings.length === 0;
  // What i-Solar staff have done with each request.
  const { data } = useDemoData();
  const statusOf = (b: Booking) => data.allJobs.find((j) => j.id === `${profile.id}:${b.id}`)?.status ?? "requested";
  const upcoming = bookings.filter((b) => b.date >= account.date && statusOf(b) !== "done").sort((a, b) => a.date.localeCompare(b.date));
  const lastClean = history.find((v) => v.type === "cleaning" || v.type === "install")!.date;
  const due = addDays(lastClean, 182);

  function book(e: React.FormEvent) {
    e.preventDefault();
    if (!date || date < first) return setError(true);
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
        <form onSubmit={book} noValidate>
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
              <input type="date" min={first} value={date} onChange={(e) => (setDate(e.target.value), setError(false), setDone(null))} />
            </label>
            <label>
              {t("mt.time")}
              <select value={time} onChange={(e) => setTime(e.target.value as Booking["time"])}>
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
              {t("mt.e.date")}
            </p>
          )}
          <button type="submit" className="button primary">
            <CalendarCheck size={18} aria-hidden="true" />
            {t("mt.request")}
          </button>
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
              {upcoming.map((b) => (
                <li key={b.id}>
                  <p>
                    <strong>{t(`mt.type.${b.service}`)}</strong>
                    <span>
                      {day(b.date)}, {t(`mt.${b.time}`)} · {t(statusOf(b) === "confirmed" ? "sf.job.confirmed" : "mt.requested")}
                    </span>
                  </p>
                  <button type="button" className="link" onClick={() => (setBookings(bookings.filter((x) => x.id !== b.id)), setDone(null))}>
                    {t("mt.cancel")}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hint">{t("mt.none")}</p>
          )}
        </Card>
        <Card title={t("mt.reminders")}>
          <p>{t(due <= account.date ? "mt.cleanNow" : "mt.cleanDue", { date: day(due) })}</p>
        </Card>
      </div>
      <Card title={t("mt.history")} className="span-12">
        <Facts rows={history.map((v) => [day(v.date), t(`mt.type.${v.type}` as Key)])} />
        <p className="hint">{t("mt.price")}</p>
      </Card>
    </div>
  );
}
