// Pricing: packages paid once, and the dashboard paid monthly.
import React from "react";
import { BellRing, CalendarCheck, FileCheck2, Gauge, PiggyBank } from "lucide-react";
import { useSite } from "../i18n";
import { money } from "../format";
import { End, Rebate } from "../home/Sections";
import { PageHero } from "./parts";
import Packages, { CustomQuote } from "./Packages";

const included = ["pr.i1", "pr.i2", "pr.i3", "pr.i4", "pr.i5", "pr.i6", "pr.i7", "pr.i8"] as const;
const features = [
  [Gauge, "pr.ems.f1"],
  [PiggyBank, "pr.ems.f2"],
  [FileCheck2, "pr.ems.f3"],
  [BellRing, "pr.ems.f4"],
  [CalendarCheck, "pr.ems.f5"],
] as const;

export default function Pricing() {
  const { t } = useSite();
  return (
    <>
      <PageHero title={t("nav.pricing")} lead={t("page.pricing")} />
      <Packages heading={t("nav.packages")} />
      <CustomQuote title={t("pk.custom")} text={t("sf.customText")} />
      <section className="incl wrap">
        <h2 data-reveal="lines">{t("pr.incl")}</h2>
        <ul data-reveal="rise">
          {included.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <p className="quiet">{t("pr.warranty")}</p>
      </section>
      <section className="ems" id="ems">
        <div className="wrap">
          <div>
            <h2 data-reveal="lines">{t("pr.ems.h")}</h2>
            <p data-reveal="rise">{t("pr.ems.lead")}</p>
            <p className="fee">
              <strong>{t("pr.ems.price")}</strong> {t("pr.ems.per")}
              <small>{t("pr.ems.tbc")}</small>
            </p>
            <ul data-reveal="rise">
              {features.map(([Icon, key]) => (
                <li key={key}>
                  <Icon size={22} aria-hidden="true" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>
          {/* A drawing of the phone screen. The figures are made up. */}
          <figure className="phone" data-reveal="rise">
            <div className="screen" aria-hidden="true">
              <p className="status">{t("pr.mock.ok")}</p>
              <p>{t("pr.mock.today")}</p>
              <p className="big">
                18.4 <small>kWh</small>
              </p>
              <div className="day">
                {[4, 12, 28, 52, 74, 90, 100, 92, 78, 55, 30, 10].map((h, i) => (
                  <i key={i} style={{ height: `${h}%`, transitionDelay: `${i * 40}ms` }} />
                ))}
              </div>
              <p>{t("pr.mock.month")}</p>
              <p className="mid">{money(214, 0)}</p>
              <p>{t("pr.mock.next")}</p>
              <p className="mid">{t("pr.mock.date")}</p>
            </div>
            <figcaption>{t("pr.mock.sample")}</figcaption>
          </figure>
        </div>
      </section>
      <Rebate />
      <End />
    </>
  );
}
