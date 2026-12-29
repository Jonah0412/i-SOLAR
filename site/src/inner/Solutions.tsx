// Solutions: the overview, and one page each for homes, companies and factories.
import React, { useCallback } from "react";
import { estimate, fastest, type Segment } from "../../../src/savings";
import { useSite, type Key } from "../i18n";
import { money, number } from "../format";
import { route, type RouteId } from "../routes";
import Calc from "../home/Calc";
import { End, Products, Steps } from "../home/Sections";
import { useCount } from "../home/scroll";
import { PageHero, Picture, Story, type PictureName } from "./parts";
import Packages, { CustomQuote } from "./Packages";
import { Band, WhoDoes } from "./blocks";
import { Cards } from "./Products";
import { products } from "../catalogue";

export type Kind = "home" | "company" | "factory";
const kinds: Record<Kind, { page: RouteId; segment: Segment; bill: number; picture: PictureName; text: Key }> = {
  home: { page: "solutions-home", segment: "Home", bill: 350, picture: "sol-home", text: "home.solHomeText" },
  company: { page: "solutions-company", segment: "Business", bill: 2500, picture: "sol-company", text: "home.solCompanyText" },
  factory: { page: "solutions-factory", segment: "Factory", bill: 30000, picture: "sol-factory", text: "home.solFactoryText" },
};
const order: Kind[] = ["home", "company", "factory"];

/** The calculator's answer for the sample bill of one kind of building. */
function sample(kind: Kind) {
  const { segment, bill } = kinds[kind];
  const kwp = fastest({ segment, bill });
  const result = estimate({ segment, bill, kwp });
  return { kwp: result.kwp, month: result.savings / 12, years: (result.payback[0] + result.payback[1]) / 2, bill };
}

export function SolutionsIndex() {
  const { t, href, lang } = useSite();
  const rows: [Key, (kind: Kind) => string][] = [
    ["sol.row.bill", (k) => money(sample(k).bill, 0)],
    ["sol.row.size", (k) => `${number(sample(k).kwp, lang, 1)} kWp`],
    ["sol.row.save", (k) => money(Math.round(sample(k).month / 10) * 10, 0)],
    ["sol.row.payback", (k) => t("sol.about", { n: number(sample(k).years, lang, 1) })],
  ];
  return (
    <>
      <PageHero title={t("nav.solutions")} lead={t("page.solutions")} />
      {/* Each building slides up over the one before it. */}
      <ul className="stack">
        {order.map((kind, i) => (
          <li key={kind} style={{ "--i": i } as React.CSSProperties}>
            <a href={href(kinds[kind].page)}>
              <Picture name={kinds[kind].picture} sizes="100vw" eager={i === 0} />
              <span className="words wrap">
                <h2>{t(route(kinds[kind].page).title)}</h2>
                <span className="about">{t(kinds[kind].text)}</span>
                <span className="go">{t("h.kinds.open")}</span>
              </span>
              <em>{t("h.illus")}</em>
            </a>
          </li>
        ))}
      </ul>
      <section className="compare wrap">
        <h2 key={t("sol.compare")} data-reveal="lines">{t("sol.compare")}</h2>
        <div className="scroll" data-reveal="rise" tabIndex={0} role="region" aria-label={t("sol.compare")}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t("sol.row.kind")}</th>
                {order.map((k) => (
                  <th scope="col" key={k}>
                    {t(`h.calc.${k}` as Key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{t(label)}</th>
                  {order.map((k) => (
                    <td key={k}>{value(k)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="quiet">{t("sol.sample")}</p>
      </section>
      <Band title="v.bess.h" text="v.bess.text" tag="partners">
        <p className="actions">
          <a className="button" href={`${href("products")}?category=batteries`}>
            {t("v.feat.more")}
          </a>
        </p>
      </Band>
      <Band title="v.sol.products" text="v.sol.productsT">
        <Cards list={products.filter((p) => ["panels", "inverters", "batteries", "mounting"].includes(p.category) && p.featured)} />
      </Band>
      <Band title="v.sol.calc" text="v.sol.calcT">
        <p className="actions">
          <a className="button primary" href={href("calculator")}>
            {t("nav.calculator")}
          </a>
        </p>
      </Band>
      <WhoDoes />
      <Steps />
      <End />
    </>
  );
}

function Figure({ label, value, format }: { label: string; value: number; format: (v: number) => string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span ref={useCount(value, format)}>{format(value)}</span>
      </dd>
    </div>
  );
}

const needs: Record<Kind, { title: Key; items: [Key, Key, PictureName][] }> = {
  home: {
    title: "sh.needs",
    items: [
      ["sh.n1", "sh.n1p", "handover"],
      ["sh.n2", "sh.n2p", "battery"],
      ["sh.n3", "sh.n3p", "ev"],
      ["sh.n4", "sh.n4p", "wiring"],
      ["sh.n5", "sh.n5p", "roof"],
    ],
  },
  company: {
    title: "sc.needs",
    items: [
      ["sc.n1", "sc.n1p", "sol-company"],
      ["sc.n2", "sc.n2p", "design"],
      ["sc.n3", "sc.n3p", "shop"],
      ["sc.n4", "sc.n4p", "wiring"],
      ["sc.n5", "sc.n5p", "staff"],
    ],
  },
  factory: {
    title: "sf.needs",
    items: [
      ["sf.n1", "sf.n1p", "sol-factory"],
      ["sf.n2", "sf.n2p", "factory"],
      ["sf.n3", "sf.n3p", "staff"],
      ["sf.n4", "sf.n4p", "clean"],
      ["sf.n5", "sf.n5p", "wiring"],
    ],
  },
};

export function SolutionPage({ kind }: { kind: Kind }) {
  const { t, href, lang } = useSite();
  const k = kinds[kind];
  const s = sample(kind);
  const size = useCallback((v: number) => `${number(v, lang, v < 100 ? 1 : 0)} kWp`, [lang]);
  const ringgit = useCallback((v: number) => money(Math.round(v / 10) * 10, 0), []);
  const years = useCallback((v: number) => t("sol.years", { n: number(v, lang, 1) }), [lang]);
  const quote = `${href("quote")}?type=${kind}`;
  return (
    <>
      <PageHero title={t(route(k.page).title)} lead={t(route(k.page).lead)} picture={k.picture}>
        <p data-reveal="rise">
          <a className="button on-accent" href={quote}>
            {t("cta.roof")}
          </a>
        </p>
      </PageHero>
      <section className="get">
        <div className="wrap">
          <h2 key={t("sol.get")} data-reveal="lines">{t("sol.get")}</h2>
          <dl>
            <Figure label={t("sol.row.size")} value={s.kwp} format={size} />
            <Figure label={t("sol.row.save")} value={s.month} format={ringgit} />
            <Figure label={t("sol.paysAbout")} value={s.years} format={years} />
          </dl>
          <p>{t("sol.forBill", { bill: money(s.bill, 0) })}</p>
        </div>
      </section>
      <Story title={t(needs[kind].title)} items={needs[kind].items.map(([head, text, picture]) => ({ head: t(head), text: t(text), picture }))} />
      {kind === "factory" ? <CustomQuote title={t("sf.custom")} text={t("sf.customText")} /> : <Packages only={kind} heading={t("sol.pkgs")} />}
      <Calc initial={k.segment} title="sol.try" />
      <Products business={kind !== "home"} />
      <End to={quote} />
    </>
  );
}
