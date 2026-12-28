// The staff frame: the same look as the customer app, with each role's screens.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bell, Box, CalendarDays, FileText, LayoutGrid, LogOut, Menu, Settings as Gear, UserCog, Users, X } from "lucide-react";
import { useApp, type Key } from "../ctx";
import { Logo, Mark } from "../../Logo";
import { Switches } from "../main";
import { StaffContext } from "./ctx";
import { access, type Screen } from "./store";
import { useData } from "./useData";
import { client, Problem } from "./server";
import Today from "./Today";
import Customers from "./Customers";
import Quotes from "./Quotes";
import Bookings from "./Bookings";
import Alerts from "./Alerts";
import Team from "./Team";
import StaffSettings from "./Settings";
import Factory from "../screens/Factory";

const icons = { today: LayoutGrid, customers: Users, quotes: FileText, bookings: CalendarDays, alerts: Bell, factory: Box, team: UserCog, settings: Gear };

const hashScreen = () => {
  const [, name, arg, extra] = location.hash.split("/");
  return { screen: name as Screen, arg, extra };
};

export default function StaffShell({ id, onSignOut }: { id: string; onSignOut: () => void }) {
  const { t, day } = useApp();
  const { data, today, actions, offline } = useData(id);
  const me = data?.team.find((s) => s.id === id);
  const [problem, setProblem] = useState<Key | null>(null);
  const [at, setAt] = useState(hashScreen);
  const [more, setMore] = useState(false);
  const moved = useRef(false);

  useEffect(() => {
    const go = () => {
      moved.current = true;
      setAt(hashScreen());
      setMore(false);
    };
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  // Removed by an owner, perhaps in another tab or on another device.
  useEffect(() => {
    if (data && !me) onSignOut();
  }, [data, me, onSignOut]);
  useEffect(() => setProblem(null), [at]);

  async function run<T>(work: () => Promise<T>) {
    setProblem(null);
    try {
      return await work();
    } catch (error) {
      const code = error instanceof Problem ? error.message : "";
      setProblem(code === "taken" ? "sf.e.taken" : code === "email" ? "sf.e.email" : code === "input" ? "sf.e.input" : "sf.e.save");
    }
  }

  // An address for a screen this role may not open shows the first one instead.
  const screen: Screen = me && access[me.role].includes(at.screen) ? at.screen : "today";
  const name = (s: Screen): Key => (me?.role === "installer" && s === "bookings" ? "sf.myJobs" : (`sf.nav.${s}` as Key));
  const title = t(name(screen));

  useLayoutEffect(() => {
    scrollTo(0, 0);
    if (moved.current) document.getElementById("main")?.focus({ preventScroll: true });
  }, [screen, at.arg]);
  useEffect(() => {
    document.title = `${title} | i-Solar`;
  }, [title]);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [more]);

  if (!data || !me)
    return (
      <p className="loading" role="status">
        <Mark />
        <span className={offline ? "" : "sr"}>{t(offline ? "sf.e.offline" : "x.loading")}</span>
      </p>
    );
  const open = access[me.role];
  const badge: Partial<Record<Screen, number>> = {
    quotes: data.allQuotes.filter((q) => q.status === "new").length,
    alerts: data.allAlerts.filter((a) => !a.handled).length,
  };
  const link = (s: Screen) => {
    const Icon = icons[s];
    return (
      <a key={s} href={`#/${s}`} aria-current={screen === s ? "page" : undefined}>
        <Icon size={21} aria-hidden="true" />
        <span>{t(name(s))}</span>
        {badge[s] ? <b aria-label={t("sf.waiting", { n: badge[s]! })}>{badge[s]}</b> : null}
      </a>
    );
  };
  // Up to five fit along the bottom of a phone.
  const tabs = open.length > 5 ? open.slice(0, 4) : open;
  // What waits behind "More" is counted on its button.
  const behind = open.slice(tabs.length).reduce((n, s) => n + (badge[s] ?? 0), 0);

  return (
    <StaffContext.Provider value={{ me, data, today, actions, run }}>
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById("main")!.focus())}>
        {t("x.skip")}
      </a>
      <div className="shell">
        <aside className="side">
          <a className="side-logo" href="#/today">
            <Logo />
          </a>
          <nav aria-label={t("x.menu")}>{open.map(link)}</nav>
          <button type="button" className="side-out" onClick={onSignOut}>
            <LogOut size={18} aria-hidden="true" />
            {t("st.signOut")}
          </button>
          {!client && <p className="side-note">{t("x.demo")}</p>}
        </aside>
        <div className="body">
          <header className="top staff">
            <a className="top-logo" href="#/today" aria-label={t("sf.nav.today")}>
              <Mark />
            </a>
            <p className="who">
              <strong>{me.name}</strong>
              <span>
                {t(`sf.role.${me.role}`)}
                {!client && ` · ${t("x.sample")}`}
              </span>
            </p>
            <Switches />
            <button type="button" className="icon-button out" aria-label={t("st.signOut")} onClick={onSignOut}>
              <LogOut size={20} />
            </button>
          </header>
          <main id="main" tabIndex={-1} key={screen + (at.arg ?? "") + (at.extra ?? "")}>
            <div className="title">
              <h1>{title}</h1>
              <p>{day(today, { weekday: "long", day: "numeric", month: "long" })}</p>
            </div>
            {(problem || offline) && (
              <p className="problem" role="alert">
                {t(problem ?? "sf.e.offline")}
              </p>
            )}
            {screen === "today" && <Today />}
            {screen === "customers" && <Customers open={at.arg} view={at.extra} />}
            {screen === "quotes" && <Quotes />}
            {screen === "bookings" && <Bookings forCustomer={at.arg} alertId={at.extra} />}
            {screen === "alerts" && <Alerts />}
            {screen === "team" && <Team />}
            {screen === "factory" && <Factory staff />}
            {screen === "settings" && <StaffSettings onSignOut={onSignOut} />}
          </main>
        </div>
        <nav className="tabs" aria-label={t("x.menu")}>
          {tabs.map(link)}
          {open.length > 5 && (
            <button type="button" aria-expanded={more} aria-controls="more" onClick={() => setMore(!more)}>
              {more ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
              <span>{t("x.more")}</span>
              {behind > 0 && <b aria-label={t("sf.waiting", { n: behind })}>{behind}</b>}
            </button>
          )}
        </nav>
        {more && (
          <div className="more" id="more">
            <button type="button" className="shade" aria-label={t("x.close")} onClick={() => setMore(false)} />
            <nav aria-label={t("x.more")} onClick={(e) => (e.target as Element).closest("a") && setMore(false)}>
              {open.slice(4).map(link)}
            </nav>
          </div>
        )}
      </div>
    </StaffContext.Provider>
  );
}
