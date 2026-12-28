// The 3D factory: the earlier dashboard's plant view, shown inside the app.
// Sample readings only; it is a separate page, loaded when this screen opens.
import React from "react";
import { Maximize2 } from "lucide-react";
import { useApp } from "../ctx";

export default function Factory() {
  const { t, dark } = useApp();
  return (
    <div className="plant">
      <p className="hint">{t("fx.note")}</p>
      {/* The part after # tells the page how to draw itself; a new one needs a new frame. */}
      <iframe key={String(dark)} title={t("nav.factory")} src={`../factory/index.html#embed-${dark ? "dark" : "light"}`} />
      <a className="button small" href="../factory/index.html">
        <Maximize2 size={16} aria-hidden="true" />
        {t("fx.full")}
      </a>
    </div>
  );
}
