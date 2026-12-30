// The product catalogue, one page for each product, and the download centre.
import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useSite } from "../i18n";
import { brochures, categories, file, products, say, type CategoryId, type Product } from "../catalogue";
import { productPage } from "../routes";
import { End } from "../home/Sections";
import { Band, Tag, useEnquiry, WhatsApp } from "./blocks";

export function Cards({ list }: { list: Product[] }) {
  const { t, href, asset, lang } = useSite();
  return (
    <ul className="cards">
      {list.map((p) => (
        <li key={p.id}>
          <a href={href(productPage(p.id))}>
            {p.image && (
              <figure>
                <img src={asset(file(p.image))} alt="" loading="lazy" width="400" height="300" />
              </figure>
            )}
            <span className="kind">{t(`v.cat.${p.category}`)}</span>
            <strong>{say(p.name, lang)}</strong>
            <span>{say(p.summary, lang)}</span>
            {p.sample && <Tag kind="sample" />}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Every datasheet and brochure that has been added. */
export function Downloads() {
  const { t, asset, lang } = useSite();
  const list = [
    ...brochures.map((b) => ({ id: b.id, title: say(b.title, lang), path: b.file })),
    ...products.filter((p) => p.datasheet).map((p) => ({ id: p.id, title: say(p.name, lang), path: p.datasheet! })),
  ];
  return (
    <Band id="downloads" title="v.pr.dl">
      {list.length ? (
        <ul className="files">
          {list.map((d) => (
            <li key={d.id}>
              <a href={asset(file(d.path))} download>
                <Download size={18} aria-hidden="true" />
                {d.title}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">{t("v.pr.dlNone")}</p>
      )}
    </Band>
  );
}

/** The catalogue, as a part of the Green Building page. */
export function ProductList() {
  const { t, lang } = useSite();
  const [text, setText] = useState("");
  const [only, setOnly] = useState<CategoryId | "">("");
  const [all, setAll] = useState(false);
  // Links can open one category: green-building/?category=batteries#products
  useEffect(() => {
    const given = new URLSearchParams(location.search).get("category") as CategoryId;
    if (categories.includes(given)) setOnly(given);
  }, []);
  const needle = text.trim().toLowerCase();
  const list = products.filter(
    (p) => (!only || p.category === only) && (!needle || [say(p.name, lang), say(p.summary, lang), p.brand ?? "", t(`v.cat.${p.category}`)].join(" ").toLowerCase().includes(needle)),
  );
  const used = categories.filter((c) => products.some((p) => p.category === c));
  // Six to start with, so the page stays short.
  const shown = all || only || needle ? list : list.slice(0, 6);
  return (
    <section className="catalogue wrap" id="products">
      <h2>{t("nav.products")}</h2>
        <div className="filters" role="search">
          <label>
            <span>{t("v.pr.search")}</span>
            <input type="search" name="search" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <label>
            <span>{t("v.pr.cat")}</span>
            <select name="category" value={only} onChange={(e) => setOnly(e.target.value as CategoryId | "")}>
              <option value="">{t("v.pr.all")}</option>
              {used.map((c) => (
                <option key={c} value={c}>
                  {t(`v.cat.${c}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="quiet" role="status">
          {list.length === 1 ? t("v.pr.one") : t("v.pr.count", { n: list.length })}
        </p>
        {list.length ? <Cards list={shown} /> : <p className="empty">{t("v.pr.none")}</p>}
      {shown.length < list.length && (
        <p>
          <button type="button" className="button" onClick={() => setAll(true)}>
            {t("v.pr.showAll", { n: list.length })}
          </button>
        </p>
      )}
    </section>
  );
}

/** The old address of the catalogue: sends visitors on to where it is now. */
export function Moved() {
  const { t, href } = useSite();
  return (
    <section className="page-head wrap">
      <h1>{t("nav.products")}</h1>
      <a className="button primary" href={`${href("green")}#products`}>
        {t("v.pr.moved")}
      </a>
    </section>
  );
}

export function ProductPage({ id }: { id: string }) {
  const { t, href, asset, lang } = useSite();
  const enquiry = useEnquiry();
  const p = products.find((x) => x.id === id)!;
  const name = say(p.name, lang);
  const same = products.filter((x) => x.id !== p.id && x.category === p.category);
  // Always something to look at next, even from the only one of its kind.
  const related = [...same, ...products.filter((x) => x.id !== p.id && x.category !== p.category && x.featured)].slice(0, 3);
  return (
    <>
      <article className="product wrap">
        <p>
          <a href={`${href("green")}#products`}>{t("v.pr.back")}</a>
        </p>
        <div className="cols">
          {p.image && (
            <figure>
              <img src={asset(file(p.image))} alt="" width="400" height="300" />
            </figure>
          )}
          <div>
            <p className="kind">{t(`v.cat.${p.category}`)}</p>
            <h1 key={name}>{name}</h1>
            {p.sample && <Tag kind="sample" />}
            <p className="lead">{say(p.summary, lang)}</p>
            <p>{say(p.description, lang)}</p>
            <dl>
              <div>
                <dt>{t("v.pr.brand")}</dt>
                <dd>{p.brand || t("v.pr.brandTbc")}</dd>
              </div>
              <div>
                <dt>{t("v.pr.use")}</dt>
                <dd>{say(p.uses, lang)}</dd>
              </div>
              <div>
                <dt>{t("v.pr.warranty")}</dt>
                <dd>{t("v.pr.warrantyT")}</dd>
              </div>
            </dl>
            <p className="actions">
              <a className="button primary" href={enquiry("product", p.id)}>
                {t("v.pr.ask")}
              </a>
              <WhatsApp about="product" what={name} />
            </p>
          </div>
        </div>
        {!!p.specs?.length && (
          <section>
            <h2>{t("v.pr.specs")}</h2>
            <table>
              <tbody>
                {p.specs.map((s, i) => (
                  <tr key={i}>
                    <th scope="row">{say(s.label, lang)}</th>
                    <td>{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {p.sample && <p className="quiet">{t("v.pr.specNote")}</p>}
          </section>
        )}
        <section>
          <h2>{t("v.pr.sheet")}</h2>
          {p.datasheet ? (
            <a className="button" href={asset(file(p.datasheet))} download>
              <Download size={18} aria-hidden="true" />
              {t("v.pr.sheetGet")}
            </a>
          ) : (
            <p className="empty">{t("v.pr.sheetNone")}</p>
          )}
        </section>
        {!!related.length && (
          <section>
            <h2>{t("v.pr.related")}</h2>
            <Cards list={related} />
          </section>
        )}
      </article>
      <End />
    </>
  );
}
