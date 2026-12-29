// Which component draws each page.
import React from "react";
import { useSite } from "./i18n";
import type { RouteId, StaticId } from "./routes";
import Home from "./home/Home";
import { SolutionPage, SolutionsIndex } from "./inner/Solutions";
import How from "./inner/How";
import Pricing from "./inner/Pricing";
import { About, Contact, Quote, Sustainability } from "./inner/Company";
import { Article, Blog, Faq, Legal } from "./inner/Reading";
import { Energy, Player } from "./inner/Energy";
import Green from "./inner/Green";
import { Catalogue, ProductPage } from "./inner/Products";
import Projects from "./inner/Projects";
import Partners from "./inner/Partners";
import Calculator from "./inner/Calculator";

const pages: Record<StaticId, () => React.ReactNode> = {
  calculator: () => <Calculator />,
  energy: () => <Energy />,
  player: () => <Player />,
  green: () => <Green />,
  products: () => <Catalogue />,
  projects: () => <Projects />,
  partners: () => <Partners />,
  home: () => <Home />,
  solutions: () => <SolutionsIndex />,
  "solutions-home": () => <SolutionPage kind="home" />,
  "solutions-company": () => <SolutionPage kind="company" />,
  "solutions-factory": () => <SolutionPage kind="factory" />,
  how: () => <How />,
  pricing: () => <Pricing />,
  quote: () => <Quote />,
  about: () => <About />,
  sustainability: () => <Sustainability />,
  faq: () => <Faq />,
  blog: () => <Blog />,
  "blog-worth": () => <Article id="blog-worth" />,
  "blog-atap": () => <Article id="blog-atap" />,
  "blog-care": () => <Article id="blog-care" />,
  contact: () => <Contact />,
  privacy: () => <Legal id="privacy" />,
  terms: () => <Legal id="terms" />,
};

export function Page({ id }: { id: RouteId | null }) {
  const { t, href } = useSite();
  if (id?.startsWith("product:")) return <ProductPage key={id} id={id.slice(8)} />;
  if (id) return <>{pages[id as StaticId]()}</>;
  return (
    <section className="page-head wrap">
      <h1>{t("title.notFound")}</h1>
      <p className="lead">{t("page.notFound")}</p>
      <a className="button primary" href={href("home")}>
        {t("page.back")}
      </a>
    </section>
  );
}
