// Where each page lives. Normally every page is its own file. The single-file
// build used for the online preview keeps them all in one and uses #names.
declare const __HOSTED__: boolean;
declare const __DASHBOARD__: string;

export const hosted = __HOSTED__;
export const dashboard = __DASHBOARD__;

export const pages = [
  ["home", "Home", "Utama"],
  ["build", "Build your system", "Bina sistem anda"],
  ["how", "How it works", "Cara ia berfungsi"],
  ["about", "About I-SOLAR", "Tentang I-SOLAR"],
  ["faq", "Questions", "Soalan"],
  ["contact", "Contact", "Hubungi kami"],
] as const;
export type Page = (typeof pages)[number][0] | "credits";

// Opened straight from files (the offline copy), a browser can lose the saved
// language between pages, so the links carry it as well.
export const carried = { lang: "" };
export const href = (page: Page) =>
  hosted
    ? `#${page}`
    : `${page === "home" ? "index" : page}.html${carried.lang && `?lang=${carried.lang}`}`;
export const go = (page: Page) => {
  location.href = href(page);
};
