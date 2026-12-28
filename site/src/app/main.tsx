// The customer app: its own page, separate from the website.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BarChart3, Bell, Box, FileText, Gauge, LayoutGrid, Leaf, Menu, Moon, PiggyBank, Settings as Gear, Sun, Wrench, X } from "lucide-react";
import "@fontsource-variable/archivo/wdth.css";
import "../site.css";
import "./app.css";
import { AccountContext, AppContext, formats, languages, storage, useApp, type Key, type Lang, type Theme } from "./ctx";
import { source, type Account, type Id } from "./data";
import { Logo, Mark } from "../Logo";
import Login from "./screens/Login";
import Overview from "./screens/Overview";
import Energy from "./screens/Energy";
import Savings from "./screens/Savings";
import { Passport, Report } from "./screens/Passport";
import Maintenance from "./screens/Maintenance";
import Alerts from "./screens/Alerts";
import Settings from "./screens/Settings";
import Factory from "./screens/Factory";
import Ems from "./screens/Ems";
import { EmsForHome, EmsInactive } from "./screens/EmsDoor";
import { teamOf } from "./ems/model";
import { InstallHint } from "./install";
import StaffShell from "./staff/Shell";
import { readState, useDemoData } from "./staff/store";
import { client, signOut as signOutServer } from "./staff/server";

const screens = [
  { id: "overview", name: "nav.overview", icon: LayoutGrid },
  { id: "ems", name: "nav.ems", icon: Gauge },
  { id: "energy", name: "nav.energy", icon: BarChart3 },
  { id: "savings", name: "nav.savings", icon: PiggyBank },
  { id: "maintenance", name: "nav.maintenance", icon: Wrench },
  { id: "passport", name: "nav.passport", icon: FileText },
  { id: "alerts", name: "nav.alerts", icon: Bell },
  { id: "factory", name: "nav.factory", icon: Box },
  { id: "settings", name: "nav.settings", icon: Gear },
] as const;
type Screen = (typeof screens)[number]["id"] | "report";

const hashScreen = () => {
  const [, name, extra] = location.hash.split("/");
  const known = name === "report" || screens.some((s) => s.id === name);
  return { screen: (known ? name : "overview") as Screen, extra };
};

/** Language and light or dark, for the top of the screen. */
export function Switches() {
  const { t, lang, setLang, dark, setTheme } = useApp();
  return (
    <div className="switches">
      <div className="languages" role="group" aria-label={t("st.language")}>
        {languages.map((l) => (
          <button key={l.id} type="button" lang={l.locale} aria-pressed={l.id === lang} title={l.name} onClick={() => setLang(l.id)}>
            {l.short}
          </button>
        ))}
      </div>
      <button type="button" className="icon-button" aria-label={t(dark ? "st.toLight" : "st.toDark")} onClick={() => setTheme(dark ? "light" : "dark")}>
        {dark ? <Sun size={20} /> : <Moon size={20} />}
      </button>
    </div>
  );
}

const MEMBER = "isolar.app.member";

function Shell({ account, onSignOut }: { account: Account; onSignOut: () => void }) {
  const { t, day } = useApp();
  const [at, setAt] = useState(hashScreen);
  const [more, setMore] = useState(false);
  const [read, setRead] = useState<string[]>(() => {
    try {
      return JSON.parse(storage.get(`isolar.app.${account.profile.id}.read`)!) ?? [];
    } catch {
      return [];
    }
  });
  const moved = useRef(false);
  // Which of the account's people is looking. The demo lets this be changed.
  const [memberId, setMemberId] = useState(() => storage.get(MEMBER));
  const team = teamOf(account.profile);
  const member = team.find((m) => m.id === memberId) ?? team.find((m) => m.role === "owner");
  const viewAs = (id: string) => (storage.set(MEMBER, id), setMemberId(id));
  const actor = { name: member?.name ?? account.profile.person ?? account.profile.name, may: member?.role !== "viewer" };
  const unread = account.alerts.filter((a) => !read.includes(a.id)).length;
  const company = account.profile.segment !== "Home";
  // EMS is for company and factory accounts, the plant view for factories.
  const mine = screens.filter((s) => (s.id !== "factory" || account.profile.segment === "Factory") && (s.id !== "ems" || company));
  const screen: Screen = at.screen === "factory" && account.profile.segment !== "Factory" ? "overview" : at.screen;

  useEffect(() => {
    const go = () => {
      moved.current = true;
      setAt(hashScreen());
      setMore(false);
    };
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  useLayoutEffect(() => {
    scrollTo(0, 0);
    // Keyboard and screen reader users start again at the new screen.
    if (moved.current) document.getElementById("main")!.focus({ preventScroll: true });
  }, [screen, at.extra]);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [more]);

  const title = screen === "report" ? t(at.extra === "carbon" ? "rp.carbon" : "rp.monthly") : t(`nav.${screen}` as Key);
  useEffect(() => {
    document.title = `${title} | i-Solar`;
  }, [title]);

  const link = ({ id, name, icon: Icon }: { id: Screen; name: Key; icon: typeof Bell }) => (
    <a key={id} href={`#/${id}`} aria-current={screen === id ? "page" : undefined}>
      <Icon size={21} aria-hidden="true" />
      <span>{t(name)}</span>
      {id === "alerts" && unread > 0 && <b aria-label={t("al.unread", { n: unread })}>{unread}</b>}
    </a>
  );

  return (
    <AccountContext.Provider value={account}>
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById("main")!.focus())}>
        {t("x.skip")}
      </a>
      <div className="shell">
        <aside className="side">
          <a className="side-logo" href="#/overview">
            <Logo />
          </a>
          <nav aria-label={t("x.menu")}>{mine.map(link)}</nav>
          {company && (
            <nav aria-label={t("ov.reports")} className="side-small">
              <a href="#/report/monthly">
                <FileText size={18} aria-hidden="true" />
                <span>{t("rp.monthly")}</span>
              </a>
              <a href="#/report/carbon">
                <Leaf size={18} aria-hidden="true" />
                <span>{t("rp.carbon")}</span>
              </a>
            </nav>
          )}
          <p className="side-note">{t("x.demo")}</p>
        </aside>
        <div className="body">
          <header className="top">
            <a className="top-logo" href="#/overview" aria-label={t("nav.overview")}>
              <Mark />
            </a>
            <p className="who">
              <strong>{account.profile.name}</strong>
              <span>
                {account.profile.place} · {t("x.sample")}
              </span>
            </p>
            <Switches />
            <a className="icon-button bell" href="#/alerts" aria-label={unread ? t("al.unread", { n: unread }) : t("nav.alerts")}>
              <Bell size={21} />
              {unread > 0 && <b aria-hidden="true">{unread}</b>}
            </a>
          </header>
          <main id="main" tabIndex={-1} key={screen + (at.extra ?? "")}>
            <div className="title">
              <h1>{title}</h1>
              <p>{day(account.date, { weekday: "long", day: "numeric", month: "long" })}</p>
            </div>
            {screen === "overview" && <InstallHint />}
            {screen === "overview" && <Overview />}
            {screen === "ems" && !company && <EmsForHome />}
            {screen === "ems" && company && !account.profile.ems && <EmsInactive />}
            {screen === "ems" && company && account.profile.ems && <Ems key={member?.id} actor={actor} viewAs={{ team, value: member?.id ?? "", onChange: viewAs }} />}
            {screen === "energy" && <Energy />}
            {screen === "savings" && <Savings />}
            {screen === "maintenance" && <Maintenance may={actor.may || !company} />}
            {screen === "passport" && <Passport />}
            {screen === "alerts" && <Alerts read={read} onRead={(ids) => (setRead(ids), storage.set(`isolar.app.${account.profile.id}.read`, JSON.stringify(ids)))} />}
            {screen === "settings" && <Settings onSignOut={onSignOut} to={at.extra} member={member} viewAs={viewAs} />}
            {screen === "factory" && <Factory />}
            {screen === "report" && <Report kind={at.extra === "carbon" ? "carbon" : "monthly"} />}
          </main>
        </div>
        <nav className="tabs" aria-label={t("x.menu")}>
          {mine.slice(0, 4).map((s) => link(s.id === "maintenance" ? { ...s, name: "tab.service" } : s))}
          <button type="button" aria-expanded={more} aria-controls="more" onClick={() => setMore(!more)}>
            {more ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
            <span>{t("x.more")}</span>
          </button>
        </nav>
        {more && (
          <div className="more" id="more">
            <button type="button" className="shade" aria-label={t("x.close")} onClick={() => setMore(false)} />
            <nav aria-label={t("x.more")} onClick={(e) => (e.target as Element).closest("a") && setMore(false)}>
              {mine.slice(4).map(link)}
              {company && (
                <>
                  <a href="#/report/monthly">
                    <FileText size={21} aria-hidden="true" />
                    <span>{t("rp.monthly")}</span>
                  </a>
                  <a href="#/report/carbon">
                    <Leaf size={21} aria-hidden="true" />
                    <span>{t("rp.carbon")}</span>
                  </a>
                </>
              )}
            </nav>
          </div>
        )}
      </div>
    </AccountContext.Provider>
  );
}

const ids: Id[] = ["home", "company", "office", "factory"];
// Accounts that staff have made in this browser.
const made = (id: string) => readState().added.find((c) => c.id === id);
const STAFF = "isolar.staff.user";
// Kept for this tab only, so that two people can be signed in on two tabs.
const tab = {
  get: () => {
    try {
      return sessionStorage.getItem(STAFF);
    } catch {
      return null;
    }
  },
  set: (id: string | null) => {
    try {
      if (id) sessionStorage.setItem(STAFF, id);
      else sessionStorage.removeItem(STAFF);
    } catch {
      // Private browsing: signed in until the page is closed.
    }
  },
};

/** An account made before the system is installed has nothing to show yet. */
function Waiting({ id, name, onSignOut }: { id: string; name: string; onSignOut: () => void }) {
  const { t } = useApp();
  // Staff have marked the installation done, but no readings are connected yet.
  const installed = useDemoData().data.customers.find((c) => c.id === id)?.status === "active";
  return (
    <main id="main" className="waiting">
      <Switches />
      <Logo />
      <h1>{t(installed ? "sf.onTitle" : "sf.waitTitle")}</h1>
      <p>
        {name} · {t(installed ? "sf.onText" : "sf.waitText")}
      </p>
      <button type="button" className="button" onClick={onSignOut}>
        {t("st.signOut")}
      </button>
    </main>
  );
}

const given = new URLSearchParams(location.search);

function firstLang(): Lang {
  // English unless a language has been chosen.
  const asked = given.get("lang") ?? storage.get("isolar.lang");
  return languages.some((l) => l.id === asked) ? (asked as Lang) : "en";
}

function Root() {
  const [lang, setLangState] = useState<Lang>(firstLang);
  const [theme, setThemeState] = useState<Theme>(() => (storage.get("isolar.theme") as Theme) || "system");
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const [who, setWho] = useState<string | null>(() => {
    const invite = given.get("invite");
    const saved = storage.get("isolar.app.user");
    // A link for someone else asks them to sign in.
    return saved && (ids.includes(saved as Id) || made(saved)) && (!invite || invite === saved) ? saved : null;
  });
  // With a server the sign-in is kept by its library, and read below.
  // undefined: not looked yet.
  const [staff, setStaff] = useState<string | null | undefined>(() => {
    if (client) return undefined;
    // A customer's invite link opened in a staff tab is for the customer.
    if (given.has("invite") && !given.has("staff")) tab.set(null);
    return tab.get();
  });
  const [staffDoor, setStaffDoor] = useState(() => given.has("staff"));
  const [account, setAccount] = useState<Account | null>(null);

  const setLang = useCallback((l: Lang) => {
    storage.set("isolar.lang", l);
    // A language in the address must not undo the choice on the next reload.
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.delete("lang");
      history.replaceState(history.state, "", url);
    }
    setLangState(l);
  }, []);
  const setTheme = useCallback((v: Theme) => {
    storage.set("isolar.theme", v === "system" ? null : v);
    setThemeState(v);
  }, []);
  const signIn = useCallback((id: string, member?: string) => {
    storage.set("isolar.app.user", id);
    storage.set(MEMBER, member ?? null);
    history.replaceState(null, "", location.pathname + "#/overview");
    setWho(id);
  }, []);
  const signOut = useCallback(() => {
    storage.set("isolar.app.user", null);
    storage.set(MEMBER, null);
    history.replaceState(null, "", location.pathname);
    setWho(null);
  }, []);

  useEffect(() => {
    if (!client) return;
    client.auth.getSession().then(({ data }) => setStaff(data.session?.user.id ?? null));
    // Signed out elsewhere, or the sign-in ran out.
    const { data } = client.auth.onAuthStateChange((event) => event === "SIGNED_OUT" && setStaff(null));
    return () => data.subscription.unsubscribe();
  }, []);

  const signInStaff = useCallback((id: string) => {
    tab.set(id);
    history.replaceState(null, "", location.pathname + "?staff#/today");
    setStaff(id);
  }, []);
  const signOutStaff = useCallback(() => {
    tab.set(null);
    if (client) signOutServer();
    history.replaceState(null, "", location.pathname + "?staff");
    setStaffDoor(true);
    setStaff(null);
  }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const change = () => setSystemDark(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useLayoutEffect(() => {
    const html = document.documentElement;
    if (theme === "system") delete html.dataset.theme;
    else html.dataset.theme = theme;
    html.lang = languages.find((l) => l.id === lang)!.locale;
    html.dataset.lang = lang;
  }, [theme, lang]);
  useEffect(() => {
    let current = true;
    if (!who || !ids.includes(who as Id)) return setAccount(null);
    source.load(who as Id).then((a) => current && setAccount(a));
    return () => {
      current = false;
    };
  }, [who]);

  const dark = theme === "system" ? systemDark : theme === "dark";
  const app = useMemo(() => ({ lang, setLang, theme, setTheme, dark, ...formats(lang) }), [lang, setLang, theme, setTheme, dark]);
  useEffect(() => {
    if (!staff && (staffDoor || !who)) document.title = `${app.t(staffDoor ? "sf.login" : "li.title")} | i-Solar`;
  }, [who, staff, staffDoor, app]);

  return (
    <AppContext.Provider value={app}>
      {client && staffDoor && staff === undefined ? (
        <p className="loading" role="status">
          <Mark />
          <span className="sr">{app.t("x.loading")}</span>
        </p>
      ) : staff && (!client || staffDoor) ? (
        <StaffShell id={staff} onSignOut={signOutStaff} />
      ) : staffDoor || !who ? (
        <Login invite={given.get("invite")} onSignIn={signIn} staffDoor={staffDoor} onStaffDoor={setStaffDoor} onStaff={signInStaff} />
      ) : made(who) ? (
        <Waiting id={who} name={made(who)!.name} onSignOut={signOut} />
      ) : account?.profile.id === who ? (
        <Shell account={account} onSignOut={signOut} />
      ) : (
        <p className="loading" role="status">
          <Mark />
          <span className="sr">{app.t("x.loading")}</span>
        </p>
      )}
    </AppContext.Provider>
  );
}

createRoot(document.getElementById("root")!).render(<Root />);
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
