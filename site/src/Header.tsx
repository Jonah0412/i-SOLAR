import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu as MenuIcon, Moon, Sun, X } from "lucide-react";
import { languages, remember, useSite } from "./i18n";
import { menu, type Entry } from "./routes";
import { Logo } from "./Logo";

export function Languages() {
  const { lang, page, t, href } = useSite();
  return (
    <div className="languages" role="group" aria-label={t("nav.language")}>
      {languages.map((l) => (
        <a
          key={l.id}
          href={href(page ?? "home", undefined, l.id)}
          hrefLang={l.locale}
          lang={l.locale}
          title={l.name}
          aria-current={l.id === lang ? "true" : undefined}
          onClick={() => remember("lang", l.id)}
        >
          {l.short}
        </a>
      ))}
    </div>
  );
}

function ThemeToggle({ className = "theme" }: { className?: string }) {
  const { t } = useSite();
  // Unknown until the page is running in a browser.
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      const chosen = document.documentElement.dataset.theme;
      setDark(chosen ? chosen === "dark" : system.matches);
    };
    read();
    system.addEventListener("change", read);
    return () => system.removeEventListener("change", read);
  }, []);
  const label = t(dark ? "nav.themeLight" : "nav.themeDark");
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      title={label}
      aria-label={label}
      onClick={() => {
        const next = !dark;
        const apply = () => {
          document.documentElement.dataset.theme = next ? "dark" : "light";
          remember("theme", next ? "dark" : "light");
          setDark(next);
        };
        // Cross-fade the whole page where the browser can.
        if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
        else apply();
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

// A menu entry with its sub-menu. It opens on a click or a key, and also on
// hover for mice; without scripts, hover and focus still open it.
function Dropdown({ entry, open, set }: { entry: Entry; open: boolean; set: (open: boolean) => void }) {
  const { t, href, page } = useSite();
  const id = "sub-" + entry.label.replace(".", "-");
  const hover = useRef(0);
  return (
    <li
      className={"drop" + (open ? " open" : "")}
      onPointerEnter={(e) => e.pointerType === "mouse" && ((hover.current = Date.now()), set(true))}
      onPointerLeave={(e) => e.pointerType === "mouse" && set(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && set(false)}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        set(false);
        e.currentTarget.querySelector("button")!.focus();
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        // A click straight after hovering keeps it open instead of closing it.
        onClick={() => set(Date.now() - hover.current < 400 ? true : !open)}
      >
        {t(entry.label)}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      <ul id={id}>
        {entry.items!.map((i) => (
          <li key={i.label}>
            <a href={href(i.to, i.hash)} aria-current={i.to === page && !i.hash ? "page" : undefined} onClick={() => set(false)}>
              {t(i.label)}
            </a>
          </li>
        ))}
      </ul>
    </li>
  );
}

export default function Header() {
  const { t, href, page, app } = useSite();
  const [drop, setDrop] = useState<string | null>(null),
    [sheet, setSheet] = useState(false),
    [group, setGroup] = useState<string | null>(null),
    [scrolled, setScrolled] = useState(false);
  const panel = useRef<HTMLDivElement>(null),
    opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const scroll = () => setScrolled(scrollY > 8);
    scroll();
    addEventListener("scroll", scroll, { passive: true });
    return () => removeEventListener("scroll", scroll);
  }, []);
  useEffect(() => {
    setSheet(false);
    setDrop(null);
  }, [page]);
  // The phone menu covers the page: keep the keyboard inside it.
  useEffect(() => {
    if (!sheet) return;
    document.documentElement.classList.add("locked");
    const focusable = () => [...panel.current!.querySelectorAll<HTMLElement>("a[href], button")].filter((e) => e.offsetParent);
    focusable()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSheet(false);
        opener.current?.focus();
      }
      if (e.key !== "Tab") return;
      const all = focusable(),
        first = all[0],
        last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
      else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
    };
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      document.documentElement.classList.remove("locked");
    };
  }, [sheet]);

  return (
    <header className={"site-head" + (scrolled ? " scrolled" : "")}>
      <div className="wrap bar">
        <a className="home-link" href={href("home")}>
          <Logo />
        </a>
        <div className="tools">
          <Languages />
          <ThemeToggle />
          <a className="login" href={app}>
            {t("nav.login")}
          </a>
          <a className="button primary head-cta" href={href("quote")}>
            {t("cta.roofShort")}
          </a>
          <button ref={opener} type="button" className="icon-button menu-button" aria-expanded={sheet} aria-controls="sheet" aria-label={t("nav.menu")} onClick={() => setSheet(true)}>
            <MenuIcon size={22} />
          </button>
        </div>
        <nav className="main-nav" aria-label={t("nav.label")}>
          <ul>
            {menu.map((entry) =>
              entry.items ? (
                <Dropdown key={entry.label} entry={entry} open={drop === entry.label} set={(open) => setDrop((now) => (open ? entry.label : now === entry.label ? null : now))} />
              ) : (
                <li key={entry.label}>
                  <a href={href(entry.to!)} aria-current={entry.to === page || (entry.to === "products" && page?.startsWith("product:")) ? "page" : undefined}>
                    {t(entry.label)}
                  </a>
                </li>
              ),
            )}
          </ul>
        </nav>
      </div>

      <div id="sheet" ref={panel} className={"sheet" + (sheet ? " open" : "")} role="dialog" aria-modal="true" aria-label={t("nav.menu")} inert={!sheet} data-lenis-prevent>
        <div className="wrap bar">
          <a className="home-link" href={href("home")} onClick={() => setSheet(false)}>
            <Logo />
          </a>
          <button type="button" className="icon-button" aria-label={t("nav.close")} onClick={() => (setSheet(false), opener.current?.focus())}>
            <X size={22} />
          </button>
        </div>
        <nav className="wrap" aria-label={t("nav.label")}>
          <ul>
            <li>
              <a href={href("home")} aria-current={page === "home" ? "page" : undefined} onClick={() => setSheet(false)}>
                {t("nav.home")}
              </a>
            </li>
            {menu.map((entry) => (
              <li key={entry.label}>
                {entry.items ? (
                  <>
                    <button type="button" aria-expanded={group === entry.label} onClick={() => setGroup(group === entry.label ? null : entry.label)}>
                      {t(entry.label)}
                      <ChevronDown size={20} aria-hidden="true" />
                    </button>
                    <div className={"expand" + (group === entry.label ? " open" : "")} inert={group !== entry.label}>
                      <ul>
                        {entry.items.map((i) => (
                          <li key={i.label}>
                            <a href={href(i.to, i.hash)} onClick={() => setSheet(false)}>
                              {t(i.label)}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                ) : (
                  <a href={href(entry.to!)} onClick={() => setSheet(false)}>
                    {t(entry.label)}
                  </a>
                )}
              </li>
            ))}
          </ul>
          <div className="sheet-actions">
            {/* The narrowest phones have no room for this in the top bar. */}
            <ThemeToggle className="sheet-theme" />
            <a className="button primary" href={href("quote")} onClick={() => setSheet(false)}>
              {t("cta.roof")}
            </a>
            <a className="button" href={app} onClick={() => setSheet(false)}>
              {t("nav.login")}
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
