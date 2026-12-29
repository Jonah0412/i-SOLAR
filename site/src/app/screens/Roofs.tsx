// A factory's roofs and shifts, with the system's main facts.
import React from "react";
import { useAccount, useApp } from "../ctx";
import { months, sum, type Profile, type Site } from "../data";
import { Card, Facts } from "../ui";
import { inverters, share, useEms } from "../ems/model";
import { hourName, inShift, shifts } from "./Overview";

/** Each roof's state, from the same switches as the EMS screen. */
export function siteStates(profile: Profile, off: string[]) {
  const units = inverters(profile);
  return (s: Site) => {
    const own = units.filter((i) => i.site === s.id);
    if (own.every((i) => !share(i, off))) return "off" as const;
    return own.some((i) => share(i, off) < 1) ? ("partOff" as const) : s.low ? ("check" as const) : ("ok" as const);
  };
}

export default function Roofs() {
  const account = useAccount();
  const { t, num, rm, day, siteName } = useApp();
  const { profile, today, now } = account;
  const early = now < 9;
  const all = months(account);
  const lastMonth = all[all.length - 2] ?? all[all.length - 1];
  const peak = Math.max(0, ...today.slice(0, Math.max(now, 1)).map((h) => sum(h.gen)));
  const { settings } = useEms(profile);
  const state = siteStates(profile, settings.off);

  return (
    <div className="grid">
      <Card className="span-12 strip">
        <Facts
          rows={[
            [t("ov.avoided"), rm(lastMonth.saved)],
            [t("ov.peak"), `${num(peak)} kW`],
            [t("ov.size"), `${num(sum(profile.sites.map((s) => s.kwp)))} kWp`],
            [t("ov.since"), day(profile.installed)],
          ]}
        />
      </Card>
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
    </div>
  );
}
