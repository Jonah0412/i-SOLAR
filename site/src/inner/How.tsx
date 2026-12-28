// How to build: put a system together, see the price, then follow the steps.
import React, { useCallback, useId, useState } from "react";
import { BatteryCharging, PlugZap } from "lucide-react";
import { assume, batteryPrice, estimate, homePrices, systemPrice, type Range } from "../../../src/savings";
import { useSite, type Key } from "../i18n";
import { amount, billLimit, money, number } from "../format";
import { End } from "../home/Sections";
import { useCount } from "../home/scroll";
import { PageHero, Story, type PictureName } from "./parts";

const sizes = [3, 5, 8, 10, 12, 15];
const round100 = (v: number) => Math.round(v / 100) * 100;
/** Prices are shown as a starting figure: the final one needs a look at the roof. */
const from = ([low]: Range) => money(round100(low), 0);
const panelsFor = (kwp: number) => Math.ceil((kwp * 1000) / assume.panelWatts);

/** The roof from above, filling with the panels the chosen size needs. */
function Roof({ panels }: { panels: number }) {
  const { t } = useSite();
  // As many columns as keep the panels roughly upright on a wide roof.
  const columns = Math.max(6, Math.ceil(Math.sqrt(panels * 2.4)));
  return (
    <figure className="roofplan">
      <div className="roof">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }} aria-hidden="true">
          {Array.from({ length: panels }, (_, i) => (
            <i key={i} style={{ animationDelay: `${Math.min(i * 14, 500)}ms` }} />
          ))}
        </div>
      </div>
      <figcaption>{t("hb.plan", { n: panels })}</figcaption>
    </figure>
  );
}

function Money({ value }: { value: number }) {
  const format = useCallback((v: number) => money(Math.round(v / 10) * 10, 0), []);
  return <span ref={useCount(value, format)}>{format(value)}</span>;
}

function arrows(e: React.KeyboardEvent<HTMLDivElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")];
  const next = all[(all.indexOf(document.activeElement as HTMLButtonElement) + step + all.length) % all.length];
  next.focus();
  next.click();
}

function Builder() {
  const { t, href, lang } = useSite();
  const id = useId();
  const [business, setBusiness] = useState(false);
  const [homeSize, setHomeSize] = useState(5);
  const [bizSize, setBizSize] = useState(30);
  const [homeBill, setHomeBill] = useState("350");
  const [bizBill, setBizBill] = useState("3000");
  const [battery, setBattery] = useState(false);
  const [ev, setEv] = useState(false);

  const text = business ? bizBill : homeBill;
  const limit = billLimit[business ? "Business" : "Home"];
  const bill = Math.min(limit, Math.max(0, Number(text) || 0));
  const kwp = business ? bizSize : homeSize;
  const r = estimate({ segment: business ? "Business" : "Home", bill, kwp, battery });
  const after = Math.max(0, r.billAfter);
  // Power that is neither used nor offset earns nothing.
  const wasted = r.generation - r.used - r.exported > 0.15 * r.generation;
  const top = Math.max(bill, 1);
  const quote = `${href("quote")}?type=${business ? "company" : "home"}&size=${kwp}&bill=${bill}${battery ? "&battery=1" : ""}${ev ? "&ev=1" : ""}`;

  return (
    <section className="builder" id="builder">
      <div className="wrap">
        <h2 key={t("hb.title")} data-reveal="lines">{t("hb.title")}</h2>
        <div className="sizes" role="radiogroup" aria-label={t("hb.size")} onKeyDown={arrows}>
          {sizes.map((s) => (
            <button key={s} type="button" role="radio" tabIndex={!business && s === homeSize ? 0 : -1} aria-checked={!business && s === homeSize} onClick={() => (setBusiness(false), setHomeSize(s))}>
              {s}
              <small>kWp</small>
            </button>
          ))}
          <button type="button" role="radio" tabIndex={business ? 0 : -1} aria-checked={business} onClick={() => setBusiness(true)}>
            {t("hb.more")}
          </button>
        </div>
        {business && (
          <div className="slide">
            <label htmlFor={`${id}-biz`}>
              {t("hb.bizSize")}: <strong>{bizSize} kWp</strong>
            </label>
            <input id={`${id}-biz`} type="range" min={20} max={500} step={5} value={bizSize} onChange={(e) => setBizSize(Number(e.target.value))} />
          </div>
        )}
        <div className="bench">
          <div>
            <Roof panels={panelsFor(kwp)} />
            <p className="note">{business ? t("hb.business") : kwp <= 5 ? t("hb.phase1") : t("hb.phase3")}</p>
          </div>
          <div className="result">
            <label htmlFor={`${id}-bill`}>{t("hb.bill")}</label>
            <input
              id={`${id}-bill`}
              className="billbox"
              inputMode="decimal"
              value={text}
              onChange={(e) => (business ? setBizBill : setHomeBill)(amount(e.target.value))}
            />
            <div className="bars" aria-live="polite">
              <div>
                <strong>{money(bill, 0)}</strong>
                <i style={{ height: `${(100 * bill) / top}%` }} />
                <span>{t("hb.now")}</span>
              </div>
              <div className="with">
                <strong>
                  <Money value={after} />
                </strong>
                <i style={{ height: `${(100 * after) / top}%` }} />
                <span>{t("hb.after")}</span>
              </div>
            </div>
            <div className="extras">
              <button type="button" aria-pressed={battery} onClick={() => setBattery(!battery)}>
                <BatteryCharging size={20} aria-hidden="true" />
                {t("hb.battery")}
              </button>
              <button type="button" aria-pressed={ev} onClick={() => setEv(!ev)}>
                <PlugZap size={20} aria-hidden="true" />
                {t("hb.ev")}
              </button>
            </div>
            {ev && <p className="note">{t("hb.evNote")}</p>}
          </div>
        </div>
        <dl className="totals">
          <div>
            <dt>{t("hb.saving")}</dt>
            <dd>
              <Money value={r.savings / 12} />
            </dd>
          </div>
          <div>
            <dt>{t("hb.price")}</dt>
            <dd>{from(r.price)}</dd>
          </div>
          <div>
            <dt>{t("hb.payback")}</dt>
            <dd>{!r.savings ? "–" : r.payback[0] > 25 ? t("hb.payLong") : t("h.calc.years", { a: number(r.payback[0], lang, 1), b: number(r.payback[1], lang, 1) })}</dd>
          </div>
          <div>
            <dt>{t("hb.roof")}</dt>
            <dd>{number(r.roof, lang)} m²</dd>
          </div>
        </dl>
        <p className="note">{t("pk.after")}</p>
        {Number(text) > limit && <p className="note warn">{t("h.calc.tooBig")}</p>}
        {wasted && <p className="note warn">{t("hb.over")}</p>}
        <p className="end">
          <a className="button on-accent" href={quote}>
            {t("hb.add")}
          </a>
          <span>{t("h.calc.estimate")}</span>
        </p>
      </div>
    </section>
  );
}

function PriceList() {
  const { t, lang } = useSite();
  const rows = [...sizes, 30, 50].map((kwp) => ({ kwp, price: homePrices.find((p) => p.kwp === kwp)?.price ?? systemPrice(kwp) }));
  return (
    <section className="prices wrap">
      <h2 key={t("hb.prices")} data-reveal="lines">{t("hb.prices")}</h2>
      <p data-reveal="rise">
        {t("hb.pricesNote")} {t("pk.after")}
        {lang === "zh" ? "。" : "."}
      </p>
      <div className="scroll" data-reveal="rise" tabIndex={0} role="region" aria-label={t("hb.prices")}>
        <table>
          <thead>
            <tr>
              <th scope="col">{t("hb.col.size")}</th>
              <th scope="col">{t("hb.col.panels")}</th>
              <th scope="col">{t("hb.col.price")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.kwp}>
                <th scope="row">{row.kwp} kWp</th>
                <td>{panelsFor(row.kwp)}</td>
                <td>{from(row.price)}</td>
              </tr>
            ))}
            {[5, 10, 15].map((kwh) => (
              <tr key={`b${kwh}`}>
                <th scope="row">{t("hb.bat.size", { n: kwh })}</th>
                <td>–</td>
                <td>{from(batteryPrice(kwh))}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">{t("hb.maint")}</th>
              <td>–</td>
              <td>{t("pk.tbc")}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="chip">{t("x.sample")}</p>
    </section>
  );
}

const pictures: PictureName[] = ["handover", "roof", "design", "paper", "wiring", "home", "clean"];

export default function How() {
  const { t } = useSite();
  return (
    <>
      <PageHero title={t("nav.how")} lead={t("page.how")} picture="roof">
        <p data-reveal="rise">
          <a className="button on-accent" href="#builder">
            {t("hb.title")}
          </a>
        </p>
      </PageHero>
      <Builder />
      <PriceList />
      <Story
        title={t("hb.seven")}
        numbered
        dark
        items={pictures.map((picture, i) => ({ head: t(`h.s${i + 1}` as Key), text: t(`hb.d${i + 1}` as Key), picture }))}
      />
      <section className="ready wrap">
        <h2 key={t("hb.prep")} data-reveal="lines">{t("hb.prep")}</h2>
        <ul data-reveal="rise">
          {(["hb.p1", "hb.p2", "hb.p3"] as const).map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <p className="atap" data-reveal="rise">
          {t("hb.atap")}
        </p>
      </section>
      <End />
    </>
  );
}
