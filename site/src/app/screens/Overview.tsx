import React, { useCallback } from "react";
import { AlertTriangle, BadgeCheck, Check } from "lucide-react";
import { useAccount, useApp, Count, type Key } from "../ctx";
import { months, payback, sum } from "../data";
import { Bar, Card } from "../ui";
import { Lines } from "../charts";
import { live, useEms } from "../ems/model";
import { siteStates } from "./Roofs";
import { irec, sen } from "../../irec";

export const hourName = (h: number) => `${String(h).padStart(2, "0")}:00`;
export const shifts: { name: Key; from: number; to: number }[] = [
  { name: "ov.shift.day", from: 7, to: 15 },
  { name: "ov.shift.evening", from: 15, to: 23 },
  { name: "ov.shift.night", from: 23, to: 7 },
];
export const inShift = (h: number, s: { from: number; to: number }) => (s.from < s.to ? h >= s.from && h < s.to : h >= s.from || h < s.to);

/** The first screen: is all well, what the solar is worth in I-REC, and today. */
export default function Overview() {
  const account = useAccount();
  const { t, num, rm, siteName } = useApp();
  const { profile, today, now } = account;
  const made = today.map((h) => sum(h.gen));
  const soFar = sum(made.slice(0, now));
  // Before the sun is properly up there is nothing to show for today yet.
  const early = now < 9;
  const headline = early ? sum(account.yesterday.map((h) => sum(h.gen))) : soFar;
  const all = months(account);
  const thisMonth = all[all.length - 1];
  const lastMonth = all[all.length - 2];
  const back = payback(account);
  const low = profile.sites.filter((s) => s.low);
  const kwh = useCallback((v: number) => num(v, v < 100 ? 1 : 0), [num]);
  const percent = useCallback((v: number) => num(v), [num]);
  // The same switches and settings as the EMS screen.
  const { settings } = useEms(profile);
  const power = live(account, settings).battery;
  const state = siteStates(profile, settings.off);
  const switched = profile.sites.filter((s) => state(s) === "off" || state(s) === "partOff");
  const ems = profile.segment !== "Home" && !!profile.ems;

  return (
    <div className="grid">
      <div className={`status span-12 ${low.length || switched.length ? "warn" : ""}`}>
        {low.length || switched.length ? <AlertTriangle aria-hidden="true" /> : <Check aria-hidden="true" />}
        <p>
          <strong>{t(low.length || switched.length ? "ov.check" : "ov.normal")}</strong>
          {switched.length > 0 && <span>{t("ov.offText", { site: switched.map(siteName).join(", ") })}</span>}
          {low.length > 0 ? <span>{t("ov.checkText", { site: low.map(siteName).join(", ") })}</span> : !switched.length && <span>{t("ov.normalText")}</span>}
        </p>
        {(low.length > 0 || switched.length > 0) && ems && (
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

      <section className="card span-12 irec-hero" aria-labelledby="irec-hero">
        <h2 id="irec-hero">
          <BadgeCheck size={20} aria-hidden="true" />
          {t("ir.price")}
        </h2>
        <p className="figure">
          {sen(irec.perKwh, 3)} <small>{t("ir.perKwh")}</small>
        </p>
        <p className="irec-worth">
          {t("ir.worth", { kwh: num(thisMonth.gen), rm: sen(thisMonth.gen * irec.perKwh) })}
        </p>
        <p className="under">{t("ir.short")}</p>
        <a className="button" href="#/irec">
          {t("ir.open")}
        </a>
      </section>

      <Card className="big-stat span-4">
        <h2>{t(early ? "ov.yesterday" : "ov.today")}</h2>
        <p className="figure">
          <Count value={headline} format={kwh} /> <small>kWh</small>
        </p>
        <p className="under">{early ? t("ov.earlyNote") : t("ov.expected", { kwh: num(sum(made)) })}</p>
      </Card>
      <Card className="big-stat span-4">
        <h2>{t("ov.savings")}</h2>
        <p className="figure">
          <Count value={thisMonth.saved} format={rm} />
        </p>
        <p className="under">{lastMonth && profile.segment === "Home" ? t("ov.lastMonth", { rm: rm(lastMonth.saved) }) : t("ov.estimate")}</p>
      </Card>
      {profile.battery && power ? (
        <Card className="big-stat span-4">
          <h2>{t("ov.battery")}</h2>
          <p className="figure">
            {num(power.level * 100)}<small>%</small>
          </p>
          <Bar share={power.level} label={t("ov.battery")} />
          <p className="under">{t("ov.batterySize", { size: profile.battery.kwh })}</p>
        </Card>
      ) : (
        <Card className="big-stat span-4">
          <h2>{t("ov.payback")}</h2>
          <p className="figure">
            <Count value={back.share * 100} format={percent} /><small>%</small>
          </p>
          <Bar share={back.share} label={t("ov.payback")} />
          <p className="under">{t("ov.yearsLeft", { years: num(back.yearsLeft, 1) })}</p>
        </Card>
      )}

      <Card title={t("ov.curve")} className="span-12">
        <Lines
          label={t("ov.curve")}
          x={today.map((_, h) => hourName(h))}
          series={[{ name: t("ch.made"), colour: "gen", values: made }]}
          unit={(v) => `${num(v, v < 100 ? 1 : 0)} kWh`}
          expectedFrom={now}
          expectedName={t("ch.expected")}
        />
      </Card>
    </div>
  );
}
