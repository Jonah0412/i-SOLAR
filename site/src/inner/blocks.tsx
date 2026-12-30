// Blocks shared by the newer pages: the status label, lists of points, the
// who-does-what table and the enquiry button.
import React from "react";
import { ChevronDown } from "lucide-react";
import settings from "../../content/site.json";
import { useSite, type Key } from "../i18n";
import { waLink } from "../whatsapp";

/** Says what is real today, so nothing planned reads as working. */
export function Tag({ kind }: { kind: "now" | "partners" | "demo" | "planned" | "sample" }) {
  const { t } = useSite();
  return <span className={`tag ${kind}`}>{t(`tag.${kind}`)}</span>;
}

export type Point = { head: Key; text: Key; tag?: React.ComponentProps<typeof Tag>["kind"]; more?: React.ReactNode };

/** With fold, each shows its name and status, and opens to the rest. */
export function Points({ items, numbered, fold }: { items: Point[]; numbered?: boolean; fold?: boolean }) {
  const { t } = useSite();
  const List = numbered ? "ol" : "ul";
  return (
    <List className={fold ? "points fold" : "points"} data-reveal="rise">
      {items.map((item, i) => {
        const top = (
          <>
            {numbered && <b>{i + 1}</b>}
            {item.tag && <Tag kind={item.tag} />}
            <h3>{t(item.head)}</h3>
          </>
        );
        const rest = (
          <>
            <p>{t(item.text)}</p>
            {item.more}
          </>
        );
        return (
          <li key={item.head}>
            {fold ? (
              <details>
                <summary>
                  {top}
                  <ChevronDown size={20} aria-hidden="true" />
                </summary>
                {rest}
              </details>
            ) : (
              <>
                {top}
                {rest}
              </>
            )}
          </li>
        );
      })}
    </List>
  );
}

export function Band({ id, title, text, tag, children, dark }: { id?: string; title: Key; text?: Key; tag?: Point["tag"]; children?: React.ReactNode; dark?: boolean }) {
  const { t } = useSite();
  return (
    <section className={dark ? "band dark" : "band"} id={id}>
      <div className="wrap">
        {tag && <Tag kind={tag} />}
        <h2 key={t(title)} data-reveal="lines">{t(title)}</h2>
        {text && (
          <p className="lead" data-reveal="rise">
            {t(text)}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

const steps: [Key, Key, "now" | "partners"][] = [
  ["v.does.assess", "v.does.us", "now"],
  ["v.does.supply", "v.does.us", "now"],
  ["v.does.design", "v.does.partner", "partners"],
  ["v.does.install", "v.does.partner", "partners"],
  ["v.does.submit", "v.does.rpvsp", "partners"],
  ["v.does.care", "v.does.us", "now"],
];

/** Which part i-Solar does, and which a qualified partner does. */
export function WhoDoes() {
  const { t } = useSite();
  return (
    <section className="compare wrap">
      <h2 key={t("v.who.does")} data-reveal="lines">{t("v.who.does")}</h2>
      <div className="scroll" data-reveal="rise" tabIndex={0} role="region" aria-label={t("v.who.does")}>
        <table className="does">
          <thead>
            <tr>
              <th scope="col">{t("v.does.step")}</th>
              <th scope="col">{t("v.does.by")}</th>
            </tr>
          </thead>
          <tbody>
            {steps.map(([step, by, tag]) => (
              <tr key={step}>
                <th scope="row">{t(step)}</th>
                <td>
                  {t(by)} <Tag kind={tag} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="quiet">{t("v.does.note")}</p>
    </section>
  );
}

export type About = "residential" | "commercial" | "demo" | "green" | "lighting" | "product" | "partner" | "epc" | "developer";
export const abouts: About[] = ["residential", "commercial", "demo", "green", "lighting", "product", "partner", "epc", "developer"];

/** The enquiry form, already set to what the visitor was looking at. */
export function useEnquiry() {
  const { href } = useSite();
  return (about: About, product?: string) => `${href("contact")}?about=${about}${product ? `&product=${product}` : ""}#enquiry`;
}

/** A chat with the message already written, once there is a number. */
export function WhatsApp({ about, what }: { about: About; what?: string }) {
  const { t } = useSite();
  if (!settings.whatsapp) return <span className="quiet">{t("v.f.waNone")}</span>;
  const text = [t("v.f.title"), t(`v.f.r.${about}`), what].filter(Boolean).join(": ");
  return (
    <a className="button" href={waLink(settings.whatsapp, text)} target="_blank" rel="noopener">
      {t("v.f.wa")}
    </a>
  );
}
