// Green Building: the categories, and how partners deliver them.
import React from "react";
import { useSite } from "../i18n";
import { End } from "../home/Sections";
import { PageHero } from "./parts";
import { Downloads, ProductList } from "./Products";
import { Band, Points, useEnquiry, WhatsApp, type Point } from "./blocks";

export default function Green() {
  const { t, href } = useSite();
  const enquiry = useEnquiry();
  const categories: Point[] = [
    { head: "v.gr.c1", text: "v.gr.c1t", tag: "partners" },
    { head: "v.gr.c2", text: "v.gr.c2t", tag: "partners" },
    { head: "v.gr.c3", text: "v.gr.c3t", tag: "partners" },
    { head: "v.gr.c4", text: "v.gr.c4t", tag: "partners" },
    { head: "v.gr.c5", text: "v.gr.c5t", tag: "partners" },
  ];
  return (
    <>
      <PageHero title={t("nav.green")} lead={t("page.green")} picture="sol-company">
        <p className="actions">
          <a className="button on-accent" href={enquiry("green")}>
            {t("cta.enquire")}
          </a>
          <WhatsApp about="green" />
        </p>
      </PageHero>
      <Band title="v.green.h" text="v.green.text">
        <Points items={categories} fold />
        <p className="actions">
          <a className="button primary" href={enquiry("green")}>
            {t("cta.enquire")}
          </a>
          <a className="button" href="#products">
            {t("v.feat.more")}
          </a>
        </p>
      </Band>
      <ProductList />
      <Downloads />
      <Band title="v.gr.model" dark>
        <Points
          numbered
          fold
          items={[
            { head: "v.gr.m1", text: "v.gr.m1t" },
            { head: "v.gr.m2", text: "v.gr.m2t" },
            { head: "v.gr.m3", text: "v.gr.m3t" },
            { head: "v.gr.m4", text: "v.gr.m4t" },
          ]}
        />
      </Band>
      <End />
    </>
  );
}
