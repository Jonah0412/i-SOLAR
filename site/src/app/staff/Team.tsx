// Who can sign in, and what each role may do. Owner only.
import React, { useState } from "react";
import { ExternalLink, Trash2, UserPlus } from "lucide-react";
import { useApp, type Key } from "../ctx";
import { Card } from "../ui";
import { useStaff } from "./ctx";
import { access, roles, type Login, type Role } from "./store";
import { client } from "./server";

export default function Team() {
  const { me, data, today, actions, run } = useStaff();
  const { t, lang } = useApp();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("sales");
  const [email, setEmail] = useState("");
  const [added, setAdded] = useState<{ name: string; login: Login } | null>(null);
  const [error, setError] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [freed, setFreed] = useState(0);
  // Visits still to come that this person would leave without an installer.
  const theirs = (id: string) => data.allJobs.filter((j) => j.assignee === id && j.status !== "done" && j.date >= today).length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("sf.e.name");
    if (client && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("sf.e.email");
    setError(null);
    setBusy(true);
    const result = await run(() => actions.addStaff({ name: name.trim(), role, email: email.trim() }));
    setBusy(false);
    if (!result) return;
    setAdded({ name: result.person.name, login: result.login });
    setName("");
    setEmail("");
  }

  return (
    <div className="grid">
      <Card title={t("sf.people")} className="span-7">
        <ul className="team">
          {data.team.map((s) => (
            <li key={s.id}>
              <p>
                <strong>{s.name}</strong>
                <span>
                  {s.username}
                  {s.id === me.id ? ` · ${t("sf.you")}` : ""}
                </span>
              </p>
              {/* Nobody changes their own role, so there is always an owner left. */}
              <select aria-label={`${t("sf.role")}: ${s.name}`} value={s.role} disabled={s.id === me.id} onChange={(e) => (setFreed(s.role === "installer" ? theirs(s.id) : 0), run(() => actions.setRole(s, e.target.value as Role)))}>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {t(`sf.role.${r}`)}
                  </option>
                ))}
              </select>
              {s.id !== me.id &&
                (asking === s.id ? (
                  <button type="button" className="button small danger" onClick={() => (setFreed(theirs(s.id)), run(() => actions.removeStaff(s)))}>
                    {t("sf.removeSure")}
                  </button>
                ) : (
                  <button type="button" className="icon-button" aria-label={t("st.remove", { n: s.name })} onClick={() => setAsking(s.id)}>
                    <Trash2 size={18} />
                  </button>
                ))}
            </li>
          ))}
        </ul>
        {freed > 0 && (
          <p className="problem" role="alert">
            {t("sf.freed", { n: freed })} <a href="#/bookings">{t("sf.nav.bookings")}</a>
          </p>
        )}
      </Card>
      <div className="span-5 stack">
        <Card title={t("sf.addPerson")}>
          <form onSubmit={add} noValidate>
            <label>
              {t("st.name")}
              <input value={name} onChange={(e) => (setName(e.target.value), setError(null))} />
            </label>
            {client && (
              <label>
                {t("li.emailLabel")}
                <input type="email" autoCapitalize="none" value={email} onChange={(e) => (setEmail(e.target.value), setError(null))} />
              </label>
            )}
            <label>
              {t("sf.role")}
              <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {t(`sf.role.${r}`)}
                  </option>
                ))}
              </select>
            </label>
            {error && (
              <p className="error" role="alert">
                {t(error)}
              </p>
            )}
            <button type="submit" className="button primary" disabled={busy}>
              <UserPlus size={18} aria-hidden="true" />
              {t("sf.addPerson")}
            </button>
          </form>
          {added && (
            <p className="verdict" role="status">
              {t("sf.personAdded", { name: added.name, user: added.login.user, password: added.login.password })}
            </p>
          )}
        </Card>
        {!client && (
        <Card title={t("sf.together")}>
          <p className="hint">{t("sf.shared")}</p>
          <a className="button" href={`?staff&lang=${lang}`} target="_blank" rel="noopener">
            <ExternalLink size={18} aria-hidden="true" />
            {t("sf.secondTab")}
          </a>
        </Card>
        )}
      </div>
      <Card title={t("sf.whoCan")} className="span-12">
        <dl className="facts">
          {roles.map((r) => (
            <div key={r}>
              <dt>{t(`sf.role.${r}`)}</dt>
              <dd>{access[r].filter((s) => s !== "today").map((s) => t((r === "installer" && s === "bookings" ? "sf.myJobs" : `sf.nav.${s}`) as Key)).join(", ")}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
