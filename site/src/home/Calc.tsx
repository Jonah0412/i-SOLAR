// The savings calculator: what matters most, then a few short questions, one at
// a time, then the answer.
// Nothing about the visitor is asked for until they choose to get a quotation.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Factory, Feather, House, Moon, RotateCcw, Sun, SunMoon, Timer, Zap } from "lucide-react";
import { assume, checked, segments, type Segment } from "../../../src/savings";
import { plan, strategies, type Backup, type Facing, type Phase, type Shade, type Strategy, type Tilt } from "../../../src/strategy";
import { useSite, type Key } from "../i18n";
import { amount, billLimit, money, number } from "../format";
import { useCount } from "./scroll";
import { track } from "../track";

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
const hundred = (v: number) => money(Math.round(v / 100) * 100, 0);

const goals: Record<Strategy, { label: Key; note: Key; trade: Key; icon: typeof House }> = {
  roi: { label: "cx.roi", note: "cx.roiT", trade: "cx.roiNote", icon: Timer },
  lite: { label: "cx.lite", note: "cx.liteT", trade: "cx.liteNote", icon: Feather },
  independent: { label: "cx.ind", note: "cx.indT", trade: "cx.indNote", icon: Zap },
};

const facings: Facing[] = ["unsure", "south", "north", "east", "west", "flat"];
const tilts: Tilt[] = ["unsure", "low", "medium", "steep"];
const shades: Shade[] = ["none", "some", "heavy"];
const backups: Backup[] = ["essential", "more"];
const phases: Phase[] = ["unsure", "single", "three"];

type Roof = { facing: Facing; tilt: Tilt; shade: Shade; area: string; budget: string; where: string; battery: boolean; backup: Backup; phase: Phase };
const noRoof: Roof = { facing: "unsure", tilt: "unsure", shade: "none", area: "", budget: "", where: "", battery: false, backup: "essential", phase: "unsure" };

function Money({ value }: { value: number }) {
  const format = useCallback((v: number) => money(round10(v), 0), []);
  return <span ref={useCount(value, format)}>{money(round10(value), 0)}</span>;
}

const STEPS = 5;

export default function Calc({ initial, title }: { initial?: Segment; title?: Key }) {
  const { t, href, lang } = useSite();
  const [strategy, setStrategy] = useState<Strategy>("roi");
  const [kind, setKind] = useState(kinds.find((k) => k.id === (initial ?? "Home"))!);
  const [bills, setBills] = useState<Record<string, string>>({ Home: "350", Business: "2500", Factory: "30000" });
  const [units, setUnits] = useState("");
  const [sen, setSen] = useState("");
  const [use, setUse] = useState<Use>("mix");
  const [roof, setRoof] = useState<Roof>(noRoof);
  const [gpsFailed, setGpsFailed] = useState(false);
  const [step, setStep] = useState(0);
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
    if (step === STEPS) track("calculator_result", { strategy, kind: kind.id });
  }, [step]);

  const text = bills[kind.id];
  const bill = Math.min(5_000_000, Math.max(0, Number(text) || 0));
  const within = Math.min(kind.max, Math.max(kind.min, bill));
  const set = (value: string) => {
    setMissing(false);
    setBills({ ...bills, [kind.id]: value });
  };
  const change = <K extends keyof Roof>(key: K, value: Roof[K]) => setRoof((r) => ({ ...r, [key]: value }));
  const locate = () => {
    setGpsFailed(false);
    if (!navigator.geolocation) return setGpsFailed(true);
    navigator.geolocation.getCurrentPosition(
      // Two decimals is about a kilometre: near enough for a first look.
      (p) => change("where", `${p.coords.latitude.toFixed(2)}, ${p.coords.longitude.toFixed(2)}`),
      () => setGpsFailed(true),
    );
  };

  const result =
    step === STEPS && bill
      ? plan({
          strategy,
          segment: kind.id,
          bill,
          kwh: Number(units) || undefined,
          rate: kind.id === "Factory" && Number(sen) > 0 ? Number(sen) / 100 : undefined,
          daytime: segments[kind.id].daytime + uses.find((u) => u.id === use)!.shift,
          area: Number(roof.area) || undefined,
          budget: Number(roof.budget) || undefined,
          facing: roof.facing,
          tilt: roof.tilt,
          shade: roof.shade,
          battery: roof.battery,
          backup: roof.backup,
          phase: roof.phase,
        })
      : null;
  const e = result?.estimate;
  const yearly = e?.savings ?? 0;
  const long = result?.long ?? 0;
  const worth = !!result && yearly > 0 && long > 0;
  const battery = e ? e.battery > 0 : strategy === "independent" || roof.battery;
  const years = (n: number) => (n > 0 && n <= 25 ? t("sol.years", { n: number(n, lang, 1) }) : t("cx.never"));
  // The headline payback is the same three cases as the table below it.
  const slow = result?.cases[0].years ?? 0,
    quick = result?.cases[2].years ?? 0;
  const spread = quick > 0 && slow > 0 && slow <= 25 ? t("h.calc.years", { a: number(quick, lang, 1), b: number(slow, lang, 1) }) : years(result?.cases[1].years ?? 0);
  // A page about one kind of building skips that question.
  const shown = initial ? [0, 2, 3, 4] : [0, 1, 2, 3, 4];
  const kwhText = (n: number) => `${number(Math.round(n / 10) * 10, lang)} kWh`;

  // The quotation form starts from the same answers. A location stays on this device.
  const quote = () => {
    const q = new URLSearchParams({ type: customer[kind.id], goal: strategy });
    if (bill) q.set("bill", String(bill));
    if (worth) q.set("size", String(e!.kwp));
    if (battery) q.set("battery", "1");
    return `${href("quote")}?${q}`;
  };
  const carry = () => {
    try {
      if (roof.where) sessionStorage.setItem("isolar.where", roof.where);
    } catch {
      // Storage blocked: they can type it again.
    }
  };

  const questions: Key[] = ["cx.q0", "h.calc.q1", "h.calc.q2", "h.calc.q3", "cx.roof"];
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
              <button type="button" className="calc-back" onClick={() => go(step === STEPS ? STEPS - 1 : shown[shown.indexOf(step) - 1])}>
                <ArrowLeft size={18} aria-hidden="true" />
                {t("h.calc.back")}
              </button>
            )}
            <p>{step < STEPS ? t("cx.step", { n: shown.indexOf(step) + 1, total: shown.length }) : t("h.calc.estimate")}</p>
            <div className="calc-dots" aria-hidden="true">
              {shown.map((i) => (
                <i key={i} className={i < step ? "done" : i === step ? "now" : ""} />
              ))}
            </div>
          </div>

          <div className="calc-step" key={step} data-turn={moved.current || undefined}>
            <h3 ref={heading} tabIndex={-1}>
              {t(step < STEPS ? questions[step] : "h.calc.result")}
            </h3>

            {step === 0 && (
              <ul className="calc-options goals">
                {strategies.map((id) =>
                  choice(
                    id,
                    goals[id].label,
                    goals[id].icon,
                    id === strategy,
                    () => {
                      setStrategy(id);
                      // A page about one kind of building already knows the next answer.
                      go(initial ? 2 : 1);
                    },
                    goals[id].note,
                  ),
                )}
              </ul>
            )}

            {step === 1 && (
              <ul className="calc-options">
                {kinds.map((k) =>
                  choice(k.id, k.label, k.icon, k.id === kind.id, () => {
                    setKind(k);
                    go(2);
                  }),
                )}
              </ul>
            )}

            {step === 2 && (
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  if (bill && bill <= billLimit[kind.id]) go(3);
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
                  min={kind.min}
                  max={kind.max}
                  step={kind.step}
                  value={within}
                  onChange={(event) => set(event.target.value)}
                  style={{ "--fill": `${(100 * (within - kind.min)) / (kind.max - kind.min)}%` } as React.CSSProperties}
                />
                <label className="calc-field">
                  <span>{t("cx.kwh")}</span>
                  <input inputMode="numeric" name="kwh" value={units} onChange={(event) => setUnits(amount(event.target.value))} />
                </label>
                {kind.id === "Factory" && (
                  <label className="calc-field">
                    <span>{t("cx.rate")}</span>
                    <input inputMode="decimal" name="sen" value={sen} onChange={(event) => setSen(amount(event.target.value))} />
                  </label>
                )}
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

            {step === 3 && (
              <>
                <ul className="calc-options">
                  {uses.map((u) =>
                    choice(u.id, u.label, u.icon, u.id === use, () => {
                      setUse(u.id);
                      go(4);
                    }),
                  )}
                </ul>
                <button type="button" className="calc-skip" onClick={() => go(STEPS)}>
                  {t("h.calc.skip")}
                </button>
              </>
            )}

            {step === 4 && (
              <form
                className="calc-roof"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  go(STEPS);
                }}
              >
                <p className="hint">{t("cx.roofHint")}</p>
                {strategy === "independent" ? (
                  <label className="calc-field wide">
                    <span>{t("cx.backup")}</span>
                    <select name="backup" value={roof.backup} onChange={(event) => change("backup", event.target.value as Backup)}>
                      {backups.map((b) => (
                        <option key={b} value={b}>
                          {t(`cx.backup.${b}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label className="calc-check wide">
                    <input type="checkbox" name="battery" checked={roof.battery} onChange={(event) => change("battery", event.target.checked)} />
                    <span>
                      {t("h.calc.bat.yes")}
                      <small>{t("h.calc.bat.note")}</small>
                    </span>
                  </label>
                )}
                {kind.id === "Home" && (
                  <label className="calc-field">
                    <span>{t("cx.phase")}</span>
                    <select name="phase" value={roof.phase} onChange={(event) => change("phase", event.target.value as Phase)}>
                      {phases.map((v) => (
                        <option key={v} value={v}>
                          {t(v === "single" ? "pk.phase1" : v === "three" ? "pk.phase3" : "cx.phase.unsure")}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="calc-field">
                  <span>{t("cx.facing")}</span>
                  <select name="facing" value={roof.facing} onChange={(event) => change("facing", event.target.value as Facing)}>
                    {facings.map((v) => (
                      <option key={v} value={v}>
                        {t(`cx.facing.${v}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="calc-field">
                  <span>{t("cx.tilt")}</span>
                  <select name="tilt" value={roof.tilt} onChange={(event) => change("tilt", event.target.value as Tilt)}>
                    {tilts.map((v) => (
                      <option key={v} value={v}>
                        {t(`cx.tilt.${v}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="calc-field">
                  <span>{t("cx.shade")}</span>
                  <select name="shade" value={roof.shade} onChange={(event) => change("shade", event.target.value as Shade)}>
                    {shades.map((v) => (
                      <option key={v} value={v}>
                        {t(`cx.shade.${v}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="calc-field">
                  <span>{t("cx.area")}</span>
                  <input inputMode="numeric" name="area" value={roof.area} onChange={(event) => change("area", amount(event.target.value))} />
                </label>
                <label className="calc-field">
                  <span>{t("cx.budget")}</span>
                  <input inputMode="numeric" name="budget" value={roof.budget} onChange={(event) => change("budget", amount(event.target.value))} />
                </label>
                <label className="calc-field">
                  <span>{t("cx.where")}</span>
                  <input name="where" autoComplete="address-level2" value={roof.where} onChange={(event) => change("where", event.target.value)} />
                </label>
                <div className="wide">
                  <button type="button" className="calc-skip" onClick={locate}>
                    {t("cx.gps")}
                  </button>
                  <p className="hint" role="status">
                    {t(gpsFailed ? "cx.gpsNo" : "cx.gpsNote")}
                  </p>
                </div>
                <button type="submit" className="button on-accent wide">
                  {t("cx.see")}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
            )}

            {step === STEPS && (
              <div className="calc-answer">
                {worth ? (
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
                      <p className="second">{spread}</p>
                    </div>
                  </div>
                ) : (
                  <p className="none">{t(battery ? "h.calc.noneBattery" : "h.calc.none")}</p>
                )}
                <p className="calc-chose">
                  {[t(goals[strategy].label), t(kind.label), t("h.calc.aMonth", { bill: money(bill, 0) }), t(uses.find((u) => u.id === use)!.label), t(battery ? "h.calc.bat.with" : "h.calc.bat.no")].join(" · ")}
                </p>
                {result && (
                  <p className="calc-trade">
                    {t(goals[strategy].trade)}
                    {result.held && <b> {t(`cx.held.${result.held}`)}</b>}
                    {result.short && <b> {t("cx.short")}</b>}
                  </p>
                )}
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
                        {number(e!.kwp, lang, 1)} kWp <small>{t("h.calc.panels", { n: e!.panels })}</small>
                      </dd>
                    </div>
                    <div>
                      <dt>{t("hb.price")}</dt>
                      <dd>
                        {t("pk.from", { price: hundred(e!.price[0]) })}{" "}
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
                {result?.extra && (
                  <p className="calc-trade">
                    {t("cx.extra", {
                      kwh: result.extra.kwh,
                      price: `${hundred(result.extra.price[0])} – ${hundred(result.extra.price[1])}`,
                      save: money(round10(result.extra.savings), 0),
                      years: result.extra.years > 0 && result.extra.years <= 15 ? t("cx.extraYears", { n: number(result.extra.years, lang, 0) }) : t("cx.extraNever"),
                    })}
                  </p>
                )}
                {result && (
                  <>
                    <table className="calc-cases">
                      <caption>{t("cx.cases")}</caption>
                      <thead>
                        <tr>
                          <td />
                          {result.cases.map((c) => (
                            <th scope="col" key={c.id}>
                              {t(`cx.case.${c.id}`)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <th scope="row">{t("cx.saveYear")}</th>
                          {result.cases.map((c) => (
                            <td key={c.id} data-case={t(`cx.case.${c.id}`)}>{money(round10(c.savings), 0)}</td>
                          ))}
                        </tr>
                        <tr>
                          <th scope="row">{t("cx.pays")}</th>
                          {result.cases.map((c) => (
                            <td key={c.id} data-case={t(`cx.case.${c.id}`)}>{years(c.years)}</td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                    <details>
                      <summary>{t("cx.full")}</summary>
                      <dl className="calc-list">
                        {(
                          [
                            ["cx.gen", kwhText(e!.generation)],
                            ["cx.genMonth", kwhText(e!.generation / 12)],
                            ["cx.used", kwhText(e!.used)],
                            ["cx.exported", kwhText(e!.exported)],
                            ["cx.unused", kwhText(Math.max(0, e!.generation - e!.used - e!.exported))],
                            ["cx.imports", kwhText(Math.max(0, e!.use * 12 - e!.used))],
                            ["cx.before", money(round10(bill), 0)],
                            ["cx.after", money(round10(e!.billAfter), 0)],
                            ["cx.price", `${hundred(e!.price[0])} – ${hundred(e!.price[1])}`],
                            ["cx.tariff", t(`cx.tariff.${kind.id}`)],
                          ] as const
                        ).map(([label, value]) => (
                          <div key={label}>
                            <dt>{t(label)}</dt>
                            <dd>{value}</dd>
                          </div>
                        ))}
                      </dl>
                      <h4>{t("cx.inc")}</h4>
                      <ul>
                        <li>{t("cx.inc1", { n: e!.panels, w: assume.panelWatts })}</li>
                        <li>{t("cx.inc2")}</li>
                        <li>{t("cx.inc3")}</li>
                        <li>{t("cx.inc4")}</li>
                        <li>{t("cx.inc5")}</li>
                        {e!.battery > 0 && <li>{t("cx.inc6", { kwh: e!.battery })}</li>}
                      </ul>
                      <h4>{t("cx.exc")}</h4>
                      <p>{t("cx.excT")}</p>
                      <h4>{t("cx.factors")}</h4>
                      <p>{t("cx.factorsT")}</p>
                    </details>
                  </>
                )}
                <p className="calc-engineer">{t("cx.engineer")}</p>
                <a className="button on-accent" href={quote()} onClick={carry}>
                  {t("cta.roof")}
                </a>
                <button type="button" className="calc-skip" onClick={() => go(0)}>
                  <RotateCcw size={16} aria-hidden="true" />
                  {t("h.calc.again")}
                </button>
                <details>
                  <summary>{t("cx.how")}</summary>
                  <p>{t("cx.howT", { date: checked })}</p>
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
