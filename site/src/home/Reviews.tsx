// Customer reviews, filled from content/reviews.json. Nothing shows while the
// list is empty: only real reviews, with the customer's permission, go in it.
import React from "react";
import list from "../../content/reviews.json";
import { useSite } from "../i18n";

type Review = { name: string; area: string; text: { en: string; ms?: string; zh?: string } };

export default function Reviews() {
  const { t, lang } = useSite();
  const reviews = list as Review[];
  if (!reviews.length) return null;
  return (
    <section className="reviews wrap">
      <h2 key={t("rv.title")} data-reveal="lines">{t("rv.title")}</h2>
      <ul data-reveal="rise">
        {reviews.map((r) => (
          <li key={r.name + r.area}>
            <blockquote>
              <p>{r.text[lang as keyof Review["text"]] ?? r.text.en}</p>
              <footer>
                {r.name}, {r.area}
              </footer>
            </blockquote>
          </li>
        ))}
      </ul>
    </section>
  );
}
