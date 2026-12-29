// The enquiry form. This site stores and uploads nothing: it writes the message,
// and the visitor sends it by WhatsApp or email. Until one of those is set in
// content/site.json, it says so plainly and sends nothing.
import React, { useLayoutEffect, useRef, useState } from "react";
import settings from "../../content/site.json";
import { useSite, type Key } from "../i18n";
import { products, say } from "../catalogue";
import { waLink } from "../whatsapp";
import { abouts, type About } from "./blocks";
import { isPhone } from "./Form";
import { track } from "../track";

const kinds = ["home", "business", "factory", "developer", "designer", "supplier", "installer", "other"] as const;
type Field = "about" | "name" | "company" | "role" | "email" | "phone" | "kind" | "where" | "offer" | "region" | "details";
type Values = Record<Field, string> & { consent: boolean; marketing: boolean };
const empty: Values = { about: "", name: "", company: "", role: "", email: "", phone: "", kind: "", where: "", offer: "", region: "", details: "", consent: false, marketing: false };
const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
const labels: Record<Field, Key> = { about: "v.f.about", name: "q.name", company: "v.f.company", role: "v.f.role", email: "v.f.email", phone: "q.phone", kind: "v.f.kind", where: "v.f.where", offer: "v.f.offer", region: "v.f.region", details: "v.f.details" };
const tenMB = 10 * 1024 * 1024;

export default function Enquiry({ partner }: { partner?: boolean }) {
  const { t, href, lang } = useSite();
  const choices: About[] = partner ? ["partner", "epc", "developer"] : abouts;
  const [values, setValues] = useState<Values>({ ...empty, about: partner ? "partner" : "" });
  const [errors, setErrors] = useState<Partial<Record<Field | "consent" | "file", Key>>>({});
  const [file, setFile] = useState("");
  const [product, setProduct] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Until the page runs, the button stays off so nothing lands in the address bar.
  const [live, setLive] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const picked = products.find((p) => p.id === product);

  // What the visitor was looking at when they pressed the button.
  useLayoutEffect(() => {
    setLive(true);
    const given = new URLSearchParams(location.search);
    const about = given.get("about") as About;
    if (choices.includes(about)) setValues((v) => ({ ...v, about }));
    setProduct(given.get("product") ?? "");
  }, []);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // A company name is asked of everyone but homeowners.
  const needsCompany = partner || ["commercial", "demo"].includes(values.about) || ["business", "factory", "developer", "supplier", "installer"].includes(values.kind);
  const shown: Field[] = partner
    ? ["about", "name", "company", "role", "email", "phone", "offer", "region", "details"]
    : ["about", "name", "company", "email", "phone", "kind", "where", "details"];

  function send(event: React.FormEvent) {
    event.preventDefault();
    const found: typeof errors = {};
    if (!values.about) found.about = "v.f.e.kind";
    if (!values.name.trim()) found.name = "q.e.name";
    if (needsCompany && !values.company.trim()) found.company = "v.f.e.company";
    if (values.email.trim() && !isEmail(values.email)) found.email = "v.f.e.email";
    if (values.phone.trim() && !isPhone(values.phone)) found.phone = "q.e.phone";
    if (!values.email.trim() && !values.phone.trim()) found.phone = "v.f.e.reach";
    if (partner) {
      if (!values.offer.trim()) found.offer = "v.f.e.offer";
      if (!values.region.trim()) found.region = "v.f.e.where";
    } else {
      if (!values.kind) found.kind = "v.f.e.kind";
      if (!values.where.trim()) found.where = "v.f.e.where";
      if (!values.details.trim()) found.details = "q.e.message";
    }
    if (errors.file) found.file = errors.file;
    if (!values.consent) found.consent = "q.e.consent";
    setErrors(found);
    const first = [...shown, "file", "consent"].find((k) => found[k as keyof typeof found]);
    if (first) {
      form.current!.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const word = (field: Field) => (field === "about" ? t(`v.f.r.${values.about as About}`) : field === "kind" ? t(`v.f.k.${values.kind as (typeof kinds)[number]}`) : values[field].trim());
    const lines = shown.filter((f) => (f === "kind" || f === "about" ? values[f] : values[f].trim())).map((f) => `${t(labels[f])}: ${word(f)}`);
    const text = [t("v.f.title"), ...lines, ...(picked ? [`${t("nav.products")}: ${say(picked.name, lang)}`] : []), ...(file ? [`${t("v.f.fileLine")}: ${file}`] : [])].join("\n");
    setMessage(text);
    setCopied(false);
    track("enquiry_ready", { about: values.about });
    if (settings.sheet) fetch(settings.sheet, { method: "POST", mode: "no-cors", body: JSON.stringify({ ...values, product, lang }) }).catch(() => {});
    requestAnimationFrame(() => done.current?.focus());
  }

  const wrap = (name: Field, optional: boolean, control: (props: object) => React.ReactNode, wide?: boolean) => (
    <div className={wide ? "field wide" : "field"}>
      <label htmlFor={`n-${name}`}>
        {t(labels[name])} {optional && name !== "email" && name !== "phone" && <span>({t("q.optional")})</span>}
      </label>
      {control({
        id: `n-${name}`,
        name,
        value: values[name],
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(name, e.target.value),
        required: !optional,
        "aria-invalid": errors[name] ? true : undefined,
        "aria-describedby": errors[name] ? `ne-${name}` : undefined,
      })}
      {errors[name] && (
        <p className="error" id={`ne-${name}`}>
          {t(errors[name]!)}
        </p>
      )}
    </div>
  );
  const input = (name: Field, props: React.InputHTMLAttributes<HTMLInputElement> = {}, optional = false) => wrap(name, optional, (given) => <input {...given} {...props} />);
  const area = (name: Field, optional = false) => wrap(name, optional, (given) => <textarea {...given} rows={4} />, true);

  if (message !== null) {
    const sends = settings.whatsapp || settings.email || settings.sheet;
    return (
      <div className="sent" ref={done} tabIndex={-1} role="status">
        <h2>{t("v.f.ready")}</h2>
        <p className="big">{t(sends ? "v.f.sendNow" : "v.f.demo")}</p>
        <pre>{message}</pre>
        <p className="actions">
          {settings.whatsapp && (
            <a className="button primary" href={waLink(settings.whatsapp, message)} target="_blank" rel="noopener">
              {t("q.open")}
            </a>
          )}
          {settings.email && (
            <a className="button primary" href={`mailto:${settings.email}?subject=${encodeURIComponent(t("v.f.title"))}&body=${encodeURIComponent(message)}`}>
              {t("v.f.mail")}
            </a>
          )}
          <button type="button" className="button" onClick={() => navigator.clipboard?.writeText(message).then(() => setCopied(true))}>
            {t(copied ? "q.copied" : "q.copy")}
          </button>
          <button type="button" className="button" onClick={() => setMessage(null)}>
            {t("q.edit")}
          </button>
        </p>
      </div>
    );
  }

  return (
    <form className="form enquiry" ref={form} noValidate onSubmit={send}>
      {Object.values(errors).some(Boolean) && (
        <p className="error summary" role="alert">
          {t("q.fix")}
        </p>
      )}
      {wrap(
        "about",
        false,
        (given) => (
          <select {...given}>
            {!partner && <option value="">{t("q.choose")}</option>}
            {choices.map((a) => (
              <option key={a} value={a}>
                {t(`v.f.r.${a}`)}
              </option>
            ))}
          </select>
        ),
        true,
      )}
      {picked && (
        <p className="wide quiet">
          {t("nav.products")}: <b>{say(picked.name, lang)}</b>
        </p>
      )}
      {input("name", { autoComplete: "name" })}
      {input("company", { autoComplete: "organization" }, !needsCompany)}
      {partner && input("role", { autoComplete: "organization-title" }, true)}
      <p className="wide quiet">{t("v.f.either")}</p>
      {input("email", { type: "email", autoComplete: "email" }, true)}
      {input("phone", { type: "tel", autoComplete: "tel" }, true)}
      {partner ? (
        <>
          {input("offer")}
          {input("region")}
          {area("details", true)}
        </>
      ) : (
        <>
          {wrap("kind", false, (given) => (
            <select {...given}>
              <option value="">{t("q.choose")}</option>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {t(`v.f.k.${k}`)}
                </option>
              ))}
            </select>
          ))}
          {input("where", { autoComplete: "address-level2" })}
          {area("details")}
        </>
      )}
      <div className="field wide">
        <label htmlFor="n-file">
          {t(partner ? "v.f.filePartner" : "v.f.file")} <span>({t("q.optional")})</span>
        </label>
        <input
          id="n-file"
          name="file"
          type="file"
          accept=".pdf,image/*"
          aria-describedby="nh-file"
          aria-invalid={errors.file ? true : undefined}
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            const big = !!chosen && chosen.size > tenMB;
            setFile(chosen && !big ? chosen.name : "");
            setErrors((now) => ({ ...now, file: big ? "v.f.fileBig" : undefined }));
          }}
        />
        <small id="nh-file">{t("v.f.fileHint")}</small>
        {errors.file && <p className="error">{t(errors.file)}</p>}
      </div>
      <div className="wide">
        <label className="tick">
          <input type="checkbox" name="consent" checked={values.consent} onChange={(e) => set("consent", e.target.checked)} required />
          <span>
            {t("v.f.consent")}
            {lang === "zh" ? "" : " "}
            <a href={href("privacy")}>{t("title.privacy")}</a>
            {lang === "zh" ? "。" : "."}
          </span>
        </label>
        {errors.consent && <p className="error">{t(errors.consent)}</p>}
        <label className="tick">
          <input type="checkbox" name="marketing" checked={values.marketing} onChange={(e) => set("marketing", e.target.checked)} />
          <span>{t("q.marketing")}</span>
        </label>
        <button className="button primary" type="submit" disabled={!live}>
          {t("v.f.send")}
        </button>
        <noscript>
          <p className="error">{t("q.nojs")}</p>
        </noscript>
      </div>
    </form>
  );
}
