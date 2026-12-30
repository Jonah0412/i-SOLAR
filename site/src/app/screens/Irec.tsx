// I-REC: what the customer's own solar could be worth as renewable energy
// certificates, and the price for each kWh.
import React from "react";
import { MessageCircle } from "lucide-react";
import settings from "../../../content/site.json";
import { useAccount, useApp, type Key } from "../ctx";
import { CO2, TREE_KG, months, sum } from "../data";
import { Bar, Card } from "../ui";
import { CERT_KWH, irec, sen } from "../../irec";
import { contactHref } from "../../whatsapp";
import { Angpau } from "../Angpau";

/** kWh made this month, last month and since the system was installed. */
export function generated(account: ReturnType<typeof useAccount>) {
  const all = months(account);
  return { month: all[all.length - 1].gen, last: all[all.length - 2]?.gen, since: sum(all.map((m) => m.gen)) };
}

export default function Irec() {
  const account = useAccount();
  const { t, lang, num, day } = useApp();
  const made = generated(account);
  const toNext = (made.since % CERT_KWH) / CERT_KWH;
  const rows = [
    ["ir.month", made.month],
    ...(made.last === undefined ? [] : [["ir.last", made.last]]),
    ["ir.since", made.since],
  ] as [Key, number][];

  return (
    <div className="grid">
      <section className="card span-5 irec-price">
        <h2>{t("ir.price")}</h2>
        <p className="figure">
          {sen(irec.perKwh, 3)} <small>{t("ir.perKwh")}</small>
        </p>
        <p>{t("ir.perCert", { rm: sen(irec.perCert) })}</p>
        <p className="under">{t("ir.source", { usd: irec.usdPerMwh.toFixed(2), date: day(irec.asOf), fx: irec.myrPerUsd.toFixed(2) })}</p>
      </section>

      <Card title={t("ir.yours")} className="span-7" extra={<span className="chip">{t("ov.estimate")}</span>}>
        <table className="rows irec-table">
          <thead>
            <tr>
              <th scope="col">{t("ir.period")}</th>
              <th scope="col">kWh</th>
              <th scope="col" className="mwh">{t("ir.certs")}</th>
              <th scope="col">{t("ir.value")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, kwh]) => (
              <tr key={name}>
                <th scope="row">{t(name)}</th>
                <td>{num(kwh)}</td>
                <td className="mwh">{num(kwh / CERT_KWH, 1)}</td>
                <td>{sen(kwh * irec.perKwh)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="field-name">{t("ir.next")}</p>
        <Bar share={toNext} label={t("ir.next")} />
        <p className="hint">{t("ir.from")}</p>
      </Card>

      <Angpau className="span-12" />

      <Card title={t("ir.how")} className="span-7">
        <ol className="steps numbered">
          <li>{t("ir.step1")}</li>
          <li>{t("ir.step2")}</li>
          <li>{t("ir.step3")}</li>
        </ol>
        <p className="verdict">{t("ir.note")}</p>
        <a className="button primary" href={contactHref(settings.whatsapp, t("ir.askMsg"), lang)} target="_blank" rel="noopener">
          <MessageCircle size={18} aria-hidden="true" />
          {t("ir.ask")}
        </a>
      </Card>

      <Card title={t("ov.env")} className="span-5 env">
        <div className="pair">
          <p>
            <strong>{num(made.since * CO2, 1)} t</strong>
            <span>{t("ov.co2")}</span>
          </p>
          <p>
            <strong>{num((made.since * CO2 * 1000) / TREE_KG)}</strong>
            <span>{t("ov.trees")}</span>
          </p>
        </div>
        <p className="hint">{t("ov.envNote", { kg: TREE_KG })}</p>
      </Card>
    </div>
  );
}
