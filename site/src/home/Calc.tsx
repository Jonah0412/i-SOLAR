// The savings calculator. The visitor sets the system up their own way: bill,
// size, battery, when they use power, roof space and how they pay. Every number
// changes as they do, and nothing about them is asked for.
import React, { useCallback, useRef, useState } from "react";
import { ArrowRight, Building2, Factory, House } from "lucide-react";
import { useSite, type Key } from "../i18n";
import { amount, billLimit, money, number } from "../format";
import { custom, demoLink, instalment, quick, settings, type Building, type Daytime, type Goal } from "../quick";
import { irec, sen } from "../irec";
import { useCount } from "./scroll";
import { track } from "../track";

const buildings: { id: Building; label: Key; icon: typeof House; limit: number }[] = [
  { id: "home", label: "h.calc.home", icon: House, limit: billLimit.Home },
  { id: "company", label: "h.calc.company", icon: Building2, limit: billLimit.Business },
  { id: "factory", label: "h.calc.factory", icon: Factory, limit: billLimit.Factory },
];
const goals: { id: Goal; label: Key; note: Key }[] = [
  { id: "roi", label: "cx.roi", note: "qc.roiT" },
  { id: "lite", label: "cx.lite", note: "qc.liteT" },
  { id: "independent", label: "cx.ind", note: "qc.indT" },
];
const uses: { id: Daytime; label: Key }[] = [
  { id: "day", label: "h.calc.use.day" },
  { id: "mix", label: "h.calc.use.mix" },
  { id: "night", label: "h.calc.use.night" },
];
const terms = [3, 5, 7];

const round10 = (v: number) => Math.round(v / 10) * 10;
const hundred = (v: number) => money(Math.round(v / 100) * 100, 0);
const fill = (v: number, min: number, max: number) => (max > min ? (v - min) / (max - min) : 1);
const fillStyle = (v: number, min: number, max: number) => ({ "--fill": `${100 * fill(v, min, max)}%` }) as React.CSSProperties;

function Money({ value }: { value: number }) {
  const format = useCallback((v: number) => money(round10(v), 0), []);
  return <span ref={useCount(value, format)}>{money(round10(value), 0)}</span>;
}

/** A row of buttons where one is chosen. */
function Pick<T extends string | number>({ label, options, value, onPick }: { label: string; options: [T, React.ReactNode][]; value: T | null; onPick: (v: T) => void }) {
  return (
    <div className="calc-seg" role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export default function Calc({ initial, title }: { initial?: "Home" | "Business" | "Factory"; title?: Key }) {
  const { t, href, app, lang } = useSite();
  const [building, setBuilding] = useState<Building>(initial ? (initial === "Business" ? "company" : (initial.toLowerCase() as Building)) : "home");
  const [bills, setBills] = useState<Record<Building, string>>({
    home: String(settings.bills.home.start),
    company: String(settings.bills.company.start),
    factory: String(settings.bills.factory.start),
  });
  const [use, setUse] = useState<Daytime>("mix");
  const [goal, setGoal] = useState<Goal>("roi");
  // Null follows the suggestion, so it moves with the bill until the visitor sets their own.
  const [ownPanels, setPanels] = useState<number | null>(null);
  const [ownKwh, setKwh] = useState<number | null>(null);
  const [batteryOn, setBatteryOn] = useState(false);
  const [area, setArea] = useState("");
  const [loan, setLoan] = useState(false);
  const [years, setYears] = useState(5);
  const told = useRef(false);

  /** Counted once a visit, on the first change. */
  const changed = () => {
    if (!told.current) track("calculator_result", { strategy: goal, kind: building });
    told.current = true;
  };
  const start = (next: Goal) => {
    changed();
    setGoal(next);
    setPanels(null);
    setKwh(null);
    setBatteryOn(next === "independent");
  };

  const range = settings.bills[building];
  const text = bills[building];
  const limit = buildings.find((b) => b.id === building)!.limit;
  const bill = Math.min(limit, Math.max(0, Number(text) || 0));
  const within = Math.min(range.max, Math.max(range.min, bill));
  const setBill = (value: string) => {
    changed();
    setBills({ ...bills, [building]: value });
  };

  const room = Number(area) || undefined;
  const best = bill ? quick({ building, bill, goal: "roi", daytime: use, area: room }) : null;
  const base = bill ? quick({ building, bill, goal, daytime: use, area: room }) : null;
  const store = bill ? quick({ building, bill, goal: "independent", daytime: use, area: room }) : null;

  // The size slider: whole panels, from a small system to twice the suggestion.
  const each = settings.panelWatts / 1000;
  const most = Math.min(Math.floor(settings.maxKwp[building] / each), room ? Math.floor(room / settings.panelArea) : Infinity);
  const least = Math.min(most, building === "home" ? 4 : building === "company" ? 10 : 50);
  const top = building === "home" ? most : Math.min(most, Math.max(least * 4, (store?.panels ?? 0) * 2));
  const panels = Math.min(top, Math.max(least, ownPanels ?? base?.panels ?? least));
  const suggested = best ? Math.min(top, Math.max(least, best.panels)) : null;

  const step = settings.batteryStep[building];
  const whole = Math.max(step, Math.round((store?.battery ?? step) / step) * step);
  // Suggested: enough for the spare solar of this size, not for the whole night.
  const surplus = bill && most > 0 ? (custom({ building, bill, daytime: use, panels })?.spare ?? 0) : 0;
  const advised = Math.min(whole, Math.max(step, Math.round(surplus / step) * step));
  const largestBattery = Math.max(step * 6, whole * 2);
  const kwh = batteryOn ? Math.min(largestBattery, ownKwh ?? advised) : 0;

  const q = bill && most > 0 ? custom({ building, bill, daytime: use, panels, battery: kwh }) : null;
  const pays = q && q.payback > 0 && q.payback <= 25 ? t("sol.years", { n: number(q.payback, lang, 1) }) : t("cx.never");
  const monthlyLoan = q && loan ? instalment(q.cost, years) : 0;
  const spare = q ? q.monthly - monthlyLoan : 0;
  const own = ownPanels !== null || ownKwh !== null || batteryOn !== (goal === "independent");
  const kwp = (n: number) => `${number(n * each, lang, 2)} kWp`;

  // The quotation form starts from the same answers.
  const quote = () => {
    const p = new URLSearchParams({ type: building, goal });
    if (bill) p.set("bill", String(bill));
    if (q) p.set("size", String(q.kwp));
    if (q?.battery) p.set("battery", "1");
    return `${href("quote")}?${p}`;
  };

  const rows: [Key, React.ReactNode, React.ReactNode?][] = q
    ? [
        ["qc.size", `${number(q.kwp, lang, 2)} kWp`],
        ["qc.year", <Money value={q.yearly} />],
        ["qc.cost", t("pk.from", { price: hundred(q.cost) })],
        ["qc.payback", pays],
        ["qc.panels", t("qc.panelsN", { n: q.panels, m2: number(q.roof, lang) })],
        ["qc.own", `${number(q.own * 100, lang, 0)}%`],
        ["qc.irecs", number(q.irecs, lang, 1), t("qc.irecRule")],
        ...(q.battery ? [["qc.battery", `${number(q.battery, lang)} kWh`] as [Key, React.ReactNode]] : []),
      ]
    : [];
  const list = (items: [Key, React.ReactNode, React.ReactNode?][]) => (
    <dl>
      {items.map(([label, value, note]) => (
        <div key={label}>
          <dt>{t(label)}</dt>
          <dd>
            {value}
            {note && <small>{note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );

  return (
    <section className="calc-x" id="calculator">
      <div className="wrap">
        <div className="calc-ask">
          <h2 key={t(title ?? "h.calc.title")} data-reveal="lines">{t(title ?? "h.calc.title")}</h2>
          <p>{t("h.calc.intro")}</p>
        </div>

        <div className="calc-device">
          <Pick
            label={t("h.calc.q1")}
            value={building}
            onPick={(next) => {
              changed();
              setBuilding(next);
              setPanels(null);
              setKwh(null);
            }}
            options={buildings.map((b) => [
              b.id,
              <>
                <b.icon size={18} aria-hidden="true" />
                {t(b.label)}
              </>,
            ])}
          />

          <div className="calc-block">
            <span aria-hidden="true">{t("h.calc.bill")}</span>
            <div className="bill">
              <span aria-hidden="true">RM</span>
              <input inputMode="decimal" aria-label={t("h.calc.bill")} aria-invalid={Number(text) > limit || undefined} value={text} onChange={(e) => setBill(amount(e.target.value))} />
            </div>
            <input type="range" aria-label={t("h.calc.bill")} min={range.min} max={range.max} step={range.step} value={within} onChange={(e) => setBill(e.target.value)} style={fillStyle(within, range.min, range.max)} />
            <div className="calc-seg" role="group" aria-label={t("qc.common")}>
              {settings.quickBills[building].map((v) => (
                <button key={v} type="button" aria-pressed={bill === v} onClick={() => setBill(String(v))}>
                  {money(v, 0)}
                </button>
              ))}
            </div>
            {Number(text) > limit && (
              <p className="calc-error" role="alert">
                {t("h.calc.tooBig")}
              </p>
            )}
          </div>

          <Pick label={t("qc.when")} value={use} onPick={(v) => (changed(), setUse(v))} options={uses.map((u) => [u.id, t(u.label)])} />

          <div className="calc-block">
            <Pick label={t("qc.start")} value={own ? null : goal} onPick={start} options={goals.map((g) => [g.id, t(g.label)])} />
            <p className="calc-trade">{t(own ? "qc.ownMix" : goals.find((g) => g.id === goal)!.note)}</p>
          </div>

          <div className="calc-block">
            <p>
              <span>{t("qc.size")}</span> <b>{kwp(panels)}</b>
            </p>
            <div className="calc-size">
              <input
                type="range"
                aria-label={t("qc.size")}
                aria-valuetext={kwp(panels)}
                min={least}
                max={top}
                step={1}
                value={panels}
                onChange={(e) => (changed(), setPanels(Number(e.target.value)))}
                style={fillStyle(panels, least, top)}
              />
              {suggested !== null && <i aria-hidden="true" style={{ "--at": fill(suggested, least, top) } as React.CSSProperties} />}
            </div>
            {suggested !== null && (
              <p className="calc-rec">
                <span>{t("qc.rec", { kwp: kwp(suggested) })}</span>
                {panels !== suggested && (
                  <button type="button" onClick={() => (changed(), setPanels(suggested))}>
                    {t("qc.useRec")}
                  </button>
                )}
              </p>
            )}
          </div>

          <div className="calc-block">
            <Pick
              label={t("h.d3.batteryQ")}
              value={batteryOn ? "yes" : "no"}
              onPick={(v) => (changed(), setBatteryOn(v === "yes"))}
              options={[
                ["no", t("h.calc.bat.no")],
                ["yes", t("h.calc.bat.yes")],
              ]}
            />
            {batteryOn && (
              <>
                <p>
                  <span>{t("qc.battery")}</span> <b>{number(kwh, lang)} kWh</b>
                </p>
                <input
                  type="range"
                  aria-label={t("qc.battery")}
                  aria-valuetext={`${kwh} kWh`}
                  min={step}
                  max={largestBattery}
                  step={step}
                  value={kwh}
                  onChange={(e) => (changed(), setKwh(Number(e.target.value)))}
                  style={fillStyle(kwh, step, largestBattery)}
                />
              </>
            )}
          </div>

          <label className="calc-field">
            <span>{t("qc.area")}</span>
            <input inputMode="numeric" name="area" value={area} onChange={(e) => (changed(), setArea(amount(e.target.value)))} />
          </label>

          <div className="calc-block">
            <Pick
              label={t("qc.pay")}
              value={loan ? "loan" : "cash"}
              onPick={(v) => (changed(), setLoan(v === "loan"))}
              options={[
                ["cash", t("qc.cash")],
                ["loan", t("qc.inst")],
              ]}
            />
            {loan && <Pick label={t("qc.over")} value={years} onPick={setYears} options={terms.map((n) => [n, t("qc.yearsN", { n })])} />}
          </div>

          {q && (
            <a className="calc-mini" href="#calc-result">
              <span>
                {t("h.calc.month")} <b>{money(round10(q.monthly), 0)}</b>
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </a>
          )}
          <noscript>
            <p className="calc-error">{t("h.calc.nojs")}</p>
          </noscript>
        </div>

        <div className="calc-live" id="calc-result">
          <div className="calc-answer">
            {q ? (
              <>
                <p className="label">{t("qc.month")}</p>
                {/* --n is the length of the figure, so a long one is set smaller and stays inside the card. */}
                <p className="big" style={{ "--n": money(round10(q.monthly), 0).length } as React.CSSProperties}>
                  <Money value={q.monthly} />
                </p>
                <div className="calc-bars">
                  <p>
                    <span>{t("qc.billNow")}</span> <b>{money(round10(bill), 0)}</b>
                  </p>
                  <i />
                  <p>
                    <span>{t("qc.billAfter")}</span> <b>{money(round10(bill - q.monthly), 0)}</b>
                  </p>
                  <i className="after" style={{ width: `${100 * (1 - q.share)}%` }} />
                </div>
                {loan && (
                  <p className="calc-loan">
                    <b>{t("qc.instLine", { m: money(round10(monthlyLoan), 0), n: years })}</b> {t(spare >= 0 ? "qc.instLess" : "qc.instMore", { d: money(round10(Math.abs(spare)), 0) })}
                    <small>{t("qc.instNote", { rate: number(settings.loanRate * 100, lang, 0) })}</small>
                  </p>
                )}
                {list(rows)}
                <p className="calc-ways">
                  <a className="button on-accent" href={quote()}>
                    {t("cta.roof")}
                  </a>
                  <a className="button" href={demoLink(app, building)}>
                    {t("qc.demo")}
                  </a>
                </p>
                <details>
                  <summary>{t("qc.more")}</summary>
                  {list([
                    ["qc.long", <Money value={Math.max(0, q.long)} />, t("qc.longNote")],
                    ["qc.co2", `${number(round10(q.co2), lang)} kg`],
                    ["qc.irecValue", sen(q.irecValue, 0), t("qc.irecSample")],
                  ])}
                </details>
                {best?.held && <p className="calc-trade">{t(best.held === "roof" ? "qc.heldRoof" : "qc.heldLimit")}</p>}
                {q.battery > 0 && <p className="calc-trade">{t(q.stored < 0.02 ? "qc.noSpare" : "qc.indNote")}</p>}
                {building === "home" && q.kwp > 5 && <p className="calc-trade">{t("qc.phase")}</p>}
              </>
            ) : (
              <p className="none">{t(!bill ? "q.e.bill" : most <= 0 ? "qc.heldRoof" : "h.calc.none")}</p>
            )}
            {/* Read out as the settings change. */}
            <p className="sr-only" role="status">
              {q ? `${t("qc.month")}: ${money(round10(q.monthly), 0)}. ${t("qc.payback")}: ${pays}.` : ""}
            </p>
            <p className="calc-engineer">{t("cx.engineer")}</p>
          </div>
          <details className="calc-how">
            <summary>{t("cx.how")}</summary>
            <p>
              {t("qc.how", {
                yield: number(settings.yield, lang),
                watts: settings.panelWatts,
                area: settings.panelArea,
                company: sen(settings.flatRate.company),
                factory: sen(settings.flatRate.factory),
                kwp: money(settings.costPerKwp[building], 0),
                kwh: money(settings.costPerKwh[building], 0),
                irec: sen(irec.perCert),
              })}{" "}
              {t("qc.how2", { export: number(settings.exportCredit * 100, lang, 0), rate: number(settings.loanRate * 100, lang, 0) })}
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
