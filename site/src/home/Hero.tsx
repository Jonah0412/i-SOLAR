// The opening screen: a very large headline with the house standing in front
// of it. Scrolling brings the house forward.
import React, { useLayoutEffect } from "react";
import gsap from "gsap";
import { useSite } from "../i18n";
import { moving, useProgress } from "./scroll";

export function House({ time, sizes = "100vw", lazy }: { time: "day" | "night"; sizes?: string; lazy?: boolean }) {
  const { asset } = useSite();
  return (
    <img
      className={`house ${time}`}
      src={asset(`img/house-${time}-1100.webp`)}
      srcSet={`${asset(`img/house-${time}-1100.webp`)} 1100w, ${asset(`img/house-${time}-2200.webp`)} 2200w`}
      sizes={sizes}
      width={2200}
      height={1035}
      alt=""
      loading={lazy ? "lazy" : undefined}
    />
  );
}

export default function Hero() {
  const { t, href, asset, lang } = useSite();
  const ref = useProgress<HTMLElement>((p, box) => box.style.setProperty("--p", p.toFixed(4)));

  // The headline arrives letter by letter; Chinese arrives as it is.
  useLayoutEffect(() => {
    if (!moving()) return;
    const wait = document.documentElement.classList.contains("boot") ? 0.75 : 0.1;
    const context = gsap.context(() => {
      gsap.from(".letter", { yPercent: 105, duration: 1, ease: "power4.out", stagger: 0.018, delay: wait });
      gsap.from(".hero-rise", { yPercent: 14, autoAlpha: 0, duration: 1.3, ease: "power3.out", delay: wait + 0.15 });
      gsap.from(".hero-card > *", { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.09, ease: "power3.out", delay: wait + 0.55 });
    }, ref);
    return () => context.revert();
  }, []);

  const title = t("home.title");
  const words = lang === "zh" ? [title] : title.split(" ");
  return (
    <section className="hero-x" ref={ref}>
      <div className="stage">
        <div className="sky" />
        <h1 aria-label={title}>
          {words.map((word, i) => (
            <React.Fragment key={i}>
              <span className="word" aria-hidden="true">
                {lang === "zh" ? <span className="letter">{word}</span> : [...word].map((c, j) => <span className="letter" key={j}>{c}</span>)}
              </span>{" "}
            </React.Fragment>
          ))}
        </h1>
        <div className="scene">
          <p className="tag">{t("h.illus")}</p>
          <div className="hero-house">
            <div className="hero-rise">
              <House time="day" />
              <House time="night" lazy />
              {/* A band of light that crosses the house now and then. */}
              <span className="sweep" style={{ maskImage: `url(${asset("img/house-day-1100.webp")})`, WebkitMaskImage: `url(${asset("img/house-day-1100.webp")})` }} />
            </div>
          </div>
        </div>
        <div className="hero-card">
          <p>{t("home.lead")}</p>
          <div className="actions">
            <a className="button primary" href={href("quote")}>
              {t("cta.assess")}
            </a>
            <a className="button" href={href("home", "calculator")}>
              {t("cta.savings")}
            </a>
          </div>
          <p className="small">{t("home.area")}</p>
        </div>
      </div>
    </section>
  );
}
