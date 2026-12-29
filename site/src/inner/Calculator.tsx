// The calculator on a page of its own, with the three ways of sizing explained.
import React from "react";
import { useSite } from "../i18n";
import Calc from "../home/Calc";
import { End } from "../home/Sections";
import { PageHero } from "./parts";
import { Band, Points } from "./blocks";

export default function Calculator() {
  const { t } = useSite();
  return (
    <>
      <PageHero title={t("nav.calculator")} lead={t("page.calculator")} />
      <Calc />
      <Band title="cx.q0">
        <Points
          items={[
            { head: "cx.roi", text: "cx.roiNote" },
            { head: "cx.lite", text: "cx.liteNote" },
            { head: "cx.ind", text: "cx.indNote" },
          ]}
        />
        <p className="quiet note">{t("cx.engineer")}</p>
      </Band>
      <End />
    </>
  );
}
