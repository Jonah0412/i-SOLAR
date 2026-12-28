// Alerts across every system.
import React from "react";
import { Sparkles, TrendingDown, WifiOff } from "lucide-react";
import { useApp, type Key } from "../ctx";
import { Card } from "../ui";
import { customerName, useStaff } from "./ctx";
import { may, type StaffAlert } from "./store";

const icons = { low: TrendingDown, offline: WifiOff, cleaning: Sparkles };

export default function Alerts() {
  const { me, data, actions, run } = useStaff();
  const { t, day, siteName } = useApp();
  const list = (handled: boolean) => data.allAlerts.filter((a) => a.handled === handled);
  const toggle = (a: StaffAlert, handled: boolean) => run(() => actions.setAlert(a, handled));

  const row = (a: StaffAlert) => {
    const Icon = icons[a.type];
    const customer = data.customers.find((c) => c.id === a.customer);
    return (
      <li key={a.id}>
        <Icon aria-hidden="true" />
        <div>
          <p>
            <strong>{t(`al.${a.type}` as Key)}</strong> <span>{customerName(data, a.customer)}</span>
          </p>
          <p className="hint">
            {[customer?.area, a.site && siteName({ id: a.site, name: a.site }), day(a.date)].filter(Boolean).join(" · ")}
          </p>
          {may.alerts(me.role) && (
            <p className="job-actions">
              {!a.handled && (
                <a className="button small primary" href={`#/bookings/${a.customer}/${a.id}`}>
                  {t("sf.bookVisit")}
                </a>
              )}
              <button type="button" className="button small" onClick={() => toggle(a, !a.handled)}>
                {t(a.handled ? "sf.reopen" : "sf.handle")}
              </button>
            </p>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="grid">
      <Card title={t("sf.openAlerts")} className="span-7">
        {list(false).length ? <ul className="alerts">{list(false).map(row)}</ul> : <p className="hint">{t("sf.noAlerts")}</p>}
      </Card>
      <Card title={t("sf.handled")} className="span-5">
        {list(true).length ? <ul className="alerts">{list(true).map(row)}</ul> : <p className="hint">{t("sf.noneHandled")}</p>}
      </Card>
    </div>
  );
}
