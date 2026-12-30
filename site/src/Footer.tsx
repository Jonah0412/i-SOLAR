import React, { useEffect, useState } from "react";
import site from "../content/site.json";
import { useSite } from "./i18n";
import { menu } from "./routes";
import { Languages } from "./Header";
import { Logo } from "./Logo";

function Newsletter() {
  const { t, href, lang } = useSite();
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<"nl.e.email" | "nl.e.consent" | null>(null);
  const [done, setDone] = useState(false);
  // Off until the page runs, so an address never lands in the address bar.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("nl.e.email");
    if (!agreed) return setError("nl.e.consent");
    const entry = { email: email.trim(), lang, newsletter: true };
    if (site.sheet) fetch(site.sheet, { method: "POST", mode: "no-cors", body: JSON.stringify(entry) }).catch(() => {});
    else {
      try {
        const list = JSON.parse(localStorage.getItem("isolar.newsletter") ?? "[]");
        localStorage.setItem("isolar.newsletter", JSON.stringify([entry, ...list].slice(0, 20)));
      } catch {
        // Storage blocked: there is nothing to keep it in.
      }
    }
    setError(null);
    setDone(true);
  }

  return (
    <form className="news" noValidate onSubmit={send} aria-labelledby="news-title">
      <h2 id="news-title">{t("nl.title")}</h2>
      {done ? (
        <p role="status">{t(site.sheet ? "nl.done" : "nl.demo")}</p>
      ) : (
        <>
          <div className="line">
            <input type="email" name="email" autoComplete="email" aria-label={t("nl.email")} placeholder={t("nl.email")} value={email} onChange={(e) => (setEmail(e.target.value), setError(null))} aria-invalid={error === "nl.e.email" || undefined} />
            <button className="button" type="submit" disabled={!live}>
              {t("nl.send")}
            </button>
          </div>
          <label className="agree">
            <input type="checkbox" name="agree" checked={agreed} onChange={(e) => (setAgreed(e.target.checked), setError(null))} />
            <span>
              {t("nl.consent")}
              {lang === "zh" ? "" : " "}
              <a href={href("privacy")}>{t("title.privacy")}</a>
              {lang === "zh" ? "。" : "."}
            </span>
          </label>
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
        </>
      )}
    </form>
  );
}

export default function Footer() {
  const { t, href, app } = useSite();
  const contact = [
    ["foot.whatsapp", site.whatsapp],
    ["foot.email", site.email],
    ["foot.address", site.address],
    // Hidden until site.json has them.
    ...(site.hours ? ([["foot.hours", site.hours]] as const) : []),
  ] as const;
  // A group's "Overview" is named after its group here, where the group is not shown.
  const links = menu.flatMap((e) => (e.to ? [{ label: e.label, to: e.to }] : e.items!.filter((i) => !i.hash).map((i) => ({ label: i.label === "nav.allSolutions" ? e.label : i.label, to: i.to }))));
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
      <div className="wrap">
        <Newsletter />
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
