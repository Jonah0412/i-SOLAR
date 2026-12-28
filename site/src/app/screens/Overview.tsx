import React, { useCallback } from "react";
import { AlertTriangle, BatteryCharging, Car, Check, Cloud, CloudRain, FileText, Leaf, Smartphone, Sun, TreePine } from "lucide-react";
import { useAccount, useApp, Count, type Key } from "../ctx";
import { CO2, TREE_KG, months, payback, sum } from "../data";
import { Bar, Card, Facts } from "../ui";
import { Lines } from "../charts";
import { inverters, live, share, useEms } from "../ems/model";

export const hourName = (h: number) => `${String(h).padStart(2, "0")}:00`;
const skies = { sun: Sun, cloud: Cloud, rain: CloudRain };
export const shifts: { name: Key; from: number; to: number }[] = [
  { name: "ov.shift.day", from: 7, to: 15 },
  { name: "ov.shift.evening", from: 15, to: 23 },
  { name: "ov.shift.night", from: 23, to: 7 },
];
export const inShift = (h: number, s: { from: number; to: number }) => (s.from < s.to ? h >= s.from && h < s.to : h >= s.from || h < s.to);

export default function Overview() {
  const account = useAccount();
  const { t, num, rm, day, siteName } = useApp();
  const { profile, today, now } = account;
  const factory = profile.segment === "Factory";
  const made = today.map((h) => sum(h.gen));
  const soFar = sum(made.slice(0, now));
  // Before the sun is properly up there is nothing to show for today yet.
  const early = now < 9;
  const headline = early ? sum(account.yesterday.map((h) => sum(h.gen))) : soFar;
  const all = months(account);
  const thisMonth = all[all.length - 1];
  const lastMonth = all[all.length - 2];
  const back = payback(account);
  const lifetime = sum(all.map((m) => m.gen));
  const low = profile.sites.filter((s) => s.low);
  const peak = Math.max(0, ...made.slice(0, Math.max(now, 1)));
  const kwh = useCallback((v: number) => num(v, v < 100 ? 1 : 0), [num]);
  const percent = useCallback((v: number) => num(v), [num]);
  // The same switches and settings as the EMS screen.
  const { settings } = useEms(profile);
  const power = live(account, settings).battery;
  const units = inverters(profile);
  const state = (s: (typeof profile.sites)[number]) => {
    const own = units.filter((i) => i.site === s.id);
    if (own.every((i) => !share(i, settings.off))) return "off" as const;
    return own.some((i) => share(i, settings.off) < 1) ? ("partOff" as const) : s.low ? ("check" as const) : ("ok" as const);
  };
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

      <Card className="big-stat span-4 sky">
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
      <Card className="big-stat span-4">
        <h2>{t("ov.payback")}</h2>
        <p className="figure">
          <Count value={back.share * 100} format={percent} /> <small>%</small>
        </p>
        <Bar share={back.share} label={t("ov.payback")} />
        <p className="under">{t("ov.yearsLeft", { years: num(back.yearsLeft, 1) })}</p>
      </Card>

      {profile.segment !== "Home" && (
        <Card className="span-12 strip">
          <Facts
            rows={[
              [t("ov.avoided"), rm(lastMonth?.saved ?? thisMonth.saved)],
              ...(factory
                ? ([
                    [t("ov.peak"), `${num(peak)} kW`],
                    [t("ov.size"), `${num(sum(profile.sites.map((s) => s.kwp)))} kWp`],
                  ] as [string, string][])
                : ([[t("ov.size"), `${num(sum(profile.sites.map((s) => s.kwp)))} kWp`]] as [string, string][])),
              [t("ov.since"), day(profile.installed)],
            ]}
          />
        </Card>
      )}

      <Card title={t("ov.curve")} className="span-8">
        <Lines
          label={t("ov.curve")}
          x={today.map((_, h) => hourName(h))}
          series={[{ name: t("ch.made"), colour: "gen", values: made }]}
          unit={(v) => `${num(v, v < 100 ? 1 : 0)} kWh`}
          expectedFrom={now}
          expectedName={t("ch.expected")}
        />
      </Card>
      <Card title={t("ov.weather")} className="span-4" extra={<span className="chip">{t("x.sample")}</span>}>
        <ul className="weather">
          {account.forecast.map((f) => {
            const Icon = skies[f.sky];
            return (
              <li key={f.date}>
                <span>{day(f.date, { weekday: "short", day: "numeric" })}</span>
                <Icon size={22} aria-hidden="true" />
                <span className="sky-name">{t(`ov.sky.${f.sky}` as Key)}</span>
                <strong>{num(f.kwh)} kWh</strong>
              </li>
            );
          })}
        </ul>
      </Card>

      {factory && (
        <>
          <Card title={t("ov.roofs")} className="span-6">
            <table className="rows">
              <thead>
                <tr>
                  <th scope="col">{t("ov.roof")}</th>
                  <th scope="col">kWp</th>
                  <th scope="col">{t(early ? "ov.yesterday" : "ov.today")}</th>
                  <th scope="col">{t("ov.state")}</th>
                </tr>
              </thead>
              <tbody>
                {profile.sites.map((s, i) => (
                  <tr key={s.id}>
                    <th scope="row">{siteName(s)}</th>
                    <td>{num(s.kwp)}</td>
                    <td>{num(sum((early ? account.yesterday : today.slice(0, now)).map((h) => h.gen[i])))} kWh</td>
                    <td>
                      <span className={`dot ${state(s) === "ok" ? "" : "warn"}`}>{t(state(s) === "off" ? "ems.isOff" : state(s) === "partOff" ? "ov.partOff" : state(s) === "check" ? "ov.check" : "ov.ok")}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title={t("ov.shifts")} className="span-6">
            <table className="rows">
              <thead>
                <tr>
                  <th scope="col">{t("ov.shift")}</th>
                  <th scope="col">{t("ch.made")}</th>
                  <th scope="col">{t("ch.used")}</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((s) => {
                  const hours = account.yesterday.filter((_, h) => inShift(h, s));
                  return (
                    <tr key={s.name}>
                      <th scope="row">
                        {t(s.name)}
                        <small>
                          {hourName(s.from)}–{hourName(s.to)}
                        </small>
                      </th>
                      <td>{num(sum(hours.map((h) => sum(h.gen))))} kWh</td>
                      <td>{num(sum(hours.map((h) => h.use)))} kWh</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="hint">{t("ov.shiftNote")}</p>
          </Card>
        </>
      )}

      <Card title={t("ov.env")} className="span-6 env">
        <div className="pair">
          <p>
            <Leaf aria-hidden="true" />
            <strong>{num(lifetime * CO2, 1)} t</strong>
            <span>{t("ov.co2")}</span>
          </p>
          <p>
            <TreePine aria-hidden="true" />
            <strong>{num((lifetime * CO2 * 1000) / TREE_KG)}</strong>
            <span>{t("ov.trees")}</span>
          </p>
        </div>
        <p className="hint">{t("ov.envNote", { kg: TREE_KG })}</p>
      </Card>

      {profile.battery && power && (
        <Card title={t("ov.battery")} className="span-3">
          <p className="mid">
            <BatteryCharging aria-hidden="true" />
            {num(power.level * 100)}%
          </p>
          <Bar share={power.level} label={t("ov.battery")} />
          <p className="hint">{t("ov.batterySize", { size: profile.battery.kwh })}</p>
        </Card>
      )}
      {profile.ev && (
        <Card title={t("ov.ev")} className="span-3">
          <p className="mid">
            <Car aria-hidden="true" />
            {num(14.2, 1)} kWh
          </p>
          <p className="hint">{t("ov.evNote", { date: day(account.days[account.days.length - 2].date, { day: "numeric", month: "short" }) })}</p>
        </Card>
      )}
      {profile.segment !== "Home" && (
        <Card title={t("ov.reports")} className="span-6">
          <ul className="links">
            <li>
              <a href="#/report/monthly">
                <FileText aria-hidden="true" />
                {t("rp.monthly")}
              </a>
            </li>
            <li>
              <a href="#/report/carbon">
                <Leaf aria-hidden="true" />
                {t("rp.carbon")}
              </a>
            </li>
            {factory && (
              <li>
                <a href="#/settings/install">
                  <Smartphone aria-hidden="true" />
                  {t("ov.staff")}
                </a>
              </li>
            )}
          </ul>
        </Card>
      )}
    </div>
  );
}
