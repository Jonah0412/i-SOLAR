// The savings calculator: four short questions, one at a time, then the answer.
// Nothing about the visitor is asked for until they choose to get a quotation.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BatteryCharging, Building2, Factory, House, Moon, RotateCcw, Sun, SunMoon, Zap } from "lucide-react";
import { estimate, fastest, segments, type Segment } from "../../../src/savings";
import { useSite, type Key } from "../i18n";
import { amount, billLimit, money, number } from "../format";
import { useCount } from "./scroll";

const kinds: { id: Segment; label: Key; icon: typeof House; start: number; min: number; max: number; step: number }[] = [
  { id: "Home", label: "h.calc.home", icon: House, start: 350, min: 80, max: 3000, step: 10 },
  { id: "Business", label: "h.calc.company", icon: Building2, start: 2500, min: 300, max: 30000, step: 100 },
  { id: "Factory", label: "h.calc.factory", icon: Factory, start: 30000, min: 3000, max: 400000, step: 1000 },
];

// When the power is used. "mix" is what the estimate takes as typical; the other
// two move the daytime share of use up or down from there.
type Use = "day" | "mix" | "night";
const uses: { id: Use; label: Key; icon: typeof Sun; shift: number }[] = [
  { id: "day", label: "h.calc.use.day", icon: Sun, shift: 0.15 },
  { id: "mix", label: "h.calc.use.mix", icon: SunMoon, shift: 0 },
  { id: "night", label: "h.calc.use.night", icon: Moon, shift: -0.15 },
];

// The name each kind goes by on the quotation form.
const customer: Record<Segment, string> = { Home: "home", Business: "company", Factory: "factory" };

const round10 = (v: number) => Math.round(v / 10) * 10;

/** Savings over 25 years, with panels giving 0.5% less each year, less the price. */
export const lifetime = (yearly: number, price: number) => {
  let sum = 0;
  for (let year = 0; year < 25; year++) sum += yearly * (1 - 0.005 * year);
  return sum - price;
};

function Money({ value }: { value: number }) {
  const format = useCallback((v: number) => money(round10(v), 0), []);
  return <span ref={useCount(value, format)}>{money(round10(value), 0)}</span>;
}

const STEPS = 4;

export default function Calc({ initial, title }: { initial?: Segment; title?: Key }) {
  const { t, href, lang } = useSite();
  const [kind, setKind] = useState(kinds.find((k) => k.id === (initial ?? "Home"))!);
  const [bills, setBills] = useState<Record<string, string>>({ Home: "350", Business: "2500", Factory: "30000" });
  const [use, setUse] = useState<Use>("mix");
  const [battery, setBattery] = useState(false);
  // A page about one kind of building already knows the first answer.
  const [step, setStep] = useState(initial ? 1 : 0);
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
  }, [step]);

  const text = bills[kind.id];
  const bill = Math.min(5_000_000, Math.max(0, Number(text) || 0));
  const within = Math.min(kind.max, Math.max(kind.min, bill));
  const set = (value: string) => {
    setMissing(false);
    setBills({ ...bills, [kind.id]: value });
  };

  const input = { segment: kind.id, bill, battery, daytime: segments[kind.id].daytime + uses.find((u) => u.id === use)!.shift };
  const size = step === STEPS && bill ? fastest(input) : 0;
  const result = size ? estimate({ ...input, kwp: size }) : null;
  const yearly = result?.savings ?? 0;
  const price = result ? (result.price[0] + result.price[1]) / 2 : 0;
  const long = result ? lifetime(yearly, price) : 0;
  const worth = !!result && yearly > 0 && long > 0;

  const questions: Key[] = ["h.calc.q1", "h.calc.q2", "h.calc.q3", "h.calc.q4"];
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

  return (
    <section className="calc-x" id="calculator">
      <div className="wrap">
        <div className="calc-ask">
          <h2 key={t(title ?? "h.calc.title")} data-reveal="lines">{t(title ?? "h.calc.title")}</h2>
          <p>{t("h.calc.intro")}</p>
        </div>
        <div className="calc-device">
          <div className="calc-top">
            {step > 0 && (
              <button type="button" className="calc-back" onClick={() => go(step - 1)}>
                <ArrowLeft size={18} aria-hidden="true" />
                {t("h.calc.back")}
              </button>
            )}
            <p>{step < STEPS ? t("h.calc.step", { n: step + 1, total: STEPS }) : t("h.calc.estimate")}</p>
            <div className="calc-dots" aria-hidden="true">
              {questions.map((q, i) => (
                <i key={q} className={i < step ? "done" : i === step ? "now" : ""} />
              ))}
            </div>
          </div>

          <div className="calc-step" key={step} data-turn={moved.current || undefined}>
            <h3 ref={heading} tabIndex={-1}>
              {t(step < STEPS ? questions[step] : "h.calc.result")}
            </h3>

            {step === 0 && (
              <ul className="calc-options">
                {kinds.map((k) =>
                  choice(k.id, k.label, k.icon, k.id === kind.id, () => {
                    setKind(k);
                    go(1);
                  }),
                )}
              </ul>
            )}

            {step === 1 && (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  if (bill && bill <= billLimit[kind.id]) go(2);
                  else setMissing(true);
                }}
              >
                <div className="bill">
                  <span aria-hidden="true">RM</span>
                  <input inputMode="decimal" aria-label={t("h.calc.bill")} aria-invalid={missing || undefined} value={text} onChange={(e) => set(amount(e.target.value))} />
                </div>
                <input
                  type="range"
                  aria-label={t("h.calc.bill")}
                  min={kind.min}
                  max={kind.max}
                  step={kind.step}
                  value={within}
                  onChange={(e) => set(e.target.value)}
                  style={{ "--fill": `${(100 * (within - kind.min)) / (kind.max - kind.min)}%` } as React.CSSProperties}
                />
                {missing && (
                  <p className="calc-error" role="alert">
                    {bill > billLimit[kind.id] ? t("h.calc.tooBig") : t("q.e.bill")}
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
                <ul className="calc-options">
                  {uses.map((u) =>
                    choice(u.id, u.label, u.icon, u.id === use, () => {
                      setUse(u.id);
                      go(3);
                    }),
                  )}
                </ul>
                <button type="button" className="calc-skip" onClick={() => go(STEPS)}>
                  {t("h.calc.skip")}
                </button>
              </>
            )}

            {step === 3 && (
              <ul className="calc-options">
                {choice("no", "h.calc.bat.no", Zap, !battery, () => {
                  setBattery(false);
                  go(STEPS);
                })}
                {choice(
                  "yes",
                  "h.calc.bat.yes",
                  BatteryCharging,
                  battery,
                  () => {
                    setBattery(true);
                    go(STEPS);
                  },
                  "h.calc.bat.note",
                )}
              </ul>
            )}

            {step === STEPS && (
              <div className="calc-answer">
                {worth ? (
                  <>
                    <div className="calc-two">
                      <div>
                        <p className="label">{t("h.calc.month")}</p>
                        {/* --n is the length of the figure, so a long one is set smaller and stays inside the card. */}
                        <p className="big" style={{ "--n": money(round10(yearly / 12), 0).length } as React.CSSProperties}>
                          <Money value={yearly / 12} />
                        </p>
                      </div>
                      <div>
                        <p className="label">{t("h.calc.payback")}</p>
                        <p className="second">{t("h.calc.years", { a: number(result.payback[0], lang, 1), b: number(result.payback[1], lang, 1) })}</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="none">{t(battery ? "h.calc.noneBattery" : "h.calc.none")}</p>
                )}
                <p className="calc-chose">
                  {[t(kind.label), t("h.calc.aMonth", { bill: money(bill, 0) }), t(uses.find((u) => u.id === use)!.label), t(battery ? "h.calc.bat.with" : "h.calc.bat.no")].join(" · ")}
                </p>
                {worth && (
                  <dl>
                    <div>
                      <dt>{t("h.calc.year")}</dt>
                      <dd>
                        <Money value={yearly} />
                      </dd>
                    </div>
                    <div>
                      <dt>{t("h.calc.size")}</dt>
                      <dd>
                        {number(result.kwp, lang, 1)} kWp <small>{t("h.calc.panels", { n: result.panels })}</small>
                      </dd>
                    </div>
                    <div>
                      <dt>{t("hb.price")}</dt>
                      <dd>
                        {t("pk.from", { price: money(Math.round(result.price[0] / 100) * 100, 0) })}{" "}
                        <small>
                          {t("pk.after")} · {t("x.sample")}
                        </small>
                      </dd>
                    </div>
                    <div className="long" style={{ "--n": money(round10(long), 0).length } as React.CSSProperties}>
                      <dt>{t("h.calc.long")}</dt>
                      <dd>
                        <Money value={long} />
                      </dd>
                    </div>
                  </dl>
                )}
                <a className="button on-accent" href={`${href("quote")}?type=${customer[kind.id]}${bill ? `&bill=${bill}` : ""}${worth ? `&size=${result!.kwp}` : ""}${battery ? "&battery=1" : ""}`}>
                  {t("cta.roof")}
                </a>
                <button type="button" className="calc-skip" onClick={() => go(0)}>
                  <RotateCcw size={16} aria-hidden="true" />
                  {t("h.calc.again")}
                </button>
                <details>
                  <summary>{t("h.calc.how")}</summary>
                  <p>{t("h.calc.howText")}</p>
                </details>
              </div>
            )}
          </div>
          <noscript>
            <p className="calc-error">{t("h.calc.nojs")}</p>
          </noscript>
        </div>
      </div>
    </section>
  );
}
