// What people see in place of EMS: a home account, or a company that has not
// taken the add-on.
import React from "react";
import { Gauge, MessageCircle } from "lucide-react";
import settings from "../../../content/site.json";
import { useAccount, useApp } from "../ctx";
import { Card } from "../ui";
import { contactHref, quoteHref } from "../../whatsapp";

export function EmsForHome() {
  const { t, lang } = useApp();
  return (
    <div className="grid">
      <Card className="span-12 door-card">
        <Gauge size={32} aria-hidden="true" />
        <h2>{t("ems.homeTitle")}</h2>
        <p>{t("ems.homeText")}</p>
        <a className="button primary" href={contactHref(settings.whatsapp, t("ems.homeMsg"), lang)} target="_blank" rel="noopener">
          <MessageCircle size={18} aria-hidden="true" />
          {t(settings.whatsapp ? "ems.whatsapp" : "ems.contact")}
        </a>
      </Card>
    </div>
  );
}

export function EmsInactive() {
  const { t, lang } = useApp();
  const { profile } = useAccount();
  const type = profile.segment === "Factory" ? "factory" : "company";
  return (
    <div className="grid">
      <Card className="span-12 door-card">
        <Gauge size={32} aria-hidden="true" />
        <h2>{t("ems.inactive")}</h2>
        <p>{t("ems.inactiveText")}</p>
        <ul className="ticks">
          <li>{t("ems.gives1")}</li>
          <li>{t("ems.gives2")}</li>
          <li>{t("ems.gives3")}</li>
        </ul>
        <span className="chip good">{t("ems.free")}</span>
        <div className="actions">
          <a className="button primary" href={quoteHref(lang, { type, ems: "trial" })}>
            {t("ems.trial")}
          </a>
          <a className="button" href={quoteHref(lang, { type, ems: "1" })}>
            {t("ems.quote")}
          </a>
        </div>
      </Card>
    </div>
  );
}
