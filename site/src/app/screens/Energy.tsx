import React, { useState } from "react";
import { Car } from "lucide-react";
import { useAccount, useApp, type Key } from "../ctx";
import { months, sum, type Account } from "../data";
import { Card, Facts, Pills } from "../ui";
import { Columns, Lines } from "../charts";
import { Weather } from "../weather";
import { hourName } from "./Overview";

export type Span = "day" | "week" | "month" | "year";
export const spans: Span[] = ["day", "week", "month", "year"];

/** What was made and used: the hours of yesterday, the last whole days, or
    twelve months; for one roof or all of them. */
export function useSeries(account: Account, span: Span, site: string) {
  const { day, monthName } = useApp();
  const sites = account.profile.sites;
  const gen = (values: number[]) => (site === "all" ? sum(values) : values[sites.findIndex((s) => s.id === site)]);

  // The last whole days, or twelve months.
  let x: string[], full: string[], made: number[], used: number[];
  if (span === "day") {
    x = account.yesterday.map((_, h) => hourName(h));
    full = x;
    made = account.yesterday.map((h) => gen(h.gen));
    used = account.yesterday.map((h) => h.use);
  } else if (span === "year") {
    const list = months(account).slice(-12);
    x = list.map((m) => monthName(m.month));
    full = list.map((m) => monthName(m.month, true));
    // Month totals by roof come from the days themselves.
    const soFar = account.today.slice(0, account.now).map((h) => gen(h.gen));
    made = list.map((m) =>
      site === "all" ? m.gen : sum(account.days.filter((d) => d.date.startsWith(m.month)).map((d) => gen(d.gen))) + (account.date.startsWith(m.month) ? sum(soFar) : 0),
    );
    used = list.map((m) => m.use);
  } else {
    const list = account.days.slice(span === "week" ? -7 : -30);
    x = list.map((d) => day(d.date, span === "week" ? { weekday: "short" } : { day: "numeric" }));
    full = list.map((d) => day(d.date, { weekday: "short", day: "numeric", month: "short" }));
    made = list.map((d) => gen(d.gen));
    used = list.map((d) => d.use);
  }
  return { x, full, made, used };
}

export default function Energy() {
  const account = useAccount();
  const { t, num, rm, day, monthName, siteName } = useApp();
  const [span, setSpan] = useState<Span>("week");
  const [site, setSite] = useState("all");
  const sites = account.profile.sites;
  const { x, full, made, used } = useSeries(account, span, site);
  // Use is measured for the whole building, so it only shows against all roofs.
  const whole = site === "all";
  const series = [
    { name: t("ch.made"), colour: "gen" as const, values: made },
    ...(whole ? [{ name: t("ch.used"), colour: "use" as const, values: used }] : []),
  ];
  const unit = (v: number) => `${num(v, v < 100 ? 1 : 0)} kWh`;
  const last = months(account).slice(-2)[0];
  const before = account.profile.bill;
  const after = Math.max(0, before - last.saved);

  return (
    <div className="grid">
      <div className="span-12 filters">
        <Pills label={t("en.span")} value={span} onChange={setSpan} options={spans.map((id) => ({ id, name: t(`en.${id}` as Key) }))} />
        {sites.length > 1 && <Pills label={t("ov.roof")} value={site} onChange={setSite} options={[{ id: "all", name: t("en.all") }, ...sites.map((s) => ({ id: s.id, name: siteName(s) }))]} />}
      </div>
      <Card title={t(`en.title.${span}` as Key)} className="span-12 strip">
        <Facts
          rows={[
            [t("ch.made"), unit(sum(made))],
            ...(whole
              ? ([
                  [t("ch.used"), unit(sum(used))],
                  [t("en.share"), `${num((sum(made) / Math.max(1, sum(used))) * 100)}%`],
                ] as [string, string][])
              : []),
          ]}
        />
        {span === "day" ? (
          <Lines key={span + site} label={t(`en.title.${span}` as Key)} x={x} full={full} series={series} unit={unit} height={260} />
        ) : (
          <Columns key={span + site} label={t(`en.title.${span}` as Key)} x={x} full={full} series={series} unit={unit} height={260} />
        )}
      </Card>
      <Card title={t("en.bill")} className="span-12">
        <ul className="compare">
          <li>
            <span>{t("en.before")}</span>
            <i className="before" style={{ width: "100%" }} />
            <strong>{rm(before)}</strong>
          </li>
          <li>
            <span>{t("en.after")}</span>
            <i className="after" style={{ width: `${Math.max(2, (after / before) * 100)}%` }} />
            <strong>{rm(after)}</strong>
          </li>
        </ul>
        <p className="hint">{t("en.billNote", { month: monthName(last.month, true) })}</p>
      </Card>
      {account.profile.segment === "Business" && (
        <Card className="span-12 strip">
          <Facts
            rows={[
              [t("ov.avoided"), rm(last.saved)],
              [t("ov.size"), `${num(sum(sites.map((s) => s.kwp)))} kWp`],
              [t("ov.since"), day(account.profile.installed)],
            ]}
          />
        </Card>
      )}
      <Weather className={account.profile.ev ? "span-6" : "span-12"} />
      {account.profile.ev && (
        <Card title={t("ov.ev")} className="span-6">
          <p className="mid">
            <Car aria-hidden="true" />
            {num(14.2, 1)} kWh
          </p>
          <p className="hint">{t("ov.evNote", { date: day(account.days[account.days.length - 2].date, { day: "numeric", month: "short" }) })}</p>
        </Card>
      )}
    </div>
  );
}
