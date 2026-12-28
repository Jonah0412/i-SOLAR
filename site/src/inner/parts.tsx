// Pieces the inner pages share, in the same style as the home page.
import React, { useLayoutEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSite } from "../i18n";
import { moving, useProgress } from "../home/scroll";

/** Pictures are exported in two widths. */
const widths: Record<string, [number, number]> = {
  "sol-home": [1100, 2200], "sol-company": [1100, 2200], "sol-factory": [1100, 2200], recycle: [1100, 2200],
  roof: [700, 1400], design: [700, 1400], wiring: [700, 1400], handover: [700, 1400], clean: [700, 1400],
  ev: [700, 1400], battery: [700, 1400], staff: [700, 1400], paper: [700, 1400],
  home: [560, 900], shop: [560, 900], factory: [560, 900], crew: [1100, 2000],
};
export type PictureName = keyof typeof widths;

export function Picture({ name, sizes, eager, alt = "" }: { name: PictureName; sizes: string; eager?: boolean; alt?: string }) {
  const { asset } = useSite();
  const [small, large] = widths[name];
  return (
    <img
      src={asset(`img/${name}-${large}.webp`)}
      srcSet={`${asset(`img/${name}-${small}.webp`)} ${small}w, ${asset(`img/${name}-${large}.webp`)} ${large}w`}
      sizes={sizes}
      alt={alt}
      loading={eager ? undefined : "lazy"}
    />
  );
}

/** The top of a page: its picture edge to edge with the headline over it,
    or, without one, the headline alone at full size. */
export function PageHero({ title, lead, picture, children }: { title: string; lead?: string; picture?: PictureName; children?: React.ReactNode }) {
  const { t } = useSite();
  const ref = useProgress<HTMLElement>((p, box) => box.style.setProperty("--p", p.toFixed(4)), "top top", "bottom top");
  return (
    <section className={picture ? "hero-in" : "hero-in plain"} ref={ref}>
      {picture && (
        <div className="shot">
          <Picture name={picture} sizes="100vw" eager />
          <em>{t("h.illus")}</em>
        </div>
      )}
      <div className="wrap words">
        {/* A long word needs a smaller size on a narrow phone. */}
        <h1 key={title} data-reveal="lines" className={title.split(" ").some((word) => word.length > 9) ? "long" : undefined}>
          {title}
        </h1>
        {lead && (
          <p className="lead" data-reveal="rise">
            {lead}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

/** A picture that holds still while the points beside it pass by, changing to
    match the point being read. On a phone each point has its picture above it. */
export function Story({ title, items, numbered, dark }: { title: string; items: { head: string; text: string; picture: PictureName }[]; numbered?: boolean; dark?: boolean }) {
  const { t } = useSite();
  const [on, setOn] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (!moving()) return;
    const triggers = [...list.current!.children].map((item, i) =>
      ScrollTrigger.create({ trigger: item, start: "top 55%", end: "bottom 55%", onToggle: (self) => self.isActive && setOn(i) }),
    );
    return () => triggers.forEach((trigger) => trigger.kill());
  }, [items.length]);
  const List = numbered ? "ol" : "ul";
  return (
    <section className={dark ? "story dark" : "story"}>
      <div className="wrap">
        <h2 key={title} data-reveal="lines">{title}</h2>
        <div className="cols">
          <div className="held" aria-hidden="true">
            {items.map((item, i) => (
              <div key={i} className={i <= on ? "frame on" : "frame"}>
                <Picture name={item.picture} sizes="(min-width: 860px) 46vw, 1px" />
              </div>
            ))}
            <em>{t("h.illus")}</em>
          </div>
          <List ref={list as React.RefObject<HTMLOListElement & HTMLUListElement>}>
            {items.map((item, i) => (
              <li key={i} className={i === on ? "on" : undefined}>
                <figure>
                  <Picture name={item.picture} sizes="(min-width: 860px) 1px, 100vw" />
                  <em>{t("h.illus")}</em>
                </figure>
                {numbered && <b>{i + 1}</b>}
                <h3>{item.head}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </List>
        </div>
      </div>
    </section>
  );
}
