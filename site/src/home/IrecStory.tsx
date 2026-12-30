// I-REC in plain words: where one comes from, who buys it, and the planned
// thank-you back to the person whose roof made the power.
import React, { useState } from "react";
import { Building2, FileCheck2, House, Zap } from "lucide-react";
import { useSite, type Key } from "../i18n";
import { RedPacket } from "../RedPacket";
import { CERT_KWH, irec, sen } from "../irec";
import { number } from "../format";
import { settings } from "../quick";

// A typical home system, and the planned reward for one that size. The reward
// is a sample to be confirmed by i-Solar, and it moves in step with the size.
const TYPICAL = 5.5;
const REWARD = [100, 200];
const round10 = (v: number) => Math.round(v / 10) * 10;

/** A year worked through for an average home, with the size open to change. */
function Angpau() {
  const { t, lang } = useSite();
  const [kwp, setKwp] = useState(TYPICAL);
  const made = kwp * settings.yield;
  const [low, high] = REWARD.map((v) => round10((v * kwp) / TYPICAL));
  const sums: [string, Key][] = [
    [`${number(kwp, lang, 1)} kWp`, "h.angpau.size"],
    [`${number(made, lang)} kWh`, "h.angpau.made"],
    [`${number(Math.floor(made / CERT_KWH), lang)} I-RECs`, "qc.irecRule"],
  ];
  return (
    <div className="angpau-x" data-reveal="rise">
      <div className="angpau-work">
        <h3>{t("h.angpau.example")}</h3>
        <ol>
          {sums.map(([value, label]) => (
            <li key={label}>
              <b>{value}</b>
              <span>{t(label)}</span>
            </li>
          ))}
        </ol>
        <label>
          <span>{t("h.angpau.try")}</span>
          <input type="range" min={3} max={12} step={0.5} value={kwp} aria-valuetext={`${number(kwp, lang, 1)} kWp`} onChange={(e) => setKwp(Number(e.target.value))} />
        </label>
      </div>
      <div className="angpau-gift">
        <RedPacket size={56} />
        <p>{t("h.angpau.your")}</p>
        <p className="big" role="status">
          {t("h.angpau.range", { a: number(low, lang), b: number(high, lang) })}
        </p>
        <p>{t("h.angpau.come")}</p>
        <p className="small">
          <span className="chip">{t("h.angpau.planned")}</span> {t("h.angpau.note")}
        </p>
      </div>
    </div>
  );
}

/** `short` is the front page: the drawing below already says who buys one. */
export function Irec({ short }: { short?: boolean }) {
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
          {!short && (
            <>
              <p data-reveal="rise">{t("h.irec.buy")}</p>
              <p data-reveal="rise">{t("h.irec.yours")}</p>
            </>
          )}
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
      <Angpau />
    </section>
  );
}
