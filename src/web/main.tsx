// The website. Each HTML file names its page on #root; the single-file preview
// takes it from the #name instead.
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../style.css";
import "./web.css";
import { Language } from "./lang";
import { hosted, pages, type Page } from "./nav";
import Shell from "./Shell";
import Home from "./Home";
import Build from "./Build";
import How from "./How";
import About from "./About";
import Faq from "./Faq";
import Contact from "./Contact";
import Credits from "./Credits";

const root = document.getElementById("root")!;
const named = (): Page => {
  if (!hosted) return root.dataset.page as Page;
  const h = location.hash.slice(1);
  return h === "credits" || pages.some((p) => p[0] === h) ? (h as Page) : "home";
};

function Site() {
  const [page, setPage] = useState(named);
  useEffect(() => {
    if (!hosted) return;
    const changed = () => {
      // In-page links such as #compare are not pages.
      setPage(named());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  return (
    <Shell page={page}>
      {(shop) =>
        ({
          home: <Home />,
          build: <Build {...shop} />,
          how: <How />,
          about: <About />,
          faq: <Faq />,
          contact: <Contact />,
          credits: <Credits />,
        })[page]
      }
    </Shell>
  );
}

createRoot(root).render(
  <Language>
    <Site />
  </Language>,
);
