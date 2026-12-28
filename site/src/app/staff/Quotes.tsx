// The quotation inbox: what people sent from the website, and who is on it.
import React, { useState } from "react";
import { MessageCircle, Plus } from "lucide-react";
import { useApp, type Key } from "../ctx";
import { Card, Pills } from "../ui";
import { useStaff } from "./ctx";
import { waLink } from "../../whatsapp";
import { may, quoteStatuses, whatsappNumber, type QuoteStatus } from "./store";

const types: Record<string, Key> = { home: "li.home", company: "li.company", factory: "li.factory" };

export default function Quotes() {
  const { me, data, actions, run } = useStaff();
  const { t, rm, day } = useApp();
  const [filter, setFilter] = useState<"all" | QuoteStatus>("all");
  const sellers = data.team.filter((s) => s.role === "sales" || s.role === "owner");
  const shown = data.allQuotes.filter((q) => filter === "all" || q.status === filter);

  return (
    <div className="grid">
      <div className="span-12">
        <Pills label={t("st.status")} value={filter} onChange={setFilter} options={(["all", ...quoteStatuses] as const).map((id) => ({ id, name: id === "all" ? t("en.all") : t(`sf.quote.${id}`) }))} />
      </div>
      {!shown.length && (
        <Card className="span-12">
          <p className="hint">{t("sf.noneFound")}</p>
        </Card>
      )}
      {shown.map((q) => {
        const known = data.customers.some((c) => whatsappNumber(c.phone) === whatsappNumber(q.phone) && c.status !== "quoted");
        return (
          <Card key={q.id} title={q.name} className="span-6" extra={<span className={`chip ${q.status === "new" ? "good" : ""}`}>{t(`sf.quote.${q.status}`)}</span>}>
            <p>
              {[q.area, types[q.type] && t(types[q.type]), `${t("sf.bill")} ${rm(q.bill)}`, q.roof && t(`sf.roof.${q.roof.split(".").pop()}` as Key), q.system, q.ems && t("nav.ems")].filter(Boolean).join(" · ")}
            </p>
            {q.message && <p className="said">{q.message}</p>}
            <p className="hint">
              {day(q.date)} · {q.phone}
              {q.web && ` · ${t("sf.fromWeb")}`}
            </p>
            {may.quote(me.role) && (
              <div className="two">
                <label>
                  {t("st.status")}
                  <select value={q.status} onChange={(e) => run(() => actions.setQuoteStatus(q, e.target.value as QuoteStatus))}>
                    {quoteStatuses.map((s) => (
                      <option key={s} value={s}>
                        {t(`sf.quote.${s}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("sf.owner")}
                  <select value={q.owner ?? ""} onChange={(e) => run(() => actions.setQuoteOwner(q, e.target.value || undefined))}>
                    <option value="">{t("sf.nobody")}</option>
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            <p className="job-actions">
              <a className="button small" href={waLink(whatsappNumber(q.phone), t("sf.replyText", { name: q.name }))} target="_blank" rel="noopener">
                <MessageCircle size={16} aria-hidden="true" />
                {t("sf.reply")}
              </a>
              {q.status === "won" && !known && may.addCustomer(me.role) && (
                <a className="button small primary" href={`#/customers/new-${q.id}`}>
                  <Plus size={16} aria-hidden="true" />
                  {t("sf.makeAccount")}
                </a>
              )}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
