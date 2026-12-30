import React, { useState } from "react";
import { useApp, type Key } from "../ctx";
import { addDays } from "../data";
import { Card } from "../ui";
import { useStaff } from "./ctx";
import { JobList } from "./Bookings";
import { access, type Area } from "./store";
import { client } from "./server";
import { CheckIn } from "./Attendance";

/** Temporary passwords are known to whoever made them; this replaces one. */
function Password() {
  const { t } = useApp();
  const [value, setValue] = useState("");
  const [said, setSaid] = useState<Key | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (value.length < 8) return setSaid("sf.e.short");
    const { error } = await client!.auth.updateUser({ password: value });
    setSaid(error ? "sf.e.save" : "sf.passwordSaved");
    if (!error) setValue("");
  }
  return (
    <Card title={t("sf.changePassword")} className="span-12">
      <form onSubmit={save} noValidate>
        <label>
          {t("sf.newPassword")}
          <input type="password" autoComplete="new-password" value={value} onChange={(e) => (setValue(e.target.value), setSaid(null))} />
        </label>
        <button type="submit" className="button small">
          {t("sf.changePassword")}
        </button>
        {said && <p role={said === "sf.passwordSaved" ? "status" : "alert"}>{t(said)}</p>}
      </form>
    </Card>
  );
}

export default function Today() {
  const { me, data, today } = useStaff();
  const { t, num, locale } = useApp();
  const can = access[me.role];
  const mine = data.allJobs.filter((j) => me.role !== "installer" || j.assignee === me.id);
  const week = mine.filter((j) => j.status !== "done" && j.date >= today && j.date <= addDays(today, 7));
  const figures: [Key, number, string][] = [];
  if (can.includes("quotes")) figures.push(["sf.newQuotes", data.allQuotes.filter((q) => q.status === "new").length, "#/quotes"]);
  if (can.includes("bookings")) figures.push([me.role === "installer" ? "sf.myWeek" : "sf.week", week.length, "#/bookings"]);
  if (can.includes("alerts")) figures.push(["sf.openAlerts", data.allAlerts.filter((a) => !a.handled).length, "#/alerts"]);
  if (can.includes("customers")) figures.push(["sf.activeSystems", data.customers.filter((c) => c.status === "active").length, "#/customers"]);
  // Only news about the parts this person can open.
  const news = data.log.filter((e) => (can as string[]).includes(e.area satisfies Area)).slice(0, 8);
  const span = figures.length === 4 ? "span-3" : figures.length === 3 ? "span-4" : figures.length === 2 ? "span-6" : "span-12";

  return (
    <div className="grid">
      <CheckIn />
      {figures.map(([label, value, href], i) => (
        <a key={label} href={href} className={`card big-stat ${span} ${i === 0 ? "sky" : ""}`}>
          <h2>{t(label)}</h2>
          <p className="figure">{num(value)}</p>
        </a>
      ))}
      {can.includes("bookings") && (
        <Card title={t("sf.comingUp")} className="span-7">
          <JobList jobs={week} />
        </Card>
      )}
      <Card title={t("sf.activity")} className={can.includes("bookings") ? "span-5" : "span-12"}>
        {news.length ? (
          <ul className="log">
            {news.map((e, i) => (
              <li key={e.at + "-" + i}>
                <p>
                  <strong>{e.by ?? data.team.find((s) => s.id === e.who)?.name ?? t("sf.someone")}</strong> {t(e.action as Key)} {e.what}
                </p>
                <time>{new Date(e.at).toLocaleString(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hint">{t("sf.noActivity")}</p>
        )}
        {!client && <p className="hint">{t("sf.shared")}</p>}
      </Card>
      {client && <Password />}
    </div>
  );
}
