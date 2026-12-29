// The account button at the top: who is signed in, settings, and Sign out.
// One obvious place for it, for customers and staff alike.
import React, { useEffect, useRef, useState } from "react";
import { LogOut, Settings as Gear, UserRound } from "lucide-react";
import { useApp } from "./ctx";

export function AccountMenu({ name, role, settings, onSignOut, children }: { name: string; role: string; settings: string; onSignOut: () => void; children?: React.ReactNode }) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => !box.current!.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      box.current!.querySelector("button")!.focus();
    };
    const moved = () => setOpen(false);
    addEventListener("pointerdown", away);
    addEventListener("focusin", away);
    addEventListener("keydown", esc);
    addEventListener("hashchange", moved);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("focusin", away);
      removeEventListener("keydown", esc);
      removeEventListener("hashchange", moved);
    };
  }, [open]);

  return (
    <div className="account" ref={box}>
      <button type="button" className="avatar" aria-label={t("acc.menu")} aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}>
        <UserRound size={22} aria-hidden="true" />
      </button>
      {open && (
        <div className="account-menu" id="account-menu">
          <p>
            <strong>{name}</strong>
            <span>{role}</span>
          </p>
          {children}
          <a className="button" href={settings}>
            <Gear size={18} aria-hidden="true" />
            {t("nav.settings")}
          </a>
          <button type="button" className="button primary" onClick={onSignOut}>
            <LogOut size={18} aria-hidden="true" />
            {t("st.signOut")}
          </button>
        </div>
      )}
    </div>
  );
}
