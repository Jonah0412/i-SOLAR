// Where we work: today's area filled in, the next two states drawn as dotted.
import React from "react";
import { useSite } from "../i18n";
import { home, johor, melaka, rest, view } from "../map";

export function Where({ short }: { short?: boolean }) {
  const { t } = useSite();
  return (
    <section className={short ? "where-x short wrap" : "where-x wrap"}>
      <div>
        <h2 key={t("ab.area")} data-reveal="lines">{t("ab.area")}</h2>
        <p data-reveal="rise">{t("wh.line")}</p>
        <ul className="where-key">
          <li>
            <i className="now" />
            {t("wh.now")}
          </li>
          <li>
            <i className="next" />
            {t("wh.next")}
          </li>
        </ul>
      </div>
      <svg className="where-map" viewBox={view} role="img" aria-label={t("wh.line")}>
        <path className="land" d={rest} />
        <path className="next" d={melaka.d} />
        <path className="next" d={johor.d} />
        <path className="now" d={home.d} />
        {/* A ripple from today's area towards the south. */}
        <circle className="pulse" cx={home.at[0]} cy={home.at[1]} r="14" />
        <circle className="pulse late" cx={home.at[0]} cy={home.at[1]} r="14" />
      </svg>
    </section>
  );
}
