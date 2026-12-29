// Every page of the website, and the menu that leads to them.
import type { Key } from "./i18n";
import { products } from "./catalogue";

const fixed = [
  { id: "home", path: "", title: "nav.home", lead: "home.lead", wave: 2 },
  { id: "solutions", path: "solutions/", title: "nav.solutions", lead: "page.solutions", wave: 3 },
  { id: "solutions-home", path: "solutions/home/", title: "nav.solHome", lead: "page.solHome", wave: 3 },
  { id: "solutions-company", path: "solutions/company/", title: "nav.solCompany", lead: "page.solCompany", wave: 3 },
  { id: "solutions-factory", path: "solutions/factory/", title: "nav.solFactory", lead: "page.solFactory", wave: 3 },
  { id: "how", path: "how-to-build/", title: "nav.how", lead: "page.how", wave: 3 },
  { id: "pricing", path: "pricing/", title: "nav.pricing", lead: "page.pricing", wave: 4 },
  { id: "quote", path: "quote/", title: "title.quote", lead: "page.quote", wave: 4 },
  { id: "calculator", path: "solar-calculator/", title: "nav.calculator", lead: "page.calculator", wave: 3 },
  { id: "energy", path: "energy-intelligence/", title: "nav.energy", lead: "page.energy", wave: 3 },
  { id: "player", path: "i-solar-player/", title: "nav.player", lead: "page.player", wave: 3 },
  { id: "green", path: "green-building/", title: "nav.green", lead: "page.green", wave: 3 },
  { id: "products", path: "products/", title: "nav.products", lead: "page.products", wave: 3 },
  { id: "projects", path: "projects/", title: "nav.projects", lead: "page.projects", wave: 5 },
  { id: "partners", path: "partnerships/", title: "nav.partners", lead: "page.partners", wave: 5 },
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

export type StaticId = (typeof fixed)[number]["id"];
/** One page for each product, on top of the pages written here. */
export type ProductId = `product:${string}`;
export type RouteId = StaticId | ProductId;
export const productPage = (id: string): ProductId => `product:${id}`;

type Route = { id: RouteId; path: string; title: Key; lead: Key };
export const routes: readonly Route[] = [
  ...fixed,
  ...products.map((p) => ({ id: productPage(p.id), path: `products/${p.id}/`, title: "nav.products" as const, lead: "page.products" as const })),
];
export const route = (id: RouteId) => routes.find((r) => r.id === id)!;

type Item = { label: Key; to: StaticId; hash?: string };
export type Entry = { label: Key; to?: StaticId; items?: Item[] };

// Home is the logo, and the first line of the phone menu.
export const menu: Entry[] = [
  {
    label: "nav.about",
    items: [
      { label: "nav.about", to: "about" },
      { label: "nav.sustainability", to: "sustainability" },
      { label: "nav.blog", to: "blog" },
      { label: "nav.faq", to: "faq" },
    ],
  },
  {
    label: "nav.solar",
    items: [
      { label: "nav.allSolutions", to: "solutions" },
      { label: "nav.solHome", to: "solutions-home" },
      { label: "nav.solCompany", to: "solutions-company" },
      { label: "nav.solFactory", to: "solutions-factory" },
      { label: "nav.calculator", to: "calculator" },
      { label: "nav.pricing", to: "pricing" },
      { label: "nav.how", to: "how" },
      { label: "nav.quoteForm", to: "quote" },
    ],
  },
  {
    label: "nav.energy",
    items: [
      { label: "nav.allSolutions", to: "energy" },
      { label: "nav.player", to: "player" },
      { label: "nav.ems", to: "energy", hash: "ems" },
      { label: "nav.irec", to: "energy", hash: "irec" },
    ],
  },
  { label: "nav.green", to: "green" },
  { label: "nav.products", to: "products" },
  { label: "nav.projects", to: "projects" },
  { label: "nav.partners", to: "partners" },
  { label: "nav.contact", to: "contact" },
];
