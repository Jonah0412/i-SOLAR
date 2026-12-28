// Pricing: packages paid once, and EMS as an optional add-on with no price shown.
import React from "react";
import { BellRing, CalendarCheck, FileCheck2, Gauge, PiggyBank } from "lucide-react";
import settings from "../../content/site.json";
import ems from "../../content/ems.json";
import { useSite } from "../i18n";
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
  const { t, href } = useSite();
  return (
    <>
      <PageHero title={t("nav.pricing")} lead={t("page.pricing")} />
      <Packages heading={t("nav.packages")} />
      <CustomQuote title={t("pk.custom")} text={t("sf.customText")} />
      <section className="incl wrap">
        <h2 key={t("pr.incl")} data-reveal="lines">{t("pr.incl")}</h2>
        <ul data-reveal="rise">
          {included.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <p className="quiet">{t("pr.warranty")}</p>
        {/* Empty until there is a policy to describe (site.json). */}
        {settings.insurance && <p className="quiet">{settings.insurance}</p>}
      </section>
      <section className="ems" id="ems">
        <div className="wrap">
          <div>
            <h2 key={t("pr.ems.h")} data-reveal="lines">{t("pr.ems.h")}</h2>
            <p data-reveal="rise">{t("pr.ems.lead")}</p>
            {ems.free_months > 0 && <p className="free">{t("pr.ems.free")}</p>}
            <ul data-reveal="rise">
              {features.map(([Icon, key]) => (
                <li key={key}>
                  <Icon size={22} aria-hidden="true" />
                  {t(key)}
                </li>
              ))}
            </ul>
            <a className="button on-accent" href={`${href("quote")}?type=company&ems=1`}>
              {t("pr.ems.quote")}
            </a>
          </div>
          {/* A drawing of the phone screen. The figures are made up. */}
          <figure className="phone" data-reveal="rise">
            <div className="screen" aria-hidden="true">
              <p className="status">{t("pr.mock.ok")}</p>
              <p>{t("pr.mock.today")}</p>
              <p className="big">
                690 <small>kWh</small>
              </p>
              <div className="day">
                {[4, 12, 28, 52, 74, 90, 100, 92, 78, 55, 30, 10].map((h, i) => (
                  <i key={i} style={{ height: `${h}%`, transitionDelay: `${i * 40}ms` }} />
                ))}
              </div>
              {[1, 2, 3].map((n) => (
                <p className="sw" key={n}>
                  {t("pr.mock.inv", { n })}
                  <b />
                </p>
              ))}
            </div>
            <figcaption>{t("pr.mock.sample")}</figcaption>
          </figure>
        </div>
      </section>
      <section className="refer wrap" data-reveal="rise">
        <h2>{t("rf.title")}</h2>
        <p>{t("rf.text")}</p>
        <p className="quiet">{t("rf.terms")}</p>
      </section>
      <Rebate />
      <End />
    </>
  );
}
