import React, { useCallback } from "react";
import { AlertTriangle, BadgeCheck, Check } from "lucide-react";
import { useAccount, useApp, Count, type Key } from "../ctx";
import { addDays, months, payback, sum } from "../data";
import { Bar, Card } from "../ui";
import { Lines } from "../charts";
import { batteryDay, useEms } from "../ems/model";
import { siteStates } from "./Roofs";
import { Angpau } from "../Angpau";
import { CERT_KWH, irec, sen } from "../../irec";

export const hourName = (h: number) => `${String(h).padStart(2, "0")}:00`;
export const shifts: { name: Key; from: number; to: number }[] = [
  { name: "ov.shift.day", from: 7, to: 15 },
  { name: "ov.shift.evening", from: 15, to: 23 },
  { name: "ov.shift.night", from: 23, to: 7 },
];
export const inShift = (h: number, s: { from: number; to: number }) => (s.from < s.to ? h >= s.from && h < s.to : h >= s.from || h < s.to);

/** The first screen: has it paid for itself, what it did today and this month. */
export default function Overview() {
  const account = useAccount();
  const { t, num, rm, day, siteName, locale } = useApp();
  const { profile, today, now, date, yearly } = account;
  const made = today.map((h) => sum(h.gen));
  const soFar = sum(made.slice(0, now));
  // Before the sun is properly up there is nothing to show for today yet.
  const early = now < 9;
  const headline = early ? sum(account.yesterday.map((h) => sum(h.gen))) : soFar;
  const all = months(account);
  const month = all[all.length - 1];
  const back = payback(account);
  // What one kWh of solar takes off the bill, on this account's figures.
  const rate = yearly / (sum(profile.sites.map((s) => s.kwp)) * 1200);
  const since = sum(all.map((m) => m.gen));
  const before = month.use * rate;
  const after = Math.max(0, before - month.saved);
  const bought = rate ? after / rate : 0;
  // Months still to go, and the month that lands in.
  const left = back.share >= 1 ? 0 : Math.ceil(back.yearsLeft * 12);
  const paidBy = addDays(date, Math.round(left * 30.44));
  // "1 yr", "2 mths": each language words its own plurals.
  const spell = (n: number, unit: "year" | "month") => (n ? new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" }).format(n) : "");
  const toGo = [spell(Math.floor(left / 12), "year"), spell(left % 12, "month")].join(" ").trim();
  // Expected savings over 25 years, panels giving a little less each year.
  const lifetime = Array.from({ length: 25 }, (_, y) => yearly * (1 - 0.005 * y)).reduce((a, b) => a + b, 0);
  const low = profile.sites.filter((s) => s.low);
  const kwh = useCallback((v: number) => num(v, v < 100 ? 1 : 0), [num]);
  const percent = useCallback((v: number) => num(v), [num]);
  // The same switches and settings as the EMS screen.
  const { settings } = useEms(profile);
  const battery = batteryDay(account, settings);
  const done = battery ? battery.flows.slice(0, now + 1) : [];
  const charged = sum(done.filter((f) => f > 0));
  const used = -sum(done.filter((f) => f < 0));
  const evening = sum(today.slice(18, 23).map((h) => h.use)) / 5;
  const backup = battery && evening ? battery.held / evening : 0;
  const state = siteStates(profile, settings.off);
  const switched = profile.sites.filter((s) => state(s) === "off" || state(s) === "partOff");
  const ems = profile.segment !== "Home" && !!profile.ems;
  const home = profile.segment === "Home";
  const unit = (v: number) => `${num(v, v < 100 ? 1 : 0)} kWh`;
  const sorry = low.length > 0 || switched.length > 0;

  return (
    <div className="grid overview">
      <section className="card span-12 roi" aria-labelledby="roi">
        <h2 id="roi">{t("ov.paidSoFar")}</h2>
        <p className="figure">
          <Count value={back.share * 100} format={percent} />
          <small>%</small>
        </p>
        <Bar share={back.share} label={t("ov.paidSoFar")} />
        <dl>
          <div>
            <dt>{t("ov.toGo")}</dt>
            <dd>
              {left ? toGo : t("ov.done")}
              {left > 0 && <small>{t("ov.by", { date: day(paidBy, { month: "long", year: "numeric" }) })}</small>}
            </dd>
          </div>
          <div>
            <dt>{t("ov.savedSoFar")}</dt>
            <dd>
              {rm(back.saved)}
              <small>{t("ov.notBought", { kwh: num(rate ? back.saved / rate : 0) })}</small>
            </dd>
          </div>
          <div>
            <dt>{t("ov.lifetime")}</dt>
            <dd>
              {num((lifetime / profile.price) * 100)}%<small>{t("ov.ofCost", { rm: rm(profile.price) })}</small>
            </dd>
          </div>
        </dl>
        <details>
          <summary>{t("ov.how")}</summary>
          <p>{t("ov.howText")}</p>
        </details>
      </section>

      {sorry && (
        <div className="status span-12 warn">
          <AlertTriangle aria-hidden="true" />
          <p>
            <strong>{t("ov.check")}</strong>
            {switched.length > 0 && <span>{t("ov.offText", { site: switched.map(siteName).join(", ") })}</span>}
            {low.length > 0 && <span>{t("ov.checkText", { site: low.map(siteName).join(", ") })}</span>}
          </p>
          {ems && (
            <a className="button small" href="#/ems">
              {t("ems.open")}
            </a>
          )}
          {low.length > 0 && (
            <a className="button small" href="#/maintenance">
              {t("ov.book")}
            </a>
          )}
        </div>
      )}

      <Card className={`big-stat ${battery ? "span-4" : "span-6"}`}>
        <h2>{t(early ? "ov.yesterday" : "ov.today")}</h2>
        <p className="figure">
          <Count value={headline} format={kwh} /> <small>kWh</small>
        </p>
        <p className="under">{early ? t("ov.earlyNote") : t("ov.expected", { kwh: num(sum(made)) })}</p>
      </Card>
      <Card className={`big-stat ${battery ? "span-4" : "span-6"}`}>
        <h2>{t(early ? "ov.savedYesterday" : "ov.savedToday")}</h2>
        <p className="figure">
          <Count value={headline * rate} format={rm} />
        </p>
        <p className="under">{t("ov.estimate")}</p>
      </Card>
      {battery && (
        <Card className="big-stat span-4">
          <h2>{t("ov.battery")}</h2>
          <p className="figure">
            {num((battery.held / battery.size) * 100)}
            <small>%</small>
          </p>
          <Bar share={battery.held / battery.size} label={t("ov.battery")} />
          <p className="under">{t("ov.batterySize", { size: battery.size })}</p>
        </Card>
      )}

      <Card title={t("ov.month")} className={battery ? "span-7" : "span-12"}>
        <dl className="month-facts">
          <div>
            <dt>{t("ov.savings")}</dt>
            <dd>{rm(month.saved)}</dd>
          </div>
          <div>
            <dt>{t("ov.bought")}</dt>
            <dd>
              {num(bought)} kWh <small>{rm(after)}</small>
            </dd>
          </div>
        </dl>
        <ul className="billbars" aria-label={t("ov.bills")}>
          {(
            [
              ["ov.without", before, "before"],
              ["ov.with", after, "after"],
            ] as const
          ).map(([name, value, kind]) => (
            <li key={name}>
              <span>{t(name)}</span>
              <i className={kind} style={{ width: `${before ? Math.max(2, (value / before) * 100) : 2}%` }} />
              <b>{rm(value)}</b>
            </li>
          ))}
        </ul>
      </Card>
      {battery && (
        <Card title={t("ov.batteryToday")} className="span-5">
          <dl className="month-facts stack">
            <div>
              <dt>{t("ov.charged")}</dt>
              <dd>{unit(charged)}</dd>
            </div>
            <div>
              <dt>{t("ov.drawn")}</dt>
              <dd>{unit(used)}</dd>
            </div>
            <div>
              <dt>{t("ov.backup")}</dt>
              <dd>{backup < 1 ? t("ov.minutes", { n: num(backup * 60) }) : t("ov.hours", { n: num(backup, 1) })}</dd>
            </div>
          </dl>
        </Card>
      )}

      <Card title={t("ov.curve")} className="span-12">
        <Lines
          label={t("ov.curve")}
          x={today.map((_, h) => hourName(h))}
          series={[
            { name: t("ch.made"), colour: "gen", values: made },
            { name: t(home ? "ov.houseUse" : "ch.used"), colour: "use", values: today.map((h) => h.use) },
            ...(battery ? [{ name: t("ov.fromBattery"), colour: "bat" as const, values: battery.flows.map((f) => Math.max(0, -f)) }] : []),
          ]}
          unit={unit}
          expectedFrom={now}
          expectedName={t("ch.expected")}
        />
      </Card>

      <Card className="span-4 irec-small">
        <h2>
          <BadgeCheck size={18} aria-hidden="true" />
          {t("ov.irecs")}
        </h2>
        <p className="figure">{num(since / CERT_KWH, 1)}</p>
        <p className="under">{t("ov.irecPrice", { rm: sen(irec.perKwh, 3) })}</p>
        <a href="#/irec">{t("ir.open")}</a>
      </Card>
      <Angpau className="span-4" />
      <Card className="span-4 health">
        <h2>{t("ov.health")}</h2>
        <p className={sorry ? "bad" : "good"}>
          {sorry ? <AlertTriangle size={20} aria-hidden="true" /> : <Check size={20} aria-hidden="true" />}
          {t(sorry ? "ov.check" : "ov.normal")}
        </p>
        <p className="under">{sorry ? (low.length ? low : switched).map(siteName).join(", ") : t("ov.normalText")}</p>
      </Card>
    </div>
  );
}
