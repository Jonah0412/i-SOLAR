// Sign in. There is no server yet, so codes are shown on screen and only the
// sample accounts exist. Nothing typed here leaves the device.
import React, { useEffect, useState } from "react";
import { Building2, Factory, House, ArrowLeft } from "lucide-react";
import sample from "../../../content/dashboard.json";
import { useApp, type Key } from "../ctx";
import { Pills } from "../ui";
import { Logo } from "../../Logo";
import { Switches } from "../main";
import StaffLogin from "../staff/Login";
import { readState } from "../staff/store";

export const DEMO_CODE = "246810";
export const DEMO_PASSWORD = "solar-demo";
const digits = (s: string) => s.replace(/\D/g, "").replace(/^60/, "0");

type Way = "phone" | "email" | "account";

type Props = {
  invite: string | null;
  onSignIn: (id: string) => void;
  staffDoor: boolean;
  onStaffDoor: (open: boolean) => void;
  onStaff: (id: string) => void;
};

/** The sample customers, and accounts that staff have made in this browser. */
const customers = () => [
  ...sample.customers.map((c) => ({ id: c.id, phone: c.phone, email: c.email, password: DEMO_PASSWORD })),
  ...readState().added.map((c) => ({ id: c.id, phone: c.phone, email: "", password: c.password! })),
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
  const [asked, setAsked] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<Key | null>(null);

  // A WhatsApp link carries the account it is for.
  useEffect(() => {
    if (!invited) return;
    setPhone(invited.phone);
    setAsked(invited.id);
  }, [invited]);

  const change = (next: Way) => {
    setWay(next);
    setAsked(null);
    setCode("");
    setError(null);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (asked) {
      if (code.trim() === DEMO_CODE) onSignIn(asked);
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
    if (found) setAsked(found.id);
    else setError(way === "phone" ? "li.e.phone" : "li.e.email");
  }

  const samples = [
    { id: "home" as const, name: "li.home" as Key, icon: House },
    { id: "company" as const, name: "li.company" as Key, icon: Building2 },
    { id: "factory" as const, name: "li.factory" as Key, icon: Factory },
  ];

  return (
    <div className="login">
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
          <button type="button" className="link door" onClick={() => onStaffDoor(!staffDoor)}>
            {t(staffDoor ? "sf.customerDoor" : "sf.door")}
          </button>
        </div>
      </main>
    </div>
  );
}
