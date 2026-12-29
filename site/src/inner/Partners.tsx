// Partnerships: kept apart from the pages for customers.
import React from "react";
import { useSite } from "../i18n";
import { PageHero } from "./parts";
import { Band, Points } from "./blocks";
import Enquiry from "./Enquiry";

export default function Partners() {
  const { t, href } = useSite();
  return (
    <>
      <PageHero title={t("nav.partners")} lead={t("page.partners")}>
        <p className="actions">
          <a className="button primary" href="#enquiry">
            {t("v.pa.form")}
          </a>
        </p>
      </PageHero>
      <Band title="v.pa.h">
        <Points
          items={[
            { head: "v.pa.1", text: "v.pa.1t" },
            { head: "v.pa.2", text: "v.pa.2t" },
            { head: "v.pa.3", text: "v.pa.3t" },
            { head: "v.pa.4", text: "v.pa.4t" },
          ]}
        />
      </Band>
      <Band id="enquiry" title="v.pa.form">
        <p>
          <a href={href("contact")}>{t("v.pa.customer")}</a>
        </p>
        <Enquiry partner />
      </Band>
    </>
  );
}
