import React from "react";
import { SiteProvider, useSite, type Lang } from "./i18n";
import type { RouteId } from "./routes";
import Header from "./Header";
import Footer from "./Footer";
import { Page } from "./pages";
import { Mark } from "./Logo";

function Frame() {
  const { t, page } = useSite();
  return (
    <>
      <a className="skip" href="#main">
        {t("nav.skip")}
      </a>
      <Header />
      <main id="main" tabIndex={-1} key={page} className={page === "home" ? "home" : "inner"}>
        <Page id={page} />
      </main>
      <Footer />
      {/* Three slanted bars, after the logo, that cover a change of page. */}
      <div className="curtain" aria-hidden="true">
        <i />
        <i />
        <i />
        <p className="curtain-name">
          <Mark />
          <span />
        </p>
      </div>
    </>
  );
}

export default function App({ lang, page }: { lang: Lang; page: RouteId | null }) {
  return (
    <SiteProvider lang={lang} page={page}>
      <Frame />
    </SiteProvider>
  );
}
