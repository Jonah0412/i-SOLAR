// Sign in. There is no server yet, so codes are shown on screen and only the
// sample accounts exist. Nothing typed here leaves the device.
import React, { useEffect, useState } from "react";
import { Building, Building2, Factory, House, ArrowLeft } from "lucide-react";
import sample from "../../../content/dashboard.json";
import { useApp, type Key } from "../ctx";
import { Pills } from "../ui";
import { Logo } from "../../Logo";
import { Switches } from "../main";
import StaffLogin from "../staff/Login";
import { readState } from "../staff/store";
import { teamOf } from "../ems/model";
import { legalHref } from "../../whatsapp";
import type { Member } from "../data";

export const DEMO_CODE = "246810";
export const DEMO_PASSWORD = "solar-demo";
const digits = (s: string) => s.replace(/\D/g, "").replace(/^60/, "0");

type Way = "phone" | "email" | "account";

type Props = {
  invite: string | null;
  onSignIn: (id: string, member?: string) => void;
  staffDoor: boolean;
  onStaffDoor: (open: boolean) => void;
  onStaff: (id: string) => void;
};

type Who = { id: string; member?: string; added?: boolean; phone: string; email: string; password: string };

/** The sample customers, the people on their accounts, and accounts that staff
    have made in this browser. */
const customers = (): Who[] => [
  ...sample.customers.map((c) => ({ id: c.id, phone: c.phone, email: c.email, password: DEMO_PASSWORD })),
  ...sample.customers.flatMap((c) =>
    teamOf({ id: c.id as "company", team: (c as { team?: Member[] }).team }).map((m) => ({ id: c.id, member: m.id, phone: m.phone, email: "", password: DEMO_PASSWORD })),
  ),
  ...readState().added.map((c) => ({ id: c.id, added: true, phone: c.phone, email: "", password: c.password! })),
];

export default function Login({ invite, onSignIn, staffDoor, onStaffDoor, onStaff }: Props) {
  const { t, lang } = useApp();
  const [all] = useState(customers);
  const invited = all.find((c) => c.id === invite);
  const [way, setWay] = useState<Way>("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [asked, setAsked] = useState<Who | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<Key | null>(null);
  const [agreed, setAgreed] = useState(false);

  // A WhatsApp link carries the account it is for.
  useEffect(() => {
    if (!invited) return;
    // Accounts that staff made come with a username and password.
    if (invited.added) {
      setWay("account");
      setUser(invited.id);
      return;
    }
    setPhone(invited.phone);
    setAsked(invited);
  }, [invited]);

  const change = (next: Way) => {
    setWay(next);
    setAsked(null);
    setCode("");
    setError(null);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) return setError("li.e.agree");
    setError(null);
    if (asked) {
      if (code.trim() === DEMO_CODE) onSignIn(asked.id, asked.member);
      else setError("li.e.code");
      return;
    }
    if (way === "account") {
      const found = all.find((c) => c.id === user.trim().toLowerCase());
      if (found && password === found.password) onSignIn(found.id);
      else setError("li.e.account");
      return;
    }
    const found = all.find((c) => (way === "phone" ? digits(c.phone) === digits(phone) : !!c.email && c.email === email.trim().toLowerCase()));
    // A team member's own number signs that person in.
    const person = way === "phone" ? all.filter((c) => c.member && digits(c.phone) === digits(phone))[0] : undefined;
    if (found) setAsked(person ?? found);
    else setError(way === "phone" ? "li.e.phone" : "li.e.email");
  }

  const samples = [
    { id: "home" as const, name: "li.home" as Key, icon: House },
    { id: "company" as const, name: "li.company" as Key, icon: Building2 },
    { id: "office" as const, name: "li.office" as Key, icon: Building },
    { id: "factory" as const, name: "li.factory" as Key, icon: Factory },
  ];

  return (
    <div className="signin">
      <div className="login-picture" aria-hidden="true">
        <img src="../img/sol-home-1100.webp" alt="" />
        <p>{t("li.line")}</p>
        <em>{t("x.illustration")}</em>
      </div>
      <main id="main" className="login-side" tabIndex={-1}>
        <div className="login-top">
          <a className="back" href={lang === "en" ? "../index.html" : `../${lang}/index.html`}>
            <ArrowLeft size={18} aria-hidden="true" />
            {t("li.back")}
          </a>
          <Switches />
        </div>
        <div className="login-box">
          <span className="login-logo">
            <Logo />
          </span>
          {/* One address for everyone: say who you are first. */}
          <Pills
            label={t("li.role")}
            value={staffDoor ? "team" : "customer"}
            onChange={(v) => onStaffDoor(v === "team")}
            options={[
              { id: "customer", name: t("li.customer") },
              { id: "team", name: t("li.team") },
            ]}
          />
          {staffDoor ? (
            <StaffLogin onSignIn={onStaff} />
          ) : (
            <>
              <h1>{t("li.title")}</h1>
              <p className="demo-note">{t("li.demo")}</p>
              <Pills
                label={t("li.way")}
                value={way}
                onChange={change}
                options={[
                  { id: "phone", name: t("li.phone") },
                  { id: "email", name: t("li.email") },
                  { id: "account", name: t("li.account") },
                ]}
              />
              <form onSubmit={submit} noValidate>
                {asked ? (
                  <>
                    <p className="code-note">
                      {t(way === "email" ? "li.sentEmail" : "li.sentPhone", { to: way === "email" ? email : phone })} <strong>{t("li.demoCode", { code: DEMO_CODE })}</strong>
                    </p>
                    <label>
                      {t("li.code")}
                      <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
                    </label>
                  </>
                ) : way === "phone" ? (
                  <label>
                    {t("li.phoneLabel")}
                    <input type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </label>
                ) : way === "email" ? (
                  <label>
                    {t("li.emailLabel")}
                    <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </label>
                ) : (
                  <>
                    <label>
                      {t("li.user")}
                      <input autoComplete="username" autoCapitalize="none" value={user} onChange={(e) => setUser(e.target.value)} />
                    </label>
                    <label>
                      {t("li.password")}
                      <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                    </label>
                  </>
                )}
                <label className="agree">
                  <input type="checkbox" name="agree" checked={agreed} onChange={(e) => (setAgreed(e.target.checked), setError(null))} />
                  <span>
                    {t("li.agreeA")}{lang === "zh" ? "" : " "}
                    <a href={legalHref(lang, "privacy")}>{t("li.privacy")}</a>
                    {lang === "zh" ? "" : " "}{t("li.and")}{lang === "zh" ? "" : " "}
                    <a href={legalHref(lang, "terms")}>{t("li.terms")}</a>
                  </span>
                </label>
                {error && (
                  <p className="error" role="alert">
                    {t(error)}
                  </p>
                )}
                <button className="button primary" type="submit">
                  {t(asked || way === "account" ? "li.signIn" : "li.send")}
                </button>
                {asked && (
                  <button type="button" className="link" onClick={() => change(way)}>
                    {t("li.other")}
                  </button>
                )}
              </form>
              <div className="samples">
                <h2>{t("li.try")}</h2>
                <ul>
                  {samples.map(({ id, name, icon: Icon }) => (
                    <li key={id}>
                      <button type="button" onClick={() => onSignIn(id)}>
                        <Icon size={22} aria-hidden="true" />
                        {t(name)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
