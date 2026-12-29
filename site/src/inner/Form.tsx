// The quotation form. Nothing is stored by this site: a filled form becomes a
// WhatsApp message, which the visitor sends themselves.
import React, { useLayoutEffect, useRef, useState } from "react";
import settings from "../../content/site.json";
import packages from "../../content/packages.json";
import { useSite, type Key } from "../i18n";
import { amount } from "../format";
import { track } from "../track";

type Field = "name" | "phone" | "area" | "bill" | "roof" | "type" | "system" | "message";
type Values = Record<Field, string> & { consent: boolean; marketing: boolean; ems: boolean };
const empty: Values = { name: "", phone: "", area: "", bill: "", roof: "", type: "", system: "", message: "", consent: false, marketing: false, ems: false };

const roofs: Key[] = ["q.roof.concrete", "q.roof.clay", "q.roof.metal", "q.roof.flat", "q.roof.unsure"];
const types = { home: "h.calc.home", company: "h.calc.company", factory: "h.calc.factory" } as const;

/** Malaysian mobile and fixed lines, with or without +60. */
export const isPhone = (text: string) => /^(\+?60|0)(1\d{8,9}|[3-9]\d{7,8})$/.test(text.replace(/[\s().-]/g, "").replace(/^00/, "+"));

function keep(v: Values) {
  try {
    const list = JSON.parse(localStorage.getItem("isolar.quotes") ?? "[]");
    const date = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
    const { name, phone, area, roof, type, system, message } = v;
    const ems = v.ems && (type === "company" || type === "factory");
    list.unshift({ id: `w${Date.now()}`, date, name, phone, area, bill: Number(v.bill), roof, type, system, message, ems });
    localStorage.setItem("isolar.quotes", JSON.stringify(list.slice(0, 20)));
  } catch {
    // Storage blocked: the message is still shown to copy.
  }
}

export default function Form() {
  const { t, href, lang } = useSite();
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Partial<Record<Field | "consent", Key>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Until the page runs, the button stays off so nothing lands in the address bar.
  const [live, setLive] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);
  // "trial" when they came asking for the free month.
  const [trial, setTrial] = useState(false);
  // The goal picked in the calculator, if they came from it.
  const [goal, setGoal] = useState<"" | "roi" | "lite" | "independent">("");
  const offersEms = values.type === "company" || values.type === "factory";

  // What the visitor already chose on another page. It is kept, so that the
  // system can be named again after a change of language.
  const asked = useRef<URLSearchParams>(undefined);
  const chosen = (given: URLSearchParams) => {
    const pick = packages.packages.find((p) => p.id === given.get("package"));
    const size = Number(given.get("size"));
    const system = [
      pick ? `${t(`pk.${pick.id}` as Key)} (${pick.kwp} kWp)` : size > 0 ? `${size} kWp` : "",
      given.get("battery") ? t("h.bat") : "",
      given.get("ev") ? t("h.ev") : "",
    ]
      .filter(Boolean)
      .join(" + ");
    return system;
  };
  useLayoutEffect(() => {
    setLive(true);
    const given = (asked.current = new URLSearchParams(location.search));
    const system = chosen(given);
    const type = given.get("type");
    setTrial(given.get("ems") === "trial");
    const wanted = given.get("goal");
    if (wanted === "roi" || wanted === "lite" || wanted === "independent") setGoal(wanted);
    // Typed or located in the calculator, and kept on this device.
    let where = "";
    try {
      where = sessionStorage.getItem("isolar.where") ?? "";
    } catch {
      // Storage blocked: they can type it.
    }
    setValues((v) => ({
      ...v,
      ems: given.has("ems"),
      bill: amount(given.get("bill") ?? ""),
      type: type && type in types ? type : "",
      area: v.area || where,
      system,
    }));
  }, []);
  useLayoutEffect(() => {
    const system = asked.current && chosen(asked.current);
    if (system) setValues((v) => ({ ...v, system }));
  }, [lang]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function send(event: React.FormEvent) {
    event.preventDefault();
    const found: typeof errors = {};
    if (!values.name.trim()) found.name = "q.e.name";
    if (!isPhone(values.phone)) found.phone = "q.e.phone";
    if (!values.area.trim()) found.area = "q.e.area";
    if (!(Number(values.bill) > 0)) found.bill = "q.e.bill";
    if (!values.roof) found.roof = "q.e.roof";
    if (!values.consent) found.consent = "q.e.consent";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.current!.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const lines: [Key, string][] = [
      ["q.name", values.name],
      ["q.phone", values.phone],
      ["q.area", values.area],
      ["q.bill", values.bill],
      ["q.roof", values.roof && t(values.roof as Key)],
      ["q.type", values.type && t(types[values.type as keyof typeof types])],
      ["q.system", values.system],
      ["cx.q0", goal ? t(goal === "independent" ? "cx.ind" : `cx.${goal}`) : ""],
      ["q.message", values.message],
    ];
    const asksEms = offersEms && values.ems ? [t(trial ? "q.msgTrial" : "q.msgEms")] : [];
    const text = [t("q.msg"), ...lines.filter(([, v]) => v.trim()).map(([label, v]) => `${t(label)}: ${v.trim()}`), ...asksEms].join("\n");
    setMessage(text);
    setCopied(false);
    track("quote_ready", { type: values.type });
    // With no number and no sheet yet, keep the request in this browser so the
    // demo's staff inbox can show it. Nothing leaves the device.
    if (!settings.whatsapp && !settings.sheet) keep(values);
    if (settings.sheet) fetch(settings.sheet, { method: "POST", mode: "no-cors", body: JSON.stringify({ ...values, lang }) }).catch(() => {});
    if (settings.whatsapp) window.open(`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    requestAnimationFrame(() => done.current?.focus());
  }

  const input = (name: Field, label: Key, props: React.InputHTMLAttributes<HTMLInputElement> = {}, optional?: boolean, hint?: Key) => (
    <div className="field">
      <label htmlFor={`f-${name}`}>
        {t(label)} {optional && <span>({t("q.optional")})</span>}
      </label>
      <input
        id={`f-${name}`}
        name={name}
        value={values[name]}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `e-${name}` : hint ? `h-${name}` : undefined}
        required={!optional}
        {...props}
      />
      {hint && !errors[name] && <small id={`h-${name}`}>{t(hint)}</small>}
      {errors[name] && (
        <p className="error" id={`e-${name}`}>
          {t(errors[name]!)}
        </p>
      )}
    </div>
  );

  if (message !== null)
    return (
      <div className="sent" ref={done} tabIndex={-1} role="status">
        <h2>{t("q.ready")}</h2>
        <p className="big">{t(settings.whatsapp ? "q.sent" : "q.preview")}</p>
        {!settings.whatsapp && !settings.sheet && <p>{t("q.previewStaff")}</p>}
        <pre>{message}</pre>
        <p className="actions">
          {settings.whatsapp && (
            <a className="button primary" href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">
              {t("q.open")}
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

  return (
    <form className="form" ref={form} noValidate onSubmit={send}>
      {Object.values(errors).some(Boolean) && (
        <p className="error summary" role="alert">
          {t("q.fix")}
        </p>
      )}
      {input("name", "q.name", { autoComplete: "name" })}
      {input("phone", "q.phone", { type: "tel", autoComplete: "tel" }, false, "q.phoneHint")}
      <>
          {input("area", "q.area", { autoComplete: "address-level2" })}
          {input("bill", "q.bill", { inputMode: "decimal", onChange: (e) => set("bill", amount(e.target.value)) })}
          <div className="field">
            <label htmlFor="f-roof">{t("q.roof")}</label>
            <select id="f-roof" name="roof" value={values.roof} onChange={(e) => set("roof", e.target.value)} required aria-invalid={errors.roof ? true : undefined} aria-describedby={errors.roof ? "e-roof" : undefined}>
              <option value="">{t("q.choose")}</option>
              {roofs.map((key) => (
                <option key={key} value={key}>
                  {t(key)}
                </option>
              ))}
            </select>
            {errors.roof && (
              <p className="error" id="e-roof">
                {t(errors.roof)}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="f-type">
              {t("q.type")} <span>({t("q.optional")})</span>
            </label>
            <select id="f-type" name="type" value={values.type} onChange={(e) => set("type", e.target.value)}>
              <option value="">{t("q.typeNone")}</option>
              {Object.entries(types).map(([value, key]) => (
                <option key={value} value={value}>
                  {t(key)}
                </option>
              ))}
            </select>
          </div>
          <div className="wide">{input("system", "q.system", {}, true)}</div>
          {offersEms && (
            <div className="wide">
              <label className="tick">
                <input type="checkbox" name="ems" checked={values.ems} onChange={(e) => set("ems", e.target.checked)} />
                <span>
                  {t("q.ems")}
                  <small>{t("q.emsNote")}</small>
                </span>
              </label>
            </div>
          )}
      </>
      <div className="field wide">
        <label htmlFor="f-message">
          {t("q.message")} <span>({t("q.optional")})</span>
        </label>
        <textarea id="f-message" name="message" rows={4} value={values.message} onChange={(e) => set("message", e.target.value)} aria-invalid={errors.message ? true : undefined} aria-describedby={errors.message ? "e-message" : undefined} />
        {errors.message && (
          <p className="error" id="e-message">
            {t(errors.message)}
          </p>
        )}
      </div>
      <div className="wide">
        <label className="tick">
          <input type="checkbox" name="consent" checked={values.consent} onChange={(e) => set("consent", e.target.checked)} required aria-describedby={errors.consent ? "e-consent" : undefined} />
          <span>
            {t("q.consentA")}
            {lang === "zh" ? "" : " "}
            <a href={href("privacy")}>{t("title.privacy")}</a>
            {lang === "zh" ? "" : " "}
            {t("q.and")}
            {lang === "zh" ? "" : " "}
            <a href={href("terms")}>{t("title.terms")}</a>
            {t("q.consentB")}
          </span>
        </label>
        {errors.consent && (
          <p className="error" id="e-consent">
            {t(errors.consent)}
          </p>
        )}
        <label className="tick">
          <input type="checkbox" name="marketing" checked={values.marketing} onChange={(e) => set("marketing", e.target.checked)} />
          <span>{t("q.marketing")}</span>
        </label>
        <button className="button primary" type="submit" disabled={!live}>
          {t("q.send")}
        </button>
        <noscript>
          <p className="error">{t("q.nojs")}</p>
        </noscript>
      </div>
    </form>
  );
}
