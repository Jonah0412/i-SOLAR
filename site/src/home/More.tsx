// The short parts of the front page: energy, and the rest of the company.
import React from "react";
import { useSite, type Key } from "../i18n";
import type { StaticId } from "../routes";
import { Tag } from "../inner/blocks";
import { Irec, Plant } from "./Sections";

/** Energy Intelligence: the I-REC price and EMS 3D. */
export function Energy() {
  const { t, href } = useSite();
  return (
    <div className="energy-x">
      <div className="wrap head">
        <h2 key={t("v.ei.h")} data-reveal="lines">{t("v.ei.h")}</h2>
        <p className="lead" data-reveal="rise">{t("m.energy")}</p>
      </div>
      <Irec />
      <Plant />
      <p className="wrap">
        <a className="button" href={href("energy")}>
          {t("v.ei.more")}
        </a>
      </p>
    </div>
  );
}

/** One line each for the rest, so a visitor can pick where to go. */
export function More() {
  const { t, href } = useSite();
  const tiles: [StaticId, Key, Key, React.ComponentProps<typeof Tag>["kind"]][] = [
    ["green", "nav.green", "m.green", "partners"],
    ["player", "nav.player", "m.player", "demo"],
    ["products", "nav.products", "m.products", "sample"],
    ["projects", "nav.projects", "m.projects", "demo"],
  ];
  return (
    <section className="more-x wrap">
      <h2 key={t("m.title")} data-reveal="lines">{t("m.title")}</h2>
      <ul data-reveal="rise">
        {tiles.map(([to, head, text, tag]) => (
          <li key={to}>
            <a href={href(to)}>
              <Tag kind={tag} />
              <strong>{t(head)}</strong>
              <span>{t(text)}</span>
            </a>
          </li>
        ))}
      </ul>
      <p>
        <a href={href("partners")}>{t("m.partner")}</a>
      </p>
    </section>
  );
}
