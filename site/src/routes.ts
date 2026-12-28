// Every page of the website, and the menu that leads to them.
import type { Key } from "./i18n";

export const routes = [
  { id: "home", path: "", title: "nav.home", lead: "home.lead", wave: 2 },
  { id: "solutions", path: "solutions/", title: "nav.solutions", lead: "page.solutions", wave: 3 },
  { id: "solutions-home", path: "solutions/home/", title: "nav.solHome", lead: "page.solHome", wave: 3 },
  { id: "solutions-company", path: "solutions/company/", title: "nav.solCompany", lead: "page.solCompany", wave: 3 },
  { id: "solutions-factory", path: "solutions/factory/", title: "nav.solFactory", lead: "page.solFactory", wave: 3 },
  { id: "how", path: "how-to-build/", title: "nav.how", lead: "page.how", wave: 3 },
  { id: "pricing", path: "pricing/", title: "nav.pricing", lead: "page.pricing", wave: 4 },
  { id: "quote", path: "quote/", title: "title.quote", lead: "page.quote", wave: 4 },
  { id: "about", path: "about/", title: "nav.about", lead: "page.about", wave: 5 },
  { id: "sustainability", path: "sustainability/", title: "nav.sustainability", lead: "page.sustainability", wave: 5 },
  { id: "faq", path: "faq/", title: "nav.faq", lead: "page.faq", wave: 5 },
  { id: "blog", path: "blog/", title: "nav.blog", lead: "page.blog", wave: 5 },
  { id: "blog-worth", path: "blog/is-solar-worth-it/", title: "blog.worth.title", lead: "blog.worth.lead", wave: 5 },
  { id: "blog-atap", path: "blog/solar-atap/", title: "blog.atap.title", lead: "blog.atap.lead", wave: 5 },
  { id: "blog-care", path: "blog/panel-care/", title: "blog.care.title", lead: "blog.care.lead", wave: 5 },
  { id: "contact", path: "contact/", title: "nav.contact", lead: "page.contact", wave: 5 },
  { id: "privacy", path: "privacy/", title: "title.privacy", lead: "page.privacy", wave: 5 },
  { id: "terms", path: "terms/", title: "title.terms", lead: "page.terms", wave: 5 },
] as const satisfies readonly { id: string; path: string; title: Key; lead: Key; wave: number }[];

export type RouteId = (typeof routes)[number]["id"];
export const route = (id: RouteId) => routes.find((r) => r.id === id)!;

type Item = { label: Key; to: RouteId; hash?: string };
export type Entry = { label: Key; to?: RouteId; items?: Item[] };

export const menu: Entry[] = [
  {
    label: "nav.solutions",
    items: [
      { label: "nav.allSolutions", to: "solutions" },
      { label: "nav.solHome", to: "solutions-home" },
      { label: "nav.solCompany", to: "solutions-company" },
      { label: "nav.solFactory", to: "solutions-factory" },
    ],
  },
  { label: "nav.how", to: "how" },
  {
    label: "nav.pricing",
    items: [
      { label: "nav.packages", to: "pricing", hash: "packages" },
      { label: "nav.ems", to: "pricing", hash: "ems" },
      { label: "nav.quoteForm", to: "quote" },
    ],
  },
  { label: "nav.about", to: "about" },
  {
    label: "nav.more",
    items: [
      { label: "nav.sustainability", to: "sustainability" },
      { label: "nav.faq", to: "faq" },
      { label: "nav.blog", to: "blog" },
      { label: "nav.contact", to: "contact" },
    ],
  },
];
