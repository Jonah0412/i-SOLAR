// The planned thank-you for clean energy. Nothing about it is promised yet.
import React from "react";
import { useApp } from "./ctx";
import { RedPacket } from "../RedPacket";

export function Angpau({ className = "" }: { className?: string }) {
  const { t } = useApp();
  return (
    <section className={`card angpau ${className}`} aria-labelledby="angpau">
      <RedPacket />
      <div>
        <h2 id="angpau">{t("ag.title")}</h2>
        <p>{t("ag.text")}</p>
        <p className="hint">
          <span className="chip">{t("ag.planned")}</span> {t("ag.confirm")}
        </p>
      </div>
    </section>
  );
}
