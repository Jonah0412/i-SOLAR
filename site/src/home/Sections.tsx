// The rest of the home page, one section at a time.
import React, { useState } from "react";
import { useSite, type Key } from "../i18n";
import { money } from "../format";
import { route } from "../routes";
import { useCount, useProgress } from "./scroll";

// Why i-Solar: a claim that fills in word by word, then the four reasons behind it.
export function Say() {
  const { t, lang } = useSite();
  const text = t("home.why");
  const parts = lang === "zh" ? [...text] : text.split(" ").map((w) => w + " ");
  const ref = useProgress<HTMLHeadingElement>(
    (p, box) => {
      const words = box.children;
      const upto = p * (words.length + 1);
      for (let i = 0; i < words.length; i++) (words[i] as HTMLElement).style.opacity = String(Math.min(1, Math.max(0.16, upto - i)));
    },
    "top 82%",
    "bottom 45%",
  );
  const why: [Key, Key][] = [
    ["home.safety", "home.safetyText"],
    ["home.honest", "home.honestText"],
    ["home.quality", "home.qualityText"],
    ["home.care", "home.careText"],
  ];
  return (
    <section className="say-x">
      <div className="wrap">
        <h2 className="statement" ref={ref}>
          {parts.map((word, i) => (
            <span key={i}>{word}</span>
          ))}
        </h2>
        <p className="sub">{t("h.say")}</p>
        <ul data-reveal="rise">
          {why.map(([title, body]) => (
            <li key={title}>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Three tall pictures; the one being looked at opens wider.
export function Kinds() {
  const { t, href, asset } = useSite();
  const [open, setOpen] = useState(0);
  const kinds = [
    ["solutions-home", "nav.solHome", "home.solHomeText", "home"],
    ["solutions-company", "nav.solCompany", "home.solCompanyText", "office"],
    ["solutions-factory", "nav.solFactory", "home.solFactoryText", "factory"],
  ] as const;
  return (
    <section className="kinds-x wrap">
      <h2 key={t("v.solar.h")} data-reveal="lines">{t("v.solar.h")}</h2>
      <p className="lead" data-reveal="rise">{t("v.solar.text")}</p>
      <ul data-reveal="rise">
        {kinds.map(([id, title, text, picture], i) => (
          <li key={id} className={i === open ? "open" : undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}>
            <a href={href(id)} onFocus={() => setOpen(i)}>
              <img
                src={asset(`img/${picture}-900.webp`)}
                srcSet={`${asset(`img/${picture}-560.webp`)} 560w, ${asset(`img/${picture}-900.webp`)} 900w`}
                sizes="(max-width: 859px) 100vw, 50vw"
                alt=""
                loading="lazy"
              />
              <span className="words">
                <strong>{t(title)}</strong>
                <span className="more-text">{t(text)}</span>
                <span className="go">{t("h.kinds.open")}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The seven steps by name; what happens in each is on "How it is built". */
export function HowShort() {
  const { t, href } = useSite();
  return (
    <section className="how-x wrap">
      <h2 key={t("h.steps.title")} data-reveal="lines">{t("h.steps.title")}</h2>
      <p className="lead" data-reveal="rise">{t("h.steps.lead")}</p>
      <ol data-reveal="rise">
        {([1, 2, 3, 4, 5, 6, 7] as const).map((n) => (
          <li key={n}>
            <b>{n}</b>
            {t(`h.s${n}`)}
          </li>
        ))}
      </ol>
      <p className="actions">
        <a className="button" href={href("how")}>
          {t(route("how").title)}
        </a>
        <a className="button" href={href("faq")}>
          {t("h.moreFaq")}
        </a>
      </p>
    </section>
  );
}

export function Rebate() {
  const { t } = useSite();
  const format = React.useCallback((v: number) => money(Math.round(v / 50) * 50, 0), []);
  const figure = useCount(3000, format);
  return (
    <section className="rebate-x wrap">
      <div>
        <h2 key={t("h.rebate.title")} data-reveal="lines">{t("h.rebate.title")}</h2>
        <p data-reveal="rise">{t("h.rebate.text")}</p>
      </div>
      <p className="figure">
        <span className="upto">{t("h.rebate.big")}</span>
        <span ref={figure}>RM 3,000</span>
      </p>
      <ol data-reveal="rise">
        {[1, 2].map((n) => (
          <li key={n}>
            <strong>{t(`h.rebate.d${n}` as Key)}</strong>
            <span>{t(`h.rebate.d${n}t` as Key)}</span>
          </li>
        ))}
      </ol>
      <p className="source">{t("h.rebate.source")}</p>
    </section>
  );
}

// Words beside the whole photograph, so both fit one screen and nothing is cut.
export function End({ title, to }: { title?: string; to?: string }) {
  const { t, href, asset } = useSite();
  return (
    <section className="end-x">
      <div className="wrap">
        <div className="say">
          <h2 key={title ?? t("h.end")} data-reveal="lines">{title ?? t("h.end")}</h2>
          <p data-reveal="rise">{t("home.readyText")}</p>
          <a className="button on-accent" href={to ?? href("quote")}>
            {t("cta.book")}
          </a>
        </div>
        <div className="picture" data-reveal="media">
          <img src={asset("img/crew-2000.webp")} srcSet={`${asset("img/crew-1100.webp")} 1100w, ${asset("img/crew-2000.webp")} 2000w`} sizes="(min-width: 860px) 60vw, 100vw" width="2000" height="1125" alt="" loading="lazy" />
        </div>
      </div>
    </section>
  );
}
