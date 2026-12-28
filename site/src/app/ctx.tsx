// What every screen needs: words in the chosen language, formats, and storage.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import en from "../../content/app.en.json";
import ms from "../../content/app.ms.json";
import zh from "../../content/app.zh.json";
import type { Account } from "./data";

export type Lang = "en" | "ms" | "zh";
export type Key = keyof typeof en;
export const words: Record<Lang, Record<Key, string>> = { en, ms, zh };
export const languages = [
  { id: "en", short: "EN", name: "English", locale: "en-MY" },
  { id: "ms", short: "BM", name: "Bahasa Malaysia", locale: "ms-MY" },
  { id: "zh", short: "中文", name: "简体中文", locale: "zh-CN" },
] as const;

const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Private browsing: the choice lasts for this visit only.
    }
  },
};
export { storage };

/** A value kept on this device. */
export function useStored<T>(key: string, initial: T) {
  const read = () => {
    try {
      return JSON.parse(storage.get(key)!) ?? initial;
    } catch {
      return initial;
    }
  };
  const [state, setState] = useState<{ key: string; value: T }>(() => ({ key, value: read() }));
  // A different key (another account) reads its own value.
  const value = state.key === key ? state.value : (read() as T);
  const set = useCallback(
    (next: T) => {
      storage.set(key, JSON.stringify(next));
      setState({ key, value: next });
    },
    [key],
  );
  return [value, set] as const;
}

export type Theme = "system" | "light" | "dark";
export type Prefs = { lang: Lang; setLang: (l: Lang) => void; theme: Theme; setTheme: (t: Theme) => void; dark: boolean };

export function formats(lang: Lang) {
  const locale = languages.find((l) => l.id === lang)!.locale;
  const t = (key: Key, values?: Record<string, string | number>) => words[lang][key].replace(/\{(\w+)\}/g, (_, n) => String(values?.[n] ?? ""));
  const num = (v: number, digits = 0) => v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const rm = (v: number) => "RM\u00a0" + Math.round(v).toLocaleString("en-MY");
  const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(iso + "T00:00:00Z").toLocaleDateString(locale, { ...options, timeZone: "UTC" });
  const day = (iso: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => {
    // Chinese puts the weekday after the date ("30日周三"); apart and first reads better.
    const { weekday, ...date } = options;
    return lang === "zh" && weekday && date.day ? `${format(iso, { weekday })} ${format(iso, date.month ? date : { month: "short", ...date })}` : format(iso, options);
  };
  const monthName = (ym: string, long = false) => day(ym + "-01", long ? { month: "long", year: "numeric" } : { month: "short" });
  // The sample roofs have names in each language; others keep the name given.
  const siteName = (s: { id: string; name: string }) => (words[lang] as Record<string, string>)[`site.${s.id}`] ?? s.name;
  return { t, num, rm, day, monthName, siteName, locale };
}

export type App = Prefs & ReturnType<typeof formats>;
export const AppContext = createContext<App>(null!);
export const useApp = () => useContext(AppContext);
export const AccountContext = createContext<Account>(null!);
export const useAccount = () => useContext(AccountContext);

/** Counts up to a figure when it first appears or changes. */
export function Count({ value, format }: { value: number; format: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  useEffect(() => {
    const el = ref.current!;
    const start = from.current;
    from.current = value;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || start === value) {
      el.textContent = format(value);
      return;
    }
    let frame = 0;
    let began = 0;
    const step = (time: number) => {
      began ||= time;
      const p = Math.min(1, (time - began) / 700);
      el.textContent = format(start + (value - start) * (1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, format]);
  // --n is the length, so that a long figure can shrink to fit its card.
  return (
    <span ref={ref} style={{ "--n": format(value).length } as React.CSSProperties}>
      {format(value)}
    </span>
  );
}
