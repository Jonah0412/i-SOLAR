import React, { useEffect, useRef, useState } from "react";
import { LogOut, X } from "lucide-react";
import { languages, useAccount, useApp, useStored, type Key, type Lang, type Theme } from "../ctx";
import { Card, Facts, Pills } from "../ui";
import { InstallSteps } from "../install";
import { whatsappNumber } from "../staff/store";

const kinds = ["low", "offline", "cleaning", "confirmed", "summary"] as const;
export const isPhone = (text: string) => /^(\+?60|0)(1\d{8,9}|[3-9]\d{7,8})$/.test(text.replace(/[\s()-]/g, ""));

export default function Settings({ onSignOut, to }: { onSignOut: () => void; to?: string }) {
  const install = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (to === "install") install.current?.scrollIntoView({ block: "center" });
  }, [to]);
  const account = useAccount();
  const { t, lang, setLang, theme, setTheme, day } = useApp();
  const { profile } = account;
  const many = profile.segment !== "Home";
  const [numbers, setNumbers] = useStored(`isolar.app.${profile.id}.numbers`, profile.whatsapp);
  const [off, setOff] = useStored<string[]>(`isolar.app.${profile.id}.off`, []);
  const [tnb, setTnb] = useStored(`isolar.app.${profile.id}.tnb`, "");
  const [next, setNext] = useState("");
  const [error, setError] = useState(false);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!isPhone(next)) return setError(true);
    setNumbers(many ? [...numbers.filter((n) => whatsappNumber(n) !== whatsappNumber(next)), next.trim()] : [next.trim()]);
    setNext("");
    setError(false);
  }

  return (
    <div className="grid">
      <Card title={t("st.look")} className="span-6">
        <p className="field-name">{t("st.language")}</p>
        <Pills label={t("st.language")} value={lang} onChange={(v) => setLang(v as Lang)} options={languages.map((l) => ({ id: l.id as string, name: l.name }))} />
        <p className="field-name">{t("st.theme")}</p>
        <Pills label={t("st.theme")} value={theme} onChange={(v) => setTheme(v as Theme)} options={(["system", "light", "dark"] as Theme[]).map((id) => ({ id: id as string, name: t(`st.${id}` as Key) }))} />
      </Card>
      <Card title={t("st.whatsapp")} className="span-6">
        <p className="hint">{t(many ? "st.many" : "st.one")}</p>
        <ul className="numbers">
          {numbers.map((n) => (
            <li key={n}>
              {n}
              {numbers.length > 1 && (
                <button type="button" aria-label={t("st.remove", { n })} onClick={() => setNumbers(numbers.filter((x) => x !== n))}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
        <form className="inline" onSubmit={add} noValidate>
          <label>
            {t(many ? "st.add" : "st.replace")}
            <input type="tel" value={next} onChange={(e) => (setNext(e.target.value), setError(false))} />
          </label>
          <button type="submit" className="button">
            {t("st.save")}
          </button>
        </form>
        {error && (
          <p className="error" role="alert">
            {t("st.e.phone")}
          </p>
        )}
      </Card>
      <Card title={t("st.notify")} className="span-6">
        <ul className="toggles">
          {kinds.map((k) => (
            <li key={k}>
              <label>
                <span>{t(`al.${k}`)}</span>
                <input type="checkbox" role="switch" checked={!off.includes(k)} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== k) : [...off, k])} />
              </label>
            </li>
          ))}
        </ul>
      </Card>
      <Card title={t("st.plan")} className="span-6">
        <Facts
          rows={[
            [t("st.planName"), t("st.ems")],
            [t("st.price"), t("st.priceTbc")],
            [t("st.status"), t("st.active")],
          ]}
        />
      </Card>
      <Card title={t("st.profile")} className="span-6">
        <Facts
          rows={[
            [t("st.name"), profile.name],
            ...(profile.person ? ([[t("st.person"), profile.person]] as [string, string][]) : []),
            [t("st.address"), profile.address],
            [t("li.phoneLabel"), profile.phone],
            [t("li.emailLabel"), profile.email],
            [t("pp.installed"), day(profile.installed)],
          ]}
        />
        <label>
          {t("sv.account")}
          <input inputMode="numeric" value={tnb} maxLength={14} onChange={(e) => setTnb(e.target.value.replace(/\D/g, ""))} />
        </label>
      </Card>
      <Card title={t("in.title")} className="span-6">
        <div ref={install} />
        <InstallSteps />
        <button type="button" className="button signout" onClick={onSignOut}>
          <LogOut size={18} aria-hidden="true" />
          {t("st.signOut")}
        </button>
      </Card>
    </div>
  );
}
