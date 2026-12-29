// Three languages from content/*.json, and the address of every page in each.
import React, { createContext, useContext } from "react";
import en from "../content/en.json";
import ms from "../content/ms.json";
import zh from "../content/zh.json";
import { route, type RouteId } from "./routes";
import { products, say } from "./catalogue";

export const languages = [
  { id: "en", short: "EN", name: "English", locale: "en-MY" },
  { id: "ms", short: "BM", name: "Bahasa Malaysia", locale: "ms-MY" },
  { id: "zh", short: "中文", name: "简体中文", locale: "zh-CN" },
] as const;
export type Lang = (typeof languages)[number]["id"];
export type Key = keyof typeof en;

export const words: Record<Lang, Record<Key, string>> = { en, ms, zh };

/** Folder of a page inside the site: "", "ms/pricing/" and so on. */
export const pagePath = (lang: Lang, id: RouteId) => (lang === "en" ? "" : `${lang}/`) + route(id).path;
/** The name and one-line description of a page, for its tab and search results. */
export function meta(lang: Lang, page: RouteId) {
  const w = words[lang];
  const product = products.find((p) => page === `product:${p.id}`);
  if (product) return { title: say(product.name, lang), description: say(product.summary, lang) || w["page.products"] };
  const r = route(page);
  return { title: page === "home" ? w["seo.home"] : w[r.title], description: w[r.lead] };
}
/** The way back to the top of the site from a page. Links stay relative, so the
    site works at any address, including a GitHub Pages project folder. */
export const toRoot = (path: string) => "../".repeat(path.split("/").length - 1) || "./";

type Site = {
  lang: Lang;
  page: RouteId | null;
  t: (key: Key, values?: Record<string, string | number>) => string;
  /** Link to a page, from the page being shown. */
  href: (id: RouteId, hash?: string, lang?: Lang) => string;
  /** The customer app, which is separate from the website. */
  app: string;
  /** A picture or other file from public/, from the page being shown. */
  asset: (path: string) => string;
};
const Context = createContext<Site>(null!);
export const useSite = () => useContext(Context);

export function SiteProvider({ lang, page, children }: { lang: Lang; page: RouteId | null; children: React.ReactNode }) {
  const root = toRoot(pagePath(lang, page ?? "home"));
  const value: Site = {
    lang,
    page,
    t: (key, values) => words[lang][key].replace(/\{(\w+)\}/g, (_, name) => String(values?.[name] ?? "")),
    href: (id, hash, to = lang) => root + pagePath(to, id) + (hash ? `#${hash}` : ""),
    app: `${root}app/${lang === "en" ? "" : `?lang=${lang}`}`,
    asset: (path) => root + path,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const remember = (key: "lang" | "theme", value: string) => {
  try {
    localStorage.setItem(`isolar.${key}`, value);
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
};
