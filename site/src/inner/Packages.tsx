// The sample solar packages, on Pricing and the Solutions pages.
import React from "react";
import data from "../../content/packages.json";
import { estimate, payback, type Segment } from "../../../src/savings";
import { useSite, type Key } from "../i18n";
import { money, number } from "../format";

export type Package = (typeof data.packages)[number];

const inside = ["pr.i1", "pr.i2", "pr.i3", "pr.i4", "pr.i5", "pr.i6", "pr.i7", "pr.i8"] as const;

export function workOut(p: Package) {
  const segment: Segment = p.type === "home" ? "Home" : "Business";
  const result = estimate({ segment, bill: p.bill, kwp: p.kwp });
  // Counted as the calculator counts it, upkeep included, at the starting price.
  return { saving: result.savings / 12, years: payback(result.savings, [p.price_from, p.price_from])[0] };
}

export default function Packages({ only, heading }: { only?: string; heading: string }) {
  const { t, href, lang } = useSite();
  const shown = data.packages.filter((p) => !only || p.type === only);
  return (
    <section className="packs wrap" id="packages">
      <h2 key={heading} data-reveal="lines">{heading}</h2>
      <ul data-reveal="rise">
        {shown.map((p) => {
          const { saving, years } = workOut(p);
          const supply: Key = p.type !== "home" ? "pk.phaseC" : p.kwp <= 5 ? "pk.phase1" : "pk.phase3";
          return (
            <li key={p.id}>
              <p className="chip">{t("x.sample")}</p>
              <h3>{t(`pk.${p.id}` as Key)}</h3>
              <p className="size">
                {number(p.kwp, lang, 1)} <span>kWp</span>
              </p>
              <p>{t("pk.panels", { n: p.panels })}</p>
              <dl>
                <div>
                  <dt>{t("pk.once")}</dt>
                  <dd className="price">{t("pk.from", { price: money(p.price_from, 0) })}</dd>
                  <dd className="after">{t("pk.after")}</dd>
                </div>
                <div>
                  <dt>{t("pk.saving")}</dt>
                  <dd>
                    {money(Math.round(saving / 10) * 10, 0)} <small>{t("pk.forBill", { bill: money(p.bill, 0) })}</small>
                  </dd>
                </div>
                <div>
                  <dt>{t("pk.payback")}</dt>
                  <dd>{t("sol.about", { n: number(years, lang, 1) })}</dd>
                </div>
                <div>
                  <dt>{t("pk.inverter")}</dt>
                  <dd>{t("pk.tbc")}</dd>
                </div>
                <div>
                  <dt>{t("pk.supply")}</dt>
                  <dd>{t(supply)}</dd>
                </div>
              </dl>
              <details>
                <summary>{t("pr.incl")}</summary>
                <ul>
                  {inside.map((key) => (
                    <li key={key}>{t(key)}</li>
                  ))}
                </ul>
                <p>{t("pr.warranty")}</p>
              </details>
              <a className="button" href={`${href("quote")}?type=${p.type}&package=${p.id}&bill=${p.bill}`}>
                {t("pk.choose")}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CustomQuote({ title, text }: { title: string; text: string }) {
  const { t, href } = useSite();
  return (
    <section className="custom wrap" data-reveal="rise">
      <h2>{title}</h2>
      <p>{text}</p>
      <a className="button primary" href={`${href("quote")}?type=factory`}>
        {t("pk.quoteCustom")}
      </a>
    </section>
  );
}
