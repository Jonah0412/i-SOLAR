// English and Bahasa Malaysia. Every line on the website is written as
// t("English", "Bahasa Malaysia"), so the two stay side by side.
import React, { createContext, useContext, useEffect, useState } from "react";
import { carried } from "./nav";

export type Lang = "en" | "ms";
export type T = (en: string, ms: string) => string;

const asked = () => new URLSearchParams(location.search).get("lang");
const saved = (): Lang => {
  const link = asked();
  if (link === "ms" || link === "en") return link;
  try {
    return localStorage.isolarLang === "ms" ? "ms" : "en";
  } catch {
    return "en";
  }
};

const Context = createContext<{ lang: Lang; t: T; set: (l: Lang) => void }>(null!);
export const useLang = () => useContext(Context);

export function Language({ children }: { children: React.ReactNode }) {
  const [lang, show] = useState<Lang>(saved);
  useEffect(() => {
    document.documentElement.lang = lang === "ms" ? "ms-MY" : "en-MY";
  }, [lang]);
  // Saved only when the visitor picks one, so a page can never undo the choice.
  const set = (l: Lang) => {
    show(l);
    try {
      localStorage.isolarLang = l;
    } catch {
      // Private browsing: the choice lasts until the page is left.
    }
    if (location.protocol === "file:") history.replaceState(null, "", `?lang=${l}${location.hash}`);
  };
  carried.lang = location.protocol === "file:" && (asked() || lang === "ms") ? lang : "";
  const t: T = (en, ms) => (lang === "ms" ? ms : en);
  return <Context.Provider value={{ lang, t, set }}>{children}</Context.Provider>;
}
