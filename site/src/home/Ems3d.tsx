// EMS 3D: a drawn preview that the visitor can change, and the way into the
// demo dashboard. The live 3D view is a large file, so it loads only when asked.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSite, type Key } from "../i18n";
import { number } from "../format";
import Model from "./Model";
import { demoLink } from "../quick";

type Site = "company" | "factory";
const types: [Site, Key][] = [
  ["factory", "h.calc.factory"],
  ["company", "h.calc.company"],
];

export function Ems3d() {
  const { t, href, asset, app, lang } = useSite();
  const [type, setType] = useState<Site>("factory");
  // Malaysian heights: a shop office is 3 or 4 floors, a factory 1 or 2 under a wide roof.
  const [floors, setFloors] = useState<Record<Site, number>>({ company: 3, factory: 1 });
  const [zones, setZones] = useState(6);
  const [battery, setBattery] = useState(true);
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState<number>();
  const frame = useRef<HTMLIFrameElement>(null);
  const still = useRef<HTMLButtonElement>(null);
  const shut = useRef<HTMLButtonElement>(null);
  const asked = useRef(false);
  const page = asset("factory/index.html");
  // The view says how tall it is, so none of it is cut off.
  useEffect(() => {
    const said = (e: MessageEvent) => e.source === frame.current?.contentWindow && typeof e.data?.isolarPlant === "number" && setHeight(e.data.isolarPlant + 2);
    addEventListener("message", said);
    return () => removeEventListener("message", said);
  }, []);
  // The page changed height, so the scrolling sections below are measured again.
  useLayoutEffect(() => {
    ScrollTrigger.refresh();
  }, [open, height]);
  // Keyboard users stay where they were when the picture and the view swap.
  useEffect(() => {
    if (asked.current) (open ? shut : still).current?.focus({ preventScroll: true });
  }, [open]);
  const swap = (next: boolean) => {
    asked.current = true;
    setOpen(next);
  };

  const n = floors[type];
  const solar = type === "company" ? 34 : 265;
  const use = type === "company" ? 9 + 6 * n : 80 + 42 * zones + 40 * (n - 1);
  const spare = solar - use;
  const kw = (v: number) => `${number(v, lang, v < 100 ? 1 : 0)} kW`;
  const readings: [Key, string][] = [
    ["h.d3.solar", kw(solar)],
    ["h.d3.use", kw(use)],
    battery ? ["h.d3.battery", "68%"] : [spare >= 0 ? "h.d3.toGrid" : "h.d3.fromGrid", kw(Math.abs(spare))],
  ];

  return (
    <section className="plant-x wrap" id="ems3d">
      <div className="head">
        <h2 key={t("h.d3.title")} data-reveal="lines">{t("h.d3.title")}</h2>
        <p data-reveal="rise">{t("h.d3.text")}</p>
      </div>
      <div className="demo-x">
        <figure>
          {open ? (
            <iframe ref={frame} title="EMS 3D" src={`${page}#embed-light`} style={height ? { height } : undefined} />
          ) : (
            <Model type={type} floors={n} zones={zones} battery={battery} label={t("h.d3.alt")} />
          )}
          <figcaption>
            {open ? (
              <>
                <span>{t("h.d3.note")}</span>
                <button type="button" ref={shut} onClick={() => swap(false)}>
                  {t("h.d3.close")}
                </button>
                {/* Full screen in place, so there is no third address to remember.
                    iPhones cannot do this for a frame, so they are not offered it. */}
                {document.fullscreenEnabled && (
                  <button type="button" onClick={() => frame.current?.requestFullscreen()}>
                    {t("h.d3.full")}
                  </button>
                )}
              </>
            ) : (
              <>
                <dl>
                  {readings.map(([name, value]) => (
                    <div key={name}>
                      <dt>{t(name)}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                {type === "factory" && (
                  <button type="button" className="button still" ref={still} onClick={() => swap(true)}>
                    {t("h.d3.open")}
                  </button>
                )}
              </>
            )}
          </figcaption>
        </figure>
        <div className="demo-set">
          <h3>{t("h.d3.custom")}</h3>
          <div className="seg" role="group" aria-label={t("h.d3.type")}>
            {types.map(([id, name]) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === type}
                onClick={() => {
                  setType(id);
                  setOpen(false);
                }}
              >
                {t(name)}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t("h.d3.floors")}>
            <span>{t("h.d3.floors")}</span>
            {(type === "factory" ? [1, 2] : [2, 3, 4]).map((f) => (
              <button key={f} type="button" aria-pressed={f === n} onClick={() => (setOpen(false), setFloors({ ...floors, [type]: f }))}>
                {f}
              </button>
            ))}
          </div>
          {type === "factory" && (
            <label>
              <span>
                {t("h.d3.zones")}: <b>{zones}</b>
              </span>
              <input type="range" min={2} max={8} value={zones} onChange={(e) => (setOpen(false), setZones(Number(e.target.value)))} />
            </label>
          )}
          <div className="seg" role="group" aria-label={t("h.d3.batteryQ")}>
            <span>{t("h.d3.batteryQ")}</span>
            <button type="button" aria-pressed={battery} onClick={() => (setOpen(false), setBattery(true))}>
              {t("h.d3.yes")}
            </button>
            <button type="button" aria-pressed={!battery} onClick={() => (setOpen(false), setBattery(false))}>
              {t("h.d3.no")}
            </button>
          </div>
          <p className="demo-note">{t("h.d3.emsNote")}</p>
          <p className="actions">
            <a className="button primary" href={demoLink(app, type)}>
              {t("qc.demo")}
            </a>
            <a className="button" href={`${href("quote")}?type=${type}&ems=1`}>
              {t("pr.ems.quote")}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
