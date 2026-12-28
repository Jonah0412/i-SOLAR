// Money, numbers and dates the Malaysian way, in the visitor's language.
import { languages, type Lang } from "./i18n";

const locale = (lang: Lang) => languages.find((l) => l.id === lang)!.locale;
export const money = (value: number, digits = 2) =>
  "RM\u00a0" + value.toLocaleString("en-MY", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const number = (value: number, lang: Lang, digits = 0) =>
  value.toLocaleString(locale(lang), { maximumFractionDigits: digits });
export const date = (value: Date, lang: Lang) =>
  value.toLocaleDateString(locale(lang), { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
