// Green Building: the categories, how partners deliver them, and samples.
import React from "react";
import { useSite } from "../i18n";
import { products } from "../catalogue";
import { End } from "../home/Sections";
import { PageHero } from "./parts";
import { Band, Points, useEnquiry, WhatsApp, type Point } from "./blocks";
import { Cards } from "./Products";

export const greenCategories = ["bipv", "lighting", "roofing", "glazing", "insulation"];

export default function Green() {
  const { t } = useSite();
  const enquiry = useEnquiry();
  const ask = (about: "green" | "lighting") => (
    <a className="button" href={enquiry(about)}>
      {t("cta.enquire")}
    </a>
  );
  const categories: Point[] = [
    { head: "v.gr.c1", text: "v.gr.c1t", tag: "partners", more: ask("green") },
    { head: "v.gr.c2", text: "v.gr.c2t", tag: "partners", more: ask("lighting") },
    { head: "v.gr.c3", text: "v.gr.c3t", tag: "partners", more: ask("lighting") },
    { head: "v.gr.c4", text: "v.gr.c4t", tag: "partners", more: ask("green") },
    { head: "v.gr.c5", text: "v.gr.c5t", tag: "partners", more: ask("green") },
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
        <Points items={categories} />
      </Band>
      <Band title="v.gr.model" dark>
        <Points
          numbered
          items={[
            { head: "v.gr.m1", text: "v.gr.m1t" },
            { head: "v.gr.m2", text: "v.gr.m2t" },
            { head: "v.gr.m3", text: "v.gr.m3t" },
            { head: "v.gr.m4", text: "v.gr.m4t" },
          ]}
        />
      </Band>
      <Band title="v.gr.samples" text="page.products">
        <Cards list={products.filter((p) => greenCategories.includes(p.category))} />
      </Band>
      <End />
    </>
  );
}
