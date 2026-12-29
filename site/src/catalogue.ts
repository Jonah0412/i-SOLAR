// Products, documents and projects. Each is one JSON file under content/, so the
// staff can add or change them in the content editor without touching code.
import type { Lang } from "./i18n";

export type Text = Partial<Record<Lang, string>>;

export const categories = ["panels", "inverters", "batteries", "mounting", "bipv", "lighting", "roofing", "glazing", "insulation", "ems"] as const;
export type CategoryId = (typeof categories)[number];

export type Product = {
  id: string;
  category: CategoryId;
  sample?: boolean;
  featured?: boolean;
  order?: number;
  brand?: string;
  name: Text;
  summary?: Text;
  description?: Text;
  specs?: { label: Text; value: string }[];
  uses?: Text;
  // Paths under public/, without a leading slash.
  image?: string;
  datasheet?: string;
};

export type Project = { id: string; kind: "demonstration" | "completed"; order?: number; title: Text; summary?: Text; image?: string; link?: "" | "ems3d" | "app" | "calculator" };

export type Brochure = { id: string; order?: number; title: Text; file: string };

/** The words in the visitor's language; English when a translation is missing. */
export const say = (text: Text | undefined, lang: Lang) => text?.[lang] || text?.en || "";

// The file name is the address of the thing, so it is its id.
const read = <T extends { id: string; order?: number }>(files: Record<string, unknown>) =>
  Object.entries(files)
    .map(([path, data]) => ({ ...(data as Omit<T, "id">), id: path.split("/").pop()!.replace(/\.json$/, "") }) as T)
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.id.localeCompare(b.id));

export const products = read<Product>(import.meta.glob("../content/products/*.json", { eager: true, import: "default" }));
export const projects = read<Project>(import.meta.glob("../content/projects/*.json", { eager: true, import: "default" }));
export const brochures = read<Brochure>(import.meta.glob("../content/documents/*.json", { eager: true, import: "default" }));

/** A path typed into the editor, made relative to the top of the site. */
export const file = (path: string) => path.replace(/^(\.?\/)+/, "").replace(/^site\/public\//, "");
