// Every WhatsApp link is made here, so that the WhatsApp Business API can take
// over from plain wa.me links later without the screens changing.

/** A link that opens a chat with the message already written. */
export const waLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

const folder = (lang: string) => (lang === "en" ? "" : `${lang}/`);

/** From the app to the website's quotation form, partly filled in. */
export const quoteHref = (lang: string, filled: Record<string, string>) => `../${folder(lang)}quote/index.html?${new URLSearchParams(filled)}`;

/** WhatsApp when there is a number; until then, the website's contact page. */
export const contactHref = (number: string, text: string, lang: string) => (number ? waLink(number, text) : `../${folder(lang)}contact/index.html`);

/** From the app to the website's privacy notice or terms. */
export const legalHref = (lang: string, page: "privacy" | "terms") => `../${folder(lang)}${page}/index.html`;
