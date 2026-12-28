// FAQ, blog and the legal pages.
import React, { useState } from "react";
import faqEn from "../../content/faq.en.json";
import faqMs from "../../content/faq.ms.json";
import faqZh from "../../content/faq.zh.json";
import worthEn from "../../content/blog/worth.en.md?raw";
import worthMs from "../../content/blog/worth.ms.md?raw";
import worthZh from "../../content/blog/worth.zh.md?raw";
import atapEn from "../../content/blog/atap.en.md?raw";
import atapMs from "../../content/blog/atap.ms.md?raw";
import atapZh from "../../content/blog/atap.zh.md?raw";
import careEn from "../../content/blog/care.en.md?raw";
import careMs from "../../content/blog/care.ms.md?raw";
import careZh from "../../content/blog/care.zh.md?raw";
import privacyEn from "../../content/legal/privacy.en.md?raw";
import privacyMs from "../../content/legal/privacy.ms.md?raw";
import privacyZh from "../../content/legal/privacy.zh.md?raw";
import termsEn from "../../content/legal/terms.en.md?raw";
import termsMs from "../../content/legal/terms.ms.md?raw";
import termsZh from "../../content/legal/terms.zh.md?raw";
import { useSite, type Lang } from "../i18n";
import { route, type RouteId } from "../routes";
import { End } from "../home/Sections";
import { PageHero, Picture, type PictureName } from "./parts";
import { Markdown } from "./markdown";

const faqs: Record<Lang, { group: string; items: string[][] }[]> = { en: faqEn, ms: faqMs, zh: faqZh };

export function Faq() {
  const { t, href, lang } = useSite();
  const [search, setSearch] = useState("");
  const wanted = search.trim().toLowerCase();
  const groups = faqs[lang]
    .map((g, n) => ({ ...g, n, items: g.items.filter(([q, a]) => !wanted || (q + " " + a).toLowerCase().includes(wanted)) }))
    .filter((g) => g.items.length);
  const count = groups.reduce((sum, g) => sum + g.items.length, 0);
  return (
    <>
      <PageHero title={t("nav.faq")} lead={t("page.faq")} />
      <section className="faqs wrap">
        <div className="side">
          <label htmlFor="faq-search">{t("fq.search")}</label>
          <input id="faq-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <p role="status">{t(count === 1 ? "fq.one" : "fq.count", { n: count })}</p>
          <ul>
            {groups.map((g) => (
              <li key={g.n}>
                <a href={`#group-${g.n}`}>{g.group}</a>
              </li>
            ))}
          </ul>
          <a className="button" href={href("contact")}>
            {t("fq.ask")}
          </a>
        </div>
        <div>
          {groups.map((g) => (
            <div key={g.n} id={`group-${g.n}`} className="group">
              <h2>{g.group}</h2>
              {g.items.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          ))}
          {!count && <p>{t("fq.none")}</p>}
        </div>
      </section>
      <End />
    </>
  );
}

const posts: { id: RouteId; picture: PictureName; text: Record<Lang, string> }[] = [
  { id: "blog-worth", picture: "handover", text: { en: worthEn, ms: worthMs, zh: worthZh } },
  { id: "blog-atap", picture: "design", text: { en: atapEn, ms: atapMs, zh: atapZh } },
  { id: "blog-care", picture: "clean", text: { en: careEn, ms: careMs, zh: careZh } },
];
/** Reading time: about 220 words, or 350 Chinese characters, a minute. */
const minutes = (text: string, lang: Lang) => Math.max(1, Math.round(lang === "zh" ? text.length / 350 : text.split(/\s+/).length / 220));

function PostList({ except }: { except?: RouteId }) {
  const { t, href, lang } = useSite();
  return (
    <ul className="posts" data-reveal="rise">
      {posts
        .filter((p) => p.id !== except)
        .map((p) => (
          <li key={p.id}>
            <a href={href(p.id)}>
              <span className="shot">
                <Picture name={p.picture} sizes="(min-width: 860px) 420px, 100vw" />
                <em>{t("h.illus")}</em>
              </span>
              <span className="words">
                <h2>{t(route(p.id).title)}</h2>
                <span className="about">{t(route(p.id).lead)}</span>
                <span className="time">{t("bl.min", { n: minutes(p.text[lang], lang) })}</span>
              </span>
            </a>
          </li>
        ))}
    </ul>
  );
}

export function Blog() {
  const { t } = useSite();
  return (
    <>
      <PageHero title={t("nav.blog")} lead={t("page.blog")} />
      <section className="wrap blog-list">
        <PostList />
      </section>
      <End />
    </>
  );
}

export function Article({ id }: { id: RouteId }) {
  const { t, href, lang } = useSite();
  const post = posts.find((p) => p.id === id)!;
  return (
    <>
      <article>
        <PageHero title={t(route(id).title)} lead={t(route(id).lead)} picture={post.picture}>
          <p className="meta">
            <a href={href("blog")}>{t("bl.all")}</a> <span>{t("bl.min", { n: minutes(post.text[lang], lang) })}</span>
          </p>
        </PageHero>
        <div className="prose wrap">
          <Markdown source={post.text[lang]} />
        </div>
      </article>
      <section className="wrap blog-list next">
        <p className="label">{t("bl.next")}</p>
        <PostList except={id} />
      </section>
      <End />
    </>
  );
}

export function Legal({ id }: { id: "privacy" | "terms" }) {
  const { t, lang } = useSite();
  const text = { privacy: { en: privacyEn, ms: privacyMs, zh: privacyZh }, terms: { en: termsEn, ms: termsMs, zh: termsZh } }[id][lang];
  return (
    <>
      <PageHero title={t(route(id).title)} />
      <div className="prose wrap legal">
        <p className="notice">{t("x.draft")}</p>
        <Markdown source={text} />
      </div>
    </>
  );
}
