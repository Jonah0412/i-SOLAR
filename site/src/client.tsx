// Starts the page in the browser, and moves between pages without reloading.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import "@fontsource-variable/archivo/wdth.css";
import "./site.css";
import "./home/home.css";
import "./inner/inner.css";
import App from "./App";
import { languages, meta, pagePath, words, type Lang } from "./i18n";
import { route, routes, type RouteId } from "./routes";
import { reveal, scrollToPlace, smoothScroll, wipe } from "./motion";
import { startTracking } from "./track";

const html = document.documentElement;
// The top folder of the site, wherever it has been put.
const root = new URL(html.dataset.root!, location.href).pathname;
type Place = { lang: Lang; page: RouteId | null };

function placeOf(url: URL): Place | null {
  if (url.origin !== location.origin || !url.pathname.startsWith(root)) return null;
  let path = url.pathname.slice(root.length).replace(/index\.html$/, "");
  if (path && !path.endsWith("/")) path += "/";
  for (const l of languages) for (const r of routes) if (pagePath(l.id, r.id) === path) return { lang: l.id, page: r.id };
  return null;
}

function head({ lang, page }: Place) {
  const w = words[lang];
  html.lang = languages.find((l) => l.id === lang)!.locale;
  html.dataset.lang = lang;
  const { title, description } = page ? meta(lang, page) : { title: w["title.notFound"], description: w["page.notFound"] };
  document.title = `${title} | i-Solar`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", description);
}

const first: Place = { lang: html.dataset.lang as Lang, page: (html.dataset.route || null) as RouteId | null };

function Router() {
  const [place, setPlace] = useState(first);
  const current = useRef(place);
  current.current = place;
  const loaded = useRef(false);

  useLayoutEffect(() => {
    // The first page is already on screen: only reveal what is further down,
    // unless the opening screen is hiding it anyway.
    const opening = !loaded.current && html.classList.contains("boot");
    const fresh = loaded.current || opening;
    // After a change of page, wait for the curtain to start leaving.
    const wait = opening ? 0.6 : loaded.current ? 0.25 : 0;
    loaded.current = true;
    return reveal(document.querySelector("main")!, fresh, wait);
  }, [place]);

  useEffect(() => {
    html.dataset.ready = "";
    startTracking();
    smoothScroll();
    history.scrollRestoration = "manual";
    const jump = (hash: string, glide: boolean) => {
      const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      scrollToPlace(target ?? 0, glide);
    };
    if (location.hash) jump(location.hash, false);

    let moving = 0;
    async function show(url: URL, next: Place) {
      const ticket = ++moving;
      await wipe(() => {
        if (ticket !== moving) return;
        flushSync(() => setPlace(next));
        head(next);
        jump(url.hash, false);
        // Keyboard and screen reader users start again at the new page.
        if (!document.activeElement || document.activeElement === document.body) document.getElementById("main")!.focus({ preventScroll: true });
      }, words[next.lang][next.page ? route(next.page).title : "title.notFound"]);
    }
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target) return;
      if (link.classList.contains("skip")) return;
      const url = new URL(link.href);
      // Opened straight from a folder: there is no server to find index.html.
      if (location.protocol === "file:") {
        if (url.protocol === "file:" && url.pathname.endsWith("/")) {
          e.preventDefault();
          url.pathname += "index.html";
          location.assign(url.href);
        }
        return;
      }
      const next = placeOf(url);
      if (!next) return;
      e.preventDefault();
      const same = next.page === current.current.page && next.lang === current.current.lang;
      if (url.href !== location.href) history.pushState(null, "", url);
      if (same) jump(url.hash, true);
      else show(url, next);
    };
    const back = () => {
      const url = new URL(location.href);
      const next = placeOf(url);
      if (!next) return location.reload();
      if (next.page === current.current.page && next.lang === current.current.lang) jump(url.hash, true);
      else show(url, next);
    };
    document.addEventListener("click", click);
    addEventListener("popstate", back);
    return () => {
      document.removeEventListener("click", click);
      removeEventListener("popstate", back);
    };
  }, []);

  return <App lang={place.lang} page={place.page} />;
}

// Wait for the fonts, so that lines are measured in the right letters.
document.fonts.ready.then(() => hydrateRoot(document.getElementById("root")!, <Router />));
