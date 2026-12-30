// One day on the roof, told by scrolling: the sun crosses the sky, the meter
// follows it, and the house lights up at night.
import React, { useState } from "react";
import { useSite, type Key } from "../i18n";
import { useProgress } from "./scroll";
import { House } from "./Hero";

const steps = [1, 2, 3, 4, 5] as const;
const modes = ["no", "with"] as const;
// Sample figures for one home with a bill of RM500 a month.
const compare = [
  ["h.day.cBill", "RM 200", "RM 100"],
  ["h.day.cSave", "RM 300", "RM 400"],
  ["h.day.cOwn", "40%", "80%"],
] as const;
// Sky colours through the day: top and bottom of the sky at points from 0 to 1.
const skies: [number, string, string][] = [
  [0, "#8fb7de", "#f6d2ae"],
  [0.25, "#6fb0e6", "#cfe7f7"],
  [0.45, "#7fbbe8", "#e3f1f8"],
  [0.62, "#566a9e", "#f0a36b"],
  [0.76, "#141b3d", "#3a3f6b"],
  [1, "#0b1026", "#1b2348"],
];
const mix = (a: string, b: string, k: number) =>
  "#" +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0"))
    .join("");
const between = (from: number, to: number, x: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));

export default function Day({ short }: { short?: boolean }) {
  const { t } = useSite();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<(typeof modes)[number]>("no");
  const ref = useProgress<HTMLElement>((p, box) => {
    let i = 0;
    while (i < skies.length - 2 && p > skies[i + 1][0]) i++;
    const [at, top, bottom] = skies[i],
      [next, top2, bottom2] = skies[i + 1],
      k = between(at, next, p);
    // The sun is up from the start of the story until just past two thirds.
    const day = between(0, 0.68, p * 0.96 + 0.03),
      kw = Math.max(0, Math.sin(Math.PI * day)) * 4.9 * (p < 0.68 ? 1 : 0);
    const set = (name: string, value: string | number) => box.style.setProperty(name, String(value));
    set("--sky-top", mix(top, top2, k));
    set("--sky-bottom", mix(bottom, bottom2, k));
    set("--night", between(0.6, 0.76, p).toFixed(3));
    set("--dusk", (between(0.5, 0.64, p) * (1 - between(0.66, 0.76, p))).toFixed(3));
    set("--sun-x", `${(8 + day * 84).toFixed(2)}%`);
    set("--sun-y", `${(64 - Math.sin(Math.PI * day) * 37).toFixed(2)}%`);
    set("--sun", (1 - between(0.64, 0.7, p)).toFixed(3));
    set("--kw", (kw / 6).toFixed(3));
    set("--p", p.toFixed(4));
    box.querySelector(".meter strong")!.textContent = `${kw.toFixed(1)} kW`;
    // The battery fills while the sun is up and empties through the evening.
    box.querySelector(".meter .stored b")!.textContent = `${Math.round(20 + 75 * between(0.06, 0.5, p) - 70 * between(0.56, 0.86, p))}%`;
    setStep(p < 0.2 ? 1 : p < 0.48 ? 2 : p < 0.66 ? 3 : p < 0.82 ? 4 : 5);
  }, "top top", "bottom bottom", "(min-height: 600px)");

  return (
    <>
    <section className={`day-x s${step} ${mode}`} ref={ref}>
      <div className="stage">
        <div className="sky" />
        <span className="sun-disc" aria-hidden="true" />
        <span className="stars" aria-hidden="true" />
        <div className="day-house">
          <House time="day" lazy />
          <House time="night" lazy />
        </div>
        <div className="wrap day-words">
          <div className="day-head">
            <h2>{t("h.day.title")}</h2>
            <div className="day-mode" role="group" aria-label={t("h.day.mode")}>
              {modes.map((m) => (
                <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>
                  {t(`h.day.${m}`)}
                </button>
              ))}
            </div>
          </div>
          <ol data-step={step}>
            {steps.map((n) => (
              <li key={n} className={n === step ? "on" : undefined}>
                <p className="time">{t(`h.day.t${n}` as Key)}</p>
                {/* A new key so the words fade across when the switch is used. */}
                <div key={mode}>
                  <h3>{t(`h.day.${mode}.h${n}` as Key)}</h3>
                  <p>{t(`h.day.${mode}.p${n}` as Key)}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="dots" aria-hidden="true">
            {steps.map((n) => (
              <i key={n} className={n <= step ? "on" : undefined} />
            ))}
          </div>
        </div>
        <div className="meter" aria-hidden="true">
          <p>{t("h.meter")}</p>
          <strong>0.0 kW</strong>
          <span className="gauge" />
          <p className="stored">
            {t("h.d3.battery")} <b>20%</b>
          </p>
          <p className="small">{t("h.meterNote")}</p>
        </div>
      </div>
    </section>
    <div className="day-after wrap">
      <table>
        <caption>{t("h.day.cTitle")}</caption>
        <thead>
          <tr>
            <td />
            {modes.map((m) => (
              <th key={m} scope="col" className={m === mode ? "on" : undefined}>
                {t(`h.day.${m}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {compare.map(([name, without, withIt]) => (
            <tr key={name}>
              <th scope="row">{t(name)}</th>
              <td className={mode === "no" ? "on" : undefined}>{without}</td>
              <td className={mode === "with" ? "on" : undefined}>{withIt}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="why-battery">
        <h3>{t("h.bat.q")}</h3>
        <ul>
          {([1, 2, 3] as const).map((n) => (
            <li key={n}>{t(`h.bat.${n}`)}</li>
          ))}
        </ul>
        <p>{t("h.bat.fair")}</p>
        {short ? (
          <details>
            <summary>Solar ATAP</summary>
            <p className="small">{t("h.bat.atap")}</p>
          </details>
        ) : (
          <p className="small">{t("h.bat.atap")}</p>
        )}
      </div>
    </div>
    </>
  );
}
