import React from "react";
import site from "../content/site.json";
import { useSite } from "./i18n";
import { menu } from "./routes";
import { Languages } from "./Header";
import { Logo } from "./Logo";

export default function Footer() {
  const { t, href, app } = useSite();
  const contact = [
    ["foot.whatsapp", site.whatsapp],
    ["foot.email", site.email],
    ["foot.address", site.address],
  ] as const;
  const links = menu.flatMap((e) => (e.to ? [{ label: e.label, to: e.to }] : e.items!.filter((i) => !i.hash)));
  return (
    <footer className="site-foot">
      <div className="wrap foot-grid">
        <div className="foot-brand">
          <a className="home-link" href={href("home")}>
            <Logo />
          </a>
          <p>{t("foot.line")}</p>
          <p className="quiet">
            {t("foot.area")}
            <br />
            {t("foot.seda")}
          </p>
        </div>
        <nav aria-label={t("foot.explore")}>
          <h2>{t("foot.explore")}</h2>
          <ul className="two">
            {links.map((l) => (
              <li key={l.label}>
                <a href={href(l.to)}>{t(l.label)}</a>
              </li>
            ))}
            <li>
              <a href={app}>{t("nav.login")}</a>
            </li>
          </ul>
        </nav>
        <div>
          <h2>{t("foot.contact")}</h2>
          <dl>
            {contact.map(([label, value]) => (
              <div key={label}>
                <dt>{t(label)}</dt>
                <dd>{value || <span className="soon">{t("foot.soon")}</span>}</dd>
              </div>
            ))}
          </dl>
          <Languages />
        </div>
      </div>
      {/* The name, as wide as the page. */}
      <div className="wrap giant" aria-hidden="true" data-reveal="rise">
        <Logo />
      </div>
      <div className="wrap foot-end">
        <p>{t("foot.illustration")}</p>
        <p>
          <a href={href("privacy")}>{t("title.privacy")}</a>
          <a href={href("terms")}>{t("title.terms")}</a>
          <span>© 2026 i-Solar</span>
        </p>
      </div>
    </footer>
  );
}
