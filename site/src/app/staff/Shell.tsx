// The staff frame: the same look as the customer app, with each role's screens.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bell, Box, CalendarDays, Clock, FileText, LayoutGrid, LogOut, Settings as Gear, UserCog, Users, Wrench } from "lucide-react";
import { useApp, type Key } from "../ctx";
import { Logo, Mark } from "../../Logo";
import { Switches } from "../main";
import { AccountMenu } from "../account";
import { StaffContext } from "./ctx";
import { access, type Screen } from "./store";
import { useData } from "./useData";
import { client, Problem } from "./server";
import Today from "./Today";
import Attendance from "./Attendance";
import Customers from "./Customers";
import Quotes from "./Quotes";
import Bookings from "./Bookings";
import Alerts from "./Alerts";
import Team from "./Team";
import StaffSettings from "./Settings";
import Factory from "../screens/Factory";

const icons = { today: LayoutGrid, attendance: Clock, customers: Users, quotes: FileText, bookings: CalendarDays, alerts: Bell, factory: Box, team: UserCog, settings: Gear };

// Five places at most. Settings is under the account button.
const groups: { name: Key; icon: typeof LayoutGrid; pages: Screen[] }[] = [
  { name: "sf.nav.today", icon: LayoutGrid, pages: ["today"] },
  { name: "sf.nav.attendance", icon: Clock, pages: ["attendance"] },
  { name: "sf.group.customers", icon: Users, pages: ["customers", "quotes", "bookings"] },
  { name: "sf.group.systems", icon: Wrench, pages: ["alerts", "factory"] },
  { name: "sf.nav.team", icon: UserCog, pages: ["team"] },
];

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
  const moved = useRef(false);

  useEffect(() => {
    const go = () => {
      moved.current = true;
      setAt(hashScreen());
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
  // A place with one page for this role is named after that page.
  const places = groups
    .map((g) => ({ ...g, pages: g.pages.filter((p) => open.includes(p)) }))
    .filter((g) => g.pages.length)
    .map((g) => (g.pages.length > 1 ? g : { ...g, name: name(g.pages[0]), icon: icons[g.pages[0]] }));
  const group = places.find((g) => g.pages.includes(screen));
  const link = (g: (typeof places)[number]) => {
    const Icon = g.icon;
    const waiting = g.pages.reduce((n, p) => n + (badge[p] ?? 0), 0);
    return (
      <a key={g.name} href={`#/${g.pages[0]}`} aria-current={g === group ? "page" : undefined}>
        <Icon size={21} aria-hidden="true" />
        <span>{t(g.name)}</span>
        {waiting ? <b aria-label={t("sf.waiting", { n: waiting })}>{waiting}</b> : null}
      </a>
    );
  };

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
          <nav aria-label={t("x.menu")}>{places.map(link)}</nav>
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
              </span>
            </p>
            <Switches />
            <AccountMenu name={me.name} role={t(`sf.role.${me.role}`)} settings="#/settings" onSignOut={onSignOut} />
          </header>
          <main id="main" tabIndex={-1} key={screen + (at.arg ?? "") + (at.extra ?? "")}>
            <div className="title">
              <h1>{title}</h1>
              <p>{day(today, { weekday: "long", day: "numeric", month: "long" })}</p>
            </div>
            {!client && <p className="sample-banner">{t("x.figures")}</p>}
            {group && group.pages.length > 1 && (
              <nav className="sub" aria-label={t(group.name)}>
                {group.pages.map((p) => (
                  <a key={p} href={`#/${p}`} aria-current={p === screen ? "page" : undefined}>
                    {t(name(p))}
                    {badge[p] ? ` (${badge[p]})` : ""}
                  </a>
                ))}
              </nav>
            )}
            {(problem || offline) && (
              <p className="problem" role="alert">
                {t(problem ?? "sf.e.offline")}
              </p>
            )}
            {screen === "today" && <Today />}
            {screen === "attendance" && <Attendance />}
            {screen === "customers" && <Customers open={at.arg} view={at.extra} />}
            {screen === "quotes" && <Quotes />}
            {screen === "bookings" && <Bookings forCustomer={at.arg} alertId={at.extra} />}
            {screen === "alerts" && <Alerts />}
            {screen === "team" && <Team />}
            {screen === "factory" && <Factory />}
            {screen === "settings" && <StaffSettings onSignOut={onSignOut} />}
          </main>
        </div>
        <nav className="tabs" aria-label={t("x.menu")}>
          {places.map(link)}
        </nav>
      </div>
    </StaffContext.Provider>
  );
}
