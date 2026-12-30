// The savings calculator: building, bill, goal, roof, result. From the goal on,
// a live card beside the form shows the numbers as they are worked out.
// Nothing about the visitor is asked for until they choose to get a quotation.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Factory, Feather, House, RotateCcw, Timer, Zap } from "lucide-react";
import { useSite, type Key } from "../i18n";
import { amount, billLimit, money, number } from "../format";
import { demoLink, quick, settings, type Building, type Daytime, type Goal, type Quick } from "../quick";
import { irec, sen } from "../irec";
import { useCount } from "./scroll";
import { track } from "../track";

const buildings: { id: Building; label: Key; icon: typeof House; limit: number }[] = [
  { id: "home", label: "h.calc.home", icon: House, limit: billLimit.Home },
  { id: "company", label: "h.calc.company", icon: Building2, limit: billLimit.Business },
  { id: "factory", label: "h.calc.factory", icon: Factory, limit: billLimit.Factory },
];
const goals: { id: Goal; label: Key; note: Key; icon: typeof House }[] = [
  { id: "roi", label: "cx.roi", note: "qc.roiT", icon: Timer },
  { id: "lite", label: "cx.lite", note: "qc.liteT", icon: Feather },
  { id: "independent", label: "cx.ind", note: "qc.indT", icon: Zap },
];
const roofs = ["metal", "concrete", "tile"] as const;
const uses: { id: Daytime; label: Key }[] = [
  { id: "day", label: "h.calc.use.day" },
  { id: "mix", label: "h.calc.use.mix" },
  { id: "night", label: "h.calc.use.night" },
];

const round10 = (v: number) => Math.round(v / 10) * 10;
const hundred = (v: number) => money(Math.round(v / 100) * 100, 0);
const STEPS = 4;

function Money({ value }: { value: number }) {
  const format = useCallback((v: number) => money(round10(v), 0), []);
  return <span ref={useCount(value, format)}>{money(round10(value), 0)}</span>;
}

/** The figures, the same on the live card and on the result. */
function Figures({ q, full }: { q: Quick; full?: boolean }) {
  const { t, lang } = useSite();
  const years = q.payback > 0 && q.payback <= 25 ? t("sol.years", { n: number(q.payback, lang, 1) }) : t("cx.never");
  const rows: [Key, React.ReactNode, React.ReactNode?][] = [
    ["qc.size", `${number(q.kwp, lang, 2)} kWp`],
    ["qc.year", <Money value={q.yearly} />],
    ["qc.cost", t("pk.from", { price: hundred(q.cost) })],
    ["qc.payback", years],
    ["qc.panels", t("qc.panelsN", { n: q.panels, m2: number(q.roof, lang) })],
    ...(q.battery ? [["qc.battery", `${number(q.battery, lang)} kWh`] as [Key, React.ReactNode]] : []),
    ...(full
      ? ([
          ["qc.long", <Money value={Math.max(0, q.long)} />, t("qc.longNote")],
          ["qc.co2", `${number(round10(q.co2), lang)} kg`],
          ["qc.irecs", number(q.irecs, lang, 1), t("qc.irecRule")],
          ["qc.irecValue", sen(q.irecValue, 0), t("qc.irecSample")],
        ] as [Key, React.ReactNode, React.ReactNode?][])
      : []),
  ];
  return (
    <>
      <p className="label">{t("qc.month")}</p>
      {/* --n is the length of the figure, so a long one is set smaller and stays inside the card. */}
      <p className="big" style={{ "--n": money(round10(q.monthly), 0).length } as React.CSSProperties}>
        <Money value={q.monthly} />
      </p>
      <dl>
        {rows.map(([label, value, note]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>
              {value}
              {note && <small>{note}</small>}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export default function Calc({ initial, title }: { initial?: "Home" | "Business" | "Factory"; title?: Key }) {
  const { t, href, app, lang } = useSite();
  const fixed: Building | undefined = initial && (initial === "Business" ? "company" : (initial.toLowerCase() as Building));
  const [building, setBuilding] = useState<Building>(fixed ?? "home");
  const [bills, setBills] = useState<Record<Building, string>>({
    home: String(settings.bills.home.start),
    company: String(settings.bills.company.start),
    factory: String(settings.bills.factory.start),
  });
  const [goal, setGoal] = useState<Goal | null>(null);
  const [roof, setRoof] = useState<(typeof roofs)[number]>("metal");
  const [area, setArea] = useState("");
  const [use, setUse] = useState<Daytime>("mix");
  const first = fixed ? 1 : 0;
  const [step, setStep] = useState(first);
  const [missing, setMissing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const go = (next: number) => {
    moved.current = true;
    setMissing(false);
    setStep(next);
  };
  // Keyboard and screen reader users carry on from the new question.
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
    if (step === STEPS) track("calculator_result", { strategy: goal ?? "", kind: building });
  }, [step]);

  const range = settings.bills[building];
  const text = bills[building];
  const limit = buildings.find((b) => b.id === building)!.limit;
  const bill = Math.min(limit, Math.max(0, Number(text) || 0));
  const within = Math.min(range.max, Math.max(range.min, bill));
  const set = (value: string) => {
    setMissing(false);
    setBills({ ...bills, [building]: value });
  };
  const result = goal && bill ? quick({ building, bill, goal, daytime: use, area: Number(area) || undefined }) : null;
  const live = !!goal && step >= 2 && step < STEPS;
  const total = STEPS + 1 - first;

  // The quotation form starts from the same answers.
  const quote = () => {
    const q = new URLSearchParams({ type: building, goal: goal! });
    if (bill) q.set("bill", String(bill));
    if (result) q.set("size", String(result.kwp));
    if (result?.battery) q.set("battery", "1");
    return `${href("quote")}?${q}`;
  };
  const questions: Key[] = ["h.calc.q1", "h.calc.q2", "cx.q0", "qc.q4", "qc.result"];
  const choice = (key: string, label: Key, Icon: typeof House, chosen: boolean, pick: () => void, note?: Key) => (
    <li key={key}>
      <button type="button" aria-pressed={chosen} onClick={pick}>
        <Icon size={22} aria-hidden="true" />
        <span>
          {t(label)}
          {note && <small>{t(note)}</small>}
        </span>
        <ArrowRight size={18} aria-hidden="true" className="go" />
      </button>
    </li>
  );
  const notes = result && (
    <>
      {goal === "lite" && <p className="calc-trade"><b>{t("qc.liteMore")}</b></p>}
      {goal === "independent" && <p className="calc-trade">{t("qc.indNote")}</p>}
      {result.held && <p className="calc-trade">{t(result.held === "roof" ? "qc.heldRoof" : "qc.heldLimit")}</p>}
      {building === "home" && result.kwp > 5 && <p className="calc-trade">{t("qc.phase")}</p>}
    </>
  );

  return (
    <section className={live ? "calc-x live" : "calc-x"} id="calculator">
      <div className="wrap">
        <div className="calc-ask">
          <h2 key={t(title ?? "h.calc.title")} data-reveal="lines">{t(title ?? "h.calc.title")}</h2>
          <p>{t("h.calc.intro")}</p>
        </div>
        <div className="calc-device">
          <div className="calc-top">
            {step > first && (
              <button type="button" className="calc-back" onClick={() => go(step - 1)}>
                <ArrowLeft size={18} aria-hidden="true" />
                {t("h.calc.back")}
              </button>
            )}
            <p>{step < STEPS ? t("cx.step", { n: step - first + 1, total }) : t("h.calc.estimate")}</p>
            <div className="calc-dots" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <i key={i} className={i < step - first ? "done" : i === step - first ? "now" : ""} />
              ))}
            </div>
          </div>

          <div className="calc-step" key={step} data-turn={moved.current || undefined}>
            <h3 ref={heading} tabIndex={-1}>
              {t(questions[step])}
            </h3>

            {step === 0 && (
              <ul className="calc-options">
                {buildings.map((b) =>
                  choice(b.id, b.label, b.icon, b.id === building, () => {
                    setBuilding(b.id);
                    go(1);
                  }),
                )}
              </ul>
            )}

            {step === 1 && (
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  if (bill && Number(text) <= limit) go(2);
                  else setMissing(true);
                }}
              >
                <div className="bill">
                  <span aria-hidden="true">RM</span>
                  <input inputMode="decimal" aria-label={t("h.calc.bill")} aria-invalid={missing || undefined} value={text} onChange={(event) => set(amount(event.target.value))} />
                </div>
                <input
                  type="range"
                  aria-label={t("h.calc.bill")}
                  min={range.min}
                  max={range.max}
                  step={range.step}
                  value={within}
                  onChange={(event) => set(event.target.value)}
                  style={{ "--fill": `${(100 * (within - range.min)) / (range.max - range.min)}%` } as React.CSSProperties}
                />
                {missing && (
                  <p className="calc-error" role="alert">
                    {Number(text) > limit ? t("h.calc.tooBig") : t("q.e.bill")}
                  </p>
                )}
                <button type="submit" className="button on-accent">
                  {t("h.calc.next")}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
            )}

            {step === 2 && (
              <>
                <ul className="calc-options goals">{goals.map((g) => choice(g.id, g.label, g.icon, g.id === goal, () => setGoal(g.id), g.note))}</ul>
                {goal && (
                  <button type="button" className="button on-accent calc-next" onClick={() => go(3)}>
                    {t("h.calc.next")}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                )}
              </>
            )}

            {step === 3 && (
              <form
                className="calc-roof"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  go(STEPS);
                }}
              >
                <label className="calc-field">
                  <span>{t("qc.roofType")}</span>
                  <select name="roof" value={roof} onChange={(event) => setRoof(event.target.value as typeof roof)}>
                    {roofs.map((r) => (
                      <option key={r} value={r}>
                        {t(`qc.roof.${r}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="calc-field">
                  <span>{t("qc.area")}</span>
                  <input inputMode="numeric" name="area" value={area} onChange={(event) => setArea(amount(event.target.value))} />
                </label>
                <div className="calc-seg wide" role="group" aria-label={t("qc.when")}>
                  <span>{t("qc.when")}</span>
                  {uses.map((u) => (
                    <button key={u.id} type="button" aria-pressed={u.id === use} onClick={() => setUse(u.id)}>
                      {t(u.label)}
                    </button>
                  ))}
                </div>
                <button type="submit" className="button on-accent wide">
                  {t("cx.see")}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
            )}

            {step === STEPS && (
              <div className="calc-answer">
                <p className="calc-chose">
                  {[t(buildings.find((b) => b.id === building)!.label), t("h.calc.aMonth", { bill: money(bill, 0) }), t(goals.find((g) => g.id === goal)!.label), t(`qc.roof.${roof}`), t(uses.find((u) => u.id === use)!.label)].join(" · ")}
                </p>
                {result ? <Figures q={result} full /> : <p className="none">{t("h.calc.none")}</p>}
                {notes}
                <p className="calc-engineer">{t("cx.engineer")}</p>
                <p className="calc-ways">
                  <a className="button on-accent" href={quote()}>
                    {t("cta.roof")}
                  </a>
                  <a className="button" href={demoLink(app, building)}>
                    {t("qc.demo")}
                  </a>
                </p>
                <button type="button" className="calc-skip" onClick={() => go(first)}>
                  <RotateCcw size={16} aria-hidden="true" />
                  {t("h.calc.again")}
                </button>
              </div>
            )}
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
              })}
            </p>
          </details>
          <noscript>
            <p className="calc-error">{t("h.calc.nojs")}</p>
          </noscript>
        </div>
        {live && (
          <aside className="calc-live" aria-live="polite">
            <h3>{t("qc.live")}</h3>
            {result ? (
              <div className="calc-answer">
                <Figures q={result} />
                {notes}
              </div>
            ) : (
              <p>{t("q.e.bill")}</p>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
