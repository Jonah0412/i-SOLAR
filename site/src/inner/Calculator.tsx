// The calculator on a page of its own.
import React from "react";
import { useSite } from "../i18n";
import Calc from "../home/Calc";
import { End } from "../home/Sections";
import { PageHero } from "./parts";

export default function Calculator() {
  const { t } = useSite();
  return (
    <>
      <PageHero title={t("nav.calculator")} lead={t("page.calculator")} />
      <Calc />
      <p className="wrap quiet note">{t("cx.engineer")}</p>
      <End />
    </>
  );
}
