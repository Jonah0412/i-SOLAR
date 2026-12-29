import React, { useEffect, useRef, useState } from "react";
import { Copy, Lock, LogOut, X } from "lucide-react";
import { languages, useAccount, useApp, useStored, type Key, type Lang, type Theme } from "../ctx";
import { Card, Facts, Pills } from "../ui";
import { InstallSteps } from "../install";
import { whatsappNumber } from "../staff/store";
import { teamKey, teamOf, useEms } from "../ems/model";
import type { Member, Role } from "../data";
import { quoteHref } from "../../whatsapp";

const kinds = ["low", "offline", "cleaning", "confirmed", "summary"] as const;
export const isPhone = (text: string) => /^(\+?60|0)(1\d{8,9}|[3-9]\d{7,8})$/.test(text.replace(/[\s()-]/g, ""));

/** The people on a company or factory account. The owner decides who they are. */
function Team({ member, viewAs, note, forget }: { member?: Member; viewAs: (id: string) => void; note: (action: string, values: Record<string, string>) => void; forget: (phone: string) => void }) {
  const { profile } = useAccount();
  const { t } = useApp();
  const [team, setTeam] = useStored<Member[]>(teamKey(profile.id), teamOf(profile));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [error, setError] = useState<Key | null>(null);
  const owner = member?.role === "owner";
  const [leaving, setLeaving] = useState("");

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("tm.e.name");
    if (!isPhone(phone)) return setError("st.e.phone");
    if (team.some((m) => whatsappNumber(m.phone) === whatsappNumber(phone))) return setError("tm.e.taken");
    setTeam([...team, { id: `m${Date.now()}`, name: name.trim(), role, phone: phone.trim() }]);
    note("added", { name: name.trim() });
    setName("");
    setPhone("");
    setError(null);
  }

  return (
    <Card title={t("tm.title")} className="span-12">
      <p className="hint">{t("tm.roles")}</p>
      <ul className="team">
        {team.map((m) => (
          <li key={m.id}>
            <p>
              <strong>{m.name}</strong>
              <span>
                {m.phone}
                {m.id === member?.id && ` · ${t("tm.you")}`}
              </span>
            </p>
            {owner && m.role !== "owner" ? (
              <>
                <select aria-label={t("tm.roleOf", { name: m.name })} value={m.role} onChange={(e) => (setTeam(team.map((x) => (x.id === m.id ? { ...x, role: e.target.value as Role } : x))), note(`role.${e.target.value}`, { name: m.name }))}>
                  <option value="admin">{t("role.admin")}</option>
                  <option value="viewer">{t("role.viewer")}</option>
                </select>
                {leaving === m.id ? (
                  <button type="button" className="button small primary" onClick={() => (setTeam(team.filter((x) => x.id !== m.id)), forget(m.phone), note("removed", { name: m.name }), setLeaving(""))}>
                    {t("sf.removeSure")}
                  </button>
                ) : (
                  <button type="button" className="button small" aria-label={t("st.remove", { n: m.name })} onClick={() => setLeaving(m.id)}>
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </>
            ) : (
              <span className="chip">{t(`role.${m.role}`)}</span>
            )}
          </li>
        ))}
      </ul>
      {owner ? (
        <form onSubmit={add} noValidate>
          <div className="three">
            <label>
              {t("st.name")}
              <input value={name} autoComplete="off" onChange={(e) => (setName(e.target.value), setError(null))} />
            </label>
            <label>
              {t("li.phoneLabel")}
              <input type="tel" value={phone} autoComplete="off" onChange={(e) => (setPhone(e.target.value), setError(null))} />
            </label>
            <label>
              {t("tm.role")}
              <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="admin">{t("role.admin")}</option>
                <option value="viewer">{t("role.viewer")}</option>
              </select>
            </label>
          </div>
          <button type="submit" className="button">
            {t("tm.add")}
          </button>
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
        </form>
      ) : (
        <p className="locked">
          <Lock size={16} aria-hidden="true" />
          {t("tm.ownerOnly")}
        </p>
      )}
      <label>
        {t("ems.viewAs")}
        <select value={member?.id ?? ""} onChange={(e) => viewAs(e.target.value)}>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({t(`role.${m.role}`)})
            </option>
          ))}
        </select>
      </label>
    </Card>
  );
}

function Refer() {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);
  return (
    <Card title={t("rf.title")} className="span-6">
      <p>{t("rf.text")}</p>
      <p className="hint">{t("rf.terms")}</p>
      <button type="button" className="button" onClick={() => navigator.clipboard?.writeText(t("rf.message")).then(() => setCopied(true))}>
        <Copy size={18} aria-hidden="true" />
        {t(copied ? "rf.copied" : "rf.copy")}
      </button>
    </Card>
  );
}

export default function Settings({ onSignOut, to, member, viewAs }: { onSignOut: () => void; to?: string; member?: Member; viewAs: (id: string) => void }) {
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
  const may = member?.role !== "viewer";
  // Three short tabs in place of one very long page.
  const part = to === "team" && many ? "team" : to === "account" || to === "install" ? "account" : "alerts";
  const tabs = [
    { id: "alerts", href: "#/settings", name: "st.tab.alerts" as Key },
    ...(many ? [{ id: "team", href: "#/settings/team", name: "st.tab.team" as Key }] : []),
    { id: "account", href: "#/settings/account", name: "st.tab.account" as Key },
  ];
  const { change } = useEms(profile);
  const note = (action: string, values: Record<string, string> = {}) => change({}, { by: member?.name ?? profile.name, action, values });

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!isPhone(next)) return setError(true);
    setNumbers(many ? [...numbers.filter((n) => whatsappNumber(n) !== whatsappNumber(next)), next.trim()] : [next.trim()]);
    note("numberAdded", { phone: next.trim() });
    setNext("");
    setError(false);
  }

  const look = (
      <Card title={t("st.look")} className="span-6">
        <p className="field-name">{t("st.language")}</p>
        <Pills label={t("st.language")} value={lang} onChange={(v) => setLang(v as Lang)} options={languages.map((l) => ({ id: l.id as string, name: l.name }))} />
        <p className="field-name">{t("st.theme")}</p>
        <Pills label={t("st.theme")} value={theme} onChange={(v) => setTheme(v as Theme)} options={(["system", "light", "dark"] as Theme[]).map((id) => ({ id: id as string, name: t(`st.${id}` as Key) }))} />
      </Card>
  );

  return (
    <>
      <nav className="sub" aria-label={t("nav.settings")}>
        {tabs.map((x) => (
          <a key={x.id} href={x.href} aria-current={part === x.id ? "page" : undefined}>
            {t(x.name)}
          </a>
        ))}
      </nav>
    <div className="grid">
      {part === "alerts" && (
        <>
      <Card title={t("st.whatsapp")} className="span-6">
        <p className="hint">{t(many ? "st.many" : "st.one")}</p>
        <ul className="numbers">
          {numbers.map((n) => (
            <li key={n}>
              {n}
              {may && numbers.length > 1 && (
                <button type="button" aria-label={t("st.remove", { n })} onClick={() => (setNumbers(numbers.filter((x) => x !== n)), note("numberRemoved", { phone: n }))}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {may ? (
          <form className="inline" onSubmit={add} noValidate>
            <label>
              {t(many ? "st.add" : "st.replace")}
              <input type="tel" value={next} onChange={(e) => (setNext(e.target.value), setError(false))} />
            </label>
            <button type="submit" className="button">
              {t("st.save")}
            </button>
          </form>
        ) : (
          <p className="locked">
            <Lock size={16} aria-hidden="true" />
            {t("ems.locked")}
          </p>
        )}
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
                <input type="checkbox" role="switch" checked={!off.includes(k)} disabled={!may} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== k) : [...off, k])} />
              </label>
            </li>
          ))}
        </ul>
      </Card>
        </>
      )}
      {part === "team" && (
        <>
      <Team member={member} viewAs={viewAs} note={note} forget={(phone) => numbers.length > 1 && setNumbers(numbers.filter((x) => whatsappNumber(x) !== whatsappNumber(phone)))} />
        <Card title={t("st.ems")} className="span-6">
          <Facts
            rows={[
              [t("st.status"), t(profile.ems ? "st.active" : "st.notActive")],
              [t("st.freeMonth"), t("ems.free")],
              [t("st.price"), t("st.priceAsk")],
            ]}
          />
          <a className="button" href={profile.ems ? "#/ems" : quoteHref(lang, { type: profile.segment === "Factory" ? "factory" : "company", ems: "1" })}>
            {t(profile.ems ? "ems.open" : "ems.quote")}
          </a>
        </Card>
      <Refer />
        </>
      )}
      {part === "account" && (
        <>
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
          <input inputMode="numeric" value={tnb} maxLength={14} disabled={!may} onChange={(e) => setTnb(e.target.value.replace(/\D/g, ""))} />
        </label>
      </Card>
      {look}
      <Card title={t("in.title")} className="span-6">
        <div ref={install} />
        <InstallSteps />
        <button type="button" className="button signout" onClick={onSignOut}>
          <LogOut size={18} aria-hidden="true" />
          {t("st.signOut")}
        </button>
      </Card>
      {!many && <Refer />}
        </>
      )}
    </div>
    </>
  );
}
