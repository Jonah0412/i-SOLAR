// The rest of the home page, one section at a time.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BatteryCharging, ChevronDown, PlugZap, Sun } from "lucide-react";
import { useSite, type Key } from "../i18n";
import { money } from "../format";
import { route } from "../routes";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { moving, useCount, useProgress } from "./scroll";
import { irec, sen } from "../irec";

// A statement that fills in word by word, then the four reasons behind it.
export function Say() {
  const { t, lang } = useSite();
  const text = t("h.say");
  const parts = lang === "zh" ? [...text] : text.split(" ").map((w) => w + " ");
  const ref = useProgress<HTMLParagraphElement>(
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
    ["home.quality", "home.qualityText"],
    ["home.turnkey", "home.turnkeyText"],
    ["home.care", "home.careText"],
  ];
  return (
    <section className="say-x">
      <div className="wrap">
        <h2>{t("home.why")}</h2>
        <p className="statement" ref={ref}>
          {parts.map((word, i) => (
            <span key={i}>{word}</span>
          ))}
        </p>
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
    ["solutions-company", "nav.solCompany", "home.solCompanyText", "shop"],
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
              <em>{t("h.illus")}</em>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

// I-REC: the price for each kWh, with where it comes from.
export function Irec() {
  const { t, app } = useSite();
  return (
    <section className="irec-x wrap">
      <div className="irec-box">
        <div>
          <h2 key={t("h.irec.title")} data-reveal="lines">{t("h.irec.title")}</h2>
          <p data-reveal="rise">{t("h.irec.text")}</p>
          <a className="button" href={app}>
            {t("h.irec.open")}
          </a>
        </div>
        <div className="irec-figure">
          <p>
            <strong>{sen(irec.perKwh, 3)}</strong> {t("h.irec.unit")}
          </p>
          <small>{t("h.irec.source")}</small>
        </div>
      </div>
    </section>
  );
}

// EMS 3D: a still of the sample plant, swapped for the live view when asked for.
// The live view is a large file, so nobody downloads it just by reading the page.
export function Plant() {
  const { t, href, asset } = useSite();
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
  return (
    <section className="plant-x wrap">
      <div className="head">
        <h2 key={t("h.d3.title")} data-reveal="lines">{t("h.d3.title")}</h2>
        <p data-reveal="rise">{t("h.d3.text")}</p>
        <a className="button" href={`${href("quote")}?type=company&ems=1`}>
          {t("pr.ems.quote")}
        </a>
      </div>
      <figure>
        {open ? (
          <iframe ref={frame} title="EMS 3D" src={`${page}#embed-light`} style={height ? { height } : undefined} />
        ) : (
          <button type="button" className="still" ref={still} onClick={() => swap(true)}>
            <img src={asset("img/plant-1520.webp")} srcSet={`${asset("img/plant-760.webp")} 760w, ${asset("img/plant-1520.webp")} 1520w`} sizes="(max-width: 1200px) 100vw, 1200px" width="1520" height="930" alt={t("h.d3.alt")} loading="lazy" />
            <span className="button primary">{t("h.d3.open")}</span>
          </button>
        )}
        <figcaption>
          <span>{t("h.d3.note")}</span>
          {open && (
            <button type="button" ref={shut} onClick={() => swap(false)}>
              {t("h.d3.close")}
            </button>
          )}
          {/* Full screen in place, so there is no third address to remember.
              iPhones cannot do this for a frame, so they are not offered it. */}
          {open && document.fullscreenEnabled && (
            <button type="button" onClick={() => frame.current?.requestFullscreen()}>
              {t("h.d3.full")}
            </button>
          )}
        </figcaption>
      </figure>
    </section>
  );
}

// The seven steps move sideways while the page scrolls down.
export function Steps() {
  const { t, href } = useSite();
  const track = useRef<HTMLOListElement>(null);
  const ref = useProgress<HTMLElement>((p, box) => {
    const list = track.current!;
    const travel = Math.max(0, list.scrollWidth - list.parentElement!.clientWidth);
    list.style.transform = travel ? `translate3d(${-p * travel}px,0,0)` : "";
    box.style.setProperty("--p", p.toFixed(4));
  });
  // The box is as tall as the sideways journey is long.
  useLayoutEffect(() => {
    const size = () => {
      const list = track.current!;
      const travel = moving() && innerWidth >= 860 ? list.scrollWidth - list.parentElement!.clientWidth : 0;
      ref.current!.style.height = travel > 0 ? `${innerHeight + travel}px` : "";
      if (!travel) list.style.transform = "";
      // The page just changed height: measure the scroll positions again.
      ScrollTrigger.refresh();
    };
    size();
    addEventListener("resize", size);
    return () => removeEventListener("resize", size);
  }, []);
  return (
    <section className="steps-x" ref={ref}>
      <div className="stage">
        <div className="wrap head">
          <h2>{t("h.steps.title")}</h2>
          <p>{t("h.steps.lead")}</p>
        </div>
        <div className="rail wrap" aria-hidden="true">
          <Sun size={26} />
        </div>
        <div className="view">
          <ol ref={track}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <li key={n}>
                <b>{n}</b>
                <h3>{t(`h.s${n}` as Key)}</h3>
                <p>{t(`h.s${n}p` as Key)}</p>
              </li>
            ))}
          </ol>
        </div>
        <p className="wrap">
          <a className="button" href={href("how")}>
            {t(route("how").title)}
          </a>
        </p>
      </div>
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

export function Products({ business }: { business?: boolean }) {
  const { t } = useSite();
  const rows = [
    [Sun, "h.pv", "h.pvp"],
    [BatteryCharging, "h.bat", "h.batp"],
    [PlugZap, "h.ev", business ? "h.evpBiz" : "h.evp"],
  ] as const;
  return (
    <section className="products-x wrap">
      <h2 key={t("h.products")} data-reveal="lines">{t("h.products")}</h2>
      <ul data-reveal="rise">
        {rows.map(([Icon, name, body]) => (
          <li key={name}>
            <Icon size={30} aria-hidden="true" />
            <h3>{t(name)}</h3>
            <p>{t(body)}</p>
            <span>{t("h.brand")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function People() {
  const { t, href } = useSite();
  return (
    <section className="people-x wrap">
      <figure data-reveal="rise">
        <blockquote>{t("h.founder.quote")}</blockquote>
        <figcaption>
          {t("h.founder.role")} <em>{t("h.founder.draft")}</em>
        </figcaption>
      </figure>
      <div data-reveal="rise">
        <h2>{t("h.green")}</h2>
        <p>{t("h.greenText")}</p>
        <a className="button" href={href("sustainability")}>
          {t("nav.sustainability")}
        </a>
      </div>
    </section>
  );
}

export function Questions() {
  const { t, href } = useSite();
  return (
    <section className="faq-x wrap">
      <div>
        <h2 key={t("h.faq")} data-reveal="lines">{t("h.faq")}</h2>
        <a className="button" href={href("faq")}>
          {t("h.moreFaq")}
        </a>
      </div>
      <div data-reveal="rise">
        {[1, 2, 3, 4].map((n) => (
          <details key={n} name="faq">
            <summary>
              {t(`h.q${n}` as Key)}
              <ChevronDown size={20} aria-hidden="true" />
            </summary>
            <p>{t(`h.a${n}` as Key)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function End({ title, to }: { title?: string; to?: string }) {
  const { t, href, asset } = useSite();
  const ref = useProgress<HTMLElement>((p, box) => box.style.setProperty("--p", p.toFixed(4)), "top bottom", "bottom bottom");
  return (
    <section className="end-x" ref={ref}>
      <div className="wrap">
        <h2 key={title ?? t("h.end")} data-reveal="lines">{title ?? t("h.end")}</h2>
        <p data-reveal="rise">{t("home.readyText")}</p>
        <a className="button on-accent" href={to ?? href("quote")}>
          {t("cta.book")}
        </a>
      </div>
      <div className="picture">
        <img src={asset("img/crew-2000.webp")} srcSet={`${asset("img/crew-1100.webp")} 1100w, ${asset("img/crew-2000.webp")} 2000w`} sizes="100vw" alt="" loading="lazy" />
        <em>{t("h.illus")}</em>
      </div>
    </section>
  );
}
