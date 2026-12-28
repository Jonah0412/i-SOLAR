import React from "react";
import { LogOut } from "lucide-react";
import { languages, useApp, type Key, type Lang, type Theme } from "../ctx";
import { Card, Pills } from "../ui";
import { client } from "./server";

export default function StaffSettings({ onSignOut }: { onSignOut: () => void }) {
  const { t, lang, setLang, theme, setTheme } = useApp();
  return (
    <div className="grid">
      <Card title={t("st.look")} className="span-6">
        <p className="field-name">{t("st.language")}</p>
        <Pills label={t("st.language")} value={lang} onChange={(v) => setLang(v as Lang)} options={languages.map((l) => ({ id: l.id as string, name: l.name }))} />
        <p className="field-name">{t("st.theme")}</p>
        <Pills label={t("st.theme")} value={theme} onChange={(v) => setTheme(v as Theme)} options={(["system", "light", "dark"] as Theme[]).map((id) => ({ id: id as string, name: t(`st.${id}` as Key) }))} />
        {!client && <p className="hint">{t("sf.demoMode")}</p>}
        <button type="button" className="button signout" onClick={onSignOut}>
          <LogOut size={18} aria-hidden="true" />
          {t("st.signOut")}
        </button>
      </Card>
    </div>
  );
}
