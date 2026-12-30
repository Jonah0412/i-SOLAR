// The Solar Passport and the monthly and carbon reports. All are ordinary
// pages with a print style, so "Save as PDF" works on every phone and computer
// and Chinese needs no extra font.
import React, { useState } from "react";
import { Printer } from "lucide-react";
import { useAccount, useApp, type Key } from "../ctx";
import { CO2, months, sum, YIELD } from "../data";
import { Facts, Pills } from "../ui";
import { Logo } from "../../Logo";
import { settings } from "../../quick";
import { inverters as unitsOf } from "../ems/model";

function Paper({ title, children }: { title: string; children: React.ReactNode }) {
  const { t, day } = useApp();
  const account = useAccount();
  return (
    <>
      <div className="print-bar">
        <p>{t("pp.hint")}</p>
        <button type="button" className="button primary" onClick={() => window.print()}>
          <Printer size={18} aria-hidden="true" />
          {t("pp.print")}
        </button>
      </div>
      <article className="paper">
        <header>
          <span className="paper-logo">
            <Logo />
          </span>
          <p className="chip">{t("pp.sample")}</p>
        </header>
        <h2>{title}</h2>
        <p className="paper-for">
          {account.profile.name} · {account.profile.address}
        </p>
        {children}
        <footer>
          <p>{t("pp.foot", { date: day(account.date) })}</p>
        </footer>
      </article>
    </>
  );
}

export function Passport() {
  const account = useAccount();
  const { t, num, day } = useApp();
  const { profile } = account;
  const size = sum(profile.sites.map((s) => s.kwp));
  const panels = Math.ceil((size * 1000) / settings.panelWatts);
  const serial = (kind: string, n: number) => `SAMPLE-${kind}-${String(n).padStart(4, "0")}`;
  // The same inverters the EMS screen lists.
  const inverters = unitsOf(profile).length;
  const tbc = t("pp.tbc");
  return (
    <>
    <details className="card about-passport no-print">
      <summary>{t("pp.about")}</summary>
      <p>{t("pp.aboutText")}</p>
      <p>{t("pp.aboutEms")}</p>
    </details>
    <Paper title={t("nav.passport")}>
      <h3>{t("pp.system")}</h3>
      <Facts
        rows={[
          // A made-up ID: real ones are issued when a site is registered.
          [t("pp.id"), `SAMPLE-ISOLAR-${profile.id.toUpperCase()}`],
          [t("pp.installed"), day(profile.installed)],
          [t("pp.size"), `${num(size, size % 1 ? 1 : 0)} kWp`],
          [t("pp.panels"), t("pp.panelsValue", { n: num(panels), watts: settings.panelWatts })],
          [t("pp.panelBrand"), tbc],
          [t("pp.inverter"), t("pp.inverterValue", { n: inverters })],
          ...(profile.battery ? ([[t("ov.battery"), `${profile.battery.kwh} kWh · ${tbc}`]] as [string, string][]) : []),
          ...(profile.ev ? ([[t("pp.charger"), `${profile.ev.kw} kW · ${tbc}`]] as [string, string][]) : []),
        ]}
      />
      <h3>{t("pp.serials")}</h3>
      <Facts
        rows={[
          [t("pp.panels"), `${serial("PV", 1)} – ${serial("PV", panels)}`],
          [t("pp.inverter"), Array.from({ length: inverters }, (_, i) => serial("INV", i + 1)).join(", ")],
          ...(profile.battery ? ([[t("ov.battery"), serial("BAT", 1)]] as [string, string][]) : []),
          ...(profile.ev ? ([[t("pp.charger"), serial("EV", 1)]] as [string, string][]) : []),
        ]}
      />
      <h3>{t("pp.warranties")}</h3>
      <Facts rows={[[t("pp.w.panel"), tbc], [t("pp.w.inverter"), tbc], [t("pp.w.work"), tbc]]} />
      <h3>{t("pp.inspections")}</h3>
      <Facts rows={account.visits.map((v) => [day(v.date), t(`mt.type.${v.type}` as Key)])} />
      <h3>{t("pp.documents")}</h3>
      <ul className="documents">
        {(["pp.d.test", "pp.d.atap", "pp.d.layout"] as Key[]).map((k) => (
          <li key={k}>
            {t(k)} <span>{t("pp.d.none")}</span>
          </li>
        ))}
      </ul>
    </Paper>
    </>
  );
}

export function Report({ kind }: { kind: "monthly" | "carbon" }) {
  const account = useAccount();
  const { t, num, rm, monthName } = useApp();
  const all = months(account);
  const size = sum(account.profile.sites.map((s) => s.kwp));
  const years = [...new Set(all.map((m) => m.month.slice(0, 4)))];
  // In early January the new year has next to nothing in it yet.
  const [year, setYear] = useState((all[all.length - 2] ?? all[0]).month.slice(0, 4));
  if (kind === "monthly") {
    const m = all[all.length - 2] ?? all[0];
    return (
      <Paper title={t("rp.monthlyTitle", { month: monthName(m.month, true) })}>
        <Facts
          rows={[
            [t("ch.made"), `${num(m.gen)} kWh`],
            [t("ch.used"), `${num(m.use)} kWh`],
            [t("rp.avoided"), rm(m.saved)],
            [t("rp.co2"), `${num(m.gen * CO2, 2)} t`],
            [t("rp.perKwp"), `${num(m.gen / size)} kWh`],
            [t("rp.expected"), `${num((size * YIELD) / 12)} kWh`],
          ]}
        />
        <p>{t("rp.monthlyNote")}</p>
      </Paper>
    );
  }
  const list = all.filter((m) => m.month.startsWith(year));
  return (
    <Paper title={t("rp.carbonTitle", { year })}>
      {years.length > 1 && (
        <div className="no-print">
          <Pills label={t("en.year")} value={year} onChange={setYear} options={years.map((id) => ({ id, name: id }))} />
        </div>
      )}
      <table className="rows">
        <thead>
          <tr>
            <th scope="col">{t("rp.month")}</th>
            <th scope="col">{t("ch.made")}</th>
            <th scope="col">{t("rp.co2")}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((m) => (
            <tr key={m.month}>
              <th scope="row">{monthName(m.month, true)}</th>
              <td>{num(m.gen)} kWh</td>
              <td>{num(m.gen * CO2, 2)} t</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t("rp.total")}</th>
            <td>{num(sum(list.map((m) => m.gen)))} kWh</td>
            <td>{num(sum(list.map((m) => Math.round(m.gen * CO2 * 100) / 100)), 2)} t</td>
          </tr>
        </tfoot>
      </table>
      <p>{t("rp.carbonNote")}</p>
    </Paper>
  );
}
