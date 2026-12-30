// Energy Intelligence: I-REC, EMS 3D and reporting support, and the
// i-Solar Player page.
import React from "react";
import { useSite } from "../i18n";
import { End } from "../home/Sections";
import { Irec } from "../home/IrecStory";
import { Ems3d } from "../home/Ems3d";
import { Passport } from "./Passport";
import { PageHero } from "./parts";
import { Band, Points, Tag, useEnquiry, type Point } from "./blocks";

export function Energy() {
  const { t, href } = useSite();
  const enquiry = useEnquiry();
  return (
    <>
      <PageHero title={t("nav.energy")} lead={t("page.energy")}>
        <p className="actions">
          <a className="button primary" href={href("player")}>
            {t("v.pl.h")}
          </a>
          <a className="button" href={enquiry("demo")}>
            {t("cta.demoAsk")}
          </a>
        </p>
      </PageHero>
      <div id="irec">
        <Irec />
      </div>
      <Ems3d />
      <Band id="esg" title="v.esg.h">
        <Points
          fold
          items={[
            { head: "v.esg.us", text: "v.esg.usT", tag: "demo" },
            { head: "v.esg.pro", text: "v.esg.proT", tag: "partners" },
            { head: "v.esg.as", text: "v.esg.asT", tag: "partners" },
          ]}
        />
        <p className="quiet note">{t("v.esg.note")}</p>
      </Band>
      <End />
    </>
  );
}

const player: Point[] = [
  { head: "v.pf1", text: "v.pf1t", tag: "demo" },
  { head: "v.pf2", text: "v.pf2t", tag: "demo" },
  { head: "v.pf3", text: "v.pf3t", tag: "demo" },
  { head: "v.pf4", text: "v.pf4t", tag: "demo" },
  { head: "v.pf5", text: "v.pf5t", tag: "demo" },
  { head: "v.pf6", text: "v.pf6t", tag: "demo" },
];

export function Player() {
  const { t, app } = useSite();
  const enquiry = useEnquiry();
  return (
    <>
      <PageHero title={t("nav.player")} lead={t("page.player")} picture="staff">
        <p className="actions">
          <a className="button on-accent" href={app}>
            {t("cta.demoTry")}
          </a>
          <a className="button" href={enquiry("demo")}>
            {t("cta.demoAsk")}
          </a>
        </p>
      </PageHero>
      <Band title="v.pl.h" text="v.pl.text">
        <p>
          <Tag kind="demo" />
        </p>
        <Points items={player} fold />
        <p className="quiet note">{t("v.pl.demoNote")}</p>
      </Band>
      <Passport />
      <End />
    </>
  );
}
