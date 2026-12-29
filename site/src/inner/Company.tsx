// Quote, About, Sustainability and Contact.
import React, { useState } from "react";
import settings from "../../content/site.json";
import { useSite, type Key } from "../i18n";
import { number } from "../format";
import { End, Say } from "../home/Sections";
import { useProgress } from "../home/scroll";
import { PageHero, Picture } from "./parts";
import Form from "./Form";
import Enquiry from "./Enquiry";
import { Band, Points, Tag, WhatsApp, WhoDoes } from "./blocks";

export function Quote() {
  const { t } = useSite();
  return (
    <>
      <PageHero title={t("title.quote")} lead={t("page.quote")} />
      <section className="quote wrap">
        <Form />
        <aside>
          <h2>{t("q.next")}</h2>
          <ol>
            {(["q.next1", "q.next2", "q.next3"] as const).map((key) => (
              <li key={key}>{t(key)}</li>
            ))}
          </ol>
          <figure>
            <Picture name="roof" sizes="(min-width: 960px) 360px, 100vw" />
            <em>{t("h.illus")}</em>
          </figure>
        </aside>
      </section>
    </>
  );
}

const districts = [1, 2, 3, 4, 5, 6, 7];

/** The districts light up one after another as they pass. */
function Area() {
  const { t } = useSite();
  const ref = useProgress<HTMLUListElement>(
    (p, list) => {
      const upto = Math.round(p * list.children.length);
      [...list.children].forEach((item, i) => item.classList.toggle("off", i > upto));
    },
    "top 85%",
    "bottom 55%",
  );
  return (
    <section className="area">
      <div className="wrap">
        <div>
          <h2 key={t("ab.area")} data-reveal="lines">{t("ab.area")}</h2>
          <p data-reveal="rise">{t("ab.areaText")}</p>
        </div>
        <ul ref={ref} aria-label={t("ab.areaList")}>
          {districts.map((n) => (
            <li key={n}>{t(`ab.d${n}` as Key)}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function About() {
  const { t } = useSite();
  const company: [Key, string][] = [
    ["v.ab.reg", [settings.registeredName, settings.registrationNo].filter(Boolean).join(", ")],
    ["foot.address", settings.address],
  ];
  return (
    <>
      <PageHero title={t("nav.about")} lead={t("page.about")} picture="crew" />
      <Band title="v.who.h" text="v.who.text">
        <Points
          items={[
            { head: "v.ab.mission", text: "v.ab.missionT" },
            { head: "v.ab.vision", text: "v.ab.visionT" },
          ]}
        />
        <p className="note">{t("v.ab.net")}</p>
      </Band>
      <Band title="v.ab.eco">
        <ul className="today">
          {(
            [
              ["v.ab.eco1", "now"],
              ["v.ab.eco2", "partners"],
              ["v.ab.eco3", "demo"],
              ["v.ab.eco4", "planned"],
            ] as const
          ).map(([what, kind]) => (
            <li key={what}>
              <span>{t(what)}</span>
              <Tag kind={kind} />
            </li>
          ))}
        </ul>
      </Band>
      <WhoDoes />
      <Band title="v.ab.details">
        <dl className="details">
          {company.map(([label, value]) => (
            <div key={label}>
              <dt>{t(label)}</dt>
              <dd>{value || t("v.ab.tbc")}</dd>
            </div>
          ))}
        </dl>
      </Band>
      <section className="founder wrap">
        <h2 key={t("ab.founder")} data-reveal="lines">{t("ab.founder")}</h2>
        <blockquote data-reveal="rise">
          <p>{t("ab.note")}</p>
          <footer>
            {t("ab.role")} <span className="chip">{t("h.founder.draft")}</span>
          </footer>
        </blockquote>
      </section>
      <Say />
      <Area />
      <End />
    </>
  );
}

// Share of a crystalline silicon panel by weight, per cent.
const parts: { key: Key; share: number; colour: string }[] = [
  { key: "su.glass", share: 76, colour: "#aad1ee" },
  { key: "su.polymer", share: 10, colour: "#e9a23b" },
  { key: "su.alu", share: 8, colour: "#8f9160" },
  { key: "su.si", share: 5, colour: "#f5f4ed" },
  { key: "su.cu", share: 1, colour: "#c4623a" },
];
const squares = parts.flatMap((part, i) => Array<number>(part.share).fill(i));

/** A panel made of a hundred cells, each one per cent of its weight. */
function Made() {
  const { t } = useSite();
  const [picked, setPicked] = useState<number | null>(null);
  const ref = useProgress<HTMLDivElement>(
    (p, grid) => [...grid.children].forEach((cell, i) => cell.classList.toggle("in", i < Math.ceil(p * 100))),
    "top 90%",
    "center 62%",
  );
  return (
    <section className="made">
      <div className="wrap">
        <div>
          <h2 key={t("su.made")} data-reveal="lines">{t("su.made")}</h2>
          <p data-reveal="rise">{t("su.madeText")}</p>
          <ul>
            {parts.map((part, i) => (
              <li key={part.key} onPointerEnter={() => setPicked(i)} onPointerLeave={() => setPicked(null)}>
                <i style={{ background: part.colour }} aria-hidden="true" />
                <span>{t(part.key)}</span>
                <b>{part.share}%</b>
              </li>
            ))}
            <li>
              <i aria-hidden="true" />
              <span>{t("su.other")}</span>
              <b>{t("su.otherShare")}</b>
            </li>
          </ul>
          <p className="source">{t("su.source")}</p>
        </div>
        <div className="cells" ref={ref} aria-hidden="true">
          {squares.map((part, i) => (
            <i key={i} className={picked === null || picked === part ? undefined : "dim"} style={{ "--c": parts[part].colour } as React.CSSProperties} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Carbon() {
  const { t, lang } = useSite();
  const [kwp, setKwp] = useState(5);
  // 1,200 kWh a year from each kWp; 0.740 t CO2 for each MWh.
  const tonnes = (kwp * 1200 * 0.74) / 1000;
  return (
    <section className="carbon wrap">
      <h2 key={t("su.co2")} data-reveal="lines">{t("su.co2")}</h2>
      <label htmlFor="co2">
        {t("su.co2size")}: <strong>{kwp} kWp</strong>
      </label>
      <input id="co2" type="range" min={3} max={100} value={kwp} onChange={(e) => setKwp(Number(e.target.value))} />
      <p className="figure" aria-live="polite">
        <strong>{number(tonnes, lang, 1)}</strong> <span>{t("su.co2unit")}</span>
      </p>
      <p className="source">
        {t("su.co2note")}
      </p>
    </section>
  );
}

export function Sustainability() {
  const { t, href } = useSite();
  const line = useProgress<HTMLOListElement>((p, list) => list.style.setProperty("--p", p.toFixed(4)), "top 75%", "bottom 55%");
  return (
    <>
      <PageHero title={t("nav.sustainability")} lead={t("page.sustainability")} picture="recycle" />
      <Made />
      <p className="wrap">
        <a className="button" href={`${href("energy")}#esg`}>
          {t("v.esg.link")}
        </a>
      </p>
      <section className="life wrap">
        <h2 key={t("su.end")} data-reveal="lines">{t("su.end")}</h2>
        <ol ref={line}>
          {[1, 2, 3, 4].map((n) => (
            <li key={n}>
              <h3>{t(`su.e${n}` as Key)}</h3>
              <p>{t(`su.e${n}p` as Key)}</p>
            </li>
          ))}
        </ol>
        <p className="partner" data-reveal="rise">
          {t("su.partner")}
        </p>
      </section>
      <Carbon />
      <End />
    </>
  );
}

export function Contact() {
  const { t } = useSite();
  const rows: [Key, string][] = [
    ["foot.whatsapp", settings.whatsapp],
    ["foot.email", settings.email],
    ["foot.address", settings.address],
  ];
  return (
    <>
      <PageHero title={t("nav.contact")} lead={t("page.contact")} />
      <section className="reach wrap" id="enquiry">
        <div>
          <h2>{t("c.reach")}</h2>
          <dl data-reveal="rise">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{t(label)}</dt>
                <dd>{value || t("foot.soon")}</dd>
              </div>
            ))}
          </dl>
          <p>{t("ab.areaText")}</p>
          <WhatsApp about="residential" />
        </div>
        <div>
          <h2>{t("c.form")}</h2>
          <Enquiry />
        </div>
      </section>
    </>
  );
}
