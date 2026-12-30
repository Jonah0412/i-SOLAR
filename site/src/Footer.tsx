import React, { useEffect, useState } from "react";
import site from "../content/site.json";
import { useSite } from "./i18n";
import type { RouteId, StaticId } from "./routes";
import type { Key } from "./i18n";
import Scene from "./Scene";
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

// The few places people go from the foot of a page; the menu holds the rest.
const quick: [Key, StaticId][] = [
  ["nav.solar", "solutions"],
  ["nav.calculator", "calculator"],
  ["nav.pricing", "pricing"],
  ["nav.energy", "energy"],
  ["nav.green", "green"],
  ["nav.products", "products"],
  ["nav.projects", "projects"],
  ["nav.about", "about"],
  ["nav.faq", "faq"],
  ["nav.contact", "contact"],
];
// A page about one kind of building asks for that kind.
const kinds: Partial<Record<RouteId, string>> = { "solutions-home": "home", "solutions-company": "company", "solutions-factory": "factory" };

export default function Footer() {
  const { t, href, app, page } = useSite();
  const contact = [
    ["foot.whatsapp", site.whatsapp],
    ["foot.email", site.email],
    ["foot.address", site.address],
    // Hidden until site.json has them.
    ...(site.hours ? ([["foot.hours", site.hours]] as const) : []),
  ] as const;
  const kind = page ? kinds[page] : undefined;
  return (
    <footer className="site-foot">
      <div className="foot-sky">
        <div className="wrap foot-top">
          {/* The quote page is the roof check itself, so it is not asked for twice. */}
          {page !== "quote" && (
            <div className="foot-ask">
              <h2>{t("h.end")}</h2>
              <p>{t("home.readyText")}</p>
              <a className="button primary" href={kind ? `${href("quote")}?type=${kind}` : href("quote")}>
                {t("cta.book")}
              </a>
            </div>
          )}
          <nav aria-label={t("foot.explore")}>
            <ul>
              {quick.map(([label, to]) => (
                <li key={to}>
                  <a href={href(to)}>{t(label)}</a>
                </li>
              ))}
              <li>
                <a href={app}>{t("nav.login")}</a>
              </li>
            </ul>
          </nav>
        </div>
        <Scene />
      </div>
      <div className="foot-ground">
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
          <Newsletter />
        </div>
        <div className="wrap foot-end">
          <p>{t("foot.illustration")}</p>
          <p>
            <a href={href("privacy")}>{t("title.privacy")}</a>
            <a href={href("terms")}>{t("title.terms")}</a>
            <span>© 2026 i-Solar</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
