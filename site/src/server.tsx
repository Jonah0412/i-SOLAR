// Writes each page's HTML at build time.
import React from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import type { Lang } from "./i18n";
import type { RouteId } from "./routes";

export { languages, meta, pagePath, toRoot, words } from "./i18n";
export { routes } from "./routes";
export { logoWidth, mark, word } from "./logo";
export const render = (lang: Lang, page: RouteId | null) => renderToString(<App lang={lang} page={page} />);
