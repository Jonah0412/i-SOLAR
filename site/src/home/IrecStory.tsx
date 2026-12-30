// I-REC in plain words: where one comes from, who buys it, and the planned
// thank-you back to the person whose roof made the power.
import React from "react";
import { Building2, FileCheck2, House, Zap } from "lucide-react";
import { useSite, type Key } from "../i18n";
import { RedPacket } from "../RedPacket";
import { irec, sen } from "../irec";

export function Irec() {
  const { t, app } = useSite();
  const flow: [Key, React.ReactNode][] = [
    ["ir.f1", <House size={30} aria-hidden="true" />],
    ["ir.f2", <Zap size={30} aria-hidden="true" />],
    ["ir.f3", <FileCheck2 size={30} aria-hidden="true" />],
    ["ir.f4", <Building2 size={30} aria-hidden="true" />],
    ["ir.f5", <RedPacket size={24} />],
  ];
  return (
    <section className="irec-x wrap">
      <div className="irec-box">
        <div className="irec-words">
          <h2 key={t("h.irec.title")} data-reveal="lines">{t("h.irec.title")}</h2>
          <p data-reveal="rise">{t("h.irec.what")}</p>
          <p data-reveal="rise">{t("h.irec.buy")}</p>
          <p data-reveal="rise">{t("h.irec.yours")}</p>
          <a className="button" href={app}>
            {t("h.irec.open")}
          </a>
        </div>
        <div className="irec-figure">
          <p>
            <strong>{sen(irec.perKwh, 3)}</strong> {t("h.irec.unit")}
          </p>
          <small>{t("h.irec.source")}</small>
        </div>
        <ol className="irec-flow" data-reveal="rise">
          {flow.map(([label, icon]) => (
            <li key={label}>
              <i>{icon}</i>
              <span>{t(label)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="angpau-x" data-reveal="rise">
        <RedPacket size={46} />
        <div>
          <p>{t("h.angpau")}</p>
          <p className="small">
            <span className="chip">{t("h.angpau.planned")}</span> {t("h.angpau.confirm")}
          </p>
        </div>
      </div>
    </section>
  );
}
