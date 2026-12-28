// Money, numbers and dates the Malaysian way, in the visitor's language.
import { languages, type Lang } from "./i18n";

const locale = (lang: Lang) => languages.find((l) => l.id === lang)!.locale;
export const money = (value: number, digits = 2) =>
  "RM\u00a0" + value.toLocaleString("en-MY", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const number = (value: number, lang: Lang, digits = 0) =>
  value.toLocaleString(locale(lang), { maximumFractionDigits: digits });
export const date = (value: Date, lang: Lang) =>
  value.toLocaleDateString(locale(lang), { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });

// What was typed or pasted into a ringgit box: "RM 1,200.50" is 1200.50, not 120050.
export const amount = (text: string) => {
  const [whole, ...cents] = text.replace(/[^\d.]/g, "").split(".");
  return whole.slice(0, 7) + (cents.length ? "." + cents.join("").slice(0, 2) : "");
};

// Past these the quick estimate stops meaning anything, so we ask them to talk to us.
export const billLimit = { Home: 15_000, Business: 150_000, Factory: 5_000_000 };
