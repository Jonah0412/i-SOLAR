// Staff sign in: email and password with a server, sample accounts without.
import React, { useState } from "react";
import { useApp, type Key } from "../ctx";
import { readState, STAFF_PASSWORD } from "./store";
import { client, signIn } from "./server";

export default function StaffLogin({ onSignIn }: { onSignIn: (id: string) => void }) {
  const { t } = useApp();
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);
  const team = client ? [] : readState().team;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (client) {
      setBusy(true);
      const answer = await signIn(user.trim().toLowerCase(), password);
      setBusy(false);
      if ("id" in answer) onSignIn(answer.id);
      else setWrong(answer.error);
      return;
    }
    const found = team.find((s) => s.username === user.trim().toLowerCase());
    if (found && password === STAFF_PASSWORD) onSignIn(found.id);
    else setWrong("sf.e.login");
  }

  return (
    <>
      <h1>{t("sf.login")}</h1>
      {!client && <p className="demo-note">{t("li.demo")}</p>}
      <form onSubmit={submit} noValidate>
        <label>
          {t(client ? "li.emailLabel" : "li.user")}
          <input type={client ? "email" : "text"} autoComplete="username" autoCapitalize="none" value={user} onChange={(e) => (setUser(e.target.value), setWrong(null))} />
        </label>
        <label>
          {t("li.password")}
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => (setPassword(e.target.value), setWrong(null))} />
        </label>
        {wrong && (
          <p className="error" role="alert">
            {t(wrong)}
          </p>
        )}
        <button className="button primary" type="submit" disabled={busy}>
          {t("li.signIn")}
        </button>
      </form>
      {!client && (
      <div className="samples">
        <h2>{t("sf.try")}</h2>
        <ul className="people">
          {team.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onSignIn(s.id)}>
                <strong>{s.name}</strong>
                <span>{t(`sf.role.${s.role}` as Key)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      )}
    </>
  );
}
